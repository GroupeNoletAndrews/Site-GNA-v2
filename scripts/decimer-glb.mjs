/**
 * decimer-glb.mjs — met les modèles 3D de l'équipe au régime.
 *
 * Les GLB sortis de Tripo font ~40 Mo pièce pour 1,45 million de triangles. Le
 * poids est presque entièrement dans la géométrie : une seule maille, une seule
 * texture JPEG de ~300 ko. Tels quels, quatre figurines = 161 Mo à télécharger
 * pour un hero. Inutilisable.
 *
 * Le simplificateur est celui de meshoptimizer, **livré avec three.js**
 * (`three/examples/jsm/libs/meshopt_simplifier.module.js`) : aucune dépendance à
 * installer, aucun binaire externe, et le même code que gltfpack.
 *
 * On passe par `simplifyWithAttributes` plutôt que `simplify` : le modèle est
 * texturé, et une décimation qui ignore les UV recoud les coutures n'importe
 * comment — le visage LEGO se retrouve étiré sur le torse. En pondérant normales
 * et UV, l'algorithme refuse les effondrements qui abîmeraient le placage.
 *
 * Le GLB de sortie est réécrit à la main plutôt que par `GLTFExporter` : celui-ci
 * réclame un DOM pour les textures, alors qu'ici l'image JPEG est recopiée
 * telle quelle, octet pour octet. Moins de dépendances, et un résultat
 * déterministe.
 *
 * Usage :
 *   node scripts/decimer-glb.mjs [triangles]
 *
 * Lit  `assets-source/equipe-3d/*.glb`
 * Écrit `public/equipe-3d/<nom-court>.glb`
 *
 * ⚠️ Les originaux ne sont PAS dans `public/` : ils ne doivent jamais être
 * servis. Ils vivent dans `assets-source/`, hors du dossier publié — même
 * convention que les JPEG d'équipe.
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'fs';
import { join } from 'path';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const SOURCE = 'assets-source/equipe-3d';
const CIBLE = 'public/equipe-3d';

/** Budget de triangles par défaut. Une figurine LEGO est un objet à facettes :
 *  au-delà, on paye des sommets pour des arêtes qu'on ne voit pas. */
const TRIANGLES = Number(process.argv[2] || 24000);

/**
 * Noms courts et budget, par mot-clef trouvé dans le nom de fichier de Tripo.
 * Les noms d'origine (`dashboard_image_..._Prism_31_b1939a60.glb`) ne disent
 * rien et changent à chaque export.
 *
 * Les plantes sont de la figuration : elles habillent les coins de la pièce et
 * ne sont jamais au premier plan. La moitié du budget suffit largement.
 */
const NOMS = [
  [/computers/i, 'poste-ordinateurs'],
  [/blueprints/i, 'poste-plans'],
  [/smartphone/i, 'figure-telephone'],
  [/laptop/i, 'poste-portable'],
  [/cactus/i, 'plante-cactus', 11000],
  [/plantes/i, 'plante-bureau', 11000],
];

/* ────────────────────────────────────────────────────────────────────────
   Lecture / écriture du conteneur GLB
   ──────────────────────────────────────────────────────────────────────── */

const MAGIC = 0x46546c67; // "glTF"
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;

function lireGlb(chemin) {
  const buf = readFileSync(chemin);
  if (buf.readUInt32LE(0) !== MAGIC) throw new Error(`${chemin} n'est pas un GLB`);
  let off = 12;
  let json = null;
  let bin = null;
  while (off < buf.length) {
    const len = buf.readUInt32LE(off);
    const type = buf.readUInt32LE(off + 4);
    const corps = buf.subarray(off + 8, off + 8 + len);
    if (type === CHUNK_JSON) json = JSON.parse(corps.toString('utf8'));
    if (type === CHUNK_BIN) bin = corps;
    off += 8 + len + ((4 - (len % 4)) % 4);
  }
  return { json, bin };
}

function ecrireGlb(chemin, json, bin) {
  const texte = Buffer.from(JSON.stringify(json), 'utf8');
  // Les deux chunks doivent être alignés sur 4 octets : le JSON se complète
  // avec des espaces, le binaire avec des zéros. Un GLB mal aligné passe chez
  // certains lecteurs et casse chez d'autres.
  const bourreJson = (4 - (texte.length % 4)) % 4;
  const bourreBin = (4 - (bin.length % 4)) % 4;
  const jsonChunk = Buffer.concat([texte, Buffer.alloc(bourreJson, 0x20)]);
  const binChunk = Buffer.concat([bin, Buffer.alloc(bourreBin, 0)]);

  const total = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const out = Buffer.alloc(total);
  out.writeUInt32LE(MAGIC, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(jsonChunk.length, 12);
  out.writeUInt32LE(CHUNK_JSON, 16);
  jsonChunk.copy(out, 20);
  const o = 20 + jsonChunk.length;
  out.writeUInt32LE(binChunk.length, o);
  out.writeUInt32LE(CHUNK_BIN, o + 4);
  binChunk.copy(out, o + 8);
  writeFileSync(chemin, out);
  return total;
}

/** Un accesseur glTF → le tableau typé correspondant, en tenant compte du pas. */
function lireAccesseur(json, bin, index) {
  const acc = json.accessors[index];
  const vue = json.bufferViews[acc.bufferView];
  const taille = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type];
  const Type = {
    5120: Int8Array,
    5121: Uint8Array,
    5122: Int16Array,
    5123: Uint16Array,
    5125: Uint32Array,
    5126: Float32Array,
  }[acc.componentType];
  const debut = (vue.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const octetsParElement = Type.BYTES_PER_ELEMENT * taille;
  const pas = vue.byteStride ?? octetsParElement;

  if (pas === octetsParElement) {
    // Contigu : une simple vue suffit, sans copie inutile.
    const brut = bin.buffer.slice(
      bin.byteOffset + debut,
      bin.byteOffset + debut + acc.count * octetsParElement,
    );
    return new Type(brut);
  }
  // Entrelacé : on déplie.
  const sortie = new Type(acc.count * taille);
  for (let i = 0; i < acc.count; i++) {
    const o = debut + i * pas;
    for (let c = 0; c < taille; c++) {
      sortie[i * taille + c] = new Type(
        bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + octetsParElement),
      )[c];
    }
  }
  return sortie;
}

/* ────────────────────────────────────────────────────────────────────────
   Décimation d'un fichier
   ──────────────────────────────────────────────────────────────────────── */

async function decimer(nomFichier) {
  const { json, bin } = lireGlb(join(SOURCE, nomFichier));

  if ((json.meshes ?? []).length !== 1 || json.meshes[0].primitives.length !== 1) {
    throw new Error(
      `${nomFichier} : ${json.meshes?.length} maille(s) — ce script suppose une maille unique.`,
    );
  }
  const prim = json.meshes[0].primitives[0];

  const positions = lireAccesseur(json, bin, prim.attributes.POSITION);
  const normales = lireAccesseur(json, bin, prim.attributes.NORMAL);
  const uv = lireAccesseur(json, bin, prim.attributes.TEXCOORD_0);
  const indicesIn = new Uint32Array(lireAccesseur(json, bin, prim.indices));

  const sommets = positions.length / 3;
  const trianglesIn = indicesIn.length / 3;

  // Attributs entrelacés pour le simplificateur : 3 normales + 2 UV par sommet.
  const attributs = new Float32Array(sommets * 5);
  for (let i = 0; i < sommets; i++) {
    attributs[i * 5] = normales[i * 3];
    attributs[i * 5 + 1] = normales[i * 3 + 1];
    attributs[i * 5 + 2] = normales[i * 3 + 2];
    attributs[i * 5 + 3] = uv[i * 2];
    attributs[i * 5 + 4] = uv[i * 2 + 1];
  }
  // Poids : les UV pèsent plus lourd que les normales. Une couture de texture
  // qui se déplace se voit tout de suite sur un visage LEGO ; une normale un
  // peu approximative se rattrape à l'éclairage.
  const poids = [0.5, 0.5, 0.5, 1.0, 1.0];

  const budget = NOMS.find(([re]) => re.test(nomFichier))?.[2] ?? TRIANGLES;
  const cible = Math.min(budget * 3, indicesIn.length);
  const [indicesOut, erreur] = MeshoptSimplifier.simplifyWithAttributes(
    indicesIn,
    positions,
    3,
    attributs,
    5,
    poids,
    null,
    cible,
    // 1 % de l'échelle du modèle : au-delà la silhouette commence à fondre.
    0.01,
    [],
  );

  // `compactMesh` renumérote et nous dit combien de sommets survivent : sans
  // lui on garderait les 760 000 sommets d'origine dans le fichier, dont 98 %
  // ne seraient plus référencés.
  const [remap, uniques] = MeshoptSimplifier.compactMesh(indicesOut);

  const posOut = new Float32Array(uniques * 3);
  const norOut = new Float32Array(uniques * 3);
  const uvOut = new Float32Array(uniques * 2);
  for (let i = 0; i < sommets; i++) {
    const d = remap[i];
    if (d === 0xffffffff) continue; // sommet supprimé
    posOut[d * 3] = positions[i * 3];
    posOut[d * 3 + 1] = positions[i * 3 + 1];
    posOut[d * 3 + 2] = positions[i * 3 + 2];
    norOut[d * 3] = normales[i * 3];
    norOut[d * 3 + 1] = normales[i * 3 + 1];
    norOut[d * 3 + 2] = normales[i * 3 + 2];
    uvOut[d * 2] = uv[i * 2];
    uvOut[d * 2 + 1] = uv[i * 2 + 1];
  }

  // Sous 65 536 sommets, les indices tiennent sur 16 bits : c'est la moitié du
  // poids des indices, gratuitement.
  const court = uniques <= 65535;
  const idxOut = court ? new Uint16Array(indicesOut) : new Uint32Array(indicesOut);

  // La boîte englobante est **obligatoire** sur l'accesseur POSITION : sans
  // elle, three.js charge le modèle mais le frustum culling le fait disparaître.
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < uniques; i++) {
    for (let c = 0; c < 3; c++) {
      const v = posOut[i * 3 + c];
      if (v < min[c]) min[c] = v;
      if (v > max[c]) max[c] = v;
    }
  }

  // ── Réassemblage du binaire ────────────────────────────────────────────
  const image = json.images?.[0];
  const vueImage = image ? json.bufferViews[image.bufferView] : null;
  const octetsImage = vueImage
    ? bin.subarray(vueImage.byteOffset ?? 0, (vueImage.byteOffset ?? 0) + vueImage.byteLength)
    : null;

  const morceaux = [];
  const vues = [];
  let curseur = 0;
  const ajouter = (buf, cible) => {
    // Chaque vue démarre sur un multiple de 4 : c'est une exigence du format
    // pour les accesseurs, et certains lecteurs refusent le fichier sinon.
    const bourre = (4 - (curseur % 4)) % 4;
    if (bourre) {
      morceaux.push(Buffer.alloc(bourre));
      curseur += bourre;
    }
    const vue = { buffer: 0, byteOffset: curseur, byteLength: buf.length };
    if (cible) vue.target = cible;
    morceaux.push(buf);
    curseur += buf.length;
    vues.push(vue);
    return vues.length - 1;
  };

  const vIdx = ajouter(Buffer.from(idxOut.buffer, idxOut.byteOffset, idxOut.byteLength), 34963);
  const vPos = ajouter(Buffer.from(posOut.buffer, posOut.byteOffset, posOut.byteLength), 34962);
  const vNor = ajouter(Buffer.from(norOut.buffer, norOut.byteOffset, norOut.byteLength), 34962);
  const vUv = ajouter(Buffer.from(uvOut.buffer, uvOut.byteOffset, uvOut.byteLength), 34962);
  const vImg = octetsImage != null ? ajouter(Buffer.from(octetsImage)) : null;

  const binOut = Buffer.concat(morceaux);

  const sortie = {
    asset: { version: '2.0', generator: 'GNA decimer-glb.mjs (meshoptimizer)' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: json.nodes?.[0]?.name ?? 'figure' }],
    meshes: [
      {
        primitives: [
          { attributes: { POSITION: 1, NORMAL: 2, TEXCOORD_0: 3 }, indices: 0, material: 0 },
        ],
      },
    ],
    accessors: [
      {
        bufferView: vIdx,
        componentType: court ? 5123 : 5125,
        count: idxOut.length,
        type: 'SCALAR',
      },
      {
        bufferView: vPos,
        componentType: 5126,
        count: uniques,
        type: 'VEC3',
        min,
        max,
      },
      { bufferView: vNor, componentType: 5126, count: uniques, type: 'VEC3' },
      { bufferView: vUv, componentType: 5126, count: uniques, type: 'VEC2' },
    ],
    materials: [json.materials[0]],
    bufferViews: vues,
    buffers: [{ byteLength: binOut.length }],
  };
  if (vImg != null) {
    sortie.images = [{ bufferView: vImg, mimeType: image.mimeType }];
    sortie.samplers = json.samplers ?? [{}];
    sortie.textures = [{ source: 0, sampler: 0 }];
  } else {
    delete sortie.materials[0].pbrMetallicRoughness?.baseColorTexture;
  }

  const court2 = NOMS.find(([re]) => re.test(nomFichier));
  const nomCourt = court2 ? court2[1] : nomFichier.replace(/\.glb$/i, '').slice(0, 24);
  const poidsOut = ecrireGlb(join(CIBLE, `${nomCourt}.glb`), sortie, binOut);

  return {
    nomCourt,
    trianglesIn,
    trianglesOut: idxOut.length / 3,
    sommetsIn: sommets,
    sommetsOut: uniques,
    erreur,
    poidsIn: readFileSync(join(SOURCE, nomFichier)).length,
    poidsOut,
  };
}

/* ────────────────────────────────────────────────────────────────────────
   Programme
   ──────────────────────────────────────────────────────────────────────── */

await MeshoptSimplifier.ready;
mkdirSync(CIBLE, { recursive: true });

const fichiers = readdirSync(SOURCE).filter((n) => n.toLowerCase().endsWith('.glb'));
if (!fichiers.length) {
  console.error(`Aucun .glb dans ${SOURCE}`);
  process.exit(1);
}

console.log(`Budget : ${TRIANGLES.toLocaleString('fr')} triangles par modèle\n`);
let avant = 0;
let apres = 0;
for (const f of fichiers) {
  const r = await decimer(f);
  avant += r.poidsIn;
  apres += r.poidsOut;
  console.log(
    `${r.nomCourt.padEnd(18)} ` +
      `${(r.poidsIn / 1048576).toFixed(1).padStart(5)} Mo → ${(r.poidsOut / 1048576).toFixed(2).padStart(5)} Mo   ` +
      `${r.trianglesIn.toLocaleString('fr').padStart(11)} → ${r.trianglesOut.toLocaleString('fr').padStart(7)} tri   ` +
      `${r.sommetsOut.toLocaleString('fr').padStart(7)} sommets   erreur ${(r.erreur * 100).toFixed(2)} %`,
  );
}
console.log(
  `\nTotal ${(avant / 1048576).toFixed(0)} Mo → ${(apres / 1048576).toFixed(2)} Mo ` +
    `(${(100 - (apres / avant) * 100).toFixed(1)} % de moins)`,
);

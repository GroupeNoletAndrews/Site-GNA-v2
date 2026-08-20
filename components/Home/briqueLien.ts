import * as THREE from 'three';

/**
 * briqueLien — la brique 2×4 qui porte le nom d'une section.
 *
 * Les quatre cubes dorés isolés posés sur le sol devenaient illisibles : il
 * fallait survoler pour savoir où ils menaient. Ils sont remplacés par une pile
 * de briques 2×4 posée à droite du lettrage, chacune portant son nom gravé sur
 * ses deux longues faces — une bibliothèque, dont on lit les tranches.
 *
 * ── Les cotes sont celles d'une vraie brique LEGO ────────────────────────────
 *   pas entre tenons     8,0 mm        → PAS
 *   brique 2×4           31,8 × 15,8 mm (32 × 16 moins le jeu de 0,2)
 *   hauteur du corps      9,6 mm        → 1,2 pas
 *   tenon                 Ø 4,8 mm, haut de 1,8 mm
 *
 * Un pas vaut ici un cube de la scène, ce qui donne une brique de 200 × 100 × 60
 * unités : deux cubes de long, un de large. Empilées par quatre, elles montent à
 * 240 — soit presque exactement la hauteur du mur de lettres (250). Ce n'est pas
 * un hasard : c'est ce rapport qui fait lire les deux masses comme une seule
 * composition, le bloc horizontal des lettres et le bloc vertical de la pile.
 */

/** Le pas entre deux tenons. Toute la brique en découle. */
export const PAS = 50;

export const BRIQUE = {
  /** 4 tenons de long. */
  longueur: 4 * PAS,
  /** 2 tenons de large. */
  largeur: 2 * PAS,
  /** 9,6 / 8 de pas. */
  hauteur: (9.6 / 8) * PAS,
  tenonRayon: (4.8 / 8 / 2) * PAS,
  tenonHauteur: (1.8 / 8) * PAS,
} as const;

/**
 * Le nom se grave sur les deux longues faces. Sans la face arrière, la pile
 * devient muette dès que l'orbite passe derrière — or elle fait le tour complet.
 * Le canvas garde le rapport de la face (200 × 60), sinon la gravure s'étire.
 */
const CANVAS_L = 1024;
const CANVAS_H = Math.round((CANVAS_L * BRIQUE.hauteur) / BRIQUE.longueur); // 307

/**
 * Graisse et interlettrage de la gravure, repris de la grotesque
 * d'eclemelin.com : **lourde et serrée**, sans capitales ni fioriture. Une
 * seule source pour les deux passages — la mesure et le tracé doivent employer
 * exactement la même fonte, sinon le corps calculé ne correspond pas à ce qui
 * est dessiné.
 */
const GRAISSE = 700;
const INTERLETTRE = '-0.03em';

/**
 * ⚠️ La gravure est **au fer à gauche**, à la même marge sur les quatre
 * briques. Centrée, elle l'était sur des libellés de longueurs très
 * différentes (« Carrières » contre « Qui sommes-nous ») : chaque étage
 * commençait ailleurs et la pile prenait un air de drapeau. Alignés, les mots
 * se lisent comme les tranches d'une bibliothèque, ce qu'ils sont.
 */
const MARGE_G = 0.075;

/** Part de la largeur restant au mot une fois la marge posée. */
const EMPRISE = 0.86;

/**
 * Le corps commun aux quatre briques : le plus grand qui fasse encore tenir le
 * **libellé le plus long**. Mesuré une fois, appliqué à tous.
 */
export function corpsCommun(libelles: string[]) {
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  if (!x) return 96;
  const maxi = CANVAS_L * EMPRISE;
  let corps = 140;
  const trop = () => {
    x.font = `${GRAISSE} ${corps}px Satoshi, Inter, sans-serif`;
    x.letterSpacing = INTERLETTRE;
    return libelles.some((l) => x.measureText(l).width > maxi);
  };
  while (corps > 40 && trop()) corps -= 2;
  return corps;
}

/**
 * Grave un libellé sur une texture.
 *
 * Le texte est en encre sur l'or de la brique — pas de plaque rapportée, pas de
 * cartouche : la couleur du fond EST la brique.
 *
 * ⚠️ La même texture sert aux deux longues faces, sans miroir. `BoxGeometry`
 * oriente déjà les UV de chaque face pour une lecture **depuis l'extérieur** :
 * retourner celle de −Z, comme le réflexe le suggère, écrit le nom à l'envers
 * quand l'orbite passe derrière — vérifié à l'image.
 */
function graver(libelle: string, or: string, encre: string, corps: number) {
  const c = document.createElement('canvas');
  c.width = CANVAS_L;
  c.height = CANVAS_H;
  const x = c.getContext('2d');
  if (!x) return null;

  const dessiner = () => {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, CANVAS_L, CANVAS_H);
    x.fillStyle = or;
    x.fillRect(0, 0, CANVAS_L, CANVAS_H);

    // Un très léger dégradé : une face parfaitement plate en couleur unie
    // trahit l'aplat, la brique perd son volume.
    const g = x.createLinearGradient(0, 0, 0, CANVAS_H);
    g.addColorStop(0, 'rgba(255,255,255,0.16)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.18)');
    x.fillStyle = g;
    x.fillRect(0, 0, CANVAS_L, CANVAS_H);

    // ⚠️ Le corps est **imposé de l'extérieur**, identique pour les quatre
    // briques. Le laisser s'adapter à chaque libellé donnait « Carrières » en
    // gros et « Qui sommes-nous » en petit : une pile dont chaque étage a sa
    // taille de lettre ne lit plus comme un objet unique.
    x.font = `${GRAISSE} ${corps}px Satoshi, Inter, sans-serif`;
    x.fillStyle = encre;
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.letterSpacing = INTERLETTRE;
    // `middle` cale sur la hauteur d'x, pas sur la hauteur de capitale : le mot
    // paraît alors un cheveu trop haut. Le rattrapage vaut 3 % du corps.
    x.fillText(libelle, CANVAS_L * MARGE_G, CANVAS_H / 2 + corps * 0.03);
  };

  dessiner();

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  // Satoshi arrive de Fontshare : au premier passage le canvas n'a que la
  // police de secours. On regrave dès qu'elle est là — sans ce second passage,
  // la gravure reste en Inter sur un rechargement à froid.
  if (document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      dessiner();
      texture.needsUpdate = true;
    });
  }

  return texture;
}

/**
 * Une brique complète : le corps aux six faces (les deux longues gravées) et
 * ses huit tenons, fusionnés en une seule géométrie instanciée.
 *
 * Renvoie un `Group` dont les deux mailles sont référencées dans `cibles` :
 * c'est ce que le raycaster doit tester.
 */
export function construireBrique(opts: {
  libelle: string;
  or: string;
  encre: string;
  /** Corps de la gravure, commun aux quatre briques — cf. `corpsCommun`. */
  corps: number;
  /** Matériau des faces non gravées et des tenons. **Propre à la brique** :
   *  c'est lui qu'on assombrit au survol. */
  matiere: THREE.MeshLambertMaterial;
}) {
  const { libelle, or, encre, corps, matiere } = opts;
  const groupe = new THREE.Group();
  const cibles: THREE.Object3D[] = [];
  const jetables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];

  // ── Le pavé ────────────────────────────────────────────────────────────
  // L'ordre des matériaux d'une BoxGeometry est +X, -X, +Y, -Y, +Z, -Z : la
  // gravure va donc sur les deux dernières, les deux longues faces.
  const gravure = graver(libelle, or, encre, corps);
  const matGravure = new THREE.MeshLambertMaterial({ map: gravure });
  if (gravure) jetables.push(gravure);
  jetables.push(matGravure);

  const geoCorps = new THREE.BoxGeometry(BRIQUE.longueur, BRIQUE.hauteur, BRIQUE.largeur);
  jetables.push(geoCorps);
  const pave = new THREE.Mesh(geoCorps, [
    matiere,
    matiere,
    matiere,
    matiere,
    matGravure,
    matGravure,
  ]);
  groupe.add(pave);
  cibles.push(pave);

  // ── Les huit tenons ────────────────────────────────────────────────────
  const geoTenon = new THREE.CylinderGeometry(
    BRIQUE.tenonRayon,
    BRIQUE.tenonRayon,
    BRIQUE.tenonHauteur,
    18,
  );
  jetables.push(geoTenon);
  const tenons = new THREE.InstancedMesh(geoTenon, matiere, 8);
  const m = new THREE.Matrix4();
  let i = 0;
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 2; r++) {
      m.setPosition(
        (c - 1.5) * PAS,
        BRIQUE.hauteur / 2 + BRIQUE.tenonHauteur / 2,
        (r - 0.5) * PAS,
      );
      tenons.setMatrixAt(i++, m);
    }
  }
  tenons.instanceMatrix.needsUpdate = true;
  groupe.add(tenons);
  cibles.push(tenons);

  // `materiaux` sort d'ici pour que l'appelant puisse teinter la brique entière
  // au survol : les faces nues et la face gravée doivent s'assombrir ensemble.
  return { groupe, cibles, jetables, materiaux: [matiere, matGravure] };
}

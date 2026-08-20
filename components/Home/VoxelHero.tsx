import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { animate } from 'animejs';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import GnaMark from '../Brand/GnaMark';
import { prefersReducedMotion } from '../Brand/Entrance';
import { VOXEL_GNA, VOXEL_POINT, VOXEL_LARGEUR, VOXEL_HAUTEUR } from './voxelMark';
import { BRIQUE, construireBrique, corpsCommun } from './briqueLien';
import { chargerFigures, FIGURES } from './figuresEquipe';

/**
 * VoxelHero — l'accueil, en cubes.
 *
 * Reprise du composant Skiper UI « skiper36 » (lui-même bâti sur l'exemple
 * officiel Three.js `webgl_interactive_voxelpainter`), remis à la charte et
 * détourné : les voxels **écrivent le monogramme** (cf. `voxelMark.ts`, dérivé
 * du SVG par rastérisation), et quelques blocs dorés mènent aux pages du site.
 *
 * Attribution Skiper UI conservée dans la page.
 *
 * Ce qui change par rapport à skiper36 :
 *   - fond encre, grille blanche en trame, cubes blancs, or en accent — le
 *     point du monogramme est le **seul** cube or du lettrage ;
 *   - les cubes de départ ne sont plus aléatoires : ils forment « G N • A » ;
 *   - **on ne pose plus de cubes.** Le jeu du peintre de voxels a été retiré :
 *     seuls les blocs dorés répondent au clic ;
 *   - au clic sur un bloc, **la caméra plonge dedans** jusqu'à ce qu'il remplisse
 *     l'écran, puis la page change — l'atterrissage se fait derrière un voile
 *     d'encre pour que la bascule ne se voie pas ;
 *   - **au repos la scène tourne lentement sur elle-même** ; toute manipulation
 *     l'arrête, et la rotation reprend après `REPRISE_MS` d'inactivité ;
 *   - l'élévation reste bridée pour ne pas passer sous le sol ;
 *   - le cadrage est recalculé à chaque redimensionnement pour que le mur tienne
 *     dans l'image, y compris sur un téléphone.
 */

const ENCRE = '#0a0a0a';
const OR = '#fdb800';
const BLANC = '#ededed';

/** Côté d'un cube, en unités de scène. Toute la grille en dépend. */
const CUBE = 50;

/**
 * Attente avant que la bulle ne paraisse, comptée **à partir de la fin de
 * l'entrance de marque**, pas du montage.
 *
 * ⚠️ C'est le piège qui l'avait rendue invisible : elle s'ouvrait dès que la
 * figurine était chargée, c'est-à-dire pendant l'entrance, derrière son voile
 * plein écran (z-index 100). Le temps que le voile se lève, elle s'était déjà
 * repliée. Elle ne se replie plus — mais le rendez-vous avec la fin de
 * l'entrance reste indispensable, sinon son apparition se joue à huis clos.
 */
const BULLE_ATTENTE_MS = 900;

/** Durée de la plongée dans un bloc, en ms. */
const VOL_MS = 1150;

/** Les blocs qui mènent quelque part. */
export type BlocLien = { theme: string; libelle: string; href: string };

/**
 * Les quatre briques de la pile, **de bas en haut**. L'ordre est celui d'une
 * bibliothèque : ce qu'on veut faire lire en premier se met à hauteur d'œil,
 * donc vers le haut de la pile.
 */
export const BLOCS: BlocLien[] = [
  { libelle: 'Carrières', theme: 'Envoyez-nous votre CV', href: '/carrieres' },
  { libelle: 'Qui sommes-nous', theme: 'La maison', href: '/qui-sommes-nous' },
  { libelle: 'Notre équipe', theme: 'Les gens derrière', href: '/equipe' },
  { libelle: 'Nos projets', theme: 'Ce que nous avons livré', href: '/projets' },
];

/**
 * La pile, à droite du lettrage. Le mur va de x = −475 à +475 ; la pile est
 * centrée sur 700, ce qui laisse 125 unités de respiration entre le A et la
 * première brique — assez pour que les deux masses se lisent séparément, pas
 * assez pour qu'elles se dissocient.
 *
 * `z` la ramène devant le plan du mur (les cubes occupent z de 0 à 50) : elle
 * fait partie du premier plan, avec les figurines.
 *
 * Une implantation compacte, la pile passant **devant** le lettrage en portrait
 * pour dépenser de la profondeur au lieu de la largeur qui manque, a été
 * essayée et écartée : le mur est plein sur toute sa longueur, la pile y
 * masquait le A, et un monogramme amputé coûte plus cher qu'une scène un peu
 * petite. C'est le cadrage sur les points réels (plus bas) qui a rendu le
 * portrait tenable.
 */
const PILE = { x: 700, z: 130 };

/** Le socle qui délimite la pile : une plaque, franchement plus large qu'elle. */
const SOCLE = { debord: 30, epaisseur: 14 };

const CSS = `
  .gna-voxel { position: relative; width: 100%; height: 100%; overflow: hidden; background: ${ENCRE}; }
  .gna-voxel__canvas { position: absolute; inset: 0; }
  .gna-voxel__canvas canvas { display: block; touch-action: none; }

  /* Le dégradé qui noie la grille dans l'encre : c'est lui qui donne le sol
     infini. Il ne doit jamais intercepter les clics. */
  .gna-voxel__fondu { position: absolute; bottom: 0; left: 0; width: 100%; height: 66%;
    pointer-events: none;
    background: linear-gradient(to top, ${ENCRE} 0%, ${ENCRE}cc 38%, transparent 100%); }

  /* Le voile qui couvre l'atterrissage de la plongée. Son opacité est pilotée
     image par image depuis la boucle de rendu, pas par React. */
  .gna-voxel__voile { position: absolute; inset: 0; z-index: 40; pointer-events: none;
    background: ${ENCRE}; opacity: 0; }

  .gna-voxel__texte { font-family: 'Satoshi', 'Inter', sans-serif; }

  /* L'aide. Pas de pastille, pas de cadre : du texte, simplement. */
  .gna-voxel__aide { position: absolute; left: 24px; bottom: 26px; z-index: 20;
    font-size: 0.78rem; line-height: 1.5; color: rgba(255, 255, 255, 0.38); pointer-events: none; }
  .gna-voxel__aide strong { color: rgba(255, 255, 255, 0.72); font-weight: 500; }
  @media (max-width: 720px) { .gna-voxel__aide { display: none; } }

  /* L'étiquette qui suit le curseur au survol d'un bloc doré. */
  .gna-voxel__etiquette { position: absolute; z-index: 30; pointer-events: none;
    transform: translate(14px, -50%); white-space: nowrap;
    font-family: 'Satoshi', 'Inter', sans-serif; }
  .gna-voxel__etiquette b { display: block; font-size: 0.95rem; font-weight: 600;
    letter-spacing: -0.02em; color: ${OR}; }
  .gna-voxel__etiquette span { display: block; font-size: 0.75rem; color: rgba(255, 255, 255, 0.55); }

  /* ── La bulle de bande dessinée ──────────────────────────────────────
     Elle sort du bonhomme au téléphone : c'est lui qui tient l'appareil, donc
     lui qui parle. Sa position est reprojetée depuis la 3D à chaque image, le
     temps qu'on tourne autour de la pièce.

     Blanc plein sur l'encre : c'est le seul endroit de la page où le blanc
     domine, et c'est ce qui la fait lire comme une pièce rapportée, comme dans
     une planche de BD. */
  /* Deux éléments, et c'est volontaire : le porteur reçoit le placement (que
     la 3D recalcule), la bulle garde son transform pour elle. Mêlés, l'animation
     d'échelle écraserait le centrage à chaque image. */
  .gna-voxel__ancre { position: absolute; z-index: 35; pointer-events: none;
    transform: translate(-50%, -100%); padding-bottom: 13px; visibility: hidden; }
  .gna-voxel__bulle { display: block; opacity: 0; pointer-events: none;
    width: max-content; max-width: 24ch; padding: 11px 15px;
    border-radius: 15px; background: #ffffff; color: ${ENCRE};
    font-family: 'Satoshi', 'Inter', sans-serif; font-size: 0.82rem;
    font-weight: 500; line-height: 1.38; letter-spacing: -0.01em; text-align: center;
    box-shadow: 0 12px 34px rgba(0, 0, 0, 0.5);
    /* L'ancre est la tête du bonhomme : la bulle se gonfle depuis le bas. */
    transform-origin: 50% 118%; }
  .gna-voxel__bulle b { font-weight: 700; }
  /* La queue, taillée dans un carré pivoté : une vraie pointe, pas un triangle
     en bordure CSS qui ne suivrait pas le rayon des coins. */
  .gna-voxel__bulle::after { content: ""; position: absolute;
    left: 50%; bottom: -7px; width: 16px; height: 16px; margin-left: -8px;
    background: #ffffff; transform: rotate(45deg); border-radius: 3px; }

  .gna-voxel__pied { position: absolute; bottom: 26px; right: 24px; z-index: 20;
    display: flex; align-items: flex-end; gap: 18px; }
  .gna-voxel__mark { width: 132px; color: #ffffff; }
  .gna-voxel__credit { font-size: 0.68rem; color: rgba(255, 255, 255, 0.28); text-decoration: none; }
  .gna-voxel__credit:hover { color: rgba(255, 255, 255, 0.6); }
`;

type VoxelHeroProps = {
  /** Ref du point doré du monogramme : cible de la contraction de l'entrance. */
  dotRef?: React.Ref<SVGPathElement>;
  /**
   * Passe à vrai quand l'entrance de marque a fini de jouer. La bulle attend ce
   * signal : ouverte plus tôt, elle s'ouvrirait derrière le voile plein écran
   * de l'entrance, sans que personne ne la voie.
   */
  introFinie?: boolean;
};

export default function VoxelHero({ dotRef, introFinie = true }: VoxelHeroProps) {
  const conteneurRef = useRef<HTMLDivElement>(null);
  const voileRef = useRef<HTMLDivElement>(null);
  /** Le porteur reçoit la position projetée ; la bulle garde son transform. */
  const ancreRef = useRef<HTMLDivElement>(null);
  const bulleRef = useRef<HTMLDivElement>(null);

  // L'effet 3D ne tourne qu'une fois : il lit l'état de l'entrance par une ref,
  // et se laisse rappeler par `declencheurRef` quand elle se termine.
  const introRef = useRef(introFinie);
  introRef.current = introFinie;
  const declencheurRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (introFinie) declencheurRef.current?.();
  }, [introFinie]);
  const [survol, setSurvol] = useState<{ bloc: BlocLien; x: number; y: number } | null>(null);

  // Le survol traverse la frontière React ↔ Three : on passe par une ref pour
  // que l'effet 3D ne se rejoue pas à chaque changement d'état.
  const surSurvol = useCallback(
    (v: { bloc: BlocLien; x: number; y: number } | null) => setSurvol(v),
    [],
  );
  const survolRef = useRef(surSurvol);
  survolRef.current = surSurvol;

  useEffect(() => {
    const conteneur = conteneurRef.current;
    if (!conteneur) return;
    const reduit = prefersReducedMotion();

    const largeur = conteneur.clientWidth || window.innerWidth;
    const hauteur = conteneur.clientHeight || window.innerHeight;

    // ── Scène ──────────────────────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(ENCRE);

    const camera = new THREE.PerspectiveCamera(45, largeur / hauteur, 1, 12000);

    const murLargeur = VOXEL_LARGEUR * CUBE;
    const murHauteur = VOXEL_HAUTEUR * CUBE;
    const centreY = murHauteur / 2;

    /**
     * Le volume à garder dans l'image : le mur de lettres, la pile de briques,
     * et le sol devant où l'équipe est posée. Il se recalcule à chaque
     * implantation de la pile, qui ne se place pas au même endroit selon la
     * largeur disponible.
     */
    /**
     * On ne cadre pas une boîte englobante mais **les points réellement
     * occupés**. La boîte comptait des coins vides — celui de devant à gauche,
     * par exemple, où il n'y a jamais rien : c'est lui qui décidait du recul, et
     * la scène tombait au tiers de sa taille possible. La liste ci-dessous suit
     * le contenu de près, et le gain est net à toutes les largeurs.
     */
    let POINTS: THREE.Vector3[] = [];
    /**
     * Le point autour duquel on tourne. Il n'est pas au centre du mur : la pile
     * déporte le contenu, et viser 0 laisserait un vide du côté opposé aussi
     * large qu'elle.
     */
    let centreX = 0;

    const mesurerCadre = (pile: { x: number; z: number }) => {
      const p: THREE.Vector3[] = [];
      const V = (x: number, y: number, z: number) => p.push(new THREE.Vector3(x, y, z));

      // Le mur de lettres : ses quatre coins, sur ses deux faces.
      for (const x of [-murLargeur / 2, murLargeur / 2])
        for (const y of [0, murHauteur]) for (const z of [0, CUBE]) V(x, y, z);

      // La pile et son socle : les huit coins de son volume.
      const dl = BRIQUE.longueur / 2 + SOCLE.debord;
      const dp = BRIQUE.largeur / 2 + SOCLE.debord;
      const haut = SOCLE.epaisseur + BRIQUE.hauteur * BLOCS.length + BRIQUE.tenonHauteur;
      for (const x of [pile.x - dl, pile.x + dl])
        for (const y of [0, haut]) for (const z of [pile.z - dp, pile.z + dp]) V(x, y, z);

      // Les figurines : leur emprise au sol, plus leur sommet. Le rayon est
      // majoré — l'emprise mesurée la plus large vaut 1,42 fois la hauteur.
      for (const f of FIGURES) {
        const r = f.hauteur * 0.75;
        for (const dx of [-r, r]) for (const dz of [-r, r]) V(f.x + dx, 0, f.z + dz);
        V(f.x, f.hauteur, f.z);
      }

      POINTS = p;
      let minX = Infinity;
      let maxX = -Infinity;
      for (const v of p) {
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
      }
      centreX = (minX + maxX) / 2;
    };

    /**
     * Direction du regard. Un léger décalage en hauteur : on voit le sol filer.
     * Dans un contenant étroit on l'aplatit : faire tenir 1 400 unités de large
     * oblige à reculer, et une caméra haute laisse alors le lettrage minuscule
     * au milieu d'un sol vide.
     *
     * ⚠️ Le seuil reste à 700 px. Le monter à 900 pour couvrir la colonne
     * droite du hero (835 px) a été essayé et écarté : à cette largeur la vue
     * rasante tasse le lettrage et la pile, alors que l'inclinaison haute les
     * détache encore très bien. La vue plate ne sert qu'au vrai portrait.
     */
    const direction = (l: number) =>
      l < 700
        ? new THREE.Vector3(0.05, 0.14, 1).normalize()
        : new THREE.Vector3(0.14, 0.27, 1).normalize();

    /**
     * Cadrage par **projection réelle** et non par formule frontale : la caméra
     * est en biais et en hauteur, une formule qui suppose une vue de face
     * laissait le G et le A déborder. On recule donc jusqu'à ce que les huit
     * coins du volume retombent dans l'écran, et on itère — chaque recul change
     * la perspective, donc la projection.
     */
    const cadrer = (l: number) => {
      // Depuis que la pile occupe la droite, le contenu fait 1 400 unités de
      // large pour 250 de haut : à 1,1 de marge la scène tombait dans le tiers
      // médian de l'image, avec du vide en haut et en bas. On serre.
      const marge = l < 700 ? 1.03 : 1.02;
      const DIRECTION = direction(l);
      let d = 1000;
      for (let i = 0; i < 6; i++) {
        camera.position
          .copy(DIRECTION)
          .multiplyScalar(d)
          .setY(centreY + DIRECTION.y * d)
          .setX(centreX + DIRECTION.x * d);
        camera.lookAt(centreX, centreY, 0);
        camera.updateMatrixWorld();
        camera.updateProjectionMatrix();
        let pire = 0;
        const v = new THREE.Vector3();
        for (const point of POINTS) {
          v.copy(point).project(camera);
          pire = Math.max(pire, Math.abs(v.x), Math.abs(v.y));
        }
        if (pire <= 0) break;
        d *= pire * marge;
      }
      return d;
    };
    // La distance ne peut être calculée qu'une fois la pile posée : c'est elle
    // qui décide de la largeur du volume. Voir `implanterPile`, plus bas.
    let distance = 1000;

    // ── Matériaux partagés ─────────────────────────────────────────────────
    const geoCube = new THREE.BoxGeometry(CUBE, CUBE, CUBE);
    const matBlanc = new THREE.MeshLambertMaterial({ color: BLANC });
    const matOr = new THREE.MeshLambertMaterial({ color: OR, emissive: 0x2a1c00 });

    // ── Grille au sol ──────────────────────────────────────────────────────
    const grille = new THREE.GridHelper(2000, 40, 0xffffff, 0xffffff);
    const matGrille = grille.material as THREE.Material;
    matGrille.opacity = 0.1;
    matGrille.transparent = true;
    scene.add(grille);

    // ── Plan invisible, cible du raycaster ─────────────────────────────────
    const geoPlan = new THREE.PlaneGeometry(2000, 2000);
    geoPlan.rotateX(-Math.PI / 2);
    const plan = new THREE.Mesh(geoPlan, new THREE.MeshBasicMaterial({ visible: false }));
    scene.add(plan);

    const rayon = new THREE.Raycaster();
    const pointeur = new THREE.Vector2();
    const objets: THREE.Object3D[] = [plan];

    // ── Lumières ───────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const lumiere = new THREE.DirectionalLight(0xffffff, 2.4);
    lumiere.position.set(0.6, 0.9, 0.8).normalize();
    scene.add(lumiere);
    // Une seconde lumière, dorée et rasante : elle réchauffe les faces de côté.
    const rasante = new THREE.DirectionalLight(0xfdb800, 0.5);
    rasante.position.set(-0.8, 0.2, 0.4).normalize();
    scene.add(rasante);

    // ── Le lettrage ────────────────────────────────────────────────────────
    // Le mur est debout dans le plan XY, sa rangée du bas posée sur le sol.
    const xDeColonne = (col: number) => (col - Math.floor(VOXEL_LARGEUR / 2)) * CUBE + CUBE / 2;
    const yDeRangee = (rang: number) => (VOXEL_HAUTEUR - 1 - rang) * CUBE + CUBE / 2;

    for (let rang = 0; rang < VOXEL_HAUTEUR; rang++) {
      for (let col = 0; col < VOXEL_LARGEUR; col++) {
        if (!VOXEL_GNA[rang][col]) continue;
        const estPoint = col === VOXEL_POINT[0] && rang === VOXEL_POINT[1];
        const cube = new THREE.Mesh(geoCube, estPoint ? matOr : matBlanc);
        cube.position.set(xDeColonne(col), yDeRangee(rang), CUBE / 2);
        scene.add(cube);
        objets.push(cube);
      }
    }

    // ── La bibliothèque : quatre briques 2×4 empilées à droite ─────────────
    /** Chaque maille cliquable → sa brique, et le groupe à viser à la plongée. */
    const blocsParMesh = new Map<THREE.Object3D, { bloc: BlocLien; groupe: THREE.Object3D }>();
    const jetablesBriques: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];

    // Le socle. Il ne porte pas de tenon : c'est une plaque, pas une brique —
    // c'est ce qui la distingue de la pile et lui donne son assise.
    const geoSocle = new THREE.BoxGeometry(
      BRIQUE.longueur + SOCLE.debord * 2,
      SOCLE.epaisseur,
      BRIQUE.largeur + SOCLE.debord * 2,
    );
    const matSocle = new THREE.MeshLambertMaterial({ color: 0x1c1e22 });
    const socle = new THREE.Mesh(geoSocle, matSocle);
    scene.add(socle);
    jetablesBriques.push(geoSocle, matSocle);

    // Un seul corps pour les quatre : mesuré sur le libellé le plus long.
    const corps = corpsCommun(BLOCS.map((b) => b.libelle));

    const briques: THREE.Group[] = [];
    /**
     * Les matériaux de chaque brique et leur teinte de repos, pour
     * l'assombrissement au survol. La teinte de repos doit être **mémorisée** :
     * les faces nues sont dorées, la face gravée est blanche (elle multiplie sa
     * texture). Assombrir en écrivant une valeur absolue virerait l'or au gris.
     */
    const matieresParGroupe = new Map<
      THREE.Object3D,
      { mat: THREE.MeshLambertMaterial; repos: THREE.Color }[]
    >();

    BLOCS.forEach((bloc) => {
      // Matériau propre à la brique : partagé, l'assombrir en survolerait quatre.
      const matBrique = matOr.clone();
      jetablesBriques.push(matBrique);

      const { groupe, cibles, jetables, materiaux } = construireBrique({
        libelle: bloc.libelle,
        or: OR,
        encre: ENCRE,
        corps,
        matiere: matBrique,
      });
      scene.add(groupe);
      briques.push(groupe);
      matieresParGroupe.set(
        groupe,
        materiaux.map((mat) => ({ mat, repos: mat.color.clone() })),
      );
      jetablesBriques.push(...jetables);
      for (const cible of cibles) {
        objets.push(cible);
        blocsParMesh.set(cible, { bloc, groupe });
      }
    });

    /**
     * L'ombrage au survol. La brique visée s'assombrit d'un cran — c'est le
     * geste d'un objet qu'on effleure, pas d'un bouton qui s'allume : l'or est
     * déjà la couleur la plus claire de la scène, l'éclaircir encore ne se
     * verrait pas, alors que l'assombrir se lit tout de suite.
     */
    const OMBRE = 0.62;
    let survolee: THREE.Object3D | null = null;

    function ombrer(groupe: THREE.Object3D | null) {
      if (groupe === survolee) return;
      for (const [g, mats] of matieresParGroupe) {
        const k = g === groupe ? OMBRE : 1;
        for (const { mat, repos } of mats) mat.color.copy(repos).multiplyScalar(k);
      }
      survolee = groupe;
      renderer.render(scene, camera);
    }

    // Empilées bord à bord depuis le socle : les tenons de l'une entrent dans
    // celle du dessus, il n'y a donc aucun jeu vertical à ménager.
    socle.position.set(PILE.x, SOCLE.epaisseur / 2, PILE.z);
    briques.forEach((g, i) =>
      g.position.set(PILE.x, SOCLE.epaisseur + BRIQUE.hauteur * (i + 0.5), PILE.z),
    );
    mesurerCadre(PILE);
    distance = cadrer(largeur);


    // ── Rendu ──────────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(largeur, hauteur);
    conteneur.appendChild(renderer.domElement);

    // ── L'équipe, devant le lettrage ───────────────────────────────────────
    // Différé : le hero doit paraître sans attendre les modèles. Le rendu ne se
    // déclenche que sur mouvement, d'où le réveil à chaque arrivée.
    /** La tête du bonhomme au téléphone : l'ancre de la bulle. */
    const ancre = new THREE.Vector3();
    let ancreePosee = false;
    let bulleArmee = false;
    let bulleMinuterie = 0;

    const figures = chargerFigures(scene, (pivot, f) => {
      if (f.fichier.includes('figure-telephone')) {
        // Un peu au-dessus de la tête : la queue de la bulle doit pointer sur
        // lui sans le recouvrir.
        ancre.set(pivot.position.x, f.hauteur * 1.06, pivot.position.z);
        ancreePosee = true;
        // La figurine est là ; reste à savoir si l'entrance a fini. Les deux
        // ordres d'arrivée sont possibles, d'où ce rendez-vous.
        armerBulle();
      }
      renderer.render(scene, camera);
      placerBulle();
    });

    /**
     * Le rendez-vous entre deux conditions : la figurine chargée **et**
     * l'entrance terminée. Appelé par les deux, il ne fait rien tant que les
     * deux ne sont pas réunies.
     *
     * La bulle **ne se referme jamais** : elle fait partie de la scène, comme
     * l'étiquette d'une planche de BD. Ni minuteur, ni bouton de rejet, ni clef
     * de session — c'est ce qui a été demandé, et c'est aussi ce qui garantit
     * qu'on la voie.
     */
    function armerBulle() {
      if (!ancreePosee || !introRef.current || bulleArmee) return;
      bulleArmee = true;
      bulleMinuterie = window.setTimeout(ouvrirBulle, BULLE_ATTENTE_MS);
    }
    // La page peut avoir fini son entrance avant que les modèles n'arrivent.
    declencheurRef.current = armerBulle;

    /**
     * Elle vit dans le DOM par-dessus le canvas, mais sa position vient de la
     * 3D : on projette l'ancre à chaque image. Elle ne s'efface que si le
     * bonhomme passe derrière le lettrage ou sort du cadre — une bulle qui
     * flotte au-dessus du vide ne veut plus rien dire.
     */
    const ndc = new THREE.Vector3();
    function placerBulle() {
      const porteur = ancreRef.current;
      if (!porteur || !ancreePosee || !porteur.dataset.ouverte) return;
      ndc.copy(ancre).project(camera);
      const dehors = ndc.z > 1 || Math.abs(ndc.x) > 1.05 || Math.abs(ndc.y) > 1.05;
      porteur.style.visibility = dehors ? 'hidden' : 'visible';
      if (dehors) return;
      porteur.style.left = `${(ndc.x * 0.5 + 0.5) * conteneur.clientWidth}px`;
      porteur.style.top = `${(-ndc.y * 0.5 + 0.5) * conteneur.clientHeight}px`;
    }

    function ouvrirBulle() {
      const el = bulleRef.current;
      const porteur = ancreRef.current;
      if (!el || !porteur) return;
      porteur.dataset.ouverte = '1';
      placerBulle();
      if (reduit) {
        el.style.opacity = '1';
        return;
      }
      // Le sursaut à l'arrivée, c'est ce qui fait la bulle de BD : elle ne se
      // fond pas, elle apparaît d'un coup.
      animate(el, {
        opacity: [0, 1],
        scale: [0.5, 1],
        rotate: [-5, 0],
        duration: 620,
        ease: 'outBack(2.6)',
      });
    }

    // ── Contrôles ──────────────────────────────────────────────────────────
    const controles = new OrbitControls(camera, renderer.domElement);
    controles.target.set(centreX, centreY, 0);
    controles.enablePan = false;
    // Le zoom natif d'OrbitControls reste coupé : il avale l'événement `wheel`,
    // et depuis que l'accueil défile la page restait bloquée sur le hero. Le
    // zoom est réimplanté plus bas, sous touche de commande — la molette nue
    // appartient à la page.
    controles.enableZoom = false;
    controles.enableRotate = true;
    controles.minPolarAngle = Math.PI * 0.18;
    controles.maxPolarAngle = Math.PI * 0.49;
    // Pas de bride en azimut : la scène doit pouvoir faire un tour complet.
    controles.enableDamping = true;
    controles.dampingFactor = 0.12;
    // Les bornes de zoom suivent le cadrage : en dur, elles écrasaient la
    // distance calculée sur les écrans étroits, où le mur demande du recul.
    controles.minDistance = distance * 0.45;
    controles.maxDistance = distance * 2.2;
    // Pas de rotation automatique : la scène attend qu'on la prenne en main.
    controles.autoRotate = false;

    /**
     * Le curseur est la seule chose qui dise « cette image se manipule ». La
     * main ouverte au survol, fermée pendant le glissé, le doigt sur une
     * brique : trois états, aucun texte à lire.
     */
    const curseur = (etat: 'main' | 'prise' | 'lien') => {
      renderer.domElement.style.cursor =
        etat === 'prise' ? 'grabbing' : etat === 'lien' ? 'pointer' : 'grab';
    };
    let surUnLien = false;
    curseur('main');
    controles.addEventListener('start', () => curseur('prise'));
    controles.addEventListener('end', () => curseur(surUnLien ? 'lien' : 'main'));

    /**
     * Le zoom, à la molette **avec Ctrl ou ⌘**. C'est la convention des cartes,
     * et c'est la seule qui laisse la molette nue faire descendre la page. On
     * ne préempte l'événement que si la touche est enfoncée.
     */
    const surMolette = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey) || vol.actif) return;
      e.preventDefault();
      const versCible = camera.position.clone().sub(controles.target);
      const d = THREE.MathUtils.clamp(
        versCible.length() * (1 + Math.sign(e.deltaY) * 0.12),
        controles.minDistance,
        controles.maxDistance,
      );
      camera.position.copy(controles.target).add(versCible.setLength(d));
      controles.update();
      renderer.render(scene, camera);
    };
    renderer.domElement.addEventListener('wheel', surMolette, { passive: false });

    // ── La plongée dans une brique ─────────────────────────────────────────
    /**
     * On ne s'arrête pas au centre de la brique : les faces sont en
     * `FrontSide`, on verrait au travers depuis l'intérieur. On stoppe juste
     * devant, là où elle remplit le champ, et le voile d'encre couvre la
     * bascule de page.
     */
    const vol = {
      actif: false,
      debut: 0,
      href: '',
      depuis: new THREE.Vector3(),
      vers: new THREE.Vector3(),
      cibleDepuis: new THREE.Vector3(),
      cibleVers: new THREE.Vector3(),
    };

    /**
     * Distance d'arrêt : un peu plus que la demi-largeur de la brique. Le rayon
     * était calé sur le cube ; une brique fait deux cubes de long, s'arrêter à
     * 0,55 cube reviendrait à finir la course à l'intérieur.
     */
    const ARRET = BRIQUE.largeur * 0.62;

    const plonger = (groupe: THREE.Object3D, bloc: BlocLien) => {
      if (vol.actif) return;
      if (reduit) {
        window.location.href = bloc.href;
        return;
      }
      controles.enabled = false;
      survolRef.current(null);

      const centre = groupe.getWorldPosition(new THREE.Vector3());
      vol.actif = true;
      vol.debut = performance.now();
      vol.href = bloc.href;
      vol.depuis.copy(camera.position);
      vol.cibleDepuis.copy(controles.target);
      vol.cibleVers.copy(centre);
      vol.vers.copy(camera.position).sub(centre).normalize().multiplyScalar(ARRET).add(centre);
    };

    // ── Boucle de rendu ────────────────────────────────────────────────────
    // Permanente, parce que la rotation au repos et l'amortissement en ont
    // besoin — mais on ne redessine que si quelque chose a bougé.
    let boucle = 0;
    const animer = () => {
      boucle = requestAnimationFrame(animer);

      if (vol.actif) {
        const p = Math.min(1, (performance.now() - vol.debut) / VOL_MS);
        // Accélération franche : on tombe dans le bloc, on ne s'en approche pas.
        const e = p * p * p;
        camera.position.lerpVectors(vol.depuis, vol.vers, e);
        controles.target.lerpVectors(vol.cibleDepuis, vol.cibleVers, e);
        camera.lookAt(controles.target);
        if (voileRef.current) {
          // Le voile ne monte que sur le dernier cinquième : plus tôt, il
          // noircissait l'écran avant qu'on ait vu la face du bloc le remplir,
          // et la plongée perdait son point d'arrivée.
          voileRef.current.style.opacity = String(Math.max(0, (p - 0.8) / 0.2));
        }
        renderer.render(scene, camera);
        if (p >= 1) {
          vol.actif = false;
          window.location.href = vol.href;
        }
        return;
      }

      if (controles.update()) {
        renderer.render(scene, camera);
        // La bulle est accrochée à un point de la scène : elle doit suivre
        // dans la même image que le rendu, sinon elle traîne d'une frame.
        placerBulle();
      }
    };
    animer();

    // La page cachée ne s'anime pas.
    const surVisibilite = () => {
      if (document.hidden) {
        cancelAnimationFrame(boucle);
        boucle = 0;
      } else if (!boucle) {
        animer();
      }
    };
    document.addEventListener('visibilitychange', surVisibilite);

    // ── Pointeur ───────────────────────────────────────────────────────────
    const viser = (e: PointerEvent) => {
      const r = conteneur.getBoundingClientRect();
      pointeur.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
      rayon.setFromCamera(pointeur, camera);
      return rayon.intersectObjects(objets, false);
    };

    const surDeplacement = (e: PointerEvent) => {
      if (vol.actif) return;
      const premier = viser(e)[0];
      const vise = premier ? blocsParMesh.get(premier.object) : undefined;
      surUnLien = !!vise;
      ombrer(vise ? vise.groupe : null);
      if (vise) {
        curseur('lien');
        const r = conteneur.getBoundingClientRect();
        survolRef.current({ bloc: vise.bloc, x: e.clientX - r.left, y: e.clientY - r.top });
      } else {
        curseur('main');
        survolRef.current(null);
      }
    };

    const surClic = (e: PointerEvent) => {
      if (vol.actif) return;
      const premier = viser(e)[0];
      if (!premier) return;
      const vise = blocsParMesh.get(premier.object);
      if (vise) plonger(vise.groupe, vise.bloc);
    };

    const surRedimensionnement = () => {
      const l = conteneur.clientWidth;
      const h = conteneur.clientHeight;
      if (!l || !h || vol.actif) return;
      camera.aspect = l / h;
      distance = cadrer(l);
      controles.minDistance = distance * 0.45;
      controles.maxDistance = distance * 2.2;
      camera.updateProjectionMatrix();
      controles.update();
      renderer.setSize(l, h);
      renderer.render(scene, camera);
    };

    renderer.domElement.addEventListener('pointermove', surDeplacement);
    renderer.domElement.addEventListener('pointerdown', surClic);
    window.addEventListener('resize', surRedimensionnement);

    renderer.render(scene, camera);

    return () => {
      cancelAnimationFrame(boucle);
      window.clearTimeout(bulleMinuterie);
      declencheurRef.current = null;
      renderer.domElement.removeEventListener('wheel', surMolette);
      figures.annuler();
      figures.disposer();
      for (const j of jetablesBriques) j.dispose();
      document.removeEventListener('visibilitychange', surVisibilite);
      renderer.domElement.removeEventListener('pointermove', surDeplacement);
      renderer.domElement.removeEventListener('pointerdown', surClic);
      window.removeEventListener('resize', surRedimensionnement);
      controles.dispose();
      renderer.domElement.parentNode?.removeChild(renderer.domElement);
      renderer.dispose();
      geoCube.dispose();
      geoPlan.dispose();
      matBlanc.dispose();
      matOr.dispose();
      grille.dispose();
    };
  }, []);

  return (
    <div className="gna-voxel">
      <style>{CSS}</style>

      <div ref={conteneurRef} className="gna-voxel__canvas" />
      <div className="gna-voxel__fondu" />
      <div ref={voileRef} className="gna-voxel__voile" />

      {/* Ce que dit le curseur, écrit une fois. La bulle de l'enseigne, elle,
          annonce ce que les briques font — voir `components/Site/Enseigne`. */}
      <p className="gna-voxel__aide gna-voxel__texte">
        <strong>Faites glisser pour tourner autour de la pièce.</strong>
        <br />
        Ctrl (ou ⌘) + molette pour vous en approcher.
      </p>

      {/* La bulle du bonhomme au téléphone. Sa position vient de la 3D, et elle
          ne se referme jamais : elle appartient à la scène. Transparente au
          pointeur, pour ne pas gêner la prise en main de la pièce. */}
      <div ref={ancreRef} className="gna-voxel__ancre" aria-hidden="true">
        <div ref={bulleRef} className="gna-voxel__bulle">
          Chaque <b>brique dorée</b> mène à une section du site.
        </div>
      </div>

      {/* Le nom de la section est gravé sur la brique : l'étiquette ne répète
          plus le libellé, elle n'apporte que la ligne qui le précise. */}
      {survol && (
        <div className="gna-voxel__etiquette" style={{ left: survol.x, top: survol.y }}>
          <span>{survol.bloc.theme}</span>
        </div>
      )}

      <div className="gna-voxel__pied">
        <a
          className="gna-voxel__credit gna-voxel__texte"
          href="https://skiper-ui.com"
          target="_blank"
          rel="noreferrer noopener"
        >
          composant : Skiper UI
        </a>
        <GnaMark variant="solid" dotRef={dotRef} className="gna-voxel__mark" />
      </div>
    </div>
  );
}

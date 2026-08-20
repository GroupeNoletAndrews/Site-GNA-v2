import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * figuresEquipe — l'équipe, en LEGO, posée devant le lettrage.
 *
 * ── D'où viennent les modèles ────────────────────────────────────────────────
 * Quatre GLB générés par Tripo, livrés à ~40 Mo pièce pour 1,45 million de
 * triangles chacun — 161 Mo au total, impossible à servir. Ils sont décimés à
 * 24 000 triangles par `scripts/decimer-glb.mjs` (simplificateur meshoptimizer
 * livré avec three.js), ce qui les ramène à 3,6 Mo au total pour une erreur
 * géométrique inférieure à 0,7 %. Les originaux restent dans `assets-source/`,
 * hors du dossier publié.
 *
 * ── Ce qui a été mesuré sur les modèles, et qu'il ne faut pas redécouvrir ────
 *   - chacun tient dans une boîte unitaire, centré sur l'origine, +Y vers le haut ;
 *   - **tous regardent la caméra à 270° de rotation Y** (planche-contact à 0, 90,
 *     180 et 270 : c'est la seule colonne où les quatre figurines sont de face) ;
 *   - une seule maille, un seul MeshStandardMaterial, aucune animation.
 *
 * Le chargement est **différé** : le hero doit s'afficher tout de suite. Les
 * figurines arrivent ensuite, une par une, sans bloquer le premier rendu.
 */

/** Un modèle et sa place dans la scène. Les coordonnées sont en unités de scène. */
export type Figure = {
  fichier: string;
  /** Position au sol : x latéral, z vers la caméra. La figurine est posée sur y = 0. */
  x: number;
  z: number;
  /**
   * Hauteur voulue de la boîte englobante.
   *
   * ⚠️ Elle diffère d'un modèle à l'autre, et c'est **volontaire**. Tripo
   * normalise chaque export dans une boîte unitaire : une figurine seule et un
   * poste de travail complet y tiennent pareil, alors qu'ils n'ont rien de
   * commun. Caler les quatre à la même hauteur de boîte donne quatre bonshommes
   * de tailles différentes — exactement ce qu'il ne faut pas.
   *
   * Ce qui doit être égal, c'est **le bonhomme**, pas la boîte. La hauteur est
   * donc déduite de la part que le personnage occupe dans son propre modèle :
   *   poste-ordinateurs  le bonhomme fait ~46 % de la boîte → 160
   *   poste-plans        ~55 %                              → 136
   *   figure-telephone   100 % (il est seul, et debout)     → 108
   *   poste-portable     ~62 %                              → 122
   * Tous les personnages tombent alors autour de 74 unités, le debout un peu
   * au-dessus — c'est le cas dans la réalité aussi.
   */
  hauteur: number;
  /**
   * Écart au 270° de référence, en degrés.
   *
   * Rien n'oblige les quatre à faire face à la caméra : un bureau ouvert, ce
   * sont des gens tournés les uns vers les autres, pas un peloton aligné. Les
   * écarts vont donc jusqu'à 60° — assez pour que la scène respire, pas au
   * point de ne montrer que des dos.
   */
  biais: number;
};

/**
 * L'implantation.
 *
 * Le plateau n'est pas une estrade devant laquelle on aligne l'équipe : c'est
 * **une pièce**, et le lettrage s'y trouve au milieu. Les postes sont donc
 * répartis tout autour, y compris **derrière** le mur (z négatif) — on ne les
 * découvre qu'en tournant, ce qui est le propre d'une pièce.
 *
 * Personne ne regarde la caméra franchement : chacun est orienté par ce qu'il
 * fait ou par son voisin.
 */
export const FIGURES: Figure[] = [
  // Le poste du programmeur est adossé à la **face extérieure gauche du G**
  // (la lettre occupe x −450 à −200) : le bureau contre la cloison, l'écran
  // tourné vers la pièce. C'est la place naturelle d'un bureau, et c'est lui
  // qui tient le bord gauche de la composition.
  { fichier: '/equipe-3d/poste-ordinateurs.glb', x: -536, z: 112, hauteur: 158, biais: 66 },
  // Les deux autres tiennent le centre, en quinconce de profondeur.
  { fichier: '/equipe-3d/poste-plans.glb', x: -52, z: 412, hauteur: 136, biais: -14 },
  // C'est lui qui porte la bulle : il tient un téléphone, c'est donc lui qui
  // parle. Voir `VoxelHero`, qui l'identifie par ce nom de fichier.
  { fichier: '/equipe-3d/figure-telephone.glb', x: 246, z: 306, hauteur: 108, biais: -36 },
  // Le canapé reste au fond, derrière le lettrage : on l'aperçoit par le
  // contre-poinçon du G — la boucle vide de la lettre — et il ne se donne
  // entièrement qu'en tournant autour de la pièce.
  { fichier: '/equipe-3d/poste-portable.glb', x: -294, z: -300, hauteur: 122, biais: 152 },

  // ── Le décor ─────────────────────────────────────────────────────────
  // Les plantes ne sont pas des personnages : elles bouchent les vides. L'une
  // se glisse derrière le contre-poinçon du A — la boucle vide de la lettre —
  // et ne se voit d'abord que par cette fenêtre.
  { fichier: '/equipe-3d/plante-bureau.glb', x: 366, z: -256, hauteur: 118, biais: 24 },
  { fichier: '/equipe-3d/plante-cactus.glb', x: 532, z: 236, hauteur: 82, biais: -18 },
];

/** Les modèles sont modélisés dos à la caméra ; 270° les retourne vers elle. */
const FACE = 270;

/**
 * Charge les figurines et les ajoute à la scène au fil de l'eau.
 *
 * @param surArrivee appelée après chaque modèle posé, avec le pivot créé et sa
 *                   fiche. La boucle de rendu ne redessine que sur mouvement,
 *                   il faut donc la réveiller ; et l'appelant a besoin du pivot
 *                   pour accrocher quelque chose à une figurine précise.
 * @returns de quoi tout défaire au démontage.
 */
export function chargerFigures(
  scene: THREE.Scene,
  surArrivee: (pivot: THREE.Object3D, figure: Figure) => void,
): { annuler: () => void; disposer: () => void } {
  const loader = new GLTFLoader();
  const poses: THREE.Object3D[] = [];
  let abandonne = false;

  for (const f of FIGURES) {
    loader.load(
      f.fichier,
      (gltf) => {
        if (abandonne) return;
        const modele = gltf.scene;

        // Normalisation : on mesure, on met à l'échelle, on repose au sol. Le
        // modèle est centré sur l'origine mais son bas n'est pas à y = 0 —
        // sans ce recalage les figurines flottent ou s'enfoncent.
        const boite = new THREE.Box3().setFromObject(modele);
        const taille = boite.getSize(new THREE.Vector3());
        const centre = boite.getCenter(new THREE.Vector3());
        const k = f.hauteur / taille.y;

        const pivot = new THREE.Group();
        modele.scale.setScalar(k);
        modele.position.set(-centre.x * k, -boite.min.y * k, -centre.z * k);
        pivot.add(modele);
        pivot.position.set(f.x, 0, f.z);
        pivot.rotation.y = THREE.MathUtils.degToRad(FACE + f.biais);

        // Les matériaux arrivent en PBR ; la scène est éclairée pour du Lambert.
        // On les laisse tels quels — c'est ce qui donne le fini plastique du
        // LEGO — mais on coupe le brillant qui parasite sur fond encre.
        modele.traverse((o) => {
          const maille = o as THREE.Mesh;
          if (!maille.isMesh) return;
          const mat = maille.material as THREE.MeshStandardMaterial;
          if (mat.isMeshStandardMaterial) {
            mat.roughness = 0.92;
            mat.metalness = 0;
          }
          maille.castShadow = false;
          maille.receiveShadow = false;
        });

        scene.add(pivot);
        poses.push(pivot);
        surArrivee(pivot, f);
      },
      undefined,
      // Un modèle manquant ne doit pas emporter le hero : la scène reste
      // parfaitement lisible sans lui.
      () => {},
    );
  }

  return {
    annuler: () => {
      abandonne = true;
    },
    disposer: () => {
      for (const pivot of poses) {
        pivot.traverse((o) => {
          const maille = o as THREE.Mesh;
          if (!maille.isMesh) return;
          maille.geometry.dispose();
          for (const mat of ([] as THREE.Material[]).concat(maille.material)) {
            const m = mat as THREE.MeshStandardMaterial;
            m.map?.dispose();
            m.dispose();
          }
        });
        scene.remove(pivot);
      }
      poses.length = 0;
    },
  };
}

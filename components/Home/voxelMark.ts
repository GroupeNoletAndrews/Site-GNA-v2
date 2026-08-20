/**
 * Le lettrage « GNA » en voxels, dérivé du monogramme lui-même.
 *
 * La matrice n'a pas été dessinée à la main : le SVG de `GnaMark` a été peint
 * puis rastérisé sur des grilles de 3 à 8 rangées, et c'est **5 rangées** qui
 * s'est imposée — c'est la résolution native du dessin. Mesure à l'appui : le N
 * et le A sont des carrés de 446,90625 unités de viewBox et leur fût mesure
 * 89,375, soit exactement un cinquième de la capitale. La grille tombe donc pile
 * sur les axes du tracé, sans crénelage ni seuil arbitraire.
 *
 * Ce qui se perd à cette taille, et qui est assumé : les jonctions arrondies du
 * N et les coins du A deviennent orthogonaux — le voxel est de toute façon un
 * langage à angle droit. La diagonale du N devient un escalier de trois cubes,
 * qui reste lisible parce que les deux fûts verticaux sont intacts.
 *
 * En dessous de 5, deux lettres meurent : à 4 rangées **le A perd sa barre**
 * et devient un « n », et le G perd la sienne et devient un C. Au-dessus, on ne
 * gagne rien : à 6 le point doré devient un pavé de 4 cubes et l'or se met à
 * peser ; à 7 les fûts alternent 1 et 2 cellules et les lettres perdent leur
 * symétrie. Ne pas changer `VOXEL_GNA` sans refaire la rastérisation.
 *
 * Le G est un emprunt : le monogramme n'a pas de G à la taille des capitales,
 * celui-ci vient de la colonne verticale « GROUPE », redressé d'un quart de
 * tour horaire et remis à l'échelle. Il s'harmonise (même grille, même fût
 * d'une unité) mais ce n'est pas un glyphe dessiné par le graphiste à cette
 * taille — à signaler si le lettrage doit être validé par lui.
 */

/** 1 = un cube, 0 = du vide. Rangée 0 en haut. */
export const VOXEL_GNA: number[][] = [
  [1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
  [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
];

/** La cellule du point doré, en [colonne, rangée]. Un seul cube, exprès. */
export const VOXEL_POINT: [number, number] = [12, 2];

export const VOXEL_LARGEUR = VOXEL_GNA[0].length; // 19
export const VOXEL_HAUTEUR = VOXEL_GNA.length; //  5

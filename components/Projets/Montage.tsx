import React from 'react';
import { Piece, Projet, RANGS_MAX, numero, plan } from './projets';

/**
 * Montage — une étape de la notice : des briques sur une plaque.
 *
 * Le site parle brique : le hero est une pile 2×4 en trois dimensions, le
 * formulaire de contact une pile de champs-briques. La page des projets
 * reprend l'objet une troisième fois, en **montage** : chaque projet est une
 * petite construction, une brique par service engagé, gravée de son nom,
 * posée sur sa plaque — comme l'étape d'une notice de montage, qui ne montre
 * jamais la boîte mais ce qu'on construit.
 *
 * Tout est dessiné avec la brique CSS de `FormulaireContact` (face, tenons,
 * joint), reprise ici à l'identique : mêmes rapports de la vraie brique LEGO,
 * mêmes dégradés, mêmes ombres. Ce fichier ne porte que ce qui est commun aux
 * trois emplois de la brique sur la page — la tuile de la grille, l'encadré
 * des pièces (les filtres) et la plaque du panneau — et exporte son CSS pour
 * que la page l'injecte **une seule fois** (neuf tuiles qui chacune
 * réinjecteraient ce bloc, ce serait neuf feuilles de style pour rien).
 *
 * ── Les cotes ne sont pas dessinées, elles sont dérivées ────────────────────
 * Comme partout : une seule constante, `--pas`, l'entraxe de deux tenons, et
 * les rapports de la vraie brique — corps de 1,2 pas, tenon de 0,6 de diamètre
 * haut de 0,225, paroi de 0,2, jeu de 0,025, congé de 0,18. La scène pose
 * `--pas: 100cqw / --n` (n tenons sur la largeur, **toujours pair**) ; l'encadré
 * pose un `--pas` fixe. La brique elle-même ne sait pas d'où vient le pas.
 *
 * ── Le plan ─────────────────────────────────────────────────────────────────
 * `plan()` (dans `projets.ts`) pose la brique la plus longue au sol, et les
 * rangs impairs glissent d'un tenon : c'est l'appareil d'un mur, les joints
 * ne s'alignent pas. La brique du rang k est peinte au-dessus de celle du
 * rang k − 1, si bien que seuls ses tenons **découverts** se voient — comme
 * sur un vrai montage. Au survol de la tuile, la page écarte les rangs d'une
 * course entière (vue éclatée) ; dans le panneau, les briques tombent une à
 * une et l'or arrive au dernier tenon posé (`assemblage`).
 *
 * Le coin haut-droit du dégagement est laissé libre : la page y pose le logo
 * du client (hors de la scène, qui est décorative — le logo, lui, se lit).
 */

export const OUT_QUINT = 'cubic-bezier(0.23, 1, 0.32, 1)';

/** La cadence du formulaire de contact, reprise pour que la maison n'ait qu'une horloge. */
export const EMBOITEMENT_MS = 380;
/** L'écart d'une brique à la suivante quand elles tombent — celui de la pile du contact. */
export const CHUTE_PAS_MS = 110;

/**
 * Les jetons de la brique, tous dérivés de --pas par les rapports de la vraie
 * brique. --pas lui-même est posé par l'emploi : la scène le tire de sa
 * largeur, l'encadré le fixe. Exportés pour que la page puisse les poser sur
 * un nœud à elle (le socle de l'encadré des pièces, qui n'est pas une brique).
 */
export const JETONS_CSS = `
    --assise:   calc(var(--pas) * 1.2);
    --tenon-d:  calc(var(--pas) * 0.6);
    --tenon-h:  calc(var(--pas) * 0.225);
    --paroi:    calc(var(--pas) * 0.2);
    --jeu:      max(1px, calc(var(--pas) * 0.025));
    --r:        calc(var(--pas) * 0.18);
    --air:      calc(var(--pas) * 0.20);
    --course:   calc(var(--tenon-h) + var(--air));
    --tenon-x0: calc((var(--pas) - var(--tenon-d)) / 2);
    --tenon-x1: calc(var(--tenon-x0) + var(--tenon-d));
    --socle-h:  calc(var(--pas) * 0.28);`;

export const MONTAGE_CSS = `
  /* ── Les jetons ── voir JETONS_CSS. */
  .gna-piece, .gna-montage { ${JETONS_CSS} }

  /* ── La brique ──────────────────────────────────────────────────────────
     --l : sa longueur en tenons. Elle fait exactement l pas de large et une
     assise de haut ; ses tenons vivent HORS de sa boîte, au-dessus.
     ⚠️ JAMAIS overflow: hidden sur elle ni sur ce qui la contient de près :
     les tenons disparaîtraient et il ne resterait qu'une dalle. */
  .gna-piece { position: relative; display: block;
    width: calc(var(--l) * var(--pas)); height: var(--assise); }

  /* Le modelé, verbatim de .gna-brique__face : encre à peine relevée, lustre
     en haut, ombre en bas, la paroi gauche dans l'ombre (la lumière de la
     scène 3D vient d'en haut, à droite, devant). Congés en bas seulement :
     l'arête qui porte les tenons est franche. */
  .gna-piece__face { position: absolute; inset: 0; border-radius: 0 0 var(--r) var(--r);
    background-color: #111111;
    background-image:
      linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.24) 100%),
      linear-gradient(90deg,  rgba(0,0,0,0.30) 0, rgba(0,0,0,0) var(--paroi)),
      linear-gradient(270deg, rgba(255,255,255,0.05) 0, rgba(255,255,255,0) var(--paroi));
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.55),
                0 10px 22px -12px rgba(0,0,0,0.85); }

  /* Le jeu de 0,2 mm en bas de la face — c'est lui qui claque au contact. */
  .gna-piece__joint { position: absolute; left: 0; right: 0; bottom: 0; height: var(--jeu);
    border-radius: 0 0 var(--r) var(--r); background: rgba(255,255,255,0.08);
    transition: background 200ms ease; }

  /* Les tenons : de face, des fûts à sommet plat. Un seul élément, deux
     couches croisées à l'opacité — blanche au repos, or quand la brique est
     emboîtée. La taille est un POURCENTAGE de la brique (100 % / l) : un
     background-size fractionnaire accumulerait l'arrondi sur huit tenons. */
  .gna-piece__tenons { position: absolute; left: 0; right: 0; top: calc(var(--tenon-h) * -1);
    height: var(--tenon-h); pointer-events: none; }
  .gna-piece__tenons::before, .gna-piece__tenons::after { content: ""; position: absolute; inset: 0;
    background-repeat: repeat-x, repeat-x;
    background-size: calc(100% / var(--l)) 1px, calc(100% / var(--l)) 100%;
    background-position: 0 0, 0 0;
    transition: opacity ${EMBOITEMENT_MS}ms ease; }
  .gna-piece__tenons::before { opacity: 0.62;
    background-image:
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(255,255,255,0.22) var(--tenon-x0) var(--tenon-x1),
                             transparent var(--tenon-x1)),
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(255,255,255,0.06) var(--tenon-x0),
                             rgba(255,255,255,0.17) calc(var(--tenon-x0) + var(--tenon-d) * 0.6),
                             rgba(255,255,255,0.08) var(--tenon-x1),
                             transparent var(--tenon-x1)); }
  /* Les valeurs de la couche or sont volontairement basses (cf. le contact) :
     une rangée d'or à pleine intensité, c'est un ruban de chantier. */
  .gna-piece__tenons::after { opacity: 0;
    background-image:
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(253,184,0,0.55) var(--tenon-x0) var(--tenon-x1),
                             transparent var(--tenon-x1)),
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(253,184,0,0.16) var(--tenon-x0),
                             rgba(253,184,0,0.40) calc(var(--tenon-x0) + var(--tenon-d) * 0.6),
                             rgba(253,184,0,0.20) var(--tenon-x1),
                             transparent var(--tenon-x1)); }

  /* La gravure : le nom du service sur la face, comme les briques d'or du hero
     — lourde, serrée, AU FER À GAUCHE (centrée, chaque rang commencerait
     ailleurs et le montage prendrait un air de drapeau). Blanc de texte sur
     encre ; l'or ne vient que si la pièce est celle du filtre.
     Le corps suit le pas et reste borné : à 27 px de pas, « Solutions
     numériques » tient sur ses 8 tenons avec de la marge — vérifié à l'écran. */
  .gna-piece__gravure { position: absolute; inset: 0; z-index: 2;
    display: flex; align-items: center; padding-inline: calc(var(--pas) * 0.6);
    font-family: 'Satoshi', 'Inter', sans-serif; font-weight: 700;
    font-size: clamp(0.62rem, calc(var(--pas) * 0.42), 0.8rem); line-height: 1;
    letter-spacing: -0.02em; white-space: nowrap; overflow: hidden;
    color: rgba(255,255,255,0.72); transition: color 320ms ease; }

  /* La pièce choisie dans l'encadré se nomme en or dans chaque montage — sur
     la gravure seulement, jamais sur ses tenons : ils sont le plus souvent
     recouverts, et quatre rangées d'or d'un coup enterreraient la règle
     « l'or est rare ». Le joint monte au palier des traits : elle est engagée. */
  .gna-piece[data-choisie="true"] .gna-piece__gravure { color: #fdb800; }
  .gna-piece[data-choisie="true"] .gna-piece__joint { background: rgba(255,255,255,0.20); }

  /* ── La scène ───────────────────────────────────────────────────────────
     --n tenons de large, pair ; --pas en découle. Sa hauteur est CONSTANTE
     d'une tuile à l'autre (le plus haut montage fixe --rangs-max) pour que
     les rangées de la grille s'alignent : --tete pas de dégagement en haut
     (la place de la vue éclatée), les tenons du sommet, les rangs, la plaque. */
  .gna-montage { position: relative; --n: 10; --tete: 2;
    --pas: calc(100cqw / var(--n));
    height: calc(var(--pas) * var(--tete) + var(--tenon-h)
               + var(--assise) * var(--rangs-max, ${RANGS_MAX}) + var(--socle-h)); }

  /* La brique du rang k, centrée sur la largeur puis décalée de son appareil.
     (n − l) / 2 est entier : n et l sont pairs. z-index par rang : la brique
     du dessus recouvre les tenons de celle du dessous, sauf ceux qui dépassent
     — exactement ce qu'on voit sur un vrai montage. */
  .gna-montage__brique { position: absolute;
    left: calc(((var(--n) - var(--l)) / 2 + var(--d, 0)) * var(--pas));
    bottom: calc(var(--socle-h) + var(--k) * var(--assise));
    z-index: calc(var(--k) + 1);
    transition: transform ${EMBOITEMENT_MS}ms ${OUT_QUINT} 0ms; }

  /* La plaque. Ce n'est pas une brique : pas de tenons, c'est un socle — celui
     du contact, débordant d'un tenon de chaque côté de la brique du sol. */
  .gna-montage__socle { position: absolute; bottom: 0; height: var(--socle-h);
    left: calc(((var(--n) - var(--l0)) / 2 - 1) * var(--pas));
    width: calc((var(--l0) + 2) * var(--pas));
    background: #0d0d0d; border-radius: 0 0 var(--r) var(--r);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 24px 60px -20px rgba(0,0,0,0.9); }
  /* Dans le panneau, la plaque est une plaque de base : toute la largeur. */
  .gna-montage--plaque .gna-montage__socle { left: 0; width: 100%; border-radius: 0; }
  .gna-montage--plaque { --tete: 1.5; }

  /* La plaque vide (la dernière case, « Votre projet, ici. ») : un socle et
     une rangée de tenons libres dessus — une plaque de base sans rien. */
  .gna-montage--vide .gna-montage__socle .gna-piece__tenons { top: calc(var(--tenon-h) * -1); }

  /* Le numéro de l'étape, en filigrane dans le dégagement. */
  .gna-montage__numero { position: absolute; left: 0; top: 0;
    font-family: 'Satoshi', 'Inter', sans-serif; font-weight: 700; line-height: 1;
    font-size: clamp(1.5rem, calc(var(--pas) * 1.1), 2.4rem); letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums; color: rgba(255,255,255,0.10); }

  /* ── L'assemblage (le panneau) ──────────────────────────────────────────
     Les briques tombent une à une, de bas en haut, à la cadence de la pile du
     contact. Le joint claque 80 ms avant l'arrêt — c'est cette avance qui fait
     lire l'arrivée comme un contact et non comme un arrêt. Et l'or n'arrive
     qu'au dernier tenon posé : ceux du sommet, une fois la dernière brique
     assise. --depart est l'avance donnée au glissement du panneau. */
  /* ⚠️ backwards, pas both : avec both, chaque brique et les deux tenons du
     sommet restent des calques composés tant que le panneau est ouvert, bien
     après la fin de l'animation. Les états finaux sont donc écrits en règles
     de base — l'animation part de sa première image pendant le délai, et
     rend la main à ces règles en finissant, sans couture. C'est aussi ce que
     le mouvement réduit affiche, animation coupée. */
  .gna-montage--assemblage .gna-piece__joint { background: rgba(255,255,255,0.20); }
  .gna-montage--assemblage .is-sommet .gna-piece__tenons::before { opacity: 0; }
  .gna-montage--assemblage .is-sommet .gna-piece__tenons::after { opacity: 0.72; }

  .gna-montage--assemblage .gna-montage__brique {
    animation: gna-montage-pose ${EMBOITEMENT_MS}ms ${OUT_QUINT} backwards;
    animation-delay: calc(var(--depart, 0ms) + var(--k) * ${CHUTE_PAS_MS}ms); }
  .gna-montage--assemblage .gna-piece__joint {
    animation: gna-piece-clac ${EMBOITEMENT_MS}ms ${OUT_QUINT} backwards;
    animation-delay: calc(var(--depart, 0ms) + var(--k) * ${CHUTE_PAS_MS}ms + 300ms); }
  .gna-montage--assemblage .is-sommet .gna-piece__tenons::before {
    animation: gna-montage-blanc 320ms ease backwards; animation-delay: var(--or); }
  .gna-montage--assemblage .is-sommet .gna-piece__tenons::after {
    animation: gna-montage-or 320ms ease backwards; animation-delay: var(--or); }
  .gna-montage--assemblage {
    --or: calc(var(--depart, 0ms) + (var(--rangs) - 1) * ${CHUTE_PAS_MS}ms + ${EMBOITEMENT_MS}ms); }

  @keyframes gna-montage-pose {
    from { transform: translateY(calc(var(--pas) * -2.4)); opacity: 0; }
    30%  { opacity: 1; }
    to   { transform: none; opacity: 1; } }
  @keyframes gna-piece-clac {
    0%, 26% { background: rgba(255,255,255,0.08); }
    34%     { background: rgba(255,255,255,0.34); }
    100%    { background: rgba(255,255,255,0.20); } }
  @keyframes gna-montage-or    { from { opacity: 0; }    to { opacity: 0.72; } }
  @keyframes gna-montage-blanc { from { opacity: 0.62; } to { opacity: 0; } }

  /* Mouvement réduit : on supprime le trajet, jamais l'information. Les états
     finaux sont ceux des règles de base ci-dessus — briques en place, or au
     sommet, joints fermés. */
  @media (prefers-reduced-motion: reduce) {
    .gna-montage--assemblage .gna-montage__brique,
    .gna-montage--assemblage .gna-piece__joint,
    .gna-montage--assemblage .is-sommet .gna-piece__tenons::before,
    .gna-montage--assemblage .is-sommet .gna-piece__tenons::after { animation: none; }
    .gna-piece__tenons::before, .gna-piece__tenons::after, .gna-piece__gravure,
    .gna-piece__joint, .gna-montage__brique { transition-duration: 1ms !important; }
  }
`;

/* ────────────────────────────────────────────────────────────────────────
   Une brique
   ──────────────────────────────────────────────────────────────────────── */

type BriqueProps = {
  piece: Piece;
  /** La pièce du filtre : sa gravure passe à l'or. */
  choisie?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Une brique gravée du nom de sa pièce. Elle ne se positionne pas elle-même :
 * la scène la pose par `.gna-montage__brique`, l'encadré la laisse dans le
 * flux. Des `span` partout pour pouvoir vivre dans un `<label>`.
 */
export function Brique({ piece, choisie = false, className = '', style }: BriqueProps) {
  return (
    <span
      className={`gna-piece ${className}`}
      data-choisie={choisie}
      style={{ ['--l' as string]: piece.longueur, ...style }}
    >
      <span className="gna-piece__face" />
      <span className="gna-piece__tenons" />
      <span className="gna-piece__joint" />
      <span className="gna-piece__gravure">{piece.libelle}</span>
    </span>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   Un montage
   ──────────────────────────────────────────────────────────────────────── */

type MontageProps = {
  projet: Projet;
  /** La pièce du filtre, pour nommer sa brique en or. */
  choisie?: string | null;
  /** Les briques tombent à l'arrivée — le panneau. */
  assemblage?: boolean;
  /** L'avance donnée à l'assemblage, en ms (le temps du glissement du panneau). */
  depart?: number;
  /** Plaque de base pleine largeur et dégagement réduit — le panneau. */
  plaque?: boolean;
  /**
   * Le nombre de rangs qui fixe la hauteur de la scène. Dans la grille, le
   * plus haut montage de la page (rangées alignées) ; dans le panneau, celui
   * du projet (rien à aligner).
   */
  rangsMax?: number;
  className?: string;
};

/**
 * La scène est décorative : les services sont écrits en clair à côté, dans la
 * légende de la tuile et dans le panneau. D'où `aria-hidden`.
 */
export default function Montage({
  projet,
  choisie = null,
  assemblage = false,
  depart = 0,
  plaque = false,
  rangsMax = RANGS_MAX,
  className = '',
}: MontageProps) {
  const rangs = plan(projet);
  const l0 = rangs[0]?.piece.longueur ?? 8;
  const classes = [
    'gna-montage',
    assemblage && 'gna-montage--assemblage',
    plaque && 'gna-montage--plaque',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      aria-hidden="true"
      style={{
        ['--l0' as string]: l0,
        ['--rangs' as string]: rangs.length,
        ['--rangs-max' as string]: rangsMax,
        ['--depart' as string]: `${depart}ms`,
      }}
    >
      <span className="gna-montage__numero">{numero(projet)}</span>
      <span className="gna-montage__socle" />
      {rangs.map(({ piece, k, d }) => (
        <Brique
          key={piece.id}
          piece={piece}
          choisie={choisie === piece.id}
          className={`gna-montage__brique${k === rangs.length - 1 ? ' is-sommet' : ''}`}
          style={{ ['--k' as string]: k, ['--d' as string]: d }}
        />
      ))}
    </div>
  );
}

/**
 * La plaque vide de la dernière case : un socle, une rangée de tenons libres,
 * et le numéro d'après — la prochaine étape est à prendre.
 */
export function MontageVide({ numero: num, rangsMax = RANGS_MAX }: { numero: string; rangsMax?: number }) {
  return (
    <div
      className="gna-montage gna-montage--vide"
      aria-hidden="true"
      style={{ ['--l0' as string]: 8, ['--rangs-max' as string]: rangsMax }}
    >
      <span className="gna-montage__numero">{num}</span>
      <span className="gna-montage__socle" style={{ ['--l' as string]: 10 }}>
        <span className="gna-piece__tenons" />
      </span>
    </div>
  );
}

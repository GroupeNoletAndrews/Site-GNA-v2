import React from 'react';
import { Projet, plan } from './projets';

/**
 * Montage — la brique de la page « Nos projets », et le petit montage qu'on
 * en fait pour chaque projet.
 *
 * Le site parle brique : le hero est une pile 2×4 en trois dimensions, le
 * formulaire de contact une pile de champs-briques. La notice d'un projet
 * (`Notice.tsx`) reprend l'objet trois fois — la liste des pièces (chaque
 * service dessiné en petite brique), le montage (une brique par service, qui
 * tombent une à une) et l'image du livrable, posée comme une brique imprimée,
 * tenons en haut.
 *
 * Tout est dessiné avec la brique CSS de `FormulaireContact` (face, tenons,
 * joint), reprise ici à l'identique : mêmes rapports de la vraie brique LEGO,
 * mêmes dégradés, mêmes ombres. Ce fichier exporte son CSS pour que la page
 * l'injecte **une seule fois**, quel que soit le nombre de briques à l'écran.
 *
 * ── Les cotes ne sont pas dessinées, elles sont dérivées ────────────────────
 * Comme partout : une seule constante, `--pas`, l'entraxe de deux tenons, et
 * les rapports de la vraie brique — corps de 1,2 pas, tenon de 0,6 de diamètre
 * haut de 0,225, paroi de 0,2, jeu de 0,025, congé de 0,18. Le montage pose
 * `--pas: 100cqw / --n` (n tenons sur la largeur, **toujours pair**) ; l'image
 * fait de même avec son propre conteneur, la liste des pièces fixe un pas de
 * 12 px. La brique elle-même ne sait pas d'où vient le pas.
 *
 * ── Le plan ─────────────────────────────────────────────────────────────────
 * `plan()` (dans `projets.ts`) pose la brique la plus longue au sol, et les
 * rangs impairs glissent d'un tenon : c'est l'appareil d'un mur, les joints
 * ne s'alignent pas. La brique du rang k est peinte au-dessus de celle du
 * rang k − 1, si bien que seuls ses tenons **découverts** se voient — comme
 * sur un vrai montage.
 *
 * ── L'assemblage ────────────────────────────────────────────────────────────
 * La plaque attend, vide, que le montage entre dans la vue ; alors les
 * briques tombent une à une, de bas en haut, et l'or arrive au dernier tenon
 * posé. C'est la notice qui décide du moment (`assemble`).
 */

export const OUT_QUINT = 'cubic-bezier(0.23, 1, 0.32, 1)';

/** La cadence du formulaire de contact, reprise pour que la maison n'ait qu'une horloge. */
export const EMBOITEMENT_MS = 380;
/** L'écart d'une brique à la suivante quand elles tombent — celui de la pile du contact. */
export const CHUTE_PAS_MS = 110;

/**
 * Les jetons de la brique, tous dérivés de --pas par les rapports de la vraie
 * brique. Exportés pour que l'image du livrable les pose sur un nœud à elle :
 * ses tenons en ont besoin, et ce n'est pas une brique.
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
     background-size fractionnaire accumulerait l'arrondi d'un tenon à l'autre. */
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

  /* La gravure : comme les briques d'or du hero — lourde, serrée, AU FER À
     GAUCHE (centrée, chaque rang commencerait ailleurs et le montage prendrait
     un air de drapeau). Blanc de texte sur encre. Le corps suit le pas et
     reste borné. */
  .gna-piece__gravure { position: absolute; inset: 0; z-index: 2;
    display: flex; align-items: center; padding-inline: calc(var(--pas) * 0.6);
    font-family: 'Satoshi', 'Inter', sans-serif; font-weight: 700;
    font-size: clamp(0.62rem, calc(var(--pas) * 0.42), 0.8rem); line-height: 1;
    letter-spacing: -0.02em; white-space: nowrap; overflow: hidden;
    color: rgba(255,255,255,0.72); transition: color 320ms ease; }

  /* ── Le montage ─────────────────────────────────────────────────────────
     --n tenons de large, pair ; --pas en découle. Sa hauteur : un peu de
     dégagement (--tete), les tenons du sommet, les rangs, la plaque. */
  .gna-montage { position: relative; --n: 10; --tete: 0.6;
    --pas: calc(100cqw / var(--n));
    height: calc(var(--pas) * var(--tete) + var(--tenon-h)
               + var(--assise) * var(--rangs) + var(--socle-h)); }

  /* La brique du rang k, centrée sur la largeur puis décalée de son appareil.
     (n − l) / 2 est entier : n et l sont pairs. z-index par rang : la brique
     du dessus recouvre les tenons de celle du dessous, sauf ceux qui dépassent
     — exactement ce qu'on voit sur un vrai montage. */
  .gna-montage__brique { position: absolute;
    left: calc(((var(--n) - var(--l)) / 2 + var(--d, 0)) * var(--pas));
    bottom: calc(var(--socle-h) + var(--k) * var(--assise));
    z-index: calc(var(--k) + 1); }

  /* La plaque. Ce n'est pas une brique : pas de tenons, c'est un socle — celui
     du contact, débordant d'un tenon de chaque côté de la brique du sol. */
  .gna-montage__socle { position: absolute; bottom: 0; height: var(--socle-h);
    left: calc(((var(--n) - var(--l0)) / 2 - 1) * var(--pas));
    width: calc((var(--l0) + 2) * var(--pas));
    background: #0d0d0d; border-radius: 0 0 var(--r) var(--r);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 24px 60px -20px rgba(0,0,0,0.9); }

  /* ── L'assemblage ───────────────────────────────────────────────────────
     Avant : la plaque seule, les briques pas encore là. Puis elles tombent une
     à une, de bas en haut, à la cadence de la pile du contact. Le joint claque
     80 ms avant l'arrêt — c'est cette avance qui fait lire l'arrivée comme un
     contact et non comme un arrêt. Et l'or n'arrive qu'au dernier tenon posé :
     ceux du sommet, une fois la dernière brique assise. */
  .gna-montage--attente .gna-montage__brique { opacity: 0; }

  /* ⚠️ backwards, pas both : avec both, chaque brique et les deux tenons du
     sommet resteraient des calques composés bien après la fin de l'animation.
     Les états finaux sont donc écrits en règles de base — l'animation part de
     sa première image pendant le délai, et rend la main à ces règles en
     finissant, sans couture. C'est aussi ce que le mouvement réduit affiche,
     animation coupée. */
  .gna-montage--assemblage .gna-piece__joint { background: rgba(255,255,255,0.20); }
  .gna-montage--assemblage .is-sommet .gna-piece__tenons::before { opacity: 0; }
  .gna-montage--assemblage .is-sommet .gna-piece__tenons::after { opacity: 0.72; }

  .gna-montage--assemblage .gna-montage__brique {
    animation: gna-montage-pose ${EMBOITEMENT_MS}ms ${OUT_QUINT} backwards;
    animation-delay: calc(var(--k) * ${CHUTE_PAS_MS}ms); }
  .gna-montage--assemblage .gna-piece__joint {
    animation: gna-piece-clac ${EMBOITEMENT_MS}ms ${OUT_QUINT} backwards;
    animation-delay: calc(var(--k) * ${CHUTE_PAS_MS}ms + 300ms); }
  .gna-montage--assemblage .is-sommet .gna-piece__tenons::before {
    animation: gna-montage-blanc 320ms ease backwards; animation-delay: var(--or); }
  .gna-montage--assemblage .is-sommet .gna-piece__tenons::after {
    animation: gna-montage-or 320ms ease backwards; animation-delay: var(--or); }
  .gna-montage--assemblage {
    --or: calc((var(--rangs) - 1) * ${CHUTE_PAS_MS}ms + ${EMBOITEMENT_MS}ms); }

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
    .gna-piece__joint { transition-duration: 1ms !important; }
  }
`;

/* ────────────────────────────────────────────────────────────────────────
   Une brique
   ──────────────────────────────────────────────────────────────────────── */

type BriqueProps = {
  /** La longueur en tenons — un nombre, ou une variable CSS (« var(--l-pile) »). */
  longueur: number | string;
  className?: string;
  style?: React.CSSProperties;
  /** La gravure. Vide : une brique sans impression. */
  children?: React.ReactNode;
};

/**
 * Une brique, gravée de ce qu'on lui donne. Elle ne se positionne pas
 * elle-même : c'est le montage ou la liste des pièces qui la posent. Des `span`
 * partout, pour qu'elle puisse vivre dans un lien.
 */
export function Brique({ longueur, className = '', style, children }: BriqueProps) {
  return (
    <span className={`gna-piece ${className}`} style={{ ['--l' as string]: longueur, ...style }}>
      <span className="gna-piece__face" />
      <span className="gna-piece__tenons" />
      <span className="gna-piece__joint" />
      <span className="gna-piece__gravure">{children}</span>
    </span>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   Un montage
   ──────────────────────────────────────────────────────────────────────── */

type MontageProps = {
  projet: Projet;
  /** Faux : la plaque attend, vide. Vrai : les briques tombent. */
  assemble: boolean;
  className?: string;
};

/**
 * Le montage est décoratif : les services sont écrits en clair juste en
 * dessous, avec ce que chacun a fait. D'où `aria-hidden`.
 */
export default function Montage({ projet, assemble, className = '' }: MontageProps) {
  const rangs = plan(projet);
  const l0 = rangs[0]?.piece.longueur ?? 8;

  return (
    <div
      className={`gna-montage ${assemble ? 'gna-montage--assemblage' : 'gna-montage--attente'} ${className}`}
      aria-hidden="true"
      style={{ ['--l0' as string]: l0, ['--rangs' as string]: rangs.length }}
    >
      <span className="gna-montage__socle" />
      {rangs.map(({ piece, k, d }) => (
        <Brique
          key={piece.id}
          longueur={piece.longueur}
          className={`gna-montage__brique${k === rangs.length - 1 ? ' is-sommet' : ''}`}
          style={{ ['--k' as string]: k, ['--d' as string]: d }}
        >
          {piece.libelle}
        </Brique>
      ))}
    </div>
  );
}

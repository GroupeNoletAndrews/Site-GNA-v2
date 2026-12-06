import React from 'react';
import { Projet, plan } from './projets';

/**
 * Montage — la brique de la page « Nos projets », et le montage qu'on en fait
 * pour chaque projet, étape par étape.
 *
 * Le site parle brique : le hero est une pile 2×4 en trois dimensions, le
 * formulaire de contact une pile de champs-briques. La notice d'un projet
 * (`Notice.tsx`) est une **notice de montage**, page à page : chaque service
 * est une brique, chaque étape en pose une. Ce fichier dessine la brique et le
 * montage ; la notice décide quelle étape montrer et quand la jouer.
 *
 * Tout est dessiné avec la brique CSS de `FormulaireContact` (face, tenons,
 * joint) : mêmes rapports de la vraie brique LEGO, même modelé. Ce fichier
 * exporte son CSS pour que la page l'injecte **une seule fois**, quel que soit
 * le nombre de briques à l'écran.
 *
 * ⚠️ Les briques vivent sur le PAPIER de la notice, pas sur l'encre du site :
 * leurs tenons sont de la couleur de la brique (des tenons blancs, comme ceux
 * du contact, ne se verraient pas sur une page claire), et les ombres sont
 * plus courtes.
 *
 * ── Les cotes ne sont pas dessinées, elles sont dérivées ────────────────────
 * Comme partout : une seule constante, `--pas`, l'entraxe de deux tenons, et
 * les rapports de la vraie brique — corps de 1,2 pas, tenon de 0,6 de diamètre
 * haut de 0,225, paroi de 0,2, jeu de 0,025, congé de 0,18. Le montage pose
 * `--pas: 100cqw / --n` (n tenons sur la largeur, **toujours pair**) ; les
 * pièces des encadrés fixent un petit pas en pixels. La brique elle-même ne
 * sait pas d'où vient le pas.
 *
 * ── Le plan ─────────────────────────────────────────────────────────────────
 * `plan()` (dans `projets.ts`) pose la brique la plus longue au sol, et les
 * rangs impairs glissent d'un tenon : c'est l'appareil d'un mur, les joints
 * ne s'alignent pas. La brique du rang k est peinte au-dessus de celle du
 * rang k − 1, si bien que seuls ses tenons **découverts** se voient — comme
 * sur un vrai montage. La plaque a les siens, de part et d'autre.
 *
 * ── Les trois montages de la notice ─────────────────────────────────────────
 *   plan   la plaque vide, et le modèle à venir en pointillés — le point de
 *          départ, avec ce qu'on va bâtir dessus ;
 *   etape  les briques des étapes précédentes, et celle de l'étape EN OR, une
 *          flèche au-dessus : elle tombe quand la page s'ouvre (`actif`) ;
 *   fini   le modèle entier, à l'encre, l'or sur les tenons du sommet.
 * La hauteur est toujours celle du modèle entier : d'une page à l'autre, la
 * plaque ne bouge pas, comme dans une vraie notice.
 */

export const OUT_QUINT = 'cubic-bezier(0.23, 1, 0.32, 1)';

/** La cadence du formulaire de contact, reprise pour que la maison n'ait qu'une horloge. */
export const EMBOITEMENT_MS = 380;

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

/** La chute d'une brique dans la notice : un peu plus longue que l'emboîtement du contact, la page la regarde. */
const CHUTE_MS = 560;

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

  /* Le modelé de .gna-brique__face : encre à peine relevée, lustre en haut,
     ombre en bas, la paroi gauche dans l'ombre (la lumière vient d'en haut, à
     droite, devant). Congés en bas seulement : l'arête qui porte les tenons
     est franche. L'ombre portée est courte : on est sur du papier. */
  .gna-piece__face { position: absolute; inset: 0; border-radius: 0 0 var(--r) var(--r);
    background-color: #151515;
    background-image:
      linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.24) 100%),
      linear-gradient(90deg,  rgba(0,0,0,0.30) 0, rgba(0,0,0,0) var(--paroi)),
      linear-gradient(270deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0) var(--paroi));
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -1px 0 rgba(0,0,0,0.55),
                0 6px 14px -8px rgba(0,0,0,0.55); }

  /* Le jeu de 0,2 mm en bas de la face — c'est lui qui claque au contact. */
  .gna-piece__joint { position: absolute; left: 0; right: 0; bottom: 0; height: var(--jeu);
    border-radius: 0 0 var(--r) var(--r); background: rgba(255,255,255,0.16); }

  /* Les tenons : de face, des fûts à sommet plat, de la couleur de la brique,
     un liseré clair en tête et le reflet à droite du fût. Deux couches
     croisées à l'opacité — l'encre au repos, l'or sur une brique d'or ou au
     sommet d'un modèle fini. La taille est un POURCENTAGE de la brique
     (100 % / l) : un background-size fractionnaire accumulerait l'arrondi
     d'un tenon à l'autre. */
  .gna-piece__tenons { position: absolute; left: 0; right: 0; top: calc(var(--tenon-h) * -1);
    height: var(--tenon-h); pointer-events: none; }
  .gna-piece__tenons::before, .gna-piece__tenons::after { content: ""; position: absolute; inset: 0;
    border-radius: 1px 1px 0 0;
    background-repeat: repeat-x, repeat-x;
    background-size: calc(100% / var(--l)) 1px, calc(100% / var(--l)) 100%;
    background-position: 0 0, 0 0; }
  .gna-piece__tenons::before {
    background-image:
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(255,255,255,0.30) var(--tenon-x0) var(--tenon-x1),
                             transparent var(--tenon-x1)),
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             #101010 var(--tenon-x0),
                             #2e2e2e calc(var(--tenon-x0) + var(--tenon-d) * 0.6),
                             #181818 var(--tenon-x1),
                             transparent var(--tenon-x1)); }
  .gna-piece__tenons::after { opacity: 0;
    background-image:
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(255,255,255,0.65) var(--tenon-x0) var(--tenon-x1),
                             transparent var(--tenon-x1)),
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             #d99800 var(--tenon-x0),
                             #ffcf45 calc(var(--tenon-x0) + var(--tenon-d) * 0.6),
                             #e9a700 var(--tenon-x1),
                             transparent var(--tenon-x1)); }

  /* La gravure : comme les briques d'or du hero — lourde, serrée, AU FER À
     GAUCHE (centrée, chaque rang commencerait ailleurs et le montage prendrait
     un air de drapeau). Le corps suit le pas et reste borné. */
  .gna-piece__gravure { position: absolute; inset: 0; z-index: 2;
    display: flex; align-items: center; padding-inline: calc(var(--pas) * 0.6);
    font-family: 'Satoshi', 'Inter', sans-serif; font-weight: 700;
    font-size: clamp(0.62rem, calc(var(--pas) * 0.42), 0.8rem); line-height: 1;
    letter-spacing: -0.02em; white-space: nowrap; overflow: hidden;
    color: rgba(255,255,255,0.78); }

  /* ── La brique d'or ─────────────────────────────────────────────────────
     Celle de l'étape : la pièce qu'on pose maintenant. L'or des briques du
     hero, gravé à l'encre ; ses tenons sont d'or eux aussi. */
  .gna-piece--or .gna-piece__face { background-color: #fdb800;
    background-image:
      linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 50%, rgba(120,70,0,0.22) 100%),
      linear-gradient(90deg,  rgba(120,70,0,0.26) 0, rgba(120,70,0,0) var(--paroi)),
      linear-gradient(270deg, rgba(255,255,255,0.16) 0, rgba(255,255,255,0) var(--paroi));
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(120,70,0,0.45),
                0 6px 14px -8px rgba(90,55,0,0.6); }
  .gna-piece--or .gna-piece__joint { background: rgba(120,70,0,0.22); }
  .gna-piece--or .gna-piece__tenons::before { opacity: 0; }
  .gna-piece--or .gna-piece__tenons::after { opacity: 1; }
  .gna-piece--or .gna-piece__gravure { color: rgba(10,10,10,0.84); }

  /* ── Le montage ─────────────────────────────────────────────────────────
     --n tenons de large, pair ; --pas en découle. Sa hauteur : le dégagement
     de la flèche (--tete), les tenons du sommet, TOUS les rangs du modèle, la
     plaque. Le conteneur des cqw est celui de la page qui le pose. */
  .gna-montage { position: relative; --n: 10; --tete: 1.9;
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

  /* La plaque : celle du contact, débordant d'un tenon de chaque côté de la
     brique du sol — et ces deux tenons-là se voient. Gris de plaque de base,
     pour que la brique d'encre s'en détache sur le papier. */
  .gna-montage__socle { position: absolute; bottom: 0; height: var(--socle-h); z-index: 0;
    --l: calc(var(--l0) + 2);
    left: calc(((var(--n) - var(--l0)) / 2 - 1) * var(--pas));
    width: calc(var(--l) * var(--pas));
    background: #b9b6ac; border-radius: 0 0 var(--r) var(--r);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.14),
                0 16px 26px -16px rgba(0,0,0,0.5); }
  .gna-montage__socle .gna-piece__tenons::before {
    background-image:
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(255,255,255,0.55) var(--tenon-x0) var(--tenon-x1),
                             transparent var(--tenon-x1)),
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             #a6a399 var(--tenon-x0),
                             #ccc9bf calc(var(--tenon-x0) + var(--tenon-d) * 0.6),
                             #b0ada3 var(--tenon-x1),
                             transparent var(--tenon-x1)); }

  /* ── Le plan : le modèle à venir, en pointillés ─────────────────────────
     Des briques de papier — opaques, pour masquer les tenons du rang du
     dessous comme le ferait une vraie brique — au trait tireté. */
  .gna-montage--plan .gna-piece__face { background: var(--gna-papier, #eeece6);
    border: 1.5px dashed rgba(10,10,10,0.30); box-shadow: none; }
  .gna-montage--plan .gna-piece__joint { display: none; }
  .gna-montage--plan .gna-montage__brique .gna-piece__tenons::before { opacity: 0.16; }
  .gna-montage--plan .gna-piece__gravure { color: rgba(10,10,10,0.40); font-weight: 500; }

  /* ── La flèche de l'étape ───────────────────────────────────────────────
     Au-dessus de la brique d'or, pointée vers elle : « elle va là ». */
  .gna-montage__fleche { position: absolute; z-index: 40; width: 2px; height: calc(var(--pas) * 1.15);
    left: calc(((var(--n) - var(--l)) / 2 + var(--d, 0) + var(--l) / 2) * var(--pas) - 1px);
    bottom: calc(var(--socle-h) + (var(--k) + 1) * var(--assise) + var(--tenon-h) + var(--pas) * 0.22);
    background: rgba(10,10,10,0.78); border-radius: 1px; }
  .gna-montage__fleche::after { content: ""; position: absolute; left: 50%; bottom: 1px;
    width: calc(var(--pas) * 0.3); height: calc(var(--pas) * 0.3);
    border-right: 2px solid rgba(10,10,10,0.78); border-bottom: 2px solid rgba(10,10,10,0.78);
    transform: translateX(-50%) rotate(45deg); transform-origin: 50% 50%; }

  /* ── La pose ────────────────────────────────────────────────────────────
     ⚠️ backwards, pas both : les états finaux sont écrits en règles de base
     ci-dessus — la brique en place, la flèche là, l'or au sommet. L'animation
     part de sa première image pendant le délai (--retard : la notice le pose,
     le temps que la page finisse de tourner) et rend la main à ces règles en
     finissant, sans couture. C'est aussi ce qu'affiche le mouvement réduit.
     Le joint claque 80 ms avant l'arrêt, comme au contact. */
  .gna-montage--actif .is-nouvelle {
    animation: gna-montage-pose ${CHUTE_MS}ms ${OUT_QUINT} backwards;
    animation-delay: var(--retard, 0ms); }
  .gna-montage--actif .is-nouvelle .gna-piece__joint {
    animation: gna-piece-clac ${CHUTE_MS}ms ${OUT_QUINT} backwards;
    animation-delay: calc(var(--retard, 0ms) + ${Math.round(CHUTE_MS * 0.55)}ms); }
  .gna-montage--actif .gna-montage__fleche {
    animation: gna-montage-fleche 360ms ease backwards;
    animation-delay: calc(var(--retard, 0ms) + ${Math.round(CHUTE_MS * 0.5)}ms); }

  /* Le modèle fini : l'or n'arrive qu'aux tenons du sommet, une fois tout posé. */
  .gna-montage--fini .is-sommet .gna-piece__tenons::before { opacity: 0; }
  .gna-montage--fini .is-sommet .gna-piece__tenons::after { opacity: 1; }
  .gna-montage--fini.gna-montage--actif .is-sommet .gna-piece__tenons::after {
    animation: gna-montage-or 420ms ease backwards; animation-delay: calc(var(--retard, 0ms) + 200ms); }
  .gna-montage--fini.gna-montage--actif .is-sommet .gna-piece__tenons::before {
    animation: gna-montage-encre 420ms ease backwards; animation-delay: calc(var(--retard, 0ms) + 200ms); }

  @keyframes gna-montage-pose {
    from { transform: translateY(calc(var(--pas) * -2.2)); opacity: 0; }
    30%  { opacity: 1; }
    to   { transform: none; opacity: 1; } }
  @keyframes gna-piece-clac {
    0%, 20% { background: rgba(120,70,0,0.22); }
    30%     { background: rgba(255,255,255,0.85); }
    100%    { background: rgba(120,70,0,0.22); } }
  @keyframes gna-montage-fleche {
    from { opacity: 0; transform: translateY(calc(var(--pas) * -0.4)); }
    to   { opacity: 1; transform: none; } }
  @keyframes gna-montage-or    { from { opacity: 0; } to { opacity: 1; } }
  @keyframes gna-montage-encre { from { opacity: 1; } to { opacity: 0; } }

  /* Mouvement réduit : on supprime le trajet, jamais l'information. */
  @media (prefers-reduced-motion: reduce) {
    .gna-montage--actif .is-nouvelle,
    .gna-montage--actif .is-nouvelle .gna-piece__joint,
    .gna-montage--actif .gna-montage__fleche,
    .gna-montage--fini.gna-montage--actif .is-sommet .gna-piece__tenons::before,
    .gna-montage--fini.gna-montage--actif .is-sommet .gna-piece__tenons::after { animation: none; }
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
 * elle-même : c'est le montage ou l'encadré des pièces qui la posent. Des
 * `span` partout, pour qu'elle puisse vivre dans un lien ou un bouton.
 * `gna-piece--or` en fait une brique d'or.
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
  /** plan : la plaque et le modèle en pointillés ; etape : jusqu'à la brique d'or ; fini : tout. */
  mode: 'plan' | 'etape' | 'fini';
  /** En mode `etape` : le numéro de l'étape, de 1 au nombre de pièces. */
  etape?: number;
  /** Vrai quand la page est ouverte : la brique d'or tombe, l'or du sommet arrive. */
  actif?: boolean;
  className?: string;
};

/**
 * Le montage est décoratif : la page écrit en clair la pièce de l'étape et ce
 * qu'elle a fait. D'où `aria-hidden`.
 */
export default function Montage({ projet, mode, etape = 0, actif = false, className = '' }: MontageProps) {
  const rangs = plan(projet);
  const l0 = rangs[0]?.piece.longueur ?? 8;
  const poses = mode === 'etape' ? rangs.slice(0, etape) : rangs;
  const nouvelle = mode === 'etape' ? poses[poses.length - 1] : undefined;

  return (
    <div
      className={`gna-montage gna-montage--${mode}${actif ? ' gna-montage--actif' : ''} ${className}`}
      aria-hidden="true"
      style={{ ['--l0' as string]: l0, ['--rangs' as string]: rangs.length }}
    >
      <span className="gna-montage__socle">
        <span className="gna-piece__tenons" />
      </span>
      {poses.map(({ piece, k, d }) => (
        <Brique
          key={piece.id}
          longueur={piece.longueur}
          className={
            'gna-montage__brique' +
            (k === poses.length - 1 ? ' is-sommet' : '') +
            (nouvelle && k === nouvelle.k ? ' is-nouvelle gna-piece--or' : '')
          }
          style={{ ['--k' as string]: k, ['--d' as string]: d }}
        >
          {piece.libelle}
        </Brique>
      ))}
      {nouvelle && (
        <span
          className="gna-montage__fleche"
          style={{
            ['--k' as string]: nouvelle.k,
            ['--d' as string]: nouvelle.d,
            ['--l' as string]: nouvelle.piece.longueur,
          }}
        />
      )}
    </div>
  );
}

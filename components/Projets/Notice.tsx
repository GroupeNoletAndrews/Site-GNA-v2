import React, {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import GnaMark from '../Brand/GnaMark';
import { prefersReducedMotion } from '../Brand/Entrance';
import Montage, { Brique, JETONS_CSS, OUT_QUINT } from './Montage';
import { PROJETS, PROVISOIRE, Projet, numero, plan } from './projets';

/**
 * Notice — ce qu'il y a dans le coffret : la notice de montage du projet.
 *
 * Une boîte LEGO montre le modèle ; la notice, dedans, dit comment il a été
 * bâti. La page ne montre que les coffrets (`Etagere.tsx`) ; celle-ci s'ouvre
 * quand on en ouvre un, et c'est un **livret** — un vrai, qu'on feuillette :
 * couverture d'encre comme la boîte, pages de papier dedans, une étape par
 * page, le gros numéro d'étape, l'encadré des pièces « 1x », la flèche, la
 * brique de l'étape en or.
 *
 * ── Les pages ───────────────────────────────────────────────────────────────
 *   couverture   le numéro, l'image du livrable, le titre, l'accroche, le
 *                nombre de pièces et la durée, le logo du client ;
 *   dans ce coffret   les faits (client, région, durée, équipe) et
 *                l'inventaire des pièces, comme au dos d'une notice ;
 *   départ       le point de départ — la plaque vide, le modèle à venir en
 *                pointillés ;
 *   étapes       une par service, dans l'ordre du plan (de la plaque au
 *                sommet) : la brique de l'étape tombe en or, et ce que ce
 *                service a fait ici ;
 *   (modèle fini)  seulement s'il faut une page de plus — voir plus bas ;
 *   construit    ce que nous avons construit, avec l'image du livrable ;
 *   chiffres     ce que ça a changé, s'il y a des chiffres ;
 *   dos          le prochain coffret est le vôtre — et les coffrets voisins.
 * Tout se déduit du projet (`projets.ts`) : un projet de plus, ou une pièce de
 * plus, donne un livret de plus, ou une étape de plus, sans rien toucher ici.
 *
 * ⚠️ Un livret se plie : couverture, pages intérieures EN NOMBRE PAIR, dos.
 * Quand le compte est impair, la page « Le modèle fini » vient après la
 * dernière étape pour le rendre pair. Ne pas « simplifier » cette page : sans
 * elle, le dos tomberait au recto d'une feuille.
 *
 * ── Deux façons de feuilleter ───────────────────────────────────────────────
 * Sur un grand écran, le livret s'ouvre en double page : des feuilles en CSS
 * 3D qui tournent autour du dos (recto et verso, `backface-visibility`), le
 * livret qui glisse pour rester centré quand il est fermé. Sur un téléphone,
 * une page à la fois, qu'on fait défiler du doigt (défilement natif, aimanté
 * page à page). Les pages sont les mêmes ; seul le support change.
 *
 * ⚠️ L'ordre d'empilement des feuilles est en 2D (z-index), pas en 3D : le
 * livre n'est PAS en preserve-3d, chaque feuille l'est. Une seule feuille est
 * « en l'air » à la fois : elle passe au-dessus de tout jusqu'à mi-course (le
 * moment où elle est de chant, à 90°), puis reprend le rang du côté où elle
 * se pose. D'où la courbe SYMÉTRIQUE de la rotation : mi-temps = mi-course.
 * Un deuxième « suivant » pendant qu'une feuille tourne attend ce moment-là.
 *
 * ── La sortie de la boîte ───────────────────────────────────────────────────
 * Le livret **sort du coffret** : le couvercle bascule, et le livret fermé,
 * à la taille de la boîte, monte de DEDANS — caché sous l'arête de la face
 * avant tant qu'il n'est pas sorti —, puis vient vers vous jusqu'au centre de
 * l'écran, d'une échelle uniforme. La couverture ressemble à la face de la
 * boîte : c'est la notice qu'on sort du carton. À la fermeture, il se referme
 * en route, recule au-dessus de la boîte et y plonge ; le couvercle se rabat
 * ensuite. La barre et les commandes, elles, ne sortent pas de la boîte :
 * elles apparaissent quand le livret se pose. Le détail est plus bas, avec
 * `trajet()`.
 *
 * ⚠️ Ce n'est PAS un « container transform » depuis la face avant, et c'est
 * voulu : le coffret est en 3D, vu de trois quarts ; son rectangle englobant
 * ne coïncide pas avec la face qu'on voit, et une copie plate surgissait de
 * travers. Et la courbe n'est pas outQuint : trop pressée au départ, la sortie
 * de la boîte ne se voyait pas.
 *
 * ⚠️ Fluidité, mesurée (trace Chrome) : la première image après le clic était
 * bloquée par la construction du livret entier. D'où : les pages ne sont
 * remplies qu'à l'approche (`rendues`), le livret est mémoïsé, et il n'est
 * défait qu'après le rangement, au calme.
 *
 * ── Le dialogue ─────────────────────────────────────────────────────────────
 * Un vrai `<dialog>` ouvert par `showModal()` : la couche supérieure du
 * navigateur — au-dessus de l'enseigne, du hamburger et du menu, sans guerre de
 * z-index —, le reste de la page rendu inerte par le navigateur lui-même, et
 * Échap qui arrive en événement `cancel`. On l'intercepte pour jouer la
 * fermeture animée au lieu de la fermeture sèche. Le voile est à nous (et non
 * ::backdrop) pour pouvoir l'animer.
 *
 *   - UNE façon visible de tourner les pages : deux flèches, de part et
 *     d'autre du livret (sous la page, sur un téléphone) — « Suivante » en or,
 *     « Ouvrir » sur la couverture. Et les deux gestes qu'on attend sans qu'on
 *     les montre : ←/→ au clavier, glisser du doigt. Rien d'autre.
 *     ⚠️ Il y en a eu sept (clic sur la page, coin qui se soulève au survol,
 *     boutons sous le livret, ←/→, Page préc./suiv., Début/Fin, couverture qui
 *     se soulevait d'elle-même) : trop de façons, et aucune évidente. Ne pas
 *     en rajouter ;
 *   - le focus entre sur « Ouvrir » ; les pages cachées sont inertes, et la
 *     position est annoncée (« Pages 4–5 sur 10 ») ;
 *   - le dos mène aux coffrets voisins : leur livret arrive fermé, le focus sur
 *     son titre, que le lecteur d'écran annonce ;
 *   - la page ne défile pas derrière (classe sur <html>, cf. la page) ;
 *   - c'est la page qui tient l'historique : elle seule sait si elle a poussé
 *     une entrée. Le dialogue ne fait que suivre `projet`.
 */

/* ────────────────────────────────────────────────────────────────────────
   Les pages du livret
   ──────────────────────────────────────────────────────────────────────── */

type PageNotice =
  | { type: 'couverture' }
  | { type: 'boite' }
  | { type: 'depart' }
  | { type: 'etape'; etape: number }
  | { type: 'modele' }
  | { type: 'construit' }
  | { type: 'resultats' }
  | { type: 'dos' };

/** Les pages d'un projet, dans l'ordre du livret — toujours en nombre pair. */
function pagesDe(projet: Projet): PageNotice[] {
  const interieur: PageNotice[] = [
    { type: 'boite' },
    { type: 'depart' },
    ...plan(projet).map((_, i): PageNotice => ({ type: 'etape', etape: i + 1 })),
  ];
  const fin: PageNotice[] = [{ type: 'construit' }];
  if (projet.resultats.length > 0) fin.push({ type: 'resultats' });
  // Le livret se plie : pages intérieures en nombre pair (voir l'en-tête).
  if ((interieur.length + fin.length) % 2 === 1) interieur.push({ type: 'modele' });
  return [{ type: 'couverture' }, ...interieur, ...fin, { type: 'dos' }];
}

/** « les superviseurs formés… » → « Les superviseurs formés…. » sans doubler le point. */
const phrase = (s: string) => {
  const t = s.trim();
  const p = t.charAt(0).toLocaleUpperCase('fr-CA') + t.slice(1);
  return /[.!?…]$/.test(p) ? p : `${p}.`;
};

const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

/* ────────────────────────────────────────────────────────────────────────
   Le style
   ──────────────────────────────────────────────────────────────────────── */

/** La rotation d'une feuille. ⚠️ SYMÉTRIQUE : à mi-temps, la feuille est à 90° (voir l'en-tête). */
const INOUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
const DUREE = 860;
/** Plusieurs feuilles d'affilée (Début, Fin, « suivant » répété) : plus vif. */
const DUREE_RAPIDE = 460;

const CSS = `
  /* La classe posée sur <html> tant que la notice est ouverte. */
  .gna-notice-ouverte body { overflow: hidden !important; }

  /* ⚠️ 100dvh, pas 100 % : sur un iPhone, 100 % prend la hauteur barres
     d'outils repliées, et le bas du dialogue — les flèches — passait sous la
     barre de Safari. dvh suit l'écran réellement visible. */
  .gna-notice { position: fixed; inset: 0; width: 100%; height: 100%; height: 100dvh; max-width: none; max-height: none;
    margin: 0; padding: 0; border: 0; background: transparent; color: rgba(255, 255, 255, 0.92);
    overflow: hidden; font-family: 'Satoshi', 'Inter', sans-serif; }
  .gna-notice::backdrop { background: transparent; }
  .gna-notice ::selection { background-color: #fdb800; color: #0a0a0a; }

  .gna-notice__voile { position: absolute; inset: 0; background: rgba(10, 10, 10, 0.84);
    -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }

  /* La coquille : la scène, plein écran et transparente. Elle laisse passer
     les clics vers le voile (qui ferme) partout où il n'y a ni livret, ni
     barre, ni commandes. */
  .gna-notice__coquille { position: absolute; inset: 0; display: flex; flex-direction: column;
    pointer-events: none; }

  /* ── La barre ───────────────────────────────────────────────────────── */
  .gna-notice__barre { flex: none; display: flex; align-items: center; gap: 12px;
    padding: max(12px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 0 max(28px, env(safe-area-inset-left)); }
  /* La barre et le suivi courent sur toute la largeur : seuls leurs contenus
     prennent les clics — ailleurs, c'est le voile, qui ferme. */
  .gna-notice__barre > *, .gna-livret__commandes > * { pointer-events: auto; }
  @media (max-width: 639px) {
    .gna-notice__barre { padding-left: max(20px, env(safe-area-inset-left)); padding-right: max(12px, env(safe-area-inset-right)); } }
  .gna-notice__repere { flex: 1 1 auto; min-width: 0; margin: 0; white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis; font-size: 0.78rem; letter-spacing: 0.1em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.42); }
  /* Étroit : le numéro seul — le titre est sur la couverture, et la place
     revient au bouton Fermer. */
  @media (max-width: 479px) { .gna-notice__repere-titre { display: none; } }

  /* Fermer : une pastille au trait, le mot, et la croix dans un rond BLANC.
     L'or dit « continuer » (les flèches) ; le blanc, « sortir ». On le voit
     d'emblée sur le voile, sans qu'il dispute la place de la flèche d'or.
     48 px de haut : une cible de doigt confortable. */
  .gna-notice__fermer { flex: none; display: inline-flex; align-items: center; gap: 12px; height: 48px;
    padding: 0 6px 0 20px; border: 1px solid rgba(255, 255, 255, 0.32); border-radius: 999px;
    background: rgba(17, 17, 17, 0.72); cursor: pointer; font: inherit; font-size: 0.78rem; font-weight: 600;
    letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255, 255, 255, 0.92);
    -webkit-tap-highlight-color: transparent;
    transition: border-color 200ms ease, background-color 200ms ease; }
  .gna-notice__fermer-x { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 999px;
    background: #ffffff; color: #0a0a0a; transition: transform 260ms ${OUT_QUINT}; }
  .gna-notice__fermer-x svg { display: block; width: 14px; height: 14px; }
  @media (hover: hover) {
    .gna-notice__fermer:hover { border-color: rgba(255, 255, 255, 0.7); background: rgba(255, 255, 255, 0.1); }
    .gna-notice__fermer:hover .gna-notice__fermer-x { transform: rotate(90deg); }
  }
  .gna-notice__fermer:active .gna-notice__fermer-x { transform: scale(0.9); transition-duration: 90ms; }
  .gna-notice__fermer:focus-visible { outline: 2px solid #fdb800; outline-offset: 3px; }

  /* Le porteur : la place du livret, entre la barre et les commandes. C'est
     lui qui sort de la boîte (origine en haut à gauche : cf. trajet).
     Conteneur de taille : le livret se dimensionne sur lui. */
  .gna-notice__porteur { position: relative; flex: 1 1 auto; min-height: 0; container-type: size;
    transform-origin: 0 0; pointer-events: none; }

  /* ── Le livret ──────────────────────────────────────────────────────────
     Pages au format 3/4, la double page en 3/2, tenue dans le porteur. */
  .gna-livret { position: absolute; inset: 0; display: grid; place-items: center;
    --gna-papier: #eeece6; --gna-encadre: #e1ded5;
    --page-h: min(calc(100cqh - 28px), calc((100cqw - 56px - 2 * var(--fleche-l)) / 1.5), 820px);
    --fleche-l: 0px;
    --page-w: calc(var(--page-h) * 0.75);
    --retard: 140ms; }
  /* La double page laisse de quoi poser une flèche de chaque côté. */
  .gna-livret--large { --retard: calc(var(--duree) * 0.5); --fleche-l: 116px; }
  .gna-livret.is-suite { animation: gna-livret-entree 560ms ${OUT_QUINT} backwards; }
  @keyframes gna-livret-entree { from { opacity: 0; transform: translateY(18px) scale(0.97); } }

  /* Le livre : deux pages de large. Fermé sur la couverture, il glisse d'une
     demi-largeur pour qu'elle soit au centre ; fermé sur le dos, de l'autre. */
  .gna-livret__livre { position: relative; width: calc(var(--page-w) * 2); height: var(--page-h);
    perspective: calc(var(--page-w) * 5); perspective-origin: 50% 40%;
    transform: translateX(var(--decalage, 0%)); transition: transform var(--duree) ${INOUT};
    touch-action: pan-y; }

  /* L'ombre portée du livret sur le voile, de chaque côté où il y a des
     pages. Elle s'efface DÈS QUE la dernière feuille d'un côté se soulève,
     et revient en fondu une fois la feuille posée — une ombre douce, rien
     qui saute. */
  .gna-livret__pile { position: absolute; top: 0; height: 100%; width: 50%; z-index: 0;
    pointer-events: none; box-shadow: 0 40px 80px -30px rgba(0, 0, 0, 0.9);
    transition: opacity 280ms ease var(--duree); }
  .gna-livret__pile.is-droite { left: 50%; border-radius: 0 5px 5px 0; }
  .gna-livret__pile.is-gauche { left: 0; border-radius: 5px 0 0 5px; }
  .gna-livret__pile[data-vide="true"] { opacity: 0; transition-delay: 0ms; }

  /* La tranche : 3 px de papier sous chaque page et sur son bord extérieur —
     l'épaisseur du livret. ⚠️ Portée par la PAGE (une ombre sans flou), pas
     par un calque sous le livre : elle tourne avec la feuille et se pose
     avec elle. Sous un calque fixe, elle n'apparaissait sous la page de
     gauche qu'une fois la couverture retombée, et la bordure du bas
     s'allongeait d'un coup — ou se raccourcissait en allant au dos.
     Le verso d'une feuille tournée a son bord extérieur à GAUCHE. Deux ombres
     par page : le bas sur toute la largeur (continu sous la reliure), et le
     coin extérieur. */
  .gna-livret__feuille > .gna-livret__page.is-recto { box-shadow: 0 3px 0 #d4d1c7, 3px 3px 0 #d4d1c7; }
  .gna-livret__feuille > .gna-livret__page.is-verso { box-shadow: 0 3px 0 #d4d1c7, -3px 3px 0 #d4d1c7; }

  /* Une feuille : posée sur la moitié droite, charnière à gauche (le dos).
     Tournée, elle bascule de −180° et montre son verso à gauche. */
  .gna-livret__feuille { position: absolute; top: 0; left: 50%; width: 50%; height: 100%;
    transform-origin: 0 50%; transform-style: preserve-3d; transform: rotateY(0deg);
    transition: transform var(--duree) ${INOUT}; pointer-events: auto; }
  .gna-livret__feuille[data-tournee="true"] { transform: rotateY(-180deg); }
  .gna-livret__feuille > .gna-livret__page { -webkit-backface-visibility: hidden; backface-visibility: hidden; }
  .gna-livret__feuille > .gna-livret__page.is-verso { transform: rotateY(180deg); }

  /* Sur un téléphone : une page à la fois, aimantée. */
  .gna-livret__piste { position: absolute; inset: 0; display: flex; overflow-x: auto; overflow-y: hidden;
    scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: none;
    pointer-events: auto; }
  .gna-livret__piste::-webkit-scrollbar { display: none; }
  .gna-livret__case { flex: 0 0 100%; display: grid; place-items: center;
    scroll-snap-align: center; scroll-snap-stop: always; }

  /* ── La page ────────────────────────────────────────────────────────────
     Conteneur de taille : tout ce qu'elle contient se mesure en cqw, et le
     livret garde ses proportions de l'ordinateur au téléphone. */
  .gna-livret__page { position: absolute; inset: 0; overflow: hidden; container-type: size; }
  .gna-livret__page.is-recto { border-radius: 0 5px 5px 0; }
  .gna-livret__page.is-verso { border-radius: 5px 0 0 5px; }
  .gna-livret__case > .gna-livret__page { position: relative; inset: auto;
    width: min(calc(100cqw - 32px), calc(100cqh * 0.8));
    height: min(calc(100cqh - 8px), calc((100cqw - 32px) / 0.54));
    border-radius: 6px; box-shadow: 0 30px 70px -30px rgba(0, 0, 0, 0.9); }

  /* Le papier : clair, à peine chaud, éclairé d'en haut ; le pli du dos en
     ombre, du côté de la reliure. */
  .gna-livret__page.is-papier { background-color: var(--gna-papier); color: rgba(10, 10, 10, 0.92);
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0) 45%); }
  .gna-livret__page::after { content: ""; position: absolute; inset: 0; z-index: 6; pointer-events: none; }
  .gna-livret__page.is-papier.is-recto::after {
    background: linear-gradient(90deg, rgba(0, 0, 0, 0.17) 0, rgba(0, 0, 0, 0.05) 2.5%, rgba(0, 0, 0, 0) 9%); }
  .gna-livret__page.is-papier.is-verso::after {
    background: linear-gradient(270deg, rgba(0, 0, 0, 0.17) 0, rgba(0, 0, 0, 0.05) 2.5%, rgba(0, 0, 0, 0) 9%); }
  /* L'encre : la couverture et le dos, le carton de la boîte. */
  .gna-livret__page.is-sombre { background: #111111; color: rgba(255, 255, 255, 0.92); }
  .gna-livret__page.is-sombre::after { box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.07); }
  .gna-livret__page.is-sombre.is-recto::after {
    background: linear-gradient(90deg, rgba(0, 0, 0, 0.5) 0, rgba(255, 255, 255, 0.05) 1.2%, rgba(255, 255, 255, 0) 4%); }
  .gna-livret__page.is-sombre.is-verso::after {
    background: linear-gradient(270deg, rgba(0, 0, 0, 0.5) 0, rgba(255, 255, 255, 0.05) 1.2%, rgba(255, 255, 255, 0) 4%); }

  /* ── Les pages de papier ────────────────────────────────────────────────
     La grammaire de la maison, à l'encre : sur-titre et filet, titre serré,
     texte en 0,72. */
  .gna-livret__contenu { position: absolute; inset: 0; display: flex; flex-direction: column;
    padding: 7.5cqw 7.5cqw 10.5cqw; overflow-y: auto; scrollbar-width: none; }
  .gna-livret__contenu::-webkit-scrollbar { display: none; }
  .gna-livret__surtitre { flex: none; margin: 0; padding-bottom: 2.4cqw; font-size: clamp(10px, 2.5cqw, 12.5px);
    font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(10, 10, 10, 0.5);
    border-bottom: 1px solid rgba(10, 10, 10, 0.14); }
  .gna-livret__titre-page { flex: none; margin: 4.5cqw 0 0; font-weight: 700; font-size: clamp(19px, 6.6cqw, 36px);
    letter-spacing: -0.035em; line-height: 1.04; color: #0a0a0a; }
  .gna-livret__texte { flex: none; margin: 3cqw 0 0; font-size: clamp(12.5px, 3.4cqw, 17px); line-height: 1.6;
    color: rgba(10, 10, 10, 0.74); }
  .gna-livret__folio { position: absolute; bottom: 4.2cqw; z-index: 7; font-weight: 700;
    font-size: clamp(11px, 2.9cqw, 14px); font-variant-numeric: tabular-nums; color: rgba(10, 10, 10, 0.55); }
  .is-recto > .gna-livret__folio { right: 6.5cqw; }
  .is-verso > .gna-livret__folio { left: 6.5cqw; }
  .gna-livret__lecteur { position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip-path: inset(50%); white-space: nowrap; }

  /* La scène d'un montage : elle prend la place qui reste, et le centre. Le
     montage se mesure sur sa propre largeur (cqw), bornée par la hauteur de
     la page pour tenir sur un écran bas. */
  .gna-livret__scene { flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center;
    padding: 3cqw 0; }
  .gna-livret__montage { width: min(100%, 66cqh); container-type: inline-size; }

  /* L'encadré des pièces, comme dans une notice : fond un ton plus soutenu
     que la page, coins ronds, la pièce dessinée petite et « 1x » dessous. */
  .gna-livret__encadre { background: var(--gna-encadre); border-radius: 2.6cqw;
    box-shadow: inset 0 0 0 1px rgba(10, 10, 10, 0.05); }
  .gna-livret__icone { display: block; --pas: 2.6cqw; padding-top: 1cqw; }
  .gna-livret__quantite { font-weight: 700; font-size: clamp(11px, 3cqw, 15px); color: #0a0a0a; }

  /* Dans ce coffret : les faits, puis l'inventaire. */
  .gna-livret__faits { flex: none; margin: 4cqw 0 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 3.6cqw 4cqw; }
  .gna-livret__faits dt { font-size: clamp(10px, 2.4cqw, 12px); letter-spacing: 0.12em; text-transform: uppercase;
    color: rgba(10, 10, 10, 0.5); }
  .gna-livret__faits dd { margin: 1cqw 0 0; font-size: clamp(12.5px, 3.4cqw, 16.5px); line-height: 1.35;
    font-weight: 500; color: rgba(10, 10, 10, 0.9); }
  /* L'inventaire en pied de page, comme l'encadré d'une notice : les faits en
     haut, les pièces en bas, l'air entre les deux. */
  .gna-livret__inventaire-zone { flex: none; margin-top: auto; padding-top: 8cqw; }
  .gna-livret__inventaire { flex: none; list-style: none; margin: 4cqw 0 0; padding: 4.4cqw 4.4cqw 4cqw;
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5cqw 4cqw; }
  .gna-livret__inventaire li { display: flex; flex-direction: column; align-items: flex-start; gap: 1.6cqw; min-width: 0; }
  .gna-livret__inventaire-nom { font-size: clamp(11px, 2.9cqw, 14px); line-height: 1.3; color: rgba(10, 10, 10, 0.74); }
  .gna-livret__inventaire-nom b { margin-right: 0.4em; color: #0a0a0a; }

  /* Une étape : le gros numéro, l'encadré à côté ; le montage ; la pièce et
     ce qu'elle a fait, en bas de page. */
  .gna-livret__etape-tete { flex: none; display: flex; align-items: flex-start; gap: 4.4cqw; }
  .gna-livret__numero { font-weight: 700; font-size: clamp(46px, 18cqw, 104px); line-height: 0.78;
    letter-spacing: -0.06em; font-variant-numeric: tabular-nums; color: #0a0a0a; }
  .gna-livret__etape-tete .gna-livret__encadre { display: inline-flex; flex-direction: column; align-items: flex-start;
    gap: 1.6cqw; padding: 3cqw 3.6cqw 2.4cqw; }
  .gna-livret__piece-nom { flex: none; margin: 0; font-weight: 700; font-size: clamp(16px, 5.2cqw, 28px);
    letter-spacing: -0.03em; line-height: 1.1; color: #0a0a0a; }
  .gna-livret__piece-nom + .gna-livret__texte { margin-top: 1.8cqw; }

  /* Le départ et le modèle fini : la légende sous le montage. */
  .gna-livret__legende { flex: none; margin: 0; font-size: clamp(11px, 2.8cqw, 13.5px); line-height: 1.5;
    color: rgba(10, 10, 10, 0.55); }
  .gna-livret__legende strong { display: block; font-weight: 700; color: #0a0a0a;
    font-size: clamp(14px, 4.4cqw, 22px); letter-spacing: -0.025em; line-height: 1.15; margin-bottom: 1cqw; }

  /* L'image, en brique imprimée : une plaque d'encre, tenons en haut sur
     toute la largeur, congés en bas, l'image imprimée dessus avec un liseré
     d'encre — sur le papier, des tenons posés à même l'image se lisaient comme
     un pointillé. Le modelé de .gna-piece__face par-dessus, sans la teinter.
     ⚠️ Jamais overflow: hidden sur .gna-image-brique : les tenons vivent
     au-dessus de sa boîte. */
  .gna-livret__figure { flex: none; margin: 5cqw 0 0; container-type: inline-size; }
  .gna-image-brique { position: relative; --n: 16; --pas: calc(100cqw / var(--n)); --l: var(--n);
    ${JETONS_CSS}
    margin-top: var(--tenon-h); padding: calc(var(--pas) * 0.22);
    background: #151515; border-radius: 0 0 var(--r) var(--r); }
  .gna-image-brique__image { display: block; width: 100%; height: auto; aspect-ratio: 16 / 10; max-height: 38cqh;
    object-fit: cover; background: #0a0a0a; border-radius: 2px 2px calc(var(--r) * 0.6) calc(var(--r) * 0.6); }
  .gna-image-brique__modele { position: absolute; inset: 0; pointer-events: none;
    border-radius: 0 0 var(--r) var(--r);
    background-image:
      linear-gradient(90deg,  rgba(0,0,0,0.30) 0, rgba(0,0,0,0) var(--paroi)),
      linear-gradient(270deg, rgba(255,255,255,0.05) 0, rgba(255,255,255,0) var(--paroi));
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.55),
                0 8px 18px -10px rgba(0,0,0,0.6); }
  /* Sans image, le texte prend la page : un corps d'accroche plutôt qu'une
     ligne perdue en haut d'une page vide. */
  .gna-livret__texte.is-seul { margin-top: 5cqw; font-size: clamp(15px, 4.6cqw, 23px); line-height: 1.45;
    letter-spacing: -0.01em; color: rgba(10, 10, 10, 0.82); }
  .gna-livret__legende-image { margin: 2.4cqw 0 0; font-size: clamp(10.5px, 2.7cqw, 13px); line-height: 1.5;
    color: rgba(10, 10, 10, 0.5); }

  /* Les chiffres : en très gros, à l'encre, l'un sous l'autre. Jamais d'or :
     tous les résultats le mériteraient. */
  .gna-livret__chiffres { flex: none; margin: 1cqw 0 0; }
  .gna-livret__chiffre { padding: 4.6cqw 0 4.2cqw; border-bottom: 1px solid rgba(10, 10, 10, 0.12); }
  .gna-livret__valeur { display: block; white-space: nowrap; font-weight: 700; font-size: clamp(30px, 12.5cqw, 68px);
    letter-spacing: -0.045em; line-height: 0.95; color: #0a0a0a; }
  .gna-livret__chiffre dd { margin: 1.8cqw 0 0; font-size: clamp(12px, 3.2cqw, 15.5px); line-height: 1.45;
    color: rgba(10, 10, 10, 0.7); }
  .gna-livret__exemple { flex: none; margin: auto 0 0; padding-top: 4cqw; font-size: clamp(10.5px, 2.6cqw, 12.5px);
    font-style: italic; color: rgba(10, 10, 10, 0.5); }

  /* ── La couverture ──────────────────────────────────────────────────────
     La face du coffret, en livret : l'image du modèle, la marque dans le
     coin, le numéro de l'ensemble ; puis le titre, l'accroche, le nombre de
     pièces et la durée comme l'âge et le compte de pièces d'une vraie boîte,
     et le logo du client. */
  .gna-livret__couverture { position: absolute; inset: 0; display: flex; flex-direction: column; }
  .gna-livret__art { position: relative; flex: none; height: 50%; overflow: hidden; background: #0e0e0e; }
  .gna-livret__art img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; }
  .gna-livret__art.is-vide { display: grid; place-items: center; }
  .gna-livret__art-marque { width: 40%; color: rgba(255, 255, 255, 0.07); --gna-mark-dot: currentColor; }
  .gna-livret__marque { position: absolute; top: 0; left: 0; z-index: 3; display: grid; place-items: center;
    width: 18cqw; height: 13cqw; background: #0a0a0a; }
  .gna-livret__monogramme { width: 74%; color: #ffffff; }
  .gna-livret__numero-ensemble { position: absolute; top: 0; right: 0; z-index: 3; padding: 2.4cqw 3.4cqw;
    background: #0a0a0a; font-weight: 700; font-size: clamp(11px, 3.6cqw, 18px); line-height: 1;
    letter-spacing: 0.04em; color: rgba(255, 255, 255, 0.92); }
  .gna-livret__bande { position: relative; flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column;
    padding: 6cqw 7cqw 6.4cqw; background: #0e0e0e; border-top: 1px solid rgba(255, 255, 255, 0.08); }
  .gna-livret__genre { margin: 0; font-size: clamp(10px, 2.5cqw, 12.5px); letter-spacing: 0.14em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.42); }
  .gna-livret__titre { margin: 2.6cqw 0 0; font-weight: 700; font-size: clamp(22px, 7.6cqw, 42px);
    letter-spacing: -0.035em; line-height: 1.02; color: rgba(255, 255, 255, 0.92); }
  .gna-livret__titre:focus { outline: none; }
  .gna-livret__titre:focus-visible { outline: 2px solid #fdb800; outline-offset: 6px; }
  .gna-livret__accroche { margin: 3cqw 0 0; font-size: clamp(12.5px, 3.3cqw, 16.5px); line-height: 1.5;
    color: rgba(255, 255, 255, 0.72); }
  .gna-livret__pied-couverture { margin-top: auto; padding-top: 4cqw; display: flex; align-items: flex-end;
    justify-content: space-between; gap: 4cqw; }
  .gna-livret__pastilles { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 1.8cqw; }
  .gna-livret__pastilles li { padding: 1.3cqw 2.4cqw; border: 1px solid rgba(255, 255, 255, 0.22);
    border-radius: 1.4cqw; font-weight: 600; font-size: clamp(10px, 2.7cqw, 13.5px); line-height: 1.1;
    color: rgba(255, 255, 255, 0.92); white-space: nowrap; }
  .gna-livret__logo { display: block; width: auto; height: 10cqw; max-width: 34cqw; object-fit: contain;
    object-position: right bottom; filter: brightness(0) invert(1); opacity: 0.85; }
  .gna-livret__lustre { position: absolute; inset: 0; z-index: 5; pointer-events: none;
    background: linear-gradient(118deg, rgba(255, 255, 255, 0.10) 0%, rgba(255, 255, 255, 0) 34%); }

  /* ── Le dos ─────────────────────────────────────────────────────────────
     La grammaire du contact : un titre d'affiche dont la dernière ligne, en
     or, est l'appel ; le lien souligné d'or ; puis les coffrets voisins. */
  .gna-livret__dos { position: absolute; inset: 0; display: flex; flex-direction: column;
    padding: 9cqw 7.5cqw 7cqw; }
  .gna-livret__dos .gna-livret__genre { padding-bottom: 2.4cqw; border-bottom: 1px solid rgba(255, 255, 255, 0.14); }
  .gna-livret__dos-titre { margin: 5cqw 0 0; font-weight: 700; font-size: clamp(26px, 9.4cqw, 52px);
    letter-spacing: -0.035em; line-height: 1.02; color: rgba(255, 255, 255, 0.92); }
  .gna-livret__dos-titre span, .gna-livret__dos-titre em { display: block; font-style: normal; }
  .gna-livret__dos-titre em { color: #fdb800; }
  .gna-livret__appel { align-self: flex-start; margin-top: 6cqw; font-size: clamp(13px, 3.4cqw, 16px); font-weight: 500;
    color: #fdb800; text-decoration: none; padding-bottom: 4px; border-bottom: 1px solid rgba(253, 184, 0, 0.4);
    transition: color 200ms ease, border-color 200ms ease; }
  .gna-livret__appel:hover { color: rgba(255, 255, 255, 0.92); border-bottom-color: rgba(255, 255, 255, 0.4); }
  .gna-livret__appel:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }
  .gna-livret__voisins { margin-top: auto; padding-top: 6cqw; }
  .gna-livret__voisins ul { list-style: none; margin: 1.6cqw 0 0; padding: 0; }
  .gna-livret__voisin { display: flex; align-items: baseline; gap: 3cqw; width: 100%; padding: 3cqw 0;
    border: 0; border-bottom: 1px solid rgba(255, 255, 255, 0.08); background: none; cursor: pointer;
    font: inherit; text-align: left; color: rgba(255, 255, 255, 0.72); transition: color 200ms ease; }
  .gna-livret__voisin small { flex: none; font-size: clamp(10px, 2.5cqw, 12px); letter-spacing: 0.1em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.42); }
  .gna-livret__voisin span { flex: 1 1 auto; min-width: 0; font-weight: 600; font-size: clamp(12.5px, 3.4cqw, 16px); }
  .gna-livret__voisin i { flex: none; font-style: normal; }
  .gna-livret__voisin:hover, .gna-livret__voisin:hover small { color: #fdb800; }
  .gna-livret__voisin:focus-visible { outline: 2px solid #fdb800; outline-offset: 2px; }
  .gna-livret__colophon { display: flex; align-items: center; gap: 2.6cqw; margin: 6cqw 0 0;
    font-size: clamp(10px, 2.4cqw, 12px); letter-spacing: 0.14em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); }
  .gna-livret__colophon svg { width: 7cqw; color: rgba(255, 255, 255, 0.92); }

  /* ── Tourner les pages ──────────────────────────────────────────────────
     Deux flèches, et seulement elles : un rond de 56 px, son mot dessous.
     « Suivante » est l'appel — en or ; « Précédente », au trait. Une flèche
     sans objet (la précédente sur la couverture, la suivante au dos) n'est
     pas grisée : elle n'est pas là. */
  .gna-livret__fleche { display: flex; flex-direction: column; align-items: center; gap: 10px;
    padding: 0; border: 0; background: none; cursor: pointer; font: inherit; pointer-events: auto;
    color: rgba(255, 255, 255, 0.72); -webkit-tap-highlight-color: transparent; }
  .gna-livret__fleche[data-cache="true"] { visibility: hidden; }
  .gna-livret__rond { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.26); background: rgba(10, 10, 10, 0.4);
    font-size: 1.35rem; line-height: 1; color: rgba(255, 255, 255, 0.92);
    transition: transform 240ms ${OUT_QUINT}, background-color 200ms ease, border-color 200ms ease, color 200ms ease; }
  .gna-livret__fleche.is-suivant .gna-livret__rond { background: #fdb800; border-color: #fdb800; color: #0a0a0a; }
  .gna-livret__fleche-texte { font-size: 0.72rem; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase;
    white-space: nowrap; }
  .gna-livret__fleche.is-suivant .gna-livret__fleche-texte { color: #fdb800; }
  @media (hover: hover) {
    .gna-livret__fleche:hover .gna-livret__rond { transform: scale(1.07); }
    .gna-livret__fleche.is-precedent:hover .gna-livret__rond { border-color: rgba(253, 184, 0, 0.7); color: #fdb800; }
    .gna-livret__fleche.is-suivant:hover .gna-livret__rond { background: #ffc933; border-color: #ffc933; }
  }
  .gna-livret__fleche:active .gna-livret__rond { transform: scale(0.95); transition-duration: 90ms; }
  .gna-livret__fleche:focus-visible { outline: none; }
  .gna-livret__fleche:focus-visible .gna-livret__rond { outline: 2px solid #fdb800; outline-offset: 4px; }

  /* Double page : à mi-hauteur, de part et d'autre du livre. Posées DANS le
     livre, elles le suivent quand il glisse : sur la couverture, la flèche
     est contre la couverture ; au dos, contre le dos. */
  .gna-livret__livre > .gna-livret__fleche { position: absolute; top: 50%; z-index: 200;
    width: calc(var(--fleche-l) - 12px); transform: translateY(-50%); }
  .gna-livret__livre > .gna-livret__fleche.is-precedent { right: calc(100% + 12px); }
  .gna-livret__livre > .gna-livret__fleche.is-suivant { left: calc(100% + 12px); }

  /* Sous le livret : où l'on en est, et rien à cliquer — sauf sur un
     téléphone, où les flèches viennent l'encadrer. */
  .gna-livret__commandes { flex: none; display: flex; align-items: center; justify-content: center;
    gap: 16px; padding: 8px 16px max(18px, env(safe-area-inset-bottom)); }
  .gna-livret__suivi { display: flex; flex-direction: column; align-items: center; gap: 9px; min-width: 0; }
  .gna-livret__progression { position: relative; display: block; width: 132px; height: 2px; overflow: hidden;
    border-radius: 2px; background: rgba(255, 255, 255, 0.14); }
  .gna-livret__progression > span { position: absolute; inset: 0; background: rgba(255, 255, 255, 0.72);
    transform-origin: 0 50%; transform: scaleX(var(--avance, 0));
    transition: transform 520ms ${OUT_QUINT}; }
  .gna-livret__position { margin: 0; text-align: center; font-size: 0.72rem; letter-spacing: 0.12em;
    text-transform: uppercase; font-variant-numeric: tabular-nums; white-space: nowrap; color: rgba(255, 255, 255, 0.42); }
  .gna-livret__position-court { display: none; }

  /* Téléphone : « Précédente » en rond seul (le mot reste pour le lecteur
     d'écran), « Suivante » en pastille d'or, le mot visible. */
  .gna-livret__commandes .gna-livret__rond { width: 48px; height: 48px; font-size: 1.2rem; }
  .gna-livret__commandes .is-precedent .gna-livret__fleche-texte { position: absolute; width: 1px; height: 1px;
    overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .gna-livret__commandes .gna-livret__fleche.is-suivant { flex-direction: row-reverse; gap: 4px; height: 48px;
    padding: 0 0 0 20px; border-radius: 999px; background: #fdb800; }
  .gna-livret__commandes .is-suivant .gna-livret__fleche-texte { color: #0a0a0a; font-weight: 600; }
  .gna-livret__commandes .is-suivant .gna-livret__rond { background: transparent; border-color: transparent; }
  /* La bague de focus autour de la pastille entière, pas du petit rond dedans. */
  .gna-livret__commandes .gna-livret__fleche.is-suivant:focus-visible { outline: 2px solid #fdb800; outline-offset: 3px; }
  .gna-livret__commandes .is-suivant:focus-visible .gna-livret__rond { outline: none; }

  /* Téléphone étroit (moins de 380 px) : « 4 / 10 » au lieu de « Page 4 sur
     10 » — la phrase entière se glissait sous la pastille d'or. Le lecteur
     d'écran garde la phrase. */
  @media (max-width: 379px) {
    .gna-livret__commandes { gap: 12px; }
    .gna-livret__suivi { flex: 1 1 0; }
    .gna-livret__progression { width: 100%; max-width: 132px; }
    .gna-livret__position-long { position: absolute; width: 1px; height: 1px; overflow: hidden;
      clip-path: inset(50%); white-space: nowrap; }
    .gna-livret__position-court { display: inline; letter-spacing: 0.06em; }
  }
  /* Écran bas (téléphone couché) : la barre et le suivi se serrent, la page
     prend la hauteur. */
  @media (max-height: 520px) {
    .gna-notice__barre { padding-top: max(6px, env(safe-area-inset-top)); }
    .gna-notice__fermer { height: 44px; }
    .gna-notice__fermer-x { width: 32px; height: 32px; }
    .gna-livret__commandes { padding-top: 4px; padding-bottom: max(8px, env(safe-area-inset-bottom)); }
    .gna-livret__commandes .gna-livret__rond { width: 44px; height: 44px; }
    .gna-livret__commandes .gna-livret__fleche.is-suivant { height: 44px; }
    .gna-livret__progression { display: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    .gna-livret__livre, .gna-livret__feuille, .gna-livret__pile, .gna-livret__progression > span {
      transition-duration: 1ms !important; transition-delay: 0ms !important; }
    .gna-livret.is-suite { animation: none; }
    .gna-notice__fermer-x { transition-duration: 1ms !important; }
  }
`;

/* ────────────────────────────────────────────────────────────────────────
   Une page
   ──────────────────────────────────────────────────────────────────────── */

type FeuilletProps = {
  projet: Projet;
  page: PageNotice;
  index: number;
  total: number;
  cote: 'recto' | 'verso';
  /** À l'écran : seule une page visible est atteignable (les autres sont inertes) et joue son montage. */
  visible: boolean;
  /** Faux : la page n'a pas encore été approchée — papier nu, rien dedans (voir `rendues`). */
  rendue: boolean;
  titreRef: React.RefObject<HTMLHeadingElement | null>;
  onAller: (slug: string) => void;
};

function Feuillet({ projet, page, index, total, cote, visible, rendue, titreRef, onAller }: FeuilletProps) {
  const sombre = page.type === 'couverture' || page.type === 'dos';
  const libelle =
    page.type === 'couverture' ? 'Couverture' : page.type === 'dos' ? 'Fin de la notice' : `Page ${index + 1} sur ${total}`;

  return (
    <div
      role="group"
      aria-label={libelle}
      className={`gna-livret__page is-${cote} ${sombre ? 'is-sombre' : 'is-papier'}${visible ? ' is-visible' : ''}`}
      inert={!visible}
    >
      {rendue && <ContenuPage projet={projet} page={page} actif={visible} titreRef={titreRef} onAller={onAller} />}
      {!sombre && (
        <span className="gna-livret__folio" aria-hidden="true">
          {index + 1}
        </span>
      )}
    </div>
  );
}

function ContenuPage({
  projet,
  page,
  actif,
  titreRef,
  onAller,
}: {
  projet: Projet;
  page: PageNotice;
  actif: boolean;
  titreRef: React.RefObject<HTMLHeadingElement | null>;
  onAller: (slug: string) => void;
}) {
  const rangs = plan(projet);
  const { image, logo } = projet;

  switch (page.type) {
    case 'couverture':
      return (
        <div className="gna-livret__couverture">
          {image ? (
            <div className="gna-livret__art">
              <img src={image.src} alt="" decoding="async" />
            </div>
          ) : (
            <div className="gna-livret__art is-vide">
              <GnaMark variant="solid" className="gna-livret__art-marque" />
            </div>
          )}
          <span className="gna-livret__marque" aria-hidden="true">
            <GnaMark variant="solid" className="gna-livret__monogramme" />
          </span>
          <span className="gna-livret__numero-ensemble">N° {numero(projet)}</span>
          <div className="gna-livret__bande">
            <p className="gna-livret__genre">Notice de montage</p>
            <h2 id="gna-notice-titre" ref={titreRef} tabIndex={-1} className="gna-livret__titre">
              {projet.titre}
            </h2>
            <p className="gna-livret__accroche">{projet.accroche}</p>
            <div className="gna-livret__pied-couverture">
              <ul className="gna-livret__pastilles">
                <li>{pluriel(projet.pieces.length, 'pièce', 'pièces')}</li>
                <li>{projet.duree}</li>
              </ul>
              {logo && <img className="gna-livret__logo" src={logo.src} alt={logo.nom} decoding="async" />}
            </div>
          </div>
          <span className="gna-livret__lustre" aria-hidden="true" />
        </div>
      );

    case 'boite':
      return (
        <div className="gna-livret__contenu">
          <h3 className="gna-livret__surtitre">Dans ce coffret</h3>
          <dl className="gna-livret__faits">
            {(
              [
                ['Client', projet.client],
                ['Région', projet.region],
                ['Durée', projet.duree],
                ['Équipe', pluriel(projet.equipe, 'personne', 'personnes')],
              ] as const
            ).map(([etiquette, valeur]) => (
              <div key={etiquette}>
                <dt>{etiquette}</dt>
                <dd>{valeur}</dd>
              </div>
            ))}
          </dl>
          <div className="gna-livret__inventaire-zone">
            <h4 className="gna-livret__surtitre">Les pièces</h4>
            <ul className="gna-livret__inventaire gna-livret__encadre">
              {rangs.map(({ piece }) => (
                <li key={piece.id}>
                  <span className="gna-livret__icone" aria-hidden="true">
                    <Brique longueur={piece.longueur} />
                  </span>
                  <span className="gna-livret__inventaire-nom">
                    <b>1x</b>
                    {piece.libelle}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      );

    case 'depart':
      return (
        <div className="gna-livret__contenu">
          <p className="gna-livret__surtitre">Avant de commencer</p>
          <h3 className="gna-livret__titre-page">Le point de départ</h3>
          <p className="gna-livret__texte">{projet.depart}</p>
          <div className="gna-livret__scene">
            <div className="gna-livret__montage">
              <Montage projet={projet} mode="plan" />
            </div>
          </div>
          <p className="gna-livret__legende">
            Le plan&nbsp;: {pluriel(rangs.length, 'pièce à poser', 'pièces à poser')}.
          </p>
        </div>
      );

    case 'etape': {
      const rang = rangs[page.etape - 1];
      const note = projet.pieces.find((p) => p.piece === rang.piece.id)?.note ?? '';
      return (
        <div className="gna-livret__contenu">
          <div className="gna-livret__etape-tete" aria-hidden="true">
            <span className="gna-livret__numero">{page.etape}</span>
            <span className="gna-livret__encadre">
              <span className="gna-livret__icone">
                <Brique longueur={rang.piece.longueur} className="gna-piece--or" />
              </span>
              <span className="gna-livret__quantite">1x</span>
            </span>
          </div>
          <div className="gna-livret__scene">
            <div className="gna-livret__montage">
              <Montage projet={projet} mode="etape" etape={page.etape} actif={actif} />
            </div>
          </div>
          <h3 className="gna-livret__piece-nom">
            <span className="gna-livret__lecteur">
              Étape {page.etape} sur {rangs.length}&nbsp;:{' '}
            </span>
            {rang.piece.libelle}
          </h3>
          {note && <p className="gna-livret__texte">{phrase(note)}</p>}
        </div>
      );
    }

    case 'modele':
      return (
        <div className="gna-livret__contenu">
          <h3 className="gna-livret__surtitre">Le modèle fini</h3>
          <div className="gna-livret__scene">
            <div className="gna-livret__montage">
              <Montage projet={projet} mode="fini" actif={actif} />
            </div>
          </div>
          <p className="gna-livret__legende">
            <strong>
              N° {numero(projet)} — {projet.titre}
            </strong>
            {pluriel(rangs.length, 'pièce', 'pièces')}, posées en {projet.duree}.
          </p>
        </div>
      );

    case 'construit':
      return (
        <div className="gna-livret__contenu">
          <h3 className="gna-livret__surtitre">Ce que nous avons construit</h3>
          {image && (
            <figure className="gna-livret__figure">
              <div className="gna-image-brique">
                <span className="gna-piece__tenons" aria-hidden="true" />
                <img
                  className="gna-image-brique__image"
                  src={image.src}
                  alt={image.alt}
                  width={1200}
                  height={750}
                  decoding="async"
                />
                <span className="gna-image-brique__modele" aria-hidden="true" />
              </div>
              {image.legende && <figcaption className="gna-livret__legende-image">{image.legende}</figcaption>}
            </figure>
          )}
          <p className={`gna-livret__texte${image ? '' : ' is-seul'}`}>{projet.construit}</p>
        </div>
      );

    case 'resultats':
      return (
        <div className="gna-livret__contenu">
          <h3 className="gna-livret__surtitre">Ce que ça a changé</h3>
          <dl className="gna-livret__chiffres">
            {projet.resultats.map(({ valeur, legende }) => (
              <div key={legende} className="gna-livret__chiffre">
                <dt className="gna-livret__valeur">{valeur}</dt>
                <dd>{legende}</dd>
              </div>
            ))}
          </dl>
          {PROVISOIRE && <p className="gna-livret__exemple">Exemple — chiffres fictifs, à titre d’illustration.</p>}
        </div>
      );

    case 'dos': {
      const i = PROJETS.indexOf(projet);
      const precedent = PROJETS[(i - 1 + PROJETS.length) % PROJETS.length];
      const suivant = PROJETS[(i + 1) % PROJETS.length];
      // Les voisins, sans doublon (deux projets : le précédent EST le suivant).
      const voisins = PROJETS.length < 2 ? [] : suivant === precedent ? [suivant] : [precedent, suivant];
      return (
        <div className="gna-livret__dos">
          <p className="gna-livret__genre">Votre projet</p>
          <h3 className="gna-livret__dos-titre">
            <span>Le prochain coffret</span>
            <em>est le vôtre.</em>
          </h3>
          <a className="gna-livret__appel" href="/contact">
            Parlons-en <span aria-hidden="true">↗</span>
          </a>
          {voisins.length > 0 && (
            <div className="gna-livret__voisins">
              <p className="gna-livret__genre">Les autres coffrets</p>
              <ul>
                {voisins.map((v) => (
                  <li key={v.slug}>
                    <button type="button" className="gna-livret__voisin" onClick={() => onAller(v.slug)}>
                      <small>N° {numero(v)}</small>
                      <span>{v.titre}</span>
                      <i aria-hidden="true">→</i>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="gna-livret__colophon">
            <GnaMark variant="solid" />
            Groupe Nolet &amp; Andrews
          </p>
        </div>
      );
    }
  }
}

/* ────────────────────────────────────────────────────────────────────────
   Le livret
   ──────────────────────────────────────────────────────────────────────── */

/** Ce que le dialogue commande au livret : le clavier, le focus d'arrivée, et le passage boîte ↔ livret. */
type Pilote = {
  tourner: (vers: 1 | -1) => void;
  focaliser: () => void;
  /** Le rectangle du livret FERMÉ à l'écran — ce qui sort de la boîte et y rentre. */
  rectCouverture: () => DOMRect | null;
  /** Referme le livret sur sa couverture, toutes les feuilles d'un seul geste. Faux s'il l'était déjà. */
  replier: (duree: number) => boolean;
};

/** La double page, dès qu'elle tient lisible ; en dessous, une page à la fois. */
const REQUETE_LARGE = '(min-width: 900px) and (min-height: 560px)';
const abonnerLarge = (rappel: () => void) => {
  const m = window.matchMedia(REQUETE_LARGE);
  m.addEventListener('change', rappel);
  return () => m.removeEventListener('change', rappel);
};
const lireLarge = () => window.matchMedia(REQUETE_LARGE).matches;
const useLarge = () => useSyncExternalStore(abonnerLarge, lireLarge, () => true);

/**
 * ⚠️ Mémoïsé : à la fermeture, la page et le dialogue se re-rendent au premier
 * instant de l'animation ; le livret, dont rien ne change, n'a pas à suivre —
 * c'était autant de travail volé à la première image.
 */
const Livret = React.memo(function Livret({
  projet,
  suite,
  porteurRef,
  pilote,
  onAller,
}: {
  projet: Projet;
  /** Vrai quand on arrive d'un autre livret (le dos) : entrée en fondu, focus sur le titre. */
  suite: boolean;
  porteurRef: React.Ref<HTMLDivElement>;
  pilote: React.Ref<Pilote>;
  onAller: (slug: string) => void;
}) {
  const large = useLarge();
  const pages = useMemo(() => pagesDe(projet), [projet]);
  const N = pages.length;
  /** Les feuilles : N est pair, une feuille porte deux pages. */
  const M = N / 2;

  /**
   * Deux positions tenues ensemble, pour passer d'un format à l'autre sans
   * perdre sa page : `vue`, la double page (0 = couverture, M = dos), et
   * `page`, la page seule.
   */
  const [vue, setVue] = useState(0);
  const [page, setPage] = useState(0);
  /** La feuille « en l'air », tant qu'elle n'a pas passé 90°. */
  const [volant, setVolant] = useState<number | null>(null);
  /** Le repli (fermeture) : les feuilles 0 … repli − 1 en l'air ensemble, jusqu'à 90°. */
  const [repli, setRepli] = useState<number | null>(null);
  const [duree, setDuree] = useState(DUREE);
  const moteur = useRef({
    vue: 0,
    cible: 0,
    volant: null as number | null,
    minuteur: 0,
    /** Téléphone : la page vers laquelle on défile, le temps d'y arriver. */
    pageCible: null as number | null,
  });

  const livreRef = useRef<HTMLDivElement>(null);
  const pisteRef = useRef<HTMLDivElement>(null);
  const suivantRef = useRef<HTMLButtonElement>(null);
  const precedentRef = useRef<HTMLButtonElement>(null);
  /** Le focus était dans une page qui va devenir inerte : il faudra le reposer (voir plus bas). */
  const aReposer = useRef(false);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const glisse = useRef<number | null>(null);

  const poser = (v: number) => {
    moteur.current.vue = v;
    setVue(v);
    setPage(v === 0 ? 0 : Math.min(N - 1, 2 * v - 1));
  };

  /** Une feuille de plus vers la cible — la suivante attend que celle-ci soit de chant. */
  const pas = () => {
    const m = moteur.current;
    if (m.volant !== null || m.vue === m.cible) return;
    const vers = m.cible > m.vue ? 1 : -1;
    const feuille = vers > 0 ? m.vue : m.vue - 1;
    const d = Math.abs(m.cible - m.vue) > 1 ? DUREE_RAPIDE : DUREE;
    m.volant = feuille;
    setVolant(feuille);
    setDuree(d);
    poser(m.vue + vers);
    m.minuteur = window.setTimeout(() => {
      m.volant = null;
      setVolant(null);
      pas();
    }, d / 2);
  };

  const allerA = (s: number) => {
    const m = moteur.current;
    m.cible = Math.max(0, Math.min(M, s));
    if (prefersReducedMotion()) {
      window.clearTimeout(m.minuteur);
      m.volant = null;
      setVolant(null);
      poser(m.cible);
      return;
    }
    pas();
  };

  const allerPage = (i: number) => {
    const el = pisteRef.current;
    if (!el) return;
    const c = Math.max(0, Math.min(N - 1, i));
    moteur.current.pageCible = c;
    el.scrollTo({ left: c * el.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  /** Le focus est-il dans une page ? Elle va tourner, et devenir inerte. */
  const noterFocus = () => {
    if (document.activeElement?.closest('.gna-livret__page')) aReposer.current = true;
  };

  const tourner = (vers: 1 | -1) => {
    noterFocus();
    if (large) allerA(moteur.current.cible + vers);
    else allerPage((moteur.current.pageCible ?? page) + vers);
  };

  const rectCouverture = () => {
    if (!large) return pisteRef.current?.querySelector('.gna-livret__page.is-visible')?.getBoundingClientRect() ?? null;
    const livre = livreRef.current;
    const porteur = livre?.closest<HTMLElement>('.gna-notice__porteur');
    if (!livre || !porteur) return null;
    // Le livre est centré dans le porteur ; fermé, sa couverture — la moitié
    // droite, décalée d'un quart — l'est aussi. Calculé, pas mesuré : à la
    // fermeture, le livret est peut-être ouvert, et va se refermer en route.
    const p = porteur.getBoundingClientRect();
    const l = livre.offsetWidth;
    const h = livre.offsetHeight;
    return new DOMRect(p.left + (p.width - l) / 2 + l / 4, p.top + (p.height - h) / 2, l / 2, h);
  };

  const replier = (d: number) => {
    const m = moteur.current;
    if (!large || m.vue === 0) return false;
    window.clearTimeout(m.minuteur);
    const depuis = m.vue;
    m.cible = 0;
    m.volant = null;
    setVolant(null);
    setDuree(d);
    setRepli(depuis);
    poser(0);
    m.minuteur = window.setTimeout(() => setRepli(null), d / 2);
    return true;
  };

  useImperativeHandle(pilote, () => ({
    tourner,
    focaliser: () => suivantRef.current?.focus({ preventScroll: true }),
    rectCouverture,
    replier,
  }));

  // Téléphone : la page suit le défilement, et la double page avec elle.
  const surDefilement = () => {
    const el = pisteRef.current;
    if (!el || !el.clientWidth) return;
    const i = Math.max(0, Math.min(N - 1, Math.round(el.scrollLeft / el.clientWidth)));
    const m = moteur.current;
    if (m.pageCible === i) m.pageCible = null;
    if (i === page) return;
    noterFocus();
    setPage(i);
    m.vue = m.cible = Math.ceil(i / 2);
    setVue(m.vue);
  };

  // Passage au format téléphone (ou arrivée dessus) : la piste se cale sur la page en cours.
  useLayoutEffect(() => {
    if (large) return;
    const m = moteur.current;
    window.clearTimeout(m.minuteur);
    m.volant = null;
    m.pageCible = null;
    const el = pisteRef.current;
    if (el) el.scrollLeft = page * el.clientWidth;
    // Seul le changement de format compte ici.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [large]);

  // ⚠️ Le focus dans une page qui tourne (le titre de la couverture, le lien
  // du dos…) : la page devient inerte, le navigateur le lâche sur <body>, et
  // le clavier ne mène plus nulle part. On le repose sur les commandes —
  // « Suivante », ou « Précédente » au dos. Pas après un clic sur une page :
  // la souris n'avait pas le focus dedans, on n'en impose pas.
  useEffect(() => {
    if (!aReposer.current) return;
    aReposer.current = false;
    const a = document.activeElement;
    if (a && a !== document.body && !a.closest('[inert]')) return;
    const fin = large ? vue === M : page === N - 1;
    (fin ? precedentRef : suivantRef).current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vue, page]);

  // Arrivé d'un autre livret : le titre prend le focus, le lecteur d'écran l'annonce.
  useEffect(() => {
    if (suite) titreRef.current?.focus({ preventScroll: true });
  }, [suite]);

  useEffect(
    () => () => {
      window.clearTimeout(moteur.current.minuteur);
    },
    [],
  );

  const visibles = large ? [2 * vue - 1, 2 * vue].filter((p) => p >= 0 && p < N) : [page];
  const debut = large ? vue === 0 : page === 0;
  const fin = large ? vue === M : page === N - 1;
  const position = debut
    ? 'Couverture'
    : fin
      ? 'Fin de la notice'
      : large
        ? `Pages ${2 * vue}–${2 * vue + 1} sur ${N}`
        : `Page ${page + 1} sur ${N}`;

  /**
   * L'ordre d'empilement : la feuille en l'air au-dessus de tout ; à droite, la
   * première dessus ; à gauche, la dernière. Au repli, les feuilles tournées
   * volent ensemble, même angle : jusqu'à 90°, on voit le verso de la dernière
   * (la page de gauche) ; après, le recto de la première — la couverture.
   */
  const rangFeuille = (j: number) =>
    repli !== null && j < repli ? M + 2 + j : volant === j ? M + 2 : j < vue ? j + 1 : M - j;

  /**
   * Les pages dont le contenu existe : celles qu'on a approchées — la double
   * page en cours et ses voisines, ou la page et les deux de chaque côté —,
   * et elles restent. À l'ouverture, c'est la couverture et la première
   * double page, pas tout le livret : monter, mettre en forme et peindre dix
   * pages d'un coup bloquait la première image de la sortie de la boîte.
   * ⚠️ Un ensemble qui ne fait que grandir, tenu dans une ref et complété au
   * rendu : idempotent, donc sans danger si React rend deux fois.
   */
  const rendues = useRef(new Set<number>());
  const proches = large ? [2 * vue - 3, 2 * vue + 2] : [page - 2, page + 2];
  for (let i = Math.max(0, proches[0]); i <= Math.min(N - 1, proches[1]); i++) rendues.current.add(i);

  // Une flèche qui disparaît (la précédente en arrivant sur la couverture, la
  // suivante au dos) ne garde pas le focus : il passe à l'autre. Avant la
  // peinture, tant que le navigateur ne l'a pas encore lâché sur <body>.
  useLayoutEffect(() => {
    const a = document.activeElement;
    if (debut && a === precedentRef.current) suivantRef.current?.focus({ preventScroll: true });
    else if (fin && a === suivantRef.current) precedentRef.current?.focus({ preventScroll: true });
  }, [debut, fin]);

  const fleche = (sens: 'precedent' | 'suivant') => {
    const cache = sens === 'precedent' ? debut : fin;
    return (
      <button
        ref={sens === 'precedent' ? precedentRef : suivantRef}
        type="button"
        className={`gna-livret__fleche is-${sens} gna-notice__chrome`}
        data-cache={cache}
        onClick={() => !cache && tourner(sens === 'precedent' ? -1 : 1)}
      >
        <span className="gna-livret__rond" aria-hidden="true">
          {sens === 'precedent' ? '←' : '→'}
        </span>
        <span className="gna-livret__fleche-texte">
          {sens === 'precedent' ? 'Précédente' : debut ? 'Ouvrir' : 'Suivante'}
        </span>
      </button>
    );
  };
  const avance = large ? vue / M : page / (N - 1);

  const feuillet = (i: number) => {
    const cote = i % 2 ? 'verso' : 'recto';
    const visible = visibles.includes(i);
    return (
      <Feuillet
        key={i}
        projet={projet}
        page={pages[i]}
        index={i}
        total={N}
        cote={cote}
        visible={visible}
        rendue={rendues.current.has(i)}
        titreRef={titreRef}
        onAller={onAller}
      />
    );
  };

  return (
    <>
      <div ref={porteurRef} className="gna-notice__porteur">
        <div
          className={`gna-livret ${large ? 'gna-livret--large' : 'gna-livret--petit'}${suite ? ' is-suite' : ''}`}
          style={{ ['--duree' as string]: `${duree}ms` }}
        >
          {large ? (
            <div
              ref={livreRef}
              className="gna-livret__livre"
              style={{ ['--decalage' as string]: vue === 0 ? '-25%' : vue === M ? '25%' : '0%' }}
              // Au doigt, sur une tablette : on glisse pour tourner.
              onPointerDown={(e) => {
                if (e.pointerType !== 'mouse') glisse.current = e.clientX;
              }}
              onPointerUp={(e) => {
                const x0 = glisse.current;
                glisse.current = null;
                if (x0 === null || Math.abs(e.clientX - x0) < 48) return;
                tourner(e.clientX < x0 ? 1 : -1);
              }}
            >
              <span className="gna-livret__pile is-gauche" data-vide={vue === 0} aria-hidden="true" />
              <span className="gna-livret__pile is-droite" data-vide={vue === M} aria-hidden="true" />
              {Array.from({ length: M }, (_, j) => (
                <div
                  key={j}
                  className="gna-livret__feuille"
                  data-tournee={j < vue}
                  style={{ zIndex: rangFeuille(j) }}
                >
                  {feuillet(2 * j)}
                  {feuillet(2 * j + 1)}
                </div>
              ))}
              {fleche('precedent')}
              {fleche('suivant')}
            </div>
          ) : (
            <div
              ref={pisteRef}
              className="gna-livret__piste"
              onScroll={surDefilement}
              onPointerDown={() => {
                moteur.current.pageCible = null;
              }}
            >
              {pages.map((_, i) => (
                <div key={i} className="gna-livret__case">
                  {feuillet(i)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <nav className="gna-livret__commandes gna-notice__chrome" aria-label="Pages de la notice">
        {!large && fleche('precedent')}
        <div className="gna-livret__suivi">
          <span className="gna-livret__progression" aria-hidden="true">
            <span style={{ ['--avance' as string]: avance }} />
          </span>
          <p className="gna-livret__position" aria-live="polite">
            <span className="gna-livret__position-long">{position}</span>
            {!large && (
              <span className="gna-livret__position-court" aria-hidden="true">
                {page + 1} / {N}
              </span>
            )}
          </p>
        </div>
        {!large && fleche('suivant')}
      </nav>
    </>
  );
});

/* ────────────────────────────────────────────────────────────────────────
   Le dialogue
   ──────────────────────────────────────────────────────────────────────── */

type Props = {
  /** Le projet à montrer — `null` : la notice se referme (dans son coffret). */
  projet: Projet | null;
  /** Faux : la notice apparaît sur place, sans sortir d'un coffret (lien profond). */
  glisser: boolean;
  /** Le rectangle à l'écran de la face avant du coffret d'un projet. */
  origine: (slug: string) => DOMRect | null;
  onFermer: () => void;
  onAller: (slug: string) => void;
  /** Appelée une fois la notice rangée : la page referme le couvercle et rend le focus. */
  onRangee: (slug: string) => void;
};

const OUT_CUBIC = 'cubic-bezier(0.33, 1, 0.68, 1)';

/* ── Le passage boîte ↔ livret ───────────────────────────────────────────────
   Deux gestes, et la boîte reste visible pendant le premier.
     1. La MONTÉE : le livret fermé, à la taille de la boîte, sort par
        l'ouverture. Tant qu'il n'en est pas sorti, tout ce qui est sous
        l'arête haute de la face avant, entre ses flancs, est caché (le masque
        de la coquille) : il vient de DEDANS, il ne glisse pas devant.
     2. L'APPROCHE : de là, il vient vers vous — il grandit jusqu'au centre.
   La fermeture refait le chemin à l'envers : le livret se referme en route
   (toutes les feuilles d'un geste), recule au-dessus de la boîte, et y
   plonge ; le couvercle se rabat une fois qu'il est dedans.
   Le voile, lui, part lentement : on doit voir la boîte d'où sort le livret.

   ⚠️ Les deux gestes se CHEVAUCHENT : l'approche commence pendant que la
   montée finit. Mis bout à bout, chacun s'arrêtait au raccord — le livret
   restait suspendu au-dessus de la boîte un bon huitième de seconde, et le
   mouvement se lisait en deux temps. Un chevauchement ne s'écrit pas avec
   deux courbes d'accélération : la trajectoire est calculée ici, échantillonnée
   en images clés (interpolées linéairement, assez serrées pour être lisses),
   et jouée par le navigateur — sur le compositeur, comme avant.
   ⚠️ Plus de fondu du livret : une feuille à moitié transparente par-dessus la
   boîte faisait « fantôme ». Le masque suffit à le cacher au départ. */

/** Une courbe de Bézier cubique d'accélération, comme cubic-bezier() en CSS : x → y. */
const courbe = (x1: number, y1: number, x2: number, y2: number) => {
  const bx = (t: number) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
  const by = (t: number) => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    // Par dichotomie : x(t) est croissante. Vingt pas, bien en deçà du pixel.
    let a = 0;
    let b = 1;
    for (let i = 0; i < 20; i++) {
      const m = (a + b) / 2;
      if (bx(m) < x) a = m;
      else b = m;
    }
    return by((a + b) / 2);
  };
};
const borne = (t: number) => Math.min(1, Math.max(0, t));

/** La montée : elle prend son élan, et se pose au-dessus de l'ouverture. */
const MONTEE = courbe(0.33, 0, 0.25, 1);
/** L'approche : départ doux, longue pose — on le voit venir. */
const APPROCHE = courbe(0.4, 0, 0.1, 1);
/** Le recul : du centre au-dessus de la boîte. */
const RECUL = courbe(0.4, 0, 0.45, 1);
/** La descente : il plonge dans la boîte en prenant de la vitesse. */
const DESCENTE = courbe(0.45, 0, 0.8, 0.55);
/** Le voile : lent à démarrer, pour qu'on voie la boîte pendant la montée. */
const DOUX = 'cubic-bezier(0.45, 0, 0.55, 1)';
/** ⚠️ Même liste de fonctions que les poses (translate puis scale) : interpolation terme à terme. */
const IDENTITE = 'translate(0px, 0px) scale(1)';

const OUVERTURE_MS = 860;
const FERMETURE_MS = 640;
/** Le livret qui se referme en route (seulement s'il est ouvert). */
const REPLI_MS = 420;
/** Images clés par passage : une toutes les ~20 ms. */
const ECHANTILLONS = 42;
/** Une fois rangé, le livret reste monté (dialogue fermé : il ne coûte rien) ; on le défait plus tard, au calme. */
const DEMONTAGE_MS = 900;

/**
 * Le passage entre la boîte et le centre, en images clés pour le porteur, et
 * le masque de la boîte. `c` : le livret fermé à l'écran (sans transformation) ;
 * `o` : la face avant du coffret, son arête haute = l'ouverture.
 *   dedans  le livret à la taille de la boîte, son bord haut sous l'ouverture ;
 *   sorti   un peu plus grand, son bord bas nettement au-dessus de l'ouverture ;
 *   centre  la pose finale (aucune transformation).
 * Échelle UNIFORME, bornée par la HAUTEUR de la face : le livret tient dans la
 * boîte, et n'a que sa hauteur à monter pour en sortir.
 * `sens` : « sortie » (dedans → centre) ou « rentree » (centre → dedans).
 * Rend aussi `libre` : la fraction du trajet où le livret est entièrement
 * au-dessus de l'ouverture — c'est là que le masque s'ôte (sortie) ou se pose
 * (rentrée), sans rien couper de visible.
 * Le porteur a son origine en haut à gauche : un point X du porteur va en
 * P + t + s·(X − P).
 * ⚠️ À mesurer sans animation en cours sur le porteur : après `annuler()`.
 */
const trajet = (porteur: HTMLElement, c: DOMRect, o: DOMRect, sens: 'sortie' | 'rentree') => {
  const p = porteur.getBoundingClientRect();
  const y0 = o.top + 1;
  const s0 = Math.min(0.5, (o.width * 0.78) / c.width, (o.height * 0.92) / c.height);
  const s1 = s0 * 1.06;
  const h1 = c.height * s1;
  const x0 = o.left + o.width / 2;
  const dedans = { x: x0, y: y0 + 2 + (c.height * s0) / 2, s: s0 };
  const sorti = { x: x0, y: y0 - Math.max(10, h1 * 0.2) - h1 / 2, s: s1 };
  const centre = { x: c.left + c.width / 2, y: c.top + c.height / 2, s: 1 };

  const pose = (t: number) => {
    // Deux gestes qui se chevauchent, chacun avec sa courbe.
    const [a, b, de, mi, vers] =
      sens === 'sortie'
        ? [MONTEE(borne(t / 0.42)), APPROCHE(borne((t - 0.24) / 0.76)), dedans, sorti, centre]
        : [RECUL(borne(t / 0.6)), DESCENTE(borne((t - 0.46) / 0.54)), centre, sorti, dedans];
    return {
      x: de.x + a * (mi.x - de.x) + b * (vers.x - mi.x),
      y: de.y + a * (mi.y - de.y) + b * (vers.y - mi.y),
      s: de.s + a * (mi.s - de.s) + b * (vers.s - mi.s),
    };
  };
  const transform = ({ x, y, s }: { x: number; y: number; s: number }) => {
    const tx = x - p.left - s * (centre.x - p.left);
    const ty = y - p.top - s * (centre.y - p.top);
    return `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
  };

  const images: Keyframe[] = [];
  let libre: number | null = null;
  let plusHaut = { t: 0, bas: Infinity };
  for (let i = 0; i <= ECHANTILLONS; i++) {
    const t = i / ECHANTILLONS;
    const q = pose(t);
    const bas = q.y + (c.height * q.s) / 2;
    if (libre === null && bas <= y0 - 1) libre = t;
    if (bas < plusHaut.bas) plusHaut = { t, bas };
    const bout = (sens === 'sortie' && i === ECHANTILLONS) || (sens === 'rentree' && i === 0);
    images.push({ offset: t, transform: bout ? IDENTITE : transform(q) });
  }
  return {
    images,
    libre: libre ?? plusHaut.t,
    // La coquille couvre l'écran : ses coordonnées sont celles de l'écran.
    // Tout, sauf le dedans de la boîte — sous l'ouverture, entre ses flancs.
    masque: `polygon(0 0, 100% 0, 100% 100%, ${o.right + 1}px 100%, ${o.right + 1}px ${y0}px, ${o.left - 1}px ${y0}px, ${o.left - 1}px 100%, 0 100%)`,
  };
};

/** Un rectangle d'origine n'a de sens que s'il est à l'écran. */
const aLEcran = (r: DOMRect | null) =>
  !!r && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;

export default function Notice({ projet, glisser, origine, onFermer, onAller, onRangee }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const voileRef = useRef<HTMLDivElement>(null);
  const coquilleRef = useRef<HTMLDivElement>(null);
  const porteurRef = useRef<HTMLDivElement>(null);
  const pilote = useRef<Pilote>(null);
  const animations = useRef<Animation[]>([]);
  const fermeture = useRef(false);
  const demontage = useRef(0);

  // Le projet à l'écran survit à la fermeture : le livret rentre dans sa
  // boîte avec ses pages, pas vide — et il reste monté un moment après (voir
  // DEMONTAGE_MS).
  const [affiche, setAffiche] = useState<Projet | null>(projet);

  // Le premier livret d'une ouverture ne vole pas le focus à « Ouvrir la
  // notice » ; ceux qui suivent (depuis le dos) le donnent à leur titre — y
  // compris quand on revient au premier. Calculé AU RENDU : posé dans un
  // effet, il arriverait après celui du livret, qui aurait déjà pris le focus.
  // Chaque ouverture a son livret neuf, fermé sur sa couverture : d'où le
  // compteur dans la clé.
  const [suite, setSuite] = useState(false);
  const [ouvertures, setOuvertures] = useState(0);
  const [etaitOuverte, setEtaitOuverte] = useState(projet !== null);
  if ((projet !== null) !== etaitOuverte) {
    setEtaitOuverte(projet !== null);
    if (projet) {
      setSuite(false); // une nouvelle ouverture
      setOuvertures((n) => n + 1);
    }
  } else if (projet && affiche && projet !== affiche) {
    setSuite(true); // d'un livret à l'autre, notice ouverte
  }
  if (projet && projet !== affiche) setAffiche(projet);

  const annuler = () => {
    animations.current.forEach((a) => a.cancel());
    animations.current = [];
  };

  const verrou = (actif: boolean) => {
    document.documentElement.classList.toggle('gna-notice-ouverte', actif);
  };

  // Ouverture et fermeture : seulement quand on passe de fermé à ouvert, ou
  // l'inverse. Le passage d'un projet à l'autre ne touche pas à la scène.
  const ouverte = projet !== null;
  useLayoutEffect(() => {
    const d = dialogRef.current;
    const coquille = coquilleRef.current;
    const voile = voileRef.current;
    const porteur = porteurRef.current;
    if (!d || !coquille || !voile) return;
    const reduit = prefersReducedMotion();
    const chrome = [...coquille.querySelectorAll<HTMLElement>('.gna-notice__chrome')];

    if (ouverte && projet) {
      if (d.open && !fermeture.current) return;
      annuler();
      window.clearTimeout(demontage.current);
      fermeture.current = false;
      if (!d.open) d.showModal();
      verrou(true);

      // Le couvercle bascule d'abord (la page l'a ouvert dans le même rendu) ;
      // le livret part 40 ms plus tard, de dedans. Les mesures d'abord, toutes
      // ensemble : une seule mise en page forcée.
      const o = glisser && !reduit ? origine(projet.slug) : null;
      const c = porteur && o && aLEcran(o) ? pilote.current?.rectCouverture() ?? null : null;
      const sort = !!(porteur && c && o);
      const anims: Animation[] = [
        voile.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: reduit ? 1 : sort ? 620 : 420,
          delay: reduit ? 0 : sort ? 120 : 0,
          easing: sort ? DOUX : OUT_CUBIC,
          fill: 'backwards',
        }),
        // La barre et les commandes arrivent quand le livret se pose.
        ...chrome.map((el) =>
          el.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: reduit ? 1 : 320,
            delay: reduit ? 0 : sort ? Math.round(OUVERTURE_MS * 0.6) : 120,
            easing: 'linear',
            fill: 'backwards',
          }),
        ),
      ];
      if (porteur && c && o) {
        const t = trajet(porteur, c, o, 'sortie');
        anims.push(
          porteur.animate(t.images, { duration: OUVERTURE_MS, delay: 40, easing: 'linear', fill: 'backwards' }),
          // Le masque de la boîte, jusqu'à ce que le livret en soit sorti — pas une image de plus.
          coquille.animate([{ clipPath: t.masque }, { clipPath: t.masque }], {
            duration: 40 + OUVERTURE_MS * t.libre,
          }),
        );
      } else if (porteur) {
        anims.push(
          porteur.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], {
            duration: reduit ? 1 : 380, easing: OUT_QUINT, fill: 'backwards',
          }),
        );
      }
      animations.current = anims;
      pilote.current?.focaliser();
      return;
    }

    // Fermeture : le livret rentre dans le coffret du projet affiché.
    if (!d.open || fermeture.current || !affiche) return;
    fermeture.current = true;
    annuler();
    const o = reduit ? null : origine(affiche.slug);
    const c = porteur && o && aLEcran(o) ? pilote.current?.rectCouverture() ?? null : null;
    const anims: Animation[] = chrome.map((el) =>
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduit ? 1 : 140, easing: 'linear', fill: 'forwards' }),
    );
    if (porteur && c && o) {
      const t = trajet(porteur, c, o, 'rentree');
      // Ouvert, le livret se referme en route ; le recul lui en laisse le temps.
      const replie = pilote.current?.replier(REPLI_MS) ?? false;
      const duree = FERMETURE_MS + (replie ? 80 : 0);
      anims.push(
        voile.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 540, delay: 140, easing: DOUX, fill: 'forwards',
        }),
        porteur.animate(t.images, { duration: duree, easing: 'linear', fill: 'forwards' }),
        // Le masque de la boîte, dès que le livret est au-dessus de l'ouverture.
        coquille.animate([{ clipPath: t.masque }, { clipPath: t.masque }], {
          delay: duree * t.libre, duration: duree * (1 - t.libre), fill: 'forwards',
        }),
      );
    } else {
      anims.push(
        voile.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: reduit ? 1 : 420, delay: reduit ? 0 : 60, easing: 'linear', fill: 'forwards',
        }),
      );
      if (porteur) {
        anims.push(
          porteur.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(16px)' }], {
            duration: reduit ? 1 : 260, easing: 'linear', fill: 'forwards',
          }),
        );
      }
    }
    animations.current = anims;
    const slug = affiche.slug;
    Promise.all(anims.map((a) => a.finished))
      .then(() => {
        if (!fermeture.current) return; // rouverte entre-temps
        // fermeture reste levée jusqu'à l'événement « close » qui suit : c'est
        // ainsi que onClose reconnaît NOTRE fermeture de celle du navigateur.
        d.close();
        annuler(); // efface les états « fill: forwards »
        verrou(false);
        onRangee(slug);
        // ⚠️ Pas de démontage ici : défaire le livret dans la même tâche que le
        // couvercle qui se rabat lui volait ses premières images. Le dialogue
        // est fermé, le livret n'est plus peint : on le défait plus tard.
        window.clearTimeout(demontage.current);
        demontage.current = window.setTimeout(() => {
          if (!dialogRef.current?.open) setAffiche(null);
        }, DEMONTAGE_MS);
      })
      .catch(() => {
        /* annulée par une réouverture : rien à faire */
      });
    // Seul le passage ouvert ↔ fermé déclenche ce bloc — voir plus haut.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouverte]);

  // Démonté en pleine ouverture (navigation) : on ne laisse pas la page verrouillée.
  useEffect(
    () => () => {
      verrou(false);
      window.clearTimeout(demontage.current);
    },
    [],
  );

  // ←/→ tournent les pages. ⚠️ Écouté sur le DOCUMENT, pas sur le
  // dialogue : un clic sur une page (rien de focalisable) pose le focus sur
  // <body>, hors du dialogue, et ses touches n'y passeraient plus.
  useEffect(() => {
    if (!ouverte) return;
    const surTouche = (e: KeyboardEvent) => {
      const p = pilote.current;
      if (!p || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') p.tourner(1);
      else if (e.key === 'ArrowLeft') p.tourner(-1);
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', surTouche);
    return () => document.removeEventListener('keydown', surTouche);
  }, [ouverte]);

  return (
    <dialog
      ref={dialogRef}
      className="gna-notice"
      aria-labelledby="gna-notice-titre"
      // Échap : la fermeture animée plutôt que la fermeture sèche du navigateur.
      onCancel={(e) => {
        e.preventDefault();
        onFermer();
      }}
      // Le navigateur peut fermer le dialogue lui-même (Échap répété, sans geste
      // entre-temps : il n'émet alors plus « cancel »). On se remet d'aplomb.
      onClose={() => {
        if (fermeture.current) {
          fermeture.current = false;
          return;
        }
        if (!affiche) return;
        annuler();
        verrou(false);
        const slug = affiche.slug;
        setAffiche(null);
        onFermer();
        onRangee(slug);
      }}
    >
      <style>{CSS}</style>
      <div ref={voileRef} className="gna-notice__voile" onClick={onFermer} />

      <div ref={coquilleRef} className="gna-notice__coquille">
        <div className="gna-notice__barre gna-notice__chrome">
          <p className="gna-notice__repere">
            {affiche && (
              <>
                N° {numero(affiche)}
                <span className="gna-notice__repere-titre"> — {affiche.titre}</span>
              </>
            )}
          </p>
          <button type="button" className="gna-notice__fermer" aria-keyshortcuts="Escape" onClick={onFermer}>
            Fermer
            <span className="gna-notice__fermer-x" aria-hidden="true">
              <svg viewBox="0 0 14 14" fill="none">
                <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
          </button>
        </div>

        {affiche && (
          <Livret
            key={`${affiche.slug}:${ouvertures}`}
            projet={affiche}
            suite={suite}
            porteurRef={porteurRef}
            pilote={pilote}
            onAller={onAller}
          />
        )}
      </div>
    </dialog>
  );
}

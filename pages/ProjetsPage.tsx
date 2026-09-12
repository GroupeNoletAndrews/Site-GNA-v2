import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import CookieNotice from '../components/Legal/CookieNotice';
import PiedDePage from '../components/Site/PiedDePage';
import FicheProjet from '../components/Projets/FicheProjet';
import Montage, {
  Brique,
  CHUTE_PAS_MS,
  JETONS_CSS,
  MONTAGE_CSS,
  MontageVide,
  OUT_QUINT,
} from '../components/Projets/Montage';
import {
  COMPTES,
  PIECES,
  PIECE_PAR_ID,
  PROJETS,
  PROVISOIRE,
  PieceId,
  Projet,
} from '../components/Projets/projets';

/**
 * ProjetsPage — la notice de montage.
 *
 * Une notice LEGO ne montre jamais la boîte : elle montre l'**étape** — ce
 * qu'on construit, et dans un encadré, les **pièces** qu'il faut. La page
 * reprend ce dispositif à la lettre.
 *
 *   - Chaque projet est une étape : une petite construction en briques, une
 *     brique par service engagé, gravée de son nom, posée sur sa plaque —
 *     dessinée avec la brique CSS du formulaire de contact, sans une photo
 *     (`components/Projets/Montage.tsx`).
 *   - En tête, à la place de l'objet en briques de l'accueil et du contact
 *     (le rapport 42/58, repris sans écart), l'**encadré des pièces** : les
 *     sept services en briques, avec leur compte « ×4 ». Ce sont les filtres.
 *     On en choisit une : elle s'emboîte sur son socle (tenons or), la grille
 *     ne garde que les projets qui l'emploient, et la brique correspondante se
 *     nomme en or dans chaque montage.
 *   - On survole une étape : le montage se déploie en vue éclatée. On l'ouvre :
 *     le panneau latéral de la maison, sur la plaque duquel les briques tombent
 *     une à une — et l'or arrive au dernier tenon posé
 *     (`components/Projets/FicheProjet.tsx`).
 *
 * ── Les mots du prospect, pas ceux de la métaphore ──────────────────────────
 * La métaphore vit dans les objets et dans le titre. Les libellés qui servent
 * à s'orienter parlent clair : « Par service », « 8 projets », « Voir le
 * projet → », « 3 / 8 ». Les services sont écrits en toutes lettres dans la
 * légende de chaque tuile — la gravure sur les briques est un écho, jamais le
 * seul canal.
 *
 * ── L'historique, sans routeur ──────────────────────────────────────────────
 * `App.tsx` n'aiguille que sur le chemin ; le reste de l'URL est à nous.
 *   - `#p-<slug>` : le projet ouvert. `pushState` à l'ouverture (le Retour du
 *     navigateur — et le geste Retour d'Android — ferme le panneau),
 *     `replaceState` sur ←/→ (une entrée par visite, pas par étape), et à la
 *     fermeture `history.back()` **seulement si c'est nous qui avons poussé**,
 *     sinon `replaceState` — un lien profond n'a rien à retirer. L'entrée
 *     poussée porte `pousse: true` dans son état : après un Retour puis un
 *     Avance, c'est l'état restauré qui le dit, pas un drapeau en mémoire.
 *   - L'état de départ se lit dans l'URL **au premier rendu** (initialiseurs
 *     de `useState`), pas dans un effet : lu après coup, un lien filtré
 *     peignait les huit tuiles puis les faisait sortir une à une.
 *   - `?service=<id>` : le filtre, en `replaceState` (on ne pollue pas
 *     l'historique à chaque clic). Au montage, si le lien profond nomme un
 *     projet que le filtre masquerait, le projet gagne et le filtre tombe.
 *   - `id="p-<slug>"` sur chaque tuile : sans JavaScript, le navigateur atterrit
 *     quand même sur la bonne étape.
 *
 * ── Ce qui n'est délibérément pas là ────────────────────────────────────────
 * Pas d'`Entrance` (l'accueil seulement, d'où le `play` en dur sur l'avis), pas
 * de tri (huit projets, la ligne de compte dit l'ordre), pas de 3D, pas de
 * pastille dans les tuiles (elle est réservée au pied), et pas de filigrane :
 * l'encadré est l'objet de droite, l'en-tête reste calme.
 *
 * ⚠️ Les projets sont PROVISOIRES — voir `components/Projets/projets.ts`. Tant
 * que `PROVISOIRE` est vrai, la page le dit en clair sous les filtres.
 */

/** La pièce du filtre — ou toutes. */
type Filtre = PieceId | 'toutes';

const SLUGS = new Set(PROJETS.map((p) => p.slug));
const PROJET_PAR_SLUG = new Map(PROJETS.map((p) => [p.slug, p]));

const TITRE_PAGE = 'Nos projets — Groupe Nolet & Andrews';

/** Au moins un projet avec un logo : les scènes lui réservent le coin. */
const ILLUSTREE = PROJETS.some((p) => p.logo);

/* ── Les trois lectures de l'URL, et son écriture ─────────────────────────── */

const slugDepuisHash = (): string | null => {
  const m = window.location.hash.match(/^#p-(.+)$/);
  return m && SLUGS.has(m[1]) ? m[1] : null;
};

const filtreDepuisRecherche = (): Filtre => {
  const s = new URLSearchParams(window.location.search).get('service');
  return s && PIECES.some((p) => p.id === s) ? (s as PieceId) : 'toutes';
};

/** Ne touche qu'à `service` : un lien partagé garde ses autres paramètres. */
const urlPour = (filtre: Filtre, slug: string | null) => {
  const q = new URLSearchParams(window.location.search);
  if (filtre === 'toutes') q.delete('service');
  else q.set('service', filtre);
  const s = q.toString();
  return window.location.pathname + (s ? `?${s}` : '') + (slug ? `#p-${slug}` : '');
};

/** Le filtre de départ : celui de l'URL, sauf si le lien profond nomme un projet qu'il masquerait — le projet gagne. */
const filtreInitial = (): Filtre => {
  if (typeof window === 'undefined') return 'toutes';
  const slug = slugDepuisHash();
  const f = filtreDepuisRecherche();
  return slug && !emploie(PROJET_PAR_SLUG.get(slug)!, f) ? 'toutes' : f;
};
const slugInitial = () => (typeof window === 'undefined' ? null : slugDepuisHash());

const emploie = (projet: Projet, filtre: Filtre) =>
  filtre === 'toutes' || projet.pieces.some((x) => x.piece === filtre);

const CSS = `
  html, body, #root { background-color: #0a0a0a !important; }
  /* index.html ne cache les barres de défilement que sous 768 px : au verrou
     du body (panneau ouvert), la page sauterait de 17 px sur un Windows. La
     gouttière reste réservée, verrou ou pas. */
  html { scrollbar-gutter: stable; }

  .gna-projets { --gna-out-quint: ${OUT_QUINT}; font-family: 'Satoshi', 'Inter', sans-serif; }
  .gna-projets ::selection { background-color: #fdb800; color: #0a0a0a; }
  .gna-projets__grain::before { content: ""; position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0.05;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }

  /* Le dégagement du haut et les marges : ceux du contact, mesurés là-bas. */
  .gna-projets__page { padding: 118px 24px 96px; }
  @media (min-width: 640px)  { .gna-projets__page { padding-inline: 40px; padding-bottom: 120px; } }
  @media (min-width: 1024px) { .gna-projets__page { padding-top: 132px; } }

  .gna-projets__cadre { max-width: 1440px; margin: 0 auto; }

  /* Le sur-titre et le filet d'ouverture : les mesures de BandeauConfiance. */
  .gna-projets__intro { display: block; margin: 0 0 44px;
    font-size: 0.82rem; letter-spacing: 0.14em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); }
  .gna-projets__filet { height: 1px; width: 100%; margin-bottom: 44px;
    background: rgba(255, 255, 255, 0.20); }

  /* ── L'en-tête : les mots à gauche, l'encadré des pièces à droite ──────
     42/58, le rapport de .gna-home__hero et de .gna-contact__etabli. */
  .gna-projets__entete { display: grid;
    grid-template-columns: minmax(0, 42fr) minmax(0, 58fr);
    column-gap: clamp(40px, 5vw, 96px); align-items: start; }
  @media (max-width: 1023px) {
    .gna-projets__entete { grid-template-columns: minmax(0, 1fr); row-gap: 40px; } }

  /* Le titre d'affiche : la structure de .gna-contact__titre, coupes forcées
     par le balisage, la dernière ligne en or. */
  .gna-projets__titre { margin: 0 0 28px; font-weight: 700;
    font-size: clamp(2.35rem, 3.9vw, 4.25rem);
    letter-spacing: -0.035em; line-height: 1.02;
    color: rgba(255, 255, 255, 0.92); }
  .gna-projets__titre span, .gna-projets__titre em { display: block; font-style: normal; }
  .gna-projets__titre em { color: #fdb800; }
  @media (max-width: 1023px) { .gna-projets__titre { margin-bottom: 22px; } }

  .gna-projets__lede { margin: 0; max-width: 40ch; font-size: 1rem; line-height: 1.65;
    color: rgba(255, 255, 255, 0.72); }

  /* ── L'encadré des pièces ───────────────────────────────────────────────
     Pas de boîte : une étiquette, un filet, et les briques elles-mêmes —
     comme tout le reste de la page. */
  .gna-projets__pieces { border: 0; margin: 0; padding: 0; min-width: 0; }
  .gna-projets__etiquette { display: block; padding: 0; margin: 0;
    font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); }
  .gna-projets__aide { margin: 6px 0 0; font-size: 0.78rem; line-height: 1.5;
    color: rgba(255, 255, 255, 0.42); }
  .gna-projets__pieces-filet { height: 1px; margin-top: 16px; background: rgba(255, 255, 255, 0.10); }

  .gna-pieces { list-style: none; margin: 20px 0 0; padding: 0;
    display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px 20px; }
  /* En briques, l'encadré se range sur deux colonnes, comme l'inventaire d'une
     vraie notice — en drapeau, les briques de longueurs différentes
     s'éparpillaient. Le pas suit la place : 24 px tant que la colonne de
     droite est étroite, 28 px à partir de 1280. */
  @media (min-width: 640px) { .gna-pieces { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 16px; padding-top: 4px; align-items: end; }
    /* « Toutes » se centre sur la rangée de briques : c'est le li qui est
       l'élément de grille, pas le label. */
    .gna-pieces__item.is-toutes { align-self: center; } }
  .gna-pieces__item { position: relative; min-width: 0; }

  /* La case à cocher est là — pour le clavier et le lecteur d'écran — mais
     ne se voit pas. Jamais display: none : elle perdrait le focus. */
  .gna-pieces__radio { position: absolute; width: 1px; height: 1px; margin: -1px;
    padding: 0; border: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

  .gna-pieces__label { display: inline-flex; align-items: center; gap: 10px;
    min-height: 44px; cursor: pointer; }
  .gna-pieces__radio:focus-visible + .gna-pieces__label { outline: 2px solid #fdb800;
    outline-offset: 4px; border-radius: 2px; }

  /* Le libellé texte : la grammaire de .gna-menu__langue — 0,42 au repos,
     blanc 0,92 souligné quand c'est la pièce choisie, or au survol. */
  .gna-pieces__texte { font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); padding-bottom: 2px;
    border-bottom: 1px solid transparent; transition: color 200ms ease, border-color 200ms ease; }
  .gna-pieces__label:hover .gna-pieces__texte { color: #fdb800; }
  .gna-pieces__radio:checked + .gna-pieces__label .gna-pieces__texte {
    color: rgba(255, 255, 255, 0.92); border-bottom-color: currentColor; }
  .gna-pieces__compte { font-size: 0.78rem; letter-spacing: 0.06em;
    color: rgba(255, 255, 255, 0.42); font-variant-numeric: tabular-nums; }

  /* La pièce en brique, sur son socle. Au repos elle est perchée d'une course
     au-dessus de lui — comme un champ pas encore rempli au contact — et elle
     s'y assoit quand on la choisit : tenons or, joint qui claque, nom en or.
     Le pas est fixe : dans une notice, les pièces de l'encadré sont dessinées
     plus petites que le modèle. */
  .gna-pieces__objet { display: none; --pas: 24px; ${JETONS_CSS}
    flex-direction: column; align-items: center; padding-top: var(--tenon-h); }
  @media (min-width: 1280px) { .gna-pieces__objet { --pas: 28px; } }
  .gna-pieces__objet .gna-piece { margin-bottom: var(--course);
    transition: transform 380ms var(--gna-out-quint); }
  .gna-pieces__socle { display: block; width: calc((var(--l) + 1) * var(--pas)); height: var(--socle-h);
    background: #0d0d0d; border-radius: 0 0 var(--r) var(--r);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 12px 30px -12px rgba(0,0,0,0.9); }

  .gna-pieces__label:hover .gna-piece__tenons::before { opacity: 0.86; }
  .gna-pieces__radio:checked + .gna-pieces__label .gna-piece { transform: translateY(var(--course)); }
  .gna-pieces__radio:checked + .gna-pieces__label .gna-piece__tenons::before { opacity: 0; }
  .gna-pieces__radio:checked + .gna-pieces__label .gna-piece__tenons::after { opacity: 0.72; }
  .gna-pieces__radio:checked + .gna-pieces__label .gna-piece__joint { background: rgba(255,255,255,0.20);
    animation: gna-piece-clac 380ms var(--gna-out-quint) both; }
  .gna-pieces__radio:checked + .gna-pieces__label .gna-piece__gravure { color: #fdb800; }

  /* Sous 640, les briques céderaient toute la hauteur d'un écran de téléphone
     aux filtres : les pièces se disent en mots. À partir de 640, la brique
     porte le nom et le mot s'efface. */
  @media (min-width: 640px) {
    .gna-pieces__objet { display: flex; }
    .gna-pieces__item:not(.is-toutes) .gna-pieces__texte { display: none; }
  }

  /* ── La ligne de compte ────────────────────────────────────────────────── */
  .gna-projets__barre { margin-top: 56px; padding-top: 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.10);
    display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px 24px; }
  .gna-projets__etat { margin: 0; font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); font-variant-numeric: tabular-nums; }
  .gna-projets__exemples { margin: 0; font-size: 0.78rem; font-style: italic;
    color: rgba(255, 255, 255, 0.42); }

  /* ── La grille ───────────────────────────────────────────────────────────
     Une, deux, trois colonnes. position: relative pour framer : une tuile qui
     sort est posée en absolu le temps de s'effacer. */
  .gna-projets__grille { position: relative; list-style: none; margin: 40px 0 0; padding: 0;
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 40px 16px; }
  @media (min-width: 640px)  { .gna-projets__grille { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 48px 24px; } }
  @media (min-width: 1024px) { .gna-projets__grille { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 56px 24px; } }
  .gna-projets__case { min-width: 0; }

  /* La tuile : l'objet posé sur l'encre, la légende sous un filet. Pas de
     carte — ni fond, ni bordure. C'est elle le conteneur de requête : la
     scène en tire son pas, et change de compte de tenons plutôt que de
     s'étirer. */
  .gna-projets__tuile { position: relative; container-type: inline-size; container-name: tuile; }
  @container tuile (min-width: 360px) { .gna-projets__tuile .gna-montage { --n: 12; } }
  @container tuile (min-width: 480px) { .gna-projets__tuile .gna-montage { --n: 14; } }

  /* Le logo du client tient le coin haut-droit du dégagement, à la place
     d'une vignette de l'image essayée puis retirée (trop petite pour dire quoi
     que ce soit). Il vit dans la LIGNE CLIENT du DOM — le lecteur d'écran le
     dit avec elle — et se pose en absolu dans la tuile, hors de la scène
     décorative. Blanchi et à 0,55 comme la bande des clients ; plein au
     survol. Sa hauteur suit la largeur de la tuile (cqw), faute d'hériter du
     pas de la scène. */
  .gna-projets__logo { position: absolute; top: 0; right: 0; z-index: 6;
    height: clamp(30px, 11cqw, 48px); max-width: clamp(110px, 44cqw, 210px);
    object-fit: contain; object-position: right top;
    filter: brightness(0) invert(1); opacity: 0.55; transition: opacity 240ms ease; }
  .gna-projets__tuile:hover .gna-projets__logo,
  .gna-projets__tuile.is-focalisee .gna-projets__logo { opacity: 1; }
  /* Dès qu'un projet porte un logo, les scènes gardent au-dessus du montage
     éclaté la place du logo (au plus 1,35 pas de haut, à 1440) plus une marge
     et les tenons du sommet — sans jamais descendre sous les 2 pas de base.
     Même hauteur partout : les rangées s'alignent. */
  .gna-projets__grille.is-illustree .gna-montage { --tete: max(2, calc(1.8 + (var(--rangs-max) - 1) * 0.425)); }

  .gna-projets__legende { margin-top: 16px; padding-top: 18px; border-top: 1px solid rgba(255, 255, 255, 0.10); }
  .gna-projets__titre-projet { margin: 0; font-size: clamp(1.1rem, 1.5vw, 1.35rem); font-weight: 600;
    letter-spacing: -0.02em; line-height: 1.15; color: rgba(255, 255, 255, 0.92); }
  /* Le bouton est le titre, et sa zone de clic est toute la tuile : un seul
     arrêt de tabulation par projet, nommé par son titre. */
  .gna-projets__ouvrir { all: unset; cursor: pointer; color: inherit; transition: color 200ms ease; }
  .gna-projets__ouvrir::after { content: ""; position: absolute; inset: 0; z-index: 5; }
  .gna-projets__client { margin: 6px 0 0; font-size: 0.875rem; line-height: 1.5; color: rgba(255, 255, 255, 0.72); }
  /* Les services, en clair — c'est de l'information, pas une étiquette : 0,72. */
  .gna-projets__services { margin: 10px 0 0; font-size: 0.75rem; letter-spacing: 0.08em; line-height: 1.6;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.72); }
  .gna-projets__meta { display: flex; justify-content: space-between; gap: 16px; margin: 14px 0 0;
    font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); font-variant-numeric: tabular-nums; }
  .gna-projets__meta time { color: rgba(255, 255, 255, 0.72); }
  .gna-projets__meta span { transition: color 200ms ease; }

  /* Le survol : le montage se déploie en vue éclatée — chaque rang monte de sa
     course, le sol reste — les tenons se font plus francs (jamais or : l'or
     dit « emboîté », pas « ta souris est là »), et le titre va à l'or. */
  .gna-projets__tuile:hover .gna-montage__brique,
  .gna-projets__tuile.is-focalisee .gna-montage__brique {
    transform: translateY(calc(var(--k) * var(--course) * -1));
    transition-delay: calc(var(--k) * 40ms); }
  .gna-projets__tuile:hover .gna-piece__tenons::before { opacity: 0.86; }
  .gna-projets__tuile:hover .gna-projets__ouvrir, .gna-projets__tuile:hover .gna-projets__meta span,
  .gna-projets__tuile.is-focalisee .gna-projets__ouvrir { color: #fdb800; }

  /* La bague de focus entoure l'objet entier, pas le seul mot du titre. */
  .gna-projets__ouvrir:focus-visible { outline: none; }
  .gna-projets__tuile.is-focalisee { outline: 2px solid #fdb800; outline-offset: 4px; }

  /* La dernière case : la plaque vide. */
  .gna-projets__lien-or { display: inline-block; margin-top: 14px;
    font-size: 0.9rem; font-weight: 500; color: #fdb800; text-decoration: none;
    background: none; border: 0; border-radius: 0; padding: 0 0 4px; cursor: pointer; font-family: inherit;
    border-bottom: 1px solid rgba(253, 184, 0, 0.4);
    transition: color 200ms ease, border-color 200ms ease; }
  .gna-projets__lien-or:hover { color: rgba(255, 255, 255, 0.92); border-bottom-color: rgba(255, 255, 255, 0.4); }
  .gna-projets__lien-or:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }
  .gna-projets__tuile--suite .gna-projets__titre-projet { margin-top: 8px; }

  /* L'état vide : un socle, une phrase, une sortie. */
  .gna-projets__vide { grid-column: 1 / -1; padding: 8px 0 16px; }
  .gna-projets__vide p { margin: 0; font-size: 1rem; line-height: 1.65; color: rgba(255, 255, 255, 0.72); }

  /* ── La révélation ──────────────────────────────────────────────────────
     La grammaire --i du contact : pas de 90 ms, opacité 500 ms linéaire,
     position 700 ms outQuint, le filet à 900 ms. Les pièces de l'encadré
     tombent par le haut comme la pile du contact — au même pas de 110 ms pour
     18 px de course (CHUTE_PAS_MS) — 600 ms après le départ. La
     grille suit son propre drapeau (IntersectionObserver), avec 240 ms
     d'avance pour ne pas courir après l'en-tête.
     ⚠️ L'état masqué n'existe que sous data-anim="on" : sans lui — rendu sans
     JS — la page se lit entière. */
  .gna-projets[data-anim="on"] .gna-projets__par   { opacity: 0; transform: translateY(12px); }
  .gna-projets[data-anim="on"] .gna-projets__filet { transform: scaleX(0); }
  .gna-projets[data-anim="on"] .gna-pieces__item   { opacity: 0; transform: translateY(-18px); }
  .gna-projets[data-anim="on"] .gna-projets__tuile { opacity: 0; transform: translateY(12px); }

  .gna-projets__par { transition:
    opacity 500ms linear calc(var(--i, 0) * 90ms),
    transform 700ms var(--gna-out-quint) calc(var(--i, 0) * 90ms); }
  .gna-projets__filet { transform-origin: left center;
    transition: transform 900ms var(--gna-out-quint) calc(var(--i, 0) * 90ms); }
  .gna-pieces__item { transition:
    opacity 420ms linear calc(600ms + var(--i, 0) * ${CHUTE_PAS_MS}ms),
    transform 620ms var(--gna-out-quint) calc(600ms + var(--i, 0) * ${CHUTE_PAS_MS}ms); }
  .gna-projets__tuile { transition:
    opacity 500ms linear calc(240ms + var(--i, 0) * 90ms),
    transform 700ms var(--gna-out-quint) calc(240ms + var(--i, 0) * 90ms); }

  .gna-projets[data-anim="on"][data-vu="true"] .gna-projets__par   { opacity: 1; transform: none; }
  .gna-projets[data-anim="on"][data-vu="true"] .gna-projets__filet { transform: scaleX(1); }
  .gna-projets[data-anim="on"][data-vu="true"] .gna-pieces__item   { opacity: 1; transform: none; }
  .gna-projets[data-anim="on"][data-vu-grille="true"] .gna-projets__tuile { opacity: 1; transform: none; }

  @media (prefers-reduced-motion: reduce) {
    .gna-projets__par, .gna-projets__filet, .gna-pieces__item, .gna-projets__tuile,
    .gna-pieces__objet .gna-piece {
      transition-duration: 1ms !important; transition-delay: 0ms !important; }
    /* L'éclaté est un effet, pas une information : il tombe. */
    .gna-projets__tuile:hover .gna-montage__brique,
    .gna-projets__tuile.is-focalisee .gna-montage__brique { transform: none; }
    .gna-pieces__radio:checked + .gna-pieces__label .gna-piece__joint { animation: none; }
  }
`;

/* ────────────────────────────────────────────────────────────────────────
   Une tuile
   ──────────────────────────────────────────────────────────────────────── */

function Tuile({
  projet,
  i,
  choisie,
  onOuvrir,
}: {
  projet: Projet;
  i: number;
  choisie: PieceId | null;
  onOuvrir: (slug: string, declencheur: HTMLElement) => void;
}) {
  // :focus-visible ne remonte pas à la tuile, et :has() n'est pas partout :
  // l'état est posé à la main, à partir du bouton.
  const [focalisee, setFocalisee] = useState(false);
  const idClient = `p-${projet.slug}-client`;
  const idServices = `p-${projet.slug}-services`;

  return (
    <article
      className={`gna-projets__tuile${focalisee ? ' is-focalisee' : ''}`}
      style={{ ['--i' as string]: i }}
    >
      <Montage projet={projet} choisie={choisie} />

      <div className="gna-projets__legende">
        <h2 className="gna-projets__titre-projet">
          <button
            type="button"
            className="gna-projets__ouvrir"
            aria-haspopup="dialog"
            aria-describedby={`${idClient} ${idServices}`}
            onClick={(e) => onOuvrir(projet.slug, e.currentTarget)}
            onFocus={(e) => setFocalisee(e.currentTarget.matches(':focus-visible'))}
            onBlur={() => setFocalisee(false)}
          >
            {projet.titre}
          </button>
        </h2>
        <p className="gna-projets__client" id={idClient}>
          {projet.logo && (
            <img
              className="gna-projets__logo"
              src={projet.logo.src}
              alt={projet.logo.nom}
              loading="lazy"
              decoding="async"
            />
          )}
          {projet.client} · {projet.region}
        </p>
        <p className="gna-projets__services" id={idServices}>
          {projet.pieces.map((x) => PIECE_PAR_ID[x.piece].libelle).join(' · ')}
        </p>
        <p className="gna-projets__meta">
          <time dateTime={String(projet.annee)}>{projet.annee}</time>
          <span aria-hidden="true">Voir le projet →</span>
        </p>
      </div>
    </article>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   La page
   ──────────────────────────────────────────────────────────────────────── */

export default function ProjetsPage() {
  const reduit = useReducedMotion();

  // Tout ce qui vient de l'URL est lu au premier rendu — voir l'en-tête.
  const [filtre, setFiltre] = useState<Filtre>(filtreInitial);
  const [ouvert, setOuvert] = useState<string | null>(slugInitial);
  /** Vrai à l'ouverture d'un panneau, faux dès qu'on passe à ←/→. */
  const [premier, setPremier] = useState(true);
  /** Faux au lien profond : le panneau est là, il ne glisse pas. */
  const [glisser, setGlisser] = useState(() => !slugInitial());

  const [vu, setVu] = useState(false);
  // Au lien profond, la tuile derrière le voile doit exister, focalisable,
  // sans attendre que la grille passe sous l'observateur.
  const [vuGrille, setVuGrille] = useState(() => !!slugInitial());

  const grilleRef = useRef<HTMLUListElement>(null);
  const toutesRef = useRef<HTMLInputElement>(null);
  /** La tuile d'où l'on vient : le focus y revient à la fermeture. */
  const declencheurRef = useRef<HTMLElement | null>(null);
  /** Le dernier projet ouvert, pour retrouver sa tuile si le déclencheur a disparu. */
  const dernierSlug = useRef<string | null>(null);
  /** Vrai si c'est nous qui avons poussé l'entrée d'historique du panneau. */
  const aPousse = useRef(false);

  const visibles = useMemo(() => PROJETS.filter((p) => emploie(p, filtre)), [filtre]);
  const projetOuvert = ouvert ? PROJET_PAR_SLUG.get(ouvert) ?? null : null;

  /* ── Le titre du document ─────────────────────────────────────────────── */
  useEffect(() => {
    document.title = projetOuvert ? `${projetOuvert.titre} — ${TITRE_PAGE}` : TITRE_PAGE;
  }, [projetOuvert]);

  useEffect(() => {
    if (ouvert) dernierSlug.current = ouvert;
  }, [ouvert]);

  /* ── La révélation ────────────────────────────────────────────────────── */
  useEffect(() => setVu(true), []);

  useEffect(() => {
    // ⚠️ Repli inconditionnel : sans IntersectionObserver, la grille n'existerait
    // tout simplement pas.
    if (typeof IntersectionObserver === 'undefined') {
      setVuGrille(true);
      return;
    }
    const cible = grilleRef.current;
    if (!cible) return;
    const io = new IntersectionObserver(
      (entrees) => {
        if (!entrees.some((e) => e.isIntersecting)) return;
        setVuGrille(true);
        io.disconnect();
      },
      { threshold: 0, rootMargin: '0px 0px -12% 0px' },
    );
    io.observe(cible);
    return () => io.disconnect();
  }, []);

  /* ── Le focus rendu ───────────────────────────────────────────────────────
     Sur la tuile du projet COURANT d'abord : après quelques ←/→, c'est lui
     qu'on vient de lire, pas celui qu'on a cliqué. À défaut, le déclencheur ;
     à défaut (lien profond sur un projet que le filtre masque), « Toutes ». */
  const rendreFocus = useCallback(() => {
    const el = declencheurRef.current;
    declencheurRef.current = null;
    const slug = dernierSlug.current;
    const tuile = slug
      ? document.getElementById(`p-${slug}`)?.querySelector<HTMLElement>('.gna-projets__ouvrir')
      : null;
    (tuile ?? (el && el.isConnected ? el : null) ?? toutesRef.current)?.focus();
  }, []);

  /* ── L'URL normalisée au montage, et l'historique ─────────────────────── */
  useEffect(() => {
    const slug = slugDepuisHash();
    const f = filtreInitial();
    if (slug) {
      // Un lien profond : l'entrée est à nous sans avoir été poussée.
      aPousse.current = !!window.history.state?.pousse;
      window.history.replaceState({ gnaProjet: slug, pousse: aPousse.current }, '', urlPour(f, slug));
    } else if (window.location.hash) {
      // Un ancrage qui ne nomme aucun projet : nettoyé.
      window.history.replaceState(window.history.state, '', urlPour(f, null));
    }

    const surPop = (e: PopStateEvent) => {
      const s = slugDepuisHash();
      setFiltre(filtreDepuisRecherche());
      aPousse.current = !!e.state?.pousse;
      setGlisser(true);
      setPremier(true);
      setOuvert(s);
      if (!s) rendreFocus();
    };
    window.addEventListener('popstate', surPop);
    return () => window.removeEventListener('popstate', surPop);
  }, [rendreFocus]);

  const choisir = (f: Filtre) => {
    setFiltre(f);
    window.history.replaceState(window.history.state, '', urlPour(f, ouvert));
  };

  const ouvrir = (slug: string, declencheur: HTMLElement) => {
    declencheurRef.current = declencheur;
    setPremier(true);
    setGlisser(true);
    setOuvert(slug);
    window.history.pushState({ gnaProjet: slug, pousse: true }, '', urlPour(filtre, slug));
    aPousse.current = true;
  };

  const aller = useCallback(
    (slug: string) => {
      setPremier(false);
      setOuvert(slug);
      window.history.replaceState({ gnaProjet: slug, pousse: aPousse.current }, '', urlPour(filtre, slug));
    },
    [filtre],
  );

  const fermer = useCallback(() => {
    if (aPousse.current && window.history.state?.gnaProjet) {
      // Le popstate fera le reste : c'est lui qui ferme et rend le focus.
      aPousse.current = false;
      window.history.back();
      return;
    }
    window.history.replaceState(null, '', urlPour(filtre, null));
    setOuvert(null);
    rendreFocus();
  }, [filtre, rendreFocus]);

  /* ── La ligne de compte ───────────────────────────────────────────────── */
  const n = visibles.length;
  const etat =
    filtre === 'toutes'
      ? `${n} projets, du plus récent au plus ancien.`
      : n === 0
        ? `Aucun projet · ${PIECE_PAR_ID[filtre].libelle}`
        : `${n} projet${n > 1 ? 's' : ''} · ${PIECE_PAR_ID[filtre].libelle}`;

  const courbe: [number, number, number, number] = [0.23, 1, 0.32, 1];
  const transitionCase = reduit
    ? { duration: 0 }
    : {
        opacity: { duration: 0.5, ease: 'linear' as const },
        y: { duration: 0.7, ease: courbe },
        scale: { duration: 0.22, ease: courbe },
        layout: { duration: 0.55, ease: courbe },
      };

  return (
    <div
      className="gna-projets gna-projets__grain min-h-screen bg-[#0a0a0a] text-white"
      // data-anim est une CONSTANTE du JSX et data-vu bascule dans un effet :
      // posés dans le même commit, le navigateur ne verrait jamais l'état masqué.
      data-anim="on"
      data-vu={vu}
      data-vu-grille={vuGrille}
    >
      <style>{MONTAGE_CSS}</style>
      <style>{CSS}</style>

      <main className="gna-projets__page">
        <div className="gna-projets__cadre">
          <span className="gna-projets__intro gna-projets__par" style={{ ['--i' as string]: 0 }}>
            Nos projets
          </span>
          <div className="gna-projets__filet" style={{ ['--i' as string]: 1 }} />

          <div className="gna-projets__entete">
            <div className="gna-projets__mots">
              {/* La brique « Nos projets » du hero est gravée « Ce que nous
                  avons livré » : la page répond à la brique qu'on a cliquée. */}
              <h1 className="gna-projets__titre">
                <span className="gna-projets__par" style={{ ['--i' as string]: 2 }}>
                  Ce que nous
                </span>
                <span className="gna-projets__par" style={{ ['--i' as string]: 3 }}>
                  avons livré,
                </span>
                <em className="gna-projets__par" style={{ ['--i' as string]: 4 }}>
                  pas à pas.
                </em>
              </h1>
              <p className="gna-projets__lede gna-projets__par" style={{ ['--i' as string]: 5 }}>
                Des PME du Québec, des problèmes concrets, des solutions en production. Pour chaque
                projet&nbsp;: le point de départ, ce que nous avons construit, et ce que ça a changé.
                Les clients ne sont pas nommés — leur secteur et leur région suffisent.
              </p>
            </div>

            {/* L'encadré des pièces. Des cases à cocher natives, un seul choix :
                un seul arrêt de tabulation, les flèches pour parcourir, et le
                lecteur d'écran annonce « 3 sur 8 » sans une ligne de code. */}
            <fieldset className="gna-projets__pieces gna-projets__par" style={{ ['--i' as string]: 6 }}>
              <legend className="gna-projets__etiquette">Par service</legend>
              <p className="gna-projets__aide">
                Une pièce à la fois&nbsp;: la grille ne garde que les projets qui l’emploient.
              </p>
              <div className="gna-projets__pieces-filet" />
              <ul className="gna-pieces">
                <li className="gna-pieces__item is-toutes" style={{ ['--i' as string]: 0 }}>
                  <input
                    ref={toutesRef}
                    className="gna-pieces__radio"
                    type="radio"
                    name="piece"
                    id="piece-toutes"
                    checked={filtre === 'toutes'}
                    onChange={() => choisir('toutes')}
                  />
                  <label className="gna-pieces__label" htmlFor="piece-toutes">
                    <span className="gna-pieces__texte">Toutes</span>
                    <span className="gna-pieces__compte">×{PROJETS.length}</span>
                  </label>
                </li>
                {PIECES.map((piece, i) => (
                  <li
                    key={piece.id}
                    className="gna-pieces__item"
                    style={{ ['--i' as string]: i + 1, ['--l' as string]: piece.longueur }}
                  >
                    <input
                      className="gna-pieces__radio"
                      type="radio"
                      name="piece"
                      id={`piece-${piece.id}`}
                      checked={filtre === piece.id}
                      onChange={() => choisir(piece.id)}
                    />
                    <label className="gna-pieces__label" htmlFor={`piece-${piece.id}`}>
                      <span className="gna-pieces__objet">
                        <Brique piece={piece} />
                        <span className="gna-pieces__socle" />
                      </span>
                      <span className="gna-pieces__texte">{piece.libelle}</span>
                      <span className="gna-pieces__compte">×{COMPTES[piece.id]}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          </div>

          <div className="gna-projets__barre gna-projets__par" style={{ ['--i' as string]: 7 }}>
            <p className="gna-projets__etat" aria-live="polite">
              {etat}
            </p>
            {PROVISOIRE && (
              <p className="gna-projets__exemples">Exemples — les projets réels arrivent.</p>
            )}
          </div>

          {/* La grille. Une tuile par projet, dans l'ordre de PROJETS ; le numéro
              d'étape ne change pas sous filtre — les trous sont honnêtes. La
              dernière case est toujours la plaque vide. */}
          <ul ref={grilleRef} className={`gna-projets__grille${ILLUSTREE ? ' is-illustree' : ''}`}>
            <AnimatePresence mode="popLayout" initial={false}>
              {visibles.map((projet, i) => (
                <motion.li
                  key={projet.slug}
                  id={`p-${projet.slug}`}
                  className="gna-projets__case"
                  layout="position"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={transitionCase}
                >
                  <Tuile
                    projet={projet}
                    i={i}
                    choisie={filtre === 'toutes' ? null : filtre}
                    onOuvrir={ouvrir}
                  />
                </motion.li>
              ))}
            </AnimatePresence>

            {n === 0 && (
              <li className="gna-projets__vide">
                <p>Aucun projet avec cette pièce — pour l’instant.</p>
                <button
                  type="button"
                  className="gna-projets__lien-or"
                  onClick={() => {
                    choisir('toutes');
                    toutesRef.current?.focus();
                  }}
                >
                  Voir tous les projets
                </button>
              </li>
            )}

            <motion.li className="gna-projets__case is-suite" layout="position" transition={transitionCase}>
              <article className="gna-projets__tuile gna-projets__tuile--suite" style={{ ['--i' as string]: n }}>
                <MontageVide numero={String(PROJETS.length + 1).padStart(2, '0')} />
                <div className="gna-projets__legende">
                  <span className="gna-projets__etiquette">La prochaine étape</span>
                  <h2 className="gna-projets__titre-projet">Votre projet, ici.</h2>
                  <p className="gna-projets__client">
                    Une plaque vide, des pièces qu’on connaît. Racontez-nous le vôtre.
                  </p>
                  <a className="gna-projets__lien-or" href="/contact">
                    Démarrer un projet <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </article>
            </motion.li>
          </ul>
        </div>
      </main>

      <PiedDePage />

      <AnimatePresence>
        {projetOuvert && (
          <FicheProjet
            key="fiche"
            projet={projetOuvert}
            liste={visibles.length ? visibles : PROJETS}
            premier={premier}
            glisser={glisser}
            onFermer={fermer}
            onAller={aller}
          />
        )}
      </AnimatePresence>

      {/* Pas d'entrance sur cette page : rien à attendre. */}
      <CookieNotice play politiqueHref="/politique-confidentialite" />
    </div>
  );
}

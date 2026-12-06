import React from 'react';
import GnaMark from '../Brand/GnaMark';
import { OUT_QUINT } from './Montage';
import { PROJETS, Projet, numero } from './projets';

/**
 * Etagere — les projets, en coffrets sur une étagère.
 *
 * Le site parle LEGO : des briques dans le hero, des figurines sur la page
 * Équipe, une pile de briques en guise de formulaire. Les projets, eux, sont
 * des **coffrets** — la boîte d'un ensemble, telle qu'on la voit en magasin :
 * sur la face avant, l'image du modèle fini, le nom, le numéro de l'ensemble,
 * la marque dans le coin. Rien de plus : une boîte ne montre jamais la notice,
 * elle donne envie de l'ouvrir. C'est exactement la part « informations
 * générales » de la page ; la notice complète est dedans (`Notice.tsx`).
 *
 * ── Le coffret ──────────────────────────────────────────────────────────────
 * Une vraie boîte en CSS 3D, six faces, vue d'un peu au-dessus et de trois
 * quarts — on lit sa face avant, sa tranche et son couvercle. Les trois faces
 * intérieures (fond, dos, flanc gauche) ne servent qu'à l'ouverture : quand le
 * couvercle bascule, on voit dans la boîte.
 *
 *   face avant   l'image du livrable en impression pleine, le monogramme GNA
 *                dans le coin haut-gauche (la place du logo sur une boîte
 *                LEGO — et son point doré est le seul or du coffret), le numéro
 *                « N° 01 » en haut à droite, et un bandeau : le titre à
 *                gauche, le logo du client en grand à droite ;
 *   tranche      le titre, à la verticale, comme le dos d'un livre ;
 *   couvercle    le monogramme en relief, à peine visible.
 *
 * Les cotes sortent de la largeur de la case (container queries) : --w, --h,
 * --d sont la largeur, la hauteur et la profondeur du coffret.
 *
 * ── Le geste ────────────────────────────────────────────────────────────────
 * Au survol, le coffret se tourne vers le visiteur et se soulève de l'étagère,
 * pendant que les autres reculent dans l'ombre — un seul objet à la fois. Au
 * clic, il s'enfonce un instant puis s'ouvre : `data-ouverte` le tourne vers
 * le visiteur et bascule son couvercle, et la notice monte par l'ouverture
 * (`Notice.tsx`, qui part de sa face avant, cf. `rectCoffret`).
 *
 * Le coffret entier est UN bouton — boîte, planche et étiquette : une seule
 * cible, grande, et un seul arrêt de tabulation par projet. Son nom est le
 * titre du projet ; l'étiquette de l'étagère le décrit.
 *
 * ⚠️ JAMAIS de filter ni d'opacité sur `.gna-boite__corps` : les deux aplatissent
 * un contexte 3D, et la boîte deviendrait une image plate. Le recul des
 * coffrets voisins se fait sur la scène, qui l'enveloppe.
 */

/** L'identifiant du bouton d'un coffret : la page y rend le focus à la fermeture. */
export const idCoffret = (slug: string) => `coffret-${slug}`;

/**
 * Le rectangle de la face avant d'un coffret, tel qu'il paraît à l'écran — d'où
 * sort la notice, et où elle rentre. Son arête haute est l'ouverture de la boîte.
 *
 * ⚠️ Mesuré dans la pose d'ARRIVÉE. À l'ouverture, la boîte vient tout juste
 * de commencer à pivoter vers vous (700 ms) : sa pose du moment n'est pas celle
 * où la notice en sortira. Les transitions en cours sont avancées à leur fin le
 * temps de la mesure, puis remises où elles étaient — dans la même tâche, rien
 * ne s'affiche entre les deux.
 */
export const rectCoffret = (slug: string) => {
  const boite = document.getElementById(idCoffret(slug));
  const face = boite?.querySelector('.gna-boite__face.is-avant');
  if (!boite || !face) return null;
  const enCours = boite.getAnimations({ subtree: true }).map((a) => [a, a.currentTime] as const);
  for (const [a] of enCours) {
    const fin = a.effect?.getComputedTiming().endTime;
    if (typeof fin === 'number' && Number.isFinite(fin)) a.currentTime = fin;
  }
  const r = face.getBoundingClientRect();
  for (const [a, t] of enCours) a.currentTime = t;
  return r;
};

const CSS = `
  /* ── L'étagère ──────────────────────────────────────────────────────────
     Une case par coffret : une, deux, puis trois colonnes. Chaque case porte
     son morceau de planche, qui déborde d'une demi-gouttière de chaque côté :
     d'une case à l'autre, la planche est continue. */
  .gna-etagere__rayon { list-style: none; margin: 0; padding: 0; --gap: 0px;
    display: grid; grid-template-columns: minmax(0, 1fr); column-gap: var(--gap); row-gap: 72px; }
  @media (min-width: 700px)  { .gna-etagere__rayon { --gap: 48px; grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (min-width: 1100px) { .gna-etagere__rayon { --gap: clamp(48px, 4.5vw, 80px); grid-template-columns: repeat(3, minmax(0, 1fr)); } }

  /* ⚠️ isolation : la planche passe sous la boîte en z-index −1. Sans contexte
     d'empilement à elle, elle filerait sous le fond de la page — container-type
     n'en crée pas (Chromium), contrairement à ce qu'on croirait. */
  .gna-etagere__case { position: relative; min-width: 0; isolation: isolate;
    container-type: inline-size; container-name: case; }

  /* ── Le bouton : la boîte, la planche, l'étiquette ──────────────────────
     --w, --h, --d : largeur, hauteur, profondeur du coffret, en largeur de
     case. 4 × 5 de face, comme une boîte d'ensemble ; un quart de profondeur. */
  .gna-boite { display: block; width: 100%; margin: 0; padding: 0; border: 0; background: none;
    color: inherit; font: inherit; text-align: left; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    --w: 80cqw; --h: calc(var(--w) * 0.8); --d: calc(var(--w) * 0.26); }
  .gna-boite:focus { outline: none; }

  /* La scène : la perspective vit ici, la boîte tourne dedans. Décalée vers
     la gauche — sa tranche déborde à droite. */
  .gna-boite__scene { position: relative; display: block; width: var(--w); height: var(--h);
    margin: calc(var(--d) * 0.62) 0 0 calc((100cqw - var(--w)) * 0.28);
    perspective: 1500px; perspective-origin: 50% 0%;
    transition: opacity 320ms ease; }
  .gna-boite:focus-visible .gna-boite__scene { outline: 2px solid #fdb800; outline-offset: 12px; }

  /* ⚠️ La liste des fonctions de transform est la MÊME dans tous les états —
     repos, survol, pression, ouvert, mouvement réduit. Une liste qui change
     (un translateY présent ici, absent là) force l'interpolation en matrice,
     et la boîte part en arc au lieu de pivoter. La leçon du contact. */
  .gna-boite__corps { position: absolute; inset: 0; transform-style: preserve-3d;
    transform: translateY(0) rotateX(-12deg) rotateY(-26deg);
    transition: transform 700ms ${OUT_QUINT}; }

  /* L'ombre portée sur la planche — AVANT la boîte dans le DOM : peinte
     après, elle passerait par-dessus son arête basse. */
  .gna-boite__ombre { position: absolute; left: -2%; right: -16%; bottom: calc(var(--d) * -0.2);
    height: calc(var(--d) * 0.5); pointer-events: none;
    background: radial-gradient(50% 50% at 46% 50%, rgba(0,0,0,0.8), rgba(0,0,0,0) 72%);
    transition: opacity 500ms ease, transform 700ms ${OUT_QUINT}; }

  /* ── Les faces ──────────────────────────────────────────────────────────
     Toutes posées par leur arête et pivotées autour d'elle (transform-origin
     sur l'arête) : la face avant à +d/2, le dos à −d/2, la tranche sur le bord
     droit, le couvercle sur le bord haut — charnière à l'arrière. */
  .gna-boite__face { position: absolute; display: block; backface-visibility: hidden; }

  .gna-boite__face.is-avant { inset: 0; overflow: hidden; transform: translateZ(calc(var(--d) / 2));
    background: #0e0e0e;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), inset 0 0 0 1px rgba(255,255,255,0.05); }

  .gna-boite__face.is-droite { top: 0; left: 100%; width: var(--d); height: 100%;
    transform-origin: 0 50%; transform: translateZ(calc(var(--d) / 2)) rotateY(90deg);
    background: linear-gradient(90deg, #171717 0%, #0f0f0f 100%);
    box-shadow: inset 1px 0 0 rgba(255,255,255,0.10); }

  .gna-boite__face.is-dessus { left: 0; top: 0; width: 100%; height: var(--d);
    transform-origin: 50% 0; transform: translateZ(calc(var(--d) / -2)) rotateX(90deg);
    transform-style: preserve-3d;
    background: linear-gradient(180deg, #1b1b1b 0%, #222222 100%);
    box-shadow: inset 0 -1px 0 rgba(255,255,255,0.16);
    transition: transform 460ms ${OUT_QUINT}; }
  /* L'intérieur du couvercle : il ne se voit qu'une fois la boîte ouverte. */
  .gna-boite__face.is-dessus::after { content: ""; position: absolute; inset: 0;
    background: #0b0b0b; transform: rotateX(180deg); backface-visibility: hidden; }

  /* L'intérieur : dos, flanc gauche et fond, vus de dedans. */
  .gna-boite__face.is-arriere { inset: 0; transform: translateZ(calc(var(--d) / -2));
    backface-visibility: visible; background: #060606; }
  .gna-boite__face.is-gauche { top: 0; left: 0; width: var(--d); height: 100%;
    transform-origin: 0 50%; transform: translateZ(calc(var(--d) / 2)) rotateY(90deg);
    backface-visibility: visible; background: #0a0a0a; }
  .gna-boite__face.is-fond { left: 0; bottom: 0; width: 100%; height: var(--d);
    transform-origin: 50% 100%; transform: translateZ(calc(var(--d) / -2)) rotateX(-90deg);
    backface-visibility: visible; background: #050505; }

  /* ── La face avant ──────────────────────────────────────────────────── */
  .gna-boite__art { position: absolute; inset: 0 0 30% 0; overflow: hidden; background: #111111; }
  .gna-boite__art img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; }
  /* Un projet sans image (pas encore de capture) : le monogramme en relief,
     comme sur le couvercle — une boîte sobre plutôt qu'une face vide. */
  .gna-boite__art.is-vide { display: grid; place-items: center; background: #101010; }
  .gna-boite__art-marque { width: 46%; color: rgba(255,255,255,0.07); --gna-mark-dot: currentColor; }
  /* Le lustre d'un carton imprimé : un reflet en biais, une ombre en pied. */
  .gna-boite__lustre { position: absolute; inset: 0; z-index: 3; pointer-events: none;
    background:
      linear-gradient(118deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 34%),
      linear-gradient(0deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0) 24%); }

  /* La marque, dans le coin : le monogramme, son point doré compris. */
  .gna-boite__marque { position: absolute; top: 0; left: 0; z-index: 4;
    display: grid; place-items: center; width: calc(var(--w) * 0.18); height: calc(var(--w) * 0.13);
    background: #0a0a0a; }
  .gna-boite__monogramme { width: 74%; color: #ffffff; }
  .gna-boite__numero { position: absolute; top: 0; right: 0; z-index: 4;
    padding: calc(var(--w) * 0.022) calc(var(--w) * 0.032); background: #0a0a0a;
    font-weight: 700; font-size: calc(var(--w) * 0.036); line-height: 1; letter-spacing: 0.04em;
    color: rgba(255,255,255,0.92); }

  /* Le bandeau : le titre à gauche, le logo du client à droite,
     en grand — c'est la place du logo de licence sur une boîte LEGO. */
  .gna-boite__bande { position: absolute; left: 0; right: 0; bottom: 0; height: 30%; z-index: 2;
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center;
    column-gap: calc(var(--w) * 0.04); padding: 0 calc(var(--w) * 0.05); background: #0e0e0e;
    border-top: 1px solid rgba(255,255,255,0.08); }
  .gna-boite__titre { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
    overflow: hidden; font-weight: 700; font-size: calc(var(--w) * 0.06); letter-spacing: -0.025em;
    line-height: 1.06; color: rgba(255,255,255,0.92); }
  /* Le logo du client : 17 % de la largeur du coffret en hauteur — les deux
     tiers du bandeau. Les fichiers provisoires ont beaucoup de marge autour
     de la marque ; un vrai logo bien cadré paraîtra plus grand encore, d'où
     la largeur bornée. */
  .gna-boite__logo { display: block; width: auto; height: calc(var(--w) * 0.17);
    max-width: calc(var(--w) * 0.36); object-fit: contain; object-position: right center;
    filter: brightness(0) invert(1); opacity: 0.85; }

  /* La tranche : le titre, de haut en bas, comme le dos d'un livre. */
  .gna-boite__tranche { position: absolute; inset: calc(var(--d) * 0.2) 0; display: flex;
    align-items: center; justify-content: flex-start; writing-mode: vertical-rl;
    overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
    font-weight: 700; font-size: calc(var(--d) * 0.17); letter-spacing: -0.01em;
    color: rgba(255,255,255,0.55); }
  .gna-boite__tranche-numero { margin-bottom: calc(var(--d) * 0.18); color: rgba(255,255,255,0.32); }

  /* Le couvercle : le monogramme en relief, point éteint. */
  .gna-boite__embosse { position: absolute; left: 50%; top: 50%; width: 42%;
    transform: translate(-50%, -50%); color: rgba(255,255,255,0.10); --gna-mark-dot: currentColor; }

  /* ── La planche et l'étiquette ──────────────────────────────────────────
     Le dessus de la planche fuit vers le fond (d'un peu plus sombre au fond à
     un peu plus clair devant), son chant fait face, un liseré entre les deux.
     ⚠️ Elle commence au ras de la scène et passe SOUS la boîte (z-index −1) :
     vue d'en haut, la perspective fait descendre l'arête avant de la boîte
     bien plus bas que sa boîte de mise en page — une planche collée à la
     scène disparaissait entièrement derrière elle. Ici la boîte en couvre le
     fond, et le devant du plateau reste visible, comme sur une vraie étagère.
     Elle déborde d'une demi-gouttière : d'une case à l'autre, une seule
     planche. */
  .gna-boite__planche { position: relative; z-index: -1; display: block;
    height: calc(var(--d) * 0.5 + 12px); margin: 0 calc(var(--gap, 0px) / -2) 0;
    background:
      linear-gradient(180deg, transparent calc(100% - 13px), rgba(255,255,255,0.12) calc(100% - 13px),
                      rgba(255,255,255,0.12) calc(100% - 12px), transparent calc(100% - 12px)),
      linear-gradient(180deg, #0d0d0d 0%, #1b1b1b calc(100% - 12px), #0c0c0c calc(100% - 12px), #070707 100%);
    box-shadow: 0 30px 44px -26px rgba(0,0,0,0.95); }

  /* L'étiquette de l'étagère : le chiffre qui donne envie d'ouvrir. */
  .gna-boite__etiquette { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px;
    margin-top: 16px; transition: opacity 320ms ease; }
  .gna-boite__valeur { font-weight: 700; font-size: 1.35rem; letter-spacing: -0.02em;
    color: rgba(255,255,255,0.92); }
  .gna-boite__legende { font-size: 0.875rem; line-height: 1.4; color: rgba(255,255,255,0.72); }
  .gna-boite__ouvrir { margin-left: auto; font-size: 0.78rem; letter-spacing: 0.1em;
    text-transform: uppercase; color: rgba(255,255,255,0.42); transition: color 200ms ease; }

  /* ── Le survol : un coffret se tourne vers vous, les autres reculent ──── */
  @media (hover: hover) {
    .gna-boite:hover .gna-boite__corps { transform: translateY(-14px) rotateX(-8deg) rotateY(-12deg); }
    .gna-boite:hover .gna-boite__ombre { opacity: 0.55; transform: scaleX(0.9); }
    .gna-boite:hover .gna-boite__ouvrir { color: #fdb800; }
    .gna-etagere__rayon:has(.gna-boite:hover) .gna-boite:not(:hover) .gna-boite__scene,
    .gna-etagere__rayon:has(.gna-boite:hover) .gna-boite:not(:hover) .gna-boite__etiquette { opacity: 0.45; }
  }
  .gna-boite:focus-visible .gna-boite__corps { transform: translateY(-14px) rotateX(-8deg) rotateY(-12deg); }
  .gna-boite:focus-visible .gna-boite__ouvrir { color: #fdb800; }
  /* La pression : la boîte s'enfonce un peu, vite — c'est la réponse au
     doigt, avant même que le couvercle ne parte. */
  .gna-boite:active .gna-boite__corps { transform: translateY(-6px) rotateX(-9deg) rotateY(-14deg);
    transition-duration: 160ms; }

  /* ── Ouvert : de face, couvercle basculé ────────────────────────────── */
  .gna-boite[data-ouverte="true"] .gna-boite__corps { transform: translateY(-14px) rotateX(-16deg) rotateY(-6deg); }
  .gna-boite[data-ouverte="true"] .gna-boite__face.is-dessus {
    transform: translateZ(calc(var(--d) / -2)) rotateX(208deg); }

  @media (prefers-reduced-motion: reduce) {
    .gna-boite__corps, .gna-boite__ombre, .gna-boite__face.is-dessus,
    .gna-boite__scene, .gna-boite__etiquette { transition-duration: 1ms !important; }
    .gna-boite:hover .gna-boite__corps, .gna-boite:focus-visible .gna-boite__corps,
    .gna-boite:active .gna-boite__corps {
      transform: translateY(0) rotateX(-12deg) rotateY(-26deg); }
  }
`;

function Coffret({ projet, ouvert, onOuvrir }: { projet: Projet; ouvert: boolean; onOuvrir: () => void }) {
  const { image, logo } = projet;
  const resultat = projet.resultats[0];
  const idEtiquette = `etiquette-${projet.slug}`;

  return (
    <button
      type="button"
      id={idCoffret(projet.slug)}
      className="gna-boite"
      data-ouverte={ouvert}
      aria-haspopup="dialog"
      aria-label={`${projet.titre} — ouvrir le projet`}
      aria-describedby={resultat ? idEtiquette : undefined}
      onClick={onOuvrir}
    >
      <span className="gna-boite__scene">
        <span className="gna-boite__ombre" aria-hidden="true" />
        <span className="gna-boite__corps" aria-hidden="true">
          <span className="gna-boite__face is-arriere" />
          <span className="gna-boite__face is-gauche" />
          <span className="gna-boite__face is-fond" />

          <span className="gna-boite__face is-avant">
            {image ? (
              <span className="gna-boite__art">
                <img src={image.src} alt="" loading="lazy" decoding="async" />
              </span>
            ) : (
              <span className="gna-boite__art is-vide">
                <GnaMark variant="solid" className="gna-boite__art-marque" />
              </span>
            )}
            <span className="gna-boite__marque">
              <GnaMark variant="solid" className="gna-boite__monogramme" />
            </span>
            <span className="gna-boite__numero">N° {numero(projet)}</span>
            <span className="gna-boite__bande">
              <span className="gna-boite__titre">{projet.titre}</span>
              {logo && <img className="gna-boite__logo" src={logo.src} alt="" decoding="async" />}
            </span>
            <span className="gna-boite__lustre" />
          </span>

          <span className="gna-boite__face is-droite">
            <span className="gna-boite__tranche">
              <span className="gna-boite__tranche-numero">N° {numero(projet)}</span>
              {projet.titre}
            </span>
          </span>

          <span className="gna-boite__face is-dessus">
            <GnaMark variant="solid" className="gna-boite__embosse" />
          </span>
        </span>
      </span>

      <span className="gna-boite__planche" aria-hidden="true" />

      <span className="gna-boite__etiquette">
        {resultat ? (
          <span id={idEtiquette}>
            <span className="gna-boite__valeur">{resultat.valeur}</span>{' '}
            <span className="gna-boite__legende">{resultat.legende}</span>
          </span>
        ) : (
          // Sans chiffre : une ligne vide du même gabarit, pour que « Ouvrir + »
          // reste aligné sur celui des coffrets voisins.
          <span className="gna-boite__valeur" aria-hidden="true">
            &nbsp;
          </span>
        )}
        <span className="gna-boite__ouvrir" aria-hidden="true">
          Ouvrir +
        </span>
      </span>
    </button>
  );
}

type Props = {
  /** Le coffret dont le couvercle est ouvert — celui dont la notice est à l'écran. */
  ouverte: string | null;
  onOuvrir: (slug: string) => void;
};

/** ⚠️ La révélation des cases (les coffrets qui tombent sur l'étagère) est réglée par la page. */
export default function Etagere({ ouverte, onOuvrir }: Props) {
  return (
    <div className="gna-etagere">
      <style>{CSS}</style>
      <ul className="gna-etagere__rayon" aria-label="Les projets">
        {PROJETS.map((projet, i) => (
          <li key={projet.slug} className="gna-etagere__case" style={{ ['--i' as string]: i }}>
            <Coffret
              projet={projet}
              ouvert={ouverte === projet.slug}
              onOuvrir={() => onOuvrir(projet.slug)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../Brand/Entrance';
import Montage, { Brique, JETONS_CSS, OUT_QUINT } from './Montage';
import { PIECE_PAR_ID, PROJETS, PROVISOIRE, Projet, numero } from './projets';
import useVu from './useVu';

/**
 * Notice — ce qu'il y a dans le coffret : la vue complète d'un projet.
 *
 * Une boîte LEGO montre le modèle ; la notice, dedans, dit tout. La page ne
 * montre que les coffrets (`Etagere.tsx`) ; celle-ci s'ouvre quand on en
 * ouvre un, et elle **sort de la boîte** : le couvercle bascule, et la notice
 * monte par l'ouverture — petite d'abord, centrée sur le coffret, son bord bas
 * au ras de l'ouverture —, puis grandit jusqu'au centre de l'écran, d'une
 * échelle uniforme, contenu compris : c'est une feuille qu'on sort de la
 * boîte, pas un cadre vide qui se remplit après coup. À la fermeture, elle
 * redescend dans le coffret du projet affiché.
 *
 * ⚠️ Ce n'est PAS un « container transform » depuis la face avant, et c'est
 * voulu : la première version partait du rectangle de la face, et le départ
 * accrochait. Le coffret est en 3D, vu de trois quarts : son rectangle
 * englobant ne coïncide pas avec la face qu'on voit, si bien qu'une copie
 * plate surgissait, de travers, par-dessus la boîte ; elle restait figée
 * 140 ms, puis grandissait avec une échelle différente en largeur et en
 * hauteur, qui déformait l'image. Sortir par l'ouverture ne prétend pas être
 * la face : rien à faire coïncider, donc rien qui accroche.
 *
 * ⚠️ Et la courbe n'est pas outQuint : trop pressée au départ, elle faisait
 * passer la feuille de minuscule à presque pleine en 50 ms — la sortie de la
 * boîte ne se voyait pas, et un grand panneau vide attendait ensuite son
 * contenu. SORTIE démarre doucement (on voit la feuille monter) et se pose
 * longuement ; le contenu vient avec la feuille, pas après elle.
 *
 * ── Ce qu'il y a dedans ─────────────────────────────────────────────────────
 * La couverture : le numéro, le logo du client, le titre, l'accroche, les
 * faits — et l'image du livrable, posée comme une brique imprimée, tenons en
 * haut. Puis les étapes, numérotées comme dans une notice de montage :
 *   1  le point de départ ;
 *   2  ce que nous avons construit ;
 *   3  les pièces — chaque service en brique, « 1× », avec ce qu'il a fait, et
 *      leur montage, dont les briques tombent quand il entre dans la vue ;
 *   4  ce que ça a changé, en très gros.
 * Et au pied, les projets voisins et l'appel au contact.
 *
 * ── Le dialogue ─────────────────────────────────────────────────────────────
 * Un vrai `<dialog>` ouvert par `showModal()` : la couche supérieure du
 * navigateur — au-dessus de l'enseigne, du hamburger et du menu, sans guerre de
 * z-index —, le reste de la page rendu inerte par le navigateur lui-même, et
 * Échap qui arrive en événement `cancel`. On l'intercepte pour jouer la
 * fermeture animée au lieu de la fermeture sèche. Le voile est à nous (et non
 * ::backdrop) pour pouvoir l'animer.
 *
 *   - le focus entre sur « Fermer » ; ←/→ passent d'un projet à l'autre et
 *     posent le focus sur le nouveau titre, que le lecteur d'écran annonce ;
 *   - la page ne défile pas derrière (classe sur <html>, cf. la page) ;
 *   - c'est la page qui tient l'historique : elle seule sait si elle a poussé
 *     une entrée. Le dialogue ne fait que suivre `projet`.
 *
 * Les animations sont celles du navigateur (Web Animations) : promesses de fin
 * pour fermer le dialogue au bon moment, annulation propre si l'on rouvre en
 * pleine fermeture.
 */

const INOUT_QUINT = 'cubic-bezier(0.86, 0, 0.07, 1)';

const CSS = `
  /* La classe posée sur <html> tant que la notice est ouverte. */
  .gna-notice-ouverte body { overflow: hidden !important; }

  .gna-notice { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none;
    margin: 0; padding: 0; border: 0; background: transparent; color: rgba(255, 255, 255, 0.92);
    overflow: hidden; font-family: 'Satoshi', 'Inter', sans-serif; }
  .gna-notice::backdrop { background: transparent; }
  .gna-notice ::selection { background-color: #fdb800; color: #0a0a0a; }

  .gna-notice__voile { position: absolute; inset: 0; background: rgba(10, 10, 10, 0.8);
    -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }

  /* La coquille : le panneau du pied de page (#111, 28 px de rayon), centré.
     Plein écran sur téléphone. transform-origin en haut à gauche : c'est le
     repère de l'animation qui la fait sortir du coffret. */
  .gna-notice__coquille { position: absolute; inset: 0; margin: auto; display: flex; flex-direction: column;
    width: min(1180px, calc(100% - 48px)); height: calc(100% - 48px);
    background: #111111; border-radius: 28px; overflow: hidden; transform-origin: 50% 100%;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 40px 120px -40px rgba(0, 0, 0, 0.9); }
  @media (max-width: 639px) {
    .gna-notice__coquille { width: 100%; height: 100%; border-radius: 0; } }

  .gna-notice__contenu { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }


  /* ── La barre ───────────────────────────────────────────────────────── */
  .gna-notice__barre { flex: none; display: flex; align-items: center; gap: 4px;
    padding: 10px 14px 10px 28px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
  @media (max-width: 639px) { .gna-notice__barre { padding-left: 20px; } }
  .gna-notice__repere { flex: 1 1 auto; min-width: 0; margin: 0 12px 0 0; white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis; font-size: 0.78rem; letter-spacing: 0.1em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.42); }
  .gna-notice__bouton { flex: none; display: inline-flex; align-items: center; justify-content: center;
    gap: 8px; min-width: 44px; height: 44px; padding: 0 12px; border: 0; border-radius: 999px;
    background: none; cursor: pointer; font: inherit; font-size: 0.78rem; letter-spacing: 0.1em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.72); transition: color 200ms ease; }
  .gna-notice__bouton:hover { color: #fdb800; }
  .gna-notice__bouton:focus-visible { outline: 2px solid #fdb800; outline-offset: 2px; }
  .gna-notice__fleche { font-size: 1.05rem; letter-spacing: 0; }

  .gna-notice__defilement { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }

  /* ── La page de la notice ───────────────────────────────────────────── */
  .gna-notice__page { padding: 48px 56px 56px; animation: gna-notice-entree 320ms ease both; }
  @media (max-width: 899px) { .gna-notice__page { padding: 36px 32px 48px; } }
  @media (max-width: 639px) { .gna-notice__page { padding: 28px 20px 40px; } }
  @keyframes gna-notice-entree { from { opacity: 0; } to { opacity: 1; } }

  /* La couverture : 42/58, les mots à gauche, l'objet à droite. */
  .gna-notice__couverture { display: grid; grid-template-columns: minmax(0, 42fr) minmax(0, 58fr);
    column-gap: clamp(32px, 4vw, 64px); align-items: start; }
  @media (max-width: 899px) { .gna-notice__couverture { grid-template-columns: minmax(0, 1fr); row-gap: 32px; } }
  /* Sans image, pas de colonne vide à droite : les mots prennent la place, et
     les faits s'alignent sur une ligne. */
  .gna-notice__couverture.is-sans-image { grid-template-columns: minmax(0, 1fr); }
  .gna-notice__couverture.is-sans-image > div { max-width: 52rem; }
  .is-sans-image .gna-notice__faits { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }

  .gna-notice__surtitre { display: flex; align-items: center; justify-content: space-between; gap: 16px;
    min-height: 40px; }
  .gna-notice__etiquette { margin: 0; font-size: 0.78rem; font-weight: 400; letter-spacing: 0.1em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.42); }
  .gna-notice__logo { display: block; width: auto; height: clamp(48px, 5vw, 68px); max-width: 240px;
    object-fit: contain; object-position: right center; filter: brightness(0) invert(1); opacity: 0.85; }
  .gna-notice__titre { margin: 16px 0 0; font-weight: 700; font-size: clamp(2rem, 3.4vw, 3.25rem);
    letter-spacing: -0.035em; line-height: 1.02; color: rgba(255, 255, 255, 0.92); }
  .gna-notice__titre:focus { outline: none; }
  .gna-notice__titre:focus-visible { outline: 2px solid #fdb800; outline-offset: 6px; }
  .gna-notice__accroche { margin: 18px 0 0; max-width: 44ch; font-size: clamp(1.05rem, 1.3vw, 1.2rem);
    line-height: 1.5; color: rgba(255, 255, 255, 0.72); }
  .gna-notice__faits { margin: 32px 0 0; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.10);
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 24px; }
  .gna-notice__faits dt { font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); }
  .gna-notice__faits dd { margin: 6px 0 0; font-size: 1rem; line-height: 1.4; color: rgba(255, 255, 255, 0.92); }

  /* L'image, en brique imprimée : tenons en haut sur toute la largeur, congés
     en bas, le modelé de .gna-piece__face posé par-dessus sans la teinter.
     ⚠️ Jamais overflow: hidden sur .gna-image-brique : les tenons vivent
     au-dessus de sa boîte. C'est l'image qui porte les congés. */
  .gna-notice__figure { margin: 0; container-type: inline-size; container-name: figure; }
  .gna-image-brique { position: relative; --n: 12; --pas: calc(100cqw / var(--n)); --l: var(--n);
    ${JETONS_CSS}
    margin-top: var(--tenon-h); }
  @container figure (min-width: 440px) { .gna-image-brique { --n: 16; } }
  @container figure (min-width: 600px) { .gna-image-brique { --n: 20; } }
  .gna-image-brique__image { display: block; width: 100%; height: auto; aspect-ratio: 16 / 10;
    object-fit: cover; background: #0a0a0a; border-radius: 0 0 var(--r) var(--r); }
  .gna-image-brique__modele { position: absolute; inset: 0; pointer-events: none;
    border-radius: 0 0 var(--r) var(--r);
    background-image:
      linear-gradient(90deg,  rgba(0,0,0,0.30) 0, rgba(0,0,0,0) var(--paroi)),
      linear-gradient(270deg, rgba(255,255,255,0.05) 0, rgba(255,255,255,0) var(--paroi));
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.55),
                0 10px 22px -12px rgba(0,0,0,0.85); }
  .gna-notice__legende-image { margin: 12px 0 0; font-size: 0.78rem; line-height: 1.5;
    color: rgba(255, 255, 255, 0.42); }

  /* ── Les étapes : la notice de montage ──────────────────────────────────
     Le gros numéro à gauche, comme dans une notice LEGO ; le contenu à droite.
     Les numéros sont ceux de la liste ordonnée — affichés, et cachés au
     lecteur d'écran qui les annonce déjà. */
  .gna-notice__etapes { list-style: none; margin: 56px 0 0; padding: 0; }
  .gna-notice__etape { display: grid; grid-template-columns: 72px minmax(0, 1fr); column-gap: 24px;
    padding: 32px 0; border-top: 1px solid rgba(255, 255, 255, 0.10); }
  @media (max-width: 639px) { .gna-notice__etape { grid-template-columns: minmax(0, 1fr); row-gap: 10px; } }
  .gna-notice__num { font-weight: 700; font-size: clamp(2.25rem, 3.2vw, 3rem); line-height: 0.9;
    letter-spacing: -0.04em; color: rgba(255, 255, 255, 0.92); }
  .gna-notice__texte { margin: 12px 0 0; max-width: 64ch; font-size: 1rem; line-height: 1.7;
    color: rgba(255, 255, 255, 0.72); }

  /* L'étape des pièces : la liste à gauche, le montage à droite. */
  .gna-notice__pieces-zone { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 22rem);
    column-gap: 40px; align-items: end; margin-top: 14px; }
  @media (max-width: 899px) { .gna-notice__pieces-zone { grid-template-columns: minmax(0, 1fr); row-gap: 28px; } }
  .gna-notice__pieces { list-style: none; margin: 0; padding: 0; }
  .gna-notice__piece { display: grid; grid-template-columns: 2.2em 120px minmax(0, 1fr); align-items: center;
    column-gap: 14px; padding: 12px 0; }
  .gna-notice__piece + .gna-notice__piece { border-top: 1px solid rgba(255, 255, 255, 0.06); }
  @media (max-width: 479px) { .gna-notice__piece { grid-template-columns: 2.2em minmax(0, 1fr); }
    .gna-notice__icone { display: none !important; } }
  .gna-notice__quantite { font-weight: 700; font-size: 1rem; color: rgba(255, 255, 255, 0.92); }
  /* La pièce dessinée petite, comme dans l'encadré d'une notice : 14 px de
     pas. Un ton plus clair que la notice, sinon une brique d'encre sur un
     panneau d'encre ne se voit pas. */
  .gna-notice__icone { display: block; --pas: 14px; padding-top: 4px; }
  .gna-notice__icone .gna-piece__face { background-color: #222222; }
  .gna-notice__icone .gna-piece__tenons::before { opacity: 0.9; }
  .gna-notice__piece-texte { font-size: 0.95rem; line-height: 1.5; color: rgba(255, 255, 255, 0.72); }
  .gna-notice__piece-texte strong { font-weight: 600; color: rgba(255, 255, 255, 0.92); }
  .gna-notice__montage { container-type: inline-size; }
  .gna-notice__montage .gna-montage { --n: 10; }

  /* Les chiffres : en très gros, séparés par les traits verticaux du menu.
     Blanc, jamais or : tous les résultats le mériteraient. */
  .gna-notice__chiffres { margin: 16px 0 0; display: grid;
    grid-template-columns: repeat(var(--nb, 3), minmax(0, 1fr)); }
  .gna-notice__chiffre { margin: 0; padding: 4px 24px 0 0; }
  .gna-notice__chiffre + .gna-notice__chiffre { padding-left: 24px; border-left: 1px solid rgba(255, 255, 255, 0.10); }
  .gna-notice__valeur { display: block; white-space: nowrap; font-weight: 700;
    font-size: clamp(2rem, 3.6vw, 3.5rem); letter-spacing: -0.035em; line-height: 1;
    color: rgba(255, 255, 255, 0.92); }
  .gna-notice__legende { display: block; margin: 10px 0 0; max-width: 24ch; font-size: 0.9rem;
    line-height: 1.5; color: rgba(255, 255, 255, 0.72); }
  @media (max-width: 767px) {
    .gna-notice__chiffres { grid-template-columns: minmax(0, 1fr); }
    .gna-notice__chiffre { padding: 18px 0 0; }
    .gna-notice__chiffre + .gna-notice__chiffre { margin-top: 18px; padding-left: 0; border-left: 0;
      border-top: 1px solid rgba(255, 255, 255, 0.10); }
  }
  .gna-notice__exemple { margin: 20px 0 0; font-size: 0.78rem; font-style: italic; color: rgba(255, 255, 255, 0.42); }

  /* ── Le pied : les voisins, et l'appel ──────────────────────────────── */
  .gna-notice__pied { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center; gap: 16px 24px; padding-top: 28px; border-top: 1px solid rgba(255, 255, 255, 0.10); }
  @media (max-width: 767px) { .gna-notice__pied { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    .gna-notice__appel { grid-column: 1 / -1; grid-row: 1; justify-self: start; } }
  .gna-notice__voisin { justify-self: start; display: flex; flex-direction: column; gap: 4px; max-width: 100%;
    padding: 6px 0; border: 0; background: none; cursor: pointer; font: inherit; text-align: left;
    color: rgba(255, 255, 255, 0.42); transition: color 200ms ease; }
  .gna-notice__voisin.is-suivant { justify-self: end; text-align: right; align-items: flex-end; }
  .gna-notice__voisin small { font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase; }
  .gna-notice__voisin span { font-size: 0.95rem; font-weight: 600; color: rgba(255, 255, 255, 0.72);
    transition: color 200ms ease; }
  .gna-notice__voisin:hover, .gna-notice__voisin:hover span { color: #fdb800; }
  .gna-notice__voisin:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }
  /* Le lien souligné d'or du contact (.gna-contact__succes-lien). */
  .gna-notice__appel { font-size: 0.9rem; font-weight: 500; color: #fdb800; text-decoration: none;
    padding-bottom: 4px; border-bottom: 1px solid rgba(253, 184, 0, 0.4);
    transition: color 200ms ease, border-color 200ms ease; }
  .gna-notice__appel:hover { color: rgba(255, 255, 255, 0.92); border-bottom-color: rgba(255, 255, 255, 0.4); }
  .gna-notice__appel:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  @media (prefers-reduced-motion: reduce) { .gna-notice__page { animation: none; } }
`;

/* ────────────────────────────────────────────────────────────────────────
   Le contenu d'une notice — remonté à chaque projet
   ──────────────────────────────────────────────────────────────────────── */

function Page({
  projet,
  focaliser,
  racine,
  onAller,
}: {
  projet: Projet;
  /** Vrai quand on arrive par ←/→ : le titre prend le focus et le lecteur d'écran l'annonce. */
  focaliser: boolean;
  racine: React.RefObject<HTMLDivElement | null>;
  onAller: (slug: string) => void;
}) {
  const titreRef = useRef<HTMLHeadingElement>(null);
  // Le montage s'assemble quand il entre dans la vue de la notice, pas de la page.
  const [refMontage, vuMontage] = useVu<HTMLDivElement>('0px 0px -10% 0px', racine);

  useEffect(() => {
    if (focaliser) titreRef.current?.focus({ preventScroll: true });
  }, [focaliser]);

  const { image, logo } = projet;
  const i = PROJETS.indexOf(projet);
  const precedent = PROJETS[(i - 1 + PROJETS.length) % PROJETS.length];
  const suivant = PROJETS[(i + 1) % PROJETS.length];
  const seul = PROJETS.length < 2;

  const faits: [string, string][] = [
    ['Client', projet.client],
    ['Région', projet.region],
    ['Durée', projet.duree],
    ['Équipe', `${projet.equipe} ${projet.equipe > 1 ? 'personnes' : 'personne'}`],
  ];

  return (
    <div className="gna-notice__page">
      <header className={`gna-notice__couverture${image ? '' : ' is-sans-image'}`}>
        <div>
          <div className="gna-notice__surtitre">
            <p className="gna-notice__etiquette">
              N° {numero(projet)}
            </p>
            {logo && <img className="gna-notice__logo" src={logo.src} alt={logo.nom} decoding="async" />}
          </div>
          <h2 id="gna-notice-titre" ref={titreRef} tabIndex={-1} className="gna-notice__titre">
            {projet.titre}
          </h2>
          <p className="gna-notice__accroche">{projet.accroche}</p>
          <dl className="gna-notice__faits">
            {faits.map(([etiquette, valeur]) => (
              <div key={etiquette}>
                <dt>{etiquette}</dt>
                <dd>{valeur}</dd>
              </div>
            ))}
          </dl>
        </div>

        {image && (
          <figure className="gna-notice__figure">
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
            {image.legende && <figcaption className="gna-notice__legende-image">{image.legende}</figcaption>}
          </figure>
        )}
      </header>

      <ol className="gna-notice__etapes">
        <li className="gna-notice__etape">
          <span className="gna-notice__num" aria-hidden="true">1</span>
          <div>
            <h3 className="gna-notice__etiquette">Le point de départ</h3>
            <p className="gna-notice__texte">{projet.depart}</p>
          </div>
        </li>

        <li className="gna-notice__etape">
          <span className="gna-notice__num" aria-hidden="true">2</span>
          <div>
            <h3 className="gna-notice__etiquette">Ce que nous avons construit</h3>
            <p className="gna-notice__texte">{projet.construit}</p>
          </div>
        </li>

        <li className="gna-notice__etape">
          <span className="gna-notice__num" aria-hidden="true">3</span>
          <div>
            <h3 className="gna-notice__etiquette">Les pièces</h3>
            <div className="gna-notice__pieces-zone">
              <ul className="gna-notice__pieces">
                {projet.pieces.map(({ piece, note }) => {
                  const p = PIECE_PAR_ID[piece];
                  return (
                    <li key={piece} className="gna-notice__piece">
                      <span className="gna-notice__quantite" aria-hidden="true">
                        1×
                      </span>
                      <span className="gna-notice__icone" aria-hidden="true">
                        <Brique longueur={p.longueur} />
                      </span>
                      <span className="gna-notice__piece-texte">
                        <strong>{p.libelle}</strong> — {note}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div ref={refMontage} className="gna-notice__montage">
                <Montage projet={projet} assemble={vuMontage} />
              </div>
            </div>
          </div>
        </li>

        {projet.resultats.length > 0 && (
          <li className="gna-notice__etape">
            <span className="gna-notice__num" aria-hidden="true">4</span>
            <div>
              <h3 className="gna-notice__etiquette">Ce que ça a changé</h3>
              <dl className="gna-notice__chiffres" style={{ ['--nb' as string]: projet.resultats.length }}>
                {projet.resultats.map(({ valeur, legende }) => (
                  <div key={legende} className="gna-notice__chiffre">
                    <dt className="gna-notice__valeur">{valeur}</dt>
                    <dd className="gna-notice__legende">{legende}</dd>
                  </div>
                ))}
              </dl>
              {PROVISOIRE && (
                <p className="gna-notice__exemple">Exemple — chiffres fictifs, à titre d’illustration.</p>
              )}
            </div>
          </li>
        )}
      </ol>

      <div className="gna-notice__pied">
        {!seul ? (
          <button type="button" className="gna-notice__voisin" onClick={() => onAller(precedent.slug)}>
            <small>← N° {numero(precedent)}</small>
            <span>{precedent.titre}</span>
          </button>
        ) : (
          <span />
        )}
        <a className="gna-notice__appel" href="/contact">
          Un projet du genre en tête&nbsp;? Parlons-en <span aria-hidden="true">↗</span>
        </a>
        {!seul && (
          <button type="button" className="gna-notice__voisin is-suivant" onClick={() => onAller(suivant.slug)}>
            <small>N° {numero(suivant)} →</small>
            <span>{suivant.titre}</span>
          </button>
        )}
      </div>
    </div>
  );
}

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
/** La sortie de la boîte : départ doux — on voit la feuille monter —, longue pose. */
const SORTIE = 'cubic-bezier(0.5, 0, 0.1, 1)';
/** La rentrée : elle prend son élan et plonge dans la boîte. */
const RENTREE = 'cubic-bezier(0.6, 0, 0.75, 0.6)';

/**
 * La transformation qui pose la notice, réduite, sur l'ouverture du coffret :
 * centrée sur la face avant, large des trois quarts de la boîte, son bord bas
 * un peu sous l'arête haute de la face — elle sort de dedans. Échelle
 * UNIFORME : la notice garde ses proportions tout du long. L'origine de
 * transformation est le milieu de son bord bas (cf. le CSS de la coquille).
 * ⚠️ À mesurer sans animation en cours sur la coquille : on l'appelle après
 * `annuler()`.
 */
const depuisCoffret = (coquille: HTMLElement, o: DOMRect) => {
  const f = coquille.getBoundingClientRect();
  const echelle = Math.min(0.5, (o.width * 0.74) / f.width);
  const dx = o.left + o.width / 2 - (f.left + f.width / 2);
  const dy = o.top + o.height * 0.14 - f.bottom;
  return `translate(${dx}px, ${dy}px) scale(${echelle})`;
};

/** Un rectangle d'origine n'a de sens que s'il est à l'écran. */
const visible = (r: DOMRect | null) =>
  !!r && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;

export default function Notice({ projet, glisser, origine, onFermer, onAller, onRangee }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const voileRef = useRef<HTMLDivElement>(null);
  const coquilleRef = useRef<HTMLDivElement>(null);
  const defilementRef = useRef<HTMLDivElement>(null);
  const fermerRef = useRef<HTMLButtonElement>(null);
  const animations = useRef<Animation[]>([]);
  const fermeture = useRef(false);

  // Le projet à l'écran survit à la fermeture le temps de l'animation : la
  // notice rentre dans sa boîte avec son contenu, pas vide.
  const [affiche, setAffiche] = useState<Projet | null>(projet);
  if (projet && projet !== affiche) setAffiche(projet);

  // Le premier contenu d'une ouverture ne vole pas le focus à « Fermer » ;
  // ceux qui suivent (←/→) le prennent. Calculé AU RENDU, au passage fermé →
  // ouvert : posé dans un effet, il arriverait après celui du contenu, qui
  // aurait déjà pris le focus.
  const [premier, setPremier] = useState<string | null>(projet?.slug ?? null);
  const [etaitOuverte, setEtaitOuverte] = useState(projet !== null);
  if ((projet !== null) !== etaitOuverte) {
    setEtaitOuverte(projet !== null);
    if (projet) setPremier(projet.slug);
  }

  const annuler = () => {
    animations.current.forEach((a) => a.cancel());
    animations.current = [];
  };

  const verrou = (actif: boolean) => {
    document.documentElement.classList.toggle('gna-notice-ouverte', actif);
  };

  // Ouverture et fermeture : seulement quand on passe de fermé à ouvert, ou
  // l'inverse. Le passage d'un projet à l'autre ne touche pas à la coquille.
  const ouverte = projet !== null;
  useLayoutEffect(() => {
    const d = dialogRef.current;
    const coquille = coquilleRef.current;
    const voile = voileRef.current;
    if (!d || !coquille || !voile) return;
    const reduit = prefersReducedMotion();

    if (ouverte && projet) {
      if (d.open && !fermeture.current) return;
      annuler();
      fermeture.current = false;
      if (!d.open) d.showModal();
      verrou(true);

      // Le couvercle bascule d'abord (la page l'a ouvert dans le même rendu) ;
      // la notice part 80 ms plus tard, transparente, et monte par l'ouverture
      // en se révélant — feuille et contenu ensemble.
      const o = glisser && !reduit ? origine(projet.slug) : null;
      const anims: Animation[] = [
        voile.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: reduit ? 1 : 460, delay: reduit ? 0 : 40, easing: OUT_CUBIC, fill: 'backwards',
        }),
      ];
      if (o && visible(o)) {
        anims.push(
          coquille.animate([{ transform: depuisCoffret(coquille, o) }, { transform: 'none' }], {
            duration: 660, delay: 80, easing: SORTIE, fill: 'backwards',
          }),
          coquille.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 240, delay: 80, easing: 'linear', fill: 'backwards',
          }),
        );
      } else {
        anims.push(
          coquille.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], {
            duration: reduit ? 1 : 380, easing: OUT_QUINT, fill: 'backwards',
          }),
        );
      }
      animations.current = anims;
      fermerRef.current?.focus({ preventScroll: true });
      return;
    }

    // Fermeture : la notice rentre dans le coffret du projet affiché.
    if (!d.open || fermeture.current || !affiche) return;
    fermeture.current = true;
    annuler();
    const o = reduit ? null : origine(affiche.slug);
    // La feuille rentre avec son contenu, comme elle est sortie : effacer le
    // texte d'abord laissait un panneau vide rapetisser dans la boîte.
    const anims: Animation[] = [
      voile.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: reduit ? 1 : 420, delay: reduit ? 0 : 60, easing: 'linear', fill: 'forwards',
      }),
    ];
    if (o && visible(o)) {
      // Elle redescend dans la boîte, et s'efface au moment d'y entrer.
      anims.push(
        coquille.animate([{ transform: 'none' }, { transform: depuisCoffret(coquille, o) }], {
          duration: 460, delay: 40, easing: RENTREE, fill: 'forwards',
        }),
        coquille.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 200, delay: 300, easing: 'linear', fill: 'forwards',
        }),
      );
    } else {
      anims.push(
        coquille.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(16px)' }], {
          duration: reduit ? 1 : 260, easing: 'linear', fill: 'forwards',
        }),
      );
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
        setAffiche(null);
        onRangee(slug);
      })
      .catch(() => {
        /* annulée par une réouverture : rien à faire */
      });
    // Seul le passage ouvert ↔ fermé déclenche ce bloc — voir plus haut.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouverte]);

  // D'un projet à l'autre : la notice repart du haut.
  useEffect(() => {
    if (defilementRef.current) defilementRef.current.scrollTop = 0;
  }, [affiche?.slug]);

  // Démonté en pleine ouverture (navigation) : on ne laisse pas la page verrouillée.
  useEffect(() => () => verrou(false), []);

  const i = affiche ? PROJETS.indexOf(affiche) : -1;
  const seul = PROJETS.length < 2;
  const precedent = PROJETS[(i - 1 + PROJETS.length) % PROJETS.length];
  const suivant = PROJETS[(i + 1) % PROJETS.length];

  const surTouche = (e: React.KeyboardEvent) => {
    if (!projet || seul || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') onAller(suivant.slug);
    if (e.key === 'ArrowLeft') onAller(precedent.slug);
  };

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
      onKeyDown={surTouche}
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
        <div className="gna-notice__contenu">
          <div className="gna-notice__barre">
            <p className="gna-notice__repere">
              {affiche ? `N° ${numero(affiche)} — ${affiche.titre}` : ''}
            </p>
            {!seul && affiche && (
              <>
                <button
                  type="button"
                  className="gna-notice__bouton"
                  aria-label={`Projet précédent : ${precedent.titre}`}
                  onClick={() => onAller(precedent.slug)}
                >
                  <span className="gna-notice__fleche" aria-hidden="true">←</span>
                </button>
                <button
                  type="button"
                  className="gna-notice__bouton"
                  aria-label={`Projet suivant : ${suivant.titre}`}
                  onClick={() => onAller(suivant.slug)}
                >
                  <span className="gna-notice__fleche" aria-hidden="true">→</span>
                </button>
              </>
            )}
            <button ref={fermerRef} type="button" className="gna-notice__bouton" onClick={onFermer}>
              Fermer <span aria-hidden="true">✕</span>
            </button>
          </div>

          <div ref={defilementRef} className="gna-notice__defilement">
            {affiche && (
              <Page
                key={affiche.slug}
                projet={affiche}
                focaliser={affiche.slug !== premier}
                racine={defilementRef}
                onAller={onAller}
              />
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

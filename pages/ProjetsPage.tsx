import React, { useCallback, useEffect, useRef, useState } from 'react';
import CookieNotice from '../components/Legal/CookieNotice';
import PiedDePage from '../components/Site/PiedDePage';
import Etagere, { idCoffret, rectCoffret } from '../components/Projets/Etagere';
import { MONTAGE_CSS, OUT_QUINT } from '../components/Projets/Montage';
import Notice from '../components/Projets/Notice';
import { PROJETS, PROVISOIRE } from '../components/Projets/projets';

/**
 * ProjetsPage — l'étagère des coffrets.
 *
 * La page ne dit que l'essentiel : un coffret par projet, posé sur une
 * étagère, avec ce qu'on lit sur une boîte en magasin — l'image du modèle
 * fini, le nom, le numéro, la marque — et, sur l'étiquette de l'étagère, le
 * chiffre qui donne envie d'ouvrir (`components/Projets/Etagere.tsx`). On en
 * ouvre un : son couvercle bascule et la notice de montage en sort — un livret
 * qu'on feuillette, une étape par service, avec le projet entier
 * (`components/Projets/Notice.tsx`). Une boîte ne montre jamais la notice ; la
 * page non plus.
 *
 * L'en-tête garde la grammaire de toute la maison — sur-titre, filet, titre
 * d'affiche dont la dernière ligne, en or, dit quoi faire : « Ouvrez un
 * coffret. » C'est la grammaire du menu et du contact (« Parlons-en. ») : l'or
 * d'un titre, c'est un appel.
 *
 * ── L'historique, sans routeur ──────────────────────────────────────────────
 * `App.tsx` n'aiguille que sur le chemin ; le fragment est à nous.
 *   - `#p-<slug>` : la notice ouverte. `pushState` à l'ouverture (le Retour du
 *     navigateur — et le geste Retour d'Android — la referme), `replaceState`
 *     d'un projet à l'autre (une entrée par visite, pas par projet), et à la
 *     fermeture `history.back()` **seulement si c'est nous qui avons poussé**,
 *     sinon `replaceState` — un lien profond n'a rien à retirer. L'entrée
 *     poussée porte `pousse: true` : après un Retour puis un Avance, c'est
 *     l'état restauré qui le dit, pas un drapeau en mémoire.
 *   - L'état de départ se lit dans l'URL **au premier rendu** : un lien partagé
 *     ouvre la notice d'emblée, sur place (elle ne sort pas d'un coffret qu'on
 *     n'a pas touché).
 *   - Les autres paramètres de l'adresse (utm…) ne sont jamais touchés.
 *
 * ── Ce qui n'est délibérément pas là ────────────────────────────────────────
 * Pas d'`Entrance` (l'accueil seulement, d'où le `play` en dur sur l'avis), pas
 * de filtre ni de tri (les coffrets se voient d'un coup), et rien du détail
 * des projets sur la page : il est dans les notices.
 *
 * ⚠️ Aucun texte de cette page ne compte les projets ni n'en nomme un : on en
 * ajoute dans `components/Projets/projets.ts` sans jamais revenir ici. Garder
 * cette règle si l'on retouche l'en-tête — une phrase comme « Trois projets »
 * serait fausse au prochain ajout.
 *
 * ⚠️ Les projets, leurs logos et leurs images sont PROVISOIRES — voir
 * `components/Projets/projets.ts`. Tant que `PROVISOIRE` est vrai, la page le
 * dit sous le titre, et chaque notice sous ses chiffres.
 */

const TITRE_PAGE = 'Nos projets — Groupe Nolet & Andrews';

/** Le pied de page ne dépend de rien ici : il ne suit pas l'ouverture et la fermeture des notices. */
const Pied = React.memo(PiedDePage);

const PROJET_PAR_SLUG = new Map(PROJETS.map((p) => [p.slug, p]));

const slugDepuisHash = (): string | null => {
  if (typeof window === 'undefined') return null;
  const m = window.location.hash.match(/^#p-(.+)$/);
  return m && PROJET_PAR_SLUG.has(m[1]) ? m[1] : null;
};

/** L'adresse de la page, avec ou sans notice ouverte — le reste de l'URL intact. */
const urlPour = (slug: string | null) =>
  window.location.pathname + window.location.search + (slug ? `#p-${slug}` : '');

const CSS = `
  html, body, #root { background-color: #0a0a0a !important; }
  /* index.html ne cache les barres de défilement que sous 768 px : au verrou
     de la page (notice ouverte), elle sauterait de 17 px sur un Windows. La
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

  /* ── L'en-tête : le titre à gauche, le chapeau à droite, calés par le bas ─
     42/58, le rapport de .gna-home__hero et de .gna-contact__etabli. */
  .gna-projets__entete { display: grid; grid-template-columns: minmax(0, 42fr) minmax(0, 58fr);
    column-gap: clamp(40px, 5vw, 96px); align-items: end; }
  @media (max-width: 1023px) { .gna-projets__entete { grid-template-columns: minmax(0, 1fr); row-gap: 24px; } }

  /* Le titre d'affiche : la structure de .gna-contact__titre, coupes forcées
     par le balisage, la dernière ligne en or. */
  .gna-projets__titre { margin: 0; font-weight: 700; font-size: clamp(2.35rem, 3.9vw, 4.25rem);
    letter-spacing: -0.035em; line-height: 1.02; color: rgba(255, 255, 255, 0.92); }
  .gna-projets__titre span, .gna-projets__titre em { display: block; font-style: normal; }
  .gna-projets__titre em { color: #fdb800; }

  .gna-projets__lede { margin: 0; max-width: 46ch; font-size: 1rem; line-height: 1.65;
    color: rgba(255, 255, 255, 0.72); }
  .gna-projets__exemples { margin: 14px 0 0; font-size: 0.78rem; font-style: italic;
    color: rgba(255, 255, 255, 0.42); }

  .gna-projets__etagere { margin-top: clamp(40px, 4.5vw, 72px); }

  /* Sous l'étagère : la place du coffret suivant. */
  .gna-projets__suite { margin: clamp(72px, 8vw, 112px) 0 0; display: flex; flex-wrap: wrap;
    align-items: baseline; gap: 10px 18px; font-size: 1rem; color: rgba(255, 255, 255, 0.72); }
  .gna-projets__suite a { font-size: 0.9rem; font-weight: 500; color: #fdb800; text-decoration: none;
    padding-bottom: 4px; border-bottom: 1px solid rgba(253, 184, 0, 0.4);
    transition: color 200ms ease, border-color 200ms ease; }
  .gna-projets__suite a:hover { color: rgba(255, 255, 255, 0.92); border-bottom-color: rgba(255, 255, 255, 0.4); }
  .gna-projets__suite a:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  /* ── La révélation ──────────────────────────────────────────────────────
     La grammaire --i du contact : pas de 90 ms, opacité 500 ms linéaire,
     position 700 ms outQuint, le filet à 900 ms. Puis les coffrets tombent sur
     l'étagère, un à un, au pas de la pile du contact (110 ms).
     ⚠️ L'état masqué n'existe que sous data-anim="on" : sans lui — effet jamais
     parti — la page se lit entière. */
  .gna-projets[data-anim="on"] .gna-projets__par   { opacity: 0; transform: translateY(12px); }
  .gna-projets[data-anim="on"] .gna-projets__filet { transform: scaleX(0); }
  .gna-projets[data-anim="on"] .gna-etagere__case  { opacity: 0; transform: translateY(-28px); }

  .gna-projets__par { transition:
    opacity 500ms linear calc(var(--i, 0) * 90ms),
    transform 700ms var(--gna-out-quint) calc(var(--i, 0) * 90ms); }
  .gna-projets__filet { transform-origin: left center;
    transition: transform 900ms var(--gna-out-quint) calc(var(--i, 0) * 90ms); }
  .gna-etagere__case { transition:
    opacity 420ms linear calc(560ms + var(--i, 0) * 110ms),
    transform 760ms var(--gna-out-quint) calc(560ms + var(--i, 0) * 110ms); }

  .gna-projets[data-anim="on"][data-vu="true"] .gna-projets__par   { opacity: 1; transform: none; }
  .gna-projets[data-anim="on"][data-vu="true"] .gna-projets__filet { transform: scaleX(1); }
  .gna-projets[data-anim="on"][data-vu="true"] .gna-etagere__case  { opacity: 1; transform: none; }

  @media (prefers-reduced-motion: reduce) {
    .gna-projets__par, .gna-projets__filet, .gna-etagere__case {
      transition-duration: 1ms !important; transition-delay: 0ms !important; }
  }
`;

/** L'indice de révélation, en propriété de style. */
const rang = (i: number) => ({ ['--i' as string]: i }) as React.CSSProperties;

export default function ProjetsPage() {
  /**
   * `vu` bascule dans un `useEffect`, qui s'exécute **après** la peinture : la
   * première image porte l'état masqué, la seconde l'état visible, et la
   * transition part. ⚠️ Surtout pas `useLayoutEffect`.
   */
  const [vu, setVu] = useState(false);

  // La notice ouverte — lue dans l'URL au premier rendu (lien profond).
  const [ouvert, setOuvert] = useState<string | null>(slugDepuisHash);
  /** Faux au lien profond : la notice apparaît sur place, sans sortir d'un coffret. */
  const [glisser, setGlisser] = useState(() => !slugDepuisHash());
  /** Le coffret au couvercle ouvert : il le reste jusqu'à ce que la notice y soit rentrée. */
  const [couvercle, setCouvercle] = useState<string | null>(slugDepuisHash);
  /** Vrai si c'est nous qui avons poussé l'entrée d'historique de la notice. */
  const aPousse = useRef(false);

  const projet = ouvert ? PROJET_PAR_SLUG.get(ouvert) ?? null : null;

  useEffect(() => {
    document.title = projet ? `${projet.titre} — ${TITRE_PAGE}` : TITRE_PAGE;
  }, [projet]);

  useEffect(() => setVu(true), []);

  /* ── L'URL normalisée au montage, et l'historique ─────────────────────── */
  useEffect(() => {
    const slug = slugDepuisHash();
    if (slug) {
      aPousse.current = !!window.history.state?.pousse;
      window.history.replaceState({ gnaProjet: slug, pousse: aPousse.current }, '', urlPour(slug));
    } else if (window.location.hash) {
      // Un fragment qui ne nomme aucun projet : nettoyé.
      window.history.replaceState(window.history.state, '', urlPour(null));
    }

    const surPop = (e: PopStateEvent) => {
      const s = slugDepuisHash();
      // Un fragment tapé à la main qui ne nomme aucun projet : nettoyé aussi.
      if (!s && window.location.hash) window.history.replaceState(window.history.state, '', urlPour(null));
      aPousse.current = !!e.state?.pousse;
      setGlisser(true);
      if (s) setCouvercle(s);
      setOuvert(s);
    };
    window.addEventListener('popstate', surPop);
    return () => window.removeEventListener('popstate', surPop);
  }, []);

  const ouvrir = useCallback((slug: string) => {
    setGlisser(true);
    setCouvercle(slug);
    setOuvert(slug);
    window.history.pushState({ gnaProjet: slug, pousse: true }, '', urlPour(slug));
    aPousse.current = true;
  }, []);

  const aller = useCallback((slug: string) => {
    setCouvercle(slug);
    setOuvert(slug);
    window.history.replaceState({ gnaProjet: slug, pousse: aPousse.current }, '', urlPour(slug));
  }, []);

  const fermer = useCallback(() => {
    if (aPousse.current && window.history.state?.gnaProjet) {
      // Le popstate fera le reste : c'est lui qui referme la notice.
      aPousse.current = false;
      window.history.back();
      return;
    }
    window.history.replaceState(null, '', urlPour(null));
    setOuvert(null);
  }, []);

  /** La notice est rentrée dans son coffret : on referme le couvercle, on y rend le focus. */
  const rangee = useCallback((slug: string) => {
    setCouvercle(null);
    document.getElementById(idCoffret(slug))?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className="gna-projets gna-projets__grain min-h-screen bg-[#0a0a0a] text-white"
      // data-anim est une CONSTANTE du JSX et data-vu bascule dans un effet :
      // posés dans le même commit, le navigateur ne verrait jamais l'état masqué.
      data-anim="on"
      data-vu={vu}
    >
      <style>{MONTAGE_CSS}</style>
      <style>{CSS}</style>

      <main className="gna-projets__page">
        <div className="gna-projets__cadre">
          <span className="gna-projets__intro gna-projets__par" style={rang(0)}>
            Nos projets
          </span>
          <div className="gna-projets__filet" style={rang(1)} />

          <div className="gna-projets__entete">
            {/* La brique « Nos projets » du hero est gravée « Ce que nous avons
                livré » : la page répond à la brique qu'on a cliquée. */}
            <h1 className="gna-projets__titre">
              <span className="gna-projets__par" style={rang(2)}>
                Ce que nous
              </span>
              <span className="gna-projets__par" style={rang(3)}>
                avons livré.
              </span>
              <em className="gna-projets__par" style={rang(4)}>
                Ouvrez un coffret.
              </em>
            </h1>
            <div>
              <p className="gna-projets__lede gna-projets__par" style={rang(5)}>
                Chaque projet livré a son coffret&nbsp;: l’essentiel sur la face et, à l’intérieur,
                sa notice de montage — le point de départ, les pièces posées une à une, et ce que ça a
                changé.
              </p>
              {PROVISOIRE && (
                <p className="gna-projets__exemples gna-projets__par" style={rang(6)}>
                  Exemples — les projets réels arrivent.
                </p>
              )}
            </div>
          </div>

          <div className="gna-projets__etagere">
            <Etagere ouverte={couvercle} onOuvrir={ouvrir} />
          </div>

          <p className="gna-projets__suite">
            Le prochain coffret est le vôtre.
            <a href="/contact">
              Parlons-en <span aria-hidden="true">↗</span>
            </a>
          </p>
        </div>
      </main>

      <Pied />

      <Notice
        projet={projet}
        glisser={glisser}
        origine={rectCoffret}
        onFermer={fermer}
        onAller={aller}
        onRangee={rangee}
      />

      {/* Pas d'entrance sur cette page : rien à attendre. */}
      <CookieNotice play politiqueHref="/politique-confidentialite" />
    </div>
  );
}

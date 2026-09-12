import React, { useEffect, useRef, useState } from 'react';
import { motion, useIsPresent, useReducedMotion } from 'framer-motion';
import Montage, { OUT_QUINT } from './Montage';
import { PIECE_PAR_ID, PROVISOIRE, Projet, numero } from './projets';

/**
 * FicheProjet — le panneau d'un projet.
 *
 * C'est le panneau latéral de la page Équipe (`Fiche` dans `TeamShowcase`),
 * repris comme support physique du montage : il glisse depuis la droite, et
 * sur sa plaque de base **les briques tombent une à une**, de bas en haut,
 * jusqu'à la dernière — dont les tenons passent à l'or. Puis le livrable en
 * vrai (la tuile montrait le jouet, le panneau montre la chose — le ressort
 * de la page Équipe) et le récit, en sections : le point de départ, ce que
 * nous avons construit, les services, ce que ça a changé, en bref.
 *
 * ── Ce qui diffère de la fiche d'Équipe, et pourquoi ─────────────────────────
 *   - **« Fermer ✕ » est à GAUCHE**, premier focalisable, et la barre réserve
 *     112 px à droite. Le hamburger est fixé en z-index 120, 64 px de large,
 *     à 24/40 px du bord droit : le panneau étant collé à droite, il flotte
 *     sur son coin haut-droit à toutes les largeurs. Un bouton de fermeture
 *     posé là passerait dessous. (La fiche d'Équipe a ce défaut ; à corriger
 *     dans une passe à elle.)
 *   - **Le panneau passe AU-DESSUS de l'enseigne** (z 101/102 contre 100) et
 *     reste sous le menu (110) et le hamburger (120). Sur un téléphone le
 *     panneau fait toute la largeur : à z 91 — la cote de la fiche d'Équipe —
 *     le monogramme fixé en haut à gauche recouvrait « Fermer », et le toucher
 *     renvoyait à l'accueil. (Même défaut sur Équipe, sous 683 px.)
 *   - **Le focus est piégé** : `aria-modal="true"` le promet, et Tab en bout
 *     de panneau reboucle sur « Fermer ». Vingt lignes, pas de dépendance.
 *   - **←/→ posent le focus sur le titre** du projet suivant (tabIndex −1) :
 *     le lecteur d'écran annonce où l'on vient d'arriver.
 *   - **Le clavier se tait quand le menu est ouvert** : le hamburger flotte
 *     au-dessus du panneau et s'ouvre par-dessus lui ; sans ce garde, Échap
 *     fermait le menu ET le panneau, et ←/→ changeaient de projet sous le
 *     voile.
 *   - **La présence, pas le montage** : AnimatePresence garde le panneau vivant
 *     le temps de sa sortie (550 ms). Rouvrir pendant ce temps ressuscite la
 *     MÊME instance — un effet de montage ne rejouerait pas, et le focus
 *     resterait sur la grille derrière un dialogue modal. Le focus d'entrée et
 *     le clavier suivent donc `useIsPresent()`. ⚠️ Pas `usePresence()` : il
 *     s'enregistre auprès d'AnimatePresence et, sans `safeToRemove`, le
 *     panneau ne se démonterait plus jamais.
 *   - Le panneau ne gère PAS l'historique : c'est la page qui pousse et
 *     retire les entrées, parce que c'est elle qui sait si elle a poussé. Ni
 *     les styles des briques : `MONTAGE_CSS` est injecté une fois par la
 *     page, cf. `Montage.tsx`.
 */

const CSS = `
  /* z 101/102 : au-dessus de l'enseigne (100), sous le menu (110) et le
     hamburger (120) — voir l'en-tête. */
  .gna-fiche-projet__fond { position: fixed; inset: 0; z-index: 101;
    background: rgba(10, 10, 10, 0.72); backdrop-filter: blur(6px); border: 0;
    width: 100%; padding: 0; cursor: pointer; }

  .gna-fiche-projet { position: fixed; top: 0; right: 0; bottom: 0; z-index: 102;
    width: min(560px, 100%); overflow-y: auto; overscroll-behavior: contain;
    background: #111111; border-left: 1px solid rgba(255, 255, 255, 0.08);
    font-family: 'Satoshi', 'Inter', sans-serif; color: rgba(255, 255, 255, 0.92);
    --gna-out-quint: ${OUT_QUINT}; }
  .gna-fiche-projet ::selection { background-color: #fdb800; color: #0a0a0a; }

  /* ── La barre : Fermer à gauche, le compte à droite, le hamburger dégagé ── */
  .gna-fiche-projet__barre { position: sticky; top: 0; z-index: 3;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    padding: 20px 112px 20px 24px; background: #111111;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
  @media (min-width: 640px) { .gna-fiche-projet__barre { padding-right: 128px; } }

  .gna-fiche-projet__fermer { display: flex; align-items: center; gap: 8px;
    background: none; border: 0; padding: 4px; margin-left: -4px; cursor: pointer;
    font: inherit; font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); transition: color 200ms ease; }
  .gna-fiche-projet__fermer:hover { color: #fdb800; }
  .gna-fiche-projet__fermer:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  .gna-fiche-projet__compte { font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); font-variant-numeric: tabular-nums; white-space: nowrap; }

  /* ── La plaque : une fenêtre d'encre où le montage s'assemble ───────────
     Un ton plus sombre que le panneau, bord à bord. C'est le conteneur de
     requête des briques : la scène en tire son pas. overflow: hidden est
     permis ICI seulement — la scène garde un dégagement au-dessus du montage
     et rien n'en sort. */
  .gna-fiche-projet__plaque { container-type: inline-size; container-name: plaque;
    background: #0a0a0a; border-bottom: 1px solid rgba(255, 255, 255, 0.08); overflow: hidden;
    /* ⚠️ isolation : les briques portent un z-index par rang (k + 1). Sans
       contexte d'empilement à elles, elles remontent au niveau du panneau et
       passent PAR-DESSUS la barre collante (z 3) dès que le corps défile. */
    isolation: isolate; }
  .gna-fiche-projet__plaque .gna-montage { --n: 12; }
  @container plaque (min-width: 480px) { .gna-fiche-projet__plaque .gna-montage { --n: 14; } }

  /* ── Le corps ───────────────────────────────────────────────────────────── */
  .gna-fiche-projet__corps { padding: 32px 24px 40px; }
  @media (min-width: 640px) { .gna-fiche-projet__corps { padding: 40px 40px 48px; } }

  .gna-fiche-projet__etape { margin: 0 0 10px; display: flex; align-items: center; justify-content: space-between;
    gap: 16px; font-size: 0.78rem; letter-spacing: 0.1em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.42); font-variant-numeric: tabular-nums; }
  /* Le logo du client, blanchi comme dans la bande des clients. */
  .gna-fiche-projet__logo { height: 26px; max-width: 140px; object-fit: contain; object-position: right center;
    filter: brightness(0) invert(1); opacity: 0.55; }
  .gna-fiche-projet__titre { margin: 0; font-size: clamp(1.75rem, 5vw, 2.5rem); font-weight: 700;
    letter-spacing: -0.03em; line-height: 1.05; color: rgba(255, 255, 255, 0.92); }
  .gna-fiche-projet__titre:focus { outline: none; }
  .gna-fiche-projet__titre:focus-visible { outline: 2px solid #fdb800; outline-offset: 6px; }
  /* La ligne client reste blanche : le seul or du corps est l'appel du bas. */
  .gna-fiche-projet__kicker { margin: 10px 0 0; font-size: 0.875rem; line-height: 1.5;
    color: rgba(255, 255, 255, 0.72); }

  .gna-fiche-projet__filet { height: 1px; margin: 28px 0; background: rgba(255, 255, 255, 0.10); }

  /* Le livrable : l'image en 16/10, bord à bord dans le corps, sans coin
     arrondi — la maison n'arrondit que le bas des briques et le panneau du
     pied. Le filet blanc 0,08 est celui du bord du panneau. */
  .gna-fiche-projet__figure { margin: 14px 0 0; }
  .gna-fiche-projet__image { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover;
    background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.08); }
  .gna-fiche-projet__figcaption { margin: 10px 0 0; font-size: 0.78rem; line-height: 1.5;
    color: rgba(255, 255, 255, 0.42); }

  .gna-fiche-projet__etiquette { display: block; font-size: 0.78rem; letter-spacing: 0.1em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.42); }
  .gna-fiche-projet__texte { margin: 14px 0 0; font-size: 1rem; line-height: 1.65;
    color: rgba(255, 255, 255, 0.72); }
  .gna-fiche-projet__attente { margin: 14px 0 0; font-size: 0.95rem; line-height: 1.6;
    color: rgba(255, 255, 255, 0.32); font-style: italic; }

  /* Les services : du texte, pas des pastilles — la pastille est réservée
     aux appels à l'action. */
  .gna-fiche-projet__services { list-style: none; margin: 14px 0 0; padding: 0;
    display: flex; flex-direction: column; gap: 10px; }
  .gna-fiche-projet__service { font-size: 0.9rem; line-height: 1.55; color: rgba(255, 255, 255, 0.72); }
  .gna-fiche-projet__service strong { font-weight: 600; color: rgba(255, 255, 255, 0.92); }

  /* Les chiffres : en gros, en blanc. L'or ne se met pas sur un résultat —
     tous les résultats le mériteraient, et il n'y aurait plus d'or. */
  .gna-fiche-projet__chiffres { margin: 18px 0 0; display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 20px; }
  .gna-fiche-projet__chiffre { margin: 0; }
  .gna-fiche-projet__valeur { display: block; font-size: clamp(1.75rem, 3vw, 2.25rem); font-weight: 700;
    letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums;
    color: rgba(255, 255, 255, 0.92); }
  .gna-fiche-projet__legende { display: block; margin: 8px 0 0; font-size: 0.78rem; line-height: 1.45;
    color: rgba(255, 255, 255, 0.42); }

  .gna-fiche-projet__bref { margin: 14px 0 0; display: grid; grid-template-columns: auto 1fr;
    column-gap: 24px; row-gap: 8px; font-size: 0.9rem; line-height: 1.5; }
  .gna-fiche-projet__bref dt { margin: 0; color: rgba(255, 255, 255, 0.42); }
  .gna-fiche-projet__bref dd { margin: 0; color: rgba(255, 255, 255, 0.92); }

  /* L'appel : le lien souligné d'or du contact (.gna-contact__succes-lien). */
  .gna-fiche-projet__appel { display: inline-block; margin-top: 32px;
    font-size: 0.9rem; font-weight: 500; color: #fdb800; text-decoration: none;
    padding-bottom: 4px; border-bottom: 1px solid rgba(253, 184, 0, 0.4);
    transition: color 200ms ease, border-color 200ms ease; }
  .gna-fiche-projet__appel:hover { color: rgba(255, 255, 255, 0.92);
    border-bottom-color: rgba(255, 255, 255, 0.4); }
  .gna-fiche-projet__appel:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  /* D'un projet à l'autre sans refermer. Hors du corps remonté : les deux
     boutons ne clignotent pas à chaque passage. */
  .gna-fiche-projet__nav { padding: 0 24px 40px; }
  @media (min-width: 640px) { .gna-fiche-projet__nav { padding: 0 40px 48px; } }
  .gna-fiche-projet__pieds { display: flex; justify-content: space-between; gap: 16px;
    padding-top: 24px; border-top: 1px solid rgba(255, 255, 255, 0.10); }
  .gna-fiche-projet__pas { background: none; border: 0; padding: 4px 0; cursor: pointer;
    font: inherit; font-size: 0.82rem; line-height: 1.4; text-align: left;
    color: rgba(255, 255, 255, 0.42); transition: color 200ms ease; }
  .gna-fiche-projet__pas.is-suivant { text-align: right; }
  .gna-fiche-projet__pas small { display: block; font-size: 0.78rem; color: rgba(255, 255, 255, 0.72); }
  .gna-fiche-projet__pas:hover { color: #fdb800; }
  .gna-fiche-projet__pas:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  /* ── La révélation du texte ─────────────────────────────────────────────
     La grammaire --i du contact, avec l'avance --depart (le temps du
     glissement à l'ouverture, rien sur ←/→). Le titre est lisible pendant que
     les briques tombent encore. */
  .gna-fiche-projet__corps[data-anim="on"] .gna-fiche-projet__par { opacity: 0; transform: translateY(12px); }
  .gna-fiche-projet__par { transition:
    opacity 500ms linear calc(var(--depart, 0ms) + var(--i, 0) * 90ms),
    transform 700ms var(--gna-out-quint) calc(var(--depart, 0ms) + var(--i, 0) * 90ms); }
  .gna-fiche-projet__corps[data-anim="on"][data-vu="true"] .gna-fiche-projet__par { opacity: 1; transform: none; }

  @media (prefers-reduced-motion: reduce) {
    .gna-fiche-projet__par { transition-duration: 1ms !important; transition-delay: 0ms !important; }
  }
`;

/* ────────────────────────────────────────────────────────────────────────
   Le corps — remonté à chaque projet
   ──────────────────────────────────────────────────────────────────────── */

const FOCALISABLES = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Corps({
  projet,
  depart,
  focaliserTitre,
}: {
  projet: Projet;
  depart: number;
  focaliserTitre: boolean;
}) {
  const [vu, setVu] = useState(false);
  const titreRef = useRef<HTMLHeadingElement>(null);

  // Après la peinture — jamais useLayoutEffect, qui fusionnerait les deux
  // images et supprimerait la transition.
  useEffect(() => setVu(true), []);

  // Sur ←/→, le focus se pose sur le titre du projet qui arrive : le lecteur
  // d'écran l'annonce, et Tab repart du bon endroit.
  useEffect(() => {
    if (focaliserTitre) titreRef.current?.focus({ preventScroll: true });
  }, [focaliserTitre]);

  let i = 0;
  const par = () => ({ className: 'gna-fiche-projet__par', style: { ['--i' as string]: i++ } });

  return (
    <>
      <div className="gna-fiche-projet__plaque">
        <Montage projet={projet} assemblage depart={depart} plaque rangsMax={projet.pieces.length} />
      </div>

      <div
        className="gna-fiche-projet__corps"
        data-anim="on"
        data-vu={vu}
        style={{ ['--depart' as string]: `${depart}ms` }}
      >
        <div {...par()}>
          <p className="gna-fiche-projet__etape">
            <span>Étape {numero(projet)}</span>
            {projet.logo && (
              <img className="gna-fiche-projet__logo" src={projet.logo.src} alt={projet.logo.nom} decoding="async" />
            )}
          </p>
          <h2 className="gna-fiche-projet__titre" id="gna-fiche-projet-titre" ref={titreRef} tabIndex={-1}>
            {projet.titre}
          </h2>
          <p className="gna-fiche-projet__kicker">
            {projet.client} · {projet.region} · {projet.annee}
          </p>
        </div>

        {projet.image && (
          <div {...par()}>
            <div className="gna-fiche-projet__filet" />
            <span className="gna-fiche-projet__etiquette">Le livrable</span>
            <figure className="gna-fiche-projet__figure">
              <img
                className="gna-fiche-projet__image"
                src={projet.image.src}
                alt={projet.image.alt}
                loading="lazy"
                decoding="async"
              />
              {projet.image.legende && (
                <figcaption className="gna-fiche-projet__figcaption">{projet.image.legende}</figcaption>
              )}
            </figure>
          </div>
        )}

        <div {...par()}>
          <div className="gna-fiche-projet__filet" />
          <span className="gna-fiche-projet__etiquette">Le point de départ</span>
          <p className="gna-fiche-projet__texte">{projet.depart}</p>
        </div>

        <div {...par()}>
          <div className="gna-fiche-projet__filet" />
          <span className="gna-fiche-projet__etiquette">Ce que nous avons construit</span>
          <p className="gna-fiche-projet__texte">{projet.construit}</p>
        </div>

        <div {...par()}>
          <div className="gna-fiche-projet__filet" />
          <span className="gna-fiche-projet__etiquette">Les services</span>
          <ul className="gna-fiche-projet__services">
            {projet.pieces.map(({ piece, note }) => (
              <li key={piece} className="gna-fiche-projet__service">
                <strong>{PIECE_PAR_ID[piece].libelle}</strong> — {note}
              </li>
            ))}
          </ul>
        </div>

        <div {...par()}>
          <div className="gna-fiche-projet__filet" />
          <span className="gna-fiche-projet__etiquette">Ce que ça a changé</span>
          {projet.resultats.length ? (
            <>
              <dl className="gna-fiche-projet__chiffres">
                {projet.resultats.map(({ valeur, legende }) => (
                  <div key={legende} className="gna-fiche-projet__chiffre">
                    <dt className="gna-fiche-projet__valeur">{valeur}</dt>
                    <dd className="gna-fiche-projet__legende">{legende}</dd>
                  </div>
                ))}
              </dl>
              {/* Le drapeau de la page ne passe pas le voile : ici, sous les
                  chiffres eux-mêmes, tant que les projets sont inventés. */}
              {PROVISOIRE && (
                <p className="gna-fiche-projet__attente">Exemple — chiffres fictifs, à titre d’illustration.</p>
              )}
            </>
          ) : (
            <p className="gna-fiche-projet__attente">Résultats à venir.</p>
          )}
        </div>

        <div {...par()}>
          <div className="gna-fiche-projet__filet" />
          <span className="gna-fiche-projet__etiquette">En bref</span>
          <dl className="gna-fiche-projet__bref">
            <dt>Secteur</dt>
            <dd>{projet.secteur}</dd>
            <dt>Région</dt>
            <dd>{projet.region}</dd>
            <dt>Année</dt>
            <dd>{projet.annee}</dd>
            <dt>Durée</dt>
            <dd>{projet.duree}</dd>
            <dt>Équipe</dt>
            <dd>
              {projet.equipe} {projet.equipe > 1 ? 'personnes' : 'personne'}
            </dd>
          </dl>
          <a className="gna-fiche-projet__appel" href="/contact">
            Un projet du genre en tête&nbsp;? Parlons-en.
          </a>
        </div>
      </div>
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   Le panneau
   ──────────────────────────────────────────────────────────────────────── */

type Props = {
  projet: Projet;
  /** La liste visible — filtre appliqué — dans laquelle on navigue. */
  liste: Projet[];
  /** Vrai à l'ouverture (le panneau glisse, le texte attend) ; faux sur ←/→. */
  premier: boolean;
  /** Faux au lien profond : le panneau est simplement là, sans glissement. */
  glisser: boolean;
  onFermer: () => void;
  onAller: (slug: string) => void;
};

export default function FicheProjet({ projet, liste, premier, glisser, onFermer, onAller }: Props) {
  const reduit = useReducedMotion();
  // Vrai tant que le panneau est là ; faux le temps de sa sortie — voir l'en-tête.
  const present = useIsPresent();
  const fermerRef = useRef<HTMLButtonElement>(null);
  const panneauRef = useRef<HTMLDivElement>(null);

  const index = liste.findIndex((p) => p.slug === projet.slug);
  const seul = liste.length < 2;
  const precedent = liste[(index - 1 + liste.length) % liste.length];
  const suivant = liste[(index + 1) % liste.length];

  // Échap ferme ; les flèches passent d'un projet à l'autre. La page ne défile
  // pas derrière — sinon le fond bouge sous le panneau au moindre coup de
  // molette, et on ne retrouve plus la tuile en refermant.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      // Un panneau qui sort n'écoute plus ; les raccourcis à modificateur
      // (Alt+← est le Retour du navigateur) ne sont pas à nous ; et le menu,
      // s'il est ouvert par-dessus, a la main.
      if (!present || e.altKey || e.ctrlKey || e.metaKey) return;
      if (document.querySelector('.gna-menu[data-ouvert="true"]')) return;
      if (e.key === 'Escape') onFermer();
      if (seul) return;
      if (e.key === 'ArrowRight') onAller(suivant.slug);
      if (e.key === 'ArrowLeft') onAller(precedent.slug);
    };
    document.addEventListener('keydown', surTouche);
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', surTouche);
      document.body.style.overflow = avant;
    };
  }, [present, onFermer, onAller, seul, suivant, precedent]);

  // Le focus entre avec le panneau, sur « Fermer » — à chaque présence, pas
  // seulement au montage (cf. l'en-tête : un panneau ressuscité en pleine
  // sortie n'est pas remonté).
  useEffect(() => {
    if (present) fermerRef.current?.focus({ preventScroll: true });
  }, [present]);

  // Le panneau remonte en tête quand on passe au projet suivant : sans ça, on
  // arrive au milieu du récit d'après.
  useEffect(() => {
    panneauRef.current?.scrollTo({ top: 0 });
  }, [projet.slug]);

  // Le piège : Tab en bout de panneau reboucle. aria-modal le promet.
  const pieger = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !panneauRef.current) return;
    const cibles = Array.from(panneauRef.current.querySelectorAll<HTMLElement>(FOCALISABLES));
    if (!cibles.length) return;
    const premierEl = cibles[0];
    const dernierEl = cibles[cibles.length - 1];
    if (e.shiftKey && document.activeElement === premierEl) {
      e.preventDefault();
      dernierEl.focus();
    } else if (!e.shiftKey && document.activeElement === dernierEl) {
      e.preventDefault();
      premierEl.focus();
    }
  };

  const glissement = { duration: reduit ? 0 : 0.55, ease: [0.23, 1, 0.32, 1] as [number, number, number, number] };

  return (
    <>
      <style>{CSS}</style>

      <motion.button
        type="button"
        className="gna-fiche-projet__fond"
        aria-label="Fermer la fiche"
        onClick={onFermer}
        initial={glisser ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduit ? 0 : 0.3 }}
      />

      <motion.div
        ref={panneauRef}
        className="gna-fiche-projet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gna-fiche-projet-titre"
        initial={glisser ? { x: '100%' } : false}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={glissement}
        onKeyDown={pieger}
      >
        <div className="gna-fiche-projet__barre">
          <button ref={fermerRef} type="button" className="gna-fiche-projet__fermer" onClick={onFermer}>
            Fermer <span aria-hidden="true">✕</span>
          </button>
          <span className="gna-fiche-projet__compte">
            {index + 1} / {liste.length}
          </span>
        </div>

        {/* La clé remonte plaque et récit d'un bloc : l'assemblage et la
            révélation se rejouent, sans avance sur ←/→. */}
        <Corps
          key={projet.slug}
          projet={projet}
          depart={premier && glisser && !reduit ? 300 : 0}
          focaliserTitre={!premier}
        />

        {!seul && (
          <div className="gna-fiche-projet__nav">
            <div className="gna-fiche-projet__pieds">
              <button type="button" className="gna-fiche-projet__pas" onClick={() => onAller(precedent.slug)}>
                ← Étape {numero(precedent)}
                <small>{precedent.titre}</small>
              </button>
              <button
                type="button"
                className="gna-fiche-projet__pas is-suivant"
                onClick={() => onAller(suivant.slug)}
              >
                Étape {numero(suivant)} →<small>{suivant.titre}</small>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </>
  );
}

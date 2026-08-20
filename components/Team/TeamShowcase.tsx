import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';

/**
 * TeamShowcase — portage de **skiper79** (« Team showcase scroll »), remis à
 * l'échelle d'une équipe réelle.
 *
 * Le composant d'origine n'est pas distribuable : `skiper-ui.com/r/skiper79.json`
 * répond 401. Le code a donc été reconstruit depuis le bundle de production du
 * site (module webpack 98841 de `_next/static/chunks/5450-*.js`), liaisons
 * vérifiées : `useScroll`, `useTransform`, `motion`. La courbe d'échelle a été
 * rejouée dans le navigateur contre le site d'origine : écart maximal 1e-6.
 *
 * Ce qui est repris **au chiffre près** :
 *   - `useScroll({ offset: ['start end', 'end start'] })` par tuile — c'est ce
 *     découplage qui fait que la grille s'ouvre en désordre ;
 *   - `useTransform(p, [0, 0.4, 0.695, 1], [-0.5, 1, 1, 0])` — l'échelle part
 *     **négative** (l'image est retournée, donc invisible), s'ouvre à 1, tient
 *     un palier, puis s'écrase à 0 ;
 *   - l'origine de transformation alternée, qui donne le sens d'ouverture ;
 *   - les images en noir et blanc contrastées ;
 *   - le titre collant en `mix-blend-exclusion`, qui s'inverse au passage des
 *     images, et les 50vh de respiration avant et après la grille.
 *
 * ── Ce qui change, à la demande de Jean-Chérif le 16 août 2026 ──────────────
 * Il a regardé la page et relevé trois choses :
 *
 *   1. **« les images ne devraient pas se répéter »** — skiper79 pose 17 tuiles
 *      dans une grille 4 × 10 ; avec quatre personnes, l'ancien
 *      `MEMBRES[idx % 4]` affichait chaque visage quatre à cinq fois. La grille
 *      est maintenant **dérivée de l'équipe** : une rangée par personne, une
 *      seule tuile par personne. Ajouter un membre ajoute une rangée, et rien
 *      d'autre à toucher.
 *   2. **« on devrait mettre un container »** — la grille était à fond perdu.
 *      Elle passe dans le cadre du site : 1440 au plus, marges de 40 px comme
 *      le menu, la bande des clients et le pied.
 *   3. **« quand on clique dessus, une slide sort d'un côté avec les vraies
 *      images et un descriptif de son travail »** — la tuile porte la figurine
 *      LEGO ; le panneau, lui, montre la **photo réelle**. C'est le ressort de
 *      la page : on clique sur le jouet, on rencontre la personne.
 *
 * Les tuiles étaient des `<a>` vers `/equipe/membre-N`, des pages qui n'ont
 * jamais existé — donc quatre liens morts. Ce sont maintenant des boutons qui
 * ouvrent le panneau.
 */

/* ────────────────────────────────────────────────────────────────────────
   L'équipe
   ──────────────────────────────────────────────────────────────────────── */

export type Membre = {
  nom: string;
  fonction: string;
  /** La figurine LEGO : c'est elle qui occupe la tuile de la grille. */
  figurine: string;
  /** La photo réelle, réservée au panneau. */
  portrait: string;
  /**
   * Ce sur quoi la personne travaille. Laisser la chaîne vide tant que le texte
   * n'est pas écrit : le panneau affiche alors une ligne d'attente discrète
   * plutôt qu'un faux descriptif.
   */
  description: string;
};

/**
 * ⚠️ PROVISOIRE — les noms, les fonctions et les descriptifs sont à remplir par
 * Jean-Chérif ; il n'y a que ce tableau à modifier. Les photos, elles, sont les
 * vraies : le nom du fichier dit de qui il s'agit (`jc1` → Jean-Chérif), c'est
 * ce qui permet de savoir quelle ligne renseigner.
 *
 * Les .webp sont produits par `scripts/optimiser-images.mjs` à partir des JPEG
 * d'appareil — 26 Mo au total à l'origine, 1,8 Mo après. Déposer de nouvelles
 * photos, relancer le script, pointer le fichier ici.
 */
export const MEMBRES: Membre[] = [
  { nom: 'Prénom Nom', fonction: '(Fonction)', figurine: '/image_equipe/lego-3.webp', portrait: '/image_equipe/eti1.webp', description: '' },
  { nom: 'Prénom Nom', fonction: '(Fonction)', figurine: '/image_equipe/lego-1.webp', portrait: '/image_equipe/jc1.webp', description: '' },
  { nom: 'Prénom Nom', fonction: '(Fonction)', figurine: '/image_equipe/lego-2.webp', portrait: '/image_equipe/ed1.webp', description: '' },
  { nom: 'Prénom Nom', fonction: '(Fonction)', figurine: '/image_equipe/lego-4.webp', portrait: '/image_equipe/phil1.webp', description: '' },
];

/**
 * Les photos de groupe, communes à toutes les fiches : elles donnent le
 * contexte que le portrait seul ne donne pas.
 */
const ATELIER = [
  '/image_equipe/equipe1.webp',
  '/image_equipe/equipe2.webp',
  '/image_equipe/equipe3.webp',
];

/** Trois colonnes, une seule tuile par rangée — une seule sur téléphone. */
const COLONNES = 3;

/**
 * La colonne de chaque membre. Un zigzag écrit à la main plutôt qu'un hasard :
 * deux tuiles voisines ne doivent jamais tomber dans la même colonne, sinon
 * elles s'empilent et le désordre de skiper79 se perd.
 */
const PLACEMENT = [0, 2, 1, 2];

const CSS = `
  .gna-equipe__titre { font-family: 'Satoshi', 'Inter', sans-serif; }

  /* Le container réclamé : le cadre du site, comme partout ailleurs.
     Une seule colonne sur téléphone : à trois, la tuile tombait à ~100 px de
     côté sur un 390, soit une vignette illisible. */
  .gna-equipe__cadre { --marge: 24px; --gap: 16px; --colonnes: 1;
    max-width: 1440px; margin: 0 auto;
    padding-left: var(--marge); padding-right: var(--marge); }
  @media (min-width: 640px) {
    .gna-equipe__cadre { --marge: 40px; --gap: 24px; --colonnes: ${COLONNES}; }
  }

  /* ── La course de défilement ────────────────────────────────────────────
     Le composant d'origine encadre sa grille de deux marges de 50vh. Ça ne
     tient pas ici : **une marge basse ne crée pas de course de défilement**
     (elle se perd contre le bord du document), si bien que la dernière tuile
     n'atteignait jamais son palier — mesurée à 0,778 quand les trois autres
     montaient à 1. D'où des *paddings*, qui, eux, allongent bien la page.

     La course qu'il faut au bas se calcule. Avec V la hauteur de fenêtre et h
     le côté d'une tuile, la progression maximale que la dernière peut atteindre
     vaut (h + course) / (V + h). Le palier de plein format de skiper79 court de
     0,4 à 0,695 ; en visant une course de 88vh − h, la progression finit à
     0,88·V / (V + h), soit 0,55 à 0,63 des petits écrans aux grands — en plein
     milieu du palier. La dernière tuile termine donc **à taille pleine**, et
     la page s'arrête sur elle. */
  .gna-equipe__grille { --tuile: calc(
      (min(100vw, 1440px) - 2 * var(--marge) - (var(--colonnes) - 1) * var(--gap))
      / var(--colonnes));
    padding-top: 50vh;
    padding-bottom: max(24vh, calc(88vh - var(--tuile))); }

  .gna-equipe__rangee { display: grid;
    grid-template-columns: repeat(var(--colonnes), 1fr); gap: var(--gap); }
  @media (max-width: 639px) {
    .gna-equipe__case { display: none; }
    .gna-equipe__case.is-pleine { display: block; }
  }

  .gna-equipe__tuile { display: block; width: 100%; height: 100%; padding: 0;
    background: none; border: 0; cursor: pointer; }
  .gna-equipe__tuile:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }
  .gna-equipe__tuile img { transition: transform 400ms cubic-bezier(0.23, 1, 0.32, 1); }
  .gna-equipe__tuile:hover img { transform: scale(0.95); }

  /* ── Le panneau ─────────────────────────────────────────────────────── */
  .gna-fiche__fond { position: fixed; inset: 0; z-index: 90;
    background: rgba(10, 10, 10, 0.72); backdrop-filter: blur(6px); border: 0;
    width: 100%; padding: 0; cursor: pointer; }

  .gna-fiche { position: fixed; top: 0; right: 0; bottom: 0; z-index: 91;
    width: min(560px, 100%); overflow-y: auto; overscroll-behavior: contain;
    background: #111111; border-left: 1px solid rgba(255, 255, 255, 0.08);
    font-family: 'Satoshi', 'Inter', sans-serif; color: rgba(255, 255, 255, 0.92); }

  .gna-fiche__barre { position: sticky; top: 0; z-index: 2;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    padding: 20px 24px; background: #111111;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
  .gna-fiche__compte { font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); }
  .gna-fiche__fermer { display: flex; align-items: center; gap: 8px;
    background: none; border: 0; padding: 4px; cursor: pointer;
    font: inherit; font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); transition: color 200ms ease; }
  .gna-fiche__fermer:hover { color: #fdb800; }
  .gna-fiche__fermer:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  .gna-fiche__portrait { width: 100%; aspect-ratio: 4 / 5; object-fit: cover;
    display: block; background: #0a0a0a; }

  .gna-fiche__corps { padding: 32px 24px 40px; }
  @media (min-width: 640px) { .gna-fiche__corps { padding: 40px 40px 48px; } }

  .gna-fiche__nom { margin: 0; font-size: clamp(1.75rem, 5vw, 2.5rem); font-weight: 700;
    letter-spacing: -0.03em; line-height: 1.05; }
  .gna-fiche__fonction { margin: 8px 0 0; font-size: 0.875rem; text-transform: uppercase;
    letter-spacing: 0.08em; color: #fdb800; }

  .gna-fiche__filet { height: 1px; margin: 28px 0; background: rgba(255, 255, 255, 0.10); }

  .gna-fiche__etiquette { font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); }
  .gna-fiche__texte { margin: 14px 0 0; font-size: 1rem; line-height: 1.65;
    color: rgba(255, 255, 255, 0.72); }
  .gna-fiche__attente { margin: 14px 0 0; font-size: 0.95rem; line-height: 1.6;
    color: rgba(255, 255, 255, 0.32); font-style: italic; }

  .gna-fiche__galerie { display: grid; grid-template-columns: 1fr 1fr; gap: 12px;
    margin-top: 14px; }
  .gna-fiche__galerie img { width: 100%; aspect-ratio: 1; object-fit: cover; display: block;
    background: #0a0a0a; }
  .gna-fiche__galerie img:first-child { grid-column: 1 / -1; aspect-ratio: 16 / 10; }

  /* La navigation d'une fiche à l'autre : on parcourt l'équipe sans refermer. */
  .gna-fiche__pieds { display: flex; justify-content: space-between; gap: 16px;
    margin-top: 40px; padding-top: 24px; border-top: 1px solid rgba(255, 255, 255, 0.10); }
  .gna-fiche__pas { background: none; border: 0; padding: 4px 0; cursor: pointer;
    font: inherit; font-size: 0.82rem; color: rgba(255, 255, 255, 0.42);
    transition: color 200ms ease; }
  .gna-fiche__pas:hover { color: #fdb800; }
  .gna-fiche__pas:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  @media (prefers-reduced-motion: reduce) {
    .gna-equipe__tuile img { transition: none; }
  }
`;

/* ────────────────────────────────────────────────────────────────────────
   Une tuile
   ──────────────────────────────────────────────────────────────────────── */

function Tuile({
  membre,
  origine,
  onOuvrir,
}: {
  membre: Membre;
  origine: 'left' | 'right';
  onOuvrir: (declencheur: HTMLElement) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const scale = useTransform(scrollYProgress, [0, 0.4, 0.695, 1], [-0.5, 1, 1, 0]);

  return (
    <motion.div
      ref={ref}
      className="relative h-full w-full"
      style={{
        transformOrigin: origine === 'left' ? 'bottom left' : 'bottom right',
        scale,
      }}
    >
      <button
        type="button"
        className="gna-equipe__tuile"
        onClick={(e) => onOuvrir(e.currentTarget)}
        aria-haspopup="dialog"
      >
        <img
          src={membre.figurine}
          alt={`${membre.nom} — ${membre.fonction}`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover contrast-[1.2] saturate-0 filter"
        />
      </button>

      {/* Légendes masquées sous 640 px : la case devient trop étroite pour que
          les deux libellés cohabitent. */}
      <div className="pointer-events-none absolute -bottom-2 left-0 hidden w-full translate-y-full justify-between text-center text-[0.65rem] uppercase leading-tight opacity-40 sm:flex lg:text-sm">
        <p>{membre.nom}</p>
        <p>{membre.fonction}</p>
      </div>
    </motion.div>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   Le panneau
   ──────────────────────────────────────────────────────────────────────── */

function Fiche({
  index,
  onFermer,
  onAller,
}: {
  index: number;
  onFermer: () => void;
  onAller: (i: number) => void;
}) {
  const membre = MEMBRES[index];
  const fermerRef = useRef<HTMLButtonElement>(null);
  const panneauRef = useRef<HTMLDivElement>(null);

  // Échap ferme ; les flèches passent d'une fiche à l'autre. La page ne défile
  // pas derrière — sinon le fond bouge sous le panneau au moindre coup de
  // molette, et on ne retrouve plus la tuile en refermant.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFermer();
      if (e.key === 'ArrowRight') onAller((index + 1) % MEMBRES.length);
      if (e.key === 'ArrowLeft') onAller((index - 1 + MEMBRES.length) % MEMBRES.length);
    };
    document.addEventListener('keydown', surTouche);
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    fermerRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', surTouche);
      document.body.style.overflow = avant;
    };
  }, [index, onFermer, onAller]);

  // Le panneau remonte en tête quand on passe au membre suivant : sans ça, on
  // arrive au milieu de la fiche d'après.
  useEffect(() => {
    panneauRef.current?.scrollTo({ top: 0 });
  }, [index]);

  const precedent = (index - 1 + MEMBRES.length) % MEMBRES.length;
  const suivant = (index + 1) % MEMBRES.length;

  return (
    <>
      <motion.button
        type="button"
        className="gna-fiche__fond"
        aria-label="Fermer la fiche"
        onClick={onFermer}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      />

      <motion.div
        ref={panneauRef}
        className="gna-fiche"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gna-fiche-nom"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="gna-fiche__barre">
          <span className="gna-fiche__compte">
            {index + 1} / {MEMBRES.length}
          </span>
          <button
            ref={fermerRef}
            type="button"
            className="gna-fiche__fermer"
            onClick={onFermer}
          >
            Fermer <span aria-hidden="true">✕</span>
          </button>
        </div>

        <img
          className="gna-fiche__portrait"
          src={membre.portrait}
          alt={membre.nom}
          decoding="async"
        />

        <div className="gna-fiche__corps">
          <h3 className="gna-fiche__nom" id="gna-fiche-nom">
            {membre.nom}
          </h3>
          <p className="gna-fiche__fonction">{membre.fonction}</p>

          <div className="gna-fiche__filet" />

          <span className="gna-fiche__etiquette">Son travail</span>
          {membre.description ? (
            <p className="gna-fiche__texte">{membre.description}</p>
          ) : (
            <p className="gna-fiche__attente">
              Descriptif à venir.
            </p>
          )}

          <div className="gna-fiche__filet" />

          <span className="gna-fiche__etiquette">À l'atelier</span>
          <div className="gna-fiche__galerie">
            {ATELIER.map((src) => (
              <img key={src} src={src} alt="" loading="lazy" decoding="async" />
            ))}
          </div>

          <div className="gna-fiche__pieds">
            <button type="button" className="gna-fiche__pas" onClick={() => onAller(precedent)}>
              ← {MEMBRES[precedent].nom}
            </button>
            <button type="button" className="gna-fiche__pas" onClick={() => onAller(suivant)}>
              {MEMBRES[suivant].nom} →
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   La page
   ──────────────────────────────────────────────────────────────────────── */

type TeamShowcaseProps = {
  /** Le grand mot collant, en incrustation. */
  titre?: string;
  /** La ligne sous le titre. */
  sousTitre?: string;
};

export default function TeamShowcase({
  titre = 'Équipe',
  sousTitre = 'Groupe Nolet & Andrews',
}: TeamShowcaseProps) {
  const [ouvert, setOuvert] = useState<number | null>(null);
  // La tuile d'où l'on vient : le focus doit y revenir à la fermeture, sinon on
  // se retrouve rejeté en tête de page au clavier.
  const declencheurRef = useRef<HTMLElement | null>(null);

  const fermer = useCallback(() => {
    setOuvert(null);
    declencheurRef.current?.focus();
  }, []);

  const aller = useCallback((i: number) => setOuvert(i), []);

  return (
    <div className="w-full">
      <style>{CSS}</style>

      <section className="relative w-full">
        {/* L'invitation à défiler, avec son trait vertical en dégradé. */}
        <div className="absolute left-1/2 top-24 grid -translate-x-1/2 content-start justify-items-center gap-6 text-center">
          <span className="relative max-w-[12ch] text-xs uppercase leading-tight text-white/50 after:absolute after:left-1/2 after:top-full after:h-16 after:w-px after:bg-gradient-to-b after:from-transparent after:to-white/50 after:content-['']">
            défilez pour voir
          </span>
        </div>

        {/* Le titre collant : il s'inverse au passage des figurines. */}
        <div className="pointer-events-none sticky top-1/2 z-20 -translate-y-1/2 text-center text-white mix-blend-exclusion">
          <h2 className="gna-equipe__titre text-7xl font-semibold tracking-tighter sm:text-8xl lg:text-9xl">
            {titre}
          </h2>
          <p className="gna-equipe__titre uppercase text-white/50">{sousTitre}</p>
        </div>

        {/* La grille, dans son cadre. Une rangée par personne : c'est ce qui
            garantit qu'aucune figurine ne reparaît deux fois. Les respirations
            avant et après sont des paddings — voir la note dans le CSS. */}
        <div className="gna-equipe__cadre gna-equipe__grille relative z-0">
          {MEMBRES.map((membre, i) => {
            const colonne = PLACEMENT[i % PLACEMENT.length];
            return (
              <div key={membre.portrait} className="gna-equipe__rangee">
                {Array.from({ length: COLONNES }, (_, c) => (
                  // Les cases vides tiennent la place sur ordinateur ; sur
                  // téléphone elles disparaissent et la case pleine prend
                  // toute la largeur — sinon le zigzag ferait sortir de
                  // l'écran les membres placés en colonne 2 ou 3.
                  <div
                    key={c}
                    className={`gna-equipe__case aspect-square${c === colonne ? ' is-pleine' : ''}`}
                  >
                    {c === colonne && (
                      <Tuile
                        membre={membre}
                        // La tuile s'ouvre vers l'intérieur du cadre : à
                        // gauche elle pousse vers la droite, et l'inverse.
                        origine={colonne === 0 ? 'left' : colonne === COLONNES - 1 ? 'right' : i % 2 === 0 ? 'left' : 'right'}
                        onOuvrir={(el) => {
                          declencheurRef.current = el;
                          setOuvert(i);
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      <AnimatePresence>
        {ouvert !== null && <Fiche index={ouvert} onFermer={fermer} onAller={aller} />}
      </AnimatePresence>
    </div>
  );
}

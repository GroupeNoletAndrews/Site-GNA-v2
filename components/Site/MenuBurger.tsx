import React, { useEffect, useId, useRef, useState } from 'react';
import GnaMark from '../Brand/GnaMark';
import BandeauConfiance from './BandeauConfiance';
import { useI18n } from '../../contexts/I18nContext';

/**
 * MenuBurger — le hamburger et son menu plein écran, repris de pointlaz.com.
 *
 * Les timings ne sont pas approximés : ils viennent de la définition Webflow
 * IX2 du site, extraite telle quelle (listes d'actions `a-13 navbar button -
 * open`, `a-15 Mega menu Open`, `a-38/a-39` pour la fermeture).
 *
 *   Bouton, à l'ouverture — les deux traits se rejoignent, puis pivotent :
 *     0 → 200 ms    translateY ±750 % → 0        easeInOut
 *     350 → 700 ms  rotate ∓45°                  easeInOut
 *
 *   Panneau, à l'ouverture :
 *     0 → 1250 ms   hauteur 0 % → 100 %          inOutQuint
 *     1000 → 1500   opacité du contenu 0 → 1
 *     1000 → 2500   traits scaleX 0 → 1          outQuint
 *
 *   Fermeture :
 *     0 → 500 ms    opacité du contenu → 0
 *     0 → 750 ms    traits scaleX → 0            outQuint
 *     500 → 1500    hauteur 100 % → 0 %          inOutQuint
 *     bouton : rotation → 0 (350 ms), puis les traits s'écartent (200 ms)
 *
 * Le seul écart assumé avec pointlaz : leurs entrées paraissent toutes
 * ensemble, alors que Jean-Chérif a demandé « les lignes qui apparaissent au fur
 * et à mesure ». Chaque ligne est donc décalée de `PAS_MS` sur la suivante.
 *
 * ── La composition ────────────────────────────────────────────────────────
 * Relevée au pixel dans leur méga-menu ouvert à 1440. Une première version
 * plaçait une immense liste de navigation sur toute la largeur : Jean-Chérif
 * l'a renvoyée — « ça ne ressemble pas au layout pointlaz ». Chez eux la
 * navigation est **petite et à droite** ; c'est une accroche commerciale qui
 * occupe le grand format. C'est cette répartition qui fait leur menu.
 *
 *   marges latérales    40 px, contenu bord à bord (24 px sous 640)
 *   barre du haut       128 px, la marque à gauche, la croix à droite
 *   filet horizontal    à 128, de marge à marge — il ouvre la grille
 *   règle verticale     à 2/3 du contenu, sur toute la hauteur du corps
 *   colonne de gauche   l'accroche, 64 px, deux lignes, la seconde en couleur
 *   colonne de droite   40 px après la règle : l'enseigne, puis la navigation
 *                       en capitales de 14 px espacées de 37 px, puis le légal
 *                       et la langue
 *   filet horizontal    qui ferme le corps
 *   pied                129 px : la bande des clients (`BandeauConfiance`)
 *
 * Deux points comptent autant que les mesures : la croix tombe exactement sur
 * le bord droit de la grille, et le corps ne remplit pas toute la hauteur —
 * c'est le vide sous la navigation qui fait tenir l'ensemble.
 *
 * Charte : encre et blanc. L'or ne sert qu'à la seconde ligne de l'accroche et
 * au survol — là où pointlaz met son orange.
 */

/** Décalage d'une entrée à la suivante, en ms. */
const PAS_MS = 90;

/** Les courbes de Webflow, converties en cubic-bézier. */
const INOUT_QUINT = 'cubic-bezier(0.86, 0, 0.07, 1)';
const OUT_QUINT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_IN_OUT = 'cubic-bezier(0.42, 0, 0.58, 1)';

type Entree = { libelle: string; href: string; theme: string };

/**
 * Les entrées du menu. `theme` ne s'affiche plus depuis que le menu a repris la
 * composition de pointlaz, et n'est plus lu nulle part : les deux consommateurs
 * d'`ENTREES` — ce fichier et `PiedDePage` — ne prennent que `libelle` et
 * `href`.
 *
 * ⚠️ Les étiquettes des blocs cliquables du hero 3D ne viennent pas d'ici mais
 * de `BLOCS`, un tableau distinct dans `components/Home/VoxelHero.tsx`. Les deux
 * listes se recopient : changer la navigation demande de passer aux deux
 * endroits.
 */
export const ENTREES: Entree[] = [
  { libelle: 'Accueil', href: '/accueil', theme: 'Le point de départ' },
  { libelle: 'Nos projets', href: '/projets', theme: 'Ce que nous avons livré' },
  { libelle: 'Notre équipe', href: '/equipe', theme: 'Les gens derrière' },
  { libelle: 'Qui sommes-nous', href: '/qui-sommes-nous', theme: 'La maison' },
  { libelle: 'Carrières', href: '/carrieres', theme: 'Envoyez-nous votre CV' },
  { libelle: 'Contact', href: '/contact', theme: 'Parlons-en' },
];

/**
 * Le légal, sous la navigation et en retrait — comme le pied de landonorris.com
 * où « Privacy Policy » vit à l'écart des pages du site. Les mêmes liens sont
 * repris dans `PiedDePage`, c'est la source unique.
 */
export const LEGAL: { libelle: string; href: string }[] = [
  { libelle: 'Politique de confidentialité', href: '/politique-confidentialite' },
];

/**
 * L'accroche de la colonne de gauche. ⚠️ Texte à valider par Jean-Chérif : chez
 * pointlaz c'est « Ready to learn more? / Let's schedule a demo », leur appel à
 * l'action commercial. La seconde ligne prend l'or, comme leur seconde ligne
 * prend l'orange.
 */
const ACCROCHE = { ligne1: 'Un projet en tête ?', ligne2: 'Parlons-en.', href: '/contact' };

const CSS = `
  /* ── Le bouton ──────────────────────────────────────────────────────── */
  /* 64 × 64 et des traits de 64 px de large : les mesures de pointlaz, au pixel.
     Chez eux le trait est un border-bottom de 1 px sur une boîte de hauteur
     nulle ; le résultat à l'écran est identique. */
  /* La hauteur de la barre du haut. 128 px chez pointlaz, mais elle se resserre
     sur les écrans bas : sans ça, un portable en 720 fait déborder le corps. */
  .gna-menu, .gna-burger { --gna-barre: clamp(80px, 14vh, 128px); }

  /* Le bouton est calé sur la grille du panneau : son bord droit est le bord
     droit du contenu, et son centre le centre de la barre du haut. */
  .gna-burger { position: fixed; z-index: 120; top: calc(var(--gna-barre) / 2 - 32px);
    right: 24px;
    width: 64px; height: 64px; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 0;
    background: none; border: 0; padding: 0; cursor: pointer;
    color: rgba(255, 255, 255, 0.88); transition: color 200ms ease; }
  @media (min-width: 640px) { .gna-burger { right: 40px; } }
  /* Chez pointlaz le survol vire à l'orange de leur charte ; ici à notre or. */
  .gna-burger:hover { color: #fdb800; }

  .gna-burger__trait { position: absolute; left: 0; width: 64px; height: 1px;
    background: currentColor;
    transition: transform 200ms ${EASE_IN_OUT} 350ms; }
  /* Au repos, les deux traits sont écartés de ±7,5 px — la mesure de pointlaz. */
  .gna-burger__trait.is-haut { transform: translateY(-7.5px) rotate(0deg); }
  .gna-burger__trait.is-bas { transform: translateY(7.5px) rotate(0deg); }

  /* Ouvert : ils se rejoignent (200 ms), puis pivotent (350 ms à partir de 350 ms). */
  .gna-burger[data-ouvert="true"] .gna-burger__trait {
    transition: transform 200ms ${EASE_IN_OUT} 0ms, rotate 350ms ${EASE_IN_OUT} 350ms; }
  .gna-burger[data-ouvert="true"] .gna-burger__trait.is-haut { transform: translateY(0); rotate: -45deg; }
  .gna-burger[data-ouvert="true"] .gna-burger__trait.is-bas { transform: translateY(0); rotate: 45deg; }
  .gna-burger[data-ouvert="false"] .gna-burger__trait { rotate: 0deg;
    transition: rotate 350ms ${EASE_IN_OUT} 0ms, transform 200ms ${EASE_IN_OUT} 350ms; }

  .gna-burger:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; border-radius: 8px; }

  /* ── Le panneau ─────────────────────────────────────────────────────── */
  .gna-menu { position: fixed; inset: 0; z-index: 110; display: flex;
    flex-direction: column; overflow: hidden; }
  .gna-menu[data-ouvert="false"] { pointer-events: none; }

  /* Le voile qui se déroule depuis le haut. */
  .gna-menu__voile { position: absolute; top: 0; left: 0; width: 100%; height: 0%;
    background: #0a0a0a; transition: height 1250ms ${INOUT_QUINT} 0ms; }
  .gna-menu[data-ouvert="true"] .gna-menu__voile { height: 100%; }
  .gna-menu[data-ouvert="false"] .gna-menu__voile { transition: height 1000ms ${INOUT_QUINT} 500ms; }

  /* La grille de pointlaz : marges de 40 px, contenu bord à bord, et trois
     bandes empilées — barre, corps, pied. */
  .gna-menu__contenu { position: relative; z-index: 1; width: 100%; height: 100%;
    display: flex; flex-direction: column; padding: 0 24px;
    font-family: 'Satoshi', 'Inter', sans-serif; }
  @media (min-width: 640px) { .gna-menu__contenu { padding: 0 40px; } }

  /* ── La barre du haut : la marque à gauche, la croix (le bouton) à droite ── */
  .gna-menu__barre { flex: none; height: var(--gna-barre); display: flex; align-items: center; }
  .gna-menu__mark { width: 108px; color: rgba(255, 255, 255, 0.92);
    opacity: 0; transition: opacity 500ms linear 1000ms; }
  @media (min-width: 640px) { .gna-menu__mark { width: 132px; } }
  .gna-menu[data-ouvert="true"] .gna-menu__mark { opacity: 1; }
  .gna-menu[data-ouvert="false"] .gna-menu__mark { transition: opacity 400ms linear 0ms; }

  /* ── Le corps ───────────────────────────────────────────────────────── */
  /* min-height 0 : sinon un flex-item refuse de rétrécir sous son contenu et
     le pied sort de l'écran sur les hauteurs serrées. */
  /* La barre de défilement est masquée : elle n'apparaît qu'aux hauteurs
     extrêmes, où elle couperait la règle verticale et les filets. */
  .gna-menu__corps { position: relative; flex: 1 1 auto; min-height: 0;
    overflow-y: auto; overflow-x: hidden; scrollbar-width: none; }
  .gna-menu__corps::-webkit-scrollbar { display: none; }

  /* La règle verticale de pointlaz, aux deux tiers du contenu. Elle se trace
     du haut vers le bas, en même temps que la première entrée. */
  .gna-menu__regle { position: absolute; top: 0; bottom: 0; left: 66.7%; width: 1px;
    background: rgba(255, 255, 255, 0.18); transform: scaleY(0); transform-origin: top center;
    transition: transform 1500ms ${OUT_QUINT} 1000ms; }
  .gna-menu[data-ouvert="true"] .gna-menu__regle { transform: scaleY(1); }
  .gna-menu[data-ouvert="false"] .gna-menu__regle { transition: transform 750ms ${OUT_QUINT} 0ms; }
  @media (max-width: 899px) { .gna-menu__regle { display: none; } }

  /* Le corps se partage en deux, comme le leur : l'accroche sur les deux
     tiers, tout le reste dans le dernier tiers. */
  .gna-menu__colonnes { display: grid; grid-template-columns: 66.7% 1fr;
    height: 100%; padding-top: 40px; }
  @media (max-width: 899px) { .gna-menu__colonnes { grid-template-columns: 1fr; padding-top: 28px; } }

  /* Le trait : il se déroule depuis la gauche, décalé d'une ligne à l'autre. */
  .gna-menu__trait { display: block; flex: none; height: 1px; width: 100%;
    background: rgba(255, 255, 255, 0.18); transform: scaleX(0); transform-origin: left center;
    transition: transform 1500ms ${OUT_QUINT} calc(1000ms + var(--i) * ${PAS_MS}ms); }
  .gna-menu[data-ouvert="true"] .gna-menu__trait { transform: scaleX(1); }
  .gna-menu[data-ouvert="false"] .gna-menu__trait {
    transition: transform 750ms ${OUT_QUINT} 0ms; }

  /* ── La colonne de gauche : l'accroche ──────────────────────────────── */
  /* 64 px chez eux à 1440. Bridée aussi par la hauteur, pour les portables. */
  .gna-menu__accroche { display: block; max-width: 15ch; text-decoration: none;
    font-size: clamp(1.9rem, min(4.6vw, 7.4vh), 4rem); font-weight: 700;
    letter-spacing: -0.03em; line-height: 1.02;
    color: rgba(255, 255, 255, 0.92);
    opacity: 0; transform: translateY(14px);
    transition: opacity 500ms linear 1000ms,
                transform 700ms ${OUT_QUINT} 1000ms; }
  .gna-menu[data-ouvert="true"] .gna-menu__accroche { opacity: 1; transform: translateY(0); }
  .gna-menu[data-ouvert="false"] .gna-menu__accroche { transition: opacity 500ms linear 0ms, transform 0ms; }
  .gna-menu__accroche span { display: block; }
  /* La seconde ligne prend l'or, là où pointlaz met son orange. */
  .gna-menu__accroche em { display: block; font-style: normal; color: #fdb800;
    transition: opacity 200ms ease; }
  .gna-menu__accroche:hover em { opacity: 0.72; }
  .gna-menu__accroche:focus-visible { outline: 2px solid #fdb800; outline-offset: 6px; }

  /* ── La colonne de droite : enseigne, navigation, légal, langue ─────── */
  .gna-menu__colonne-d { padding-left: 40px; display: flex; flex-direction: column;
    align-items: flex-start; }
  @media (max-width: 899px) { .gna-menu__colonne-d { padding-left: 0; margin-top: 40px; } }

  /* Chaque bloc paraît à son tour, sur le même pas que les traits. */
  .gna-menu__bloc { opacity: 0; transform: translateY(10px);
    transition: opacity 500ms linear calc(1000ms + var(--i) * ${PAS_MS}ms),
                transform 700ms ${OUT_QUINT} calc(1000ms + var(--i) * ${PAS_MS}ms); }
  .gna-menu[data-ouvert="true"] .gna-menu__bloc { opacity: 1; transform: translateY(0); }
  .gna-menu[data-ouvert="false"] .gna-menu__bloc { transition: opacity 500ms linear 0ms, transform 0ms; }

  .gna-menu__enseigne { font-size: 1rem; font-weight: 600; line-height: 1.35;
    color: rgba(255, 255, 255, 0.92); }
  .gna-menu__baseline { font-size: 1rem; line-height: 1.35; color: rgba(255, 255, 255, 0.42); }

  /* La navigation : petites capitales de 14 px espacées de 37 px — leurs
     mesures. C'est ce qui fait le menu de pointlaz, pas une liste géante. */
  .gna-menu__nav { list-style: none; margin: 32px 0 0; padding: 0; }
  .gna-menu__nav li + li { margin-top: 16px; }
  .gna-menu__lien { display: inline-block; font-size: 0.875rem; font-weight: 500;
    text-transform: uppercase; letter-spacing: 0.02em; line-height: 1.5;
    text-decoration: none; color: rgba(255, 255, 255, 0.92);
    transition: color 200ms ease; }
  .gna-menu__lien:hover { color: #fdb800; }
  .gna-menu__lien:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }
  /* La page où l'on se trouve, soulignée — comme leur langue active. */
  .gna-menu__lien[aria-current="page"] { color: #fdb800;
    border-bottom: 1px solid currentColor; }

  .gna-menu__legal { list-style: none; margin: 32px 0 0; padding: 0; }
  .gna-menu__legal li + li { margin-top: 12px; }
  .gna-menu__legal .gna-menu__lien { text-transform: none; font-size: 0.82rem;
    font-weight: 400; color: rgba(255, 255, 255, 0.42); }
  .gna-menu__legal .gna-menu__lien:hover { color: #fdb800; }

  .gna-menu__langues { margin-top: 32px; display: flex; gap: 20px; }
  .gna-menu__langue { background: none; border: 0; padding: 0 0 2px; cursor: pointer;
    font: inherit; font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.02em;
    color: rgba(255, 255, 255, 0.42); transition: color 200ms ease; }
  .gna-menu__langue:hover { color: #fdb800; }
  .gna-menu__langue[aria-pressed="true"] { color: rgba(255, 255, 255, 0.92);
    border-bottom: 1px solid currentColor; }
  .gna-menu__langue:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  .gna-menu__courriel { margin-top: auto; padding-top: 32px;
    font-size: 0.82rem; color: rgba(255, 255, 255, 0.42); text-decoration: none;
    transition: color 200ms ease; }
  .gna-menu__courriel:hover { color: #fdb800; }

  /* ── Le pied : la bande des clients, comme chez pointlaz ────────────── */
  .gna-menu__pied { flex: none; display: flex; align-items: center;
    height: clamp(88px, 14vh, 129px); opacity: 0;
    transition: opacity 500ms linear calc(1000ms + ${ENTREES.length + 4} * ${PAS_MS}ms); }
  .gna-menu[data-ouvert="true"] .gna-menu__pied { opacity: 1; }
  .gna-menu[data-ouvert="false"] .gna-menu__pied { transition: opacity 400ms linear 0ms; }

  @media (prefers-reduced-motion: reduce) {
    .gna-burger__trait, .gna-menu__voile, .gna-menu__trait, .gna-menu__regle,
    .gna-menu__accroche, .gna-menu__bloc, .gna-menu__mark,
    .gna-menu__pied { transition-duration: 1ms !important; transition-delay: 0ms !important; }
  }
`;

export default function MenuBurger() {
  const [ouvert, setOuvert] = useState(false);
  const panneauId = useId();
  const boutonRef = useRef<HTMLButtonElement>(null);
  const premierLienRef = useRef<HTMLAnchorElement>(null);
  const { locale, setLocale } = useI18n();

  // Il n'y a pas de routeur : le chemin se lit directement pour souligner la
  // page où l'on se trouve. Voir l'aiguillage dans `App.tsx`.
  const cheminCourant =
    typeof window === 'undefined' ? '' : window.location.pathname.replace(/\/+$/, '') || '/';

  // Échap ferme, et la page ne défile pas derrière le menu.
  useEffect(() => {
    if (!ouvert) return;
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOuvert(false);
        boutonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', surTouche);
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Le contenu n'est lisible qu'une seconde après l'ouverture : on n'y
    // envoie le focus qu'à ce moment-là, sinon la page saute dans le vide.
    const t = window.setTimeout(() => premierLienRef.current?.focus(), 1050);
    return () => {
      document.removeEventListener('keydown', surTouche);
      document.body.style.overflow = avant;
      window.clearTimeout(t);
    };
  }, [ouvert]);

  return (
    <>
      <style>{CSS}</style>

      <button
        ref={boutonRef}
        type="button"
        className="gna-burger"
        data-ouvert={ouvert}
        aria-expanded={ouvert}
        aria-controls={panneauId}
        aria-label={ouvert ? 'Fermer le menu' : 'Ouvrir le menu'}
        onClick={() => setOuvert((v) => !v)}
      >
        <span className="gna-burger__trait is-haut" />
        <span className="gna-burger__trait is-bas" />
      </button>

      <div id={panneauId} className="gna-menu" data-ouvert={ouvert} aria-hidden={!ouvert}>
        <div className="gna-menu__voile" />

        <nav className="gna-menu__contenu" aria-label="Menu principal">
          <div className="gna-menu__barre">
            <GnaMark variant="solid" className="gna-menu__mark" />
          </div>

          {/* Le filet de la barre ouvre la grille : les entrées n'ont donc de
              trait qu'en dessous d'elles, sinon le premier serait doublé. */}
          <span className="gna-menu__trait" style={{ ['--i' as string]: 0 }} />

          <div className="gna-menu__corps">
            <span className="gna-menu__regle" />

            <div className="gna-menu__colonnes">
              {/* Gauche : l'accroche, le grand format. */}
              <a
                className="gna-menu__accroche"
                href={ACCROCHE.href}
                tabIndex={ouvert ? 0 : -1}
              >
                <span>{ACCROCHE.ligne1}</span>
                <em>{ACCROCHE.ligne2}</em>
              </a>

              {/* Droite : l'enseigne, la navigation, le légal, la langue. */}
              <div className="gna-menu__colonne-d">
                <div className="gna-menu__bloc" style={{ ['--i' as string]: 0 }}>
                  <div className="gna-menu__enseigne">Groupe Nolet &amp; Andrews</div>
                  <div className="gna-menu__baseline">Conception et réalisation numérique</div>
                </div>

                <ul className="gna-menu__nav">
                  {ENTREES.map(({ libelle, href }, i) => (
                    <li
                      key={href}
                      className="gna-menu__bloc"
                      style={{ ['--i' as string]: i + 1 }}
                    >
                      <a
                        ref={i === 0 ? premierLienRef : undefined}
                        className="gna-menu__lien"
                        href={href}
                        aria-current={cheminCourant === href ? 'page' : undefined}
                        tabIndex={ouvert ? 0 : -1}
                      >
                        {libelle}
                      </a>
                    </li>
                  ))}
                </ul>

                <ul className="gna-menu__legal">
                  {LEGAL.map(({ libelle, href }, i) => (
                    <li
                      key={href}
                      className="gna-menu__bloc"
                      style={{ ['--i' as string]: ENTREES.length + 1 + i }}
                    >
                      <a
                        className="gna-menu__lien"
                        href={href}
                        aria-current={cheminCourant === href ? 'page' : undefined}
                        tabIndex={ouvert ? 0 : -1}
                      >
                        {libelle}
                      </a>
                    </li>
                  ))}
                </ul>

                <div
                  className="gna-menu__bloc gna-menu__langues"
                  style={{ ['--i' as string]: ENTREES.length + LEGAL.length + 1 }}
                >
                  {(['fr', 'en'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      className="gna-menu__langue"
                      aria-pressed={locale === code}
                      tabIndex={ouvert ? 0 : -1}
                      onClick={() => setLocale(code)}
                    >
                      {code === 'fr' ? 'Français' : 'English'}
                    </button>
                  ))}
                </div>

                <a
                  className="gna-menu__courriel gna-menu__bloc"
                  style={{ ['--i' as string]: ENTREES.length + LEGAL.length + 2 }}
                  href="mailto:info@noletandrews.ca"
                  tabIndex={ouvert ? 0 : -1}
                >
                  info@noletandrews.ca
                </a>
              </div>
            </div>
          </div>

          <span
            className="gna-menu__trait"
            style={{ ['--i' as string]: ENTREES.length + LEGAL.length + 3 }}
          />

          <div className="gna-menu__pied">
            <BandeauConfiance variante="nu" />
          </div>
        </nav>
      </div>
    </>
  );
}

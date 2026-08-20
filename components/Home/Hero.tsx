import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import GnaMark from '../Brand/GnaMark';
import { prefersReducedMotion } from '../Brand/Entrance';
import HeroGrid, { GRID_SWEEP_MS } from './HeroGrid';

/**
 * Hero — la bannière d'accueil.
 *
 * Enchaînement, une fois l'entrance terminée :
 *   1. le monogramme quitte le centre de l'écran et va se ranger dans la
 *      colonne de gauche, en rapetissant ;
 *   2. le quadrillé se trace à droite, tiré par son déplacement ;
 *   3. l'accroche paraît sous le logo.
 *
 * Le déplacement est un FLIP : le monogramme est écrit dans le DOM à sa place
 * finale (colonne de gauche) et un transform le ramène au centre avant la
 * première peinture. C'est ce qui permet à l'entrance de mesurer le point doré
 * là où il est réellement affiché, et à la mise en page de rester juste sans
 * qu'aucune coordonnée ne soit codée en dur.
 */

/** Durée du trajet centre → gauche du monogramme, en ms. */
const TRAVEL_MS = 1100;

/**
 * Instant d'arrivée de la carte posée sur le quadrillé, en ms après la fin de
 * l'entrance : le tracé démarre à 55 % du trajet et dure `GRID_SWEEP_MS`, on
 * attend d'en avoir vu l'essentiel.
 */
const ASIDE_DELAY_MS = TRAVEL_MS * 0.55 + GRID_SWEEP_MS * 0.62;

/**
 * Taille du monogramme pendant l'entrance, telle qu'elle était sur la coquille
 * précédente. Le facteur d'échelle du FLIP en est déduit.
 */
const introWidth = () => Math.min(window.innerWidth * 0.7, 560);

/**
 * TEXTE PROVISOIRE — reprise de la baseline déjà présente dans les métadonnées
 * du site. À remplacer par l'accroche définitive : c'est la seule chaîne à
 * changer.
 */
export const HERO_TAGLINE = 'Partenaires de votre croissance.';

const CSS = `
  .gna-hero { position: relative; }
  .gna-hero__mark { transform-origin: 50% 50%; will-change: transform; }
  /* Le bloc qui paraît sous le logo, quel qu'en soit le contenu. */
  .gna-hero__reveal { opacity: 0; }
  /* Blanc à 72 % (WHITE_ALPHA.text) : assez présent pour que le blanc compte
     dans la palette, assez retenu pour ne pas concurrencer le monogramme. */
  .gna-hero__tagline { font-family: 'Satoshi', 'Inter', sans-serif; font-weight: 400;
    letter-spacing: -0.01em; color: rgba(255, 255, 255, 0.72); }
  /* Ce qui se pose par-dessus le quadrillé. */
  .gna-hero__aside { opacity: 0; }
`;

type HeroProps = {
  /** Ref du point doré, cible de la contraction en fin d'entrance. */
  dotRef: React.Ref<SVGPathElement>;
  /** Passe à true quand l'entrance est terminée. */
  play: boolean;
  /**
   * Ce qui paraît sous le logo, une fois celui-ci rangé. Par défaut l'accroche
   * de l'accueil ; les autres pages y mettent leur titre.
   */
  children?: React.ReactNode;
  /**
   * Ce qui vient se poser par-dessus le quadrillé, une fois celui-ci tracé.
   * Vide sur l'accueil : la grille se suffit à elle-même.
   */
  aside?: React.ReactNode;
  /**
   * Remplace le quadrillé de la colonne de droite. Reçoit le signal de tracé —
   * celui qui, par défaut, lance le balayage de `HeroGrid`. La politique s'en
   * sert pour y poser son mur de carrés, qui dessine sa propre trame.
   */
  grid?: (play: boolean) => React.ReactNode;
};

export default function Hero({ dotRef, play, children, aside, grid }: HeroProps) {
  const markRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLDivElement>(null);
  /** Décalage et échelle du FLIP, mesurés avant la première peinture. */
  const flipRef = useRef({ dx: 0, dy: 0, scale: 1 });
  /** Vrai dès que le logo est parti se ranger : il ne doit plus être recentré. */
  const settledRef = useRef(false);
  const [gridPlay, setGridPlay] = useState(false);

  // ── Le monogramme part du centre de l'écran ───────────────────────────────
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;

    const center = () => {
      const el = markRef.current;
      // Une fois le logo rangé à gauche, sa place est celle du flux : le
      // recentrage ne doit plus jamais s'appliquer, sinon un redimensionnement
      // le renvoie au milieu de l'écran, grand format.
      if (!el || settledRef.current) return;
      el.style.transform = 'none';
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const scale = introWidth() / r.width;
      const dx = window.innerWidth / 2 - (r.left + r.width / 2);
      const dy = window.innerHeight / 2 - (r.top + r.height / 2);
      flipRef.current = { dx, dy, scale };
      el.style.transform = `translateX(${dx}px) translateY(${dy}px) scale(${scale})`;
    };

    center();
    // Tant que l'entrance tourne, un redimensionnement doit garder le
    // monogramme centré — sinon le disque or se contracte à côté.
    window.addEventListener('resize', center);
    return () => window.removeEventListener('resize', center);
  }, []);

  // ── L'entrance est finie : le logo se range, la grille se trace ───────────
  useEffect(() => {
    if (!play) return;
    const el = markRef.current;
    settledRef.current = true;

    if (prefersReducedMotion()) {
      if (el) el.style.transform = 'none';
      if (taglineRef.current) taglineRef.current.style.opacity = '1';
      if (asideRef.current) asideRef.current.style.opacity = '1';
      setGridPlay(true);
      return;
    }

    const { dx, dy, scale } = flipRef.current;
    if (el) {
      animate(el, {
        translateX: [dx, 0],
        translateY: [dy, 0],
        scale: [scale, 1],
        duration: TRAVEL_MS,
        ease: 'cubicBezier(0.7, 0, 0.2, 1)',
      });
    }

    // La grille démarre avant la fin du trajet : le recouvrement est ce qui
    // fait lire les deux gestes comme un seul.
    const startGrid = window.setTimeout(() => setGridPlay(true), TRAVEL_MS * 0.55);

    if (taglineRef.current) {
      animate(taglineRef.current, {
        opacity: [0, 1],
        translateY: [14, 0],
        duration: 800,
        delay: TRAVEL_MS + 150,
        ease: 'outQuad',
      });
    }

    // La carte se pose une fois le quadrillé tracé aux trois quarts : elle le
    // recouvre, il faut donc l'avoir vu se dessiner avant.
    if (asideRef.current) {
      animate(asideRef.current, {
        opacity: [0, 1],
        translateY: [26, 0],
        scale: [0.985, 1],
        duration: 900,
        delay: ASIDE_DELAY_MS,
        ease: 'cubicBezier(0.22, 1, 0.36, 1)',
      });
    }

    return () => window.clearTimeout(startGrid);
  }, [play]);

  return (
    <section className="gna-hero flex min-h-screen w-full flex-col overflow-hidden lg:flex-row">
      <style>{CSS}</style>

      {/* Colonne de gauche : le monogramme, et l'accroche dessous. */}
      <div
        className={`relative z-10 flex flex-1 flex-col justify-center px-8 pb-10 sm:px-12 lg:py-0 lg:pl-16 lg:pr-8 xl:pl-24 ${
          aside ? 'pt-16' : 'pt-24'
        }`}
      >
        <div ref={markRef} className="gna-hero__mark w-[min(74vw,400px)] lg:w-[min(38vw,440px)]">
          <GnaMark variant="solid" dotRef={dotRef} className="w-full text-white" />
        </div>
        <div ref={taglineRef} className="gna-hero__reveal mt-9 max-w-[44ch] lg:mt-11">
          {children ?? (
            <p className="gna-hero__tagline max-w-[32ch] text-lg leading-snug sm:text-xl">
              {HERO_TAGLINE}
            </p>
          )}
        </div>
      </div>

      {/* Colonne de droite : le quadrillé, et ce qui vient éventuellement s'y
          poser par-dessus. */}
      <div
        className={`relative flex-1 lg:min-h-0 ${aside ? 'min-h-[58vh] pb-8 lg:pb-0' : 'min-h-[42vh]'}`}
      >
        {grid ? grid(gridPlay) : <HeroGrid play={gridPlay} instant={prefersReducedMotion()} />}
        {aside && (
          <div
            ref={asideRef}
            className="gna-hero__aside absolute inset-0 z-10 flex items-center justify-center px-6 pb-8 sm:px-10 lg:p-12 xl:p-16"
          >
            {aside}
          </div>
        )}
      </div>
    </section>
  );
}

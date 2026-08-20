import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, svg } from 'animejs';

/**
 * HeroGrid — le quadrillé de la moitié droite du hero.
 *
 * Il ne s'affiche pas : il se dessine. Un front de tracé balaie la zone de la
 * gauche (côté logo) vers la droite — les horizontales s'allongent sur toute la
 * largeur pendant que les verticales tombent l'une après l'autre. La grille a
 * donc l'air d'être tirée par le logo qui vient de se ranger à gauche.
 *
 * Le quadrillé est construit en pixels écran (viewBox = taille mesurée du
 * conteneur, traits calés sur des demi-pixels) et non dans un repère mis à
 * l'échelle : à l'échelle, une ligne sur deux tombait à cheval sur deux pixels
 * et disparaissait à ces opacités. Le prix à payer est une mesure au
 * ResizeObserver, d'où la régénération des lignes à chaque changement de taille.
 *
 * Les lignes sont masquées dès leur première peinture : `svg.createDrawable()`
 * pose lui-même `draw = "0 0"` à la création (cf. drawable.js de la v4.5.0) et
 * on l'appelle dans un layout effect — aucun flash de grille complète possible.
 */

/** Côté d'une case, en pixels. */
const CELL = 64;

/** Une ligne sur quatre est appuyée : c'est là que le blanc se voit. */
const RULE_EVERY = 4;

/** Durée du balayage complet, en ms. Seul levier de vitesse de la grille. */
export const GRID_SWEEP_MS = 1700;

const CSS = `
  /* Le fondu des bords se fait en espace écran, sur le conteneur : le masque
     doit suivre la zone visible, pas le repère du SVG. */
  .gna-hero__grid { position: absolute; inset: 0; overflow: hidden;
    -webkit-mask-image: linear-gradient(to right, #000 0%, #000 58%, transparent 98%), linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%);
    -webkit-mask-composite: source-in;
    mask-image: linear-gradient(to right, #000 0%, #000 58%, transparent 98%), linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%);
    mask-composite: intersect; }
  .gna-hero__grid svg { display: block; width: 100%; height: 100%; }
  /* Le blanc est ici en trame, jamais en aplat : une ligne sur quatre est
     appuyée, le reste reste une trame. C'est ce qui rend le blanc présent sans
     qu'il prenne le dessus sur l'or. */
  .gna-hero__grid line { stroke: rgba(255, 255, 255, 0.10); stroke-width: 1; }
  .gna-hero__grid line.gna-grid__rule { stroke: rgba(255, 255, 255, 0.26); }
`;

/** Positions des traits : calées sur des demi-pixels pour rester nettes. */
const ticks = (size: number) =>
  Array.from({ length: Math.floor(size / CELL) + 1 }, (_, i) => i * CELL + 0.5);

type HeroGridProps = {
  /** Passe à true quand le tracé doit démarrer. */
  play: boolean;
  /** Rendu immédiat, sans tracé (prefers-reduced-motion). */
  instant?: boolean;
};

export default function HeroGrid({ play, instant = false }: HeroGridProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const linesRef = useRef<{ v: any[]; h: any[] }>({ v: [], h: [] });
  /** Vrai dès que le tracé a eu lieu : les lignes régénérées naissent visibles. */
  const drawnRef = useRef(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // ── Mesure du conteneur ───────────────────────────────────────────────────
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      setSize((s) =>
        Math.round(r.width) === s.w && Math.round(r.height) === s.h
          ? s
          : { w: Math.round(r.width), h: Math.round(r.height) },
      );
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Les lignes naissent masquées (ou déjà tracées après un redimensionnement)
  useLayoutEffect(() => {
    const el = svgRef.current;
    if (!el || !size.w) return;
    const pick = (sel: string) => Array.from(el.querySelectorAll<SVGLineElement>(sel));
    const v = svg.createDrawable(pick('.gna-grid__v'));
    const h = svg.createDrawable(pick('.gna-grid__h'));
    linesRef.current = { v, h };
    if (drawnRef.current) [...v, ...h].forEach((line) => line.setAttribute('draw', '0 1'));
  }, [size.w, size.h]);

  // ── Le tracé ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!play || !size.w) return;
    const { v, h } = linesRef.current;
    if (!v.length && !h.length) return;
    drawnRef.current = true;

    if (instant) {
      [...v, ...h].forEach((line) => line.setAttribute('draw', '0 1'));
      return;
    }

    // Les horizontales s'écrivent sur toute la largeur, décalées d'une rangée à
    // l'autre : c'est ce qui donne le front oblique.
    animate(h, {
      draw: ['0 0', '0 1'],
      duration: GRID_SWEEP_MS,
      delay: (_t: unknown, i: number) => i * 34,
      ease: 'inOutQuad',
    });

    // Les verticales tombent une à une, de la gauche vers la droite, au rythme
    // du même balayage.
    const span = Math.max(v.length - 1, 1);
    animate(v, {
      draw: ['0 0', '0 1'],
      duration: 560,
      delay: (_t: unknown, i: number) => (i / span) * GRID_SWEEP_MS * 0.86,
      ease: 'outQuad',
    });
    // Volontairement sans `size` en dépendance : un redimensionnement ne doit
    // pas rejouer le tracé, les lignes neuves sont remises à l'état tracé.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, instant, size.w === 0]);

  return (
    <div ref={wrapRef} className="gna-hero__grid" aria-hidden="true">
      <style>{CSS}</style>
      {size.w > 0 && (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${size.w} ${size.h}`}
          width={size.w}
          height={size.h}
          xmlns="http://www.w3.org/2000/svg"
          focusable="false"
        >
          <g fill="none">
            {ticks(size.w).map((x, i) => (
              <line
                key={`v${x}`}
                className={`gna-grid__v${i % RULE_EVERY === 0 ? ' gna-grid__rule' : ''}`}
                x1={x}
                y1={0}
                x2={x}
                y2={size.h}
              />
            ))}
            {ticks(size.h).map((y, i) => (
              <line
                key={`h${y}`}
                className={`gna-grid__h${i % RULE_EVERY === 0 ? ' gna-grid__rule' : ''}`}
                x1={0}
                y1={y}
                x2={size.w}
                y2={y}
              />
            ))}
          </g>
        </svg>
      )}
    </div>
  );
}

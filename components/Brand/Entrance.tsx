import React, { useEffect, useRef, useState } from 'react';
import { animate, svg } from 'animejs';
import GnaMark, { MARK_DRAW_ORDER } from './GnaMark';

/**
 * Entrance — la séquence d'ouverture de la marque.
 *
 * Déroulé :
 *   1. le monogramme se trace au trait, de gauche à droite, à vitesse
 *      constante (GROUPE, puis le N, le point doré, puis le A) ;
 *   2. le trait se remplit d'encre ;
 *   3. le monogramme sort en fondu ;
 *   4. le disque or se contracte sur le point doré du logo de la page.
 *
 * Le défilé de mots (Vision, Ambition, Stratégie…) et son glitch RGB ont été
 * retirés le 16 août 2026 : ils allongeaient l'intro de près de 4 secondes.
 * Ils restent récupérables dans l'historique git si besoin.
 *
 * Sur un site multi-pages, ne la monter que sur l'accueil.
 */

/**
 * Durée du balayage complet du monogramme, en ms. C'est le principal levier
 * pour accélérer ou ralentir l'intro : la vitesse du trait en est déduite, et
 * chaque lettre reçoit une part de temps proportionnelle à sa longueur. Le
 * balayage reste donc régulier quelle que soit la valeur.
 */
export const MARK_DRAW_MS = 3800;

/** L'animation est purement décorative : on la saute si l'OS le demande. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const CSS = `
  .gna-entrance__overlay { position: fixed; inset: 0; z-index: 100; background: #FDB800; clip-path: circle(150vmax at 50% 50%); pointer-events: all; }

  /* Monogramme tracé au trait. Encre sur fond or.
     Centrage en flex et non en translate(-50%,-50%) : anime.js doit pouvoir
     posséder scale sur ce conteneur sans écraser un transform existant. */
  .gna-entrance__mark { position: fixed; inset: 0; z-index: 101; display: flex;
    align-items: center; justify-content: center; pointer-events: none; user-select: none; }
  /* Le fond de l'overlay est or : le point doré doit passer en encre, sinon il
     est or sur or et disparaît du monogramme. */
  .gna-entrance__mark svg { width: min(68vw, 620px); color: #0a0a0a; --gna-mark-dot: #0a0a0a; }
`;

type EntranceProps = {
  /** Élément sur lequel le disque or vient se contracter (le logo de la page). */
  targetRef: React.RefObject<Element | null>;
  onComplete: () => void;
};

export default function Entrance({ targetRef, onComplete }: EntranceProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) {
      onComplete();
      return;
    }
    const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
    let cancelled = false;

    async function run() {
      // ── 1. Le monogramme se trace, de gauche à droite ──────────────────
      // Un seul trait continu balaie le logo : GROUPE (colonne de gauche), le
      // N, le point, puis le A. Pour que la vitesse du trait soit vraiment
      // constante, chaque tracé reçoit une part de la durée totale
      // proportionnelle à sa longueur — sinon le « E » et le « N » seraient
      // dessinés dans le même temps, donc à des vitesses très différentes.
      const markEl = markRef.current;
      let sweepEnd = 0;

      if (markEl) {
        const paths = MARK_DRAW_ORDER
          .map((id) => markEl.querySelector<SVGPathElement>(`#${id}`))
          .filter((p): p is SVGPathElement => p !== null);

        const lengths = paths.map((p) => p.getTotalLength());
        const totalLength = lengths.reduce((sum, l) => sum + l, 0) || 1;

        paths.forEach((path, i) => {
          const duration = (lengths[i] / totalLength) * MARK_DRAW_MS;
          animate(svg.createDrawable(path), {
            draw: ['0 0', '0 1'],
            duration,
            delay: sweepEnd,
            ease: 'linear',
          });
          sweepEnd += duration;
        });
      }

      await delay(sweepEnd + 120); if (cancelled) return;

      // ── 2. Le trait se remplit d'encre ─────────────────────────────────
      // L'attente dépasse volontairement la durée du remplissage : sans ce
      // temps mort, le monogramme plein — le moment payant de la séquence —
      // commence à disparaître à peine rempli.
      animate('.gna-entrance__mark .gna-mark__stroke', {
        fill: ['rgba(10,10,10,0)', 'rgba(10,10,10,1)'],
        duration: 500,
        ease: 'outQuad',
      });
      await delay(1050); if (cancelled) return;

      // ── 3. Sortie du monogramme ────────────────────────────────────────
      animate('.gna-entrance__mark', {
        opacity: [1, 0],
        scale: [1, 0.94],
        duration: 380,
        ease: 'inQuad',
      });
      await delay(300); if (cancelled) return;

      // ── 4. Le disque or se contracte sur le point du logo de la page ───
      const rect = targetRef.current?.getBoundingClientRect();
      const dotX = rect ? rect.left + rect.width * 0.5 : window.innerWidth / 2;
      const dotY = rect ? rect.top + rect.height * 0.5 : window.innerHeight / 2;

      const ov = overlayRef.current;
      if (!ov) return;
      ov.style.transition = 'clip-path 1.1s cubic-bezier(0.86, 0, 0.07, 1)';
      ov.getBoundingClientRect();
      ov.style.clipPath = `circle(0px at ${dotX}px ${dotY}px)`;
      await delay(1120); if (cancelled) return;
      onComplete();
    }

    run();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <style>{CSS}</style>
      <div ref={overlayRef} className="gna-entrance__overlay" />
      <div ref={markRef} className="gna-entrance__mark">
        <GnaMark strokeWidth={7} />
      </div>
    </>
  );
}

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import PolicyDocument from './PolicyDocument';

/**
 * PolicyWall — le mur de carrés de la colonne de droite, et la politique
 * derrière lui.
 *
 * Il prend la place du quadrillé de `HeroGrid` sur la page de la politique et
 * en garde exactement l'allure au repos : mêmes cases de 64 px, même trame
 * blanche, une ligne sur quatre appuyée. La différence tient en un point — ici
 * chaque case est pleine, d'encre opaque, et cache le texte posé dessous.
 *
 * Le défilement de la page fait le reste, en deux temps :
 *
 *   1. « ouverture » — le texte ne bouge pas encore, le front de dissolution
 *      descend du haut de la colonne jusqu'à la ligne de lecture. Les carrés
 *      s'effacent et la politique paraît.
 *   2. « lecture » — le front reste calé sur la ligne, le texte remonte
 *      dessous. Chaque section est donc démurée juste avant d'être lue, et une
 *      bande de carrés vit en permanence en bas de la colonne.
 *
 * Le front s'effrite au lieu de tomber d'un trait : un bruit stable, propre à
 * chaque case, décale sa disparition (cf. `bruit`).
 *
 * Tout est dessiné sur un `<canvas>` et piloté au ref, jamais par un état
 * React : un défilement ne doit pas provoquer de rendu. Seules la section lue
 * et la position du curseur remontent au parent, et uniquement quand elles
 * changent.
 *
 * Ce composant suppose une piste de défilement dont il est le contenu collant.
 * Il en réclame la hauteur par `onHauteur` : c'est lui qui sait ce qu'il faut
 * de course pour dérouler le texte.
 */

/** Côté d'une case, en pixels. Celui du quadrillé de l'accueil. */
const CELL = 64;

/** Une ligne sur quatre est appuyée : c'est là que le blanc se voit. */
const RULE_EVERY = 4;

/** Durée du tracé de la trame, en ms. Celle de `GRID_SWEEP_MS`. */
const TRACE_MS = 1700;

/** Hauteur de la ligne de lecture, en fraction de la colonne. */
const LIGNE = 0.76;

/** Épaisseur de référence du front de dissolution, en cases. */
const BANDE = 1.9;

/** Étalement du front : de combien de bandes le bruit peut retarder une case. */
const ETALE = 0.7;

/** Durée de l'effacement d'une case, en bandes. */
const FONDU = 0.45;

/**
 * Course d'ouverture, en fraction de la hauteur de colonne : ce qu'il faut
 * défiler pour démurer la colonne avant que le texte ne se mette à monter.
 */
const OUVERTURE = 0.9;

/** Nombre de barres du curseur de progression. */
export const BARRES = 36;

const ENCRE = '#0a0a0a';
const OR = '#fdb800';

const CSS = `
  .gna-mur { position: absolute; inset: 0; overflow: hidden; }

  /* Le texte s'efface en haut de colonne au lieu d'y être tranché. */
  .gna-mur__vitre { position: absolute; inset: 0; overflow: hidden;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 6%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 6%); }

  .gna-mur__texte { position: absolute; left: 0; top: 0; width: 100%;
    padding: 7vh 9% 12vh 6%; will-change: transform; }

  /* La toile couvre le texte mais ne l'attrape pas : ce qui est démuré reste
     sélectionnable, et les liens restent cliquables. */
  .gna-mur__toile { position: absolute; inset: 0; display: block; pointer-events: none; }
`;

/** Coupe une valeur dans [0, 1]. */
const borne = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Bruit stable pour une case, dans [0, 1[ : c'est lui qui décide de combien sa
 * disparition est retardée. Stable veut dire que la même case donne toujours la
 * même valeur — sans quoi le front scintillerait à chaque image.
 */
const bruit = (c: number, r: number) => {
  const n = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Modulo qui reste positif : les rangées sont indexées en repère de contenu. */
const mod = (v: number, m: number) => ((v % m) + m) % m;

type PolicyWallProps = {
  /** Passe à true quand la trame doit se tracer (fin du trajet du monogramme). */
  play: boolean;
  /** Rendu immédiat, sans tracé. */
  instant?: boolean;
  /** La piste de défilement dont ce mur est le contenu collant. */
  trackRef: React.RefObject<HTMLElement | null>;
  /** Réclame la course à ajouter aux 100 vh de la piste, en pixels. */
  onHauteur: (px: number) => void;
  /** Remonte la section lue et le pas du curseur, quand l'un des deux change. */
  onAvancee: (section: number, pas: number) => void;
};

export default function PolicyWall({
  play,
  instant = false,
  trackRef,
  onHauteur,
  onAvancee,
}: PolicyWallProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const texteRef = useRef<HTMLDivElement>(null);

  /** Taille de la colonne, lue au ResizeObserver. */
  const tailleRef = useRef({ w: 0, h: 0 });
  const [taille, setTaille] = useState({ w: 0, h: 0 });

  /** Géométrie du défilement, en pixels. */
  const geoRef = useRef({ ligne: 0, ouverture: 0, course: 0 });
  /** Où en est le mur : décalage du texte, et hauteur du front dans le texte. */
  const etatRef = useRef({ offset: 0, front: 0 });
  /** Progression du tracé de la trame, de 0 à 1. */
  const traceRef = useRef(0);
  /** Position de chaque section dans le texte, en pixels. */
  const reperesRef = useRef<number[]>([]);
  /** Dernière avancée remontée, pour ne pas la répéter. */
  const dernierRef = useRef({ section: -1, pas: -1 });

  // ── Le dessin ─────────────────────────────────────────────────────────────
  const dessiner = useCallback(() => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext('2d');
    const { w, h } = tailleRef.current;
    if (!cv || !ctx || !w || !h) return;

    ctx.clearRect(0, 0, w, h);

    const { offset, front } = etatRef.current;
    const t = traceRef.current;
    const nc = Math.ceil(w / CELL) + 1;
    const nr = Math.ceil(h / CELL) + 2;
    const r0 = Math.floor(offset / CELL);
    const bande = BANDE * CELL;
    // Front oblique du tracé d'entrée : il part du coin haut gauche, côté
    // monogramme, comme le quadrillé de l'accueil est tiré par le logo.
    const tete = t * (nc + nr * 0.35 + 1);

    for (let i = 0; i < nr; i++) {
      const r = r0 + i;
      const y = r * CELL - offset;
      // Le sort d'une case se joue dans le repère du texte, pas à l'écran :
      // c'est ce qui la fait disparaître au même endroit du texte à chaque fois.
      const yc = r * CELL + CELL / 2;
      const u = (front - yc) / bande;

      for (let c = 0; c < nc; c++) {
        const a = borne(1 - (u - bruit(c, r) * ETALE) / FONDU);
        if (a <= 0.003) continue;

        const x = c * CELL;
        // La case se rétracte en s'effaçant : elle ne se contente pas de pâlir.
        const k = (1 - a) * CELL * 0.17;
        const cote = CELL - k * 2;

        ctx.globalAlpha = a;
        ctx.fillStyle = ENCRE;
        ctx.fillRect(x + k, y + k, cote, cote);

        // Une pointe d'or au passage du front — l'accent rare de la palette,
        // qui rend la dissolution lisible. Le maximum est calé sur les cases
        // encore aux deux tiers pleines : l'or brûle sur le mur, pas sur le
        // texte qui vient de paraître.
        const eclat = a * a * (1 - a) * 6.75;
        if (eclat > 0.02) {
          ctx.globalAlpha = eclat * 0.13;
          ctx.fillStyle = OR;
          ctx.fillRect(x + k, y + k, cote, cote);
        }

        // La trame, tracée au démarrage puis fondue avec sa case. Elle s'éteint
        // vers la droite comme celle de l'accueil.
        const f = borne(tete - c - i * 0.35);
        if (f <= 0.004) continue;
        const al = a * f * borne((0.99 - x / w) / 0.4);
        if (al <= 0.004) continue;

        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = al * (mod(r, RULE_EVERY) === 0 ? 0.26 : 0.1);
        ctx.fillRect(x, Math.round(y), CELL, 1);
        ctx.globalAlpha = al * (mod(c, RULE_EVERY) === 0 ? 0.26 : 0.1);
        ctx.fillRect(Math.round(x), y, 1, CELL);
      }
    }

    ctx.globalAlpha = 1;
  }, []);

  // ── Mesures : la colonne, le texte, et la course qu'il réclame ────────────
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const texte = texteRef.current;
    if (!wrap || !texte) return;

    const lire = () => {
      const r = wrap.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      if (!w || !h) return;

      tailleRef.current = { w, h };
      setTaille((s) => (s.w === w && s.h === h ? s : { w, h }));

      const ligne = h * LIGNE;
      const ouverture = h * OUVERTURE;
      // Le texte doit finir au-dessus de la ligne de lecture, sans quoi ses
      // derniers mots resteraient murés.
      const course = Math.max(0, texte.offsetHeight - ligne + CELL);
      geoRef.current = { ligne, ouverture, course };
      onHauteur(Math.round(ouverture + course));

      reperesRef.current = Array.from(
        texte.querySelectorAll<HTMLElement>('[data-section]'),
        (el) => el.offsetTop,
      );

      dessiner();
    };

    lire();
    const ro = new ResizeObserver(lire);
    ro.observe(wrap);
    ro.observe(texte);
    return () => ro.disconnect();
  }, [dessiner, onHauteur]);

  // ── La toile suit la colonne, à la densité de l'écran ─────────────────────
  useLayoutEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !taille.w) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(taille.w * dpr);
    cv.height = Math.round(taille.h * dpr);
    cv.style.width = `${taille.w}px`;
    cv.style.height = `${taille.h}px`;
    cv.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
    dessiner();
  }, [taille.w, taille.h, dessiner]);

  // ── Le tracé de la trame, une fois le monogramme rangé ────────────────────
  // Boucle rAF et non anime.js : la trame n'est pas une propriété du DOM mais
  // un paramètre de dessin, et le canvas se repeint de toute façon à l'image.
  useEffect(() => {
    if (!play) return;
    if (instant) {
      traceRef.current = 1;
      dessiner();
      return;
    }
    let img = 0;
    let debut = 0;
    const pas = (t: number) => {
      if (!debut) debut = t;
      const p = Math.min(1, (t - debut) / TRACE_MS);
      // inOutQuad, comme le balayage du quadrillé de l'accueil.
      traceRef.current = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      dessiner();
      if (p < 1) img = requestAnimationFrame(pas);
    };
    img = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(img);
  }, [play, instant, dessiner]);

  // ── Le défilement de la page pilote le mur et le texte ────────────────────
  useEffect(() => {
    let img = 0;

    const lire = () => {
      img = 0;
      const track = trackRef.current;
      const { ligne, ouverture, course } = geoRef.current;
      if (!track || !tailleRef.current.h) return;

      const total = ouverture + course;
      const defile = Math.min(Math.max(-track.getBoundingClientRect().top, 0), total);
      const ouvert = ouverture > 0 ? Math.min(1, defile / ouverture) : 1;
      const offset = Math.max(0, defile - ouverture);

      etatRef.current = { offset, front: ligne * ouvert + offset };
      if (texteRef.current) {
        texteRef.current.style.transform = `translate3d(0, ${-offset}px, 0)`;
      }
      dessiner();

      // La section lue est la dernière dont le titre est passé au-dessus du
      // milieu de la colonne — là où se pose le regard.
      // Pendant l'ouverture, c'est le front qui borne ce qui est lisible : le
      // milieu de la colonne est encore muré.
      const reperes = reperesRef.current;
      const repere = Math.min(etatRef.current.front, offset + tailleRef.current.h * 0.45);
      let section = 0;
      for (let i = 0; i < reperes.length; i++) if (reperes[i] <= repere) section = i;
      const pas = total > 0 ? Math.round((defile / total) * BARRES) : 0;
      if (section !== dernierRef.current.section || pas !== dernierRef.current.pas) {
        dernierRef.current = { section, pas };
        onAvancee(section, pas);
      }
    };

    const planifier = () => {
      if (!img) img = requestAnimationFrame(lire);
    };

    lire();
    window.addEventListener('scroll', planifier, { passive: true });
    window.addEventListener('resize', planifier);
    return () => {
      window.removeEventListener('scroll', planifier);
      window.removeEventListener('resize', planifier);
      if (img) cancelAnimationFrame(img);
    };
  }, [trackRef, dessiner, onAvancee]);

  return (
    <div ref={wrapRef} className="gna-mur">
      <style>{CSS}</style>
      <div className="gna-mur__vitre">
        <div ref={texteRef} className="gna-mur__texte">
          <PolicyDocument />
        </div>
      </div>
      <canvas ref={canvasRef} className="gna-mur__toile" aria-hidden="true" />
    </div>
  );
}

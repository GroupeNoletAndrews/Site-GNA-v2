import React from 'react';

/**
 * GnaMark — monogramme « GROUPE N·A » redessiné pour être animable.
 *
 * Les SVG livrés par le graphiste (LOGOGNAPETITBLANC/NOIR.svg) ne peuvent pas
 * passer dans `svg.createDrawable()` d'anime.js :
 *   - chaque glyphe est enfermé dans deux `<clipPath>` imbriqués qui ne servent
 *     que de boîte englobante ;
 *   - le point doré est un `<rect>` masqué en cercle, donc le tracer au stroke
 *     donnerait un carré ;
 *   - le canevas fait 1500×1500 pour un contenu qui n'occupe qu'une bande
 *     centrale, d'où le `scale-[4]` qui traîne dans la page de maintenance.
 *
 * Ici : clips supprimés (ils étaient tous plus larges que leur contenu, donc
 * sans effet visuel), transforms fusionnés, viewBox resserrée sur le contenu
 * réel, et le point devenu un vrai `<circle>` animable indépendamment.
 *
 * Les tracés eux-mêmes sont ceux du fichier d'origine, au chiffre près.
 */

/** Le « N » — un seul contour fermé. */
const PATH_N =
  'M 111.71875 0 L 22.34375 0 L 22.34375 -402.203125 C 22.34375 -414.492188 26.71875 -425.015625 35.46875 -433.765625 C 44.21875 -442.523438 54.738281 -446.90625 67.03125 -446.90625 C 79.320312 -446.90625 89.9375 -442.4375 98.875 -433.5 L 379.859375 -152.5 L 379.859375 -446.90625 L 469.25 -446.90625 L 469.25 -44.6875 C 469.25 -32.394531 464.867188 -21.875 456.109375 -13.125 C 447.359375 -4.375 436.84375 0 424.5625 0 C 412.269531 0 401.65625 -4.46875 392.71875 -13.40625 L 111.71875 -294.390625 Z M 111.71875 0 ';

/** Le « A » — contour extérieur + contre-forme de la barre. */
const PATH_A =
  'M 111.71875 -446.90625 L 379.859375 -446.90625 C 396.242188 -446.90625 411.234375 -442.898438 424.828125 -434.890625 C 438.421875 -426.878906 449.222656 -416.078125 457.234375 -402.484375 C 465.242188 -388.890625 469.25 -373.898438 469.25 -357.515625 L 469.25 0 L 379.859375 0 L 379.859375 -178.765625 L 111.71875 -178.765625 L 111.71875 0 L 22.34375 0 L 22.34375 -357.515625 C 22.34375 -373.898438 26.34375 -388.890625 34.34375 -402.484375 C 42.351562 -416.078125 53.15625 -426.878906 66.75 -434.890625 C 80.34375 -442.898438 95.332031 -446.90625 111.71875 -446.90625 Z M 111.71875 -357.515625 L 111.71875 -268.140625 L 379.859375 -268.140625 L 379.859375 -357.515625 Z M 111.71875 -357.515625 ';

/**
 * « GROUPE » à la verticale, lu de bas en haut. Chaque lettre garde son propre
 * décalage en Y pour pouvoir être tracée en cascade.
 */
const GROUPE_LETTERS: { key: string; y: number; d: string }[] = [
  {
    key: 'G',
    y: 976.636702,
    d: 'M -63.234375 -66.40625 L -50.59375 -66.40625 L -50.59375 -15.8125 L -12.640625 -15.8125 L -12.640625 -53.75 L -25.296875 -53.75 L -25.296875 -28.453125 L -37.9375 -28.453125 L -37.9375 -66.40625 L -12.640625 -66.40625 C -10.378906 -66.40625 -8.285156 -65.835938 -6.359375 -64.703125 C -4.441406 -63.566406 -2.898438 -62.050781 -1.734375 -60.15625 C -0.578125 -58.257812 0 -56.125 0 -53.75 L 0 -15.8125 C 0 -13.488281 -0.566406 -11.363281 -1.703125 -9.4375 C -2.835938 -7.519531 -4.363281 -5.992188 -6.28125 -4.859375 C -8.207031 -3.722656 -10.328125 -3.15625 -12.640625 -3.15625 L -50.59375 -3.15625 C -52.90625 -3.15625 -55.023438 -3.722656 -56.953125 -4.859375 C -58.878906 -5.992188 -60.40625 -7.519531 -61.53125 -9.4375 C -62.664062 -11.363281 -63.234375 -13.488281 -63.234375 -15.8125 Z M -63.234375 -66.40625 ',
  },
  {
    key: 'R',
    y: 907.076573,
    d: 'M -50.59375 -66.40625 L -37.9375 -66.40625 C -35.625 -66.40625 -33.503906 -65.835938 -31.578125 -64.703125 C -29.648438 -63.566406 -28.117188 -62.035156 -26.984375 -60.109375 C -25.859375 -58.191406 -25.296875 -56.070312 -25.296875 -53.75 L -25.296875 -41.109375 L -12.640625 -53.75 L -12.640625 -66.40625 L 0 -66.40625 L 0 -51.21875 C 0 -49.425781 -0.628906 -47.898438 -1.890625 -46.640625 L -25.296875 -23.234375 L -25.296875 -15.8125 L 0 -15.8125 L 0 -3.15625 L -63.234375 -3.15625 L -63.234375 -53.75 C -63.234375 -56.070312 -62.664062 -58.191406 -61.53125 -60.109375 C -60.40625 -62.035156 -58.878906 -63.566406 -56.953125 -64.703125 C -55.023438 -65.835938 -52.90625 -66.40625 -50.59375 -66.40625 Z M -50.59375 -53.75 L -50.59375 -15.8125 L -37.9375 -15.8125 L -37.9375 -53.75 Z M -50.59375 -53.75 ',
  },
  {
    key: 'O',
    y: 837.516443,
    d: 'M 0 -53.75 L 0 -15.8125 C 0 -13.488281 -0.566406 -11.363281 -1.703125 -9.4375 C -2.835938 -7.519531 -4.363281 -5.992188 -6.28125 -4.859375 C -8.207031 -3.722656 -10.328125 -3.15625 -12.640625 -3.15625 L -50.59375 -3.15625 C -52.90625 -3.15625 -55.023438 -3.722656 -56.953125 -4.859375 C -58.878906 -5.992188 -60.40625 -7.519531 -61.53125 -9.4375 C -62.664062 -11.363281 -63.234375 -13.488281 -63.234375 -15.8125 L -63.234375 -53.75 C -63.234375 -56.070312 -62.664062 -58.191406 -61.53125 -60.109375 C -60.40625 -62.035156 -58.878906 -63.566406 -56.953125 -64.703125 C -55.023438 -65.835938 -52.90625 -66.40625 -50.59375 -66.40625 L -12.640625 -66.40625 C -10.378906 -66.40625 -8.285156 -65.835938 -6.359375 -64.703125 C -4.441406 -63.566406 -2.898438 -62.050781 -1.734375 -60.15625 C -0.578125 -58.257812 0 -56.125 0 -53.75 Z M -50.59375 -15.8125 L -12.640625 -15.8125 L -12.640625 -53.75 L -50.59375 -53.75 Z M -50.59375 -15.8125 ',
  },
  {
    key: 'U',
    y: 767.956313,
    d: 'M 0 -53.75 L 0 -15.8125 C 0 -13.488281 -0.566406 -11.363281 -1.703125 -9.4375 C -2.835938 -7.519531 -4.363281 -5.992188 -6.28125 -4.859375 C -8.207031 -3.722656 -10.328125 -3.15625 -12.640625 -3.15625 L -63.234375 -3.15625 L -63.234375 -15.8125 L -12.640625 -15.8125 L -12.640625 -53.75 L -63.234375 -53.75 L -63.234375 -66.40625 L -12.640625 -66.40625 C -10.328125 -66.40625 -8.207031 -65.835938 -6.28125 -64.703125 C -4.363281 -63.566406 -2.835938 -62.035156 -1.703125 -60.109375 C -0.566406 -58.191406 0 -56.070312 0 -53.75 Z M 0 -53.75 ',
  },
  {
    key: 'P',
    y: 698.396184,
    d: 'M -63.234375 -53.75 C -63.234375 -56.070312 -62.664062 -58.191406 -61.53125 -60.109375 C -60.40625 -62.035156 -58.878906 -63.566406 -56.953125 -64.703125 C -55.023438 -65.835938 -52.90625 -66.40625 -50.59375 -66.40625 L -37.9375 -66.40625 C -35.625 -66.40625 -33.503906 -65.835938 -31.578125 -64.703125 C -29.648438 -63.566406 -28.117188 -62.035156 -26.984375 -60.109375 C -25.859375 -58.191406 -25.296875 -56.070312 -25.296875 -53.75 L -25.296875 -15.8125 L 0 -15.8125 L 0 -3.15625 L -63.234375 -3.15625 Z M -37.9375 -15.8125 L -37.9375 -53.75 L -50.59375 -53.75 L -50.59375 -15.8125 Z M -37.9375 -15.8125 ',
  },
  {
    key: 'E',
    y: 628.836069,
    d: 'M -63.234375 -66.40625 L -50.59375 -66.40625 L -50.59375 -15.8125 L -37.9375 -15.8125 L -37.9375 -66.40625 L -25.296875 -66.40625 L -25.296875 -15.8125 L -12.640625 -15.8125 L -12.640625 -66.40625 L 0 -66.40625 L 0 -15.8125 C 0 -13.488281 -0.566406 -11.363281 -1.703125 -9.4375 C -2.835938 -7.519531 -4.363281 -5.992188 -6.28125 -4.859375 C -8.207031 -3.722656 -10.328125 -3.15625 -12.640625 -3.15625 L -50.59375 -3.15625 C -52.90625 -3.15625 -55.023438 -3.722656 -56.953125 -4.859375 C -58.878906 -5.992188 -60.40625 -7.519531 -61.53125 -9.4375 C -62.664062 -11.363281 -63.234375 -13.488281 -63.234375 -15.8125 Z M -63.234375 -66.40625 ',
  },
];

/** Sélecteurs stables pour anime.js — l'ordre du DOM est l'ordre du tracé. */
export const MARK_STROKE_SELECTOR = '.gna-mark__stroke';
export const MARK_DOT_SELECTOR = '.gna-mark__dot';

/**
 * Ordre de tracé, de la gauche vers la droite du monogramme.
 * GROUPE occupe la colonne de gauche (x ≈ 122–186) et se lit de bas en haut,
 * puis vient le N (x ≈ 218–664), le point (x = 750) et enfin le A (x ≈ 835–1282).
 * Le point est un <path> et non un <circle> précisément pour tenir dans cette
 * liste : createDrawable refuse les <circle>, et le point doit être tracé comme
 * le reste du monogramme.
 */
export const MARK_DRAW_ORDER = [
  'gna-groupe-G',
  'gna-groupe-R',
  'gna-groupe-O',
  'gna-groupe-U',
  'gna-groupe-P',
  'gna-groupe-E',
  'gna-n',
  'gna-dot',
  'gna-a',
] as const;

/** Centre du point doré dans le repère de la viewBox — cible de la contraction. */
export const MARK_DOT_CENTER = { cx: 750, cy: 750, r: 66.042969 };

/**
 * Le point doré, repris tel quel du fichier du graphiste (le cercle y était
 * décrit en béziers dans un clipPath). En <path> et non en <circle> pour que
 * createDrawable puisse le tracer avec le reste.
 */
const PATH_DOT =
  'M 750 683.957031 C 713.527344 683.957031 683.957031 713.527344 683.957031 750 C 683.957031 786.472656 713.527344 816.042969 750 816.042969 C 786.472656 816.042969 816.042969 786.472656 816.042969 750 C 816.042969 713.527344 786.472656 683.957031 750 683.957031 Z';

type GnaMarkProps = {
  className?: string;
  /**
   * `outline` : lettres au trait, prêtes pour createDrawable (l'entrance).
   * `solid` : lettres pleines, pour l'affichage courant du logo.
   */
  variant?: 'outline' | 'solid';
  /** Épaisseur du tracé, en unités de viewBox (le fût du N en fait ~89). */
  strokeWidth?: number;
  /** Ref sur le point doré, pour que l'entrance sache où contracter. */
  dotRef?: React.Ref<SVGPathElement>;
  title?: string;
};

export default function GnaMark({
  className = '',
  variant = 'outline',
  strokeWidth = 6,
  dotRef,
  title = 'Groupe Nolet & Andrews',
}: GnaMarkProps) {
  const solid = variant === 'solid';
  return (
    <svg
      className={className}
      viewBox="110 512 1185 475"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      style={{ overflow: 'visible' }}
    >
      {/* L'ordre du DOM est l'ordre du tracé : GROUPE (colonne de gauche, lu de
          bas en haut), puis le N, puis le A. Cf. MARK_DRAW_ORDER. */}
      <g
        fill={solid ? 'currentColor' : 'none'}
        stroke={solid ? 'none' : 'currentColor'}
        strokeWidth={solid ? undefined : strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {GROUPE_LETTERS.map(({ key, y, d }) => (
          <path
            key={key}
            id={`gna-groupe-${key}`}
            className="gna-mark__stroke"
            transform={`translate(185.676042, ${y})`}
            d={d}
          />
        ))}
        <path id="gna-n" className="gna-mark__stroke" transform="translate(195.217385, 970.827887)" d={PATH_N} />
        <path id="gna-a" className="gna-mark__stroke" transform="translate(813.134028, 970.827887)" d={PATH_A} />
      </g>

      {/* Le point doré. Hors du groupe pour garder sa couleur propre, mais avec
          la classe __stroke pour être tracé et rempli comme le reste.
          Sa teinte passe par une variable CSS : l'entrance le peint en encre,
          faute de quoi il serait or sur le fond or de l'overlay — invisible. */}
      <path
        ref={dotRef}
        id="gna-dot"
        className="gna-mark__stroke gna-mark__dot"
        d={PATH_DOT}
        fill={solid ? 'var(--gna-mark-dot, #fdb800)' : 'none'}
        stroke={solid ? 'none' : 'currentColor'}
        strokeWidth={solid ? undefined : strokeWidth}
      />
    </svg>
  );
}

/**
 * Palette du site — trois couleurs, et une hiérarchie qui ne bouge pas.
 *
 *   ENCRE  le fond, partout. C'est elle qui domine.
 *   BLANC  présent en permanence mais jamais dominant : le monogramme, les
 *          textes, les lignes du quadrillé. Il vit surtout en transparence sur
 *          l'encre (cf. WHITE_ALPHA) — c'est ce qui l'empêche d'écraser la page.
 *   OR     l'accent, rare par définition : le point du monogramme, la sélection.
 *
 * Ces constantes sont la référence ; les composants les écrivent en dur dans
 * leur bloc <style> (pas de moteur de thème sur ce projet), mais toute nouvelle
 * valeur doit sortir d'ici.
 */

export const INK = '#0a0a0a';
export const WHITE = '#ffffff';
export const GOLD = '#fdb800';

/**
 * Les paliers de blanc autorisés sur fond encre. Le blanc plein est réservé au
 * monogramme et aux titres : au-delà, il prend le dessus sur l'or.
 */
export const WHITE_ALPHA = {
  /** Monogramme, titres. */
  full: 'rgba(255, 255, 255, 1)',
  /** Textes courants, accroches. */
  text: 'rgba(255, 255, 255, 0.72)',
  /** Traits structurants — les lignes fortes du quadrillé. */
  rule: 'rgba(255, 255, 255, 0.20)',
  /** Trame de fond — les lignes fines du quadrillé. */
  mesh: 'rgba(255, 255, 255, 0.07)',
} as const;

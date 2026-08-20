import React from 'react';
import GnaMark from '../Brand/GnaMark';
import { ENTREES, LEGAL } from './MenuBurger';

/**
 * PiedDePage — le pied de page, repris de landonorris.com.
 *
 * Ce qui fait leur pied, et qu'on reprend ici :
 *
 *   1. un **panneau arrondi encastré**, en retrait de 17 px de chaque bord,
 *      posé sur un fond contrastant — et surtout la **découpe concave** de son
 *      arête haute, qui laisse dépasser un onglet central ; c'est la silhouette
 *      qui signe le pied, avant même son contenu ;
 *   2. une **image de marque géante au centre**, débordant par le bas, sur
 *      laquelle le titre passe par-dessus (chez eux le casque ; ici le
 *      monogramme, en filigrane) ;
 *   3. un **titre d'affiche**, avec un accent de couleur — chez eux le lime sur
 *      la seconde ligne, ici l'or sur le seul « & » ;
 *   4. **deux colonnes de liens** qui encadrent l'image, chacune coiffée d'une
 *      étiquette minuscule en capitales, les liens eux-mêmes en gras de 25 px ;
 *   5. une **pastille d'appel à l'action** centrée en bas du panneau ;
 *   6. une **barre légale hors du panneau** : mention à gauche, liens à droite.
 *
 * Les cotes viennent de leur pied relevé au navigateur à 1440 : panneau à
 * x = 17 sur 1407 de large, colonnes centrées à 245 et 1188 (soit les 1er et
 * 3e tiers), liens à 25 px / 800, pas vertical de 28 px, étiquettes à 14 px,
 * pastille de 171 × 40 à 7,2 px de rayon.
 *
 * ⚠️ Ce qui n'est **pas** repris : leur bichromie. Le pied de landonorris pose
 * un panneau sombre sur un fond clair ; ici le blanc ne doit jamais dominer
 * (cf. `lib/palette.ts`), donc le panneau est une encre à peine relevée sur
 * l'encre du site, tenue par un filet blanc à 7 %. L'or reste rare : le « & »
 * du titre, la pastille, les survols.
 *
 * Deux écarts demandés par Jean-Chérif le 16 août 2026, après l'avoir vu à
 * l'écran :
 *   - le titre tient **sur une seule ligne** et reste **blanc, sauf le « & »**.
 *     Leur seconde ligne entièrement colorée mettait trop d'or d'un coup ;
 *   - la pastille remonte **au-dessus des colonnes**, entre le titre et elles.
 *     En bas du panneau elle tombait en plein sur le filigrane, à toutes les
 *     largeurs — le monogramme lui passait au travers.
 */

/** Le retrait du panneau, comme chez eux. */
const RETRAIT = 17;
/** Le rayon des angles — et donc celui des congés de la découpe. */
const RAYON = 28;

const ENCRE = '#0a0a0a';
const PANNEAU = '#111111';
const OR = '#fdb800';

const CSS = `
  .gna-pied { position: relative; background: ${ENCRE};
    font-family: 'Satoshi', 'Inter', sans-serif; }

  /* ── Le panneau et sa découpe ───────────────────────────────────────── */
  /* L'onglet est une boîte posée au-dessus du panneau ; les deux congés qui le
     raccordent sont des carrés dont on creuse un quart de disque au gradient.
     C'est ce raccord concave qui fait la silhouette — sans lui, ce n'est plus
     qu'un rectangle arrondi de plus. */
  .gna-pied__onglet { position: relative; height: 44px; width: min(232px, 46vw); margin: 0 auto;
    background: ${PANNEAU}; border-radius: ${RAYON}px ${RAYON}px 0 0; }
  .gna-pied__onglet::before, .gna-pied__onglet::after {
    content: ""; position: absolute; bottom: 0; width: ${RAYON}px; height: ${RAYON}px; }
  .gna-pied__onglet::before { left: -${RAYON}px;
    background: radial-gradient(circle at top left, transparent ${RAYON}px, ${PANNEAU} ${RAYON}px); }
  .gna-pied__onglet::after { right: -${RAYON}px;
    background: radial-gradient(circle at top right, transparent ${RAYON}px, ${PANNEAU} ${RAYON}px); }

  /* Les angles hauts restent arrondis : la découpe ne mord qu'au milieu, de
     part et d'autre de l'onglet — c'est la silhouette de leur panneau. */
  /* Le bas du panneau ne porte plus la pastille : c'est ce creux qui laisse le
     filigrane se déployer, et il faut donc le tenir en dur. */
  .gna-pied__panneau { position: relative; overflow: hidden;
    margin: -1px ${RETRAIT}px ${RETRAIT}px;
    padding: 64px 24px clamp(84px, 11vw, 158px);
    background: ${PANNEAU}; border-radius: ${RAYON}px; }
  @media (min-width: 900px) { .gna-pied__panneau { padding-top: 88px; padding-inline: 40px; } }

  /* Le monogramme en filigrane, débordant par le bas comme leur casque. Il
     occupe le vide entre les deux colonnes : sans lui, le pied est creux.
     La variable --gna-mark-dot éteint le point doré : sinon il perce le
     filigrane d'un disque or à pleine intensité. */
  .gna-pied__filigrane { position: absolute; left: 50%; bottom: -5%;
    width: min(56%, 660px); transform: translateX(-50%);
    color: rgba(255, 255, 255, 0.05); --gna-mark-dot: currentColor;
    pointer-events: none; }

  .gna-pied__dedans { position: relative; z-index: 1;
    max-width: 1407px; margin: 0 auto; }

  /* ── Le titre d'affiche ─────────────────────────────────────────────── */
  /* Une seule ligne, à toutes les largeurs : le plancher du clamp est calé pour
     que les 23 signes tiennent encore dans le panneau à 390 px, sinon le
     nowrap les ferait déborder sous la découpe. */
  .gna-pied__titre { margin: 0; text-align: center; white-space: nowrap;
    font-size: clamp(1.45rem, 5.6vw, 4.4rem); font-weight: 700;
    letter-spacing: -0.035em; line-height: 1.02;
    color: rgba(255, 255, 255, 0.92); }
  /* L'or ne prend que l'esperluette — le nom, lui, reste blanc. */
  .gna-pied__titre em { font-style: normal; color: ${OR}; }

  /* ── Les deux colonnes qui encadrent le filigrane ───────────────────── */
  /* Trois tiers : les liens occupent le premier et le dernier, le filigrane
     respire au milieu. Sous 900, la colonne du milieu n'a plus lieu d'être. */
  .gna-pied__colonnes { display: grid; grid-template-columns: 1fr 1fr 1fr;
    margin-top: 72px; }
  .gna-pied__colonnes > :last-child { grid-column: 3; }
  @media (max-width: 899px) {
    .gna-pied__colonnes { grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 48px; }
    .gna-pied__colonnes > :last-child { grid-column: 2; }
  }
  /* Sur un téléphone, deux colonnes cassent les libellés en trois lignes
     (« QUI / SOMMES- / NOUS ») : on empile. */
  @media (max-width: 639px) {
    .gna-pied__colonnes { grid-template-columns: 1fr; gap: 40px; }
    .gna-pied__colonnes > :last-child { grid-column: 1; }
  }

  .gna-pied__colonne { display: flex; flex-direction: column; align-items: center; }
  @media (max-width: 899px) { .gna-pied__colonne { align-items: flex-start; } }

  .gna-pied__etiquette { font-size: 0.8rem; letter-spacing: 0.1em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); }

  .gna-pied__liste { list-style: none; margin: 20px 0 0; padding: 0;
    display: flex; flex-direction: column; align-items: inherit; gap: 4px; }

  .gna-pied__lien { display: inline-block; font-size: clamp(1.25rem, 5vw, 1.5rem); font-weight: 800;
    text-transform: uppercase; letter-spacing: -0.01em; line-height: 1.16;
    text-decoration: none; color: rgba(255, 255, 255, 0.92);
    transition: color 200ms ease; }
  .gna-pied__lien:hover { color: ${OR}; }
  .gna-pied__lien:focus-visible { outline: 2px solid ${OR}; outline-offset: 4px; }
  /* Le lien d'accent sous la colonne — leur « STORE » en lime. */
  .gna-pied__lien.is-accent { margin-top: 20px; font-size: 1rem; color: ${OR}; }
  .gna-pied__lien.is-accent:hover { color: rgba(255, 255, 255, 0.92); }
  /* Une adresse de courriel ne se met pas en capitales. */
  .gna-pied__lien.is-courriel { text-transform: none; font-size: 1.25rem;
    letter-spacing: -0.02em; word-break: break-word; }

  /* ── La pastille, sous le titre ─────────────────────────────────────── */
  /* Chez landonorris elle ferme le panneau ; ici le filigrane occupe ce bas et
     elle lui passait dessus. Elle se pose donc entre le titre et les colonnes,
     là où rien ne la contrarie. */
  .gna-pied__pastille { display: inline-flex; align-items: center; gap: 8px;
    margin: 36px auto 0; padding: 0 18px; height: 40px; border-radius: 7.2px;
    background: ${OR}; color: ${ENCRE};
    font-size: 0.875rem; font-weight: 700; letter-spacing: 0.02em;
    text-transform: uppercase; text-decoration: none;
    transition: background 200ms ease; }
  .gna-pied__pastille:hover { background: rgba(255, 255, 255, 0.92); }
  .gna-pied__pastille:focus-visible { outline: 2px solid ${OR}; outline-offset: 4px; }
  .gna-pied__centrer { display: flex; justify-content: center; }

  /* ── La barre légale, hors du panneau ───────────────────────────────── */
  .gna-pied__legal { display: flex; flex-wrap: wrap; justify-content: space-between;
    gap: 12px 24px; padding: 0 ${RETRAIT + 23}px 22px;
    font-size: 0.8rem; color: rgba(255, 255, 255, 0.42); }
  .gna-pied__legal nav { display: flex; flex-wrap: wrap; gap: 24px; }
  .gna-pied__legal a { color: inherit; text-decoration: none; transition: color 200ms ease; }
  .gna-pied__legal a:hover { color: ${OR}; }
`;

/**
 * Rend le titre en ne donnant l'or qu'aux esperluettes : tout le reste — nom et
 * ponctuation — garde le blanc. Le titre reste ainsi une simple chaîne, et une
 * signature de marque sans « & » n'aura tout bonnement pas d'accent.
 */
const accentuerEsperluette = (texte: string) =>
  texte.split('&').flatMap((bout, i) => (i === 0 ? [bout] : [<em key={i}>&amp;</em>, bout]));

type Props = {
  /**
   * Le titre d'affiche, sur une seule ligne — seul le « & » prend l'or. Par
   * défaut le nom de la maison : ⚠️ c'est l'emplacement d'une signature de
   * marque, à remplacer par la formule que Jean-Chérif retiendra (chez
   * landonorris, « Always bringing the fight. »).
   *
   * ⚠️ Il tient sur une ligne quoi qu'il arrive (`white-space: nowrap`) : une
   * formule sensiblement plus longue demandera de rebaisser le plancher du
   * `clamp` de `.gna-pied__titre`, sinon elle débordera du panneau.
   */
  titre?: string;
  courriel?: string;
};

export default function PiedDePage({
  titre = 'Groupe Nolet & Andrews.',
  courriel = 'info@noletandrews.ca',
}: Props) {
  const annee = new Date().getFullYear();

  return (
    <footer className="gna-pied">
      <style>{CSS}</style>

      <div className="gna-pied__onglet" />

      <div className="gna-pied__panneau">
        <GnaMark variant="solid" className="gna-pied__filigrane" />

        <div className="gna-pied__dedans">
          <h2 className="gna-pied__titre">{accentuerEsperluette(titre)}</h2>

          <div className="gna-pied__centrer">
            <a className="gna-pied__pastille" href="/contact">
              Démarrer un projet
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="gna-pied__colonnes">
            <div className="gna-pied__colonne">
              <span className="gna-pied__etiquette">Pages</span>
              <ul className="gna-pied__liste">
                {ENTREES.map(({ libelle, href }) => (
                  <li key={href}>
                    <a className="gna-pied__lien" href={href}>
                      {libelle}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="gna-pied__colonne">
              <span className="gna-pied__etiquette">Nous joindre</span>
              <ul className="gna-pied__liste">
                <li>
                  <a className="gna-pied__lien is-courriel" href={`mailto:${courriel}`}>
                    {courriel}
                  </a>
                </li>
              </ul>
              <a className="gna-pied__lien is-accent" href="/contact">
                Formulaire de contact
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="gna-pied__legal">
        <span>© {annee} Groupe Nolet &amp; Andrews. Tous droits réservés.</span>
        <nav aria-label="Liens légaux">
          {LEGAL.map(({ libelle, href }) => (
            <a key={href} href={href}>
              {libelle}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}

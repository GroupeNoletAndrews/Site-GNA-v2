import React from 'react';

/**
 * BandeauConfiance — la bande « ils nous ont fait confiance ».
 *
 * Reprise de la mécanique de pointlaz.com, où la même bande sert **deux fois** :
 * en pied de méga-menu (`.mega-menu_clients_component`) et en pied de page
 * (`.footer_clients_component`). Mêmes mesures relevées sur leur site à 1440 :
 * marges de 40 px, logos de 165 × 33, gouttière de 32, rangée unique, pas de
 * défilement — la sobriété fait le travail.
 *
 * ⚠️ LOGOS PROVISOIRES. Jean-Chérif fournira les vrais. Ceux d'ici sont des
 * marques réelles sans aucun rapport avec GNA, posées pour juger la mise en
 * page (`public/logos-clients/*.svg`). Pour les remplacer : déposer les SVG
 * dans ce même dossier et remettre `CLIENTS` à jour. Aucun autre fichier à
 * toucher.
 *
 * Les logos sont blanchis en CSS (`brightness(0) invert(1)`) : quelle que soit
 * la couleur du fichier fourni, la bande reste en blanc de charte, jamais
 * dominant (cf. `lib/palette.ts`). Le survol lève l'opacité — pas de couleur,
 * l'or reste rare.
 */

export type Client = { nom: string; fichier: string };

/** Provisoire — à remplacer par les vrais clients de GNA. */
export const CLIENTS: Client[] = [
  { nom: 'Airbnb', fichier: '/logos-clients/airbnb.svg' },
  { nom: 'Asana', fichier: '/logos-clients/asana.svg' },
  { nom: 'Dropbox', fichier: '/logos-clients/dropbox.svg' },
  { nom: 'Figma', fichier: '/logos-clients/figma.svg' },
  { nom: 'Shopify', fichier: '/logos-clients/shopify.svg' },
  { nom: 'Slack', fichier: '/logos-clients/slack.svg' },
  { nom: 'Spotify', fichier: '/logos-clients/spotify.svg' },
  { nom: 'Stripe', fichier: '/logos-clients/stripe.svg' },
];

const CSS = `
  .gna-confiance { width: 100%; }

  .gna-confiance__liste { list-style: none; margin: 0; padding: 0;
    display: grid; grid-template-columns: repeat(var(--colonnes, 4), 1fr);
    align-items: center; column-gap: 32px; row-gap: 28px; }
  @media (min-width: 900px) { .gna-confiance__liste { grid-template-columns: repeat(var(--colonnes-large, 8), 1fr); } }

  .gna-confiance__logo { display: block; width: 100%; height: 33px;
    object-fit: contain; object-position: center;
    /* Le fichier peut arriver dans n'importe quelle couleur : on le ramène au
       blanc, puis on le pose à l'opacité des textes courants. */
    filter: brightness(0) invert(1); opacity: 0.55;
    transition: opacity 240ms ease; }
  .gna-confiance__item:hover .gna-confiance__logo { opacity: 1; }

  /* Sur une seule rangée, les deux logos des extrémités se calent sur les bords
     de la grille : centrés dans leur cellule, ils rentreraient vers l'intérieur
     et la bande ne serait plus alignée sur les filets. */
  @media (min-width: 900px) {
    .gna-confiance__item:first-child .gna-confiance__logo { object-position: left center; }
    .gna-confiance__item:last-child .gna-confiance__logo { object-position: right center; }
  }

  /* ── Variante « section », pour l'accueil ────────────────────────────── */
  .gna-confiance--section { padding: 88px 24px 96px; }
  @media (min-width: 640px) { .gna-confiance--section { padding: 112px 40px 120px; } }

  .gna-confiance__cadre { max-width: 1440px; margin: 0 auto; }

  .gna-confiance__intro { display: block; margin: 0 0 44px;
    font-family: 'Satoshi', 'Inter', sans-serif; font-size: 0.82rem;
    letter-spacing: 0.14em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); }

  .gna-confiance__filet { height: 1px; width: 100%; margin-bottom: 44px;
    background: rgba(255, 255, 255, 0.20); }
`;

type Props = {
  /**
   * `section` pour l'accueil (filet, sur-titre, respiration verticale) ;
   * `nu` pour l'insérer dans une mise en page qui gère déjà ses marges — c'est
   * le cas du pied de menu.
   */
  variante?: 'section' | 'nu';
  /** Le sur-titre de la variante `section`. */
  intro?: string;
  className?: string;
};

export default function BandeauConfiance({
  variante = 'section',
  intro = 'Ils nous ont fait confiance',
  className = '',
}: Props) {
  const liste = (
    <ul className="gna-confiance__liste">
      {CLIENTS.map(({ nom, fichier }) => (
        <li key={nom} className="gna-confiance__item">
          <img className="gna-confiance__logo" src={fichier} alt={nom} loading="lazy" />
        </li>
      ))}
    </ul>
  );

  if (variante === 'nu') {
    return (
      <div className={`gna-confiance ${className}`}>
        <style>{CSS}</style>
        {liste}
      </div>
    );
  }

  return (
    <section
      className={`gna-confiance gna-confiance--section ${className}`}
      aria-label={intro}
    >
      <style>{CSS}</style>
      <div className="gna-confiance__cadre">
        <span className="gna-confiance__intro">{intro}</span>
        <div className="gna-confiance__filet" />
        {liste}
      </div>
    </section>
  );
}

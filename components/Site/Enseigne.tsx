import React from 'react';
import GnaMark from '../Brand/GnaMark';

/**
 * Enseigne — le monogramme, en haut à gauche, sur toutes les pages.
 *
 * Il est à la **même taille que dans le menu** (116 px, cf. `.gna-menu__mark`) :
 * c'est le même objet, il ne doit pas changer de corps selon qu'on regarde la
 * page ou le menu.
 *
 * Il passe **sous** le menu (z-index 100 contre 110 pour le voile) : quand le
 * panneau se déroule, l'enseigne disparaît derrière lui et c'est le monogramme
 * du pied de menu qui prend le relais. Deux logos ne sont jamais visibles en
 * même temps.
 *
 * L'enseigne a un temps porté une bulle de bande dessinée annonçant que les
 * briques du hero mènent quelque part. Elle est partie où elle a plus de sens :
 * sur **le bonhomme qui tient un téléphone**, dans la scène — c'est lui qui a
 * l'appareil, donc lui qui parle. Voir `components/Home/VoxelHero`.
 */

const CSS = `
  .gna-enseigne { position: fixed; z-index: 100; top: 18px; left: 20px; line-height: 0; }
  @media (min-width: 640px) { .gna-enseigne { top: 24px; left: 28px; } }

  .gna-enseigne__lien { display: block; line-height: 0; }
  .gna-enseigne__lien:focus-visible { outline: 2px solid #fdb800; outline-offset: 6px; border-radius: 4px; }
  /* 116 px : la mesure du monogramme du menu, reprise telle quelle. */
  .gna-enseigne__mark { width: 116px; color: #ffffff; }

  @media (max-width: 560px) { .gna-enseigne__mark { width: 92px; } }
`;

export default function Enseigne({ href = '/' }: { href?: string }) {
  return (
    <div className="gna-enseigne">
      <style>{CSS}</style>
      <a className="gna-enseigne__lien" href={href} aria-label="Groupe Nolet & Andrews — accueil">
        <GnaMark variant="solid" className="gna-enseigne__mark" />
      </a>
    </div>
  );
}

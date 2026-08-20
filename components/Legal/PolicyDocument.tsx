import React from 'react';
import { SECTIONS } from './policyContent';

/**
 * PolicyDocument — la politique posée en colonne, sans mise en scène.
 *
 * C'est le même bloc dans les deux cas : derrière le mur de carrés sur grand
 * écran (`PolicyWall`), et seul dans le flux de la page sur petit écran ou en
 * mouvement réduit. Il ne sait rien du défilement — il se contente d'être
 * lisible et mesurable.
 *
 * `data-section` est le seul point d'accroche laissé à l'extérieur : le mur y
 * lit la position de chaque section pour dire laquelle est en train d'être lue.
 *
 * Pas de numérotation ni de pastille : un filet blanc et de l'air séparent les
 * sections, rien d'autre.
 */

const CSS = `
  .gna-doc { font-family: 'Satoshi', 'Inter', sans-serif; }

  .gna-doc__sec + .gna-doc__sec { margin-top: 44px; padding-top: 44px;
    border-top: 1px solid rgba(255, 255, 255, 0.08); }

  .gna-doc__titre { font-size: 1.02rem; font-weight: 500; letter-spacing: -0.015em;
    line-height: 1.3; color: rgba(255, 255, 255, 0.94); margin: 0 0 16px; }

  /* Blanc à 72 % (WHITE_ALPHA.text) : le texte courant du site. */
  .gna-doc__p { font-size: 0.945rem; line-height: 1.72; letter-spacing: -0.002em;
    color: rgba(255, 255, 255, 0.72); margin: 0; max-width: 62ch; }
  .gna-doc__p + .gna-doc__p { margin-top: 14px; }
  .gna-doc__p strong { color: rgba(255, 255, 255, 0.92); font-weight: 500; }
  .gna-doc__p a { color: #fdb800; text-decoration: underline; text-underline-offset: 3px; }

  @media (max-width: 640px) {
    .gna-doc__sec + .gna-doc__sec { margin-top: 36px; padding-top: 36px; }
    .gna-doc__p { font-size: 0.9rem; }
  }
`;

export default function PolicyDocument() {
  return (
    <div className="gna-doc">
      <style>{CSS}</style>
      {SECTIONS.map((section, i) => (
        <section key={section.id} id={section.id} data-section={i} className="gna-doc__sec">
          <h2 className="gna-doc__titre">{section.titre}</h2>
          {section.paragraphes.map((paragraphe, j) => (
            <p key={j} className="gna-doc__p">
              {paragraphe}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}

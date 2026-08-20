import React from 'react';
import { SECTIONS } from './policyContent';
import { BARRES } from './PolicyWall';

/**
 * PolicyIndex — le sommaire et le curseur, sous le monogramme.
 *
 * Il ne fait que rendre compte : quelle section le mur vient de démurer, et où
 * l'on en est dans la piste de défilement. Rien n'y est cliquable — c'est un
 * repère, pas une navigation.
 *
 * L'or n'y paraît que deux fois : la flèche de la section lue, et les barres
 * franchies du curseur. C'est le seul endroit de la page où la couleur bouge.
 */

const CSS = `
  .gna-index { font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    display: flex; flex-direction: column; gap: 5px; }

  .gna-index__item { position: relative; padding-left: 15px; font-size: 11px; line-height: 1.35;
    letter-spacing: 0.02em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.28); transition: color 0.3s ease; }
  .gna-index__item--on { color: rgba(255, 255, 255, 0.92); }
  .gna-index__item--on::before { content: "→"; position: absolute; left: 0; color: #fdb800; }

  .gna-index__jauge { display: flex; align-items: center; gap: 3px; height: 18px;
    margin-top: 18px; max-width: 260px; }
  .gna-index__jauge i { flex: 1 1 auto; width: 1px; height: 6px; border-radius: 1px;
    background: rgba(255, 255, 255, 0.14);
    transition: height 0.25s ease, background 0.25s ease; }
  .gna-index__jauge i.on { height: 14px; background: #fdb800; }
`;

type PolicyIndexProps = {
  /** Rang de la section lue. */
  section: number;
  /** Nombre de barres franchies, sur `BARRES`. */
  pas: number;
};

export default function PolicyIndex({ section, pas }: PolicyIndexProps) {
  return (
    <div className="gna-index" aria-hidden="true">
      <style>{CSS}</style>
      {SECTIONS.map((s, i) => (
        <span
          key={s.id}
          className={`gna-index__item${i === section ? ' gna-index__item--on' : ''}`}
        >
          {s.court}
        </span>
      ))}
      <div className="gna-index__jauge">
        {Array.from({ length: BARRES }, (_, i) => (
          <i key={i} className={i < pas ? 'on' : undefined} />
        ))}
      </div>
    </div>
  );
}

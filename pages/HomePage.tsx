import React, { useEffect, useRef, useState } from 'react';
import Entrance from '../components/Brand/Entrance';
import GnaMark from '../components/Brand/GnaMark';

/**
 * HomePage — la coquille qui remplace le mode maintenance.
 *
 * VOLONTAIREMENT VIDE. Elle ne contient que ce qui est déjà validé : le fond
 * encre, l'entrance et le monogramme. Aucune section, aucun texte, aucune mise
 * en page inventée — la direction artistique vient de Jean-Chérif, pas d'ici.
 *
 * Le point doré du monogramme sert de cible à la contraction du disque or en
 * fin d'entrance : c'est pour ça qu'il porte une ref.
 */

const CSS = `
  html, body, #root { background-color: #0a0a0a !important; }
  .gna-home ::selection { background-color: #fdb800; color: #0a0a0a; }
  .gna-home__grain::before { content: ""; position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0.05;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
`;

export default function HomePage() {
  const [introComplete, setIntroComplete] = useState(false);
  const dotRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    document.title = 'Groupe Nolet & Andrews';
  }, []);

  return (
    <div className="gna-home gna-home__grain flex min-h-screen flex-col items-center justify-center bg-[#0a0a0a] text-white">
      <style>{CSS}</style>
      {!introComplete && (
        <Entrance targetRef={dotRef} onComplete={() => setIntroComplete(true)} />
      )}

      <GnaMark
        variant="solid"
        dotRef={dotRef}
        className="w-[min(70vw,560px)] text-white"
      />
    </div>
  );
}

import React, { useEffect } from 'react';
import TeamShowcase from '../components/Team/TeamShowcase';
import CookieNotice from '../components/Legal/CookieNotice';

/**
 * TeamPage — la page de présentation de l'équipe.
 *
 * Pas d'entrance ici : la séquence de marque ne se joue que sur l'accueil. La
 * page s'ouvre donc directement sur le défilé de figurines.
 */

const CSS = `
  html, body, #root { background-color: #0a0a0a !important; }
  .gna-equipe ::selection { background-color: #fdb800; color: #0a0a0a; }
  .gna-equipe__grain::before { content: ""; position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0.05;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
`;

export default function TeamPage() {
  useEffect(() => {
    document.title = 'Équipe — Groupe Nolet & Andrews';
  }, []);

  return (
    <div className="gna-equipe gna-equipe__grain min-h-screen bg-[#0a0a0a] text-white">
      <style>{CSS}</style>

      <TeamShowcase />

      <CookieNotice play politiqueHref="/politique-confidentialite" />
    </div>
  );
}

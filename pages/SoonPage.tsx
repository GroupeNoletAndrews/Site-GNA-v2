import React, { useEffect } from 'react';
import GnaMark from '../components/Brand/GnaMark';

/**
 * SoonPage — la page servie aux chemins que le menu annonce mais qui n'existent
 * pas encore (`/qui-sommes-nous`, `/carrieres`, `/contact`, `/projets`).
 *
 * Elle existe pour une seule raison : sans elle, l'aiguillage retombait sur la
 * politique de confidentialité, et cliquer « Nos projets » affichait un texte
 * juridique. Volontairement nue — c'est un écriteau, pas une mise en page.
 */

const CSS = `
  html, body, #root { background-color: #0a0a0a !important; }
  .gna-soon ::selection { background-color: #fdb800; color: #0a0a0a; }
  .gna-soon__texte { font-family: 'Satoshi', 'Inter', sans-serif; }
`;

/** Le nom lisible du chemin, pour que l'écriteau dise de quoi il parle. */
const TITRES: Record<string, string> = {
  '/qui-sommes-nous': 'Qui sommes-nous',
  '/carrieres': 'Carrières',
  '/contact': 'Contact',
  '/projets': 'Nos projets',
};

export default function SoonPage() {
  const chemin =
    typeof window === 'undefined' ? '' : window.location.pathname.replace(/\/+$/, '');
  const titre = TITRES[chemin] ?? 'Cette page';

  useEffect(() => {
    document.title = `${titre} — Groupe Nolet & Andrews`;
  }, [titre]);

  return (
    <div className="gna-soon flex min-h-screen flex-col items-center justify-center gap-8 bg-[#0a0a0a] px-8 text-white">
      <style>{CSS}</style>
      <GnaMark variant="solid" className="w-[min(60vw,300px)] text-white" />
      <p className="gna-soon__texte text-center text-lg text-white/60">
        {titre} — en préparation.
      </p>
      <a
        href="/"
        className="gna-soon__texte text-sm text-[#fdb800] underline underline-offset-4"
      >
        Revenir à l'accueil
      </a>
    </div>
  );
}

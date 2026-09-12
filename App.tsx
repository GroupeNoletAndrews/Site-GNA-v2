import React from 'react';
import { I18nProvider } from './contexts/I18nContext';
import HomePage from './pages/HomePage';
import PrivacyPage from './pages/PrivacyPage';
import TeamPage from './pages/TeamPage';
import ContactPage from './pages/ContactPage';
import ProjetsPage from './pages/ProjetsPage';
import SoonPage from './pages/SoonPage';
import MenuBurger from './components/Site/MenuBurger';
import Enseigne from './components/Site/Enseigne';

/**
 * App Component
 *
 * Aiguillage minimal sur le chemin de l'URL — il n'y a pas de routeur sur ce
 * projet, et cinq pages ne le justifient pas encore. Quand il en faudra un
 * vrai (liens sans rechargement, transitions), c'est ici qu'il se branchera.
 *
 * L'accueil est revenu à la racine le 16 août 2026, une fois le hero en voxels
 * en place ; `/accueil` reste un alias. La politique a repris son chemin propre.
 * « Nos projets » a rejoint l'aiguillage le 11 septembre 2026.
 *
 * ⚠️ Les chemins profonds n'existent qu'au prix de la réécriture SPA ajoutée
 * dans `vercel.json` : sans elle, `/equipe` renvoie une 404 en production.
 */

const PAGES: Record<string, React.ComponentType> = {
  '/': HomePage,
  '/accueil': HomePage,
  '/politique-confidentialite': PrivacyPage,
  '/equipe': TeamPage,
  '/contact': ContactPage,
  '/projets': ProjetsPage,
};

/**
 * Tout chemin inconnu tombe sur `SoonPage` et non sur la politique : le menu
 * annonce des pages qui n'existent pas encore, et cliquer « Carrières » ne
 * doit pas afficher un texte juridique.
 */
function resoudre(): React.ComponentType {
  if (typeof window === 'undefined') return PrivacyPage;
  const chemin = window.location.pathname.replace(/\/+$/, '') || '/';
  return PAGES[chemin] ?? SoonPage;
}

function App() {
  const Page = resoudre();
  return (
    <I18nProvider>
      {/* L'enseigne et le menu encadrent la page : monogramme à gauche,
          hamburger à droite, sur toutes les pages. */}
      <Enseigne />
      <Page />
      <MenuBurger />
    </I18nProvider>
  );
}

export default App;

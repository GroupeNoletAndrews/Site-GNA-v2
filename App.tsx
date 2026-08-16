import React from 'react';
import { I18nProvider } from './contexts/I18nContext';
import HomePage from './pages/HomePage';

/**
 * App Component
 *
 * Mode maintenance désactivé le 16 août 2026 : c'est HomePage qui rend
 * désormais, une coquille volontairement vide (fond encre + entrance +
 * monogramme) en attendant la direction artistique du nouveau site.
 *
 * `pages/MaintenancePage.tsx` reste sur le disque comme filet de sécurité :
 * pour le réactiver, réimporter et rendre MaintenancePage à la place.
 */

function App() {
  return (
    <I18nProvider>
      <HomePage />
    </I18nProvider>
  );
}

export default App;

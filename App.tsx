import React from 'react';
import { I18nProvider } from './contexts/I18nContext';
import MaintenancePage from './pages/MaintenancePage';

/**
 * App Component
 *
 * Le front a été remis à zéro : il ne reste que la page de maintenance, qui
 * porte l'entrance (mots + glitch + contraction du cercle or) et la palette
 * encre #0a0a0a / or #fdb800. Le nouveau site viendra se brancher ici.
 */

function App() {
  return (
    <I18nProvider>
      <MaintenancePage />
    </I18nProvider>
  );
}

export default App;

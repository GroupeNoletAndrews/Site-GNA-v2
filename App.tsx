import React from 'react';
import { I18nProvider } from './contexts/I18nContext';
import LandingPage from './pages/LandingPage';
import MaintenancePage from './pages/MaintenancePage';

/**
 * App Component
 *
 * Functions as the layout wrapper and router.
 * Since this is a SPA landing page, we render LandingPage directly.
 */

// Bascule maintenance : true → le site est remplacé par la page de
// maintenance (entrance + palette gnav4). Repasser à false pour restaurer.
const MAINTENANCE_MODE = true;

function App() {
  return (
    <I18nProvider>
      {MAINTENANCE_MODE ? <MaintenancePage /> : <LandingPage />}
    </I18nProvider>
  );
}

export default App;
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Entrance from '../components/Brand/Entrance';
import Hero from '../components/Home/Hero';
import PolicyWall from '../components/Legal/PolicyWall';
import PolicyIndex from '../components/Legal/PolicyIndex';
import PolicyDocument from '../components/Legal/PolicyDocument';
import CookieNotice from '../components/Legal/CookieNotice';

/**
 * PrivacyPage — la politique de confidentialité.
 *
 * Elle reprend le hero de l'accueil (entrance, monogramme qui se range à
 * gauche, quadrillé à droite) : sous le logo, le titre remplace l'accroche et
 * le sommaire dit où l'on en est. À droite, le quadrillé n'est plus un décor —
 * c'est un mur de carrés pleins qui cache la politique et se dissout au
 * défilement, voir `components/Legal/PolicyWall.tsx`.
 *
 * Le hero est donc collant, sur une piste dont la hauteur est réclamée par le
 * mur : c'est lui qui sait ce qu'il faut de course pour dérouler tout le texte.
 * Rien d'autre ne défile — la colonne de gauche ne bouge pas de l'écran.
 *
 * En dessous de `lg`, et en mouvement réduit, la mise en scène tombe : le hero
 * reprend son quadrillé et la politique se lit dans le flux de la page. Le mur
 * demande une colonne haute et large, et une captation du défilement qui n'a
 * pas sa place sur un téléphone.
 *
 * Le texte, lui, vit à part dans `components/Legal/policyContent.tsx`.
 */

const MISE_A_JOUR = '16 août 2026';

/** En dessous de ça, ou en mouvement réduit, on sert la version qui se lit. */
const REPLI = '(max-width: 1023px), (prefers-reduced-motion: reduce)';

const CSS = `
  html, body, #root { background-color: #0a0a0a !important; }
  .gna-legal ::selection { background-color: #fdb800; color: #0a0a0a; }
  .gna-legal__grain::before { content: ""; position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0.05;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }

  .gna-legal__title { font-family: 'Satoshi', 'Inter', sans-serif; font-weight: 600;
    letter-spacing: -0.035em; line-height: 1.05; color: #ffffff; }
  .gna-legal__date { font-family: 'Satoshi', 'Inter', sans-serif; font-weight: 400;
    color: rgba(255, 255, 255, 0.45); }
`;

const repli = () => typeof window !== 'undefined' && window.matchMedia(REPLI).matches;

export default function PrivacyPage() {
  const [introComplete, setIntroComplete] = useState(false);
  const [simple, setSimple] = useState(repli);
  /** Course réclamée par le mur, en pixels, à ajouter aux 100 vh de la piste. */
  const [course, setCourse] = useState(0);
  const [avancee, setAvancee] = useState({ section: 0, pas: 0 });
  const dotRef = useRef<SVGPathElement>(null);
  const pisteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = 'Politique de confidentialité — Groupe Nolet & Andrews';
  }, []);

  // Le navigateur restaure le défilement d'une visite à l'autre : l'entrance se
  // jouerait alors au milieu de la piste, sur un mur déjà à moitié dissous.
  useEffect(() => {
    const avant = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    return () => {
      window.history.scrollRestoration = avant;
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia(REPLI);
    const lire = () => setSimple(mq.matches);
    mq.addEventListener('change', lire);
    return () => mq.removeEventListener('change', lire);
  }, []);

  const majAvancee = useCallback((section: number, pas: number) => {
    setAvancee((a) => (a.section === section && a.pas === pas ? a : { section, pas }));
  }, []);

  const titre = (
    <>
      <h1 className="gna-legal__title text-3xl sm:text-4xl">Politique de confidentialité</h1>
      <p className="gna-legal__date mt-4 text-sm">Mise à jour le {MISE_A_JOUR}</p>
    </>
  );

  if (simple) {
    return (
      <div className="gna-legal gna-legal__grain min-h-screen bg-[#0a0a0a] text-white">
        <style>{CSS}</style>
        {!introComplete && (
          <Entrance targetRef={dotRef} onComplete={() => setIntroComplete(true)} />
        )}

        <Hero dotRef={dotRef} play={introComplete}>
          {titre}
        </Hero>

        <main className="mx-auto w-full max-w-[70ch] px-8 pb-40 sm:px-12">
          <PolicyDocument />
        </main>

        {/* Sans lien « en savoir plus » : la politique est déjà à l'écran. */}
        <CookieNotice play={introComplete} />
      </div>
    );
  }

  return (
    <div className="gna-legal gna-legal__grain bg-[#0a0a0a] text-white">
      <style>{CSS}</style>
      {!introComplete && (
        <Entrance targetRef={dotRef} onComplete={() => setIntroComplete(true)} />
      )}

      <div ref={pisteRef} className="relative" style={{ height: `calc(100vh + ${course}px)` }}>
        <div className="sticky top-0 h-screen overflow-hidden">
          <Hero
            dotRef={dotRef}
            play={introComplete}
            grid={(play) => (
              <PolicyWall
                play={play}
                trackRef={pisteRef}
                onHauteur={setCourse}
                onAvancee={majAvancee}
              />
            )}
          >
            {titre}
            <div className="mt-10 hidden xl:block">
              <PolicyIndex section={avancee.section} pas={avancee.pas} />
            </div>
          </Hero>
        </div>
      </div>

      <CookieNotice play={introComplete} />
    </div>
  );
}

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import Entrance, { prefersReducedMotion } from '../components/Brand/Entrance';
import CookieNotice from '../components/Legal/CookieNotice';
import BandeauConfiance from '../components/Site/BandeauConfiance';
import PiedDePage from '../components/Site/PiedDePage';

/**
 * HomePage — l'accueil.
 *
 * L'entrance de marque se joue, puis la page s'ouvre sur le hero en voxels :
 * les cubes écrivent le monogramme, et les blocs dorés mènent aux pages du
 * site. Le disque or de l'entrance se contracte sur le point du monogramme
 * repris en pied de hero, d'où la ref.
 *
 * Three.js pèse lourd : le hero est chargé à la demande, pour que la politique
 * de confidentialité et la page équipe n'en héritent pas.
 *
 * L'ancien hero (le monogramme qui se range à gauche et le quadrillé qui se
 * trace) n'est pas perdu : `components/Home/Hero.tsx` sert toujours la page de
 * la politique.
 *
 * Depuis le 16 août 2026 la page **défile** : le hero occupe la première
 * hauteur d'écran, puis viennent les sections, à commencer par la bande des
 * clients. Deux conséquences à ne pas perdre de vue :
 *   - le défilement n'est verrouillé que pendant l'entrance, sinon le lecteur
 *     se retrouverait au milieu de la page avant même d'avoir vu le hero ;
 *   - le zoom à la molette d'OrbitControls est coupé dans `VoxelHero`, sans
 *     quoi la molette resterait captée par la scène 3D et la page ne
 *     descendrait jamais.
 */

const VoxelHero = React.lazy(() => import('../components/Home/VoxelHero'));

const CSS = `
  html, body, #root { background-color: #0a0a0a !important; }
  /* Verrouillé le temps de l'entrance seulement — voir l'en-tête du fichier. */
  body.gna-home--fige { overflow: hidden; }
  .gna-home ::selection { background-color: #fdb800; color: #0a0a0a; }

  /* ── Le hero, en deux colonnes ────────────────────────────────────────
     La pièce en briques ne prend plus toute la largeur : elle tient la
     droite, et la gauche présente la maison. Le rapport 42/58 laisse au
     texte de quoi tenir sur trois ou quatre lignes sans se hacher, et à la
     scène de quoi rester lisible — elle fait 1 400 unités de large, elle
     est la première à souffrir d'un rétrécissement. */
  .gna-home__hero { position: relative; width: 100%;
    height: 100vh; height: 100svh;
    display: grid; grid-template-columns: 42fr 58fr; align-items: stretch; }
  .gna-home__scene { position: relative; min-width: 0; }

  /* ── La colonne de gauche ─────────────────────────────────────────── */
  .gna-home__intro { display: flex; flex-direction: column; justify-content: center;
    gap: 22px; padding: 0 clamp(24px, 3.4vw, 64px);
    /* L'enseigne est fixée en haut à gauche : le texte lui laisse la place. */
    padding-top: 132px; padding-bottom: 48px;
    font-family: 'Satoshi', 'Inter', sans-serif; }

  .gna-home__sur { margin: 0; font-size: 11px; letter-spacing: 0.18em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.42); }

  /* Grotesque lourde et serrée, interligne court : la mesure d'opus-template,
     remise à la police de la maison. */
  .gna-home__titre { margin: 0; color: #ffffff;
    font-size: clamp(2.2rem, 4.3vw, 4.4rem); font-weight: 600;
    letter-spacing: -0.045em; line-height: 0.98; }

  .gna-home__texte { margin: 0; max-width: 40ch; font-size: 1rem; line-height: 1.6;
    color: rgba(255, 255, 255, 0.72); }

  /* Le lien souligné, sans pastille ni bouton. */
  .gna-home__lien { align-self: flex-start; margin-top: 6px;
    font-size: 0.92rem; font-weight: 500; color: #ffffff; text-decoration: none;
    padding-bottom: 4px; border-bottom: 1px solid rgba(255, 255, 255, 0.35);
    transition: color 220ms ease, border-color 220ms ease; }
  .gna-home__lien:hover { color: #fdb800; border-bottom-color: #fdb800; }
  .gna-home__lien:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  /* Ce qui paraît après l'entrance. */
  .gna-home__revele { opacity: 0; }

  /* ── Sous 1024 px, les deux colonnes s'empilent ───────────────────── */
  @media (max-width: 1023px) {
    .gna-home__hero { grid-template-columns: 1fr; grid-template-rows: auto 1fr;
      height: auto; min-height: 100vh; min-height: 100svh; }
    .gna-home__intro { padding-top: 118px; padding-bottom: 8px; gap: 16px; }
    .gna-home__scene { min-height: 56vh; }
  }

  .gna-home__grain::before { content: ""; position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0.05;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
`;

export default function HomePage() {
  const [introComplete, setIntroComplete] = useState(false);
  const dotRef = useRef<SVGPathElement>(null);
  const introRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = 'Groupe Nolet & Andrews';
  }, []);

  // La colonne de gauche se lève une fois l'entrance passée : donnée d'emblée,
  // elle serait de toute façon restée sous le voile.
  useEffect(() => {
    if (!introComplete || !introRef.current) return;
    if (prefersReducedMotion()) {
      introRef.current.style.opacity = '1';
      return;
    }
    animate(introRef.current, {
      opacity: [0, 1],
      translateY: [22, 0],
      duration: 900,
      delay: 220,
      // Easing nommé : la syntaxe `cubicBezier(...)` en chaîne a été retirée
      // du cœur d'anime.js v4 (elle n'émet plus qu'un avertissement).
      ease: 'outQuint',
    });
  }, [introComplete]);

  // Pendant l'entrance, la page ne bouge pas ; ensuite elle se libère.
  useEffect(() => {
    document.body.classList.toggle('gna-home--fige', !introComplete);
    return () => document.body.classList.remove('gna-home--fige');
  }, [introComplete]);

  return (
    <div className="gna-home gna-home__grain min-h-screen w-full bg-[#0a0a0a] text-white">
      <style>{CSS}</style>
      {!introComplete && (
        <Entrance targetRef={dotRef} onComplete={() => setIntroComplete(true)} />
      )}

      <div className="gna-home__hero">
        {/* ⚠️ TEXTE PROVISOIRE — seule l'accroche vient du site (elle est déjà
            dans ses métadonnées). Le paragraphe est à remplacer par la vraie
            présentation de la maison : c'est le seul bloc à réécrire ici. */}
        <div ref={introRef} className="gna-home__intro gna-home__revele">
          <p className="gna-home__sur">Groupe Nolet &amp; Andrews</p>
          <h1 className="gna-home__titre">Partenaires de votre croissance.</h1>
          <p className="gna-home__texte">
            Deux ou trois phrases sur ce que fait la maison, pour qui, et ce qui la
            distingue. À remplacer.
          </p>
          <a className="gna-home__lien" href="/equipe">
            Rencontrer l&apos;équipe
          </a>
        </div>

        <div className="gna-home__scene">
          <Suspense fallback={<div className="h-full w-full bg-[#0a0a0a]" />}>
            {/* `introFinie` retient la bulle du hero : ouverte pendant l'entrance,
                elle s'ouvrirait derrière son voile plein écran. */}
            <VoxelHero dotRef={dotRef} introFinie={introComplete} />
          </Suspense>
        </div>
      </div>

      <BandeauConfiance />

      <PiedDePage />

      <CookieNotice play={introComplete} politiqueHref="/politique-confidentialite" />
    </div>
  );
}

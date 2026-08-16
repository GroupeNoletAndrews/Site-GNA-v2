import React, { useEffect, useRef, useState } from 'react';
import { waapi } from 'animejs';
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import Entrance, { prefersReducedMotion } from '../components/Brand/Entrance';

/**
 * MaintenancePage — HORS CIRCUIT depuis le 16 août 2026 : App.tsx rend
 * HomePage. Le fichier reste comme filet de sécurité, il suffit de le
 * réimporter dans App.tsx pour remettre le site en maintenance.
 *
 * Palette gnav4 : encre #0a0a0a, or #fdb800. Typo : Satoshi (Fontshare).
 * L'entrance vit maintenant dans components/Brand/Entrance.tsx.
 */

// anime.js convertit le camelCase en kebab-case : `cubicBezier(...)` sort en
// `cubic-bezier(...)` côté WAAPI. Même courbe qu'avant la migration.
const EASE = 'cubicBezier(0.16, 1, 0.3, 1)';
const CONTACT_EMAIL = 'groupenoletandrews@gmail.com';

const LOGO_FULL = '/LOGOGNAFULLBLANC.svg';
const LOGO_MARK = '/LOGOGNAPETITBLANC.svg';

const STRINGS = {
  fr: {
    headline1: 'On revient',
    headline2: 'très vite.',
    body: 'Notre site fait peau neuve pour mieux vous servir. Merci de votre patience — nous restons joignables en tout temps.',
    cta: 'Nous écrire',
    footer: '© 2026 Groupe Nolet & Andrews',
    title: 'GNA — De retour très vite',
  },
  en: {
    headline1: "We'll be back",
    headline2: 'very soon.',
    body: 'Our site is getting a refresh to serve you better. Thank you for your patience — you can still reach us anytime.',
    cta: 'Email us',
    footer: '© 2026 Groupe Nolet & Andrews',
    title: 'GNA — Back very soon',
  },
};

const CSS = `
  html, body, #root { background-color: #0a0a0a !important; }
  .mnt-root ::selection { background-color: #fdb800; color: #0a0a0a; }
  .mnt-display { font-family: 'Satoshi', 'Inter', sans-serif; font-weight: 600; letter-spacing: -0.04em; line-height: 1.04; overflow-wrap: normal; }
  .mnt-label { font-family: 'Satoshi', 'Inter', sans-serif; font-size: 0.8rem; font-weight: 500; letter-spacing: 0.02em; }
  .mnt-btn { font-family: 'Satoshi', 'Inter', sans-serif; font-size: 0.95rem; font-weight: 500; letter-spacing: 0; }
  .mnt-mono { font-family: 'Satoshi', 'Inter', sans-serif; font-size: 0.85rem; font-weight: 400; }
  .mnt-outline-gold { -webkit-text-stroke: 1.4px #fdb800; color: transparent; }
  .mnt-hair { background-color: rgba(255,255,255,0.16); }
  .mnt-grain::before { content: ""; position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0.05;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }

`;

/* Ligne à révélation masquée : le bloc glisse vers le haut quand play=true. */
function RevealLine({ children, delay = 0, play, className = '' }: { children: React.ReactNode; delay?: number; play: boolean; className?: string }) {
  const innerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = innerRef.current;
    if (!el || !play) return;

    if (prefersReducedMotion()) {
      el.style.transform = 'none';
      return;
    }

    // fill: 'both' est appliqué par anime.js, l'état final tient donc tout seul.
    const animation = waapi.animate(el, {
      translateY: ['110%', '0%'],
      duration: 900,
      delay: delay * 1000,
      ease: EASE,
    });

    // Accolades obligatoires : cancel() retourne `this`, pas void.
    return () => {
      animation.cancel();
    };
  }, [play, delay]);

  return (
    <span className="block overflow-hidden">
      <span ref={innerRef} className={className} style={{ display: 'block', transform: 'translateY(110%)' }}>
        {children}
      </span>
    </span>
  );
}

export default function MaintenancePage() {
  const { locale, setLocale } = useI18n();
  const s = STRINGS[locale] ?? STRINGS.fr;
  const [introComplete, setIntroComplete] = useState(false);
  const logoMarkRef = useRef<HTMLImageElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = s.title;
  }, [s.title]);

  // Bloc texte + CTA : monte en fondu une fois l'entrance terminée.
  useEffect(() => {
    const el = bodyRef.current;
    if (!el || !introComplete) return;

    if (prefersReducedMotion()) {
      el.style.opacity = '1';
      return;
    }

    const animation = waapi.animate(el, {
      opacity: [0, 1],
      translateY: ['24px', '0px'],
      duration: 700,
      delay: 700,
      ease: EASE,
    });

    // Accolades obligatoires : cancel() retourne `this`, pas void.
    return () => {
      animation.cancel();
    };
  }, [introComplete]);

  return (
    <div className="mnt-root mnt-grain flex min-h-screen flex-col bg-[#0a0a0a] text-white">
      <style>{CSS}</style>
      {!introComplete && (
        <Entrance targetRef={logoMarkRef} onComplete={() => setIntroComplete(true)} />
      )}

      {/* ── Barre du haut : logo + langue ─────────────────────────────── */}
      <header className="flex h-14 items-center justify-between px-4 md:px-7">
        {/* Le SVG a un grand canevas vide autour du mot-symbole : même astuce
            que la nav de gnav4, mise à l'échelle ×4 depuis la gauche. */}
        <div className="flex origin-left scale-[4] items-center">
          <img src={LOGO_FULL} alt="Groupe Nolet & Andrews" className="h-9 w-auto" />
        </div>
        <button
          onClick={() => setLocale(locale === 'fr' ? 'en' : 'fr')}
          className="mnt-label p-1 font-semibold text-white/60 transition-colors duration-200 hover:text-[#fdb800]"
          aria-label={locale === 'fr' ? 'Switch to English' : 'Passer en français'}
        >
          <span className={locale === 'fr' ? 'text-[#fdb800]' : ''}>FR</span>
          <span className="mx-1 text-white/30">/</span>
          <span className={locale === 'en' ? 'text-[#fdb800]' : ''}>EN</span>
        </button>
      </header>
      <div className="mnt-hair h-px w-full" />

      {/* ── Corps ─────────────────────────────────────────────────────── */}
      <main className="grid flex-1 grid-cols-1 md:grid-cols-[1fr_38vw]">
        {/* Logo (cible de l'entrance) — bande en haut sur mobile, colonne à droite sur desktop */}
        <div className="order-1 flex flex-col md:order-2 md:border-l md:border-white/15">
          <div className="flex flex-1 items-center justify-center border-b border-white/15 py-2 md:py-0">
            <div className="aspect-[9/4] w-[85%] max-w-[460px] overflow-hidden md:aspect-auto md:w-[90%] md:max-w-[420px] md:overflow-visible">
              <img ref={logoMarkRef} src={LOGO_MARK} alt="GNA" className="h-full w-full object-cover md:h-auto md:object-contain" />
            </div>
          </div>
          <div className="hidden items-center justify-center py-6 md:flex">
            <span className="mnt-display mnt-outline-gold select-none text-[9rem] leading-none" aria-hidden="true">
              503
            </span>
          </div>
        </div>

        {/* Texte */}
        <div className="order-2 flex flex-col justify-center px-4 py-10 text-center md:order-1 md:py-14 md:pl-7 md:pr-10 md:text-left">
          <h1 className="mnt-display text-[12.5vw] text-white md:text-[6.5vw]">
            <RevealLine play={introComplete} delay={0.25}>{s.headline1}</RevealLine>
            <RevealLine play={introComplete} delay={0.4} className="text-[#fdb800]">{s.headline2}</RevealLine>
          </h1>

          <div ref={bodyRef} style={{ opacity: 0 }}>
            <p className="mx-auto mt-8 max-w-[46ch] text-base leading-relaxed text-white/55 md:mx-0 md:text-[1.0625rem]">
              {s.body}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="mnt-btn inline-flex items-center gap-2 rounded-full bg-[#fdb800] px-7 py-3.5 text-[#0a0a0a] transition-colors duration-300 hover:bg-white"
              >
                {s.cta}
                <ArrowUpRight size={16} strokeWidth={2.25} />
              </a>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="mnt-btn hidden items-center rounded-full border border-white/20 px-7 py-3.5 text-white/70 transition-colors duration-300 hover:border-[#fdb800] hover:text-[#fdb800] sm:inline-flex"
              >
                {CONTACT_EMAIL}
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* ── Pied de page ──────────────────────────────────────────────── */}
      <div className="mnt-hair h-px w-full" />
      <footer className="flex items-center justify-between px-4 py-4 md:px-7">
        <span className="mnt-label text-white/30">{s.footer}</span>
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="mnt-mono hidden text-white/30 transition-colors duration-200 hover:text-[#fdb800] sm:block"
        >
          {CONTACT_EMAIL}
        </a>
      </footer>
    </div>
  );
}

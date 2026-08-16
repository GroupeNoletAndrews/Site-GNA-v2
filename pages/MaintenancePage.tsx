import React, { useEffect, useRef, useState } from 'react';
import { animate, stagger, svg, waapi } from 'animejs';
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import GnaMark from '../components/Brand/GnaMark';

/**
 * MaintenancePage — page de maintenance reprenant l'entrance et la palette
 * de gnav4 : encre #0a0a0a, or #fdb800, intro « mots + glitch + contraction
 * du cercle or sur le point doré du logo ». Typo : Satoshi (Fontshare).
 */

// anime.js convertit le camelCase en kebab-case : `cubicBezier(...)` sort en
// `cubic-bezier(...)` côté WAAPI. Même courbe qu'avant la migration.
const EASE = 'cubicBezier(0.16, 1, 0.3, 1)';
const CONTACT_EMAIL = 'groupenoletandrews@gmail.com';

/** Les animations sont purement décoratives : on les saute si l'OS le demande. */
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  /* ── Entrance (reprise de l'IntroOverlay de gnav4) ─────────────────── */
  .mnt-intro-overlay { position: fixed; inset: 0; z-index: 100; background: #FDB800; clip-path: circle(150vmax at 50% 50%); pointer-events: all; }

  /* Monogramme tracé au trait avant les mots. Encre sur fond or.
     Centrage en flex et non en translate(-50%,-50%) : anime.js doit pouvoir
     posséder `scale` sur ce conteneur sans écraser un transform existant. */
  .mnt-intro-mark { position: fixed; inset: 0; z-index: 101; display: flex;
    align-items: center; justify-content: center; pointer-events: none; user-select: none; }
  .mnt-intro-mark svg { width: min(68vw, 620px); color: #0a0a0a; }
  /* Le point n'éclot qu'une fois le trait terminé. */
  .mnt-intro-mark .gna-mark__dot { transform-box: fill-box; transform-origin: center; transform: scale(0); }
  .mnt-intro-word { font-family: 'Satoshi', 'Inter', sans-serif; font-size: clamp(3.25rem, 8.5vw, 6.5rem); font-weight: 600; letter-spacing: -0.04em; color: #000; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); white-space: nowrap; z-index: 101; user-select: none; pointer-events: none; }
  .mnt-intro-word--glitch { animation: mnt-glitch-jitter 0.65s steps(2, jump-both) forwards; }
  .mnt-intro-word--glitch::before, .mnt-intro-word--glitch::after { content: attr(data-word); position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; }
  .mnt-intro-word--glitch::before { color: #ff0000; mix-blend-mode: multiply; animation: mnt-glitch-r 0.65s steps(2, jump-both) forwards; }
  .mnt-intro-word--glitch::after { color: #00ffff; mix-blend-mode: multiply; animation: mnt-glitch-c 0.65s steps(2, jump-both) forwards; }
  @keyframes mnt-glitch-jitter {
    0% { transform: translate(-50%,-50%) translateX(0); } 8% { transform: translate(-50%,-50%) translateX(-4px); }
    16% { transform: translate(-50%,-50%) translateX(4px); } 24% { transform: translate(-50%,-50%) translateX(-8px); }
    32% { transform: translate(-50%,-50%) translateX(8px); } 40% { transform: translate(-50%,-50%) translateX(-4px) translateY(2px); }
    48% { transform: translate(-50%,-50%) translateX(4px) translateY(-2px); } 56% { transform: translate(-50%,-50%) translateX(-10px); }
    64% { transform: translate(-50%,-50%) translateX(10px); } 72% { transform: translate(-50%,-50%) translateX(-6px) translateY(1px); }
    80% { transform: translate(-50%,-50%) translateX(6px) translateY(-1px); } 88% { transform: translate(-50%,-50%) translateX(-2px); }
    100% { transform: translate(-50%,-50%) translateX(0); } }
  @keyframes mnt-glitch-r {
    0% { opacity: 0; transform: translateX(-6px); } 12% { opacity: .9; transform: translateX(-8px); }
    28% { opacity: 0; transform: translateX(0); } 44% { opacity: .8; transform: translateX(-10px); }
    60% { opacity: 0; } 76% { opacity: .7; transform: translateX(-4px); } 88% { opacity: 0; } 100% { opacity: 0; transform: translateX(-6px); } }
  @keyframes mnt-glitch-c {
    0% { opacity: 0; transform: translateX(6px); } 20% { opacity: .9; transform: translateX(8px); }
    36% { opacity: 0; transform: translateX(0); } 52% { opacity: .8; transform: translateX(10px); }
    68% { opacity: 0; } 84% { opacity: .7; transform: translateX(4px); } 96% { opacity: 0; } 100% { opacity: 0; transform: translateX(6px); } }
  .mnt-scanlines { position: fixed; inset: 0; z-index: 102; pointer-events: none;
    background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px);
    animation: mnt-scan 0.65s steps(2, jump-both) forwards; }
  @keyframes mnt-scan { 0% { opacity: 0; } 15% { opacity: .4; } 30% { opacity: 0; } 50% { opacity: .3; } 65% { opacity: 0; } 80% { opacity: .35; } 100% { opacity: 0; } }
`;

/* Entrance gnav4 : le monogramme se trace au trait, puis les mots en cut-in,
   glitch, et enfin le cercle or se contracte sur le point doré du logo. */
function IntroOverlay({ targetRef, onComplete }: { targetRef: React.RefObject<HTMLImageElement | null>; onComplete: () => void }) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const [showScanlines, setShowScanlines] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      onComplete();
      return;
    }
    const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
    let cancelled = false;

    async function run() {
      const el = wordRef.current!;
      const show = (word: string) => {
        el.textContent = word;
        el.dataset.word = word;
        el.style.transition = 'none';
        el.style.opacity = '1';
      };

      // ── 1. Le monogramme se dessine ────────────────────────────────────
      // createDrawable n'accepte que path/line/polyline/rect : le point doré
      // est un <circle>, il est donc animé séparément juste après.
      const strokes = svg.createDrawable('.mnt-intro-mark .gna-mark__stroke');

      animate(strokes, {
        draw: ['0 0', '0 1'],
        duration: 1100,
        delay: stagger(70),
        ease: 'inOutQuad',
      });
      await delay(1500); if (cancelled) return;

      // Le trait se remplit d'encre, le point éclot.
      animate('.mnt-intro-mark .gna-mark__stroke', {
        fill: ['rgba(10,10,10,0)', 'rgba(10,10,10,1)'],
        duration: 380,
        ease: 'outQuad',
      });
      animate('.mnt-intro-mark .gna-mark__dot', {
        scale: [0, 1],
        duration: 480,
        ease: 'outBack',
      });
      await delay(620); if (cancelled) return;

      // Sortie du monogramme, place aux mots.
      animate('.mnt-intro-mark', {
        opacity: [1, 0],
        scale: [1, 0.94],
        duration: 340,
        ease: 'inQuad',
      });
      await delay(360); if (cancelled) return;
      if (markRef.current) markRef.current.style.display = 'none';

      // ── 2. Les mots ────────────────────────────────────────────────────
      // Cadence rapide, le dernier mot (Excellence) reste pour le glitch.
      const words = ['Vision', 'Ambition', 'Stratégie', 'Croissance', 'Innovation', 'Performance', 'Précision', 'Audace', 'Excellence'];
      await delay(200); if (cancelled) return;
      for (const word of words) {
        show(word);
        await delay(260); if (cancelled) return;
      }

      await delay(240); if (cancelled) return;
      el.classList.add('mnt-intro-word--glitch');
      setShowScanlines(true);
      await delay(650); if (cancelled) return;
      el.classList.remove('mnt-intro-word--glitch');
      setShowScanlines(false);

      el.style.transition = 'opacity 0.25s ease';
      el.style.opacity = '0';
      await delay(380); if (cancelled) return;

      const rect = targetRef.current?.getBoundingClientRect();
      const dotX = rect ? rect.left + rect.width * 0.5 : window.innerWidth / 2;
      const dotY = rect ? rect.top + rect.height * 0.5 : window.innerHeight / 2;

      const ov = overlayRef.current;
      if (!ov) return;
      ov.style.transition = 'clip-path 1.3s cubic-bezier(0.86, 0, 0.07, 1)';
      ov.getBoundingClientRect();
      ov.style.clipPath = `circle(0px at ${dotX}px ${dotY}px)`;
      await delay(1320); if (cancelled) return;
      onComplete();
    }

    run();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div ref={overlayRef} className="mnt-intro-overlay" />
      <span ref={wordRef} className="mnt-intro-word" style={{ opacity: 0 }} data-word="" />
      {showScanlines && <div className="mnt-scanlines" />}
    </>
  );
}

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
        <IntroOverlay targetRef={logoMarkRef} onComplete={() => setIntroComplete(true)} />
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

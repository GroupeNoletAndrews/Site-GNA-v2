import React, { useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import { prefersReducedMotion } from '../Brand/Entrance';

/**
 * CookieNotice — la bande d'avis, en bas de l'écran.
 *
 * Ce n'est volontairement pas une fenêtre de consentement : le site ne dépose
 * aucun témoin publicitaire et n'a donc rien à faire accepter. C'est un avis,
 * qui dit en deux lignes ce qui est réellement recueilli. Le jour où un outil
 * de mesure sera ajouté, il faudra la transformer en vraie demande de
 * consentement (accepter / refuser, refus par défaut) — la structure est là.
 *
 * Même famille d'objets que la barre de navigation et la carte : encre
 * translucide, filet blanc, halo or. Elle occupe toute la largeur, arrondie,
 * posée sur le bas de l'écran.
 *
 * L'accusé de lecture est le seul élément que le site écrit dans votre
 * navigateur : une clé de stockage local, pas un témoin.
 */

/** Clé de stockage local. La changer fait réapparaître la bande à tout le monde. */
const CLE = 'gna.avis-donnees.v1';

/** Délai après la fin de l'entrance, en ms : la bande arrive après la page. */
const DELAI_MS = 1400;

const CSS = `
  .gna-avis { position: fixed; z-index: 70; left: 16px; right: 16px; bottom: 16px; opacity: 0; }
  @media (min-width: 640px) { .gna-avis { left: 24px; right: 24px; bottom: 22px; } }

  .gna-avis__boite { display: flex; align-items: center; gap: 20px;
    max-width: 1180px; margin: 0 auto; border-radius: 22px; padding: 15px 16px 15px 22px;
    background: rgba(14, 14, 14, 0.82); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
    box-shadow:
      0 0 0 1px rgba(255, 255, 255, 0.12),
      0 0 0 3px rgba(253, 184, 0, 0.07),
      0 18px 44px rgba(0, 0, 0, 0.5);
    font-family: 'Satoshi', 'Inter', sans-serif; }

  .gna-avis__texte { flex: 1 1 auto; font-size: 0.85rem; line-height: 1.55; color: rgba(255, 255, 255, 0.72); }
  .gna-avis__texte strong { color: rgba(255, 255, 255, 0.92); font-weight: 500; }
  .gna-avis__lien { color: #fdb800; text-decoration: underline; text-underline-offset: 3px; }

  .gna-avis__ok { flex: none; font-family: inherit; font-size: 0.83rem; font-weight: 500;
    letter-spacing: 0.01em; color: #0a0a0a; background: #fdb800; border: 0; border-radius: 999px;
    padding: 9px 20px; cursor: pointer; transition: filter 0.2s ease; }
  .gna-avis__ok:hover { filter: brightness(1.08); }
  .gna-avis__ok:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }

  @media (max-width: 720px) {
    .gna-avis__boite { flex-direction: column; align-items: stretch; gap: 14px; padding: 16px 18px; }
    .gna-avis__texte { font-size: 0.8rem; }
    .gna-avis__ok { width: 100%; padding: 11px 20px; }
  }
`;

type CookieNoticeProps = {
  /** Passe à true quand l'entrance est terminée. */
  play: boolean;
  /**
   * Lien vers la politique de confidentialité. Omis sur la page de la
   * politique elle-même : inutile d'y renvoyer quand on y est déjà.
   */
  politiqueHref?: string;
};

export default function CookieNotice({ play, politiqueHref }: CookieNoticeProps) {
  const [visible, setVisible] = useState(false);
  const boiteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!play) return;
    let vu = false;
    try {
      vu = window.localStorage.getItem(CLE) === '1';
    } catch {
      // Navigation privée, stockage bloqué : on montre l'avis, sans le mémoriser.
    }
    if (vu) return;
    const t = window.setTimeout(() => setVisible(true), DELAI_MS);
    return () => window.clearTimeout(t);
  }, [play]);

  useEffect(() => {
    const el = boiteRef.current;
    if (!visible || !el) return;
    if (prefersReducedMotion()) {
      el.style.opacity = '1';
      return;
    }
    animate(el, {
      opacity: [0, 1],
      translateY: [22, 0],
      duration: 640,
      ease: 'cubicBezier(0.22, 1, 0.36, 1)',
    });
  }, [visible]);

  const fermer = () => {
    const el = boiteRef.current;
    try {
      window.localStorage.setItem(CLE, '1');
    } catch {
      // Rien à faire : l'avis reviendra à la prochaine visite.
    }
    if (!el || prefersReducedMotion()) {
      setVisible(false);
      return;
    }
    animate(el, {
      opacity: [1, 0],
      translateY: [0, 16],
      duration: 320,
      ease: 'inQuad',
      onComplete: () => setVisible(false),
    });
  };

  if (!visible) return null;

  return (
    <div ref={boiteRef} className="gna-avis" role="region" aria-label="Avis sur les données">
      <style>{CSS}</style>
      <div className="gna-avis__boite">
        <p className="gna-avis__texte">
          <strong>Ce site ne dépose aucun témoin publicitaire</strong> et ne suit pas votre
          navigation. Nous ne recueillons que ce que vous nous écrivez dans le formulaire de
          contact — nom, courriel, téléphone, message — et les journaux techniques de notre
          hébergeur.
          {politiqueHref && (
            <>
              {' '}
              <a className="gna-avis__lien" href={politiqueHref}>
                En savoir plus
              </a>
              .
            </>
          )}
        </p>
        <button type="button" className="gna-avis__ok" onClick={fermer}>
          J'ai compris
        </button>
      </div>
    </div>
  );
}

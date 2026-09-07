import React, { useEffect, useRef, useState } from 'react';
import FormulaireContact from '../components/Contact/FormulaireContact';
import CookieNotice from '../components/Legal/CookieNotice';
import PiedDePage from '../components/Site/PiedDePage';
import GnaMark from '../components/Brand/GnaMark';

/**
 * ContactPage — l'établi.
 *
 * Quatre entrées du site pointaient sur `/contact` et mouraient sur `SoonPage` :
 * la pastille « Démarrer un projet » du pied, le lien d'accent « Formulaire de
 * contact » du pied, l'accroche « Parlons-en. » du menu, et l'entrée « Contact »
 * d'`ENTREES`. Les quatre reviennent à la vie avec cette page.
 *
 * ── La composition ─────────────────────────────────────────────────────────
 * Les mots tiennent la gauche, l'objet en briques tient la droite : c'est
 * exactement le rapport 42/58 de `.gna-home__hero`, repris sans écart pour que
 * le site n'ait qu'une seule habitude. Le formulaire vit dans
 * `components/Contact/FormulaireContact.tsx` — c'est lui qui porte la pile.
 *
 * **L'ordre du DOM est `entête → joindre → pile`**, et il est voulu :
 * « Directement » porte deux liens (courriel, téléphone) et se trouve **avant**
 * le formulaire, si bien que qui préfère écrire directement plutôt que remplir
 * cinq champs tombe dessus en deux tabulations. C'est une porte de sortie,
 * offerte tôt. Sur téléphone la grille retombe dans l'ordre naturel du
 * document — rien à réordonner, aucun piège d'accessibilité.
 *
 * ── Ce qui n'est délibérément pas repris ───────────────────────────────────
 * Pas d'`Entrance` : la séquence de marque ne se joue que sur l'accueil, d'où le
 * `play` en dur sur `CookieNotice`. Pas de `history.scrollRestoration = 'manual'`
 * (il n'existe dans `PrivacyPage` que pour son mur piloté au défilement, et
 * casserait ici le retour arrière pour rien). Pas de `BandeauConfiance` : la
 * page a une seule tâche, et la bande paraît déjà dans le menu burger sur
 * toutes les pages. Pas de 3D. Aucun `position: sticky` non plus — la colonne
 * de gauche est plus haute que la pile, et l'épinglage ne se déclencherait
 * jamais.
 *
 * ⚠️ Deux engagements commerciaux sont écrits en clair et restent **à faire
 * confirmer par Jean-Chérif** avant mise en ligne : le délai de réponse « en un
 * jour ouvrable » (il paraît au lede et dans le panneau de confirmation du
 * formulaire) et les heures d'ouverture « 9 h à 17 h, heure de l'Est ». Ils sont
 * marqués d'un ⚠️ à leur emplacement, comme `BandeauConfiance` le fait pour ses
 * logos provisoires.
 */

const COURRIEL = 'info@noletandrews.ca';
const TEL_AFFICHE = '+1 (581) 986-8494';
const TEL_LIEN = '+15819868494';

const OUT_QUINT = 'cubic-bezier(0.23, 1, 0.32, 1)';

const CSS = `
  /* Le verrou d'encre, verbatim de TeamPage : #root hérite d'un fond clair
     d'index.html, sans quoi un bord clair apparaît au rebond de défilement. */
  html, body, #root { background-color: #0a0a0a !important; }

  .gna-contact { --gna-out-quint: ${OUT_QUINT};
    font-family: 'Satoshi', 'Inter', sans-serif; }
  .gna-contact ::selection { background-color: #fdb800; color: #0a0a0a; }
  .gna-contact__grain::before { content: ""; position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0.05;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }

  /* ── Le dégagement du haut : mesuré, pas jugé à l'œil ────────────────────
     L'enseigne est fixée à top: 24 sur 116 px de large ; la viewBox du
     monogramme fait 1185 × 475 (rapport 2,494), son bord bas tombe donc à
     ≈ 70,5 px. Le hamburger est à top: calc(--gna-barre/2 − 32px) avec
     --gna-barre: clamp(80px, 14vh, 128px) : au maximum, bord bas à 96 px.
     On reprend les deux valeurs déjà en production dans .gna-home__intro. */
  .gna-contact__page { padding: 118px 24px 96px; }
  @media (min-width: 640px)  { .gna-contact__page { padding-inline: 40px; padding-bottom: 120px; } }
  @media (min-width: 1024px) { .gna-contact__page { padding-top: 132px; } }

  .gna-contact__cadre { max-width: 1440px; margin: 0 auto; }

  /* Le sur-titre et le filet d'ouverture : les mesures de BandeauConfiance. */
  .gna-contact__intro { display: block; margin: 0 0 44px;
    font-size: 0.82rem; letter-spacing: 0.14em; text-transform: uppercase;
    color: rgba(255, 255, 255, 0.42); }
  .gna-contact__filet { height: 1px; width: 100%; margin-bottom: 44px;
    background: rgba(255, 255, 255, 0.20); }

  /* ── L'établi ───────────────────────────────────────────────────────────
     42/58 n'est pas choisi : c'est le rapport de .gna-home__hero, où les mots
     tiennent la gauche et l'objet en briques la droite. */
  .gna-contact__etabli { position: relative;
    display: grid;
    grid-template-columns: minmax(0, 42fr) minmax(0, 58fr);
    grid-template-areas: "entete  pile"
                         "joindre pile";
    column-gap: clamp(40px, 5vw, 96px);
    /* ⚠️ Sans ceci, les deux pistes auto se partagent le mou laissé par la
       pile — qui est plus haute que l'entête et les coordonnées réunies — et
       « Directement » descend d'une demi-centaine de pixels dans le vide.
       C'est le défaut d'align-content: normal, qui étire les pistes auto.
       La troisième rangée l'absorbait tant qu'elle existait. */
    align-content: start; }

  .gna-contact__entete  { grid-area: entete; }
  .gna-contact__joindre { grid-area: joindre; align-self: start; }
  .gna-contact__zone    { grid-area: pile; align-self: start; scroll-margin-top: 132px; }

  /* ⚠️ position: relative + z-index: 1 sur les trois zones seulement : c'est ce
     qui les élève au-dessus du filigrane. */
  .gna-contact__entete, .gna-contact__joindre,
  .gna-contact__zone { position: relative; z-index: 1; }

  /* C'est la zone du formulaire qui est le conteneur de requête : tous les cqw
     de la pile en sortent. */
  .gna-contact__zone { container-type: inline-size; container-name: pile; }

  @media (max-width: 1023px) {
    .gna-contact__etabli { grid-template-columns: minmax(0, 1fr);
      grid-template-areas: "entete" "joindre" "pile"; column-gap: 0; }
    .gna-contact__zone { margin-top: 48px; }
  }

  /* ── Le titre d'affiche ─────────────────────────────────────────────────
     Trois blocs, exactement la structure de .gna-menu__accroche : les coupes
     sont forcées par le balisage et non par une max-width en ch — à 1024 la
     colonne ne fait que 375 px, et un repli automatique laisserait « tête ? »
     seul sur une ligne.
     Pas d'accentuerEsperluette ici : ce titre n'a pas de « & », et la grammaire
     d'or qui appartient à un appel à l'action, c'est celle du menu (l'em sur la
     dernière ligne) — pas celle du pied. */
  .gna-contact__titre { margin: 0 0 28px; font-weight: 700;
    font-size: clamp(2.35rem, 3.9vw, 4.25rem);
    letter-spacing: -0.035em; line-height: 1.02;
    color: rgba(255, 255, 255, 0.92); }
  .gna-contact__titre span, .gna-contact__titre em { display: block; font-style: normal; }
  .gna-contact__titre em { color: #fdb800; }
  @media (max-width: 1023px) { .gna-contact__titre { margin-bottom: 22px; } }

  .gna-contact__lede { margin: 0; max-width: 40ch; font-size: 1rem; line-height: 1.65;
    color: rgba(255, 255, 255, 0.72); }

  /* ── Le filigrane ───────────────────────────────────────────────────────
     La boîte de découpe est un FRÈRE des zones de grille, absolument
     positionné : un enfant en position absolue n'est pas un élément de grille,
     il ne prend aucune cellule. Elle est indispensable — le filigrane sort du
     cadre par la gauche, et le body { overflow-x: hidden } d'index.html n'est
     pas une garantie (html n'en a pas).
     ⚠️ Il est ENTIER, et il doit le rester. Une première version le faisait
     déborder par la gauche et par le bas (left: -11%, bottom: -6%), en écho au
     pied qui saigne le sien par le bas : à l'écran, 34 % du monogramme partait
     — dont toute la colonne « GROUPE » et une partie du N. Ça ne se lisait pas
     comme un débord voulu, mais comme un logo tronqué. Le pied peut se le
     permettre parce que son monogramme est énorme et centré : ce qui sort est
     manifestement du décor. Ici, à cette taille et dans un coin, il faut le
     voir en entier ou pas du tout. */
  .gna-contact__fond { position: absolute; inset: 0; z-index: 0;
    overflow: hidden; pointer-events: none; }
  /* Calé sur le bord gauche du cadre — le même fer que le sur-titre, le titre
     et le lede : le filigrane appartient à la colonne des mots.
     Largeur bornée à la colonne de gauche (42 % de l'établi) pour qu'il ne
     passe pas sous la pile de briques, où il brouillerait les tenons.
     --gna-mark-dot: currentColor éteint le point doré, qui percerait sinon le
     filigrane d'un disque or à pleine intensité. */
  .gna-contact__filigrane { position: absolute; left: 0; bottom: 0;
    width: min(42%, 560px); color: rgba(255, 255, 255, 0.05);
    --gna-mark-dot: currentColor; }
  @media (max-width: 1023px) { .gna-contact__fond { display: none; } }

  /* ── Les deux blocs de la colonne de gauche ─────────────────────────────── */
  /* Le filet de colonne : .gna-fiche__filet, verbatim. */
  .gna-contact__separateur { height: 1px; margin: 28px 0; background: rgba(255, 255, 255, 0.10); }

  .gna-contact__etiquette { margin: 0; font-size: 0.78rem; letter-spacing: 0.1em;
    text-transform: uppercase; color: rgba(255, 255, 255, 0.42); }

  .gna-contact__coords { list-style: none; margin: 18px 0 0; padding: 0;
    display: flex; flex-direction: column; gap: 8px; }
  .gna-contact__coord { font-size: clamp(1.05rem, 1.4vw, 1.25rem); font-weight: 600;
    letter-spacing: -0.01em; text-decoration: none;
    color: rgba(255, 255, 255, 0.92); transition: color 200ms ease; }
  /* La règle de maison : le survol va à l'or (cf. .gna-pied__lien:hover). */
  .gna-contact__coord:hover { color: #fdb800; }
  .gna-contact__coord:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }
  .gna-contact__coord.is-tel { font-variant-numeric: tabular-nums; white-space: nowrap; }

  .gna-contact__heures { margin: 16px 0 0; font-size: 0.85rem; line-height: 1.6;
    color: rgba(255, 255, 255, 0.42); }

  /* ── La révélation ──────────────────────────────────────────────────────
     La grammaire --i de MenuBurger : pas de 90 ms, opacité 500 ms linéaire,
     position 700 ms outQuint. Le filet à 900 ms et non 1500 — les 1500 du menu
     sont calées contre son rideau de 1250, et sans rideau le trait doit finir
     DANS la fenêtre de révélation de l'entête.

     ⚠️ L'état masqué n'existe que sous data-anim="on" : sans lui — effet jamais
     parti, rendu sans JS — la page se lit entière. */
  .gna-contact[data-anim="on"] .gna-contact__par   { opacity: 0; transform: translateY(12px); }
  .gna-contact[data-anim="on"] .gna-contact__filet { transform: scaleX(0); }
  .gna-contact[data-anim="on"] .gna-brique         { opacity: 0; transform: translateY(-18px); }

  .gna-contact__par { transition:
    opacity 500ms linear calc(var(--i, 0) * 90ms),
    transform 700ms var(--gna-out-quint) calc(var(--i, 0) * 90ms); }
  .gna-contact__filet { transform-origin: left center;
    transition: transform 900ms var(--gna-out-quint) calc(var(--i, 0) * 90ms); }

  /* La pile tombe PAR LE HAUT — le seul écart assumé avec le menu, qui lève ses
     lignes par le bas : une pile se monte en laissant tomber des briques.
     Pas de 110 ms : le menu décale de 90 ms pour 14 px de course ; ici 18 px,
     soit 90 × 18/14 ≈ 116, arrondi. Dernier départ à 790 ms, page posée à
     ≈ 1410 ms.
     ⚠️ La chute vit sur .gna-brique (la rangée), l'emboîtement sur ses enfants
     __face et __contenu. Deux éléments, deux transform, aucune collision — c'est
     la raison structurelle pour laquelle --i et --relief ne sont pas sur le
     même nœud. */
  .gna-brique { transition:
    opacity 420ms linear calc(240ms + var(--i, 0) * 110ms),
    transform 620ms var(--gna-out-quint) calc(240ms + var(--i, 0) * 110ms); }

  .gna-contact[data-anim="on"][data-vu="true"] .gna-contact__par   { opacity: 1; transform: none; }
  .gna-contact[data-anim="on"][data-vu="true"] .gna-contact__filet { transform: scaleX(1); }
  .gna-contact[data-anim="on"][data-vu-pile="true"] .gna-brique    { opacity: 1; transform: none; }

  @media (prefers-reduced-motion: reduce) {
    .gna-contact__par, .gna-contact__filet, .gna-brique {
      transition-duration: 1ms !important; transition-delay: 0ms !important; }
  }
`;

export default function ContactPage() {
  /**
   * Deux drapeaux, deux déclencheurs. `vu` bascule dans un `useEffect`, qui
   * s'exécute **après** la peinture : la première image porte l'état masqué, la
   * seconde l'état visible, et la transition part. ⚠️ Surtout pas
   * `useLayoutEffect`, qui fusionne les deux images et supprime l'animation.
   */
  const [vu, setVu] = useState(false);
  const [vuPile, setVuPile] = useState(false);
  const zoneRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.title = 'Contact — Groupe Nolet & Andrews';
  }, []);

  useEffect(() => setVu(true), []);

  useEffect(() => {
    // ⚠️ Repli inconditionnel : .gna-brique n'a d'opacité que sous
    // [data-vu-pile="true"]. Sans ceci, un navigateur sans IntersectionObserver
    // sert une page où le formulaire n'existe tout simplement pas.
    if (typeof IntersectionObserver === 'undefined') {
      setVuPile(true);
      return;
    }
    const cible = zoneRef.current;
    if (!cible) return;
    const io = new IntersectionObserver(
      (entrees) => {
        if (!entrees.some((e) => e.isIntersecting)) return;
        setVuPile(true);
        io.disconnect();
      },
      { threshold: 0, rootMargin: '0px 0px -12% 0px' }
    );
    io.observe(cible);
    return () => io.disconnect();
  }, []);

  return (
    <div
      className="gna-contact gna-contact__grain min-h-screen bg-[#0a0a0a] text-white"
      // ⚠️ data-anim est une CONSTANTE du JSX et data-vu bascule dans un effet :
      // posés dans le même commit React, le navigateur ne verrait jamais l'état
      // masqué et tout paraîtrait d'un coup.
      data-anim="on"
      data-vu={vu}
      data-vu-pile={vuPile}
    >
      <style>{CSS}</style>

      <main className="gna-contact__page">
        <div className="gna-contact__cadre">
          <span className="gna-contact__intro gna-contact__par" style={{ ['--i' as string]: 0 }}>
            Nous joindre
          </span>
          <div className="gna-contact__filet" style={{ ['--i' as string]: 1 }} />

          <div className="gna-contact__etabli">
            <div className="gna-contact__fond" aria-hidden="true">
              <GnaMark variant="solid" className="gna-contact__filigrane" />
            </div>

            <div className="gna-contact__entete">
              <h1 className="gna-contact__titre">
                <span className="gna-contact__par" style={{ ['--i' as string]: 2 }}>
                  Un projet
                </span>
                <span className="gna-contact__par" style={{ ['--i' as string]: 3 }}>
                  en tête ?
                </span>
                <em className="gna-contact__par" style={{ ['--i' as string]: 4 }}>
                  Parlons-en.
                </em>
              </h1>
              <p className="gna-contact__lede gna-contact__par" style={{ ['--i' as string]: 5 }}>
                {/* ⚠️ « en un jour ouvrable » — engagement à confirmer. */}
                Décrivez-nous votre projet en quelques lignes : le contexte, ce que vous cherchez
                à régler, l’échéance si vous en avez une. Une personne de l’équipe vous répond, en
                un jour ouvrable.
              </p>
            </div>

            {/* Avant le formulaire dans le DOM, et c'est voulu : une porte de
                sortie pour qui préfère écrire directement. */}
            <section className="gna-contact__joindre gna-contact__par" style={{ ['--i' as string]: 6 }}>
              <div className="gna-contact__separateur" />
              <h2 className="gna-contact__etiquette">Directement</h2>
              <ul className="gna-contact__coords">
                <li>
                  <a className="gna-contact__coord" href={`mailto:${COURRIEL}`}>
                    {COURRIEL}
                  </a>
                </li>
                <li>
                  <a className="gna-contact__coord is-tel" href={`tel:${TEL_LIEN}`}>
                    {TEL_AFFICHE}
                  </a>
                </li>
              </ul>
              {/* ⚠️ Heures d'ouverture — à confirmer. */}
              <p className="gna-contact__heures">
                Du lundi au vendredi, de 9&nbsp;h à 17&nbsp;h (heure de l’Est).
              </p>
            </section>

            <section className="gna-contact__zone" ref={zoneRef} aria-labelledby="gna-contact-form">
              <h2 id="gna-contact-form" className="gna-contact__vocal">
                Formulaire de contact
              </h2>
              <FormulaireContact />
            </section>
          </div>
        </div>
      </main>

      <PiedDePage />

      {/* Pas d'entrance sur cette page : rien à attendre. */}
      <CookieNotice play politiqueHref="/politique-confidentialite" />
    </div>
  );
}

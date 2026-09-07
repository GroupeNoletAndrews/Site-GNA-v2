import React, { useCallback, useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import { prefersReducedMotion } from '../Brand/Entrance';

/**
 * FormulaireContact — la pile de briques.
 *
 * Le site parle brique : le hero est une pile 2×4 en trois dimensions
 * (`components/Home/briqueLien.ts`), l'équipe est un défilé de figurines. Le
 * formulaire reprend la même grammaire à plat : **chaque champ est une brique**,
 * posée sur les tenons de celle d'en dessous, et qui **s'emboîte** — descend
 * d'exactement une hauteur de tenon — le jour où elle est valide.
 *
 * ── Ce qui fait que ce n'est pas une liste de champs déguisée ───────────────
 * La pile est **ancrée en haut** et se déroule vers le bas : le doublet
 * Prénom / Nom est le point fixe, et chaque rangée mal assise repousse d'un
 * tenon **tout ce qui est en dessous d'elle**. Le décalage est donc cumulatif,
 * mais vers le bas (cf. `descente()`) — ce qui fait que la partie déjà remplie
 * ne bouge plus, et que ce qui se tasse est toujours ce qui reste à faire.
 *
 * ⚠️ C'est l'inverse du premier jet, qui ancrait la pile en bas sur son socle.
 * Physiquement plus évident, mais insupportable à l'usage : chaque champ rempli
 * faisait redescendre d'un cran toutes les briques déjà validées au-dessus, si
 * bien que la brique du haut bougeait cinq fois avant la fin. Voir la note de
 * `descente()` pour le détail.
 *
 * ── Les cotes ne sont pas dessinées, elles sont dérivées ────────────────────
 * Comme `briqueLien.ts`, tout sort d'une seule constante — ici `--pas`, l'
 * entraxe de deux tenons — par les rapports de la vraie brique LEGO : corps de
 * 1,2 pas (9,6 mm), tenon de 0,6 de diamètre (4,8 mm) haut de 0,225 (1,8 mm),
 * paroi de 0,2 (1,6 mm), jeu de 0,025 (0,2 mm). Le congé vaut 0,18 pas ≈ 7,1 px,
 * soit exactement le rayon de `.gna-pied__pastille` relevé sur landonorris : la
 * brique d'envoi et la pastille du pied ont le même congé, sans écart à
 * justifier.
 *
 * `--pas` lui-même vaut `100cqw / --n`, où `--n` est le **nombre de tenons** sur
 * la largeur. C'est la seule règle responsive qui compte : la brique ne s'étire
 * pas, elle **change de compte de tenons**, et aucun tenon n'est jamais coupé en
 * deux au bord droit. `--n` est toujours **pair**, sans quoi le doublet
 * Prénom / Nom, partagé en `1fr 1fr`, reçoit un demi-tenon sur sa couture.
 *
 * ── La validation est entièrement à nous ────────────────────────────────────
 * `noValidate` sur le `<form>` : aucune bulle native, aucun `required`, aucun
 * `pattern`. Les règles couvrent celles du serveur (`api/contact.js` et
 * `server/index.ts` appliquent la même : chaque champ *truthy*, la regex de
 * courriel, dix chiffres au téléphone) et vont plus loin là où il le faut —
 * ni l'un ni l'autre n'élague, or `"   "` est *truthy* et un espace en fin de
 * courriel casse leur regex. Le client est le seul garde-fou sur ces deux
 * points.
 *
 * Discipline : **récompenser tôt, reprocher tard.** Un champ devient valide à
 * la touche près, mais ne devient fautif qu'au `blur` — on ne crie pas sur
 * quelqu'un qui est en train d'écrire.
 *
 * ── L'erreur n'introduit pas de quatrième couleur ───────────────────────────
 * `lib/palette.ts` n'a que l'encre, le blanc et l'or, et dit que l'or est rare
 * par définition. Un rouge de *design system* aurait une luminance supérieure à
 * celle de l'or et ferait de l'erreur l'élément le plus voyant de la page. La
 * brique fautive se dit donc par la **géométrie** — elle reste haute d'un
 * tenon, elle est décalée de 0,1 pas vers la droite (l'arête gauche de la pile,
 * celle que l'œil suit, se casse) — et par la **luminance** : le message passe
 * de blanc 0,42 à blanc 0,92 dans la même fente. C'est daltonien-sûr par
 * construction.
 *
 * ⚠️ Si l'état paraît trop discret à la relecture, la correction est de monter
 * les alphas de blanc ou d'augmenter le décalage, **jamais** d'introduire un
 * rouge.
 */

/* ════════════════════════════════════════════════════════════════════════════
   Le contrat
   ════════════════════════════════════════════════════════════════════════════ */

/**
 * Les clés internes sont les clés de l'API, mot pour mot : le corps du POST est
 * alors `JSON.stringify(propre)` sans table de traduction entre le validateur
 * et le fil — un endroit de moins où les deux peuvent diverger.
 *
 * ⚠️ Déclaré dans l'**ordre visuel** : c'est ce qui fait que le focus part sur
 * la première brique fautive dans l'ordre du DOM, et non dans l'ordre de
 * découverte des erreurs.
 */
const CHAMPS = ['firstName', 'lastName', 'email', 'phone', 'message'] as const;
type Champ = (typeof CHAMPS)[number];

type Phase = 'repos' | 'envoi' | 'succes' | 'echec';
type EtatChamp = 'vierge' | 'valide' | 'erreur';
type Panne = { titre: string; corps: string };

/**
 * Le rang dans la pile, de haut en bas.
 *
 * ⚠️ Il y a **deux** cartes, et ce n'est pas une commodité : le doublet est
 * côte à côte au-dessus de 600 px et **empilé** en dessous, or le relief est
 * cumulatif — une brique non assise soulève tout ce qui est au-dessus d'elle.
 * Côte à côte, les deux moitiés sont un seul rang et s'enfoncent
 * indépendamment sans jamais se gêner. Empilées, elles deviennent deux rangs :
 * leur laisser le rang 0 en commun ferait descendre le Prénom validé de tout un
 * tenon **dans** le Nom qui est juste en dessous.
 */
const RANG_COTE: Record<Champ, number> = {
  firstName: 0,
  lastName: 0,
  email: 1,
  phone: 2,
  message: 3,
};
const RANG_EMPILE: Record<Champ, number> = {
  firstName: 0,
  lastName: 1,
  email: 2,
  phone: 3,
  message: 4,
};

/** La largeur en dessous de laquelle le doublet s'empile — cf. le CSS. */
const REQUETE_EMPILE = '(max-width: 599px)';

const VIDE: Record<Champ, string> = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  message: '',
};

const LIBELLE: Record<Champ, string> = {
  firstName: 'Prénom',
  lastName: 'Nom',
  email: 'Courriel',
  phone: 'Téléphone',
  message: 'Message',
};

/** L'aide vit dans la même fente que l'erreur : elle s'efface quand celle-ci parle. */
const AIDE: Partial<Record<Champ, string>> = {
  email: 'Pour vous répondre.',
  phone: 'Dix chiffres, indicatif compris.',
  message: 'Le contexte, le besoin, l’échéance.',
};

const COURRIEL_MAISON = 'info@noletandrews.ca';
const TEL_MAISON = '+1 (581) 986-8494';

/** Aucun humain ne remplit cinq champs plus vite. Ne PAS monter à 3–5 s : avec
 *  l'auto-remplissage et un message collé, une vraie personne bat 3 s, et un
 *  faux positif ici perd une piste sans laisser de trace. */
const PLANCHER_MS = 1200;
/** Sous ce seuil, l'état « envoi » clignote sans être vu. */
const MIN_JETON_MS = 450;
const DELAI_MS = 15000;
/** Au-delà, le compteur paraît dans la fente de la casquette du Message. */
const SEUIL_COMPTEUR = 1500;
const MAX_MESSAGE = 2000;

const PANNES: Record<'serveur' | 'reseau' | 'delai' | 'refus', Panne> = {
  serveur: {
    titre: 'Le message n’est pas parti.',
    corps: `Un ennui de notre côté, pas du vôtre. Réessayez dans un moment — ou écrivez-nous à ${COURRIEL_MAISON}.`,
  },
  reseau: {
    titre: 'Le message n’est pas parti.',
    corps:
      'La connexion s’est interrompue. Vérifiez votre accès à Internet et réessayez : votre texte est encore là.',
  },
  delai: {
    titre: 'Le message n’est pas parti.',
    corps:
      'Le serveur met trop de temps à répondre. Votre texte est conservé ; réessayez dans un instant.',
  },
  refus: {
    titre: 'Le message n’est pas parti.',
    corps: `Le serveur a refusé la demande sans dire pourquoi. Réessayez — si cela persiste, écrivez-nous à ${COURRIEL_MAISON}.`,
  },
};

const ESCALADE = `Deux tentatives, deux échecs : le problème vient de chez nous. Écrivez-nous à ${COURRIEL_MAISON} — votre texte est toujours là, vous pouvez le copier.`;

/* ════════════════════════════════════════════════════════════════════════════
   Fonctions pures — validation, masque, caret
   ────────────────────────────────────────────────────────────────────────────
   Écrites en tête du fichier, hors du composant, pour se détacher proprement
   le jour où le dépôt se dote d'un lanceur de tests. Aujourd'hui `package.json`
   n'en a pas : les sortir dans un module à part n'achèterait rien.
   ════════════════════════════════════════════════════════════════════════════ */

/** Élague et écrase les blancs internes. Les deux noms finissent dans le
 *  `subject:` de Resend — les retours de ligne en sortent avant, par principe. */
const compacter = (s: string) => s.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();

/**
 * ⚠️ Liste **noire**, jamais blanche. Une liste blanche de « lettres
 * françaises » exclut de vraies personnes : c'est la façon classique dont un
 * formulaire québécois refuse discrètement un Nguyễn ou un O'Brien-Ndiaye.
 */
const SIGNES_INTERDITS = /[\d<>@/\\|{}[\]()*_=+^~`"$%#]/;

/**
 * ⚠️ La règle des deux caractères refusera un vrai patronyme d'une lettre
 * (certaines romanisations coréennes et vietnamiennes). C'est un changement
 * d'un caractère ici si un client réel est bloqué — à ne pas laisser devenir
 * cinq couches de cas particuliers.
 */
function validerNom(valeur: string, champ: 'firstName' | 'lastName'): string | undefined {
  const s = compacter(valeur);
  if (!s) return champ === 'firstName' ? 'Il nous faut un prénom.' : 'Il nous faut aussi votre nom.';
  if (s.length < 2) return 'Au moins deux lettres.';
  if (s.length > 60) return 'Soixante caractères au plus.';
  if (!/\p{L}/u.test(s) || SIGNES_INTERDITS.test(s))
    return 'Lettres, traits d’union et apostrophes seulement.';
  return undefined;
}

/** La regex du serveur, mot pour mot (`api/contact.js`, `server/index.ts`). */
const REGEX_SERVEUR = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MODELE = 'modèle : prenom@exemple.ca.';

function validerCourriel(valeur: string): string | undefined {
  // Pas de mise en minuscules : la partie locale d'une adresse est sensible à
  // la casse. L'élagage, lui, est obligatoire — un espace en fin de chaîne
  // casse la regex du serveur et produit un 400 que personne n'a mérité.
  const s = valeur.trim();
  if (!s) return 'Sans courriel, la réponse ne part pas.';
  if (s.length > 254) return 'Cette adresse est trop longue.';

  const morceaux = s.split('@');
  if (morceaux.length !== 2) return `Il manque le @ — ${MODELE}`;

  const [locale, domaine] = morceaux;
  if (!locale || locale.length > 64) return `Ce courriel ne tient pas debout — ${MODELE}`;
  if (!domaine || !domaine.includes('.') || domaine.startsWith('.') || domaine.endsWith('.'))
    return `Le domaine est incomplet — ${MODELE}`;
  if (s.includes('..')) return `Ce courriel ne tient pas debout — ${MODELE}`;

  const extension = domaine.slice(domaine.lastIndexOf('.') + 1);
  if (!/^[a-z]{2,24}$/i.test(extension)) return `Le domaine est incomplet — ${MODELE}`;

  // Dernier filet : ce que le serveur refusera, on le refuse d'abord.
  if (!REGEX_SERVEUR.test(s)) return `Ce courriel ne tient pas debout — ${MODELE}`;
  return undefined;
}

/**
 * On garde la règle de l'indicatif régional (`[2-9]\d\d` — aucun indicatif nord-
 * américain ne commence par 0 ni par 1) : elle attrape la transposition la plus
 * courante, à faux positif nul. On **coupe** celle du central : une seconde
 * règle du plan de numérotation pour le même gain, c'est un motif de refus de
 * plus le jour où le plan bouge.
 */
function validerTelephone(valeur: string): string | undefined {
  const s = valeur.trim();
  if (!s) return 'Un numéro où vous joindre.';
  const chiffres = s.replace(/\D/g, '');

  // Hors Amérique du Nord : le masque ne s'applique pas, on se contente de dix
  // chiffres — c'est aussi ce que le serveur vérifie.
  if (/^\+(?!1)/.test(s)) {
    return chiffres.length >= 10
      ? undefined
      : 'Au moins dix chiffres, indicatif du pays compris.';
  }

  if (chiffres.length < 10) {
    const manque = 10 - chiffres.length;
    return `Il manque ${manque} chiffre${manque > 1 ? 's' : ''} — il en faut dix.`;
  }
  if (chiffres.length > 16) return 'Ce numéro compte trop de chiffres.';
  if (!/^[2-9]\d{2}$/.test(chiffres.slice(0, 3))) return 'Cet indicatif régional n’existe pas.';
  return undefined;
}

function validerMessage(valeur: string): string | undefined {
  const s = valeur.replace(/\r\n/g, '\n').trim();
  if (!s) return 'Dites-nous en deux lignes ce qui vous amène.';
  if (s.length < 10) return 'Un peu plus de détails — deux phrases suffisent.';
  if (s.length > MAX_MESSAGE)
    return `${s.length.toLocaleString('fr-CA')} caractères, pour ${MAX_MESSAGE.toLocaleString(
      'fr-CA'
    )} permis. Résumez l’essentiel.`;
  // Attrape un champ rempli de « ..... ».
  if (!/\p{L}/u.test(s)) return 'Ce message ne contient aucun mot.';
  return undefined;
}

function valider(champ: Champ, valeur: string): string | undefined {
  switch (champ) {
    case 'firstName':
    case 'lastName':
      return validerNom(valeur, champ);
    case 'email':
      return validerCourriel(valeur);
    case 'phone':
      return validerTelephone(valeur);
    case 'message':
      return validerMessage(valeur);
  }
}

/**
 * Le masque québécois : `(581) 986-8494`, poste facultatif au-delà du dixième
 * chiffre (`… p. 204`).
 *
 * Le « 1 » de tête est retiré dès le deuxième chiffre — aucun indicatif régional
 * ne commence par 1 ni par 0, il n'y a donc aucune ambiguïté, et c'est ce qui
 * fait que coller `+1 581 986 8494` fonctionne.
 *
 * Les chiffres 11 à 16 deviennent un poste au lieu d'être avalés : laisser
 * tomber les frappes au-delà du dixième est la pire option — on tape son poste,
 * rien n'apparaît, et le champ semble cassé.
 */
function formaterTelephone(brut: string): string {
  // Hors Amérique du Nord : on nettoie, on ne masque pas.
  if (/^\+(?!1)/.test(brut.trim())) return `+${brut.replace(/\D/g, '')}`;

  let d = brut.replace(/\D/g, '');
  if (d.length > 1 && d.startsWith('1')) d = d.slice(1);
  d = d.slice(0, 16);

  if (!d) return '';
  if (d.length <= 3) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  if (d.length <= 10) return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 10)} p. ${d.slice(10)}`;
}

/**
 * Le vrai correctif du caret. Le défaut n'est pas « React déplace le caret » :
 * c'est que la chaîne reformatée a une **longueur différente** de ce qui a été
 * tapé, si bien que tout indice de caractère absolu est faux. On ancre donc le
 * caret sur un **compte de chiffres**, jamais sur un indice.
 */
const chiffresAvant = (s: string, position: number) => {
  let n = 0;
  for (let i = 0; i < position && i < s.length; i++) if (/\d/.test(s[i])) n++;
  return n;
};

/** Position juste après le n-ième chiffre de `s`. */
const positionApresNChiffres = (s: string, n: number) => {
  if (n <= 0) return 0;
  let vus = 0;
  for (let i = 0; i < s.length; i++) if (/\d/.test(s[i]) && ++vus === n) return i + 1;
  return s.length;
};

/**
 * Ce qui part sur le fil. Élagué : ni `api/contact.js` ni `server/index.ts` ne
 * le fait, et `"   "` est *truthy* — un nom fait d'espaces serait accepté et
 * posté.
 */
const normaliser = (v: Record<Champ, string>) => ({
  firstName: compacter(v.firstName),
  lastName: compacter(v.lastName),
  email: v.email.trim(),
  // La forme affichée : ce qu'on voit est ce qu'on envoie.
  phone: v.phone.trim(),
  message: v.message.replace(/\r\n/g, '\n').trim(),
});

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ════════════════════════════════════════════════════════════════════════════
   Le style
   ════════════════════════════════════════════════════════════════════════════ */

const OUT_QUINT = 'cubic-bezier(0.23, 1, 0.32, 1)';

/**
 * ── La cadence de l'emboîtement ────────────────────────────────────────────
 * Elle était à 220 ms / 22 ms de traîne, calée pour « lire comme un clic ». Le
 * geste était juste mais sec : à cette vitesse une rangée entière qui se tasse
 * paraît sauter d'un cran plutôt que de descendre. Rallongée à 380 ms, la même
 * courbe outQuint (rapide au départ, longue coulée à l'arrivée) se lit comme un
 * tassement — et le pas de traîne passe à 38 ms pour que la cascade se voie
 * réellement se propager de rangée en rangée au lieu de partir d'un bloc.
 *
 * Ces deux valeurs gouvernent aussi le claquement du joint et le croisement des
 * tenons : lumière et mouvement doivent rester sur la même horloge, sans quoi
 * l'or s'allume avant que la brique soit arrivée.
 */
const EMBOITEMENT_MS = 380;
const PAS_TRAINE_MS = 38;

const CSS = `
  /* ── Les jetons, et d'où ils sortent ────────────────────────────────────
     briqueLien.ts ne pose qu'une constante (PAS = 50) et dérive tout le reste
     par les rapports de la vraie brique. La pile fait pareil, en pixels. */
  .gna-contact__pile {
    /* La largeur, EN TENONS — toujours PAIR (cf. l'en-tête du fichier). */
    --n: 8;
    --pas: calc(100cqw / var(--n));

    --assise:   calc(var(--pas) * 1.2);
    --tenon-d:  calc(var(--pas) * 0.6);
    /* La hauteur du tenon, au rapport de la vraie brique : 1,8 mm pour 8 mm
       d'entraxe. C'est une cote de DESSIN — elle ne gouverne que le fût lui-
       même, jamais le déplacement (voir --course juste en dessous). */
    --tenon-h:  calc(var(--pas) * 0.225);
    --paroi:    calc(var(--pas) * 0.2);
    --jeu:      max(1px, calc(var(--pas) * 0.025));
    --r:        calc(var(--pas) * 0.18);

    /* ── La course de l'emboîtement ────────────────────────────────────────
       Le tenon seul donnait 9 px de course : trop court pour qu'on voie
       vraiment la brique descendre. Le premier réflexe — grandir le tenon —
       était mauvais : il déformait le dessin de la brique pour régler un
       problème de mouvement.
       La course est donc découplée de la cote du fût. Une brique perchée est
       haute d'un tenon PLUS un coussin d'air, et elle parcourt les deux en
       s'asseyant. Le fût garde ses 1,8 mm, et il reste un vrai vide entre son
       sommet et le dessous de la brique du dessus — ce qui se lit d'ailleurs
       mieux qu'un contact : on voit que la brique n'est pas encore engagée.
       Assise, elle recouvre le tenon en entier (elle descend même de --air de
       plus, mais elle passe par-dessus : son z-index est supérieur). */
    --air:      calc(var(--pas) * 0.20);
    --course:   calc(var(--tenon-h) + var(--air));
    /* Les bords du fût dans la maille d'un tenon — les tenons s'en servent. */
    --tenon-x0: calc((var(--pas) - var(--tenon-d)) / 2);
    --tenon-x1: calc(var(--tenon-x0) + var(--tenon-d));

    position: relative;
    width: 100%;
    /* Le débattement, EN BAS depuis que la pile est ancrée en haut : chaque
       rangée mal assise repousse d'un tenon tout ce qui est en dessous d'elle,
       et la dernière encaisse la somme. Sans cette réserve, le socle sortirait
       de la boîte au montage — tout y est vide.
       (Il était en haut du temps de l'ancrage bas, où c'est la couronne qui
       débordait.)
       --rangs est posé en inline par React et vaut le nombre de rangées : cinq
       côte à côte, six quand le doublet s'empile. */
    padding-bottom: calc(var(--course) * var(--rangs, 5));
    /* Et un tenon en haut, pas un de plus : la rangée du sommet ne bouge jamais,
       mais ses propres tenons vivent à -1 tenon de son bord haut. Sans ce
       dégagement la couronne — les seuls tenons visibles en permanence, ceux qui
       passent à l'or dès que Prénom et Nom sont bons — sort de la boîte. */
    padding-top: var(--tenon-h);
  }

  /* La brique ne s'étire pas : elle change de compte de tenons. Le cadre étant
     plafonné à 1440, la colonne droite ne dépasse jamais ≈ 747 px — --n: 18
     est donc le dernier palier, et --pas reste entre 34 et 42 px du 320 au
     1920. */
  @container pile (min-width: 340px) { .gna-contact__pile { --n: 10; } }
  @container pile (min-width: 420px) { .gna-contact__pile { --n: 12; } }
  @container pile (min-width: 500px) { .gna-contact__pile { --n: 14; } }
  @container pile (min-width: 580px) { .gna-contact__pile { --n: 16; } }
  @container pile (min-width: 660px) { .gna-contact__pile { --n: 18; } }

  /* ── La rangée ──────────────────────────────────────────────────────────
     ⚠️ JAMAIS overflow: hidden ici : les tenons vivent à
     top: calc(var(--tenon-h) * -1), hors de la boîte du rang. Posé par
     réflexe, il les fait disparaître et la pile redevient une liste de dalles. */
  .gna-brique { position: relative; height: var(--corps); }
  .gna-brique--champ   { --corps: calc(var(--assise) * 2); }
  .gna-brique--message { --corps: calc(var(--assise) * 4); }
  .gna-brique--envoi   { --corps: var(--assise); }
  /* La bague de focus déborde de 4 px : sans ceci, elle est rognée par les
     rangées voisines, qui se peignent au-dessus (z-index inversé). */
  .gna-brique:focus-within { z-index: 50; }

  /* Le doublet : deux briques JOINTIVES. Un gap entre deux briques, ça
     n'existe pas — le joint vertical se fait à l'ombre interne, et le congé
     n'existe que sur les arêtes extérieures.
     ⚠️ L'enveloppe ne porte PAS la classe .gna-brique : seules les deux moitiés
     la portent. Sinon la révélation (portée par .gna-brique) s'appliquerait
     deux fois — opacité au carré et translation doublée. */
  /* Le doublet : deux briques JOINTIVES. Le joint vertical se fait à l'ombre
     interne, et le congé n'existe que sur les arêtes extérieures — sans ça, les
     deux angles arrondis qui se font face creusent une lentille sombre en plein
     milieu de la rangée.
     ⚠️ Les deux moitiés s'enfoncent chacune de leur côté (cf. descente()) : une
     seule des deux validée fait donc une marche d'un tenon au droit du joint.
     C'est assumé — la commande était de les rapprocher. */
  .gna-brique--paire { position: relative; height: var(--corps);
    display: grid; grid-template-columns: 1fr 1fr; }
  .gna-brique__demie { height: 100%; }

  .gna-brique--paire > :first-child .gna-brique__face {
    border-radius: 0 0 0 var(--r);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.55),
                inset -1px 0 0 rgba(0,0,0,0.60), 0 10px 22px -12px rgba(0,0,0,0.85); }
  .gna-brique--paire > :last-child .gna-brique__face {
    border-radius: 0 0 var(--r) 0;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.55),
                inset 1px 0 0 rgba(255,255,255,0.06), 0 10px 22px -12px rgba(0,0,0,0.85); }

  /* ── Le modelé ──────────────────────────────────────────────────────────
     La courbe de briqueLien.graver (0,16 → 0 → 0,18), RÉ-PESÉE pour une face
     d'encre : sur l'or, +16 % de blanc est un lustre ; sur #111 c'est un
     facteur 2,9, et six briques empilées font virer la pile au gris — la charte
     tombe (lib/palette.ts : le blanc n'est jamais dominant). Le poids se
     reprend du côté sombre, qui est de toute façon la façon de donner de la
     masse sur fond encre.
     Puis la paroi gauche dans l'ombre : la lumière de la scène 3D est en
     (0.6, 0.9, 0.8) — d'en haut, à droite, devant. Les 1,6 mm de plastique,
     pas un biseau décoratif. */
  /* ⚠️ Le congé ne prend que les angles BAS : le haut de chaque brique est vif
     d'un bord à l'autre, pour que l'arête qui porte les tenons soit franche.
     Arrondi, l'angle haut laissait les fûts des extrémités flotter au-dessus du
     vide, et l'ombre du congé venait manger le premier et le dernier tenon. */
  .gna-brique__face {
    position: absolute; inset: 0; border-radius: 0 0 var(--r) var(--r);
    background-color: #111111;
    background-image:
      linear-gradient(180deg, rgba(255,255,255,0.08) 0%,
                              rgba(255,255,255,0)   50%,
                              rgba(0,0,0,0.24)     100%),
      linear-gradient(90deg,  rgba(0,0,0,0.30) 0, rgba(0,0,0,0) var(--paroi)),
      linear-gradient(270deg, rgba(255,255,255,0.05) 0, rgba(255,255,255,0) var(--paroi));
    box-shadow:
      inset 0  1px 0 rgba(255,255,255,0.10),
      inset 0 -1px 0 rgba(0,0,0,0.55),
      0 10px 22px -12px rgba(0,0,0,0.85);
    --decalage-x: 0px;
    /* ⚠️ La liste de fonctions est TOUJOURS la même, quel que soit l'état : une
       liste qui change de longueur force l'interpolation en matrice, et la
       brique part en arc au lieu de descendre droit. Les états ne touchent que
       les variables. */
    transform: translateY(var(--descente, 0px)) translateX(var(--decalage-x));
    transition: transform ${EMBOITEMENT_MS}ms ${OUT_QUINT} var(--retard, 0ms),
                box-shadow ${Math.round(EMBOITEMENT_MS * 0.55)}ms ease 60ms;
  }


  /* ⚠️ Côte à côte, une moitié ne fait que la MOITIÉ de la pile : son 100 % vaut
     50 % de la largeur des autres briques. La maille par défaut (100 % / n) y
     poserait donc n tenons sur une demi-largeur — pas de --pas/2, soit deux
     fois trop de tenons sur la rangée, et des fûts rognés par-dessus le marché
     (les arrêts du dégradé sont des longueurs absolues tirées de --pas, elles
     débordent d'une maille deux fois trop étroite).
     200 % / n rend la maille à --pas : n/2 tenons par moitié, donc n sur la
     rangée — exactement le compte des briques pleine largeur. C'est là que
     sert la parité de --n.
     Empilées (< 600 px), les moitiés reprennent toute la largeur et donc la
     maille par défaut : l'exception ne vaut qu'au-dessus du point de bascule. */
  @media (min-width: 600px) {
    .gna-brique--paire .gna-brique__tenons::before,
    .gna-brique--paire .gna-brique__tenons::after {
      background-size: calc(200% / var(--n)) 1px, calc(200% / var(--n)) 100%; }
  }
  /* ⚠️ Empilé, le doublet occupe DEUX corps, et il faut des rangées explicites :
     laissées en auto, les deux moitiés (height: 100%) se résolvent contre une
     piste indéfinie, débordent de l'enveloppe et se chevauchent — le Prénom
     passe alors par-dessus l'étiquette du Nom.
     Les congés reprennent aussi le sens vertical : la couture n'est plus à
     gauche/droite mais en haut/bas. */
  /* Empilées, les deux moitiés deviennent deux rangées de la pile : la couture
     bascule à l'horizontale, et les congés avec elle. Sans cette reprise, elles
     garderaient les congés gauche/droite du côte-à-côte — deux demi-briques
     arrondies du mauvais côté. */
  @media (max-width: 599px) {
    .gna-brique--paire { grid-template-columns: 1fr; grid-template-rows: 1fr 1fr;
      height: calc(var(--corps) * 2); }
    .gna-brique--paire > :first-child .gna-brique__face {
      border-radius: 0;
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.55),
                  0 10px 22px -12px rgba(0,0,0,0.85); }
    .gna-brique--paire > :last-child .gna-brique__face {
      border-radius: 0 0 var(--r) var(--r);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -1px 0 rgba(0,0,0,0.55),
                  0 10px 22px -12px rgba(0,0,0,0.85); }
  }

  /* Le jeu de 0,2 mm en bas de la face — c'est lui qui claque au contact. */
  .gna-brique__joint {
    position: absolute; left: 0; right: 0; bottom: 0; height: var(--jeu);
    border-radius: 0 0 var(--r) var(--r);
    background: rgba(255,255,255,0.08);
    transition: background 200ms ease; }

  /* ── Les tenons ─────────────────────────────────────────────────────────
     De face, un cylindre est un rectangle : ce sont des fûts à sommet plat, pas
     des disques. Un seul élément, deux couches croisées à l'opacité — aucun
     pseudo-élément par tenon (il en faudrait dix-huit par brique).
     On croise les opacités plutôt que d'animer des variables de couleur : une
     custom property ne se transitionne pas sans @property. */
  .gna-brique__tenons {
    position: absolute; left: 0; right: 0; top: calc(var(--tenon-h) * -1);
    height: var(--tenon-h); pointer-events: none; }

  .gna-brique__tenons::before,
  .gna-brique__tenons::after {
    content: ""; position: absolute; inset: 0;
    background-repeat: repeat-x, repeat-x;
    /* ⚠️ La taille est un POURCENTAGE, pas var(--pas). --pas vaut 39,3 px :
       un background-size fractionnaire fait s'accumuler l'arrondi sur dix-huit
       répétitions et l'écart des tenons se met à sauter d'un pixel au hasard,
       en bout de brique. 100% / n divise exactement la zone de positionnement
       — même valeur, zéro accumulation. */
    background-size: calc(100% / var(--n)) 1px, calc(100% / var(--n)) 100%;
    background-position: 0 0, 0 0;
    transition: opacity ${EMBOITEMENT_MS}ms ease var(--retard, 0ms); }

  /* Couche blanche : le liseré de l'arête éclairée, puis le galbe du fût
     (la lumière vient de la droite). 0,62 d'opacité ramène le liseré à 0,136,
     dans la fourchette 0,10–0,20 que la charte laisse aux traits. */
  .gna-brique__tenons::before {
    opacity: 0.62;
    background-image:
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(255,255,255,0.22) var(--tenon-x0) var(--tenon-x1),
                             transparent var(--tenon-x1)),
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(255,255,255,0.06) var(--tenon-x0),
                             rgba(255,255,255,0.17) calc(var(--tenon-x0) + var(--tenon-d) * 0.6),
                             rgba(255,255,255,0.08) var(--tenon-x1),
                             transparent var(--tenon-x1)); }

  /* Couche or : même géométrie, allumée quand la brique est emboîtée.
     ⚠️ Les valeurs sont volontairement BASSES. Montées au liseré 0,85 sur fond
     d'encre, les fûts alternent or plein et noir plein sur toute la largeur :
     à l'écran ce n'est plus une rangée de tenons, c'est un ruban de chantier —
     et six briques dorées d'un coup enterrent la règle « l'or est rare » de
     lib/palette.ts. 0,55 au liseré et 0,72 d'opacité de couche laissent la
     récompense parfaitement lisible en la tenant au rang d'accent. */
  .gna-brique__tenons::after {
    opacity: 0;
    background-image:
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(253,184,0,0.55) var(--tenon-x0) var(--tenon-x1),
                             transparent var(--tenon-x1)),
      linear-gradient(90deg, transparent 0 var(--tenon-x0),
                             rgba(253,184,0,0.16) var(--tenon-x0),
                             rgba(253,184,0,0.40) calc(var(--tenon-x0) + var(--tenon-d) * 0.6),
                             rgba(253,184,0,0.20) var(--tenon-x1),
                             transparent var(--tenon-x1)); }

  /* Au survol, le blanc monte — mais PAS d'or : l'or dit « emboîté », pas
     « ta souris est là ». */
  .gna-brique:hover .gna-brique__tenons::before { opacity: 0.86; }

  /* ── L'emboîtement ──────────────────────────────────────────────────────
     Une course, outQuint, avec une traîne par rang vers le bas. La distance
     est --course : le tenon sur lequel la brique reposait, plus le coussin
     d'air qui l'en séparait. Elle se met à l'échelle toute seule avec --pas.
     Le claquement se joue en LUMIÈRE, pas en mouvement : l'ombre portée se
     referme 40 ms avant le contact — c'est cette avance qui fait lire l'arrivée
     comme un contact et non comme un arrêt. */
  .gna-brique[data-etat="valide"] .gna-brique__tenons::before { opacity: 0; }
  .gna-brique[data-etat="valide"] .gna-brique__tenons::after  { opacity: 0.72; }

  .gna-brique[data-etat="valide"] .gna-brique__face {
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10),
                inset 0 -1px 0 rgba(0,0,0,0.60),
                0 var(--jeu) 0 rgba(0,0,0,0.60); }

  /* Le joint posé reste BLANC 0,20 — le palier « traits structurants » de la
     charte, et il dit « fermé serré ». Les tenons dorés portent déjà
     l'information ; doubler d'un filet or sur toute la largeur de six briques,
     c'est la charte qui tombe. */
  .gna-brique[data-etat="valide"] .gna-brique__joint {
    background: rgba(255,255,255,0.20);
    animation: gna-brique-clac ${EMBOITEMENT_MS}ms ${OUT_QUINT} var(--retard, 0ms) both; }

  @keyframes gna-brique-clac {
    0%, 26% { background: rgba(255,255,255,0.08); }
    34%     { background: rgba(255,255,255,0.34); }
    100%    { background: rgba(255,255,255,0.20); } }

  /* ── L'erreur, sans quatrième couleur ───────────────────────────────────
     Elle reste haute d'un tenon, ses tenons restent éteints (mais francs), son
     joint monte, son ombre s'ouvre — et elle GLISSE de 0,1 pas vers la droite,
     soit une demi-paroi : le désalignement exact qu'une vraie brique tolère
     avant de refuser de descendre. L'arête gauche de la pile se casse, et c'est
     le signal le plus lisible de tout l'état.
     Un *shake* est un geste de magasin de jouets. */
  /* ⚠️ LA BRIQUE FAUTIVE NE BOUGE PAS. Ne pas réintroduire de décalage latéral.
     La première version en posait un de 0,1 pas, censé casser l'arête gauche de
     la pile. À l'usage il ne tient pas : le cas courant est la soumission
     ratée, qui met les cinq briques en faute d'un coup — les cinq glissent donc
     du même côté, l'arête ne casse pas, et il ne reste qu'un tressautement de
     toute la pile. Du mouvement qui ne porte aucune information.
     L'état se lit sans lui, et sans couleur : le message passe à blanc 0,92
     dans la fente, les tenons restent blancs et se font plus francs, le joint
     monte à 0,34, l'ombre s'ouvre — et surtout la brique RESTE PERCHÉE d'un
     tenon, ce qui est le vrai signal : elle n'est pas emboîtée.
     --decalage-x reste déclaré à 0 sur les trois nœuds transformés pour que la
     liste de fonctions de transform soit identique dans tous les états (cf. la
     note sur l'interpolation en matrice). */
  /* Pas de transition propre ici : celle de la règle de base s'applique.
     L'ancienne surcharge (transform 160 ms) datait du décalage latéral ; sans
     lui, elle ne régit plus que le seul mouvement qui reste — la brique qui se
     REDRESSE d'un tenon quand elle cesse d'être valide — et le faisait à une
     cadence différente de celle de l'emboîtement. Monter et descendre doivent
     se jouer sur la même courbe. */
  .gna-brique[data-etat="erreur"] .gna-brique__face {
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10),
                inset 0 -1px 0 rgba(0,0,0,0.55),
                0 12px 26px -12px rgba(0,0,0,0.9); }
  .gna-brique[data-etat="erreur"] .gna-brique__joint { background: rgba(255,255,255,0.34); }
  .gna-brique[data-etat="erreur"] .gna-brique__tenons::before { opacity: 1; }

  /* ── Le contenu ─────────────────────────────────────────────────────────
     FRÈRE de la face, jamais son enfant : la face porte la décoration, le
     contenu la surmonte en z-index 2 et reprend la même translation. C'est
     aussi ce qui garantit que rien ne peint par-dessus le texte. */
  .gna-brique__contenu {
    position: relative; z-index: 2; height: 100%;
    display: flex; flex-direction: column; justify-content: center;
    gap: calc(var(--pas) * 0.28);
    /* Le bord DROIT du premier tenon : l'étiquette se cale sur un point réel de
       la grille des tenons, pas sur un chiffre de maquettiste. */
    padding-inline: calc(var(--pas) * 0.8);
    --decalage-x: 0px;
    transform: translateY(var(--descente, 0px)) translateX(var(--decalage-x));
    transition: transform ${EMBOITEMENT_MS}ms ${OUT_QUINT} var(--retard, 0ms); }
  .gna-brique--message .gna-brique__contenu {
    justify-content: flex-start; padding-block: calc(var(--pas) * 0.5); }

  /* ⚠️ Le hamburger est fixed; z-index: 120; right: 24/40px, 64 × 64 : il couvre
     la bande y ∈ [27, 91] de la fenêtre sur les 88 px les plus à droite. Sous
     1024 la pile fait toute la largeur, et c'est la FENTE DE MESSAGE, alignée à
     droite, qui passerait dessous — une erreur illisible est un vrai défaut.
     Le dégagement est donc posé sur la casquette seule.
     Il n'est surtout PAS posé sur .gna-brique__contenu : la saisie y perdrait
     96 px en permanence, et sa bague de focus s'arrêterait visiblement avant le
     bord de la brique — à toutes les positions de défilement, pour corriger un
     recouvrement qui, lui, est passager. Le coin haut-droit de la saisie reste
     sous le bouton le temps qu'il défile ; c'est déjà le cas de tout le reste
     du site, que le hamburger survole partout. */
  @media (max-width: 1023px) {
    .gna-brique__cap { padding-right: 88px; } }

  /* La casquette : UNE seule fente, TROIS locataires, par priorité
     erreur > compteur > aide. Jamais deux à la fois — c'est ce qui garde la
     casquette à une ligne et la pile à hauteur constante. */
  .gna-brique__cap { display: flex; align-items: baseline; justify-content: space-between;
    gap: 16px; min-height: 22px; }
  /* Sous 640, la fente n'a plus la largeur d'un message aligné à droite : entre
     l'étiquette et le dégagement du hamburger il lui reste ~100 px, et
     « Dix chiffres, indicatif compris. » y tombe en trois lignes en drapeau.
     La casquette passe donc en colonne, tout au fer à gauche. */
  @media (max-width: 639px) {
    .gna-brique__cap { flex-direction: column; align-items: flex-start;
      gap: 2px; min-height: 44px; }
    .gna-brique__aide, .gna-brique__compteur, .gna-brique__message { text-align: left; }
  }

  .gna-brique__etiquette { flex: none;
    font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase;
    color: rgba(255,255,255,0.42); }

  .gna-brique__aide, .gna-brique__compteur { margin: 0; text-align: right;
    font-size: 0.78rem; line-height: 1.4; color: rgba(255,255,255,0.42); }
  /* Blanc 0,92 : le seul échelon de la charte que rien d'autre n'emploie dans
     un formulaire. C'est lui qui porte l'erreur, pas une couleur. */
  .gna-brique__message { margin: 0; text-align: right;
    font-size: 0.78rem; line-height: 1.4; color: rgba(255,255,255,0.92); }

  .gna-brique__saisie {
    width: 100%; background: none; border: 0; border-radius: 0; padding: 0;
    font: inherit;
    /* ⚠️ 1 rem : sous 16 px, iOS zoome à la prise de focus et casse le cadrage —
       fatal sur une page dont l'argument est l'alignement. */
    font-size: 1rem; font-weight: 500;
    letter-spacing: -0.01em; color: rgba(255,255,255,0.92);
    /* Le caret est blanc, pas or : cinq champs, cinq marques dorées qui
       clignotent, c'est la façon de crever le budget d'or sans s'en apercevoir. */
    caret-color: rgba(255,255,255,0.92); }
  .gna-brique__saisie::placeholder { color: rgba(255,255,255,0.28); }
  /* flex: 1 et non height: 100% — la casquette occupe déjà le haut de la
     colonne, un textarea à 100 % du contenu déborderait de la brique. */
  .gna-brique--message .gna-brique__saisie { resize: none; flex: 1 1 auto;
    min-height: 0; line-height: 1.55; }
  .gna-brique__saisie:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }
  .gna-brique__saisie[readonly] { cursor: default; }

  /* ⚠️ L'auto-remplissage de Chrome peint un fond opaque par-dessus la saisie
     transparente et détruit la face de la brique. */
  .gna-brique__saisie:-webkit-autofill,
  .gna-brique__saisie:-webkit-autofill:hover,
  .gna-brique__saisie:-webkit-autofill:focus {
    -webkit-text-fill-color: rgba(255,255,255,0.92);
    box-shadow: inset 0 0 0 1000px #111111;
    transition: background-color 9999s; }

  /* Le focus TIENT la brique, il ne la soulève pas — la soulever annulerait la
     récompense de l'emboîtement. Il ajoute une ombre de tenue et remonte
     l'arête haute de 0,10 à 0,12. */
  .gna-brique:focus-within .gna-brique__face {
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.55),
                0 10px 24px rgba(0,0,0,0.55); }

  /* ── La brique d'envoi ──────────────────────────────────────────────────
     Désarmée, elle reste ENTIÈREMENT cliquable et focalisable, en blanc 0,72
     et non 0,42 : c'est la différence entre « pas encore fini » et
     « désactivé ». Cliquer dessus lance la validation et envoie le focus sur la
     première brique fautive. Le libellé ne change pas — on ne ment pas sur ce
     que fait le bouton.
     Armée, elle descend sur le socle et passe à l'or : c'est le SEUL instant
     doré de la page avant l'envoi, et il est mérité — l'or arrive au dernier
     tenon posé.
     Pas de flèche : une brique ne porte pas de chevron. */
  .gna-brique__envoi {
    position: absolute; inset: 0; border-radius: 0 0 var(--r) var(--r);
    display: inline-flex; align-items: center; justify-content: center;
    border: 0; cursor: pointer; font: inherit;
    font-size: 0.875rem; font-weight: 700; letter-spacing: 0.02em;
    text-transform: uppercase;
    background: #111111; color: rgba(255,255,255,0.72);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.55),
                0 10px 22px -12px rgba(0,0,0,0.85);
    --decalage-x: 0px;
    transform: translateY(var(--descente, 0px)) translateX(var(--decalage-x));
    transition: background-color 320ms ${OUT_QUINT}, color 320ms ${OUT_QUINT},
                transform ${EMBOITEMENT_MS}ms ${OUT_QUINT} var(--retard, 0ms); }
  .gna-brique__envoi[data-arme="true"] { background: #fdb800; color: #0a0a0a; }
  .gna-brique__envoi[data-arme="true"]:hover { background: rgba(255,255,255,0.92); }
  .gna-brique__envoi:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }
  .gna-brique__envoi[aria-disabled="true"] { cursor: progress; }

  /* Un filet de 1 px qui court sur l'arête haute pendant l'envoi. Pas de disque
     qui tourne : un spinner n'appartient pas à cette grammaire.
     ⚠️ La découpe vit ICI, dans une boîte de 1 px de haut — surtout pas sur la
     brique, qui perdrait ses tenons. */
  .gna-brique__balayage {
    position: absolute; left: 0; right: 0; top: 0; height: 1px;
    overflow: hidden; pointer-events: none; opacity: 0;
    background-image: linear-gradient(90deg, transparent 0%, rgba(10,10,10,0.75) 50%, transparent 100%);
    background-size: 33% 100%; background-repeat: no-repeat;
    background-position: -40% 0; }
  .gna-brique__envoi[aria-disabled="true"] .gna-brique__balayage {
    opacity: 1; animation: gna-brique-balayage 1100ms linear infinite; }
  @keyframes gna-brique-balayage {
    from { background-position: -40% 0; }
    to   { background-position: 140% 0; } }

  /* ── Le socle ───────────────────────────────────────────────────────────
     Porté de SOCLE = { debord: 30, epaisseur: 14 } de VoxelHero à PAS = 50,
     soit 0,6 et 0,28 pas. Ce n'est pas une brique : pas de tenons, c'est une
     plaque. */
  /* ⚠️ Le socle DESCEND avec la pile. Du temps de l'ancrage bas il était le
     point fixe — le sol — et les briques flottaient au-dessus de lui. Ancrée en
     haut, la pile se déroule vers le bas : le socle est le dernier maillon et
     encaisse la somme de tous les jeux ouverts au-dessus. Laissé immobile, il
     se serait retrouvé à chevaucher la brique d'envoi dès qu'un champ manquait. */
  .gna-contact__socle {
    transform: translateY(var(--descente, 0px));
    transition: transform ${EMBOITEMENT_MS}ms ${OUT_QUINT} var(--retard, 0ms);
    height: calc(var(--pas) * 0.28);
    margin-inline: calc(var(--pas) * -0.6);
    border-radius: 0 0 var(--r) var(--r); background: #0d0d0d;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.06),
                0 24px 60px -20px rgba(0,0,0,0.9); }
  /* Sous 1024 la pile fait toute la largeur du contenu : un débord de 24 px
     viendrait affleurer le bord de la fenêtre. */
  @media (max-width: 1023px) { .gna-contact__socle { margin-inline: calc(var(--pas) * -0.3); } }

  /* ── Sous le socle : la panne, puis la mention ──────────────────────────
     Hauteur libre, hors de la pile : aucun reflux ne remonte dans les briques. */
  .gna-contact__sous { margin-top: 28px; }

  /* Le gabarit de .gna-avis__boite — encre translucide, filet blanc, halo or. */
  .gna-contact__panne { display: block; border-radius: 22px; padding: 18px 22px;
    background: rgba(14, 14, 14, 0.82);
    -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
    box-shadow: 0 0 0 1px rgba(255,255,255,0.12),
                0 0 0 3px rgba(253,184,0,0.07),
                0 18px 44px rgba(0,0,0,0.5); }
  .gna-contact__panne-t { margin: 0 0 6px; font-size: 0.92rem; font-weight: 600;
    color: rgba(255,255,255,0.92); }
  .gna-contact__panne p { margin: 0; font-size: 0.85rem; line-height: 1.55;
    color: rgba(255,255,255,0.72); }

  .gna-contact__mention { margin: 20px 0 0; font-size: 0.78rem; line-height: 1.6;
    color: rgba(255,255,255,0.42); }
  /* Blanc 0,72 souligné, PAS or : l'or de cette colonne appartient aux tenons
     et à la brique d'envoi. Un lien de mention légale ne se le dispute pas. */
  .gna-contact__mention-lien { color: rgba(255,255,255,0.72);
    text-decoration: underline; text-underline-offset: 3px;
    transition: color 200ms ease; }
  .gna-contact__mention-lien:hover { color: rgba(255,255,255,0.92); }
  .gna-contact__mention-lien:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  /* ── Le panneau de confirmation ─────────────────────────────────────────
     Il prend la place de la pile, dans la MÊME zone de grille : la page ne
     saute pas. Garder la pile à l'écran, verrouillée et à demi éteinte, donne
     une image pire que de la remplacer — son argument est qu'elle s'assemble ;
     une fois assemblée et postée, la laisser sous les yeux, c'est faire
     regarder des données qui ne concernent plus personne. */
  .gna-contact__succes { border-radius: 22px; padding: 40px 32px 36px;
    background: #111111;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10),
                0 24px 60px -20px rgba(0,0,0,0.9);
    /* CookieNotice est fixed; bottom: 16/22px : dans une fenêtre courte il se
       poserait sur la confirmation. */
    scroll-margin-block: 132px 140px; }
  .gna-contact__succes-t { margin: 0; font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 700;
    letter-spacing: -0.03em; line-height: 1.05; color: rgba(255,255,255,0.92); }
  .gna-contact__succes-t:focus-visible { outline: 2px solid #fdb800; outline-offset: 6px; }
  .gna-contact__succes-c { margin: 18px 0 0; font-size: 1rem; line-height: 1.65;
    color: rgba(255,255,255,0.72); }
  .gna-contact__succes-2 { margin: 10px 0 0; font-size: 0.9rem; line-height: 1.6;
    color: rgba(255,255,255,0.42); }
  .gna-contact__succes-lien { display: inline-block; margin-top: 28px;
    font-size: 0.9rem; font-weight: 500; color: #fdb800;
    background: none; border: 0; padding: 0 0 4px; cursor: pointer; font-family: inherit;
    border-bottom: 1px solid rgba(253,184,0,0.4);
    transition: color 200ms ease, border-color 200ms ease; }
  .gna-contact__succes-lien:hover { color: rgba(255,255,255,0.92);
    border-bottom-color: rgba(255,255,255,0.4); }
  .gna-contact__succes-lien:focus-visible { outline: 2px solid #fdb800; outline-offset: 4px; }

  /* ── Le pot de miel ─────────────────────────────────────────────────────
     Hors écran, JAMAIS display: none — des robots sautent les champs masqués
     ainsi. Nommé gna-champ-libre : l'appeler company ou website est la
     façon classique dont un pot de miel se met à manger de vraies demandes,
     remplies par un gestionnaire de mots de passe. */
  .gna-contact__pot { position: absolute; left: -9999px; top: auto;
    width: 1px; height: 1px; overflow: hidden; opacity: 0; }

  /* Visuellement caché. Écrit ici et non pris de Tailwind : le script du CDN
     s'exécute APRÈS la première peinture, et le titre du formulaire
     apparaîtrait une image avant de disparaître. */
  .gna-contact__vocal { position: absolute; width: 1px; height: 1px; margin: -1px;
    padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%);
    white-space: nowrap; border: 0; }

  /* ── Mouvement réduit ───────────────────────────────────────────────────
     On supprime le trajet, jamais l'information : la brique atterrit à sa
     position basse, les tenons sont or, le joint est posé. Le décalage latéral
     de l'erreur est CONSERVÉ — c'est un état, pas un mouvement. */
  @media (prefers-reduced-motion: reduce) {
    .gna-brique, .gna-brique__face, .gna-brique__contenu, .gna-brique__joint,
    .gna-brique__tenons::before, .gna-brique__tenons::after, .gna-brique__envoi,
    .gna-contact__socle {
      transition-duration: 1ms !important; transition-delay: 0ms !important; }
    .gna-brique__joint { animation: none !important; }
    .gna-brique__balayage { display: none !important; }
  }
`;

/* ════════════════════════════════════════════════════════════════════════════
   Le composant
   ════════════════════════════════════════════════════════════════════════════ */

export default function FormulaireContact() {
  const [valeurs, setValeurs] = useState<Record<Champ, string>>(VIDE);
  /** LA source unique des messages. Si un champ y figure, il est en erreur. */
  const [erreurs, setErreurs] = useState<Partial<Record<Champ, string>>>({});
  /**
   * Présentation seule : distingue « jamais visité » de « visité et laissé
   * vide ». Ne conditionne AUCUN message — deux sources de vérité pour la même
   * chose finissent toujours par diverger.
   */
  const [touches, setTouches] = useState<Partial<Record<Champ, true>>>({});
  const [phase, setPhase] = useState<Phase>('repos');
  const [panne, setPanne] = useState<Panne | null>(null);
  /** Le texte de la région `role="status"`. */
  const [annonce, setAnnonce] = useState('');
  const [tentatives, setTentatives] = useState(0);
  /**
   * Le rang qui vient de changer d'assise : c'est de lui que part la traîne de
   * PAS_TRAINE_MS vers le bas. Au montage, rien n'est assis.
   */
  /**
   * Le doublet est-il empilé ? Il faut le savoir en JS et pas seulement en CSS :
   * c'est la carte des rangs qui change, donc le calcul du relief. Voir
   * RANG_COTE / RANG_EMPILE.
   */
  const [empile, setEmpile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(REQUETE_EMPILE).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(REQUETE_EMPILE);
    const lire = () => setEmpile(mq.matches);
    lire();
    mq.addEventListener('change', lire);
    return () => mq.removeEventListener('change', lire);
  }, []);

  const RANG = empile ? RANG_EMPILE : RANG_COTE;
  const RANG_ENVOI = empile ? 5 : 4;

  // Ancrée en haut, la traîne part du rang qui vient de s'asseoir et descend :
  // au montage, on la fait partir du sommet.
  const [declencheur, setDeclencheur] = useState(0);

  const refs = useRef<Partial<Record<Champ, HTMLInputElement | HTMLTextAreaElement | null>>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const pileRef = useRef<HTMLFormElement>(null);
  const potRef = useRef<HTMLInputElement>(null);
  const succesRef = useRef<HTMLHeadingElement>(null);
  const montageRef = useRef(Date.now());
  /** Verrou SYNCHRONE : deux clics dans le même tick lisent le même `phase`
   *  périmé de la fermeture ; seule une ref les arrête. */
  const envoiRef = useRef(false);
  const courrielRef = useRef('');
  /** Les champs qui ont un jour porté quelque chose. Un `blur` sur un champ
   *  jamais rempli ne doit pas reprocher : on n'a fait que le traverser. */
  const remplisRef = useRef<Partial<Record<Champ, true>>>({});

  const id = React.useId();
  const cid = (c: Champ) => `${id}-${c}`;
  const mid = (c: Champ) => `${id}-${c}-msg`;

  /* ── Tout le visuel est DÉRIVÉ, jamais stocké ────────────────────────────
     C'est ce qui rend la transition valide → vierge gratuite : effacer un signe
     d'un téléphone fini éteint le tenon sans allumer d'erreur. */
  const etatDe = useCallback(
    (c: Champ): EtatChamp => {
      if (erreurs[c]) return 'erreur';
      if (valeurs[c].trim() !== '' && !valider(c, valeurs[c])) return 'valide';
      return 'vierge';
    },
    [erreurs, valeurs]
  );

  const assis = useCallback((c: Champ) => etatDe(c) === 'valide', [etatDe]);
  const complete = CHAMPS.every(assis);

  /** Une rangée n'est assise que si TOUTES ses briques le sont : la tour repose
   *  sur la plus haute des deux moitiés. */
  const uRang = useCallback(
    (r: number): boolean =>
      r === RANG_ENVOI ? !complete : CHAMPS.some((c) => RANG[c] === r && !assis(c)),
    [assis, complete, RANG, RANG_ENVOI]
  );

  /**
   * La descente d'une brique, en unités de `--course` (toujours ≥ 0, vers le
   * bas) :
   *
   *   descente(b) = Σ_{k < rang(b)} u(rangée k)
   *
   * ── Pourquoi la pile est ancrée EN HAUT ────────────────────────────────────
   * Elle l'était en bas : `relief(b) = −( u(b) + Σ_{k > rang(b)} u(k) )`, ce qui
   * est le modèle physique évident — le socle porte l'envoi, qui porte le
   * Message, etc., et une brique mal assise soulève tout ce qui est au-dessus
   * d'elle. À l'usage, c'est le mauvais choix : **remplir un champ faisait
   * redescendre d'un tenon toutes les briques déjà remplies au-dessus.** La
   * brique du haut bougeait donc cinq fois avant que le formulaire soit
   * complet, et rien ne restait jamais en place.
   *
   * Ancrée en haut, une brique ne dépend que des rangées **au-dessus** d'elle.
   * Conséquences, et c'est tout l'intérêt :
   *   - le doublet Prénom / Nom ne bouge jamais, c'est le point fixe ;
   *   - en remplissant dans l'ordre naturel (celui de la tabulation), ce qui
   *     bouge est toujours ce qu'on n'a **pas encore** rempli : la partie déjà
   *     assemblée est figée ;
   *   - deux briques jointives le restent — leur écart ne dépend que de u(k) de
   *     la rangée du haut, qui ne se rouvre que si l'on invalide ce champ-là.
   *
   * L'aspect au repos est identique : à vide, les cinq rangées sont mal assises,
   * donc les cinq jeux de tenons restent visibles entre les briques.
   */
  const descente = useCallback(
    (rang: number, assisPropre?: boolean) => {
      // ── La glissière du rang 0 ────────────────────────────────────────────
      // Ancrée en haut, la formule ne laisse par construction aucun jeu à la
      // première rangée : son décalage est la somme d'un ensemble vide, donc
      // toujours 0, et le doublet Prénom / Nom ne pouvait pas s'enfoncer — seul
      // le jeu SOUS lui se refermait, ce qui déplaçait le Courriel au lieu du
      // doublet. On lui donne donc un cran à lui : au repos il se pose en haut
      // de sa glissière, et il descend d'un tenon quand son champ devient bon.
      //
      // Ce cran est invisible pour la suite de la pile : le rang 1 est à 1
      // quoi qu'il arrive (soit la brique est descendue et le colle, soit elle
      // est restée haute et laisse voir ses tenons). D'où le `n = 1` de départ
      // ci-dessous — une constante, pas un cumul. Les deux moitiés peuvent donc
      // s'enfoncer chacune de leur côté sans que rien d'autre ne bouge.
      if (rang === 0) return assisPropre ? 1 : 0;
      let n = 1;
      for (let k = 1; k < rang; k++) if (uRang(k)) n++;
      return n;
    },
    [uRang]
  );

  /** Ce que React pose en inline sur chaque rangée. */
  const jetons = useCallback(
    (rang: number, i: number, assisPropre?: boolean): React.CSSProperties =>
      ({
        ['--i']: i,
        ['--descente']: `calc(var(--course) * ${descente(rang, assisPropre)})`,
        // La traîne descend maintenant DEPUIS la brique qui vient de s'asseoir,
        // puisque c'est en dessous d'elle que tout se déplace. Elle montait,
        // du temps où la pile était ancrée en bas.
        ['--retard']: `${Math.max(0, rang - declencheur) * PAS_TRAINE_MS}ms`,
        // ⚠️ Nombre calculé en JS, pas un calc() : les rangs se peignent à
        // l'envers, celui du haut doit couvrir les tenons de celui d'en dessous
        // alors qu'il vient AVANT dans le DOM.
        zIndex: 44 - rang,
      }) as React.CSSProperties,
    [descente, declencheur]
  );

  /* ── La traîne : d'où part le geste ─────────────────────────────────────── */
  const assiette = CHAMPS.map((c) => (assis(c) ? '1' : '0')).join('');
  const assietteRef = useRef(assiette);
  useEffect(() => {
    const avant = assietteRef.current;
    if (avant === assiette) return;
    assietteRef.current = assiette;
    const i = CHAMPS.findIndex((_, k) => avant[k] !== assiette[k]);
    if (i >= 0) setDeclencheur(RANG[CHAMPS[i]]);
  }, [assiette, RANG]);

  /* ── Saisie ─────────────────────────────────────────────────────────────── */

  const majChamp = useCallback((c: Champ, v: string) => {
    if (v.trim() !== '') remplisRef.current[c] = true;
    setValeurs((prev) => ({ ...prev, [c]: v }));
    // Récompenser tôt, reprocher tard : on n'efface une erreur qu'à la touche
    // près, et on n'en allume jamais pendant la frappe. Aucun anti-rebond sur
    // ce chemin — 300 ms de retard après une correction se lisent comme un
    // formulaire lent à pardonner.
    setErreurs((prev) => {
      if (!prev[c]) return prev;
      const msg = valider(c, v);
      const suite = { ...prev };
      if (msg) suite[c] = msg;
      else delete suite[c];
      return suite;
    });
  }, []);

  const surSortie = useCallback(
    (c: Champ) => {
      setTouches((t) => (t[c] ? t : { ...t, [c]: true }));
      const v = valeurs[c];
      // Vide et jamais rempli : on n'a fait que traverser le champ.
      if (v.trim() === '' && !remplisRef.current[c]) return;
      const msg = valider(c, v);
      setErreurs((prev) => {
        const suite = { ...prev };
        if (msg) suite[c] = msg;
        else delete suite[c];
        return suite;
      });
    },
    [valeurs]
  );

  /**
   * Le masque téléphone. Tout se fait **synchroniquement, dans le DOM, avant le
   * rendu de React** : on compte les chiffres à gauche du caret (l'ancre), on
   * formate, on écrit dans `el.value`, on replace le caret après le même
   * n-ième chiffre, puis on pousse dans l'état.
   *
   * ⚠️ Écrire dans `el.value` ne survit que parce que l'état reçoit
   * **exactement** la même chaîne : React compare et saute l'assignation au
   * commit, donc le caret survit au rendu. Si quiconque normalise la valeur
   * différemment entre l'écriture DOM et le `setValeurs` — minuscules, élagage,
   * un middleware — React assigne et le caret saute à la fin, soit le bug même
   * que ce dispositif existe pour empêcher. Les deux chaînes doivent rester
   * identiques octet pour octet.
   */
  const surTelephone = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const ne = e.nativeEvent as InputEvent;
      // On ne touche à rien pendant une saisie IME.
      if (ne?.isComposing) return;

      const el = e.currentTarget;
      const brut = el.value;
      const position = el.selectionStart ?? brut.length;
      const ancre = chiffresAvant(brut, position);
      const formate = formaterTelephone(brut);

      let caret = positionApresNChiffres(formate, ancre);
      // En insertion, on franchit les séparateurs qui suivent : le caret se pose
      // là où le prochain chiffre atterrira, pas devant une parenthèse
      // fermante. En suppression on ne franchit rien, sinon on se bat contre la
      // touche retour arrière.
      if (brut.length > valeurs.phone.length) {
        while (caret < formate.length && !/\d/.test(formate[caret])) caret++;
      }

      el.value = formate;
      try {
        el.setSelectionRange(caret, caret);
      } catch {
        // Certains navigateurs refusent setSelectionRange sur un input détaché.
      }
      majChamp('phone', formate);
    },
    [majChamp, valeurs.phone]
  );

  /**
   * Retour arrière au-dessus d'un séparateur. Laissé au naturel,
   * `(581) |986-8494` + Retour supprime l'espace, reformate à l'identique, et
   * il faut deux appuis pour effacer un chiffre. Un appui, un chiffre.
   */
  const surToucheTelephone = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Backspace') return;
      const el = e.currentTarget;
      const debut = el.selectionStart ?? 0;
      const fin = el.selectionEnd ?? 0;
      // Sélection étendue : on laisse le natif.
      if (debut !== fin || debut === 0) return;
      // Un chiffre juste à gauche : le natif fait déjà ce qu'il faut.
      if (/\d/.test(el.value[debut - 1])) return;

      e.preventDefault();
      let i = debut - 1;
      while (i >= 0 && !/\d/.test(el.value[i])) i--;
      if (i < 0) return;

      const ancre = chiffresAvant(el.value, i);
      const formate = formaterTelephone(el.value.slice(0, i) + el.value.slice(i + 1));
      const caret = positionApresNChiffres(formate, ancre);
      el.value = formate;
      try {
        el.setSelectionRange(caret, caret);
      } catch {
        /* idem */
      }
      majChamp('phone', formate);
    },
    [majChamp]
  );

  /**
   * ⚠️ L'auto-remplissage du navigateur n'émet pas d'événement que React voie
   * toujours passer : sans cette relecture du DOM au montage, des champs déjà
   * remplis restent perchés sur leurs tenons et le bouton ne s'arme jamais.
   * Un `setTimeout` à 0 suffit — Chrome remplit après la première peinture.
   */
  useEffect(() => {
    const t = window.setTimeout(() => {
      const repris: Partial<Record<Champ, string>> = {};
      CHAMPS.forEach((c) => {
        const v = refs.current[c]?.value ?? '';
        if (v && v !== VIDE[c]) repris[c] = v;
      });
      if (!Object.keys(repris).length) return;
      Object.keys(repris).forEach((c) => {
        remplisRef.current[c as Champ] = true;
      });
      setValeurs((prev) => ({ ...prev, ...repris }));
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  /* ── Envoi ──────────────────────────────────────────────────────────────── */

  const reussir = useCallback(() => {
    const pile = pileRef.current;
    const bascule = () => {
      setPhase('succes');
      setPanne(null);
      setAnnonce('');
      setValeurs(VIDE);
      setErreurs({});
      setTouches({});
      remplisRef.current = {};
    };
    if (!pile || prefersReducedMotion()) {
      bascule();
      return;
    }
    animate(pile, {
      opacity: [1, 0],
      translateY: [0, -14],
      duration: 300,
      ease: 'inQuad',
      onComplete: bascule,
    });
  }, []);

  const echouer = useCallback((p: Panne) => {
    setPhase('echec');
    setPanne(p);
    setAnnonce('');
  }, []);

  const soumettre = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (envoiRef.current) return;
      if (phase === 'envoi' || phase === 'succes') return;

      // Pot de miel ou plancher : faux succès, silencieux. Répondre « échec » à
      // un robot lui apprend à contourner le piège.
      const potRempli = (potRef.current?.value ?? '') !== '';
      const tropVite = Date.now() - montageRef.current < PLANCHER_MS;
      if (potRempli || tropVite) {
        console.warn(`[contact] envoi écarté — ${potRempli ? 'pot de miel' : 'plancher de temps'}`);
        reussir();
        return;
      }

      // L'utilisateur voit ce qui partira.
      const propre = normaliser(valeurs);
      setValeurs(propre);

      const fautes: Partial<Record<Champ, string>> = {};
      CHAMPS.forEach((c) => {
        const msg = valider(c, propre[c]);
        if (msg) fautes[c] = msg;
      });
      setTouches(Object.fromEntries(CHAMPS.map((c) => [c, true])) as Record<Champ, true>);

      if (Object.keys(fautes).length) {
        setErreurs(fautes);
        setPhase('repos');
        setPanne(null);
        const premier = CHAMPS.find((c) => fautes[c])!;
        const liste = CHAMPS.filter((c) => fautes[c])
          .map((c) => LIBELLE[c])
          .join(', ');
        setAnnonce(`Le message n’a pas été envoyé. À revoir : ${liste}.`);
        const el = refs.current[premier];
        el?.scrollIntoView({
          block: 'center',
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
        // preventScroll : sans lui, le navigateur se bat contre son propre
        // défilement doux.
        el?.focus({ preventScroll: true });
        return;
      }

      setErreurs({});
      envoiRef.current = true;
      setPhase('envoi');
      setPanne(null);
      setAnnonce('Envoi en cours…');
      courrielRef.current = propre.email;
      const depart = Date.now();

      try {
        // ⚠️ À usage unique : construit DANS le try, à chaque tentative. Hissé
        // hors de la fonction lors d'un refactor, la seconde requête est
        // avortée instantanément et plus personne ne peut réessayer.
        const signal =
          typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
            ? AbortSignal.timeout(DELAI_MS)
            : undefined;

        const r = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(propre),
          signal,
        });
        // Une 502 de plateforme renvoie du HTML, pas du JSON.
        const data = await r.json().catch(() => null);

        const reste = MIN_JETON_MS - (Date.now() - depart);
        if (reste > 0) await attendre(reste);

        if (r.ok && data?.success) {
          setTentatives(0);
          reussir();
          return;
        }

        if (r.status === 400 && data) {
          // Ceci ne devrait jamais arriver : la validation du client couvre
          // celle du serveur. Si ça se produit, les deux ont divergé.
          const remises: Partial<Record<Champ, string>> = {};
          const manquants = data.missing as Partial<Record<Champ, boolean>> | undefined;
          if (manquants) {
            CHAMPS.forEach((c) => {
              if (manquants[c]) remises[c] = valider(c, '') ?? 'Ce champ est vide.';
            });
          }
          if (data.error === 'Email invalide') remises.email = 'Notre serveur a refusé cette adresse.';
          if (data.error === 'Numéro de téléphone invalide')
            remises.phone = 'Notre serveur a refusé ce numéro.';

          if (Object.keys(remises).length) {
            console.error('[contact] 400 du serveur sur une saisie validée côté client', data.error);
            setErreurs(remises);
            setPhase('repos');
            const premier = CHAMPS.find((c) => remises[c])!;
            setAnnonce(`${LIBELLE[premier]} : ${remises[premier]}`);
            refs.current[premier]?.focus({ preventScroll: true });
            return;
          }
          setTentatives((n) => n + 1);
          echouer(PANNES.refus);
          return;
        }

        setTentatives((n) => n + 1);
        echouer(PANNES.serveur);
      } catch (err) {
        const reste = MIN_JETON_MS - (Date.now() - depart);
        if (reste > 0) await attendre(reste);
        setTentatives((n) => n + 1);
        echouer((err as Error)?.name === 'TimeoutError' ? PANNES.delai : PANNES.reseau);
      } finally {
        envoiRef.current = false;
      }
    },
    [phase, valeurs, reussir, echouer]
  );

  /** Le réessai rentre dans le même gestionnaire : il n'existe qu'UN seul
   *  chemin d'envoi. */
  const reessayer = useCallback(() => formRef.current?.requestSubmit(), []);

  /** Ctrl/Cmd + Entrée dans le message soumet. Un Entrée nu y insère un retour
   *  (natif, on n'intercepte pas). */
  const surToucheMessage = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        reessayer();
      }
    },
    [reessayer]
  );

  /* ── L'entrée du panneau de confirmation ─────────────────────────────────── */
  useEffect(() => {
    if (phase !== 'succes') return;
    const el = succesRef.current;
    const panneau = el?.parentElement;
    if (panneau && !prefersReducedMotion()) {
      animate(panneau, { opacity: [0, 1], translateY: [22, 0], duration: 640, ease: 'outQuint' });
    }
    panneau?.scrollIntoView({
      block: 'center',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
    // Le succès est annoncé par le FOCUS, pas par une région live — c'est le
    // motif de confirmation de GOV.UK, moins la navigation qu'on n'a pas.
    el?.focus({ preventScroll: true });
  }, [phase]);

  const recommencer = useCallback(() => {
    montageRef.current = Date.now();
    setTentatives(0);
    setPanne(null);
    setPhase('repos');
  }, []);

  /* ── Le rendu d'une brique de champ ──────────────────────────────────────── */

  const longueurMessage = valeurs.message.trim().length;

  const casquette = (c: Champ) => {
    const msg = erreurs[c];
    // UNE fente, TROIS locataires, par priorité : erreur > compteur > aide.
    const compteur =
      c === 'message' && !msg && longueurMessage > SEUIL_COMPTEUR
        ? `${longueurMessage.toLocaleString('fr-CA')} / ${MAX_MESSAGE.toLocaleString('fr-CA')}`
        : null;
    return (
      <div className="gna-brique__cap">
        <label className="gna-brique__etiquette" htmlFor={cid(c)}>
          {LIBELLE[c]}
        </label>
        {/* ⚠️ Le nœud de message est TOUJOURS au DOM, rendu vide quand il n'y a
            rien : c'est la cible d'un aria-describedby CONSTANT. Le rendre
            conditionnellement est l'approche courante et elle est pire — NVDA
            ne relit pas une cible apparue après la prise de focus. */}
        <p className="gna-brique__message" id={mid(c)}>
          {msg ?? ''}
        </p>
        {!msg && compteur && (
          <span className="gna-brique__compteur" aria-hidden="true">
            {compteur}
          </span>
        )}
        {!msg && !compteur && AIDE[c] && <p className="gna-brique__aide">{AIDE[c]}</p>}
      </div>
    );
  };

  const attributs = (c: Champ) => ({
    id: cid(c),
    className: 'gna-brique__saisie',
    value: valeurs[c],
    readOnly: phase === 'envoi',
    'aria-describedby': mid(c),
    'aria-invalid': etatDe(c) === 'erreur',
    onBlur: () => surSortie(c),
    ref: (el: HTMLInputElement | HTMLTextAreaElement | null) => {
      refs.current[c] = el;
    },
  });

  const corpsChamp = (c: Champ) => (
    <div className="gna-brique__contenu">
      {casquette(c)}
      {c === 'message' ? (
        <textarea
          {...attributs('message')}
          rows={4}
          inputMode="text"
          onChange={(e) => majChamp('message', e.currentTarget.value)}
          onKeyDown={surToucheMessage}
        />
      ) : c === 'phone' ? (
        <input
          {...attributs('phone')}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          spellCheck={false}
          placeholder="(581) 986-8494"
          onChange={surTelephone}
          onKeyDown={surToucheTelephone}
        />
      ) : c === 'email' ? (
        <input
          {...attributs('email')}
          // type="email" est CONSERVÉ : c'est ce qui donne la touche @ sur
          // mobile. `noValidate` sur le <form> neutralise sa bulle native pour
          // tous les contrôles, dans tous les navigateurs.
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(e) => majChamp('email', e.currentTarget.value)}
        />
      ) : (
        <input
          {...attributs(c)}
          type="text"
          inputMode="text"
          autoComplete={c === 'firstName' ? 'given-name' : 'family-name'}
          autoCapitalize="words"
          onChange={(e) => majChamp(c, e.currentTarget.value)}
        />
      )}
    </div>
  );

  const decor = (
    <span className="gna-brique__face" aria-hidden="true">
      <span className="gna-brique__tenons" />
      <span className="gna-brique__joint" />
    </span>
  );

  /** Une brique pleine largeur (Courriel, Téléphone, Message). */
  const brique = (c: Champ, i: number) => (
    <div
      key={c}
      className={`gna-brique ${c === 'message' ? 'gna-brique--message' : 'gna-brique--champ'}`}
      data-etat={etatDe(c)}
      data-rang={RANG[c]}
      data-remplie={valeurs[c].trim() !== ''}
      data-visite={!!touches[c]}
      style={jetons(RANG[c], i)}
    >
      {decor}
      {corpsChamp(c)}
    </div>
  );

  /* ── Le rendu ────────────────────────────────────────────────────────────── */

  if (phase === 'succes') {
    return (
      <>
        <style>{CSS}</style>
        <div className="gna-contact__succes">
          <h3 className="gna-contact__succes-t" ref={succesRef} tabIndex={-1}>
            C’est parti.
          </h3>
          <p className="gna-contact__succes-c">
            Votre message est arrivé. Vous recevrez une réponse d’ici un jour ouvrable, à{' '}
            {courrielRef.current}.
          </p>
          <p className="gna-contact__succes-2">C’est pressant ? {TEL_MAISON}.</p>
          <button type="button" className="gna-contact__succes-lien" onClick={recommencer}>
            Envoyer un autre message
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{CSS}</style>

      <form
        ref={(el) => {
          formRef.current = el;
          pileRef.current = el;
        }}
        className="gna-contact__pile"
        // ⚠️ C'est ceci qui tue toute bulle native, pour tout contrôle, dans
        // tout navigateur. Aucun `required`, `pattern`, `minLength` ni
        // `maxLength` dans le balisage : `maxLength` tronque silencieusement un
        // collage, ce qui se lit comme le navigateur qui mange votre texte.
        noValidate
        onSubmit={soumettre}
        data-phase={phase}
        data-complete={complete}
        aria-busy={phase === 'envoi'}
        // Le débattement à réserver en haut : une hauteur de tenon par rangée.
        style={{ ['--rangs' as string]: RANG_ENVOI + 1 }}
      >
        {/* Rang 0 — le doublet. Les deux moitiés s'enfoncent indépendamment :
            une paire à moitié enfoncée est physiquement exacte.
            ⚠️ L'enveloppe ne porte que --paire et --champ (qui pose --corps) :
            pas .gna-brique, cf. la note dans le CSS. */}
        <div className="gna-brique--champ gna-brique--paire">
          {(['firstName', 'lastName'] as const).map((c, k) => (
            <div
              key={c}
              className="gna-brique gna-brique__demie"
              data-etat={etatDe(c)}
              data-rang={RANG[c]}
              data-remplie={valeurs[c].trim() !== ''}
              data-visite={!!touches[c]}
              style={jetons(RANG[c], k, assis(c))}
            >
              {decor}
              {corpsChamp(c)}
            </div>
          ))}
        </div>

        {brique('email', 2)}
        {brique('phone', 3)}
        {brique('message', 4)}

        {/* Rang 4 — l'envoi. */}
        <div
          className="gna-brique gna-brique--envoi"
          data-rang={RANG_ENVOI}
          style={jetons(RANG_ENVOI, 5)}
        >
          <button
            type="submit"
            className="gna-brique__envoi"
            data-arme={complete && phase !== 'envoi'}
            aria-disabled={phase === 'envoi'}
          >
            <span className="gna-brique__tenons" aria-hidden="true" />
            <span className="gna-brique__balayage" aria-hidden="true" />
            {phase === 'envoi' ? 'Envoi en cours…' : tentatives > 0 ? 'Réessayer' : 'Envoyer le message'}
          </button>
        </div>

        {/* Le socle vient après la dernière rangée : sa descente est celle de
            l'envoi, plus le jeu que l'envoi laisse ouvert tant que la pile
            n'est pas complète. */}
        <div
          className="gna-contact__socle"
          aria-hidden="true"
          style={jetons(RANG_ENVOI + 1, 6)}
        />

        <input
          ref={potRef}
          className="gna-contact__pot"
          type="text"
          name="gna-champ-libre"
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
        />

        {/* Poli, jamais assertif : cinq `role="alert"` de champ seraient cinq
            interruptions qui se courent après sur une soumission ratée. Les
            messages de champ sont annoncés quand le focus entre — précisément
            quand ils servent. */}
        <p className="gna-contact__vocal" role="status">
          {annonce}
        </p>
      </form>

      <div className="gna-contact__sous">
        {/* Assertif, celui-là : on attend un aller-retour réseau sans rien à
            regarder, il mérite l'interruption. */}
        {panne && (
          <div className="gna-contact__panne" role="alert">
            <p className="gna-contact__panne-t">{panne.titre}</p>
            <p>{tentatives >= 2 ? ESCALADE : panne.corps}</p>
          </div>
        )}

        <p className="gna-contact__mention">
          Ce formulaire ne recueille que ce que vous y écrivez — nom, courriel, téléphone,
          message. Voir la{' '}
          <a className="gna-contact__mention-lien" href="/politique-confidentialite">
            politique de confidentialité
          </a>
          .
        </p>
      </div>
    </>
  );
}

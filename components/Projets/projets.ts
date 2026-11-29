/**
 * projets — les données de la page « Nos projets », et rien d'autre.
 *
 * Chaque projet est un **coffret** sur l'étagère de la page — l'essentiel sur
 * la boîte (`Etagere.tsx`) — et une **notice** dedans, qui dit tout
 * (`Notice.tsx`). Les coffrets sont numérotés dans l'ordre de ce tableau ;
 * chaque service engagé est une **pièce**, une brique gravée de son nom
 * (`Montage.tsx`). Voir `pages/ProjetsPage.tsx`.
 *
 * ⚠️ PROVISOIRE — les projets ci-dessous sont **inventés** : des cas
 * réalistes pour des PME du Québec, alignés sur les services de la maison, mais
 * aucun n'a existé. Ils sont là pour juger la page. Jean-Chérif les remplacera
 * par les vrais dossiers ; il n'y a que `PROJETS` à modifier (et `PROVISOIRE` à
 * passer à `false`, ce qui retire les avertissements affichés sur la page).
 *
 * ── Ajouter un projet ───────────────────────────────────────────────────────
 * Tout se fait ici ; la page ne nomme ni ne compte jamais les projets.
 *   1. Copier un bloc de `PROJETS` et le coller à la fin du tableau.
 *   2. Lui donner un `slug` unique (c'est son adresse : /projets#p-<slug>) —
 *      et ne plus jamais le renommer une fois le lien partagé.
 *   3. Remplacer les textes : titre, accroche, client, région, durée, équipe,
 *      services (`pieces`), départ, construit, chiffres (`resultats`, le
 *      premier paraît sur l'étiquette de l'étagère).
 *   4. Déposer l'image dans `public/projets/` et le logo dans
 *      `public/logos-clients/`, et pointer `image.src` et `logo.src` vers eux.
 *      Les deux sont facultatifs.
 * Le numéro (« N° 04 »), le coffret, sa place sur l'étagère, la notice, les
 * flèches d'un projet à l'autre et le lien direct se font tout seuls.
 *
 * ── L'ordre ─────────────────────────────────────────────────────────────────
 * Celui de l'étagère, de gauche à droite, et des numéros « N° 01 »… : le
 * premier livré d'abord. Le dernier coffret de l'étagère est le plus récent ;
 * le suivant est celui du visiteur.
 *
 * ── Le client ───────────────────────────────────────────────────────────────
 * Il se présente par son **logo** (`logo`, s'il accepte d'être nommé), par son
 * type d'entreprise et par sa région. ⚠️ LOGOS PROVISOIRES — ceux de
 * `BandeauConfiance`, des marques réelles sans aucun rapport avec GNA, posées
 * pour juger la mise en page. Les vrais vont dans `public/logos-clients/`.
 *
 * ── L'image ─────────────────────────────────────────────────────────────────
 * Le livrable en vrai — une capture d'écran ou une photo, en 16/10, dans
 * `public/projets/`. Elle est l'impression de la face avant du coffret, et
 * l'image en grand de la notice.
 * ⚠️ Les SVG actuels sont des MAQUETTES marquées « Exemple » : à
 * remplacer par les vraies captures (.webp de préférence, cf.
 * `scripts/optimiser-images.mjs`), même nom de fichier ou `src` mis à jour ici.
 */

/* ────────────────────────────────────────────────────────────────────────
   Les pièces — un service, une brique
   ──────────────────────────────────────────────────────────────────────── */

export type PieceId =
  | 'solutions'
  | 'automatisation'
  | 'donnees'
  | 'conseil'
  | 'financement'
  | 'formation'
  | 'optimisation';

export type Piece = {
  id: PieceId;
  /** Le nom gravé sur la brique — et écrit partout ailleurs. */
  libelle: string;
  /**
   * La longueur de la brique, en tenons. Des longueurs réelles LEGO seulement
   * (2×4, 2×6, 2×8), et **paires** : le montage centre chaque brique sur une
   * largeur de `--n` tenons, elle aussi paire, et (n − l) / 2 tombe alors sur
   * un tenon entier — les tenons d'une brique se posent pile sur ceux de la
   * brique du dessous. Les noms les plus longs ont la brique la plus longue,
   * pour que la gravure tienne dessus.
   */
  longueur: 4 | 6 | 8;
};

export const PIECES: Piece[] = [
  { id: 'solutions', libelle: 'Solutions numériques', longueur: 8 },
  { id: 'automatisation', libelle: 'Automatisation', longueur: 6 },
  { id: 'donnees', libelle: 'Données & BI', longueur: 6 },
  { id: 'conseil', libelle: 'Conseil stratégique', longueur: 8 },
  { id: 'financement', libelle: 'Support financier', longueur: 8 },
  { id: 'formation', libelle: 'Formation', longueur: 4 },
  { id: 'optimisation', libelle: 'Optimisation web', longueur: 6 },
];

export const PIECE_PAR_ID: Record<PieceId, Piece> = Object.fromEntries(
  PIECES.map((p) => [p.id, p]),
) as Record<PieceId, Piece>;

/* ────────────────────────────────────────────────────────────────────────
   Les projets — une étape chacun
   ──────────────────────────────────────────────────────────────────────── */

export type Projet = {
  /** Le lien profond : `/projets#p-<slug>`. Stable — jamais renommé une fois partagé. */
  slug: string;
  /** Ce qu'on a livré, en trois à six mots. */
  titre: string;
  /** Une phrase : ce que le projet a changé, dit simplement. Elle suit le titre de la notice. */
  accroche: string;
  /** Le type d'entreprise (« Distributeur alimentaire ») ; le nom, s'il est dit, passe par le logo. */
  client: string;
  /** La région administrative (« Montérégie »). */
  region: string;
  /** Texte libre, court : « 4 mois ». */
  duree: string;
  /** Personnes de la maison sur le projet. */
  equipe: number;
  /**
   * Les briques du montage : un service par brique, et ce que ce service a
   * fait ici. L'ordre est libre — `plan()` pose la plus longue au sol.
   */
  pieces: { piece: PieceId; note: string }[];
  /** Le problème, deux ou trois phrases. */
  depart: string;
  /** La solution, deux à quatre phrases. */
  construit: string;
  /**
   * Deux ou trois chiffres, la valeur courte et lisible en très gros
   * (« −38 % », « 2 400 », « 6 sem. »). Le premier est celui de l'étiquette,
   * sous le coffret : le plus parlant d'abord. Laisser vide tant que rien
   * n'est mesuré : l'étape des chiffres disparaît plutôt que d'en inventer.
   */
  resultats: { valeur: string; legende: string }[];
  /**
   * Le livrable, en image — facultatif. `src` en 16/10 dans `public/projets/`,
   * `alt` qui dit ce qu'on voit, `legende` sous l'image, en une ligne.
   */
  image?: { src: string; alt: string; legende?: string };
  /**
   * Le logo du client — facultatif. Un SVG dans `public/logos-clients/`,
   * blanchi en CSS quelle que soit sa couleur ; `nom` est ce que le lecteur
   * d'écran dit à sa place.
   */
  logo?: { src: string; nom: string };
};

/**
 * Tant que c'est vrai, la page le dit — sous le titre, et chaque notice sous
 * ses chiffres : un prospect ne doit pas prendre « −38 % » pour une mesure.
 */
export const PROVISOIRE = true;

/** ⚠️ PROVISOIRE — voir l'en-tête du fichier. Dans l'ordre de la notice : le premier posé d'abord. */
export const PROJETS: Projet[] = [
  {
    slug: 'tableau-de-bord-production',
    titre: 'Tableau de bord de production',
    accroche:
      'Les chiffres de l’usine, réunis chaque matin sur un seul écran — et lus en réunion de production.',
    client: 'Manufacturier de portes et fenêtres',
    region: 'Chaudière-Appalaches',
    duree: '2 mois',
    equipe: 2,
    logo: { src: '/logos-clients/dropbox.svg', nom: 'Dropbox' },
    image: {
      src: '/projets/tableau-de-bord-production.svg',
      alt: 'Le tableau de bord de production : cadence, rebuts, retards, par ligne.',
      legende: 'Le portrait de l’usine, chaque matin à 7 h.',
    },
    pieces: [
      { piece: 'donnees', note: 'les données de l’usine réunies, puis le tableau de bord de production' },
      { piece: 'formation', note: 'les superviseurs formés à lire et à tenir leurs indicateurs' },
    ],
    depart:
      'Les chiffres de production existaient — dans l’ERP, dans les feuilles de quart, dans la tête du contremaître. Les réunir prenait une journée par semaine, et le portrait arrivait toujours trop tard pour corriger le tir.',
    construit:
      'Les sources ont été branchées ensemble, et un tableau de bord montre chaque matin la cadence, les rebuts et les retards par ligne. Les superviseurs ont été formés à s’en servir en réunion de production, pas seulement à le regarder.',
    resultats: [
      { valeur: '−12 %', legende: 'de rebuts en six mois' },
      { valeur: '1 j', legende: 'de compilation gagné chaque semaine' },
      { valeur: '7 h', legende: 'le portrait de l’usine est prêt, chaque matin' },
    ],
  },
  {
    slug: 'application-de-tournees',
    titre: 'Application de tournées',
    accroche: 'La tournée du jour dans la poche de quarante employés, réseau ou pas.',
    client: 'Entreprise d’entretien d’immeubles',
    region: 'Laval',
    duree: '4 mois',
    equipe: 3,
    logo: { src: '/logos-clients/slack.svg', nom: 'Slack' },
    image: {
      src: '/projets/application-de-tournees.svg',
      alt: 'L’application mobile : la tournée du jour, arrêt par arrêt.',
      legende: 'La tournée, arrêt par arrêt — elle tient sans réseau dans les sous-sols.',
    },
    pieces: [
      { piece: 'solutions', note: 'l’application mobile des équipes, hors ligne compris' },
      { piece: 'automatisation', note: 'la planification des tournées et les rapports envoyés au client sans intervention' },
      { piece: 'formation', note: 'les équipes terrain accompagnées pendant les deux premières semaines' },
    ],
    depart:
      'Quarante employés sur la route, des feuilles de route papier, et des rapports de visite tapés le soir. Les clients rappelaient pour savoir si le passage avait eu lieu.',
    construit:
      'Une application mobile qui donne la tournée du jour, fonctionne sans réseau dans les sous-sols, et produit le rapport de visite en quelques touches. La planification se fait seule à partir des contrats, et le client reçoit son rapport dans l’heure.',
    resultats: [
      { valeur: '< 1 h', legende: 'entre la visite et le rapport au client' },
      { valeur: '40', legende: 'employés équipés' },
      { valeur: '4 mois', legende: 'du premier atelier au déploiement complet' },
    ],
  },
  {
    slug: 'portail-commandes-b2b',
    titre: 'Portail de commandes B2B',
    accroche:
      'Deux cents détaillants commandent en ligne, sur l’inventaire réel, sans que personne ne ressaisisse rien.',
    client: 'Distributeur alimentaire',
    region: 'Montérégie',
    duree: '6 semaines',
    equipe: 3,
    logo: { src: '/logos-clients/shopify.svg', nom: 'Shopify' },
    image: {
      src: '/projets/portail-commandes-b2b.svg',
      alt: 'Le portail de commandes : le catalogue des détaillants, branché sur l’inventaire réel.',
      legende: 'Le catalogue, tel que les détaillants le voient chaque matin.',
    },
    pieces: [
      { piece: 'solutions', note: 'le portail, branché sur l’inventaire réel de l’entrepôt' },
      { piece: 'automatisation', note: 'approbation des commandes sous un seuil et relance des paniers laissés en plan' },
      { piece: 'donnees', note: 'le tableau des volumes par détaillant, chaque matin' },
    ],
    depart:
      'Deux cents détaillants passaient commande par courriel et par téléphone, puis trois personnes ressaisissaient tout dans l’ERP. Une commande sur vingt repartait avec une erreur, et personne ne voyait le portrait du mois avant sa fin.',
    construit:
      'Un portail de commandes relié à l’inventaire réel, avec approbation automatique sous un seuil et relance des paniers abandonnés. Les commandes entrent dans l’ERP sans ressaisie. Un tableau de bord suit les volumes par détaillant, chaque matin.',
    resultats: [
      { valeur: '−38 %', legende: 'de temps de saisie' },
      { valeur: '2 400', legende: 'commandes par mois' },
      { valeur: '6 sem.', legende: 'du besoin à la mise en ligne' },
    ],
  },
];

/* ────────────────────────────────────────────────────────────────────────
   Le plan de montage
   ──────────────────────────────────────────────────────────────────────── */

export type Rang = {
  piece: Piece;
  /** Le rang depuis la plaque : 0 au sol. */
  k: number;
  /**
   * Le décalage d'appareil, en tenons. Les rangs impairs glissent d'un tenon
   * pour que les joints ne s'alignent pas d'un rang à l'autre — c'est ce qui
   * fait tenir un mur. Le sens alterne d'un projet au suivant : deux montages
   * aux mêmes pièces ne sont pas tout à fait le même objet.
   */
  d: -1 | 0 | 1;
};

/**
 * Le plan d'un montage, pur et déterministe : la brique la plus longue au sol,
 * les autres par-dessus, de la plus longue à la plus courte. Le tri est
 * stable — deux pièces de même longueur gardent l'ordre du projet.
 */
export function plan(projet: Projet): Rang[] {
  const sens: -1 | 1 = PROJETS.indexOf(projet) % 2 ? 1 : -1;
  return projet.pieces
    .map((p, i) => ({ piece: PIECE_PAR_ID[p.piece], i }))
    .sort((a, b) => b.piece.longueur - a.piece.longueur || a.i - b.i)
    .map(({ piece }, k) => ({ piece, k, d: k % 2 ? sens : 0 }));
}

/** Le numéro d'une étape à partir de son rang : « 01 », « 02 »… */
export const numeroEtape = (i: number) => String(i + 1).padStart(2, '0');

/** Le numéro d'étape d'un projet : l'ordre de `PROJETS`. */
export const numero = (projet: Projet) => numeroEtape(PROJETS.indexOf(projet));

/**
 * projets — les données de la page « Nos projets », et rien d'autre.
 *
 * La page est une notice de montage : chaque projet est une **étape**, une
 * petite construction en briques posée sur sa plaque, et chaque brique est un
 * **service** de la maison. Une pièce = un service, et c'est la même liste qui
 * sert d'encadré des pièces (les filtres) en tête de page. Voir `Montage.tsx`
 * pour le dessin et `pages/ProjetsPage.tsx` pour la mise en page.
 *
 * ⚠️ PROVISOIRE — les huit projets ci-dessous sont **inventés** : des cas
 * réalistes pour des PME du Québec, alignés sur les services de la maison, mais
 * aucun n'a existé. Ils sont là pour juger la page. Jean-Chérif les remplacera
 * par les vrais dossiers ; il n'y a que `PROJETS` à modifier (et `PROVISOIRE` à
 * passer à `false`, ce qui retire l'avertissement affiché sur la page).
 *
 * Les clients ne sont **jamais nommés**, même dans les vrais cas : le type
 * d'entreprise et la région suffisent, et c'est ce que la page annonce.
 *
 * ── Les images ──────────────────────────────────────────────────────────────
 * La tuile montre le montage en briques ; le panneau montre **le livrable en
 * vrai** — c'est le ressort de la page Équipe (la figurine sur la tuile, la
 * photo dans le panneau), repris tel quel. Chaque projet peut porter une
 * `image` : une capture d'écran ou une photo, en 16/10, déposée dans
 * `public/projets/`. Elle paraît en grand dans le panneau, sous « Le
 * livrable ». Sans image, la section n'existe pas.
 *
 * Sur la tuile, c'est le **logo du client** qui tient le coin haut-droit de la
 * scène (`logo`), en blanc de charte comme la bande « Ils nous ont fait
 * confiance » — une vignette de l'image y avait été essayée, trop petite pour
 * dire quoi que ce soit. Le logo est facultatif lui aussi.
 *
 * ⚠️ LOGOS PROVISOIRES — ceux de `BandeauConfiance`, des marques réelles sans
 * aucun rapport avec GNA, posées pour juger la mise en page. Les vrais logos
 * vont dans `public/logos-clients/`, comme pour la bande.
 *
 * ⚠️ Les huit SVG de `public/projets/` sont des MAQUETTES marquées « Exemple »,
 * dessinées pour juger la mise en page : à remplacer par les vraies captures
 * (.webp de préférence, cf. `scripts/optimiser-images.mjs`), même nom de
 * fichier ou `src` mis à jour ici.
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
   * (2×4, 2×6, 2×8), et **paires** : la scène centre chaque brique sur une
   * largeur de `--n` tenons, elle aussi paire, et (n − l) / 2 tombe alors sur
   * un tenon entier — les tenons d'une brique se posent pile sur ceux de la
   * brique du dessous.
   */
  longueur: 4 | 6 | 8;
};

/**
 * L'ordre est celui de l'encadré des pièces. Les longueurs ne sont pas un
 * classement : ce sont les services au nom le plus long qui reçoivent la
 * brique la plus longue, pour que la gravure tienne dessus.
 */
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
  /** Le type d'entreprise, jamais son nom. */
  client: string;
  /** La région administrative (« Montérégie »), jamais la ville : c'est ce qui garde le client anonyme. */
  region: string;
  secteur: string;
  annee: number;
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
   * Deux ou trois chiffres, la valeur courte et lisible en gros (« −38 % »,
   * « 2 400 », « 6 sem. »). Laisser vide tant que le chiffre n'est pas mesuré :
   * le panneau affiche alors « Résultats à venir. » plutôt qu'un faux chiffre.
   */
  resultats: { valeur: string; legende: string }[];
  /**
   * Le livrable, en image — facultatif. `src` en 16/10 dans `public/projets/`,
   * `alt` qui dit ce qu'on voit (c'est le texte du lecteur d'écran dans le
   * panneau), `legende` sous l'image, en une ligne.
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
 * Tant que c'est vrai, la page porte une ligne « Exemples — les projets réels
 * arrivent. » : un prospect ne doit pas prendre « −38 % » pour une mesure.
 */
export const PROVISOIRE = true;

/**
 * ⚠️ PROVISOIRE — voir l'en-tête du fichier. Écrits **du plus récent au plus
 * ancien** : c'est l'ordre de la page, et le numéro d'étape (01, 02…) suit
 * l'ordre de ce tableau.
 */
export const PROJETS: Projet[] = [
  {
    slug: 'portail-commandes-b2b',
    logo: { src: '/logos-clients/shopify.svg', nom: 'Shopify' },
    image: {
      src: '/projets/portail-commandes-b2b.svg',
      alt: 'Le portail de commandes : le catalogue des détaillants, branché sur l’inventaire réel.',
      legende: 'Le catalogue, tel que les détaillants le voient chaque matin.',
    },
    titre: 'Portail de commandes B2B',
    client: 'Distributeur alimentaire',
    region: 'Montérégie',
    secteur: 'Agroalimentaire',
    annee: 2025,
    duree: '6 semaines',
    equipe: 3,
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
      { valeur: '−38 %', legende: 'de temps de saisie' },
      { valeur: '2 400', legende: 'commandes par mois' },
      { valeur: '6 sem.', legende: 'du besoin à la mise en ligne' },
    ],
  },
  {
    slug: 'facturation-sans-ressaisie',
    logo: { src: '/logos-clients/stripe.svg', nom: 'Stripe' },
    image: {
      src: '/projets/facturation-sans-ressaisie.svg',
      alt: 'La liste des factures générées à partir des feuilles de temps, avec leur état.',
      legende: 'Les 38 factures du mois, générées en une matinée.',
    },
    titre: 'Facturation sans ressaisie',
    client: 'Cabinet comptable',
    region: 'Capitale-Nationale',
    secteur: 'Services professionnels',
    annee: 2025,
    duree: '3 mois',
    equipe: 2,
    pieces: [
      { piece: 'automatisation', note: 'les feuilles de temps deviennent des factures, validées d’un clic' },
      { piece: 'conseil', note: 'la révision du cycle de facturation avant d’automatiser quoi que ce soit' },
    ],
    depart:
      'Chaque fin de mois, deux adjointes recopiaient les feuilles de temps de quatorze professionnels dans le logiciel de facturation. Quatre jours de saisie, des oublis, et des factures qui partaient le 10 au lieu du 1er.',
    construit:
      'D’abord le cycle lui-même : moins d’étapes, un seul point de validation. Ensuite l’automatisation : les feuilles de temps approuvées se transforment en factures, les écarts sont signalés avant l’envoi, et le suivi des paiements se fait au même endroit.',
    resultats: [
      { valeur: '4 j → ½ j', legende: 'de clôture mensuelle' },
      { valeur: 'le 1er', legende: 'les factures partent à date' },
    ],
  },
  {
    slug: 'feuille-de-route-numerique',
    logo: { src: '/logos-clients/asana.svg', nom: 'Asana' },
    image: {
      src: '/projets/feuille-de-route-numerique.svg',
      alt: 'La feuille de route sur trois ans, en phases.',
      legende: 'Trois ans, trois phases — la première déjà financée.',
    },
    titre: 'Feuille de route numérique',
    client: 'Coopérative agricole',
    region: 'Centre-du-Québec',
    secteur: 'Agricole',
    annee: 2025,
    duree: '4 mois',
    equipe: 3,
    pieces: [
      { piece: 'conseil', note: 'le diagnostic, puis un plan sur trois ans avec des étapes mesurables' },
      { piece: 'formation', note: 'les chefs d’équipe outillés pour porter le changement' },
      { piece: 'financement', note: 'le montage du dossier de subvention pour la première phase' },
    ],
    depart:
      'Six outils qui ne se parlaient pas, un fournisseur par service, et un conseil d’administration qui demandait « par où commencer ». Le besoin n’était pas un logiciel de plus : c’était un ordre de marche.',
    construit:
      'Un diagnostic des opérations, puis une feuille de route sur trois ans : ce qu’on remplace, ce qu’on garde, dans quel ordre, et avec quel budget. Les chefs d’équipe ont été formés pour porter la première phase, et le dossier de subvention a été monté avec eux.',
    resultats: [
      { valeur: '3 ans', legende: 'de feuille de route, chiffrée' },
      { valeur: '6 → 2', legende: 'outils au terme de la phase 1' },
    ],
  },
  {
    slug: 'tableau-de-bord-production',
    logo: { src: '/logos-clients/dropbox.svg', nom: 'Dropbox' },
    image: {
      src: '/projets/tableau-de-bord-production.svg',
      alt: 'Le tableau de bord de production : cadence, rebuts, retards, par ligne.',
      legende: 'Le portrait de l’usine, chaque matin à 7 h.',
    },
    titre: 'Tableau de bord de production',
    client: 'Manufacturier de portes et fenêtres',
    region: 'Chaudière-Appalaches',
    secteur: 'Manufacturier',
    annee: 2024,
    duree: '2 mois',
    equipe: 2,
    pieces: [
      { piece: 'donnees', note: 'les données de l’usine réunies, puis le tableau de bord de production' },
      { piece: 'formation', note: 'les superviseurs formés à lire et à tenir leurs indicateurs' },
    ],
    depart:
      'Les chiffres de production existaient — dans l’ERP, dans les feuilles de quart, dans la tête du contremaître. Les réunir prenait une journée par semaine, et le portrait arrivait toujours trop tard pour corriger le tir.',
    construit:
      'Les sources ont été branchées ensemble, et un tableau de bord montre chaque matin la cadence, les rebuts et les retards par ligne. Les superviseurs ont été formés à s’en servir en réunion de production, pas seulement à le regarder.',
    resultats: [
      { valeur: '1 j → 0', legende: 'de compilation par semaine' },
      { valeur: '−12 %', legende: 'de rebuts en six mois' },
    ],
  },
  {
    slug: 'application-de-tournees',
    logo: { src: '/logos-clients/slack.svg', nom: 'Slack' },
    image: {
      src: '/projets/application-de-tournees.svg',
      alt: 'L’application mobile : la tournée du jour, arrêt par arrêt.',
      legende: 'La tournée du jour, dans la poche de quarante employés.',
    },
    titre: 'Application de tournées',
    client: 'Entreprise d’entretien d’immeubles',
    region: 'Laval',
    secteur: 'Services',
    annee: 2024,
    duree: '4 mois',
    equipe: 3,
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
      { valeur: '40', legende: 'employés équipés' },
      { valeur: '< 1 h', legende: 'entre la visite et le rapport' },
    ],
  },
  {
    slug: 'refonte-site-referencement',
    logo: { src: '/logos-clients/airbnb.svg', nom: 'Airbnb' },
    image: {
      src: '/projets/refonte-site-referencement.svg',
      alt: 'Le site refait, sur ordinateur et sur téléphone, avec la prise de rendez-vous.',
      legende: 'Le site sur téléphone d’abord — c’est là que les patients sont.',
    },
    titre: 'Refonte du site et référencement',
    client: 'Clinique multidisciplinaire',
    region: 'Lanaudière',
    secteur: 'Santé',
    annee: 2024,
    duree: '10 semaines',
    equipe: 2,
    pieces: [
      { piece: 'optimisation', note: 'la vitesse, le référencement local et le parcours de prise de rendez-vous' },
      { piece: 'solutions', note: 'le site lui-même, et la prise de rendez-vous en ligne' },
    ],
    depart:
      'Un site de 2016, lent sur téléphone, invisible dans les recherches locales, et une réceptionniste qui prenait les rendez-vous au téléphone entre deux patients.',
    construit:
      'Un site refait pour le téléphone d’abord, avec la prise de rendez-vous en ligne par professionnel. Le référencement local a été repris page par page, et la performance mesurée avant et après.',
    resultats: [
      { valeur: '×3', legende: 'de rendez-vous pris en ligne' },
      { valeur: '1,2 s', legende: 'de chargement sur téléphone' },
    ],
  },
  {
    slug: 'prevision-des-stocks',
    logo: { src: '/logos-clients/figma.svg', nom: 'Figma' },
    image: {
      src: '/projets/prevision-des-stocks.svg',
      alt: 'Les ventes réelles et la prévision, avec les quantités à commander par succursale.',
      legende: 'La commande de la semaine, proposée par succursale.',
    },
    titre: 'Prévision des stocks',
    client: 'Quincaillerie indépendante, trois succursales',
    region: 'Bas-Saint-Laurent',
    secteur: 'Commerce de détail',
    annee: 2023,
    duree: '5 mois',
    equipe: 3,
    pieces: [
      { piece: 'donnees', note: 'l’historique des ventes réuni, puis le modèle de prévision par succursale' },
      { piece: 'automatisation', note: 'les propositions de commande générées chaque semaine' },
      { piece: 'conseil', note: 'la politique de stock revue avec la direction' },
    ],
    depart:
      'Trois succursales, trois façons de commander, et deux fois par année les mêmes ruptures sur les mêmes produits — pendant que d’autres dormaient en entrepôt.',
    construit:
      'L’historique des ventes des trois magasins a été réuni et un modèle propose chaque semaine les quantités à commander, par succursale et par saison. La politique de stock a été revue avec la direction pour que les seuils aient un sens.',
    resultats: [
      { valeur: '−27 %', legende: 'de ruptures sur les produits courants' },
      { valeur: '−18 %', legende: 'de stock dormant' },
    ],
  },
  {
    slug: 'dossier-cdae-rsde',
    logo: { src: '/logos-clients/spotify.svg', nom: 'Spotify' },
    image: {
      src: '/projets/dossier-cdae-rsde.svg',
      alt: 'Le dossier CDAE et les deux programmes obtenus.',
      legende: 'Deux programmes, trois années récupérées.',
    },
    titre: 'Dossier CDAE et crédits RS&DE',
    client: 'Studio de logiciels',
    region: 'Estrie',
    secteur: 'Technologies',
    annee: 2023,
    duree: '3 mois',
    equipe: 2,
    pieces: [
      { piece: 'financement', note: 'l’admissibilité, puis les deux dossiers montés et déposés' },
      { piece: 'conseil', note: 'la structure de l’entreprise et de ses projets, revue pour les années suivantes' },
    ],
    depart:
      'Une équipe de douze développeurs, des projets de recherche réels, et aucune demande déposée depuis trois ans faute de temps pour comprendre les programmes.',
    construit:
      'L’admissibilité a été établie projet par projet, puis les dossiers CDAE et RS&DE ont été montés et déposés. La documentation des projets a été mise en place pour que les années suivantes se fassent sans nous.',
    resultats: [
      { valeur: '2', legende: 'programmes obtenus' },
      { valeur: '3 ans', legende: 'de rétroactivité récupérée' },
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
   * fait tenir un mur. Le sens vient de la parité de l'année : deux montages
   * aux mêmes pièces ne sont pas tout à fait le même objet.
   */
  d: -1 | 0 | 1;
};

/**
 * Le plan d'un montage, pur et déterministe (un lien partagé doit montrer le
 * même objet) : la brique la plus longue au sol, les autres par-dessus, de la
 * plus longue à la plus courte. Le tri est stable — deux pièces de même
 * longueur gardent l'ordre du projet.
 */
export function plan(projet: Projet): Rang[] {
  const sens: -1 | 1 = projet.annee % 2 ? 1 : -1;
  return projet.pieces
    .map((p, i) => ({ piece: PIECE_PAR_ID[p.piece], i }))
    .sort((a, b) => b.piece.longueur - a.piece.longueur || a.i - b.i)
    .map(({ piece }, k) => ({ piece, k, d: k % 2 ? sens : 0 }));
}

/** Le plus haut montage : c'est lui qui fixe la hauteur commune des scènes. */
export const RANGS_MAX = Math.max(...PROJETS.map((p) => p.pieces.length));

/** Le nombre de projets qui emploient chaque pièce — les « ×4 » de l'encadré. */
export const COMPTES: Record<PieceId, number> = PIECES.reduce(
  (acc, piece) => {
    acc[piece.id] = PROJETS.filter((p) => p.pieces.some((x) => x.piece === piece.id)).length;
    return acc;
  },
  {} as Record<PieceId, number>,
);

/** Le numéro d'étape : « 01 », « 02 »… l'ordre de `PROJETS`, stable sous filtre. */
export const numero = (projet: Projet) =>
  String(PROJETS.indexOf(projet) + 1).padStart(2, '0');

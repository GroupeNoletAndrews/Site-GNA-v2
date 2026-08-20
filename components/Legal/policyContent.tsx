import React from 'react';

/**
 * policyContent — le texte de la politique de confidentialité, et lui seul.
 *
 * Il vit séparé de sa mise en scène : `PolicyDocument` le pose en colonne,
 * `PolicyWall` le cache derrière un mur de carrés qui se dissout au défilement.
 * Corriger une phrase ne demande donc jamais de toucher à l'animation.
 *
 * Le texte décrit ce que le site fait réellement (formulaire acheminé par
 * Resend, hébergement Vercel, polices chargées chez des tiers, aucune base de
 * données, aucun témoin). Il est complet et publiable en l'état, mais il n'a
 * pas été relu par un juriste.
 */

/**
 * Les seules données à ajuster. Trois choix ont été faits pour que la politique
 * se tienne debout telle quelle, et sont à confirmer :
 *   - la durée de conservation (24 mois) est une valeur usuelle, pas une règle
 *     interne existante ;
 *   - aucune adresse postale n'est publiée — la joignabilité passe par le
 *     courriel. En ajouter une est un simple champ à remplir ici ;
 *   - la personne responsable est désignée par sa fonction et non par son nom,
 *     ce que la loi permet, et le courriel sert de point de contact.
 */
export const IDENTITE = {
  raisonSociale: 'Groupe Nolet & Andrews',
  site: 'noletandrews.ca',
  courriel: 'info@noletandrews.ca',
  /** Durée de conservation des demandes reçues par le formulaire. */
  conservation: 'vingt-quatre (24) mois',
  /** Délai de réponse à une demande d'accès ou de rectification. */
  delaiReponse: 'trente (30) jours',
};

export type Section = {
  /** Ancre de la section, et clé de rendu. */
  id: string;
  /**
   * Étiquette de l'index, dans la colonne de gauche. Un ou deux mots : la liste
   * doit tenir sous le monogramme sans jamais déborder de l'écran.
   */
  court: string;
  /** Le titre, au-dessus du texte. */
  titre: string;
  paragraphes: React.ReactNode[];
};

const courriel = <a href={`mailto:${IDENTITE.courriel}`}>{IDENTITE.courriel}</a>;

export const SECTIONS: Section[] = [
  {
    id: 'objet',
    court: 'Objet',
    titre: 'Objet et portée',
    paragraphes: [
      <>
        Cette politique explique quels renseignements personnels sont recueillis lorsque vous
        visitez {IDENTITE.site} ou que vous nous écrivez depuis ce site, ce que nous en faisons, à
        qui ils sont communiqués et comment vous gardez la main dessus.
      </>,
      <>
        Elle ne s'applique qu'au site. Les renseignements traités dans le cadre d'un mandat confié
        par un client relèvent de l'entente conclue avec lui, et les sites de tiers vers lesquels
        nous pourrions pointer relèvent de leurs propres politiques.
      </>,
    ],
  },
  {
    id: 'identite',
    court: 'Identité',
    titre: 'Qui nous sommes',
    paragraphes: [
      <>
        {IDENTITE.raisonSociale} exploite le site {IDENTITE.site} et est responsable des
        renseignements personnels qui y sont recueillis. Nous sommes établis au Québec et nos
        activités sont soumises au droit québécois et canadien en matière de protection des
        renseignements personnels.
      </>,
      <>
        La personne responsable de la protection des renseignements personnels au sein de
        l'entreprise se joint à {courriel}. C'est à elle qu'il faut adresser toute question, toute
        demande d'accès et toute plainte relative à la présente politique.
      </>,
    ],
  },
  {
    id: 'collecte',
    court: 'Collecte',
    titre: 'Ce que nous recueillons',
    paragraphes: [
      <>
        <strong>Ce que vous nous transmettez.</strong> Notre formulaire de contact recueille votre
        prénom, votre nom, votre adresse courriel, votre numéro de téléphone et le message que vous
        rédigez. Ces champs sont tous obligatoires : sans eux, nous ne pouvons pas donner suite à
        votre demande. Rien d'autre ne vous est demandé, et nous vous invitons à ne pas inclure de
        renseignements sensibles dans votre message.
      </>,
      <>
        <strong>Ce qui est recueilli automatiquement.</strong> Comme tout site web, le nôtre
        s'appuie sur les journaux de connexion tenus par notre hébergeur : adresse IP, type de
        navigateur et d'appareil, pages consultées, date et heure. Ils servent à la sécurité, au
        diagnostic des pannes et au bon fonctionnement du site, et ne sont pas rapprochés de ce que
        vous nous transmettez.
      </>,
      <>
        <strong>Ce que reçoivent des tiers.</strong> Les polices de caractères et la feuille de
        styles du site sont chargées depuis des services externes (Google Fonts, Fontshare et le
        CDN Tailwind). L'affichage d'une page leur transmet votre adresse IP, comme pour toute
        ressource chargée depuis un autre domaine ; nous ne leur communiquons rien d'autre et ne
        recevons d'eux aucune donnée sur vous.
      </>,
      <>
        Nous ne recueillons rien à votre insu, n'achetons aucune liste et ne reconstituons aucun
        profil à partir de sources externes.
      </>,
    ],
  },
  {
    id: 'finalites',
    court: 'Finalités',
    titre: 'Pourquoi nous en avons besoin',
    paragraphes: [
      <>
        Pour une seule raison de fond : pouvoir vous répondre. Vos renseignements servent à traiter
        votre demande et à en assurer le suivi, à vous joindre si votre message appelle une
        précision, à maintenir le site sécuritaire et fonctionnel, et à respecter nos obligations
        légales et comptables lorsqu'une relation d'affaires s'ensuit.
      </>,
      <>
        Nous ne nous en servons pas pour vous profiler, ne les utilisons à aucune fin publicitaire
        et ne vous inscrivons à aucune infolettre sans que vous l'ayez demandé.
      </>,
    ],
  },
  {
    id: 'consentement',
    court: 'Consentement',
    titre: 'Consentement et retrait',
    paragraphes: [
      <>
        En nous écrivant par le formulaire, vous consentez à ce que nous utilisions les
        renseignements fournis pour les fins décrites ici. Ce consentement est libre : vous pouvez
        le retirer en tout temps en nous écrivant.
      </>,
      <>
        Nous cesserons alors d'utiliser vos renseignements, sous réserve de ce que la loi nous
        oblige à conserver. Le retrait n'a pas d'effet rétroactif sur les échanges déjà tenus.
      </>,
    ],
  },
  {
    id: 'temoins',
    court: 'Témoins',
    titre: 'Témoins et traceurs',
    paragraphes: [
      <>
        Aucun. Le site ne dépose aucun témoin (« cookie ») publicitaire, n'utilise aucun traceur
        d'audience et ne suit pas votre navigation d'un site à l'autre — c'est pourquoi aucune
        bannière de consentement ne vous est imposée.
      </>,
      <>
        Une seule chose est écrite dans votre navigateur : lorsque vous fermez l'avis affiché en bas
        de l'écran, nous retenons que vous l'avez lu, dans le stockage local de votre navigateur. Ce
        n'est pas un témoin, cela ne sort jamais de votre appareil, et vider les données du site
        l'efface.
      </>,
      <>
        Si un outil de mesure devait être ajouté un jour, votre consentement serait recueilli au
        préalable et la présente politique serait modifiée en conséquence.
      </>,
    ],
  },
  {
    id: 'acces',
    court: 'Accès',
    titre: 'Qui y a accès',
    paragraphes: [
      <>
        À l'interne, seules les personnes de {IDENTITE.raisonSociale} qui traitent votre demande, et
        uniquement dans la mesure nécessaire à leur travail. Nous ne vendons, ne louons ni
        n'échangeons vos renseignements personnels, à personne, à aucune condition.
      </>,
      <>
        Deux fournisseurs interviennent techniquement : <strong>Resend</strong>, qui achemine les
        courriels issus du formulaire, et <strong>Vercel</strong>, qui héberge le site. Ils
        agissent pour notre compte, n'ont pas le droit d'utiliser vos renseignements à leurs propres
        fins et sont liés par leurs propres engagements de confidentialité.
      </>,
      <>
        Le site ne stocke vos renseignements dans aucune base de données : votre message nous
        parvient sous forme de courriel, et c'est dans notre messagerie qu'il vit ensuite.
      </>,
      <>
        Nous pourrions communiquer des renseignements sans votre consentement dans les seuls cas
        prévus par la loi : ordonnance d'un tribunal ou demande légale d'une autorité compétente,
        exercice ou défense d'un droit en justice, ou situation d'urgence mettant en cause la vie ou
        la sécurité d'une personne.
      </>,
    ],
  },
  {
    id: 'hors-quebec',
    court: 'Hors Québec',
    titre: 'Communication hors du Québec',
    paragraphes: [
      <>
        Nos fournisseurs peuvent traiter ou stocker des renseignements à l'extérieur du Québec,
        notamment aux États-Unis, où ils pourraient être accessibles aux autorités locales dans les
        conditions prévues par le droit de ce pays.
      </>,
      <>
        Avant toute communication hors du Québec, nous procédons à l'évaluation des facteurs
        relatifs à la vie privée exigée par la loi : sensibilité des renseignements, usage qui en
        sera fait, mesures de protection du fournisseur, régime juridique applicable. Nous ne
        retenons le fournisseur que si la protection offerte est équivalente à celle prévue au
        Québec, et vous pouvez nous écrire pour connaître le résultat de ces évaluations.
      </>,
    ],
  },
  {
    id: 'conservation',
    court: 'Conservation',
    titre: 'Combien de temps nous les gardons',
    paragraphes: [
      <>
        Les demandes reçues par le formulaire sont conservées le temps nécessaire au suivi de
        l'échange, puis pendant {IDENTITE.conservation} à compter du dernier contact, après quoi
        elles sont détruites.
      </>,
      <>
        Lorsqu'une relation d'affaires s'établit, les renseignements nécessaires au dossier sont
        conservés selon les délais prévus par la loi, notamment en matière fiscale. Les journaux
        techniques suivent, eux, les délais de conservation de notre hébergeur.
      </>,
    ],
  },
  {
    id: 'droits',
    court: 'Droits',
    titre: 'Vos droits',
    paragraphes: [
      <>
        Vous pouvez en tout temps nous demander l'accès aux renseignements que nous détenons sur
        vous, la rectification de ceux qui sont inexacts, incomplets ou équivoques, leur suppression
        lorsque leur conservation n'est plus justifiée, le retrait de votre consentement, ou la
        remise dans un format technologique structuré et couramment utilisé des renseignements que
        vous nous avez transmis.
      </>,
      <>
        Il suffit d'écrire à {courriel} en indiquant ce que vous souhaitez. Nous pourrons vous
        demander de confirmer votre identité, afin de ne pas divulguer vos renseignements à
        quelqu'un d'autre.
      </>,
      <>
        Nous répondons dans un délai de {IDENTITE.delaiReponse}. Notre réponse est gratuite, sauf
        frais de transcription ou de reproduction, dont vous seriez avisé au préalable. Si elle ne
        vous satisfait pas, vous pouvez porter plainte auprès de la Commission d'accès à
        l'information du Québec.
      </>,
    ],
  },
  {
    id: 'securite',
    court: 'Sécurité',
    titre: 'Comment nous les protégeons',
    paragraphes: [
      <>
        Les échanges avec le site sont chiffrés de bout en bout (HTTPS). L'accès aux demandes reçues
        est limité aux personnes qui en ont besoin, les comptes qui les traitent sont protégés par
        authentification, et nos clés d'accès aux services tiers restent côté serveur : elles ne
        sont jamais exposées dans le navigateur.
      </>,
      <>
        Aucune mesure n'est infaillible. En cas d'incident de confidentialité présentant un risque
        sérieux de préjudice, nous prenons les mesures raisonnables pour en réduire les effets, nous
        en avisons les personnes concernées ainsi que la Commission d'accès à l'information, et nous
        consignons l'incident dans le registre prévu par la loi.
      </>,
    ],
  },
  {
    id: 'tiers',
    court: 'Tiers',
    titre: 'Liens, mineurs et décisions automatisées',
    paragraphes: [
      <>
        Nos pages peuvent renvoyer vers des sites que nous n'exploitons pas — réalisations,
        partenaires, réseaux sociaux. Suivre un tel lien vous fait quitter notre site : la collecte
        de vos renseignements y est alors régie par la politique de l'exploitant de ce site, et nous
        n'en répondons pas.
      </>,
      <>
        Nos services s'adressent à des entreprises et à des personnes majeures. Nous ne sollicitons
        pas sciemment de renseignements auprès de personnes de moins de quatorze ans ; si de tels
        renseignements nous parvenaient, ils seraient détruits. Le titulaire de l'autorité parentale
        peut nous écrire pour en demander la suppression.
      </>,
      <>
        Aucune décision vous concernant n'est prise sur la seule foi d'un traitement automatisé :
        vos messages sont lus par une personne.
      </>,
    ],
  },
  {
    id: 'contact',
    court: 'Contact',
    titre: 'Modifications et contact',
    paragraphes: [
      <>
        Cette politique évoluera avec le site et avec nos pratiques. La date de mise à jour indiquée
        en tête de page fait foi, et toute modification importante sera signalée ici. La version en
        vigueur est celle qui est publiée sur cette page.
      </>,
      <>
        Pour toute question sur la présente politique, sur le traitement de vos renseignements ou
        pour exercer l'un de vos droits : {courriel}. Nous vous répondrons.
      </>,
    ],
  },
];

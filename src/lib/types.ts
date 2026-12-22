/**
 * Contrat entre le front (Codex) et le back (Claude).
 *
 * Ce fichier fait foi : les écrans ne connaissent que ces types et les fonctions
 * de `src/server/lecture/` (lectures) et `src/server/actions/` (actions).
 * Tout changement passe par une PR de Claude et une entrée de journal.
 *
 * Version 2 (16/12/2026) : comptes et passkeys (B2).
 * Version 1 (16/12/2026) : édition par phases (propositions, nominations, vote,
 * cérémonie), décision du PO du 16/12 (`docs/decisions/validees/2026-12-16-phases-de-l-edition.md`).
 */

import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/browser";

// --- Commun -----------------------------------------------------------------

export type Id = string;

export type CodeErreur =
  | "NON_CONNECTE"
  | "INTERDIT"
  | "INTROUVABLE"
  | "INVALIDE"
  | "MAUVAISE_PHASE"
  | "IDENTIFIANT_PRIS"
  | "TROP_DE_TENTATIVES"
  | "LIEN_EXPIRE"
  | "FICHIER_REFUSE"
  | "COMPTE_DESACTIVE";

/** Ce que renvoie toujours une action. `message` est court et peut s'afficher tel quel. */
export type Resultat<T> =
  | { ok: true; donnees: T }
  | { ok: false; erreur: CodeErreur; message: string; champs?: Record<string, string> };

export type Role = "proprietaire" | "organisateur" | "membre";

export type ImageRef = { url: string; urlVignette: string; largeur: number; hauteur: number };

export type MediaRef = {
  id: Id;
  type: "image" | "video";
  url: string;
  vignette: string;
  /** false tant qu'une vidéo est en cours de réduction par le serveur. */
  pret: boolean;
};

/**
 * Une personne. `figurine` : son avatar, une figurine 3D (id de `bande.json`, ou « base » hors bande), jamais une photo.
 * Le portrait se trouve avec `imageFigurine` / `portraitFigurine` (`src/lib/figurines.ts`).
 */
export type MembreDTO = { compteId: Id; nomAffiche: string; figurine: string };

export type MoiDTO = MembreDTO & {
  identifiant: string;
  role: Role;
  /** Administrateur du site (le PO) : change les phases et lance la cérémonie. */
  adminSite: boolean;
  aMotDePasse: boolean;
  /** Réglage « Visible en ligne » (docs/design/en-ligne/README.md). */
  visibleEnLigne: boolean;
  /** `nom` : l'appareil (« iPhone ») ; `creeLe` : date ISO de l'ajout. */
  passkeys: { id: string; nom: string; creeLe: string }[];
  /** Dernier lien de réinitialisation utilisé sur ce compte, et qui l'avait créé (à montrer au membre). */
  derniereReinitialisation: { par: string; le: string } | null;
};

/** Liste des comptes pour l'organisation (désactiver, réinitialiser, nommer). */
export type CompteAdminDTO = MembreDTO & { identifiant: string; role: Role; adminSite: boolean; desactive: boolean };

/** Lien de réinitialisation à donner à la personne (24 h, usage unique). */
export type LienReinitialisationDTO = { url: string; expireLe: string };

/**
 * Passkeys : quatre étapes par routes HTTP (`POST /api/auth/passkey/<etape>`, JSON).
 * - `inscription-options` { pseudo, piege? } puis `inscription` { defiId, reponse }
 * - `connexion-options` {} puis `connexion` { defiId, reponse }
 * - `ajout-options` {} puis `ajout` { defiId, reponse, nom? } (compte connecté)
 * Les `options` se donnent telles quelles à `startRegistration` / `startAuthentication`
 * de `@simplewebauthn/browser` ; leur résultat est la `reponse`. Chaque route renvoie un Resultat.
 */
export type DebutPasskeyDTO<O> = { defiId: string; options: O };
export type DebutInscriptionPasskeyDTO = DebutPasskeyDTO<PublicKeyCredentialCreationOptionsJSON>;
export type DebutConnexionPasskeyDTO = DebutPasskeyDTO<PublicKeyCredentialRequestOptionsJSON>;
export type ReponseInscriptionPasskey = RegistrationResponseJSON;
export type ReponseConnexionPasskey = AuthenticationResponseJSON;

// --- Catalogue --------------------------------------------------------------

export type TypeOeuvre =
  | "artiste"
  | "son"
  | "album"
  | "film"
  | "serie"
  | "anime"
  | "jeu"
  | "livre"
  | "personnage"
  | "video"
  | "chaine"
  | "lien"
  | "libre";

/** Ce qu'une question accepte. `ecran` = série ou anime ; `tout` = toute œuvre ; `membre` = un membre de la bande. */
export type SourceQuestion = Exclude<TypeOeuvre, "lien"> | "ecran" | "tout" | "membre";

export type OeuvreDTO = {
  /**
   * "deezer:album:302127", "anilist:anime:154587", "libre:texte-normalise"… Identifie aussi un résultat
   * de recherche pas encore enregistré : il suffit de renvoyer cette clé pour le choisir.
   */
  cle: string;
  type: TypeOeuvre;
  titre: string;
  sousTitre: string | null;
  annee: string | null;
  affiche: ImageRef | null;
  aUnExtrait: boolean;
  url: string | null;
};

/** Un catalogue externe qui a fourni des résultats : à citer sous la recherche (lien vers `site`, et `mention` si elle existe). */
export type SourceCatalogueDTO = { nom: string; site: string; mention: string | null };

/**
 * Recherche dans les catalogues externes (Deezer, AniList, Steam, Open Library ; TMDB plus tard),
 * toujours par notre serveur : `GET /api/catalogue/recherche?question=<id>&q=<texte>` → Resultat<RechercheCatalogueDTO>.
 * Les images arrivent par `/api/catalogue/image`. Vide si moins de 2 caractères ou si aucun catalogue ne couvre la question.
 */
export type RechercheCatalogueDTO = { resultats: CandidatDTO[]; sources: SourceCatalogueDTO[] };

/** Ce qu'on peut proposer, nommer ou choisir : une œuvre, ou un membre de la bande. */
export type CandidatDTO =
  | { genre: "oeuvre"; cle: string; oeuvre: OeuvreDTO }
  | { genre: "membre"; cle: string; membre: MembreDTO }; // cle = "membre:<compteId>"

/**
 * Un candidat envoyé par le front. Seule la `cle` compte, sauf pour un texte libre
 * ou un lien, où `titre` porte ce que la personne a tapé.
 */
export type CandidatEntree = { cle: string; titre?: string };

// --- Édition ----------------------------------------------------------------

/**
 * Les étapes d'une édition, dans l'ordre. On avance seulement.
 * - preparation : invisible des membres
 * - propositions : chacun propose ses candidats par catégorie et répond aux questions de cette étape
 * - nominations : propositions figées, les nommés de chaque catégorie sont annoncés
 * - vote : chacun vote parmi les nommés (secret, modifiable jusqu'à la fin de l'étape)
 * - ceremonie : votes clos, résultats calculés ; seul l'administrateur les voit et lance le show
 * - publiee : palmarès visible de tous les comptes, image téléchargeable
 */
export type Phase = "preparation" | "propositions" | "nominations" | "vote" | "ceremonie" | "publiee";

export const PHASES: readonly Phase[] = [
  "preparation",
  "propositions",
  "nominations",
  "vote",
  "ceremonie",
  "publiee",
] as const;

/**
 * - categorie : un award, en trois temps (propositions, nominations, vote)
 * - oeuvre : réponse personnelle, une ou plusieurs œuvres (« Ta découverte »)
 * - note : de 1 à 10 · mot : texte court · choix / choix_multiple : options fixes
 * - membre : un membre de la bande · moment : texte, photo ou vidéo
 */
export type TypeQuestion = "categorie" | "oeuvre" | "note" | "mot" | "choix" | "choix_multiple" | "membre" | "moment";

/** Pour les questions qui ne sont pas des catégories : l'étape où l'on y répond. */
export type EtapeReponse = "propositions" | "vote";

export type QuestionDTO = {
  id: Id;
  /** Stable d'une édition à l'autre (« L'an dernier »). */
  code: string;
  theme: string;
  titre: string;
  /** Affichée en infobulle. */
  aide: string | null;
  type: TypeQuestion;
  /** Pour categorie, oeuvre et membre. */
  source: SourceQuestion | null;
  /** categorie : l'étape propositions puis le vote. Autres : l'étape où l'on répond. */
  etape: EtapeReponse;
  /** categorie : propositions par personne ; oeuvre, choix_multiple : choix maximum ; sinon 1. */
  maxChoix: number;
  /** categorie : longueur du podium de vote (3 = 3, 2 et 1 points ; 1 = un seul choix). Sinon 0. */
  maxVote: number;
  options: string[] | null;
  /** true : personne ne sait qui a répondu quoi. Toujours true pour le vote d'une catégorie. */
  secrete: boolean;
  /** Les premiers résultats de la même question à l'édition précédente, en texte. */
  lAnDernier: string[] | null;
};

/** Réponse à une question qui n'est pas une catégorie. `null` à l'envoi efface la réponse (« Passer »). */
export type Valeur =
  | { type: "oeuvre"; candidats: CandidatDTO[] }
  | { type: "note"; note: number }
  | { type: "mot"; texte: string }
  | { type: "choix"; option: string }
  | { type: "choix_multiple"; options: string[] }
  | { type: "membre"; compteId: Id; texte?: string }
  | { type: "moment"; texte?: string; media?: MediaRef };

/** Forme envoyée par le front : les candidats se donnent par leur clé. */
export type ValeurEntree =
  | { type: "oeuvre"; candidats: CandidatEntree[] }
  | { type: "note"; note: number }
  | { type: "mot"; texte: string }
  | { type: "choix"; option: string }
  | { type: "choix_multiple"; options: string[] }
  | { type: "membre"; compteId: Id; texte?: string }
  | { type: "moment"; texte?: string; mediaId?: Id };

export type EditionResumeDTO = {
  id: Id;
  nom: string;
  numero: number;
  annee: number;
  origine: "site" | "archive";
  phase: Phase;
  /** Dates prévues, réglées par l'administrateur. Indicatives : l'étape change quand il la lance. */
  calendrier: CalendrierDTO;
};

/** Étapes datées : la date (ISO) où chacune doit commencer. Une étape sans date n'est pas encore fixée. */
export type EtapeDatee = "propositions" | "nominations" | "vote" | "ceremonie";
export const ETAPES_DATEES: readonly EtapeDatee[] = ["propositions", "nominations", "vote", "ceremonie"] as const;

export type CalendrierDTO = {
  dates: Partial<Record<EtapeDatee, string>>;
  /** Lien pour rejoindre la cérémonie (salon Discord), ou null. */
  lienCeremonie: string | null;
};

/** Avant l'ouverture, pour un membre : seulement le nom de l'édition à venir et ses dates (pas les questions). */
export type AnnonceEditionDTO = { nom: string; annee: number; calendrier: CalendrierDTO };

export type ThemeDTO = { nom: string; questions: QuestionDTO[] };

export type EditionDTO = EditionResumeDTO & {
  themes: ThemeDTO[];
  /** Les comptes qui participent (pour les questions et catégories « membre »). */
  participants: MembreDTO[];
  /** Clé = id de la question (catégories). Mes propositions, visibles et modifiables pendant les propositions. */
  mesPropositions: Record<Id, CandidatDTO[]>;
  /** Clé = id de la question (catégories). Rempli à partir de la phase nominations. */
  nommes: Record<Id, CandidatDTO[]>;
  /** Clé = id de la question (catégories). Mon vote, dans l'ordre du podium. Visible par moi seul. */
  mesVotes: Record<Id, CandidatDTO[]>;
  /** Clé = id de la question (autres types). */
  mesReponses: Record<Id, Valeur>;
  /** Avancement dans l'étape en cours (propositions ou vote) ; total = 0 hors de ces étapes. */
  progression: { faites: number; total: number };
};

/** Aide pendant les propositions d'une catégorie (ou d'une question « oeuvre »). */
export type PropositionsDTO = {
  /** Les plus gros succès, préparés avec l'édition. */
  succes: CandidatDTO[];
  /** Ce que les autres ont déjà proposé (catégories seulement), le plus proposé d'abord. */
  proposees: { candidat: CandidatDTO; nb: number }[];
};

// --- Administrateur, organisateur et résultats ------------------------------

export type ParticipationDTO = {
  phase: Phase;
  /** Pour l'étape en cours : combien de choses chacun a faites (jamais le contenu). */
  participants: { membre: MembreDTO; faites: number }[];
  total: number;
};

/**
 * Administrateur, pendant les propositions et les nominations : tout ce qui a été proposé dans une catégorie,
 * pour retirer un hors-sujet avant le vote (`retirerProposition`). Jamais qui a proposé quoi.
 */
export type PropositionsCategorieDTO = {
  question: { id: Id; titre: string; theme: string };
  /** Le plus proposé d'abord. `nomme` : fait partie des nommés (étape nominations). */
  proposees: { candidat: CandidatDTO; nb: number; nomme: boolean }[];
};

export type LigneClassementDTO = { candidat: CandidatDTO; points: number; premiers: number; rang: number };

export type ResultatQuestionDTO = {
  question: QuestionDTO;
  nbReponses: number;
  /** categorie : les nommés, rangés ; le rang 1 est le gagnant (ex æquo possibles). */
  classement?: LigneClassementDTO[];
  /** oeuvre, choix, choix_multiple, membre. */
  totaux?: { libelle: string; candidat?: CandidatDTO; nb: number }[];
  /** note. */
  moyenne?: number;
  /** mot, moment (et toute question non secrète) : `membre` est null si la question est secrète. */
  reponses?: { membre: MembreDTO | null; valeur: Valeur }[];
};

export type PalmaresDTO = {
  edition: EditionResumeDTO;
  resultats: ResultatQuestionDTO[];
  /** Les prédictions de l'édition précédente (« Qui avait vu juste ? »). */
  predictionsPrecedentes: string[] | null;
};

/** Santé de l'application, pour la préproduction. Aucune donnée. */
export type SanteDTO = { statut: "ok" | "erreur" };

// --- Récap personnel « Mon année » ------------------------------------------------

/**
 * Une réponse dans mon récap : mes propositions d'une catégorie (`candidats`), ou ma réponse à une autre question
 * (`valeur`, et ses œuvres ou son membre dans `candidats`). Les questions sans réponse n'y sont pas.
 */
export type RecapReponseDTO = {
  question: Pick<QuestionDTO, "id" | "code" | "theme" | "titre" | "type" | "source">;
  candidats: CandidatDTO[];
  valeur: Valeur | null;
  /** Après la cérémonie (`RecapDTO.apres`), catégories : pour chacun de mes candidats, combien d'autres l'ont proposé. */
  autres?: number[];
  /** Après la cérémonie, catégories : rang de mon premier choix au palmarès (null : pas classé) et le gagnant. */
  palmares?: { rang: number | null; gagnant: CandidatDTO | null };
  /** Après la cérémonie, choix et choix multiples : les totaux de la bande (sans les noms), du plus choisi au moins choisi. */
  totaux?: { option: string; nb: number }[];
};

/** Mon choix comparé à ceux des autres (sans jamais dire qui). */
export type RecapChoixDTO = { candidat: CandidatDTO; question: string; autres: number };

/**
 * Mon année, pour le compte connecté seul (décision du PO du 17/12 : gardé sur son compte, téléchargeable).
 * Visible dès les propositions ; s'enrichit après les nominations (`nommes`) et la publication (`gagnants`).
 * Jamais les votes : ils restent secrets.
 */
export type RecapDTO = {
  edition: EditionResumeDTO;
  membre: MembreDTO;
  reponses: RecapReponseDTO[];
  /** `reponses` : questions répondues ; `questions` : toutes ; `choix` : candidats choisis en tout. */
  compte: { reponses: number; questions: number; choix: number };
  /** Moyenne des notes de l'année (moi compris), à partir de 3 notes ; sinon null. */
  noteBande: number | null;
  bande: {
    /** Part (0 à 100) de mes propositions qu'au moins un autre a aussi proposées ; null avant 3 propositions. */
    enCommun: number | null;
    plusPartage: RecapChoixDTO | null;
    /** Proposé par moi seul. */
    rienQuaMoi: RecapChoixDTO | null;
    /** Combien d'autres membres ont proposé au moins une chose (l'échelle de `autres`). */
    participants: number;
  };
  /** `titre` : selon le thème où j'ai le plus répondu ; `defricheur` : 0 (comme tout le monde) à 100. */
  profil: { titre: string; theme: string | null; defricheur: number };
  /** Après les nominations : combien de mes propositions sont nommées, sur combien. */
  nommes: { miens: number; propositions: number } | null;
  /** Une fois le palmarès publié : combien de gagnants j'avais proposés, sur combien de catégories. */
  gagnants: { vus: number; categories: number } | null;
  /**
   * Après la cérémonie (palmarès publié) : le récap se complète avec la bande et les gagnants (décision du PO du 17/12).
   * Avant : seulement mes choix, `bande`, `noteBande` et `jumeau` restent vides.
   */
  apres: boolean;
  /** Les sons les plus proposés de l'édition, pour la musique du récap quand je n'en ai pas assez. */
  sonsBande: CandidatDTO[];
  /** Après la cérémonie : le membre avec qui j'ai le plus de propositions en commun (au moins 2). */
  jumeau: { membre: MembreDTO; communs: number } | null;
};

/** Mes récaps, pour le profil : une ligne par édition où j'ai répondu. */
export type RecapResumeDTO = { editionId: Id; nom: string; annee: number; numero: number };

// --- Récaps en cartes -------------------------------------------------------

/**
 * Un récap en paquet de cartes (maquette validée par le PO le 18/12, `docs/design/recap/v3/`, contrat :
 * `docs/architecture/recap-cartes.md`). Le même paquet sert l'écran, les images et l'export.
 * Calculé par `src/lib/cartes/` à partir de `RecapDTO` (mon récap) ou de `PalmaresDTO` (tout le monde).
 */
export type CouleurCarte = "jaune" | "nuit" | "creme" | "ocre";
export type FormeCouverture = "portrait" | "carre" | "cercle";

/** La marque posée sur une œuvre après la cérémonie : « Gagnant » (`or`, avec le tampon 1er), « 2e », « Nommé », « Élu »… */
export type MarqueCarte = { texte: string; or: boolean };

/** Une œuvre sur une carte. `autres` : combien d'autres l'ont aussi proposée (après la cérémonie, mon récap seul). */
export type OeuvreCarte = { candidat: CandidatDTO; forme: FormeCouverture; marque: MarqueCarte | null; autres: number | null };

/** La grande chose de la carte, sous son titre. */
export type HerosCarte =
  | { type: "oeuvre"; libelle: string; oeuvre: OeuvreCarte; sous: string | null }
  /** Plusieurs propositions en éventail (tout le monde, sans classement) ; la carte affiche les 5 premières et le compte. */
  | { type: "eventail"; libelle: string; oeuvres: OeuvreCarte[] }
  | { type: "chiffre"; libelle: string; chiffre: string; sur: string; sous: string | null }
  | { type: "tete"; libelle: string; membre: MembreDTO; titre: string; sous: string | null };

/**
 * Une ligne de carte : une œuvre (sa vignette et son nom), un texte, ou les deux (la vignette de la première, et `texte` à la place
 * du nom quand il y a plusieurs propositions). `secret` : réponse secrète (cadenas ; cachée sur les images sauf choix contraire).
 */
export type LigneCarte = { libelle: string; oeuvre: OeuvreCarte | null; texte: string | null; marque: MarqueCarte | null; secret: boolean };

/** Une partie du détail d'une carte : toutes les réponses d'une question. */
export type DetailCarte = { libelle: string; secret: boolean; oeuvres: OeuvreCarte[]; puces: string[]; texte: string | null };

/** La carte de l'année (`id` "global") : le résumé, son détail est le ticket. */
export type ResumeCarte = {
  note: string | null;
  sur: string;
  mot: { libelle: string; texte: string; secret: boolean } | null;
  /** Les 6 thèmes et l'œuvre phare de chacun. */
  tuiles: { nom: string; oeuvre: OeuvreCarte }[];
  chiffres: string[];
};

export type CarteDTO = {
  /** Stable d'une édition à l'autre : "annee", "autres", "musique", "series", "anime", "cinema", "jeux", "culture", "top", "predictions", "suite", "global". */
  id: string;
  /** Le nom court, sous la carte en petit (« Musique », « Toi et les autres »). */
  nom: string;
  /** Le grand titre, sans l'année ni l'édition, déjà en haut de la carte (« Ma musique », « Musique »). */
  titre: string;
  couleur: CouleurCarte;
  /** Arrive face cachée la première fois (« Toi et les autres », après la cérémonie). Les autres arrivent retournées. */
  nouvelle: boolean;
  /** « La suite » avant la cérémonie : ni détail, ni partage. */
  fermee: boolean;
  heros: HerosCarte | null;
  /** Des mots en pastilles sous le héros (les mots de l'année de tout le monde). */
  mots: { libelle: string; mots: string[] } | null;
  /** Trois lignes au plus : le reste va dans `details`. */
  lignes: LigneCarte[];
  details: DetailCarte[];
  /** Seulement pour la carte de l'année. */
  resume: ResumeCarte | null;
};

/** Une ligne du ticket. `libelle` vide : une autre réponse de la même question. */
export type LigneTicket = { libelle: string; valeur: string; sous: string | null; marque: MarqueCarte | null; secret: boolean };

/** Le ticket de La Commande du Minax : toutes les réponses, ligne par ligne (le détail de la carte de l'année, et une image longue). */
export type TicketDTO = {
  titre: string;
  infos: { libelle: string; valeur: string }[];
  sections: { nom: string; lignes: LigneTicket[] }[];
  totaux: { libelle: string; valeur: string }[];
  grand: { libelle: string; valeur: string };
};

/**
 * Un paquet : mon récap (`source` "recap", pour le compte connecté seul) ou celui de tout le monde (`source` "tous",
 * une édition publiée, archive comprise). Jamais un vote ; les réponses secrètes portent `secret`.
 */
export type PaquetDTO = {
  editionId: Id;
  nomEdition: string;
  annee: number;
  /** Le numéro d'édition, pour le tampon (II dès la 2e ; rien pour la 1re). */
  numero: number;
  source: "recap" | "tous";
  /** Qui signe les cartes ; null : tout le monde (les têtes de la bande en pied). */
  membre: MembreDTO | null;
  /** Sous le titre de l'écran : « Mon récap », « Mon récap, complété après la cérémonie », « Le récap de tout le monde ». */
  sousTitre: string;
  cartes: CarteDTO[];
  ticket: TicketDTO;
};

/** Ce qu'on exporte (`GET /api/editions/<id>/cartes/...`, voir `docs/architecture/recap-cartes.md`). */
export type ExportCartes = "carte" | "ticket" | "toutes" | "pdf";

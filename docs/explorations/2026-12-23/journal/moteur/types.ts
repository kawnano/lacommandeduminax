/**
 * Le journal du Minax : les formes partagées. Le moteur ne lit que des tableaux simples, les mêmes que la base du site
 * (partie, partie_joueur, classement_tierlist, contrat) : voir serveur/lire.ts.
 */
export type IdJeu = "course" | "lucarne" | "plus" | "neuf" | "nain" | "balance" | "poids" | "bal" | "etage" | "file";

/** `nom` vide : la personne s'appelle comme sa figurine (« le Nain »). `retire` : ne veut pas paraître dans le journal. */
export type Joueur = { id: string; nom: string | null; figurine: string; retire?: boolean };

export type Partie = {
  id: string;
  jeu: IdJeu;
  /** Fin de la partie, en millisecondes. Le journal n'écrit jamais l'heure, seulement le jour. */
  le: number;
  joueurs: { qui: string; score: number | null; rang: number | null; gagnant: boolean | null }[];
  /** `remontee` : le plus gros retard du gagnant. N'existe pas encore en base (voir README, « Ce qui manque »). */
  resultat?: { points?: number; remontee?: number };
};
/** Une tierlist sur les membres : figurine → rang, de 0 (S) à 4 (D). */
export type Classement = { id: string; titre: string; par: string; le: number; places: Record<string, number> };
/** Seulement les contrats remplis, déjà publics sur le site. Un contrat raté cache son tueur, même à sa cible : il n'entre jamais ici. */
export type Contrat = { id: string; tueur: string; cible: string; le: number };
export type Archives = { joueurs: Joueur[]; parties: Partie[]; classements: Classement[]; contrats: Contrat[] };

export type TypeFait =
  | "record" | "record-soi" | "record-perso"
  | "serie-v" | "serie-d" | "fin-serie" | "delivrance"
  | "rivalite" | "bete-noire" | "exploit" | "raclee" | "remontee"
  | "krach" | "envolee" | "modestie"
  | "contrat"
  /** Les petits faits, pour les numéros minces : un résultat ou un score sans rien d'extraordinaire. */
  | "resultat" | "score"
  /** Les jours calmes : ce qui reste vrai quand rien de neuf n'est arrivé. */
  | TypeCalme;
/** `redaction` : plus rien à dire, même dans les archives. Le journal parle de lui-même, il ne cite personne. */
export type TypeCalme = "souvenir" | "cavale" | "belle" | "sommet" | "redaction";

/** `ton` : « honte » quand l'article se moque de son sujet. On ne se moque pas deux fois de la même personne dans un numéro. */
export type Fait = {
  id: string;
  type: TypeFait;
  le: number;
  jeu: IdJeu | null;
  /** Le sujet d'abord, puis l'autre personne s'il y en a une. */
  qui: string[];
  ton: "gloire" | "honte" | "neutre";
  /** De 0 à 100 : la place que le fait mérite. */
  poids: number;
  n: Record<string, number>;
  mots?: Record<string, string>;
};

export type Attitude = "victoire" | "fier" | "moqueur" | "choc" | "larmes" | "rage" | "duel-g" | "duel-d" | "ko";
export type Decor = "conference" | "pesee" | "ruelle" | "parade" | "bourse" | "bourse-hausse" | "enquete" | "podium" | "meteo";
export type Photo = { decor: Decor; gens: { figurine: string; attitude: Attitude; place: number }[] };
export type Journaliste = "rat" | "arbitre" | "controleur" | "troll";
export type Rubrique = "Sports" | "Records" | "La Bourse" | "Faits divers";

export type Article = {
  id: string;
  fait: Fait;
  rubrique: Rubrique;
  /** Un ou deux mots, en énorme. */
  manchette: string;
  titre: string;
  /** Le fait en une ligne, 44 lettres au plus : pour les petites places de la une, où le titre ne tiendrait pas entier. */
  bref: string;
  corps: string[];
  legende: string;
  signature: Journaliste;
  photo: Photo;
  /** Les tournures employées (« record.titre.3 »), pour ne pas les reprendre avant longtemps. */
  morceaux: string[];
};

/**
 * Ce que le journal retient d'un numéro paru. Sur le site, une ligne par jour en base : le numéro d'hier ne change plus jamais,
 * et celui d'aujourd'hui sait ce qui a déjà été raconté.
 */
export type Souvenir = { numero: number; faits: { id: string; type: TypeFait; qui: string[]; n: number }[]; morceaux: string[] };

/** Une photo et trois lignes, sans réactions : ce n'est pas un article. */
export type Encart = { qui: string; manchette: string; titre: string; texte: string; photo: Photo };

export type Meteo = { qui: string; temps: "soleil" | "eclaircies" | "nuages" | "averses" | "orage"; texte: string };
/** `rang` : la lettre des tierlists la plus proche du cours. */
export type Valeur = { figurine: string; rang: string; cours: number; variation: number; histoire: number[] };
export type LigneRecord = { jeu: IdJeu; qui: string; valeur: string; depuis: number; talonne: { qui: string; ecart: string } | null };
export type LigneDuel = { a: string; b: string; va: number; vb: number; derniers: ("a" | "b")[] };
export type Podium = { places: { qui: string; victoires: number; records: number }[]; articles: Article[]; duel: LigneDuel | null };

export type Edition = {
  jour: string;
  numero: number;
  speciale: boolean;
  une: Article;
  /** Tous les articles du numéro, la une d'abord, du plus fort au plus petit. */
  articles: Article[];
  annonces: { id: string; texte: string }[];
  necrologie: { id: string; texte: string }[];
  meteo: Meteo[];
  /** Qui présente la météo : la personne qui a le plus beau temps et qu'on a le moins vue dans le numéro. */
  presente: string | null;
  bourse: Valeur[];
  valeurDuJour: Encart | null;
  records: LigneRecord[];
  recherche: Encart | null;
  duels: LigneDuel[];
};

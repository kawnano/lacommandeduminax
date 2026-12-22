/**
 * Dernier étage (docs/design/quiz-paliers/README.md) : ce que se partagent le serveur et les écrans.
 * Quiz à paliers joué ensemble, en direct, à distance : une cabine d'ascenseur monte quinze étages, une question de
 * culture générale par étage, de plus en plus dure. Chacun vote, la majorité répond pour tous. Les salons (codes,
 * rejoindre, flux SSE) sont ceux de La balance (le PO, 18/12 : tout jeu à plusieurs en direct passe par eux).
 */

export { LONGUEUR_PSEUDO, lireCode, estCode } from "./balance";

export const MAX_JOUEURS_ETAGE = 8;
export const NB_ETAGES = 15;

/** Les gains, fictifs, étage par étage (le 1er vaut 100, le 15e un million). */
export const GAINS = [100, 250, 500, 1000, 2500, 5000, 10000, 20000, 40000, 75000, 125000, 200000, 350000, 600000, 1000000] as const;
/** Les étages de sécurité de départ : une erreur ramène au dernier atteint. Le joker Palier en ajoute un. */
export const SECURITE = [5, 10] as const;
/** Secondes pour voter, étage par étage (rythme « Normal »). */
export const TEMPS_ETAGES = [20, 20, 20, 25, 25, 30, 30, 30, 35, 35, 40, 40, 40, 45, 45] as const;

export const CHOIX_RYTHME = ["court", "normal", "long"] as const;
export type Rythme = (typeof CHOIX_RYTHME)[number];
export const NOM_RYTHME: Record<Rythme, string> = { court: "Court", normal: "Normal", long: "Long" };
const FACTEUR: Record<Rythme, number> = { court: 0.65, normal: 1, long: 1.5 };

export type ReglagesEtage = {
  /** Le temps pour voter : court, normal ou long. */
  rythme: Rythme;
  /** Les trois jokers (Confiance, Palier, Service), ou aucun. */
  jokers: boolean;
};

export const REGLAGES_ETAGE_DEFAUT: ReglagesEtage = { rythme: "normal", jokers: true };

/** Secondes pour voter à un étage (1 à 15). */
export function tempsEtage(etage: number, rythme: Rythme): number {
  const base = TEMPS_ETAGES[Math.min(NB_ETAGES, Math.max(1, etage)) - 1];
  return Math.round((base * FACTEUR[rythme]) / 5) * 5;
}

/** Le niveau des questions : 1 (étages 1 à 5), 2 (6 à 10), 3 (11 à 15). */
export const niveauEtage = (etage: number): 1 | 2 | 3 => (etage <= 5 ? 1 : etage <= 10 ? 2 : 3);

/** Le gain d'un étage atteint (0 au rez-de-chaussée). */
export const gainA = (etage: number): number => (etage > 0 ? GAINS[Math.min(NB_ETAGES, etage) - 1] : 0);

/** Le dernier étage de sécurité atteint (0 si aucun). */
export const etageSur = (etage: number, surs: readonly number[]): number => surs.filter((s) => s <= etage).reduce((a, b) => Math.max(a, b), 0);

/** Le temps des portes qui se ferment et de la cabine qui monte, entre deux étages (et au départ). */
export const TRAJET_MS = 1800;
/** Tout le monde a voté : la cabine attend encore ce temps-là (on peut changer d'avis), puis verrouille. */
export const TOUS_ONT_VOTE_MS = 900;
/** Entre « réponse verrouillée » et la bonne réponse. */
export const SUSPENSE_MS = 1900;
/** La bonne réponse reste affichée ce temps-là. */
export const LECTURE_MS = 2300;
/** La cabine qui tombe, avant l'écran de fin. */
export const CHUTE_MS = 1700;
/** Le joker Service : les portes se ferment, une autre question arrive au même étage. */
export const SERVICE_MS = 1100;

/** Le vote « Descendre avec le gain » : un cinquième choix, après les quatre réponses. */
export const DESCENDRE = 4;

export type Joker = "confiance" | "palier" | "service";
export const JOKERS: readonly Joker[] = ["confiance", "palier", "service"];

export type PhaseEtage = "attente" | "question" | "verrou" | "revele" | "chute" | "fin";

export type JoueurEtageVue = {
  id: string;
  nom: string;
  figurine: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  enLigne: boolean;
  hote: boolean;
  /** Pendant la question : a voté (sans dire quoi). */
  aVote: boolean;
  /** Bonnes réponses de la partie en cours. */
  justes: number;
};

export type QuestionEtageVue = {
  /** L'étage visé (1 à 15). */
  etage: number;
  texte: string;
  choix: string[];
  /** Horloge du serveur (ms) : les portes s'ouvrent, puis le vote se ferme. */
  debutLe: number;
  finLe: number;
  /** Mon vote (0 à 3, DESCENDRE), tant que la question est ouverte et après. */
  monVote: number | null;
  /** Une question de l'ascenseur de service (joker). */
  service: boolean;
  /** Au verrou : le choix du groupe (null si personne n'a voté), et s'il a fallu trancher une égalité. */
  groupe: number | null;
  egalite: boolean;
  /** Au verrou et après : le vote de chacun. */
  votes: Record<string, number | null> | null;
  /** À la révélation : la bonne réponse. */
  juste: number | null;
};

export type FinEtage = {
  comment: "sommet" | "descendu" | "chute";
  gain: number;
  /** L'étage où la cabine s'arrête. */
  arrivee: number;
  /** L'étage atteint avant la fin (la chute part de l'étage au-dessus). */
  atteint: number;
  posees: number;
  unanimes: number;
};

/** Ce que l'interphone annonce à tous : un joker utilisé. */
export type AnnonceEtage = { n: number; joker: Joker; par: string; cible: string | null; etage: number };

export type VueEtage = {
  code: string;
  moi: string;
  phase: PhaseEtage;
  reglages: ReglagesEtage;
  joueurs: JoueurEtageVue[];
  /** L'étage atteint (0 = rez-de-chaussée). */
  etage: number;
  /** Les étages de sécurité de la partie (Palier compris). */
  surs: number[];
  /** Le capitaine de la question : il tranche les égalités et décide des jokers. */
  capitaine: string | null;
  /** Les jokers encore là. */
  jokers: Record<Joker, boolean>;
  /** Le joueur dont le vote compte double (joker Confiance), pour la question en cours. */
  confiance: string | null;
  question: QuestionEtageVue | null;
  /** Le nombre de questions posées depuis le départ (1 à la première). */
  posees: number;
  annonce: AnnonceEtage | null;
  fin: FinEtage | null;
  /** Horloge du serveur, pour caler le chrono. */
  maintenant: number;
};

export type GesteEtage =
  | { type: "rejoindre"; pseudo?: string; figurine?: string }
  | { type: "quitter" }
  | { type: "regler"; reglages: Partial<ReglagesEtage> }
  | { type: "lancer" }
  | { type: "voter"; choix: number | null }
  | { type: "joker"; joker: Joker; cible?: string };

/**
 * La décision du groupe : le choix qui a le plus de voix (le vote de confiance compte double). Égalité : le choix du
 * capitaine s'il en fait partie, sinon le premier tiré au sort (`hasard`). Personne n'a voté : null.
 */
export function decision(
  votes: ReadonlyMap<string, number>,
  { capitaine, confiance, hasard = Math.random }: { capitaine: string | null; confiance: string | null; hasard?: () => number },
): { choix: number | null; egalite: boolean; voix: number } {
  const compte = new Map<number, number>();
  for (const [id, v] of votes) compte.set(v, (compte.get(v) ?? 0) + (id === confiance ? 2 : 1));
  if (!compte.size) return { choix: null, egalite: false, voix: 0 };
  const voix = Math.max(...compte.values());
  const ex = [...compte].filter(([, c]) => c === voix).map(([v]) => v);
  if (ex.length === 1) return { choix: ex[0], egalite: false, voix };
  const vc = capitaine ? votes.get(capitaine) : undefined;
  return { choix: vc !== undefined && ex.includes(vc) ? vc : ex[Math.floor(hasard() * ex.length)], egalite: true, voix };
}

export const nombreEtage = (n: number) => n.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, "\u00a0");

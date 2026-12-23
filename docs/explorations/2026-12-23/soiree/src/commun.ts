/**
 * La grande soirée : ce que se disent le serveur, le grand écran et les téléphones. Sans navigateur ni serveur.
 * Tous les temps envoyés sont des durées restantes (`reste`, en ms) : aucun appareil n'a besoin d'être à l'heure.
 */
import type { NomExpression } from "@/lib/expressions";
import type { EntreeEnvoyee } from "@/lib/poids-lourd/melee";
import { sansArticle, surnomDe } from "@/lib/bande";

export type IdEpreuve = "quiz" | "balance" | "poids" | "controle" | "qui" | "coffre";
export const EPREUVES: Record<IdEpreuve, { nom: string; regle: string; manette: string; affiche: string; lumiere: string }> = {
  controle: { nom: "Un, deux, trois, contrôle", regle: "Fonce quand il a le dos tourné. S'il te voit bouger, tu recules.", manette: "Tiens le bouton pour avancer", affiche: "course", lumiere: "#ff9d2e" },
  quiz: { nom: "Quiz express", regle: "Cinq questions. Plus tu réponds vite, plus ça monte.", manette: "Touche la bonne réponse", affiche: "etage", lumiere: "#e0342b" },
  poids: { nom: "Le poids lourd", regle: "Le dernier debout sur le ring gagne.", manette: "Le pouce gauche bouge, le droit charge", affiche: "poids", lumiere: "#e8413a" },
  qui: { nom: "Qui de nous", regle: "Vote comme les autres pour marquer.", manette: "Touche la tête de quelqu'un", affiche: "", lumiere: "#ffcf3a" },
  balance: { nom: "La balance", regle: "Un seul voit la cible et donne un indice. Les autres posent l'aiguille.", manette: "Fais glisser l'aiguille", affiche: "balance", lumiere: "#58d6a4" },
  coffre: { nom: "Le coffre", regle: "Partager ou tout prendre. Un voleur seul gagne tout. À plusieurs, ils repartent sans rien.", manette: "Choisis en cachette", affiche: "", lumiere: "#2fd0cc" },
};
export const IDS_EPREUVES = Object.keys(EPREUVES) as IdEpreuve[];

export type IdSurprise = "impots" | "choix" | "rideau" | "alliance";
export const SURPRISES: Record<IdSurprise, { nom: string; texte: string }> = {
  impots: { nom: "Contrôle des impôts", texte: "Le premier paie. Le dernier encaisse." },
  choix: { nom: "Le dernier décide", texte: "Il choisit la prochaine épreuve." },
  rideau: { nom: "Rideau", texte: "Les scores sont cachés jusqu'à la fin." },
  alliance: { nom: "L'alliance", texte: "Le premier et le dernier gagnent ensemble à la prochaine épreuve." },
};

/** Les points d'une épreuve où l'on se classe, du premier au dernier. */
export const POINTS_PLACES = [100, 80, 65, 52, 42, 34, 26, 20, 15, 10, 10, 10];
export const DUREES = [3, 4, 6] as const;
export const EQUIPES = [
  { nom: "Équipe orange", couleur: "#ff9a2e" },
  { nom: "Équipe bleue", couleur: "#4aa3ff" },
] as const;
/** Les poses de la photo : des expressions de src/lib/expressions.ts. */
export const POSES: { id: NomExpression; nom: string }[] = [
  { id: "victoire", nom: "Victoire" },
  { id: "fourire", nom: "Fou rire" },
  { id: "clin", nom: "Clin d'œil" },
  { id: "langue", nom: "Langue" },
  { id: "choque", nom: "Choqué" },
  { id: "amoureux", nom: "Amoureux" },
  { id: "boude", nom: "Boude" },
  { id: "rage", nom: "Rage" },
];

export type Reglages = {
  nombre: (typeof DUREES)[number];
  choix: "hasard" | "vote";
  surprises: boolean;
  equipes: boolean;
  epreuves: IdEpreuve[];
};
export type Phase = "salon" | "tirage" | "regle" | "jeu" | "bilan" | "surprise" | "ceremonie" | "photo" | "souvenir";
export type JoueurVue = {
  id: string;
  nom: string;
  figurine: string;
  couleur: string;
  enLigne: boolean;
  robot: boolean;
  hote: boolean;
  /** null quand le rideau est tombé sur les scores. */
  points: number | null;
  /** Gagnés à la dernière épreuve. */
  gain: number | null;
  place: number;
  equipe: 0 | 1 | null;
  pret: boolean;
  pose: NomExpression | null;
  sauts: number;
};
export type Trophee = { id: string; nom: string; detail: string };

// --- Ce que montre chaque épreuve ----------------------------------------------------------------
export type VueQuiz = { id: "quiz"; etape: "question" | "revele"; n: number; total: number; question: string; choix: string[]; ont: string[]; bonne: number | null; gains: Record<string, number> | null; reponses: Record<string, number> | null };
export type VueBalance = {
  id: "balance";
  etape: "indice" | "poser" | "revele";
  n: number;
  total: number;
  gauche: string;
  droite: string;
  donneur: string;
  indice: string | null;
  ont: string[];
  /** Visibles à la révélation seulement. */
  cible: number | null;
  positions: Record<string, number> | null;
  gains: Record<string, number> | null;
};
export type VuePoids = { id: "poids"; etape: "entree" | "combat" | "fini"; ring: { id: string; perso: string }[]; sortis: string[] };
export type VueControle = { id: "controle"; etape: "depart" | "course" | "fini"; arrives: string[]; pris: Record<string, number> };
export type VueQui = { id: "qui"; etape: "vote" | "revele"; n: number; total: number; question: string; ont: string[]; voix: Record<string, string[]> | null; elus: string[]; gains: Record<string, number> | null };
export type VueCoffre = { id: "coffre"; etape: "parler" | "ouvrir" | "revele"; n: number; total: number; ont: string[]; choix: Record<string, "partager" | "prendre"> | null; issue: "partage" | "voleur" | "bagarre" | null; gains: Record<string, number> | null; mise: number };
export type VueEpreuve = VueQuiz | VueBalance | VuePoids | VueControle | VueQui | VueCoffre;

/** Ce que l'épreuve dit à un téléphone, et à lui seul. */
export type PriveManette =
  | { id: "quiz"; mien: number | null }
  | { id: "balance"; donneur: boolean; cible: number | null; mien: number | null; valide: boolean }
  | { id: "poids"; etat: "debout" | "porte" | "leve" | "dehors"; recharge: number; cibles: string[] }
  | { id: "controle"; etat: "attend" | "court" | "pris" | "arrive"; avance: number }
  | { id: "qui"; mien: string | null }
  | { id: "coffre"; mien: "partager" | "prendre" | null };

export type VueCommune = {
  code: string;
  phase: Phase;
  joueurs: JoueurVue[];
  equipes: { nom: string; couleur: string; points: number | null }[] | null;
  reglages: Reglages;
  /** L'épreuve du moment et sa place dans la soirée. */
  epreuve: IdEpreuve | null;
  numero: number;
  total: number;
  finale: boolean;
  jeu: VueEpreuve | null;
  /** Le tirage : les affiches proposées, les votes. */
  tirage: { propositions: IdEpreuve[]; choisie: IdEpreuve | null; votes: Record<string, IdEpreuve>; par: string | null } | null;
  surprise: { id: IdSurprise; de: string | null; vers: string | null; montant: number } | null;
  ceremonie: { pas: "trophee" | "troisieme" | "deuxieme" | "premier"; trophee: (Trophee & { joueur: string }) | null; podium: string[] } | null;
  photo: { prise: boolean } | null;
  parole: { n: number; texte: string } | null;
  pause: null | "hote" | "ecran";
  /** Le temps qui reste à cette étape, et sa durée ; null : pas de minuteur. */
  reste: number | null;
  duree: number | null;
};
export type VueEcran = VueCommune & { k: "ecran" };
export type VueManette = VueCommune & {
  k: "manette";
  moi: string;
  prive: PriveManette | null;
  /** À la fin : mon histoire. */
  bilan: { epreuve: IdEpreuve; gain: number; place: number }[];
  trophee: Trophee | null;
  applaudis: number;
};
/** L'image de la course, vingt fois par seconde : [avancée, état] par coureur ; le contrôleur (0 de dos, 1 il se tourne, 2 il regarde). */
export type ImageControle = { k: "c"; ms: number; l: [number, number][]; c: number };

export type Geste =
  | { type: "rejoindre"; nom: string; figurine: string }
  | { type: "quitter" }
  | { type: "sauter" }
  | { type: "regler"; reglages: Partial<Reglages> }
  | { type: "lancer" }
  | { type: "pret" }
  | { type: "passer" }
  | { type: "pause"; oui: boolean }
  | { type: "retirer"; id: string }
  | { type: "proposer"; epreuve: IdEpreuve }
  | { type: "reponse"; choix: number }
  | { type: "indice"; texte: string }
  | { type: "aiguille"; position: number; valide: boolean }
  | ({ type: "entree" } & EntreeEnvoyee)
  | { type: "lancerSur"; id: string }
  | { type: "avancer"; tenu: boolean; n: number }
  | { type: "voter"; id: string }
  | { type: "coffre"; choix: "partager" | "prendre" }
  | { type: "applaudir" }
  | { type: "poser"; pose: NomExpression }
  | { type: "rejouer" };

/** « d'Ours », « de Nain » : un pseudo après « de ». */
export const de = (nom: string) => (/^(Le |le )/.test(nom) ? `du ${nom.slice(3)}` : /^(Les |les )/.test(nom) ? `des ${nom.slice(4)}` : /^[aeiouyhàâéèêëîïôöùûü]/i.test(nom) ? `d'${nom}` : `de ${nom}`);
/** « à Nain », « au Nain ». */
export const a = (nom: string) => (/^(Le |le )/.test(nom) ? `au ${nom.slice(3)}` : `à ${nom}`);

/** Le nom court d'une figurine, qui tient sous une tête. */
export const nomCourt = (figurine: string) => sansArticle(surnomDe(figurine)).replace("Roi du mercato", "Mercato");

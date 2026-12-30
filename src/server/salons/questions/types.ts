/** 1 : facile, 2 : moyen, 3 : difficile. */
export type NiveauQuestion = 1 | 2 | 3;

export const THEMES_QUESTIONS = ["geographie", "histoire", "sciences", "animaux", "sport", "cinema", "series", "manga", "jeux", "musique", "cuisine", "culture"] as const;
export type ThemeQuestion = (typeof THEMES_QUESTIONS)[number];

/** Une question comme on l'écrit dans les fichiers de thème : niveau, question, bonne réponse, trois mauvaises, article Wikipédia (pour revérifier). */
export type LigneQuestion = readonly [niveau: NiveauQuestion, texte: string, bonne: string, faux1: string, faux2: string, faux3: string, source?: string];

export type Question = {
  /** L'empreinte de l'énoncé : ce que le site retient de ce que chacun a déjà vu. */
  id: string;
  theme: ThemeQuestion;
  niveau: NiveauQuestion;
  texte: string;
  bonne: string;
  faux: readonly [string, string, string];
};

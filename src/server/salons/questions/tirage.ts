import type { NiveauQuestion, Question, ThemeQuestion } from "./types";

/** Ce qu'un joueur a déjà vu : la question, et quand (en millisecondes). */
export type Vues = ReadonlyMap<string, number>;

export type Demande = {
  niveau: NiveauQuestion;
  /** Ce qu'ont déjà vu ceux qui jouent, un par joueur. */
  vues: readonly Vues[];
  /** Déjà posées dans cette partie : jamais deux fois. */
  posees: ReadonlySet<string>;
  /** Les thèmes qui viennent de passer : on en change tant qu'on peut. */
  themes: readonly ThemeQuestion[];
  /** Un entier au hasard, de 0 à n exclu. */
  hasard: (n: number) => number;
};

/** Toutes les questions du niveau sont vues : on pioche parmi celles vues par le moins de monde, puis il y a le plus longtemps. */
const PARMI_LES_PLUS_ANCIENNES = 10;

/**
 * Choisir la prochaine question. D'abord celles que personne dans le salon n'a vues ; le thème est tiré avant la question,
 * pour qu'un thème plus fourni ne prenne pas toute la place. Null seulement si le niveau n'a plus rien à poser.
 */
export function choisir(questions: readonly Question[], d: Demande): Question | null {
  const possibles = questions.filter((q) => q.niveau === d.niveau && !d.posees.has(q.id));
  if (!possibles.length) return null;
  let paquet = possibles.filter((q) => d.vues.every((v) => !v.has(q.id)));
  if (!paquet.length) {
    paquet = possibles
      .map((q) => {
        const dates = d.vues.map((v) => v.get(q.id)).filter((x) => x !== undefined);
        return { q, combien: dates.length, derniere: Math.max(...dates) };
      })
      .sort((a, b) => a.combien - b.combien || a.derniere - b.derniere)
      .slice(0, PARMI_LES_PLUS_ANCIENNES)
      .map((x) => x.q);
  }
  const recents = new Set(d.themes);
  const autres = paquet.filter((q) => !recents.has(q.theme));
  if (autres.length) paquet = autres;
  const themes = [...new Set(paquet.map((q) => q.theme))];
  const theme = themes[d.hasard(themes.length)];
  const duTheme = paquet.filter((q) => q.theme === theme);
  return duTheme[d.hasard(duTheme.length)];
}

import { THEMES_QUESTIONS, type NiveauQuestion, type Question } from "@/server/salons/questions/types";

/** Des questions de quiz pour les tests : la bonne réponse est toujours « Oui », un thème différent à chaque fois. */
export const paquetDeTest = (niveau: NiveauQuestion, n: number): Question[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `test-${niveau}-${String(i).padStart(5, "0")}`,
    theme: THEMES_QUESTIONS[i % THEMES_QUESTIONS.length],
    niveau,
    texte: `Niveau ${niveau}, question ${i}`,
    bonne: "Oui",
    faux: ["Non", "Peut-être", "Jamais"],
  }));

import "server-only";
import { createHash } from "node:crypto";
import { ANIMAUX } from "./animaux";
import { CINEMA } from "./cinema";
import { CUISINE } from "./cuisine";
import { CULTURE } from "./culture";
import { GEOGRAPHIE } from "./geographie";
import { HISTOIRE } from "./histoire";
import { JEUX } from "./jeux";
import { MANGA } from "./manga";
import { MUSIQUE } from "./musique";
import { SCIENCES } from "./sciences";
import { SERIES } from "./series";
import { SPORT } from "./sport";
import type { LigneQuestion, Question, ThemeQuestion } from "./types";

/**
 * La réserve de questions des quiz, commune à Dernier étage et au nain : un fichier par thème, trois niveaux.
 * Les choix sont mélangés à chaque fois ; la bonne réponse ne part vers les écrans qu'à la révélation.
 * Pour en ajouter : une seule bonne réponse possible, vraie encore dans un an, et l'article qui la confirme.
 */
const PAR_THEME: Readonly<Record<ThemeQuestion, readonly LigneQuestion[]>> = {
  geographie: GEOGRAPHIE,
  histoire: HISTOIRE,
  sciences: SCIENCES,
  animaux: ANIMAUX,
  sport: SPORT,
  cinema: CINEMA,
  series: SERIES,
  manga: MANGA,
  jeux: JEUX,
  musique: MUSIQUE,
  cuisine: CUISINE,
  culture: CULTURE,
};

export const idQuestion = (texte: string): string => createHash("sha256").update(texte).digest("base64url").slice(0, 12);

export const QUESTIONS: readonly Question[] = (Object.keys(PAR_THEME) as ThemeQuestion[]).flatMap((theme) =>
  PAR_THEME[theme].map(([niveau, texte, bonne, ...reste]) => ({
    id: idQuestion(texte),
    theme,
    niveau,
    texte,
    bonne,
    faux: [reste[0], reste[1], reste[2]] as const,
  })),
);

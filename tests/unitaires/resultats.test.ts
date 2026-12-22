/** Palmarès et diaporama : quand montrer les totaux, et les mots anonymes regroupés. */
import { describe, expect, it } from "vitest";
import type { PalmaresDTO, ResultatQuestionDTO } from "@/lib/types";
import { parTheme, regrouperReponses, totauxUtiles } from "@/components/palmares/resultats";

const question = { id: "q", code: "c", theme: "T", titre: "Titre", aide: null, type: "oeuvre", source: null, etape: "propositions", maxChoix: 1, maxVote: 0, options: null, secrete: false, lAnDernier: null } as const;
const membre = (n: string) => ({ compteId: n, nomAffiche: n, figurine: "base" }) as never;

describe("résultats", () => {
  it("cache les totaux quand chacun a répondu autre chose et que les réponses sont signées", () => {
    const r: ResultatQuestionDTO = {
      question,
      nbReponses: 2,
      totaux: [{ libelle: "A", nb: 1 }, { libelle: "B", nb: 1 }],
      reponses: [{ membre: membre("ana"), valeur: { type: "mot", texte: "A" } }],
    };
    expect(totauxUtiles(r)).toBe(false);
    expect(totauxUtiles({ ...r, totaux: [{ libelle: "A", nb: 2 }] })).toBe(true);
    expect(totauxUtiles({ ...r, reponses: undefined })).toBe(true);
  });

  it("regroupe les mots anonymes identiques, le plus donné d'abord", () => {
    const rs = regrouperReponses([
      { membre: null, valeur: { type: "mot", texte: "Intense" } },
      { membre: null, valeur: { type: "mot", texte: "Calme" } },
      { membre: null, valeur: { type: "mot", texte: "intense " } },
      { membre: membre("ben"), valeur: { type: "mot", texte: "Calme" } },
    ]);
    expect(rs.map((r) => [r.valeur.type === "mot" && r.valeur.texte, r.nb])).toEqual([["Intense", 2], ["Calme", 1], ["Calme", 1]]);
  });

  it("ne garde pas les questions sans réponse, ni un thème resté vide", () => {
    const q = (theme: string, titre: string) => ({ ...question, theme, titre });
    const resultats: ResultatQuestionDTO[] = [
      { question: q("Musique", "Vide"), nbReponses: 0, totaux: [] },
      { question: q("Musique", "Archive"), nbReponses: 0, totaux: [{ libelle: "A", nb: 0 }] },
      { question: q("L'année", "Mot"), nbReponses: 0, reponses: [] },
      { question: q("L'année", "Note"), nbReponses: 0, moyenne: 0 },
    ];
    expect(parTheme({ resultats } as unknown as PalmaresDTO).map((g) => [g.theme, g.resultats.map((r) => r.question.titre)])).toEqual([["Musique", ["Archive"]]]);
  });
});

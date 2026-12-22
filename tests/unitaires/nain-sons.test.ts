import { describe, expect, it } from "vitest";
import { sonDuNain } from "@/components/nain/sons";
import type { JoueurNainVue, VueNain } from "@/lib/nain";

const joueur = (id: string, plus: Partial<JoueurNainVue> = {}): JoueurNainVue => ({ id, nom: id, figurine: "base", couleur: 0, enLigne: true, hote: false, score: 0, repondu: false, resultats: [], ...plus });
const question = (plus: object = {}) => ({ numero: 1, total: 5, texte: "", choix: ["", "", "", ""], double: false, debutLe: 0, finLe: 1, monChoix: null, juste: null, choixDe: null, ...plus });
const vue = (plus: Partial<VueNain>): VueNain => ({ code: "ABCD", moi: "a", phase: "question", reglages: { temps: 15, double: true }, joueurs: [joueur("a"), joueur("b")], invite: null, question: question(), maintenant: 0, ...plus });

describe("les sons du duel", () => {
  it("rien à l'arrivée sur la page, puis chaque moment a le sien", () => {
    expect(sonDuNain(null, vue({}))).toBeNull();
    expect(sonDuNain(vue({ phase: "attente", question: null, joueurs: [joueur("a")] }), vue({ phase: "attente", question: null }))).toBe("arrivee");
    expect(sonDuNain(vue({ phase: "attente", question: null }), vue({}))).toBe("marche");
    expect(sonDuNain(vue({}), vue({ question: question({ texte: "Qui ?" }) }))).toBe("question");
    expect(sonDuNain(vue({}), vue({ joueurs: [joueur("a"), joueur("b", { repondu: true })] }))).toBe("autre");
  });
  it("la révélation et la fin sonnent selon mon résultat", () => {
    const revele = (moi: number) => vue({ phase: "revele", question: question({ juste: 2, choixDe: { a: moi, b: 1 } }) });
    expect(sonDuNain(vue({}), revele(2))).toBe("juste");
    expect(sonDuNain(vue({}), revele(0))).toBe("faux");
    const fin = (a: number, b: number) => vue({ phase: "fin", question: null, joueurs: [joueur("a", { score: a }), joueur("b", { score: b })] });
    expect(sonDuNain(revele(2), fin(3, 1))).toBe("gagne");
    expect(sonDuNain(revele(2), fin(1, 3))).toBe("perdu");
    expect(sonDuNain(revele(2), fin(2, 2))).toBe("egal");
  });
});

import { describe, expect, it } from "vitest";
import { nomsPartie, occupants, ranger, suivre, type Fiche } from "@/components/jeux/parties";
import { jeuSeulDe, type PartieEnCours } from "@/lib/presence";

const partie = (code: string, plus: Partial<PartieEnCours> = {}): PartieEnCours => ({ code, jeu: "etage", etat: "salon", ou: "On attend", places: 8, joueurs: [{ id: null, nom: "A", figurine: "ours" }], peutRejoindre: true, ...plus });
const fiche = (code: string, fin: string | null = null): Fiche => ({ ...partie(code), fin });

describe("les affiches des parties en cours", () => {
  it("s'ajoutent quand on peut entrer, trois au plus, et disent pourquoi elles se ferment", () => {
    const f = suivre([], [partie("A"), partie("B", { peutRejoindre: false }), partie("C"), partie("D"), partie("E")]);
    expect(f.map((x) => x.code)).toEqual(["A", "C", "D"]);
    const apres = suivre(f, [partie("A", { peutRejoindre: false }), partie("C", { peutRejoindre: false, places: 2 }), partie("E")]);
    expect(apres.map((x) => [x.code, x.fin])).toEqual([["A", "Complet"], ["C", "En duel"], ["D", "Terminée"], ["E", null]]);
    // Une place se libère : on peut de nouveau entrer.
    expect(suivre(apres, [partie("A")])[0].fin).toBeNull();
  });

  it("dans le carrousel : la nouvelle se pose à droite du milieu, la finie part hors de vue, le reste ne bouge pas", () => {
    const cles = ["A", "jeu-0", "jeu-1", "jeu-2"];
    expect(ranger(cles, 1, [fiche("A"), fiche("B")], () => false)).toEqual(["A", "jeu-0", "B", "jeu-1", "jeu-2"]);
    expect(ranger(cles, 0, [fiche("A", "Terminée")], () => true)).toEqual(cles);
    expect(ranger(cles, 2, [fiche("A", "Terminée")], () => false)).toEqual(cles);
    expect(ranger(cles, 2, [fiche("A", "Terminée")], (i) => i === 0)).toEqual(["jeu-0", "jeu-1", "jeu-2"]);
    expect(ranger(cles, 2, [fiche("A")], () => true)).toBe(cles);
  });

  it("les têtes de ceux qu'on ne peut pas rejoindre, sur l'affiche du jeu", () => {
    const duel = partie("A", { jeu: "lucarne", places: 2, peutRejoindre: false, joueurs: [{ id: null, nom: "A", figurine: "ours" }, { id: null, nom: "B", figurine: "chat" }] });
    const seul = (id: string) => ({ id, nom: id, figurine: "nain", jeu: "course" as const });
    expect(occupants("lucarne", { parties: [duel], enLigne: [] })).toEqual({ figurines: ["ours", "chat"], noms: ["A", "B"], mot: "En duel" });
    expect(occupants("course", { parties: [], enLigne: [seul("a")] })?.mot).toBe("Y joue");
    expect(occupants("course", { parties: [], enLigne: [seul("a"), seul("b")] })?.mot).toBe("Y jouent");
    expect(occupants("etage", { parties: [partie("A")], enLigne: [] })).toBeNull();
  });

  it("les noms", () => {
    const j = (...n: string[]) => ({ places: 8, joueurs: n.map((nom) => ({ id: null, nom, figurine: "ours" })) });
    expect(nomsPartie(j("A"))).toBe("A");
    expect(nomsPartie(j("A", "B", "C"))).toBe("A, B et C");
    expect(nomsPartie(j("A", "B", "C", "D"))).toBe("A et 3 autres");
    expect(nomsPartie({ ...j("A"), places: 2 })).toBe("Contre A");
  });

  it("un duel de La lucarne n'est pas un jeu seul", () => {
    expect(jeuSeulDe("/jeux/lucarne")).toBe("lucarne");
    expect(jeuSeulDe("/jeux/lucarne/ABCD")).toBeNull();
    expect(jeuSeulDe("/")).toBeNull();
  });
});

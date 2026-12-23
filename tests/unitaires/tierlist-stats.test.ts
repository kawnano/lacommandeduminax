import { describe, expect, it } from "vitest";
import { rangDe, statistiques, type ClassementMembres } from "@/lib/tierlist-stats";

const SABCD = ["S", "A", "B", "C", "D"];
const c = (n: number, par: string | null, places: Record<string, number>, lignes = SABCD): ClassementMembres => ({ tierlistId: `t${n}`, titre: `Titre ${n}`, lignes, par, places });

describe("statistiques des tierlists", () => {
  it("ramène toutes les lignes sur cinq rangs", () => {
    expect(SABCD.map((_, i) => rangDe(i, SABCD))).toEqual([0, 1, 2, 3, 4]);
    expect([0, 1, 2, 3].map((i) => rangDe(i, ["Validé", "Ça passe", "Bof", "Jamais"]))).toEqual([0, 1, 3, 4]);
    // Une ligne ajoutée après la dernière n'est ni bonne ni mauvaise ; « S, A, F » finit bien en F.
    expect(rangDe(5, ["S", "A", "B", "C", "F", "NEW"])).toBeNull();
    expect(rangDe(2, ["S", "A", "F"])).toBe(4);
  });

  it("trouve les records", () => {
    const s = statistiques([
      c(1, "ours", { ours: 1, chat: 0, nain: 4, gobelin: 2 }),
      c(2, "ours", { ours: 0, chat: 0, nain: 4, gobelin: 4 }),
      c(3, "ours", { ours: 5, chat: 0, nain: 1, gobelin: 1 }, ["S", "A", "B", "C", "F", "NEW"]),
      c(4, null, { ours: 2, chat: 3, nain: 0, gobelin: 3 }),
    ]);
    expect(s.total).toBe(4);
    const r = Object.fromEntries(s.records.map((x) => [x.id, x]));
    expect(r.tete).toMatchObject({ titre: "Le plus souvent en S", figurines: ["chat"], nombre: 3, unite: "fois sur 4" });
    expect(r.tete.tierlists.map((t) => t.id)).toEqual(["t1", "t2", "t3"]);
    expect(r.queue).toMatchObject({ titre: "Le plus souvent en D", figurines: ["nain"], nombre: 2 });
    expect(r.chouchou).toMatchObject({ titre: "Le chouchou de l'Ours", figurines: ["chat"], nombre: 3, unite: "fois en S sur 3" });
    expect(new Set(r["jamais-dernier"].figurines)).toEqual(new Set(["ours", "chat"]));
    expect(r.opposes).toMatchObject({ titre: "Jamais sur la même ligne", nombre: 0, tierlists: [] });
    expect(s.soi).toEqual([{ figurine: "ours", lignes: [{ rang: 0, nom: "S" }, { rang: 1, nom: "A" }, { rang: null, nom: "NEW" }] }]);
    expect(s.membres.nain.map((l) => l.length)).toEqual([1, 1, 0, 0, 2]);
    expect(s.membres.nain.map((l) => l.map((t) => s.titres[t]))).toEqual([["Titre 4"], ["Titre 3"], [], [], ["Titre 1", "Titre 2"]]);
  });

  it("n'envoie le titre d'une tierlist qu'une fois, même classée par plusieurs", () => {
    const s = statistiques([c(1, "ours", { ours: 0, chat: 1 }), c(1, "chat", { ours: 0, chat: 0 }), c(2, null, { ours: 0 })]);
    expect(s.titres).toEqual(["Titre 1", "Titre 2"]);
    expect(s.membres.ours[0]).toEqual([0, 0, 1]);
  });

  it("ne dit rien tant qu'il n'y a pas assez de tierlists", () => {
    expect(statistiques([])).toMatchObject({ total: 0, records: [], soi: [] });
    expect(statistiques([c(1, "ours", { ours: 1, chat: 0 })]).records.map((r) => r.id)).toEqual(["tete"]);
  });
});

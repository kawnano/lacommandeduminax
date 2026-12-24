import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cartesJeux } from "@/components/jeux/cartes";
import type { WidgetContratDTO } from "@/lib/contrat";
import { IDS_JEUX, MAX_RECENTS, quandJoue, RANGEMENTS, ranger } from "@/lib/jeux-ranges";

/** Les rangements de la page Jeux (docs/design/jeux-ranges/README.md). */
const contrat: WidgetContratDTO = { contrat: null, aReconnaitre: null, aTrancher: null, eu: null, nbMissions: 0 };
const cartes = cartesJeux({ connecte: true, contrat });
const ids = (l: { id: string }[]) => l.map((c) => c.id);

describe("les rangements des jeux", () => {
  it("chaque jeu a son affiche dans la page", () => {
    expect([...ids(cartes)].sort()).toEqual([...IDS_JEUX].sort());
  });

  it("chaque jeu est dans une seule famille, et aucune n'est vide", () => {
    const familles = (["action", "quiz", "ambiance", "tranquille"] as const).map((f) => ids(ranger(cartes, f, [], [])));
    expect(familles).toEqual([
      ["course", "lucarne", "poids", "neuf"],
      ["plus", "etage", "nain"],
      ["contrat", "bal", "balance", "file"],
      ["tour", "tierlist"],
    ]);
    expect(familles.flat()).toHaveLength(IDS_JEUX.length);
  });

  it("« À plusieurs » ne garde que les jeux qui se jouent au moins à deux", () => {
    const plusieurs = ranger(cartes, "plusieurs", [], []);
    expect(ids(plusieurs)).toEqual(["contrat", "lucarne", "poids", "bal", "balance", "etage", "file", "nain"]);
    for (const c of cartes) if (c.joueurs === "Seul") expect(ids(plusieurs), c.id).not.toContain(c.id);
  });

  it("Favoris garde l'ordre de la page, Récents celui des parties", () => {
    expect(ids(ranger(cartes, "favoris", ["neuf", "lucarne"], []))).toEqual(["lucarne", "neuf"]);
    expect(ids(ranger(cartes, "recents", [], [{ jeu: "nain", quand: "Hier" }, { jeu: "course", quand: "Hier" }]))).toEqual(["nain", "course"]);
    // Sans compte, le contrat n'est pas dans la page : un récent ou un favori d'avant ne le ramène pas.
    const visiteur = cartesJeux({ connecte: false, contrat: null });
    expect(ranger(visiteur, "recents", [], [{ jeu: "contrat", quand: "Hier" }])).toEqual([]);
    expect(ranger(visiteur, "favoris", ["contrat"], [])).toEqual([]);
  });

  it("chaque rangement a son image", () => {
    for (const r of RANGEMENTS) expect(existsSync(`public/menu/rangements/${r.id}.webp`), r.id).toBe(true);
  });

  it("dit quand on a joué, à l'heure de Paris", () => {
    const t = new Date("2026-12-24T12:00:00Z");
    const quand = (iso: string, maintenant = t) => quandJoue(new Date(iso), maintenant);
    expect(quand("2026-12-24T11:59:30Z")).toBe("À l'instant");
    expect(quand("2026-12-24T12:05:00Z")).toBe("À l'instant");
    expect(quand("2026-12-24T11:20:00Z")).toBe("Il y a 40 min");
    expect(quand("2026-12-24T07:30:00Z")).toBe("Il y a 4 h");
    expect(quand("2026-12-23T18:00:00Z")).toBe("Hier");
    expect(quand("2026-12-22T22:59:00Z")).toBe("Il y a 2 jours");
    expect(quand("2026-12-22T23:01:00Z")).toBe("Hier");
    // Après minuit, la partie de la soirée n'est pas encore « Hier ».
    expect(quand("2026-12-23T21:30:00Z", new Date("2026-12-24T00:30:00Z"))).toBe("Il y a 3 h");
    expect(quand("2026-12-04T12:00:00Z")).toBe("Il y a 2 semaines");
    expect(quand("2026-09-20T12:00:00Z")).toBe("Il y a 3 mois");
    expect(MAX_RECENTS).toBeLessThanOrEqual(IDS_JEUX.length);
  });
});

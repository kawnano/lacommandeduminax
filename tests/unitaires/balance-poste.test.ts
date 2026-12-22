import { describe, expect, it } from "vitest";
import { MAX_JOUEURS } from "@/lib/balance";
import { CENTRE_Y, ecarter, pointCadran, RAYON_TETES, SERRE, valeurDe } from "@/components/balance/poste/cadran";
import { deroule } from "@/components/balance/poste/horloge";

describe("le cadran du poste", () => {
  it("lit la valeur là où l'aiguille la montre", () => {
    for (const v of [0, 12.5, 50, 73, 100]) {
      const [x, y] = pointCadran(3, v);
      expect(valeurDe(x, y - CENTRE_Y)).toBeCloseTo(v, 1);
    }
  });

  it("sous le cadran, reste au bord le plus proche", () => {
    expect(valeurDe(-2, -1)).toBe(0);
    expect(valeurDe(2, -1)).toBe(100);
  });
});

describe("les têtes au bord du cadran", () => {
  it("ne bougent pas quand elles ont la place", () => {
    expect(ecarter([10, 80, 40])).toEqual([10, 80, 40]);
  });

  it("s'écartent sans se couvrir ni changer d'ordre, et restent sur le cadran", () => {
    for (const positions of [[50, 50], [98, 99, 100], [0, 1, 2, 3], Array.from({ length: MAX_JOUEURS - 1 }, (_, i) => 60 + i / 10)]) {
      const places = ecarter(positions);
      for (let i = 1; i < places.length; i++) expect(places[i] - places[i - 1]).toBeGreaterThan(SERRE - 0.5);
      expect(Math.min(...places)).toBeGreaterThanOrEqual(-3.1);
      expect(Math.max(...places)).toBeLessThanOrEqual(103.1);
      // Deux jetons voisins ne se touchent pas.
      const [a, b] = [pointCadran(RAYON_TETES, places[0]), pointCadran(RAYON_TETES, places[1])];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(1.2);
    }
  });
});

describe("la révélation", () => {
  it("montre toutes les têtes avant que l'aiguille s'affole, puis la cible, les points et la suite", () => {
    for (const n of [1, 4, MAX_JOUEURS - 1]) {
      const d = deroule(n, false);
      expect(d.tete(n - 1)).toBeLessThan(d.affole!);
      expect([d.affole!, d.vise, d.arret, d.points, d.fini]).toEqual([d.affole!, d.vise, d.arret, d.points, d.fini].sort((a, b) => a - b));
      expect(d.fini).toBeLessThan(5);
    }
  });

  it("sans indice donné, pas de suspense", () => {
    expect(deroule(3, true).affole).toBeNull();
    expect(deroule(3, true).fini).toBeLessThanOrEqual(1);
  });
});

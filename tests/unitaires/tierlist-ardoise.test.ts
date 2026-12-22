import { describe, expect, it } from "vitest";
import { coteDesCartes } from "@/components/tierlist/Ardoise";

/** Classer se fait sans défiler : chaque ligne donne à ses cartes la plus grande taille qui tient. */
describe("la taille des cartes d'une ligne", () => {
  const tient = (n: number, cote: number, l: number, h: number) => {
    const parRangee = Math.floor((l + 6) / (cote + 6));
    return Math.ceil(n / parRangee) * (cote + 6) + 6 <= h;
  };
  it("une seule carte prend la plus grande taille", () => {
    expect(coteDesCartes(1, 280, 120, 82)).toBe(82);
  });
  it.each([
    [4, 266, 100],
    [9, 266, 70],
    [20, 280, 62],
    [30, 1100, 110],
  ])("%i cartes tiennent dans une ligne de %i sur %i", (n, l, h) => {
    const cote = coteDesCartes(n, l, h, 118);
    expect(cote).toBeGreaterThanOrEqual(16);
    expect(tient(n, cote, l, h)).toBe(true);
  });
});

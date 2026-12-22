/** Reconnaître chaque joueur (docs/design/reconnaitre-les-joueurs/) : une couleur et trois lettres par joueur, jamais les mêmes. */
import { describe, expect, it } from "vitest";
import { COULEURS_JOUEURS, couleurLibre, sigles } from "@/lib/joueurs";

const noms = (...l: string[]) => [...sigles(l.map((nom, i) => ({ id: String(i), nom }))).values()];

describe("la couleur d'un joueur", () => {
  it("douze joueurs avec la même figurine : douze couleurs", () => {
    const prises: number[] = [];
    for (let i = 0; i < 12; i++) prises.push(couleurLibre(prises, "gobelin"));
    expect(new Set(prises).size).toBe(COULEURS_JOUEURS.length);
  });
  it("évite les couleurs de la figurine tant qu'il en reste d'autres", () => {
    expect(couleurLibre([0, 1, 2], "gobelin")).toBe(4);
    expect(couleurLibre([0, 1, 2], "nain")).toBe(3);
    expect(couleurLibre([0, 1, 2, 4, 5, 6, 7, 9, 10, 11], "gobelin")).toBe(3);
  });
  it("au-delà de douze, donne quand même une couleur du lot", () => {
    expect(COULEURS_JOUEURS[couleurLibre(COULEURS_JOUEURS.keys(), "nain")]).toBeDefined();
  });
});

describe("les trois lettres", () => {
  it("les trois premières, en capitales, sans accent ni signe", () => {
    expect(noms("Turbo", "Éclair", "le-nain")).toEqual(["TUR", "ECL", "LEN"]);
  });
  it("deux débuts pareils : une lettre plus loin ; deux pseudos pareils : un chiffre", () => {
    expect(noms("Moustique", "Mousse", "Mou", "Mou")).toEqual(["MOU", "MOS", "MO2", "MO3"]);
  });
  it("TOI reste pour soi, et un pseudo sans lettre a quand même une étiquette", () => {
    expect(noms("Toi", "???", "!!!")).not.toContain("TOI");
    expect(new Set(noms("Toi", "???", "!!!", "A", "A")).size).toBe(5);
    for (const s of noms("Toi", "???", "!!!", "A", "A")) expect(s).toMatch(/^[A-Z0-9]{1,3}$/);
  });
});

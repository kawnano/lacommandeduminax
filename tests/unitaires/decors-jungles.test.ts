import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decorDuTheme } from "@/components/jungles/decors";
import { FIGURINES } from "@/lib/figurines";

const themes = (JSON.parse(readFileSync("db/editions/2026-the-jungles.json", "utf8")) as { themes: { nom: string }[] }).themes.map((t) => t.nom);

describe("les décors des Jungles", () => {
  it("chaque thème de 2026 a son décor, sa figurine et son image", () => {
    // Le rang ne compte pas : au vote et aux nommés, il manque des thèmes.
    const decors = themes.map((nom) => decorDuTheme(nom, 0));
    expect(new Set(decors.map((d) => d.id)).size).toBe(themes.length);
    for (const d of decors) {
      expect(FIGURINES).toContain(d.figurine);
      expect(existsSync(`public/bande/jungles/${d.id}.webp`), d.id).toBe(true);
    }
  });

  it("la scène, le rideau et l'enseigne existent dans les deux formats", () => {
    for (const nom of ["scene-debout", "scene-debout-2x", "scene-large", "scene-large-2x", "scene-couche", "scene-courte", "rideau", "rideau-2x", "enseigne"])
      for (const format of ["avif", "webp"]) expect(existsSync(`public/bande/jungles/${nom}.${format}`), `${nom}.${format}`).toBe(true);
  });

  it("un thème inconnu prend le décor de son rang", () => {
    expect(decorDuTheme("Autre chose", 3)).toEqual(decorDuTheme("Autre chose", 12));
  });
});

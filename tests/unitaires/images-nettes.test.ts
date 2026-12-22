import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { A_CHOISIR, FIGURINES, enPied, sansVersion, teteNette } from "@/lib/figurines";

const largeur = async (adresse: string) => (await sharp(`public${sansVersion(adresse)}`).metadata()).width!;
/** Les deux fichiers d'un srcSet « a 1x, b 2x ». */
const fichiers = (srcSet: string) => srcSet.split(", ").map((x) => x.split(" ")[0]);

describe("images nettes sur les écrans Retina", () => {
  it.each(A_CHOISIR)("en pied : %s a une grande image", async (id) => {
    const [simple, double] = fichiers(enPied(id).srcSet);
    expect(await largeur(double)).toBeGreaterThanOrEqual((await largeur(simple)) * 1.5);
  });
  it.each(FIGURINES)("tête : %s a une grande image", async (id) => {
    const [simple, double] = fichiers(teteNette(id).srcSet);
    expect(await largeur(double)).toBeGreaterThanOrEqual((await largeur(simple)) * 1.5);
  });
});

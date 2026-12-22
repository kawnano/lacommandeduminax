import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { cartesJeux } from "@/components/jeux/cartes";
import { OBJETS } from "@/lib/bazar";
import { A_CHOISIR, FIGURINES, enPied, imageCompagnon, sansVersion, teteNette } from "@/lib/figurines";

const largeur = async (adresse: string) => (await sharp(`public${sansVersion(adresse)}`).metadata()).width!;
/** Les deux fichiers d'un srcSet « a 1x, b 2x ». */
const fichiers = (srcSet: string) => srcSet.split(", ").map((x) => x.split(" ")[0]);

describe("images nettes sur les écrans Retina", () => {
  it.each(A_CHOISIR)("en pied : %s a une grande image", async (id) => {
    const [simple, double] = fichiers(enPied(id).srcSet);
    expect(await largeur(double)).toBe((await largeur(simple)) * 2);
  });
  const compagnons = OBJETS.filter((o) => o.rayon === "compagnon").map((o) => o.id);
  it.each(compagnons)("compagnon : %s a une grande image", async (id) => {
    const [simple, double] = fichiers(imageCompagnon(id).srcSet);
    expect(await largeur(double)).toBe((await largeur(simple)) * 2);
  });
  it("un compagnon est un personnage à part, jamais une figurine ; sauf L'IA", () => {
    expect(compagnons.filter((id) => A_CHOISIR.includes(id))).toEqual(["fee"]);
  });
  it.each(FIGURINES)("tête : %s a une grande image", async (id) => {
    const [simple, double] = fichiers(teteNette(id).srcSet);
    expect(await largeur(double)).toBeGreaterThanOrEqual((await largeur(simple)) * 1.5);
  });
  const jeux = cartesJeux({ connecte: true, contrat: null }).map((c) => c.id);
  it.each(jeux)("affiche : %s a ses trois tailles", async (id) => {
    expect(await Promise.all(["", "-moyen", "-2x"].map((t) => largeur(`/jeux/affiches/${id}${t}.webp`)))).toEqual([480, 640, 960]);
  });
  it.each(["balance", "file", "etage", "nain", "lucarne", "poids", "bal"])("affiche : %s a son décor vide, pour une partie en cours", async (id) => {
    expect(await Promise.all(["", "-moyen", "-2x"].map((t) => largeur(`/jeux/affiches/${id}-salle${t}.webp`)))).toEqual([480, 640, 720]);
  });
});

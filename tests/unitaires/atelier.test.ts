import { describe, expect, it } from "vitest";
import { APPARENCE_NEUTRE, COULEURS, FORMES, empreinte, reglages, schemaApparence } from "@/lib/atelier";
import { FIGURINE_BASE, figurineDeLaBande, figurineDuCompte, idPerso, lirePerso, portraitFigurine } from "@/lib/figurines";

// L'atelier de la figurine (docs/design/atelier/) : des listes fermées, une empreinte qui change l'adresse du portrait.

const COMPTE = "0f1e2d3c-4b5a-4987-a654-3210fedcba98";

describe("atelier : l'apparence acceptée", () => {
  it("accepte la figurine neutre et chaque choix des listes", () => {
    expect(schemaApparence.safeParse(APPARENCE_NEUTRE).success).toBe(true);
    for (const [forme, valeurs] of Object.entries(FORMES))
      for (const v of valeurs) expect(schemaApparence.safeParse({ ...APPARENCE_NEUTRE, [forme]: v }).success).toBe(true);
    for (const [cle, pots] of Object.entries(COULEURS))
      for (const p of pots) expect(schemaApparence.safeParse({ ...APPARENCE_NEUTRE, [cle]: p.id }).success).toBe(true);
  });

  it("refuse une valeur hors liste, une clé de trop ou en moins", () => {
    expect(schemaApparence.safeParse({ ...APPARENCE_NEUTRE, lunettes: "monocle" }).success).toBe(false);
    expect(schemaApparence.safeParse({ ...APPARENCE_NEUTRE, peau: "#ff0000" }).success).toBe(false);
    expect(schemaApparence.safeParse({ ...APPARENCE_NEUTRE, image: "x" }).success).toBe(false);
    const sansBarbe: Partial<typeof APPARENCE_NEUTRE> = { ...APPARENCE_NEUTRE };
    delete sansBarbe.barbe;
    expect(schemaApparence.safeParse(sansBarbe).success).toBe(false);
  });

  it("accepte une figurine enregistrée avant les choix du 19/12 (corps, sourcils, cils, lèvres, oreilles, bas)", () => {
    const ancienne: Partial<typeof APPARENCE_NEUTRE> = { ...APPARENCE_NEUTRE, barbe: "courte" };
    for (const k of ["corps", "sourcils", "cils", "levres", "oreilles", "bas"] as const) delete ancienne[k];
    const r = schemaApparence.safeParse(ancienne);
    expect(r.success && r.data).toEqual({ ...APPARENCE_NEUTRE, barbe: "courte" });
  });

  it("donne la même empreinte à deux apparences identiques, une autre dès qu'un choix change", () => {
    const e = empreinte(APPARENCE_NEUTRE);
    expect(e).toMatch(/^[0-9a-f]{8}$/);
    expect(empreinte({ ...APPARENCE_NEUTRE })).toBe(e);
    expect(empreinte(Object.fromEntries(Object.entries(APPARENCE_NEUTRE).reverse()) as typeof APPARENCE_NEUTRE)).toBe(e);
    expect(empreinte({ ...APPARENCE_NEUTRE, barbe: "courte" })).not.toBe(e);
  });

  it("traduit l'apparence en réglages du moteur", () => {
    const r = reglages({ ...APPARENCE_NEUTRE, taille: "grand", lunettes: "soleil" });
    expect(r.taille).toBeGreaterThan(reglages(APPARENCE_NEUTRE).taille);
    expect(r.lunettes).toBe(FORMES.lunettes.indexOf("soleil"));
  });
});

describe("atelier : la figurine faite par un compte", () => {
  const id = idPerso(COMPTE, "a1b2c3d4");

  it("se lit et se reconnaît", () => {
    expect(lirePerso(id)).toEqual({ compteId: COMPTE, empreinte: "a1b2c3d4" });
    expect(lirePerso("nain")).toBeNull();
    expect(lirePerso(`perso.${COMPTE}.pasbon`)).toBeNull();
    expect(lirePerso(null)).toBeNull();
  });

  it("a son portrait servi par notre serveur, à l'adresse de sa version", () => {
    expect(portraitFigurine(id, 128)).toBe(`/api/figurines/${COMPTE}/a1b2c3d4-128.webp`);
    expect(portraitFigurine(id, 512)).toBe(`/api/figurines/${COMPTE}/a1b2c3d4-512.webp`);
  });

  it("est celle du compte quand il la porte ; ailleurs (images en pied) c'est la figurine de base", () => {
    expect(figurineDuCompte({}, id, "quelquun")).toBe(id);
    expect(figurineDeLaBande(id)).toBe(FIGURINE_BASE);
    expect(figurineDeLaBande("nain")).toBe("nain");
  });
});

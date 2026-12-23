/** Figurines de l'atelier sur une vraie base : portrait vérifié, enregistrement, version. */
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avecBase } from "./outils-base";

const cookie = vi.hoisted(() => ({ valeur: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (cookie.valeur ? { value: cookie.valeur } : undefined) }), headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ refresh: () => undefined }));

/** Un PNG carré : un disque au centre sur fond transparent (un portrait détouré), ou plein (une photo). */
async function png(cote = 512, plein = false): Promise<Uint8Array> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cote}" height="${cote}">${plein ? `<rect width="100%" height="100%" fill="#888"/>` : ""}<circle cx="${cote / 2}" cy="${cote / 2}" r="${cote * 0.36}" fill="#c33"/></svg>`;
  return new Uint8Array(await sharp(Buffer.from(svg)).png().toBuffer());
}

describe("figurine de l'atelier : le portrait envoyé", async () => {
  const { preparerPortrait } = await import("@/server/figurine-perso");

  it("accepte un portrait détouré de 512 px et le réduit en WebP 512, 256 et 128", async () => {
    const p = await preparerPortrait(await png());
    expect(p).not.toBeNull();
    for (const t of [512, 256, 128] as const) {
      const m = await sharp(Buffer.from(p![t])).metadata();
      expect([m.format, m.width, m.height, m.hasAlpha]).toEqual(["webp", t, t, true]);
    }
  });

  it("refuse une photo (coins pleins), une autre taille, un autre format, un fichier vide", async () => {
    expect(await preparerPortrait(await png(512, true))).toBeNull();
    expect(await preparerPortrait(await png(256))).toBeNull();
    const jpeg = await sharp(Buffer.from(await png())).flatten({ background: "#fff" }).jpeg().toBuffer();
    expect(await preparerPortrait(new Uint8Array(jpeg))).toBeNull();
    expect(await preparerPortrait(new Uint8Array())).toBeNull();
  });
});

describe.skipIf(!avecBase)("figurine de l'atelier (base réelle)", async () => {
  const { eq, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const { inscrireAvecMotDePasse } = await import("@/server/auth/comptes");
  const { APPARENCE_NEUTRE, empreinte } = await import("@/lib/atelier");
  const { idPerso } = await import("@/lib/figurines");
  const f = await import("@/server/figurine-perso");

  const s = randomBytes(3).toString("hex");
  beforeAll(() => vi.stubEnv("DONNEES", "base"));
  afterAll(async () => {
    vi.unstubAllEnvs();
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    await fermerBase();
  });

  it("enregistre la figurine, la fait porter, sert son portrait ; une modification change la version", async () => {
    const r = await inscrireAvecMotDePasse({ pseudo: `Tatelier${s}`, motDePasse: "mot-de-passe-solide" }, `10.9.0.1-${s}`);
    if (!r.ok) throw new Error(r.message);
    const compteId = r.donnees.compteId;

    expect((await f.enregistrerFigurinePerso(compteId, { ...APPARENCE_NEUTRE, lunettes: "monocle" }, await png())).ok).toBe(false);
    expect((await f.enregistrerFigurinePerso(compteId, APPARENCE_NEUTRE, await png(512, true))).ok).toBe(false);

    const premiere = await f.enregistrerFigurinePerso(compteId, APPARENCE_NEUTRE, await png());
    expect(premiere).toEqual({ ok: true, donnees: idPerso(compteId, empreinte(APPARENCE_NEUTRE)) });
    const [c] = await db().select({ figurine: schema.compte.figurine }).from(schema.compte).where(eq(schema.compte.id, compteId));
    expect(c.figurine).toBe(premiere.ok && premiere.donnees);
    expect(await f.figurinePersoDuCompte(compteId)).toEqual({ apparence: APPARENCE_NEUTRE, id: c.figurine });
    expect((await f.portraitPerso(compteId, 128))?.version).toBe(empreinte(APPARENCE_NEUTRE));

    const barbu = { ...APPARENCE_NEUTRE, barbe: "longue" as const };
    const seconde = await f.enregistrerFigurinePerso(compteId, barbu, await png());
    expect(seconde.ok && seconde.donnees).toBe(idPerso(compteId, empreinte(barbu)));
    expect((await f.portraitPerso(compteId, 512))?.version).toBe(empreinte(barbu));
    expect(await f.portraitPerso("pas-un-compte", 512)).toBeNull();
  });

  it("depuis l'atelier : avec un compte seulement, un portrait trop lourd est expliqué, et on peut refaire sa figurine bien des fois", async () => {
    const { enregistrerFigurine } = await import("@/server/actions/comptes");
    const { creerSession } = await import("@/server/auth/sessions");
    const envoi = (portrait: Uint8Array) => {
      const d = new FormData();
      d.set("apparence", JSON.stringify(APPARENCE_NEUTRE));
      d.set("portrait", new Blob([portrait as Uint8Array<ArrayBuffer>], { type: "image/png" }));
      return d;
    };
    const bon = await png();
    cookie.valeur = undefined;
    expect(await enregistrerFigurine(envoi(bon))).toMatchObject({ ok: false, erreur: "NON_CONNECTE" });
    const r = await inscrireAvecMotDePasse({ pseudo: `Tlourd${s}`, motDePasse: "mot-de-passe-solide" }, `10.9.0.2-${s}`);
    if (!r.ok) throw new Error(r.message);
    cookie.valeur = await creerSession(r.donnees.compteId);
    expect(await enregistrerFigurine(envoi(new Uint8Array(1.6 * 1024 * 1024)))).toMatchObject({ ok: false, erreur: "FICHIER_REFUSE", message: "Le portrait est trop lourd." });
    for (let i = 0; i < 20; i++) expect((await enregistrerFigurine(envoi(bon))).ok).toBe(true);
    cookie.valeur = undefined;
  });
});

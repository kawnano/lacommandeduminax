/** Dernière connexion et réglage « Visible en ligne » (src/server/en-ligne.ts), sur une vraie base. */
import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { avecBase } from "./outils-base";

const cookie = vi.hoisted(() => ({ valeur: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.valeur ? { value: cookie.valeur } : undefined) }),
  headers: async () => new Headers(),
}));

describe.skipIf(!avecBase)("qui est en ligne (base réelle)", async () => {
  const { eq, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const { creerSession } = await import("@/server/auth/sessions");
  const comptes = await import("@/server/auth/comptes");
  const service = await import("@/server/en-ligne");

  const s = randomBytes(3).toString("hex");
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `v${nom}${s}`, nomAffiche: `v${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return { id: cree.donnees.compteId, jeton: await creerSession(cree.donnees.compteId) };
  }
  const [ana, ben, eve] = [await compteDeTest("ana"), await compteDeTest("ben"), await compteDeTest("eve")];
  const vuLe = async (id: string) => (await db().select({ le: schema.compte.vuLe }).from(schema.compte).where(eq(schema.compte.id, id)))[0].le;
  /** Ce que voit un compte, parmi les comptes de ce test (la base en a d'autres). */
  const listeDe = async (qui: { jeton: string } | null) => {
    cookie.valeur = qui?.jeton;
    return (await service.derniersVus()).map((m) => m.id).filter((id) => [ana.id, ben.id, eve.id].includes(id));
  };

  beforeEach(() => void vi.stubEnv("DONNEES", "base"));
  afterAll(async () => {
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    vi.unstubAllEnvs();
    await fermerBase();
  });

  it("note la dernière connexion, une fois par minute au plus", async () => {
    const t = Date.now();
    service.noterVu(ben.id, t - 90_000);
    await vi.waitFor(async () => expect((await vuLe(ben.id))?.getTime()).toBe(t - 90_000));
    service.noterVu(ben.id, t - 60_000); // trop tôt : ignoré
    service.noterVu(eve.id, t - 40_000);
    await vi.waitFor(async () => expect((await vuLe(eve.id))?.getTime()).toBe(t - 40_000));
    expect((await vuLe(ben.id))?.getTime()).toBe(t - 90_000);
  });

  it("montre les autres, les plus récents d'abord, jamais soi ; rien à un visiteur", async () => {
    expect(await listeDe(ana)).toEqual([eve.id, ben.id]);
    expect(await listeDe(eve)).toEqual([ben.id]);
    expect(await listeDe(null)).toEqual([]);
  });

  it("caché : absent de la liste, ne voit plus les autres, et n'est plus noté", async () => {
    await service.changerVisibilite(ben.id, false);
    expect(await service.comptesCaches()).toContain(ben.id);
    expect(await listeDe(ana)).toEqual([eve.id]);
    expect(await listeDe(ben)).toEqual([]);
    const avant = await vuLe(ben.id);
    service.noterVu(ben.id);
    await new Promise((r) => setTimeout(r, 100));
    expect(await vuLe(ben.id)).toEqual(avant);

    await service.changerVisibilite(ben.id, true);
    expect(await service.comptesCaches()).not.toContain(ben.id);
    expect(await listeDe(ana)).toEqual([eve.id, ben.id]);
  });

  it("un compte désactivé disparaît de la liste", async () => {
    await db().update(schema.compte).set({ desactiveLe: new Date() }).where(eq(schema.compte.id, eve.id));
    expect(await listeDe(ana)).toEqual([ben.id]);
  });
});

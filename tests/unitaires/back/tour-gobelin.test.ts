/** La tour du Roi gobelin : la partie gardée sur le compte, le classement et l'historique, sur une vraie base. */
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { avecBase } from "./outils-base";

const cookie = vi.hoisted(() => ({ valeur: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.valeur ? { value: cookie.valeur } : undefined), set: () => undefined }),
  headers: async () => new Headers(),
}));

describe.skipIf(!avecBase)("La tour du Roi gobelin (base réelle)", async () => {
  // Sans quoi les parties ne sont pas notées dans l'historique (mode simulation).
  vi.stubEnv("DONNEES", "base");
  const { eq, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const comptes = await import("@/server/auth/comptes");
  const { creerSession } = await import("@/server/auth/sessions");
  const service = await import("@/server/tour-gobelin/service");
  const actions = await import("@/server/tour-gobelin/actions");
  const { neuf, batir } = await import("@/lib/tour-gobelin/regles");

  const s = randomBytes(3).toString("hex");
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `t${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return cree.donnees.compteId;
  }
  const [ana, ben] = [await compteDeTest("ana"), await compteDeTest("ben")];
  const partie = (vie: number, couronnes = 0) => ({ ...neuf(), or: 10, total: vie, vie, couronnes, b: neuf().b.map((_, k) => (k ? 0 : 5)) });

  afterAll(async () => {
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    vi.unstubAllEnvs();
    await fermerBase();
  });

  it("garde la partie la plus avancée ; classe par couronnes puis par or gagné", async () => {
    expect((await service.garder(ana, partie(3e12, 9e3))).garde).toBe(true);
    expect((await service.garder(ana, partie(2e12, 9e3))).garde).toBe(false);
    expect((await service.lire(ana))?.vie).toBe(3e12);
    await service.garder(ben, partie(9e12, 9e3));
    const c = await service.classement(ana);
    const nous = c.lignes.filter((l) => l.nom.endsWith(s));
    expect(nous.map((l) => [l.nom, l.couronnes, l.toi])).toEqual([
      [`ben${s}`, 9e3, false],
      [`ana${s}`, 9e3, true],
    ]);
    expect(nous[0].rang).toBeLessThan(nous[1].rang);
    expect(await service.classement(null)).toMatchObject({ moi: null, connecte: false });
  });

  it("sans compte rien n'est gardé ; une partie impossible est refusée ; une tour neuve entre dans l'historique", async () => {
    const cleo = await compteDeTest("cleo");
    cookie.valeur = undefined;
    expect(await actions.sauverTour(partie(5e9))).toMatchObject({ ok: false });
    cookie.valeur = await creerSession(cleo);
    // Plus de couronnes que l'or gagné n'en donne : refusé.
    expect(await actions.sauverTour(partie(5e9, 50))).toMatchObject({ ok: false, erreur: "INVALIDE" });
    expect(await actions.sauverTour("n'importe quoi")).toMatchObject({ ok: false, erreur: "INVALIDE" });
    const avant = { ...partie(9e9), debut: Date.now() - 3_600_000 };
    expect(await actions.sauverTour(avant)).toMatchObject({ ok: true, donnees: { garde: true, classement: null } });
    const tourNeuve = batir(avant)!;
    expect(tourNeuve.gain).toBe(2);
    expect(await actions.sauverTour(tourNeuve.etat, true)).toMatchObject({ ok: true, donnees: { garde: true, classement: { moi: { couronnes: 2, toi: true } } } });
    await vi.waitFor(async () => {
      const [p] = await db().select().from(schema.partieJoueur).innerJoin(schema.partie, eq(schema.partie.id, schema.partieJoueur.partieId)).where(eq(schema.partieJoueur.compteId, cleo));
      expect(p.partie).toMatchObject({ jeu: "tour", resultat: { tours: 1, couronnes: 2 } });
      expect(p.partie.duree).toBeGreaterThanOrEqual(3590);
      expect(p.partie_joueur.score).toBe(2);
      await db().delete(schema.partie).where(eq(schema.partie.id, p.partie.id));
    });
  });
});

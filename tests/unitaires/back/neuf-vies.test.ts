/** Les neuf vies : le classement et l'historique, sur une vraie base. */
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { avecBase } from "./outils-base";

const cookie = vi.hoisted(() => ({ valeur: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.valeur ? { value: cookie.valeur } : undefined), set: () => undefined }),
  headers: async () => new Headers(),
}));

describe.skipIf(!avecBase)("Les neuf vies (base réelle)", async () => {
  // Sans quoi les parties ne sont pas notées dans l'historique (mode simulation).
  vi.stubEnv("DONNEES", "base");
  const { eq, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const comptes = await import("@/server/auth/comptes");
  const { creerSession } = await import("@/server/auth/sessions");
  const service = await import("@/server/neuf-vies/service");
  const actions = await import("@/server/neuf-vies/actions");
  const { donnerBillet } = await import("@/server/billet");

  const s = randomBytes(3).toString("hex");
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `n${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return cree.donnees.compteId;
  }
  const [ana, ben] = [await compteDeTest("ana"), await compteDeTest("ben")];

  afterAll(async () => {
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    vi.unstubAllEnvs();
    await fermerBase();
  });

  it("garde la plus haute montée de chacun ; à hauteur égale, même rang", async () => {
    const montee = (hauteur: number) => ({ hauteur, sardines: 12, duree: 90 });
    expect(await service.enregistrer(ana, montee(80_010))).toBe(true);
    expect(await service.enregistrer(ana, montee(80_000))).toBe(false);
    expect(await service.enregistrer(ben, montee(80_000))).toBe(true);
    expect(await service.enregistrer(ben, montee(80_010))).toBe(true);
    const c = await service.classement(ben);
    const nous = c.lignes.filter((l) => l.nom.endsWith(s));
    expect(nous.map((l) => [l.nom, l.hauteur, l.toi])).toEqual([
      [`ana${s}`, 80_010, false],
      [`ben${s}`, 80_010, true],
    ]);
    expect(nous[0].rang).toBe(nous[1].rang);
    expect(await service.classement(null)).toMatchObject({ moi: null, connecte: false });
  });

  it("une montée avec un compte entre au classement et dans l'historique ; un score impossible est refusé", async () => {
    const cleo = await compteDeTest("cleo");
    // La page est ouverte depuis une minute.
    const billet = donnerBillet("neuf-vies", Date.now() - 60_000);
    expect(await actions.enregistrerMontee({ hauteur: 40, sardines: 3, duree: 50 }, billet)).toMatchObject({ ok: false });
    cookie.valeur = await creerSession(cleo);
    expect(await actions.enregistrerMontee({ hauteur: 40, sardines: 3, duree: 50 }, billet)).toMatchObject({ ok: true, donnees: { record: true, classement: { connecte: true, moi: { hauteur: 40, toi: true } } } });
    expect(await actions.enregistrerMontee({ hauteur: 4000, sardines: 3, duree: 50 }, billet)).toMatchObject({ ok: false });
    expect(await actions.enregistrerMontee({ hauteur: 400, sardines: 3, duree: 600 }, billet)).toMatchObject({ ok: false });
    expect(await actions.enregistrerMontee({ hauteur: 40, sardines: 3, duree: 50 }, "")).toMatchObject({ ok: false });
    await vi.waitFor(async () => {
      const [p] = await db().select().from(schema.partieJoueur).innerJoin(schema.partie, eq(schema.partie.id, schema.partieJoueur.partieId)).where(eq(schema.partieJoueur.compteId, cleo));
      expect(p.partie).toMatchObject({ jeu: "neuf", duree: 50, resultat: { hauteur: 40, sardines: 3, record: true } });
      expect(p.partie_joueur.score).toBe(40);
      await db().delete(schema.partie).where(eq(schema.partie.id, p.partie.id));
    });
  });
});

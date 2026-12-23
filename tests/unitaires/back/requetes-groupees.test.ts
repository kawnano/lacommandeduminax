/** Le nombre de requêtes d'une page des Jungles ne dépend ni du nombre de membres, ni du nombre de réponses. */
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { edition2026DeTest } from "./edition-de-test";
import { avecBase, compterRequetes } from "./outils-base";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }));
process.env.CLE_REPONSES = "cle-de-test-des-reponses-secretes-0123456789";

describe.skipIf(!avecBase)("requêtes groupées (base réelle)", async () => {
  const { eq, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { importerEdition } = await import("../../../db/importer");
  const { db, fermerBase } = await import("@/server/db");
  const awards = await import("@/server/awards/editions");
  const r = await import("@/server/reponses/service");
  const { recapPourCompte } = await import("@/server/reponses/recap");

  const s = randomBytes(3).toString("hex");
  const [groupe] = await db().insert(schema.groupe).values({ nom: `Groupe de test (requêtes ${s})` }).returning();
  const { editionId } = await importerEdition(db(), edition2026DeTest(), groupe.id);
  const edition = async () => (await awards.lireEdition(editionId))!;
  const oeuvres = (await awards.questionsEdition(await edition())).filter((q) => q.type === "oeuvre" && !q.secrete);
  const cles = (await db().select({ cle: schema.oeuvre.cle }).from(schema.oeuvre).limit(40)).map((o) => o.cle);

  async function membre(n: number, reponses: number) {
    const [c] = await db().insert(schema.compte).values({ identifiant: `rq${n}-${s}`, nomAffiche: `Membre ${n} ${s}` }).returning();
    await db().insert(schema.membre).values({ groupeId: groupe.id, compteId: c.id });
    await db().insert(schema.reponseSignee).values(oeuvres.slice(0, reponses).map((q, i) => ({ questionId: q.id, compteId: c.id, valeur: { type: "oeuvre", cles: [cles[(n * 7 + i) % cles.length]] } })));
    return { ...c, desactive: false, sessionCreeLe: new Date() };
  }

  afterAll(async () => {
    await db().delete(schema.edition).where(eq(schema.edition.groupeId, groupe.id));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `rq%-${s}`));
    await db().delete(schema.groupe).where(eq(schema.groupe.id, groupe.id));
    await fermerBase();
  });

  it("autant de requêtes pour deux réponses que pour toutes, pour un membre que pour six", async () => {
    await r.changerPhase(editionId, groupe.id, "propositions");
    const mesurer = async (qui: Awaited<ReturnType<typeof membre>>) => ({
      edition: await compterRequetes(async () => r.editionPourCompte(await edition(), qui, groupe.id)),
      recap: await compterRequetes(async () => recapPourCompte(await edition(), qui, groupe.id)),
      palmares: await compterRequetes(async () => r.palmaresEdition(await edition())),
      participation: await compterRequetes(async () => r.participationEdition(await edition(), groupe.id)),
    });
    expect(oeuvres.length).toBeGreaterThan(8);
    const peu = await mesurer(await membre(1, 2));
    for (let n = 2; n <= 5; n++) await membre(n, oeuvres.length);
    const complet = await membre(6, oeuvres.length);
    expect(await mesurer(complet)).toEqual(peu);
    // Et chacun retrouve bien ses réponses, dans l'ordre des questions.
    const e = await r.editionPourCompte(await edition(), complet, groupe.id);
    for (const [i, q] of oeuvres.entries()) expect(e.mesReponses[q.id]).toMatchObject({ type: "oeuvre", candidats: [{ cle: cles[(42 + i) % cles.length] }] });
    const p = await r.participationEdition(await edition(), groupe.id);
    expect(p.participants.map((x) => x.faites).sort((a, b) => a - b)).toEqual([2, ...Array(5).fill(oeuvres.length)]);
  });
});

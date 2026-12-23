/** Le contrat (docs/briefs/contrat.md) : règles sur une vraie base. Le secret, les délais, l'aveu, le vote, la détection sur le site. */
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { dans } from "@/lib/contrat";
import { avecBase } from "./outils-base";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }));

describe("textes du contrat", () => {
  it("écrit le temps restant", () => {
    const t0 = Date.parse("2026-12-17T12:00:00Z");
    expect(dans("2026-12-24T12:00:00Z", t0)).toBe("7 jours");
    expect(dans("2026-12-17T17:30:00Z", t0)).toBe("5 h");
    expect(dans("2026-12-17T12:20:00Z", t0)).toBe("20 min");
  });
});

describe.skipIf(!avecBase)("contrat (base réelle)", async () => {
  const { and, eq, inArray, like, sql } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const { creerSession } = await import("@/server/auth/sessions");
  const comptes = await import("@/server/auth/comptes");
  const service = await import("@/server/contrat/service");
  const tierlist = await import("@/server/tierlist/service");

  const s = randomBytes(3).toString("hex");
  async function compteDeTest(nom: string, figurine?: string) {
    const cree = await comptes.creerCompte({ identifiant: `c${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    await creerSession(cree.donnees.compteId);
    if (figurine) await db().update(schema.compte).set({ figurine }).where(eq(schema.compte.id, cree.donnees.compteId));
    return cree.donnees.compteId;
  }
  const [ana, ben, cleo, dan, eve] = [await compteDeTest("ana", "gorille"), await compteDeTest("ben"), await compteDeTest("cleo"), await compteDeTest("dan"), await compteDeTest("eve")];
  const T0 = new Date(Math.floor(Date.now() / 1000) * 1000);
  const plus = (h: number) => new Date(T0.getTime() + h * 3_600_000);
  /** Son dernier contrat. Un contrat rendu et son remplaçant naissent à la même heure : le remplaçant compte. */
  const sien = async (tueur: string) => (await db().select().from(schema.contrat).where(eq(schema.contrat.tueurId, tueur)).orderBy(schema.contrat.creeLe, sql`${schema.contrat.etat} <> 'annule'`)).at(-1)!;
  /** Force la mission et la cible d'un contrat tiré (le tirage est au hasard dans une base partagée). */
  const viser = (id: string, cible: string, valeurs: Partial<typeof schema.contrat.$inferInsert> = {}) =>
    db()
      .update(schema.contrat)
      .set({ cibleId: cible, sorte: "vraie_vie", regle: null, texte: "Fais-lui dire « Minax ».", ...valeurs })
      .where(eq(schema.contrat.id, id));

  afterAll(async () => {
    const ids = [ana, ben, cleo, dan, eve];
    await db().delete(schema.contrat).where(inArray(schema.contrat.tueurId, ids));
    await db().delete(schema.missionContrat).where(inArray(schema.missionContrat.auteurId, ids));
    await db().delete(schema.tierlist).where(inArray(schema.tierlist.auteurId, ids));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    await fermerBase();
  });

  it("refuse une mission invalide", () => {
    expect(service.schemaMission.safeParse({ texte: "court", cibleId: null, jours: 7 }).success).toBe(false);
    expect(service.schemaMission.safeParse({ texte: "Fais-lui dire bonjour.", cibleId: "pas-un-id" }).success).toBe(false);
    expect(service.schemaMission.safeParse({ texte: "Fais-lui dire bonjour.", cibleId: null, jours: 7 }).success).toBe(true);
  });

  it("la pile ne contient que les contrats des membres, et garde leurs auteurs secrets", async () => {
    const avant = await service.nbMissions();
    const { nbMissions } = await service.ecrire(ana, { texte: `Fais-lui dire « bonjour ${s} » en arrivant.`, cibleId: null, jours: 7 });
    expect(nbMissions).toBe(avant + 1);
    // Le nombre montré à celui qui écrit ne bouge pas quand on le vise.
    await service.ecrire(ben, { texte: `Une mission pour elle, ${s}.`, cibleId: ana, jours: 7 });
    expect((await service.ecrire(ana, { texte: `Encore une, ${s}.`, cibleId: null, jours: 7 })).nbMissions).toBe(nbMissions + 1);
    // Ce qu'ana peut tirer : jamais ce qu'elle a écrit.
    const pourAna = await service.nbMissions(ana);
    for (const [auteur, i] of [[ben, 1], [cleo, 2], [dan, 3], [eve, 4], [ben, 5], [cleo, 6]] as const) {
      await service.ecrire(auteur, { texte: `Fais-lui raconter l'histoire numéro ${i} ${s}.`, cibleId: null, jours: 7 });
    }
    expect(await service.nbMissions(ana)).toBe(pourAna + 6);
    const p = await service.pile();
    expect(p.every((m) => !m.depart)).toBe(true);
    const mienne = p.find((m) => m.texte.includes(`bonjour ${s}`))!;
    expect(mienne).toMatchObject({ depart: false, sorte: "vraie_vie", tirages: 0 });
    expect(Object.keys(mienne)).not.toContain("auteurId");
  });

  it("tire une mission et une cible, jamais soi, un contrat à la fois", async () => {
    await service.demander(ana, T0);
    const c = await sien(ana);
    expect(c.etat).toBe("propose");
    expect(c.cibleId).not.toBe(ana);
    await expect(service.demander(ana, T0)).rejects.toMatchObject({ code: "INVALIDE" });
    // Seul le tueur lit son contrat ; la cible ne voit rien tant qu'il n'y a pas de preuve.
    await viser(c.id, ben);
    expect((await service.page(ana, false, T0)).contrat?.cible.id).toBe(ben);
    const pourBen = await service.page(ben, false, T0);
    expect(pourBen.contrat?.id).not.toBe(c.id);
    expect(pourBen.aReconnaitre).toEqual([]);
  });

  it("vraie vie : preuve, aveu, tueur révélé, tampon", async () => {
    const c = await sien(ana);
    await service.accepter(ana, c.id, T0);
    expect((await sien(ana)).echeance?.toISOString()).toBe(plus(7 * 24).toISOString());
    await expect(service.envoyerPreuve(ben, c.id, { texte: "", fichierId: null }, plus(1))).rejects.toMatchObject({ code: "INTROUVABLE" });
    await service.envoyerPreuve(ana, c.id, { texte: "Dit à 23 h", fichierId: null }, plus(1));
    const [attente] = (await service.page(ben, false, plus(2))).aReconnaitre;
    expect(attente).toMatchObject({ id: c.id, tueur: null, preuveTexte: "Dit à 23 h" });
    // Le widget de la cible la prévient.
    expect((await service.widget(ben, plus(2))).aReconnaitre?.id).toBe(c.id);
    await service.reconnaitre(ben, c.id, true, plus(2));
    expect((await sien(ana)).etat).toBe("rempli");
    const surBen = await service.page(ben, false, plus(3));
    expect(surBen.surMoi[0]).toMatchObject({ etat: "rempli", tueur: { id: ana } });
    expect(surBen.tamponnes).toContain(ben);
    expect(await service.porteLeTampon(ben, plus(3))).toBe(true);
    expect(await service.porteLeTampon(ben, plus(8 * 24))).toBe(false);
    expect((await service.page(cleo, false, plus(3))).fil.some((f) => f.id === c.id && f.aveu)).toBe(true);
  });

  it("vraie vie : la cible nie, la bande vote 24 h à la majorité, sans le tueur ni la cible", async () => {
    await service.demander(ana, plus(4));
    const c = await sien(ana);
    await viser(c.id, ben);
    await service.accepter(ana, c.id, plus(4));
    await service.envoyerPreuve(ana, c.id, { texte: "", fichierId: null }, plus(5));
    await service.reconnaitre(ben, c.id, false, plus(5));
    expect((await sien(ana)).etat).toBe("vote");
    await expect(service.voter(ana, c.id, true, plus(6))).rejects.toMatchObject({ code: "INTERDIT" });
    await expect(service.voter(ben, c.id, false, plus(6))).rejects.toMatchObject({ code: "INTERDIT" });
    const [aTrancher] = (await service.page(cleo, false, plus(6))).aTrancher.filter((a) => a.id === c.id);
    expect(aTrancher.tueur?.id).toBe(ana);
    // Le tueur reste caché pour la cible pendant le vote.
    expect((await service.page(ben, false, plus(6))).aReconnaitre.find((a) => a.id === c.id)?.tueur).toBeNull();
    await service.voter(cleo, c.id, false, plus(6));
    await service.voter(dan, c.id, true, plus(6));
    // Modifiable tant que le vote est ouvert (au moins un votant n'a pas encore voté).
    await service.voter(cleo, c.id, true, plus(7));
    expect((await service.page(dan, false, plus(7))).aTrancher.find((a) => a.id === c.id)?.votes).toEqual({ valide: 2, pasValide: 0 });
    await service.avancer(plus(30));
    expect((await sien(ana)).etat).toBe("rempli");
  });

  it("pas validé : le contrat reprend tant qu'il reste du temps, puis il est raté sans révéler le tueur", async () => {
    await service.demander(ana, plus(40));
    const c = await sien(ana);
    await viser(c.id, ben);
    await service.accepter(ana, c.id, plus(40));
    await service.envoyerPreuve(ana, c.id, { texte: "", fichierId: null }, plus(41));
    // Pas de réponse de la cible en 24 h : la bande tranche d'office.
    await service.avancer(plus(66));
    expect((await sien(ana)).etat).toBe("vote");
    await service.voter(cleo, c.id, false, plus(67));
    await service.avancer(plus(90));
    const repris = await sien(ana);
    expect(repris.etat).toBe("en_cours");
    expect(repris.preuveLe).toBeNull();
    await service.avancer(plus(40 + 7 * 24 + 1));
    expect((await sien(ana)).etat).toBe("rate");
    const rate = (await service.page(ben, false, plus(40 + 7 * 24 + 2))).surMoi.find((x) => x.id === c.id);
    expect(rate).toMatchObject({ etat: "rate", tueur: null });
  });

  it("la cible refuse une mission qui la gêne : le tueur en reçoit une autre, sans être révélé", async () => {
    const t = plus(300);
    await service.demander(ana, t);
    const c = await sien(ana);
    await viser(c.id, ben);
    await service.accepter(ana, c.id, t);
    await service.envoyerPreuve(ana, c.id, { texte: "", fichierId: null }, t);
    await service.refuser(ben, c.id, t);
    const nouveau = await sien(ana);
    expect(nouveau.id).not.toBe(c.id);
    expect(nouveau).toMatchObject({ etat: "propose", remplaceId: c.id });
    expect((await service.page(ana, false, t)).contrat?.remplace).toBe(true);
    expect((await service.page(ben, false, t)).surMoi.some((x) => x.id === c.id)).toBe(false);
  });

  it("sur le site : détecte tout seul une carte placée tout en haut, puis une tierlist créée sur un sujet", async () => {
    const t = plus(400);
    const c = await sien(ana);
    await viser(c.id, cleo, { sorte: "site", regle: { type: "tierlist_place", figurine: "ours", ligne: "haut" }, texte: "Fais-lui mettre {membre} tout en haut d'une tierlist." });
    await service.accepter(ana, c.id, t);
    expect((await service.page(ana, false, t)).contrat?.mission).toBe("Fais-lui mettre l'Ours tout en haut d'une tierlist.");
    const { id } = await tierlist.creer(
      tierlist.schemaTierlist.parse({ titre: `Test ${s}`, lignes: 0, cartes: [{ genre: "bande", figurine: "parrain" }, { genre: "bande", figurine: "ours" }, { genre: "mot", titre: "Tacos" }, { genre: "mot", titre: "Grec" }] }),
      dan,
    );
    const lue = await tierlist.lire(id);
    const ours = lue.cartes.find((x) => x.figurine === "ours")!;
    // La carte en B, puis un autre compte qui la met en S : rien.
    await tierlist.classer(id, cleo, { [ours.id]: 2 }, false);
    await tierlist.classer(id, dan, { [ours.id]: 0 }, false);
    expect((await sien(ana)).etat).toBe("en_cours");
    await tierlist.classer(id, cleo, { [ours.id]: 0 }, false);
    expect((await sien(ana)).etat).toBe("rempli");

    await service.demander(ana, plus(401));
    const c2 = await sien(ana);
    await viser(c2.id, cleo, { sorte: "site", regle: { type: "tierlist_creer", mot: "kebab" }, texte: "Fais-lui créer une tierlist des kebabs." });
    await service.accepter(ana, c2.id, plus(401));
    await tierlist.creer(tierlist.schemaTierlist.parse({ titre: "Les meilleurs Kébabs", lignes: 0, cartes: [{ genre: "mot", titre: "Grec" }, { genre: "mot", titre: "Tacos" }, { genre: "mot", titre: "Durum" }, { genre: "mot", titre: "Assiette" }] }), cleo);
    expect((await db().select({ etat: schema.contrat.etat }).from(schema.contrat).where(eq(schema.contrat.id, c2.id)))[0].etat).toBe("rempli");
    expect((await service.page(cleo, false, plus(402))).tableau.cibles.find((x) => x.personne.id === cleo)?.n).toBe(2);
  });

  it("l'admin retire une mission : plus jamais tirée, ses contrats ouverts sont annulés", async () => {
    await service.demander(dan, plus(500));
    const c = await sien(dan);
    await service.retirerMission(c.missionId!, plus(500));
    expect((await sien(dan)).etat).toBe("annule");
    const [m] = await db()
      .select({ retiree: schema.missionContrat.retireeLe })
      .from(schema.missionContrat)
      .where(and(eq(schema.missionContrat.id, c.missionId!)));
    expect(m.retiree).not.toBeNull();
    expect((await service.pile()).some((x) => x.id === c.missionId)).toBe(false);
    // Remet la mission dans la pile pour les autres tests de la base partagée.
    await db().update(schema.missionContrat).set({ retireeLe: null }).where(eq(schema.missionContrat.id, c.missionId!));
  });

  it("un contrat visé : sa cible est celle choisie, il part en premier avec le délai de son auteur, jamais vers son auteur ni pour soi", async () => {
    await expect(service.ecrire(ben, { texte: "Fais-lui dire bonjour à tout le monde.", cibleId: ben, jours: 7 })).rejects.toMatchObject({ code: "INVALIDE" });
    await service.ecrire(ben, { texte: `Fais-lui chanter le refrain ${s}.`, cibleId: cleo, jours: 3 });
    expect((await service.membresAViser(ben)).map((m) => m.id)).not.toContain(ben);
    const visee = (await service.pile()).find((m) => m.texte.includes(`refrain ${s}`))!;
    expect(visee.pour).toBe(`cleo${s}`);
    await service.demander(dan, plus(600));
    const c = await sien(dan);
    expect(c.missionId).toBe(visee.id);
    expect(c.cibleId).toBe(cleo);
    // Le délai choisi par l'auteur : 3 jours à partir de l'acceptation.
    expect(visee.jours).toBe(3);
    await service.accepter(dan, c.id, plus(601));
    expect((await sien(dan)).echeance!.getTime()).toBe(plus(601 + 72).getTime());
  });

  it("rendre un contrat : une fois, un autre arrive, la cible n'en sait rien", async () => {
    const t = plus(600);
    await db().update(schema.contrat).set({ etat: "annule", resoluLe: t }).where(eq(schema.contrat.tueurId, dan));
    await service.demander(dan, t);
    const c = await sien(dan);
    await viser(c.id, ben);
    // Quelqu'un d'autre ne peut pas le rendre à sa place.
    await expect(service.rendre(cleo, c.id, t)).rejects.toMatchObject({ code: "INVALIDE" });
    await service.accepter(dan, c.id, t);
    await service.rendre(dan, c.id, plus(601));
    const nouveau = await sien(dan);
    expect(nouveau).toMatchObject({ etat: "propose", remplaceId: c.id });
    expect(nouveau.missionId).not.toBe(c.missionId);
    expect((await service.page(ben, false, plus(601))).surMoi.some((x) => x.id === c.id)).toBe(false);
    await expect(service.rendre(dan, nouveau.id, plus(601))).rejects.toMatchObject({ code: "INVALIDE" });
  });

  it("la pastille du menu : la cible doit répondre, puis ceux qui n'ont pas voté", async () => {
    const t = plus(650);
    await db().update(schema.contrat).set({ etat: "annule", resoluLe: t }).where(inArray(schema.contrat.etat, ["propose", "en_cours", "preuve", "vote"]));
    await service.demander(dan, t);
    const c = await sien(dan);
    await viser(c.id, ben);
    await service.accepter(dan, c.id, t);
    expect(await service.appelle(ben)).toBe(false);
    await service.envoyerPreuve(dan, c.id, { texte: "", fichierId: null }, t);
    expect([await service.appelle(ben), await service.appelle(dan), await service.appelle(cleo)]).toEqual([true, false, false]);
    await service.reconnaitre(ben, c.id, false, t);
    expect([await service.appelle(ben), await service.appelle(dan), await service.appelle(cleo)]).toEqual([false, false, true]);
    await service.voter(cleo, c.id, true, t);
    expect(await service.appelle(cleo)).toBe(false);
  });
});

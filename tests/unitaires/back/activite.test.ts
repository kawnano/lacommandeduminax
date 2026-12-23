/** Activité (parties jouées et temps passé) : règles pures, puis écritures sur une vraie base. */
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { MAX_SECONDES_PAR_ENVOI, zoneDe } from "@/lib/activite";
import { jourParis } from "@/lib/jour";
import { avecBase } from "./outils-base";

const cookie = vi.hoisted(() => ({ valeur: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.valeur ? { value: cookie.valeur } : undefined) }),
  headers: async () => new Headers(),
}));

describe("activité : règles", () => {
  it("range chaque adresse dans une partie du site", () => {
    expect(zoneDe("/")).toBe("accueil");
    expect(zoneDe("/jouer/AB12")).toBe("jeux");
    expect(zoneDe("/jeux/course-du-rat")).toBe("jeux");
    expect(zoneDe("/jungles/2026/question/3")).toBe("jungles");
    expect(zoneDe("/bazar")).toBe("bazar");
    expect(zoneDe("/connexion")).toBe("compte");
    expect(zoneDe("/inconnu")).toBe("autre");
  });

  it("classe les scores, ex æquo au même rang", async () => {
    const { rangs } = await import("@/server/activite/service");
    expect(rangs([10, 7, 7, 3])).toEqual([1, 2, 2, 4]);
    expect(rangs([0, 5])).toEqual([2, 1]);
  });

  it("additionne le temps en mémoire sans dépasser la limite par envoi", async () => {
    const { ajouterTemps, _enAttente } = await import("@/server/activite/service");
    const t = new Date("2026-12-18T23:30:00Z"); // déjà le 19 à Paris
    expect(jourParis(t)).toBe("2026-12-19");
    expect(ajouterTemps("c-regles", { accueil: 60, jeux: 60, profil: 5 }, t)).toBe(MAX_SECONDES_PAR_ENVOI);
    expect(_enAttente().get("c-regles|2026-12-19|accueil")).toBe(60);
    expect(_enAttente().get("c-regles|2026-12-19|jeux")).toBe(30);
    expect(_enAttente().has("c-regles|2026-12-19|profil")).toBe(false);
    ajouterTemps("c-regles", { accueil: 15 }, t);
    expect(_enAttente().get("c-regles|2026-12-19|accueil")).toBe(75);
    (_enAttente() as Map<string, number>).clear();
  });
});

describe.skipIf(!avecBase)("activité (base réelle)", async () => {
  const { eq, inArray, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const { creerSession } = await import("@/server/auth/sessions");
  const comptes = await import("@/server/auth/comptes");
  const service = await import("@/server/activite/service");
  const { signalTemps } = await import("@/server/activite/temps");

  const s = randomBytes(3).toString("hex");
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `h${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return { id: cree.donnees.compteId, jeton: await creerSession(cree.donnees.compteId) };
  }
  const [ana, ben] = [await compteDeTest("ana"), await compteDeTest("ben")];
  const parties: string[] = [];

  afterAll(async () => {
    if (parties.length) await db().delete(schema.partie).where(inArray(schema.partie.id, parties));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    vi.unstubAllEnvs();
    await fermerBase();
  });

  it("garde une partie finie et tous ses joueurs, avec ou sans compte", async () => {
    const debut = new Date(Date.now() - 125_000);
    const id = await service.enregistrerPartie({
      jeu: "balance",
      debut,
      reglages: { tours: 2 },
      resultat: { manches: 4 },
      joueurs: [
        { compteId: ana.id, nom: "ana", figurine: "gorille", score: 9, rang: 1, gagnant: true },
        { compteId: null, nom: "Invité", figurine: "base", score: 4, rang: 2, gagnant: false },
      ],
    });
    parties.push(id);
    const [p] = await db().select().from(schema.partie).where(eq(schema.partie.id, id));
    expect(p).toMatchObject({ jeu: "balance", reglages: { tours: 2 }, resultat: { manches: 4 } });
    expect(p.duree).toBeGreaterThanOrEqual(124);
    const joueurs = await db().select().from(schema.partieJoueur).where(eq(schema.partieJoueur.partieId, id)).orderBy(schema.partieJoueur.place);
    expect(joueurs.map((j) => [j.compteId, j.nom, j.score, j.rang, j.gagnant])).toEqual([
      [ana.id, "ana", 9, 1, true],
      [null, "Invité", 4, 2, false],
    ]);
  });

  it("noterPartie n'écrit rien en mode simulation, et ne fait jamais attendre", async () => {
    vi.stubEnv("DONNEES", "");
    const avant = await db().$count(schema.partie);
    expect(service.noterPartie({ jeu: "file", debut: new Date(), joueurs: [] })).toBeUndefined();
    expect(await db().$count(schema.partie)).toBe(avant);
    vi.unstubAllEnvs();
  });

  it("écrit le temps passé d'un coup, et l'ajoute à celui du jour", async () => {
    const jour = jourParis(new Date());
    service.ajouterTemps(ana.id, { accueil: 40, jeux: 20 });
    service.ajouterTemps(ben.id, { jungles: 60 });
    expect(await service.ecrireTemps()).toBe(3);
    service.ajouterTemps(ana.id, { accueil: 30 });
    expect(await service.ecrireTemps()).toBe(1);
    expect(await service.ecrireTemps()).toBe(0);
    const lignes = await db().select().from(schema.tempsPasse).where(inArray(schema.tempsPasse.compteId, [ana.id, ben.id]));
    const vu = Object.fromEntries(lignes.map((l) => [`${l.compteId === ana.id ? "ana" : "ben"}:${l.zone}`, [l.jour, l.secondes]]));
    expect(vu).toEqual({ "ana:accueil": [jour, 70], "ana:jeux": [jour, 20], "ben:jungles": [jour, 60] });
  });

  it("compte tout le temps d'une longue visite, sur un ou deux appareils, mais pas plus qu'il ne s'en écoule", async () => {
    const { noterTemps } = await import("@/server/activite/temps");
    const t = Date.UTC(2027, 0, 1, 8);
    // Quatre heures, un envoi par minute, avec un peu de retard de temps en temps.
    let somme = 0;
    for (let i = 1; i <= 240; i++) somme += noterTemps("c-long", { jeux: 60 }, t + i * 60_000 + (i % 7) * 500);
    expect(somme).toBe(240 * 60);
    // Deux appareils en même temps : le temps qui passe, plus trois minutes d'avance au départ.
    let deux = 0;
    for (let i = 1; i <= 60; i++) for (const d of [0, 20_000]) deux += noterTemps("c-deux", { jeux: 60 }, t + i * 60_000 + d);
    expect(deux).toBeGreaterThanOrEqual(3600);
    expect(deux).toBeLessThanOrEqual(3600 + 180);
    (service._enAttente() as Map<string, number>).clear();
  });

  it("un compte supprimé entre-temps n'empêche pas d'écrire celui des autres", async () => {
    const eve = await compteDeTest("eve");
    service.ajouterTemps(eve.id, { profil: 10 });
    service.ajouterTemps(ben.id, { profil: 10 });
    await db().delete(schema.compte).where(eq(schema.compte.id, eve.id));
    expect(await service.ecrireTemps()).toBe(1);
    expect(service._enAttente().size).toBe(0);
  });

  it("le signal de présence ne compte que les comptes, et seulement les parties du site connues", async () => {
    vi.stubEnv("DONNEES", "base");
    cookie.valeur = undefined;
    expect(await signalTemps({ zones: { accueil: 30 } })).toEqual({ suivre: false });
    expect(service._enAttente().size).toBe(0);

    cookie.valeur = ben.jeton;
    expect(await signalTemps({ zones: { tierlist: 30, "../../x": 20 } })).toEqual({ suivre: true });
    expect([...service._enAttente().keys()].map((k) => k.split("|")[2])).toEqual(["tierlist"]);
    // Trop de secondes d'un coup ou un format inconnu : rien n'est compté.
    expect(await signalTemps({ zones: { tierlist: 5000 } })).toEqual({ suivre: true });
    expect(await signalTemps("n'importe quoi")).toEqual({ suivre: true });
    expect([...service._enAttente().values()]).toEqual([30]);
    await service.ecrireTemps();
    cookie.valeur = undefined;
  });

  it("une partie garde ses joueurs quand un compte disparaît (le nom reste, le lien au compte part)", async () => {
    const dan = await compteDeTest("dan");
    const id = await service.enregistrerPartie({ jeu: "course", debut: new Date(Date.now() - 30_000), joueurs: [{ compteId: dan.id, nom: "dan", score: 1200 }] });
    parties.push(id);
    await db().delete(schema.compte).where(eq(schema.compte.id, dan.id));
    const [j] = await db().select().from(schema.partieJoueur).where(eq(schema.partieJoueur.partieId, id));
    expect(j).toMatchObject({ compteId: null, nom: "dan", score: 1200 });
  });
});

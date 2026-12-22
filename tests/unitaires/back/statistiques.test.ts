/** Mes statistiques : ce que chaque jeu compte (docs/design/statistiques/README.md), lu dans l'historique d'une vraie base. */
import { randomBytes } from "node:crypto";
import { eq, inArray, like } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";
import { ZONES } from "@/lib/activite";
import { chiffreRecord, chiffreTemps, enNombre, JEUX_COMPTES, jourCourt, LIEUX } from "@/lib/statistiques";
import { avecBase } from "./outils-base";

describe("statistiques : textes", () => {
  it("le temps se lit d'un coup d'œil", () => {
    const lire = (s: number) => Object.values(chiffreTemps(s)).join(" ");
    expect([0, 20, 60 * 42, 3600 * 3, 3600 * 3 + 60 * 5, 3600 * 19 + 60 * 59].map(lire)).toEqual(["0 min", "1 min", "42 min", "3 h", "3 h 05", "19 h"]);
  });

  it("les records portent leur unité", () => {
    expect(chiffreRecord("course", 3240)).toEqual({ n: enNombre(3240), unite: "€" });
    expect(enNombre(3240)).toBe("3\u00a0240");
    expect(chiffreRecord("etage", 1).unite).toBe("er");
    expect(chiffreRecord("etage", 11)).toEqual({ n: "11", unite: "e" });
    expect(chiffreRecord("nain", 4)).toEqual({ n: "4/5", unite: "" });
  });

  it("l'année ne s'écrit que si elle a changé", () => {
    expect(jourCourt("2026-12-18", new Date("2026-12-22"))).toBe("18 déc.");
    expect(jourCourt("2026-12-18", new Date("2027-02-01"))).toBe("18 déc. 2026");
  });

  it("chaque partie du site a son lieu", () => {
    for (const z of ZONES) expect(LIEUX[z], z).toBeTruthy();
  });
});

describe.skipIf(!avecBase)("statistiques : base", async () => {
  const { db, fermerBase } = await import("@/server/db");
  const schema = await import("../../../db/schema");
  const comptes = await import("@/server/auth/comptes");
  const { enregistrerPartie, JEUX } = await import("@/server/activite/service");
  const { statistiques } = await import("@/server/progression/statistiques");
  vi.stubEnv("DONNEES", "base");

  const s = randomBytes(3).toString("hex");
  const parties: string[] = [];
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `s${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return cree.donnees.compteId;
  }
  type J = { compteId: string | null; rang?: number; gagnant?: boolean | null };
  async function jouer(jeu: (typeof JEUX)[number], joueurs: J[], resultat: Record<string, unknown> = {}, duree = 60, jour = "2026-12-20") {
    const debut = new Date(`${jour}T12:00:00Z`);
    parties.push(await enregistrerPartie({ jeu, debut, fin: new Date(debut.getTime() + duree * 1000), resultat, joueurs: joueurs.map((j) => ({ nom: "x", ...j })) }));
  }

  afterAll(async () => {
    if (parties.length) await db().delete(schema.partie).where(inArray(schema.partie.id, parties));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    vi.unstubAllEnvs();
    await fermerBase();
  });

  it("un compte neuf : tout à zéro, chaque jeu est là", async () => {
    const r = (await statistiques(await compteDeTest("neuf")))!;
    expect(r.parties.map((p) => p.jeu).sort()).toEqual([...JEUX_COMPTES].sort());
    expect(r.parties.every((p) => p.n === 0)).toBe(true);
    expect(r).toMatchObject({ gagnables: 0, temps: [], depuis: { parties: null, temps: null } });
    expect(r.records.every((x) => x.valeur === null)).toBe(true);
  });

  it("tous les jeux de l'historique sont comptés", () => {
    for (const j of JEUX) expect(JEUX_COMPTES as readonly string[]).toContain(j);
  });

  it("compte les siennes, sans les parties trop courtes, et une égalité n'est pas une victoire", async () => {
    const [moi, autre] = [await compteDeTest("moi"), await compteDeTest("autre")];
    await jouer("nain", [{ compteId: moi, rang: 1, gagnant: true }, { compteId: autre, rang: 2, gagnant: false }], { justesParJoueur: [4, 5] }, 60, "2026-12-19");
    await jouer("nain", [{ compteId: autre, rang: 1, gagnant: true }, { compteId: moi, rang: 1, gagnant: true }], { justesParJoueur: [2, 3] });
    await jouer("lucarne", [{ compteId: moi, rang: 1, gagnant: true }]);
    await jouer("lucarne", [{ compteId: moi, rang: 1, gagnant: true }], {}, 5);
    // En équipe, tout le monde a gagné : ce n'est pas une égalité.
    await jouer("etage", [{ compteId: moi, rang: 1, gagnant: true }, { compteId: autre, rang: 1, gagnant: true }], { etage: 9 });
    await jouer("etage", [{ compteId: moi, rang: 1, gagnant: false }], { etage: 9 }, 60, "2026-12-21");
    await jouer("file", [{ compteId: moi, gagnant: null }]);
    await jouer("course", [{ compteId: moi }]);

    const r = (await statistiques(moi))!;
    const n = Object.fromEntries(r.parties.map((p) => [p.jeu, p.n]));
    expect(n).toEqual({ nain: 2, lucarne: 1, poids: 0, bal: 0, etage: 2, file: 1, course: 1, balance: 0, plus: 0, neuf: 0, tour: 0, contrat: 0 });
    const v = Object.fromEntries(r.victoires.map((p) => [p.jeu, [p.n, p.joue]]));
    expect(v).toEqual({ nain: [1, true], lucarne: [1, true], poids: [0, false], bal: [0, false], etage: [1, true], file: [0, true], balance: [0, false], contrat: [0, false] });
    expect(r.gagnables).toBe(6);
    expect(r.depuis.parties).toBe("2026-12-19");
    // Le record garde la première fois qu'il a été atteint, et chacun a ses propres bonnes réponses.
    const record = (jeu: string) => r.records.find((x) => x.jeu === jeu)!;
    expect(record("etage")).toMatchObject({ valeur: 9, le: "2026-12-20T12:01:00.000Z" });
    expect(record("nain").valeur).toBe(4);
    expect((await statistiques(autre))!.records.find((x) => x.jeu === "nain")!.valeur).toBe(5);
  });

  it("les records gardés par les jeux, le dernier battu d'abord", async () => {
    const moi = await compteDeTest("record");
    await db().insert(schema.scoreCourse).values({ compteId: moi, magot: 3240, billets: 10, duree: 90, faitLe: new Date("2026-12-19T10:00:00Z") });
    await db().insert(schema.scorePlus).values({ compteId: moi, kilos: 285, bonnes: 9, sujet: "films", faitLe: new Date("2026-12-21T10:00:00Z") });
    await db().insert(schema.scoreLucarne).values({ compteId: moi, points: 1340, tour: 4, figurine: "nain", faitLe: new Date("2026-12-20T10:00:00Z") });
    await db().insert(schema.scoreNeufVies).values({ compteId: moi, hauteur: 87, sardines: 31, duree: 70, faitLe: new Date("2026-12-18T10:00:00Z") });
    expect((await statistiques(moi))!.records.map((r) => [r.jeu, r.valeur])).toEqual([["plus", 285], ["lucarne", 1340], ["course", 3240], ["neuf", 87], ["tour", null], ["etage", null], ["nain", null]]);
  });

  it("un contrat compte une fois jugé, pour celui qui l'avait", async () => {
    const [moi, cible] = [await compteDeTest("tueur"), await compteDeTest("cible")];
    const c = { tueurId: moi, cibleId: cible, texte: "Fais-lui dire un mot", sorte: "vraie_vie" as const };
    await db().insert(schema.contrat).values([{ ...c, etat: "rempli" }, { ...c, etat: "rate" }, { ...c, etat: "annule" }, { ...c, etat: "en_cours" }]);
    const r = (await statistiques(moi))!;
    expect(r.parties[0]).toEqual({ jeu: "contrat", n: 2 });
    expect(r.victoires[0]).toEqual({ jeu: "contrat", n: 1, joue: true });
    expect((await statistiques(cible))!.parties.every((p) => p.n === 0)).toBe(true);
  });

  it("le temps est regroupé par lieu, le reste à la fin", async () => {
    const moi = await compteDeTest("temps");
    const t = (zone: string, secondes: number, jour = "2026-12-20") => ({ compteId: moi, zone, secondes, jour });
    await db().insert(schema.tempsPasse).values([t("jeux", 100), t("jeux", 50, "2026-12-19"), t("jungles", 60), t("recap", 200), t("bazar", 30), t("autre", 900), t("admin", 5)]);
    const r = (await statistiques(moi))!;
    expect(r.temps).toEqual([{ lieu: "jungles", secondes: 260 }, { lieu: "jeux", secondes: 150 }, { lieu: "bazar", secondes: 30 }, { lieu: "reste", secondes: 905 }]);
    expect(r.depuis.temps).toBe("2026-12-19");
    await db().delete(schema.tempsPasse).where(eq(schema.tempsPasse.compteId, moi));
  });
});

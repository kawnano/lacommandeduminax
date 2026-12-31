/** Les questions des quiz (src/server/salons/questions/) : la réserve, le tirage, et ce que chacun a déjà vu. */
import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { QUESTIONS } from "@/server/salons/questions";
import { choisir, type Demande } from "@/server/salons/questions/tirage";
import { THEMES_QUESTIONS, type Question } from "@/server/salons/questions/types";
import { MAX_JOUEURS_RETENUS, _oublier, brancherEcriture, dejaRepris, noterVue, reprendre, vuesDe } from "@/server/salons/questions/vues";
import { avecBase } from "./outils-base";
import { paquetDeTest } from "./questions-de-test";

const demande = (d: Partial<Demande> = {}): Demande => ({ niveau: 1, vues: [], posees: new Set(), themes: [], hasard: (n) => Math.floor(Math.random() * n), ...d });

describe("la réserve", () => {
  it("a de quoi jouer longtemps à chaque niveau, avec tous les thèmes", () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(700);
    for (const niveau of [1, 2, 3] as const) {
      const duNiveau = QUESTIONS.filter((q) => q.niveau === niveau);
      expect(duNiveau.length).toBeGreaterThanOrEqual(150);
      for (const theme of THEMES_QUESTIONS) expect(duNiveau.filter((q) => q.theme === theme).length, `${theme} ${niveau}`).toBeGreaterThanOrEqual(10);
    }
  });
  it("n'a ni doublon, ni choix en double, ni texte trop long, ni caractère absent de nos polices", () => {
    expect(new Set(QUESTIONS.map((q) => q.texte)).size).toBe(QUESTIONS.length);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) {
      const choix = [q.bonne, ...q.faux];
      expect(new Set(choix.map((c) => c.toLowerCase())).size, q.texte).toBe(4);
      expect(q.texte.length, q.texte).toBeLessThanOrEqual(80);
      for (const c of choix) expect(c.length, `${q.texte} ${c}`).toBeLessThanOrEqual(30);
      expect([q.texte, ...choix].join(""), q.texte).toMatch(/^[\u0020-\u00ffŒœ…]+$/);
    }
  });
});

describe("le tirage", () => {
  const paquet = paquetDeTest(1, 12);
  const jamais = new Map<string, number>();

  it("pose d'abord ce que personne n'a vu, même si un seul des joueurs l'a vu", () => {
    const vu = (ids: Question[]) => new Map(ids.map((q, i) => [q.id, i]));
    for (let i = 0; i < 30; i++) expect(choisir(paquet, demande({ vues: [vu(paquet.slice(0, 6)), vu(paquet.slice(6, 11))] }))).toBe(paquet[11]);
  });
  it("tout est vu : les plus anciennes reviennent, jamais les dernières", () => {
    const vues = new Map(paquet.map((q, i) => [q.id, 1000 + i]));
    for (let i = 0; i < 30; i++) expect(paquet.slice(0, 10)).toContain(choisir(paquet, demande({ vues: [vues] })));
  });
  it("change de thème tant qu'il peut, ne repose rien dans la partie, et le dit quand il n'y a plus rien", () => {
    for (let i = 0; i < 30; i++) expect(choisir(paquet, demande({ vues: [jamais], themes: ["geographie", "histoire"] }))!.theme).not.toMatch(/geographie|histoire/);
    expect(choisir(paquet, demande({ themes: [...THEMES_QUESTIONS] }))).not.toBeNull();
    expect(choisir(paquet, demande({ posees: new Set(paquet.map((q) => q.id)) }))).toBeNull();
    expect(choisir(paquet, demande({ niveau: 2 }))).toBeNull();
  });
  it("un thème plus fourni ne prend pas toute la place", () => {
    const gros = Array.from({ length: 50 }, (_, i) => ({ ...paquet[0], id: `gros-${i}` }));
    let n = 0;
    for (let i = 0; i < 1000; i++) if (choisir([...gros, paquet[1]], demande())!.theme === paquet[1].theme) n += 1;
    expect(n).toBeGreaterThan(350);
  });
});

describe("ce que chacun a vu", () => {
  beforeEach(() => _oublier());
  const membre = (compteId: string) => ({ compteId, jeton: "appareil" });

  it("retient un membre par son compte, un visiteur par son appareil, et n'écrit que les membres", () => {
    const ecrits: string[][] = [];
    brancherEcriture((comptes) => ecrits.push(comptes));
    noterVue([membre("a"), { compteId: null, jeton: "visiteur" }], "q1", 5);
    noterVue([{ compteId: null, jeton: "visiteur" }], "q2", 6);
    expect(vuesDe({ compteId: "a", jeton: "autre appareil" }).get("q1")).toBe(5);
    expect([...vuesDe({ compteId: null, jeton: "visiteur" }).keys()]).toEqual(["q1", "q2"]);
    expect(vuesDe({ compteId: null, jeton: "appareil" }).size).toBe(0);
    expect(ecrits).toEqual([["a"]]);
  });
  it("oublie les plus anciens joueurs quand il y en a trop, et les relira", () => {
    reprendre("a", [{ question: "q1", vueLe: new Date(1) }]);
    expect(dejaRepris("a")).toBe(true);
    for (let i = 0; i < MAX_JOUEURS_RETENUS; i++) noterVue([{ compteId: null, jeton: `v${i}` }], "q1");
    expect(dejaRepris("a")).toBe(false);
  });
});

describe.skipIf(!avecBase)("ce que chaque membre a vu (base réelle)", async () => {
  vi.stubEnv("DONNEES", "base");
  const { eq } = await import("drizzle-orm");
  const { compte, questionVue } = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const comptes = await import("@/server/auth/comptes");
  const base = await import("@/server/salons/questions/base");
  afterAll(async () => {
    vi.unstubAllEnvs();
    await fermerBase();
  });

  it("garde la dernière date, relit après un redémarrage, et s'efface avec le compte", async () => {
    const s = randomBytes(3).toString("hex");
    const cree = await comptes.creerCompte({ identifiant: `quiz${s}`, nomAffiche: `quiz${s}` });
    if (!cree.ok) throw new Error(cree.message);
    const id = cree.donnees.compteId;
    const [q1, q2] = QUESTIONS;
    await base.garderVue([id], q1.id, new Date(1000));
    await base.garderVue([id], q1.id, new Date(2000));
    await base.garderVue([id], q2.id, new Date(3000));
    _oublier();
    await base.chargerVues(id);
    expect(Object.fromEntries(vuesDe({ compteId: id, jeton: "x" }))).toEqual({ [q1.id]: 2000, [q2.id]: 3000 });
    await db().delete(compte).where(eq(compte.id, id));
    expect(await db().select().from(questionVue).where(eq(questionVue.compteId, id))).toEqual([]);
  });
});

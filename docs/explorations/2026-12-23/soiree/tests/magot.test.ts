import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { IDS as FIGURINES } from "@/lib/poids-lourd/regles";
import { AMENDE, BOURSE, resoudre, TICS, type Jeu } from "../src/magot/regles";
import { PAROLES } from "../src/magot/paroles";
import { creerSoiree } from "../src/moteur";
import { memoireVide } from "../src/textes";
import type { VueManette } from "../src/commun";

const graine = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Une soirée au début du magot : `vrais` joueurs avec un téléphone, le reste en joueurs fictifs. */
function monter(s: number, vrais: number, robots: number) {
  let h = 1_000;
  const tel = new Map<string, VueManette>();
  const p = creerSoiree({ code: "MINX", hasard: graine(s), memoire: memoireVide(), envoyerEcran: () => {}, envoyer: (id, m) => void (typeof m !== "string" && tel.set(id, m as VueManette)) });
  const ids = Array.from({ length: vrais }, (_, i) => p.rejoindre(`j${i}`, `Ami ${i}`, FIGURINES[i % FIGURINES.length]));
  for (const id of ids) p.connecter(id, true, h);
  p.robots(robots);
  p.geste(ids[0], { type: "regler", reglages: { nombre: 3, epreuves: ["magot"], surprises: false } });
  p.geste(ids[0], { type: "lancer" });
  const magot = () => { const j = p.vueEcran().jeu; return j?.id === "magot" ? j : null; };
  const jusqua = (quand: () => boolean, chaque?: () => void) => {
    for (let k = 0; k < 20_000 && !quand(); k++) {
      p.battre((h += 40));
      chaque?.();
    }
    expect(quand()).toBe(true);
  };
  jusqua(() => !!magot() && p.phase === "jeu");
  return { p, ids, tel, magot, jusqua, heure: () => h };
}
const jeu = (id: string, fait: Jeu["fait"], dit: Jeu["dit"], accuse: string | null = null, or = BOURSE): Jeu => ({ id, or, fait, dit, accuse });

describe("les règles du magot", () => {
  it("un seul voleur que personne ne désigne prend tout", () => {
    const r = resoudre(40, [jeu("a", "voler", "partager"), jeu("b", "partager", "partager"), jeu("c", "partager", "partager")]);
    expect(r).toMatchObject({ issue: "vol", voleurs: ["a"], menteurs: ["a"], pris: [] });
    expect(r.gains.a).toBe(40);
    expect(r.gains.b ?? 0).toBe(0);
  });
  it("un voleur désigné perd de l'or, son accusateur en gagne, et les honnêtes partagent", () => {
    const r = resoudre(40, [jeu("a", "voler", "partager"), jeu("b", "partager", "partager", "a"), jeu("c", "partager", "partager")]);
    expect(r).toMatchObject({ issue: "partage", pris: ["a"] });
    expect(r.gains.a).toBe(-AMENDE);
    expect(r.gains.b).toBe(20 + AMENDE);
    expect(r.gains.c).toBe(20);
  });
  it("deux voleurs se battent et n'ont rien ; une accusation pour rien se paie", () => {
    const r = resoudre(40, [jeu("a", "voler", "partager"), jeu("b", "voler", "voler"), jeu("c", "partager", "partager"), jeu("d", "partager", "partager", "c")]);
    expect(r).toMatchObject({ issue: "bagarre", menteurs: ["a"], trompes: [["d", "c"]] });
    expect(r.gains.a ?? 0).toBe(0);
    expect(r.gains.c! - r.gains.d!).toBe(2 * AMENDE);
  });
  it("si tout le monde partage et que personne n'accuse, le coffre double", () => {
    const l = ["a", "b", "c", "d"].map((id) => jeu(id, "partager", "partager"));
    expect(resoudre(40, l)).toMatchObject({ issue: "soude", gains: { a: 20, b: 20, c: 20, d: 20 } });
  });
  it("personne ne finit avec une bourse négative", () => {
    const h = graine(3);
    for (let k = 0; k < 4000; k++) {
      const ids = Array.from({ length: 2 + Math.floor(h() * 11) }, (_, i) => `j${i}`);
      const l = ids.map((id) => jeu(id, h() < 0.4 ? "voler" : "partager", h() < 0.8 ? "partager" : "voler", h() < 0.6 ? (ids.filter((x) => x !== id)[Math.floor(h() * (ids.length - 1))] ?? null) : null, Math.floor(h() * 25)));
      const r = resoudre(50, l);
      for (const x of l) expect(x.or + (r.gains[x.id] ?? 0)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("le magot en soirée", () => {
  it("ne dit à personne qui vole avant la lumière", () => {
    for (let s = 1; s <= 6; s++) {
      const m = monter(s, 2, 5);
      const [a, b] = m.ids;
      m.p.geste(a, { type: "magot", fait: "voler", dit: "partager" });
      m.jusqua(() => m.magot()?.etape === "lumiere", () => {
        const j = m.magot();
        if (!j || j.etape === "lumiere") return;
        expect(j.resultat).toBeNull();
        // Le téléphone de l'autre ne reçoit que son propre choix.
        const autre = m.tel.get(b);
        if (autre) expect(JSON.stringify({ ...autre, prive: null })).not.toContain('"fait"');
      });
      expect(m.magot()!.resultat!.voleurs).toContain(a);
    }
  });
  it("un choix ne se change plus, on ne se désigne pas soi-même", () => {
    const m = monter(9, 2, 4);
    const [a] = m.ids;
    m.p.geste(a, { type: "magot", fait: "partager", dit: "partager" });
    m.p.geste(a, { type: "magot", fait: "voler", dit: "partager" });
    m.jusqua(() => m.magot()?.etape === "doute");
    m.p.geste(a, { type: "designer", qui: a });
    m.p.geste(a, { type: "designer", qui: "personne d'ici" });
    m.jusqua(() => m.magot()?.etape === "lumiere");
    expect(m.magot()!.resultat!.voleurs).not.toContain(a);
    expect(m.magot()!.resultat!.accuse[a] ?? null).toBeNull();
  });
  for (const n of [2, 3, 6, 9, 12])
    it(`à ${n}, dure deux minutes au plus, même si personne ne répond`, () => {
      const m = monter(n, n, 0);
      const debut = m.heure();
      const etapes = new Set<string>();
      m.jusqua(() => m.p.phase !== "jeu", () => { const j = m.magot(); if (j) etapes.add(j.etape); });
      expect(m.heure() - debut).toBeLessThanOrEqual(120_000);
      expect(etapes).toContain("planche");
      expect(etapes).toContain("capitaine");
    });
  it("la soirée continue quand quelqu'un s'en va au milieu", () => {
    const m = monter(4, 3, 3);
    m.jusqua(() => m.magot()?.etape === "parole");
    m.p.connecter(m.ids[1], false, m.heure());
    m.jusqua(() => m.p.phase !== "jeu");
  });
});

it("chaque figurine a son tic, ses promesses et ses images", () => {
  for (const f of FIGURINES) {
    expect(TICS[f], f).toBeDefined();
    expect(PAROLES[f].partager.length, f).toBeGreaterThanOrEqual(3);
    expect(PAROLES[f].voler.length, f).toBeGreaterThanOrEqual(3);
  }
  for (const i of ["affiches/magot", "dessins/partager", "dessins/voler", "plat/ciel", "plat/pont", "plat/plancher", "plat/bateau"]) expect(existsSync(join(import.meta.dirname, `../fichiers/${i}.webp`)), i).toBe(true);
});

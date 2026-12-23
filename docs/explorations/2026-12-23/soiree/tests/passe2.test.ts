import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { IDS as FIGURINES } from "@/lib/poids-lourd/regles";
import { butinA, POSES, type IdEpreuve, type ImageJet } from "../src/commun";
import { creerSoiree, type Message } from "../src/moteur";
import { memoireVide, REPLIQUES, type Memoire } from "../src/textes";

const graine = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function monter(s: number, { figurine = "ours", robots = 7, memoire = memoireVide(), epreuves }: { figurine?: string; robots?: number; memoire?: Memoire; epreuves?: IdEpreuve[] } = {}) {
  const ecran: Message[] = [];
  let h = 1_000;
  const p = creerSoiree({ code: "MINX", hasard: graine(s), memoire, envoyerEcran: (m) => ecran.push(m), envoyer: () => {} });
  const moi = p.rejoindre("moi", "Moi", figurine);
  p.connecter(moi, true, h);
  p.robots(robots);
  if (epreuves) p.geste(moi, { type: "regler", reglages: { nombre: 3, epreuves, surprises: false } });
  p.geste(moi, { type: "lancer" });
  const jusqua = (quand: () => boolean, chaque?: () => void, pas = 40) => {
    for (let k = 0; k < 60_000 && !quand(); k++) {
      p.battre((h += pas));
      chaque?.();
    }
    expect(quand()).toBe(true);
  };
  const coffre = () => { const j = p.vueEcran().jeu; return j?.id === "coffre" ? j : null; };
  const jets = () => ecran.filter((m): m is string => typeof m === "string" && m.startsWith('{"k":"j"')).map((m) => JSON.parse(m) as ImageJet);
  return { p, moi, ecran, jusqua, coffre, jets, heure: () => h };
}

describe("le coffre", () => {
  it("qui sort garde le montant affiché, qui reste à l'alarme n'a rien", () => {
    let pris = 0;
    let sortis = 0;
    for (let s = 1; s <= 12; s++) {
      const m = monter(s, { epreuves: ["coffre"] });
      m.jusqua(() => m.coffre()?.etape === "monte");
      m.jusqua(() => m.coffre()?.etape !== "monte" || m.coffre()!.depuis >= 4000);
      const vue = m.coffre()!;
      if (vue.etape === "monte") {
        m.p.geste(m.moi, { type: "sortir" });
        m.p.geste(m.moi, { type: "sortir" });
        expect(m.coffre()!.sortis.filter(([id]) => id === m.moi)).toEqual([[m.moi, butinA(vue.depuis)]]);
        sortis++;
      }
      m.jusqua(() => m.coffre()?.etape === "fini");
      const fin = m.coffre()!;
      for (const id of fin.coinces) expect(fin.gains![id]).toBeUndefined();
      expect(fin.sortis.length + fin.coinces.length).toBe(8);
      pris += fin.coinces.length;
    }
    expect(pris).toBeGreaterThan(5);
    expect(sortis).toBeGreaterThan(5);
  });
  it("rester n'est ni toujours gagnant ni toujours perdant : la meilleure limite est au milieu", () => {
    const moyenne = (s: number) => butinA(s * 1000) * Math.min(1, (13 - s) / 10);
    const l = [3, 5, 7, 9, 11, 12.5].map(moyenne);
    expect(l.indexOf(Math.max(...l))).toBeGreaterThan(0);
    expect(l.indexOf(Math.max(...l))).toBeLessThan(4);
  });
});

describe("les tomates et les fleurs", () => {
  it("volent entre les épreuves, au rythme d'un doigt, jamais pendant une épreuve ni sur soi", () => {
    const m = monter(3, { epreuves: ["quiz"] });
    const autre = m.p.vueEcran().joueurs.find((j) => j.id !== m.moi)!.id;
    const lancer = (id: string) => m.p.geste(m.moi, { type: "jeter", quoi: "tomate", id });
    m.p.battre(m.heure() + 40);
    for (let k = 0; k < 20; k++) lancer(autre);
    expect(m.jets()).toHaveLength(1);
    m.jusqua(() => m.p.phase === "regle");
    lancer(m.moi);
    lancer("personne");
    expect(m.jets()).toHaveLength(1);
    lancer("ia");
    expect(m.jets().at(-1)).toMatchObject({ de: m.moi, vers: "ia" });
    m.jusqua(() => m.p.phase === "jeu");
    const n = m.jets().length;
    m.jusqua(() => m.p.phase !== "jeu", () => m.p.phase === "jeu" && lancer(autre));
    expect(m.jets()).toHaveLength(n);
  });
});

describe("le sifflet", () => {
  it("retourne le contrôleur, seulement pour qui est arrivé, et pas en rafale", () => {
    let essais = 0;
    for (let s = 1; s <= 25 && essais < 3; s++) {
      const m = monter(s, { epreuves: ["controle"], robots: 5 });
      m.jusqua(() => m.p.phase === "jeu");
      m.p.geste(m.moi, { type: "siffler" });
      let n = 0;
      let tenu = false;
      const etat = () => { const i = m.ecran.findLast((x): x is string => typeof x === "string" && x.startsWith('{"k":"c"')); return i ? (JSON.parse(i) as { c: number }).c : 0; };
      const prive = () => { const p = m.p.vueDe(m.moi)?.prive; return p?.id === "controle" ? p : null; };
      m.jusqua(() => prive()?.etat === "arrive" || m.p.phase !== "jeu", () => { const veut = etat() === 0; if (veut !== tenu) m.p.geste(m.moi, { type: "avancer", tenu: (tenu = veut), n: ++n }); });
      if (m.p.phase !== "jeu") continue;
      m.jusqua(() => { if (m.p.phase !== "jeu") return true; m.p.geste(m.moi, { type: "siffler" }); return (prive()?.siffle ?? 0) > 0; });
      if (m.p.phase !== "jeu") continue;
      essais++;
      m.jusqua(() => m.p.phase !== "jeu" || etat() === 1);
    }
    expect(essais).toBeGreaterThan(0);
  });
});

it("cinq soirées de suite ne se ressemblent pas", () => {
  const memoire = memoireVide();
  const ouvertures: string[] = [];
  const finales: string[] = [];
  const surprises: string[][] = [];
  const questions: string[] = [];
  let dites = 0;
  let redites = 0;
  for (let s = 1; s <= 5; s++) {
    // La mémoire passe par du JSON, comme si le serveur ou le navigateur l'avait rangée.
    const m = monter(s * 17, { memoire: Object.assign(memoire, JSON.parse(JSON.stringify(memoire)) as Memoire) });
    const phrases = new Map<number, string>();
    const vues = new Set<string>();
    const coups: string[] = [];
    let numero = 0;
    m.jusqua(() => m.p.phase === "souvenir", () => {
      const v = m.p.vueEcran();
      if (v.parole) phrases.set(v.parole.n, v.parole.texte);
      if (v.numero !== numero && v.epreuve) {
        numero = v.numero;
        if (numero === 1) ouvertures.push(v.epreuve);
        if (numero === 4) finales.push(v.epreuve);
      }
      if (v.surprise && coups.at(-1) !== v.surprise.id) coups.push(v.surprise.id);
      if (v.jeu && (v.jeu.id === "quiz" || v.jeu.id === "qui")) vues.add(v.jeu.question);
    });
    surprises.push(coups);
    questions.push(...vues);
    dites += phrases.size;
    redites += phrases.size - new Set(phrases.values()).size;
  }
  if (process.env.VOIR) console.log({ ouvertures, finales, surprises, dites, redites, questions: questions.length });
  for (const l of [ouvertures, finales]) l.forEach((e, i) => i && expect(e).not.toBe(l[i - 1]));
  surprises.forEach((l, i) => i && l.forEach((x) => expect(surprises[i - 1]).not.toContain(x)));
  expect(new Set(questions).size).toBe(questions.length);
  expect(redites / dites).toBeLessThan(0.03);
});

describe("les neuf figurines", () => {
  const racine = join(import.meta.dirname, "../../../../..");
  for (const figurine of FIGURINES)
    it(`${figurine} joue les six épreuves jusqu'à la photo`, () => {
      const m = monter(FIGURINES.indexOf(figurine) + 40, { figurine, robots: 8 });
      // Neuf joueurs, neuf figurines différentes : personne ne manque sur scène.
      expect(new Set(m.p.vueEcran().joueurs.map((j) => j.figurine)).size).toBe(9);
      const ring = new Set<string>();
      m.jusqua(() => m.p.phase === "souvenir", () => { const j = m.p.vueEcran().jeu; if (j?.id === "poids") ring.add(j.ring.find((x) => x.id === m.moi)!.perso); });
      if (ring.size) expect([...ring]).toEqual([figurine]);
      expect(m.p.vueEcran().joueurs.find((j) => j.id === m.moi)).toMatchObject({ figurine });
      for (const f of [`public/bande/visages/${figurine}.corps`, `public/bande/entiere/${figurine}.webp`, `public/bande/portraits/${figurine}-256.webp`]) expect(existsSync(join(racine, f)), f).toBe(true);
      for (const p of POSES) expect(existsSync(join(import.meta.dirname, `../fichiers/tetes/${figurine}-${p.id}.webp`)), p.id).toBe(true);
    });
});

it("L'IA ne dit jamais « il » ni « elle » d'un joueur, ne laisse pas de trou, et n'écrit pas d'émoji", () => {
  for (const [moment, l] of Object.entries(REPLIQUES)) {
    expect(l.length, moment).toBeGreaterThanOrEqual(3);
    for (const x of l) {
      expect(x, x).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(x.length, x).toBeLessThan(84);
      if (x.includes("{a}")) expect(x, x).not.toMatch(/(?<!-t-|-t'|pourrait-)\b(il|elle) (a|va|est|sourit|gagne|fait)\b/i);
    }
  }
});

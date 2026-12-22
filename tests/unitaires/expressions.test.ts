import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import phrases from "@/components/accueil/phrases.json";
import { caler, contour, visageDe } from "@/components/atelier/visage";
import { CADRAGE_CORPS, creerVisage3d, creerVisage3dDoucement } from "@/components/figurines/visage3d";
import { deballer } from "@/components/site/tetes3d";
import { APPARENCE_NEUTRE, FORMES, reglages } from "@/lib/atelier";
import { creerJeu, etatDe, EXPRESSIONS, NOMS_EXPRESSIONS, TAILLE_TRAITS, traits } from "@/lib/expressions";
import { VISAGES } from "@/lib/visages";

const lister = (dossier: string) => readdirSync(join(process.cwd(), "public/bande", dossier)).filter((f) => f.endsWith(".corps")).sort();
const fichiers = lister("visages");
const figurine = (f: string) => f.replace(".corps", "").replace(/(?<=.)-noel$/, (fin, i, tout) => (tout === "pere-noel" ? fin : ""));
const ouvrir = async (f: string) => {
  const v = VISAGES[figurine(f)];
  const m = creerVisage3d(await deballer(new Response(readFileSync(join(process.cwd(), "public/bande/visages", f)))), v);
  /** Un point du modèle, dans le repère de la tête. */
  const [e, x, y, z] = v.place ?? [1, 0, 0, 0];
  const point = (i: number) => {
    const u = [0, 1, 2].map((k) => (m.points[i * 4 + k] * m.echelle) / 2047 * CADRAGE_CORPS.k);
    return [(u[0] - x) / e, (u[1] + CADRAGE_CORPS.centre - y) / e, (u[2] - z) / e];
  };
  return { v, m, point };
};

describe("les visages des figurines", () => {
  it("toute figurine en 3D a son modèle à modeler et son visage, avec et sans bonnet, et rien de plus", () => {
    expect(fichiers).toEqual(lister("corps"));
    expect(Object.keys(VISAGES).sort()).toEqual([...new Set(fichiers.map(figurine))].sort());
  });

  it.each(fichiers)("%s : la peau est entière au repos, et la bouche s'ouvre quand il rit", async (f) => {
    const { v, m, point } = await ouvrir(f);
    expect(m.n).toBeLessThan(65536); // les triangles sont notés sur 16 bits
    expect(m.modeler(traits(v, etatDe({})))).toBe(0);
    const trous = () => Array.from({ length: m.mobiles }, (_, i) => m.reste[i * 12 + 11]).filter((x) => x < 0).length;
    if (!v.dents) expect(trous()).toBe(0);
    expect(m.modeler(traits(v, etatDe({})))).toBe(-1);
    m.modeler(traits(v, etatDe(EXPRESSIONS.rire.r)));
    if (!v.ecran) expect(trous()).toBeGreaterThan(20);
    // Tout reste sur la tête : aucun point envoyé au loin, aucune normale nulle.
    for (let i = 0; i < m.mobiles; i++) {
      const [x, y, z] = point(i);
      expect(Math.abs(x) < 1 && y > 0.5 && y < 2.2 && Math.abs(z) < 1.2, `${f} point ${i} : ${x} ${y} ${z}`).toBe(true);
    }
  });

  it("un regard ne refait que les yeux", async () => {
    const { v, m } = await ouvrir("base.corps");
    m.modeler(traits(v, etatDe({})));
    expect(m.modeler(traits(v, etatDe({ regardX: 0.5 })))).toBeGreaterThan(1000);
  });
});

describe("les expressions", () => {
  it("chacune a un nom à elle et donne des nombres valides sur toutes les figurines", () => {
    expect(new Set(Object.values(EXPRESSIONS).map((e) => e.nom)).size).toBe(NOMS_EXPRESSIONS.length);
    for (const v of Object.values(VISAGES))
      for (const n of NOMS_EXPRESSIONS) {
        const X = traits(v, etatDe(EXPRESSIONS[n].r), 1);
        expect(X).toHaveLength(TAILLE_TRAITS);
        expect(X.every(Number.isFinite), n).toBe(true);
      }
  });

  it("un visage passe d'une expression à l'autre, puis revient", () => {
    const jeu = creerJeu({ calme: true });
    const v = VISAGES.base;
    const lire = (t: number) => Array.from(jeu.traits(v, t));
    const neutre = lire(0);
    jeu.jouer("surpris", 100, { duree: 1000 });
    expect(lire(500)).not.toEqual(neutre);
    lire(1200);
    expect(lire(2000)).toEqual(neutre);
  });

  it("il cligne des yeux, et la bouche bouge quand il parle", () => {
    const jeu = creerJeu({ graine: 2 });
    const v = VISAGES.base;
    let ferme = 0;
    for (let t = 0; t < 12000; t += 16) if (jeu.traits(v, t)[15] < 0.03) ferme++;
    expect(ferme).toBeGreaterThan(5);
    expect(ferme).toBeLessThan(80);
    jeu.parler(1000, 12000);
    const ouvertures = Array.from({ length: 50 }, (_, i) => jeu.traits(v, 12000 + i * 16)[40]);
    expect(Math.max(...ouvertures) - Math.min(...ouvertures)).toBeGreaterThan(0.015);
  });

  it("en mouvements réduits, rien ne bouge tout seul", () => {
    const jeu = creerJeu({ calme: true });
    jeu.jouer("fourire", 0);
    const a = Array.from(jeu.traits(VISAGES.nain, 100));
    expect(Array.from(jeu.traits(VISAGES.nain, 5432))).toEqual(a);
    expect(jeu.secousse(5432)).toEqual({ ecrase: 0, tourne: 0 });
  });
});

it("chaque phrase de l'accueil est dite avec une expression qui existe, par une figurine qui a un visage", () => {
  for (const r of phrases) {
    expect(EXPRESSIONS, r.phrase).toHaveProperty(r.expression);
    expect(VISAGES, r.phrase).toHaveProperty(r.membre);
  }
});

it("préparer un visage par petits morceaux donne exactement le même visage", async () => {
  const lu = () => deballer(new Response(readFileSync("public/bande/visages/base.corps")));
  const [a, b] = [creerVisage3d(await lu(), VISAGES.base), await creerVisage3dDoucement(await lu(), VISAGES.base)];
  expect(Buffer.compare(Buffer.from(a.points.buffer), Buffer.from(b.points.buffer))).toBe(0);
  expect(b.indices.length).toBe(a.indices.length);
});

describe("les visages des figurines de l'atelier", () => {
  it.each(FORMES.barbe)("barbe %s : dans les 41 expressions, la bouche est entière et reste sous le nez", (barbe) => {
    const v = visageDe(reglages({ ...APPARENCE_NEUTRE, barbe }));
    for (const nom of NOMS_EXPRESSIONS) {
      const X = caler(traits(v, etatDe(EXPRESSIONS[nom].r)), v.moustache);
      expect([...X].every(Number.isFinite), nom).toBe(true);
      const c = contour(X);
      const [bas, haut] = c.subarray(56);
      for (let i = 0; i < 28; i++) expect(Math.abs(c[i * 2]), nom).toBeLessThan(0.2);
      expect(bas, nom).toBeGreaterThan(1);
      // Les coins d'un grand sourire remontent de chaque côté du nez ; au milieu, jamais dessus.
      expect(Math.max(c[13], c[15]), nom).toBeLessThan(1.25);
      expect(haut, nom).toBeLessThan(1.36);
      expect(haut, nom).toBeGreaterThanOrEqual(bas);
    }
  });

  it("au repos, c'est le visage de la figurine enregistrée", () => {
    const v = visageDe(reglages(APPARENCE_NEUTRE));
    const X = caler(traits(v, etatDe({})), v.moustache);
    expect([X[12], X[13], X[14], X[15]]).toEqual([0.175, 1.36, 0.052, 0.07].map((x) => expect.closeTo(x, 3)));
    expect([X[36], X[37], X[40]]).toEqual([0, expect.closeTo(1.12, 2), 0]);
  });
});

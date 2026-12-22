import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CADRAGE_CORPS, lireVisage } from "@/components/figurines/visage3d";
import { deballer } from "@/components/site/tetes3d";
import { creerJeu, etatDe, EXPRESSIONS, NOMS_EXPRESSIONS, TAILLE_TRAITS, traits } from "@/lib/expressions";
import { VISAGES } from "@/lib/visages";

const CORPS = join(process.cwd(), "public/bande/corps");
const fichiers = readdirSync(CORPS).filter((f) => f.endsWith(".corps"));
const figurine = (f: string) => f.replace(".corps", "").replace(/(?<=.)-noel$/, (fin, i, tout) => (tout === "pere-noel" ? fin : ""));

describe("les visages des figurines", () => {
  it("toute figurine en 3D a un visage, et rien de plus", () => {
    expect(Object.keys(VISAGES).sort()).toEqual([...new Set(fichiers.map(figurine))].sort());
  });

  it.each(fichiers)("%s : les traits d'origine sont retrouvés et la peau remise", async (f) => {
    const v = VISAGES[figurine(f)];
    const m = await deballer(new Response(readFileSync(join(CORPS, f))));
    const r = lireVisage(m, v, CADRAGE_CORPS);
    // Deux yeux au moins, et la bouche si elle se voit au repos.
    expect(r.retires).toBeGreaterThanOrEqual(v.boucheDiscrete ? 2 : 3);
    // Aucun triangle perdu, et l'essentiel du modèle toujours dessiné.
    expect(r.indices.length).toBe(m.indices.length);
    expect(r.nb).toBeGreaterThan(m.indices.length * 0.7);
    // De la peau sous chaque œil et sous la bouche.
    for (const [x, y] of [[v.oeil[0], v.oeil[1]], [-v.oeil[0], v.oeil[1]], [v.bouche[0], v.bouche[1]]]) {
      const k = Math.round(((y - 0.86) / 0.9) * 95) * 96 + Math.round(((x + 0.45) / 0.9) * 95);
      expect(r.relief[k * 2]).toBeGreaterThan(0.1);
    }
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

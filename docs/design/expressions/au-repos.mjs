// Les figurines entières du site (public/bande/corps/), tirées de celles qui ont un visage animé : le même modèle, avec son visage
// au repos posé dedans. Une seule cuisson suffit donc pour les deux dossiers, et ils ne peuvent pas se contredire.
//   node au-repos.mjs [nom…]   par exemple « gorille gorille-noel » ; tous, sans rien préciser. Quelques secondes chacun, sans carte graphique.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const ici = import.meta.dirname, racine = path.join(ici, "../../..");
const entree = process.env.ENTREE ?? path.join(racine, "public/bande/visages"), sortie = process.env.SORTIE ?? path.join(racine, "public/bande/corps");
const paquet = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "au-repos-")), "moteur.mjs");
execFileSync(path.join(racine, "node_modules/.bin/esbuild"), [path.join(ici, "moteur.ts"), "--bundle", "--format=esm", `--alias:@=${path.join(racine, "src")}`, '--define:process.env.NODE_ENV="production"', `--outfile=${paquet}`, "--log-level=error"]);
const { deballer, creerVisage3d, VISAGES, EXPRESSIONS, etatDe, traits } = await import(pathToFileURL(paquet).href);

const source = fs.readFileSync(path.join(ici, "../comptoir/figurines/cuire.mjs"), "utf8");
const emballer = new Function("gzipSync", "Buffer", source.slice(source.indexOf("function emballer"), source.indexOf("const nav = await")).replace("(k === 10 ? 1 : k < 14 ? 2 : 4)", "(k === 10 ? 1 : k < 14 ? 4 : 16)") + "; return emballer;")(gzipSync, Buffer);

// La simplification et le rangement sont ceux du cuiseur.
const cuisson = fs.readFileSync(path.join(ici, "../comptoir/figurines/cuisson.js"), "utf8"), morceau = (de, a) => cuisson.slice(cuisson.indexOf(de), cuisson.indexOf(a));
const simplifier = new Function(morceau("function simplifier", "// Pose des points") + "; return simplifier;")(), suite = new Function(morceau("function suite", "async function cuireTete") + "; return suite;")();
const ALLEGE = +(process.env.ALLEGE ?? 0.004);

const noms = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(entree).filter((f) => f.endsWith(".corps")).map((f) => f.replace(".corps", "")).sort();
for (const nom of noms) {
  const visage = VISAGES[nom] ?? VISAGES[nom.replace(/-noel$/, "")];
  const nu = await deballer(new Response(fs.readFileSync(path.join(entree, `${nom}.corps`)))), v = creerVisage3d(nu, visage);
  v.modeler(traits(visage, etatDe(EXPRESSIONS.neutre.r)));
  const point = (i) => {
    const r = (k) => v.reste[i * 12 + k] / 127, z = 1 - Math.abs(r(0)) - Math.abs(r(1));
    const [x, y] = z < 0 ? [(1 - Math.abs(r(1))) * (r(0) < 0 ? -1 : 1), (1 - Math.abs(r(0))) * (r(1) < 0 ? -1 : 1)] : [r(0), r(1)];
    const pas = v.echelle / 2047, lumiere = (127 / 63) * v.portee;
    return [...[0, 1, 2].map((k) => v.points[i * 4 + k] * pas), x, y, z, ...[0, 1, 2].map((k) => (v.couleurs[i * 4 + k] / 255) ** 2), v.couleurs[i * 4 + 3] / 127, ...[...Array(9).keys()].map((k) => r(2 + k) * lumiere)];
  };
  // Les pièces du visage qui ne servent pas au repos (langue, larmes) sont repliées sur elles-mêmes : on les laisse de côté.
  // Puis on allège les traits ajoutés : sans mouvement, ils ont besoin de bien moins de points. Le reste de la figurine ne change pas.
  const cle = (i) => v.points.subarray(i * 4, i * 4 + 3).join() + "/" + v.couleurs.subarray(i * 4, i * 4 + 4).join();
  const place = (m, i, e) => [0, 1, 2].map((k) => Math.round((m.points[i * 4 + k] * m.echelle * e) / nu.echelle)).join();
  const origine = new Set([...Array(nu.n).keys()].map((i) => place(nu, i, 1)));
  const unique = new Map(), points = [], F = [], garde = [];
  for (let f = 0; f < v.indices.length; f += 3) {
    const t = [...v.indices.subarray(f, f + 3)];
    if (new Set(t.map(cle)).size < 3 || t.every((i) => v.reste[i * 12 + 11] < 0)) continue;
    const sien = t.every((i) => origine.has(place(v, i, 1)));
    for (const i of t) { const c = sien ? i : cle(i); if (!unique.has(c)) { unique.set(c, points.length); points.push(point(i)); } (sien ? garde : F).push(unique.get(c)); }
  }
  // Un bord ouvert (dents, lèvres) reste où il est : une couleur unique à chacun de ses points l'empêche de fondre.
  const cotes = new Map();
  for (let f = 0; f < F.length; f += 3) for (let a = 0; a < 3; a++) { const i = F[f + a], j = F[f + ((a + 1) % 3)], c = Math.min(i, j) + "/" + Math.max(i, j); cotes.set(c, (cotes.get(c) ?? 0) + 1); }
  const bords = new Set([...cotes].filter(([, n]) => n !== 2).flatMap(([c]) => c.split("/").map(Number)));
  const teinte = Float32Array.from(points.flatMap((p, i) => (bords.has(i) ? [i * 100, 0, 0] : p.slice(6, 9).map(Math.sqrt))));
  const leger = simplifier({ V: Float64Array.from(points.flatMap((p) => p.slice(0, 3))), F: Int32Array.from(F) }, ALLEGE, 0.35, Float32Array.from(points, (p) => p[10] / 0.2821), 2, teinte, 4);
  const numero = new Map(), triangles = [], sommets = [];
  const tris = [], tout = [...garde, ...leger.F]; for (let f = 0; f < tout.length; f += 3) tris.push(tout.slice(f, f + 3));
  for (const i of suite(tris).flat()) {
    if (!numero.has(i)) { numero.set(i, sommets.length); sommets.push([...leger.V.slice(i * 3, i * 3 + 3), ...points[i].slice(3)]); }
    triangles.push(numero.get(i));
  }
  const o = emballer({ sommets, triangles });
  fs.writeFileSync(path.join(sortie, `${nom}.corps`), o);
  console.log(nom, sommets.length, "points,", triangles.length / 3, "triangles,", Math.round(o.length / 1024), "Ko");
}
fs.rmSync(path.dirname(paquet), { recursive: true });
if (!process.env.SORTIE) {
  const empreinte = createHash("sha256");
  for (const f of fs.readdirSync(sortie).sort()) empreinte.update(fs.readFileSync(path.join(sortie, f)));
  fs.writeFileSync(path.join(racine, "src/components/accueil/corps.json"), JSON.stringify({ version: empreinte.digest("hex").slice(0, 8) }) + "\n");
}

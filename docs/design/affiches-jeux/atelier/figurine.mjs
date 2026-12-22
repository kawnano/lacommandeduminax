// Une figurine du site, avec une de ses 41 expressions, prête pour l'atelier des affiches (studio.py l'appelle tout seul).
//   node figurine.mjs <id> <expression> <regardX> <regardY> <sortie.bin>
// <id> : une figurine de public/bande/visages (gobelin, nain, rat, troll…).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const racine = path.join(import.meta.dirname, "../../../.."), [id, expression = "neutre", rx = "0", ry = "0", sortie] = process.argv.slice(2);
const paquet = path.join(os.tmpdir(), `affiche-figurine-${process.pid}.cjs`);
execFileSync(path.join(racine, "node_modules/.bin/esbuild"), ["--bundle", "--format=cjs", "--platform=node", `--alias:@=${path.join(racine, "src")}`, '--define:process.env.BANDE_VERSION=""', `--outfile=${paquet}`, "--log-level=error"], {
  input: 'export { deballer } from "@/components/jeux/figurines3d"; export { creerVisage3d } from "@/components/figurines/visage3d"; export { VISAGES } from "@/lib/visages"; export { traits, etatDe, EXPRESSIONS } from "@/lib/expressions";', cwd: racine,
});
const { deballer, creerVisage3d, VISAGES, traits, etatDe, EXPRESSIONS } = createRequire(import.meta.url)(paquet);
fs.rmSync(paquet);
if (!EXPRESSIONS[expression]) throw new Error(`Expression inconnue : ${expression}. Au choix : ${Object.keys(EXPRESSIONS).join(", ")}`);
const lu = await deballer(new Uint8Array(fs.readFileSync(path.join(racine, `public/bande/visages/${id}.corps`))).buffer);
const m = creerVisage3d(lu, VISAGES[id]), e = etatDe(EXPRESSIONS[expression].r);
e.rx += +rx; e.ry += +ry;
m.modeler(traits(VISAGES[id], e, 0.35));
// Points (3 nombres), normale (3), couleur (3), brillance (0 à 1 mat à brillant, au-delà : métal), dedans (négatif : à effacer).
const d = new Float32Array(m.n * 11), k = m.echelle / 2047;
for (let i = 0; i < m.n; i++) {
  let x = m.reste[i * 12] / 127, y = m.reste[i * 12 + 1] / 127;
  const z = 1 - Math.abs(x) - Math.abs(y);
  if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
  const l = Math.hypot(x, y, z), c = (j) => (m.couleurs[i * 4 + j] / 255) ** 2;
  d.set([m.points[i * 4] * k, m.points[i * 4 + 1] * k, m.points[i * 4 + 2] * k, x / l, y / l, z / l, c(0), c(1), c(2), (m.couleurs[i * 4 + 3] / 255) * 2, m.reste[i * 12 + 11]], i * 11);
}
fs.writeFileSync(sortie, Buffer.concat([Buffer.from(Uint32Array.of(m.n, m.indices.length).buffer), Buffer.from(d.buffer), Buffer.from(Uint32Array.from(m.indices).buffer)]));

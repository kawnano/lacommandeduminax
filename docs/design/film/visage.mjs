// Serveur de visages : lit une demande par ligne (JSON), écrit les points du visage modelé dans un fichier, répond « ok ».
// {id, a, b, k, plus: {ouvert, bouche, ...}, t, sortie} : l'expression `a` glisse vers `b` (k de 0 à 1), puis les réglages de `plus` passent par-dessus.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { createRequire } from "node:module";
const racine = process.argv[2], paquet = path.join(os.tmpdir(), `film-visage-${process.pid}.cjs`);
execFileSync(path.join(racine, "node_modules/.bin/esbuild"), ["--bundle", "--format=cjs", "--platform=node", `--alias:@=${path.join(racine, "src")}`, '--define:process.env.BANDE_VERSION=""', `--outfile=${paquet}`, "--log-level=error"], {
  input: 'export { deballer } from "@/components/jeux/figurines3d"; export { creerVisage3d } from "@/components/figurines/visage3d"; export { VISAGES } from "@/lib/visages"; export { traits, etatDe, EXPRESSIONS } from "@/lib/expressions";', cwd: racine,
});
const { deballer, creerVisage3d, VISAGES, traits, etatDe, EXPRESSIONS } = createRequire(import.meta.url)(paquet);
fs.rmSync(paquet);
const tous = {};
for await (const ligne of readline.createInterface({ input: process.stdin })) {
  const q = JSON.parse(ligne);
  const m = (tous[q.id] ??= creerVisage3d(await deballer(new Uint8Array(fs.readFileSync(path.join(racine, `public/bande/visages/${q.id}.corps`))).buffer), VISAGES[q.id]));
  const a = etatDe(EXPRESSIONS[q.a].r), b = etatDe(EXPRESSIONS[q.b ?? q.a].r), k = q.k ?? 0, e = {};
  for (const c of Object.keys(a)) e[c] = a[c] + (b[c] - a[c]) * k;
  e.forme = k < 0.5 ? a.forme : b.forme;
  const p = q.plus ?? {};
  if (p.ferme) { e.o0 *= 1 - p.ferme; e.o1 *= 1 - p.ferme; }
  if (p.bouche) { e.ma = Math.max(e.ma, 0) * (1 - 0.6 * p.parle) + p.bouche; e.mn *= 1 - Math.min(1, p.bouche * 30); e.mp = 0.7; e.mg = Math.max(e.mg, 0.6); e.md = Math.max(e.md, 0.5); e.ml = Math.min(1, e.ml) * (p.large ?? 0.7); }
  e.rx += q.rx ?? 0; e.ry += q.ry ?? 0;
  m.modeler(traits(VISAGES[q.id], e, q.t ?? 0.35));
  const d = new Float32Array(m.n * 11), ech = m.echelle / 2047;
  for (let i = 0; i < m.n; i++) {
    let x = m.reste[i * 12] / 127, y = m.reste[i * 12 + 1] / 127;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
    const l = Math.hypot(x, y, z), c = (j) => (m.couleurs[i * 4 + j] / 255) ** 2;
    d.set([m.points[i * 4] * ech, m.points[i * 4 + 1] * ech, m.points[i * 4 + 2] * ech, x / l, y / l, z / l, c(0), c(1), c(2), (m.couleurs[i * 4 + 3] / 255) * 2, m.reste[i * 12 + 11]], i * 11);
  }
  fs.writeFileSync(q.sortie, Buffer.concat([Buffer.from(Uint32Array.of(m.n, m.indices.length).buffer), Buffer.from(d.buffer), Buffer.from(Uint32Array.from(m.indices).buffer)]));
  console.log("ok");
}

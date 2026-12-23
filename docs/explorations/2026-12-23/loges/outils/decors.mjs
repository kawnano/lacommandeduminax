// Des loges en décors pour le photomaton : node outils/decors.mjs [bal manege classe bureau]     → decors/<nom>.decor   (après node construire.mjs)
// Il faut Python avec numpy, scipy, embreex et fast-simplification : une minute par décor. Le format est celui du photomaton (decors/FORMAT.md chez lui).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { empaqueter, ICI } from "./empaqueter.mjs";
import { maquette } from "./essai.mjs";

const js = `/tmp/loges/cuisson-${process.pid}.js`;
await empaqueter("cuisson.ts", js);
fs.mkdirSync(path.join(ICI, "decors"), { recursive: true });
const m = await maquette();
const p = await m.page("apercu");
await p.addScriptTag({ path: js });
const noms = process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => window.plateaux);
const bruts = [];
for (const nom of noms) {
  const s = await p.evaluate((n) => window.plateau(n), nom);
  if (s.manque) console.error(`${nom} : des objets n'ont pas été modelés`);
  const f = `/tmp/loges/${nom}.json`;
  fs.writeFileSync(f, JSON.stringify(s));
  bruts.push(f);
}
fs.unlinkSync(js);
await m.fermer();
if (m.erreurs.length) console.error(m.erreurs);
for (const f of bruts) {
  const r = spawnSync("python3", [path.join(import.meta.dirname, "decors.py"), f, path.join(ICI, "decors")], { stdio: "inherit" });
  if (r.status) process.exit(r.status);
}

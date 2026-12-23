// Les vignettes du panneau, une feuille par rayon : node outils/vignettes.mjs [rayon …]     → vignettes/*.webp et src/vignettes.json
import fs from "node:fs";
import path from "node:path";
import { ICI } from "./empaqueter.mjs";
import { ouvrir } from "./navigateur.mjs";

const { page, fermer } = await ouvrir("vignettes.ts");
const J = path.join(ICI, "src/vignettes.json");
const index = JSON.parse(fs.readFileSync(J, "utf8"));
fs.mkdirSync(path.join(ICI, "vignettes"), { recursive: true });
const noms = process.argv.slice(2);
for (const nom of noms.length ? noms : await page.evaluate(() => window.feuilles())) {
  const f = await page.evaluate((n) => window.feuille(n), nom);
  fs.writeFileSync(path.join(ICI, `vignettes/${nom}.webp`), Buffer.from(f.image.split(",")[1], "base64"));
  for (const [k, v] of Object.entries(index)) if (v[0] === nom) delete index[k];
  f.cles.forEach((k, i) => (index[k] = [nom, i, f.colonnes, f.lignes]));
  console.log(nom, f.cles.length, `${Math.round(f.image.length * 0.75 / 1024)} Ko`);
}
fs.writeFileSync(J, `{\n${Object.entries(index).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
await fermer();

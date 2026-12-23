// Les animations en planche : chaque compagnon (repos, marche, joie, special, dodo) ou chaque geste, à plusieurs instants.
//   node planches.mjs compagnons|meubles|gestes [figurine]     → /tmp/bazar/planche-<quoi>.png
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { BAZAR, ouvrir, RACINE } from "./commun.mjs";

const [quoi, qui = "ours"] = process.argv.slice(2), C = 150;
const lire = (f) => JSON.parse(fs.readFileSync(path.join(BAZAR, "catalogue", `${f}.json`), "utf8"));
const b64 = (f) => fs.readFileSync(f).toString("base64"), modele = (id) => b64(path.join(BAZAR, "modeles", `${id}.corps`));
const code = execFileSync(path.join(RACINE, "node_modules/.bin/esbuild"), [path.join(BAZAR, "page/essai.ts"), "--bundle", "--format=iife", `--alias:@=${path.join(RACINE, "src")}`, '--define:process.env.NODE_ENV="production"', '--define:process.env.BANDE_VERSION=""'], { encoding: "utf8", maxBuffer: 1e8 });
const { nav, page } = await ouvrir();
await page.setContent("<body></body>");
await page.addScriptTag({ content: code });
const lignes = [];
if (quoi === "gestes") {
  for (const g of await page.evaluate(() => window.gestes())) lignes.push(await page.evaluate((o) => window.jouer(o), { qui, corps: b64(path.join(RACINE, `public/bande/visages/${qui}.corps`)), id: g, c: C, instants: [0.06, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.92] }));
} else
  for (const f of quoi === "compagnons" ? lire("compagnons") : [...lire("meubles"), ...lire("accessoires")].filter((x) => x.anims)) {
    const brut = modele(f.id), cas = quoi === "compagnons" ? [["repos", 0.6], ["marche", 0.1], ["marche", 0.46], ["joie", 0.15], ["joie", 0.4], ["special", 0.3], ["special", 0.8], ["special", 1.4], ["special", 2], ["dodo", 1]] : [["repos", 0], ["repos", 1], ["repos", 2.2], ["joie", 0.2], ["joie", 0.7], ["joie", 1.2]], l = [];
    for (const [anim, t] of cas) l.push(await page.evaluate((o) => window.seul(o), { fiche: f, brut, c: C, anim, t, marge: 1.35 }));
    lignes.push(l);
  }
await nav.close();
const L = Math.max(...lignes.map((l) => l.length));
await sharp({ create: { width: L * C, height: lignes.length * C, channels: 4, background: "#f0dca0" } }).composite(lignes.flatMap((l, j) => l.map((u, i) => ({ input: Buffer.from(u.split(",")[1], "base64"), left: i * C, top: j * C })))).png().toFile(`/tmp/bazar/planche-${quoi}.png`);

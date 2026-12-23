// Les vignettes des objets : 320 px, fond transparent, par le moteur du Bazar.    node vignettes.mjs [<id> …]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { BAZAR, ouvrir, RACINE } from "./commun.mjs";

const fiches = ["compagnons", "accessoires", "meubles"].flatMap((f) => JSON.parse(fs.readFileSync(path.join(BAZAR, "catalogue", `${f}.json`), "utf8")));
const voulus = process.argv.slice(2), sortie = path.join(BAZAR, "vignettes");
// L'angle qui montre le mieux ce qui n'est pas fait pour être vu de face.
const TOUR = { cape: 3.5, "ailes-carton": 3.45, "fusee-dos": 3.6, "cle-remontoir": 3.75, "fx-piece": 0.6, "fx-note": 0.2, "armoire-secrete": 0.35 };
const code = execFileSync(path.join(RACINE, "node_modules/.bin/esbuild"), [path.join(BAZAR, "page/essai.ts"), "--bundle", "--format=iife", `--alias:@=${path.join(RACINE, "src")}`, '--define:process.env.NODE_ENV="production"', '--define:process.env.BANDE_VERSION=""'], { encoding: "utf8", maxBuffer: 1e8 });
fs.mkdirSync(sortie, { recursive: true });
const { nav, page } = await ouvrir();
await page.setContent("<body></body>");
await page.addScriptTag({ content: code });
for (const fiche of fiches) {
  if (voulus.length && !voulus.includes(fiche.id)) continue;
  const brut = fs.readFileSync(path.join(BAZAR, "modeles", `${fiche.id}.corps`)).toString("base64");
  const u = await page.evaluate((o) => window.seul(o), { fiche, brut, c: 640, marge: 1.5, tour: TOUR[fiche.id] ?? (fiche.rayon === "compagnon" ? 0.35 : 0.45), haut: fiche.rayon === "socle" ? 0.42 : 0.16 });
  const net = await sharp(Buffer.from(u.split(",")[1], "base64")).trim({ background: "#00000000", threshold: 2 }).toBuffer();
  await sharp(net).resize(304, 304, { fit: "contain", background: "#00000000" }).extend({ top: 8, bottom: 8, left: 8, right: 8, background: "#00000000" }).webp({ quality: 84 }).toFile(path.join(sortie, `${fiche.id}.webp`));
}
await nav.close();
console.log(fs.readdirSync(sortie).length, "vignettes");

// Les compagnons du Bazar : de petits personnages à part (compagnons/<id>.glsl), qui suivent une figurine sans jamais en être une.
//   node compagnons.mjs <id…>     sans nom : tous.   BRUTS=dossier : garde les rendus bruts et reprend ceux qui y sont déjà
// Écrit dans public/bande/compagnons/ : <id> (240 × 320) et <id>-2x (480 × 640), pris par le site avec imageCompagnon() (src/lib/figurines.ts).
// L'IA (fee) est aussi une figurine : son image de compagnon est tirée de sa figurine en pied (grandes.mjs), jamais redessinée ici.
// De 1 à 6 minutes par personnage sans carte graphique (CHEMIN_CHROMIUM=…).
import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { debruiter } from "./debruiter.mjs";
import { ombre } from "./ombre.mjs";

const ici = import.meta.dirname, sources = path.join(ici, "compagnons"), sortie = path.join(ici, "../../../../public/bande/compagnons"), bruts = process.env.BRUTS;
const GPU = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const ids = process.argv.slice(2);
if (!ids.length) ids.push(...fs.readdirSync(sources).map((f) => path.basename(f, ".glsl")), "fee");
fs.mkdirSync(sortie, { recursive: true });

/** Les deux tailles du site. */
async function ecrire(id, image) {
  for (const [nom, l] of [[id, 240], [`${id}-2x`, 480]]) await sharp(image).resize(l).webp({ quality: 84, alphaQuality: 88, effort: 6 }).toFile(path.join(sortie, `${nom}.webp`));
  console.log(id);
}

const nav = await chromium.launch({ args: GPU, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
await page.goto("file://" + path.join(ici, "moteur.html"));
for (const id of ids) {
  if (id === "fee") {
    await ecrire(id, path.join(sortie, "../entiere/fee-2x.webp"));
    continue;
  }
  const garde = bruts && path.join(bruts, `${id}.png`);
  let png = garde && fs.existsSync(garde) ? fs.readFileSync(garde) : null;
  if (!png) {
    const src = fs.readFileSync(path.join(sources, `${id}.glsl`), "utf8");
    png = Buffer.from((await page.evaluate((a) => globalThis.rendre(a), { nom: id, src, w: 720, h: 960, n: 144, angle: 0.28, zoom: 2.9, vue: [0.55, 7.5, 1.13] })).split(",")[1], "base64");
    if (garde) fs.writeFileSync(garde, png);
  }
  await ecrire(id, await ombre(await debruiter(png, 0.09, 4), true));
}
await nav.close();

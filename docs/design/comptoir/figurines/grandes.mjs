// Les grandes images d'une figurine, pour les écrans fins (Retina, téléphones) : à relancer après images-site.mjs quand une tenue change.
//   node grandes.mjs <id…>     BRUTS=dossier : garde les rendus bruts (960 × 1280) et reprend ceux qui y sont déjà
// Écrit dans public/ : bande/entiere/<id>-2x (960), bande/tetes/<id>-2x (256) et, avec le Chat ou le Roi gobelin, partage/potes-2x.
// Le site les prend par enPied() et teteNette() (src/lib/figurines.ts). De 2 à 25 minutes par figurine sans carte graphique (CHEMIN_CHROMIUM=…).
import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { debruiter } from "./debruiter.mjs";
import { ombre } from "./ombre.mjs";

const ici = import.meta.dirname, public_ = path.join(ici, "../../../../public"), bruts = process.env.BRUTS;
const bande = JSON.parse(fs.readFileSync(path.join(ici, "bande.json"), "utf8"));
/** Le carré de la tête, dans l'image de 600 de large : le même que dans images-site.mjs. */
const TETES = { fee: [140, 193.3, 320], base: [115, 130, 350] };
const GPU = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

let nav, page;
async function rendu(id) {
  const garde = bruts && path.join(bruts, `${id}-brut.png`);
  if (garde && fs.existsSync(garde)) return fs.readFileSync(garde);
  if (!page) {
    nav = await chromium.launch({ args: GPU, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
    page = await nav.newPage();
    await page.goto("file://" + path.join(ici, "moteur.html"));
  }
  const src = fs.readFileSync(path.join(ici, id + ".glsl"), "utf8");
  const png = Buffer.from((await page.evaluate((a) => globalThis.rendre(a), { nom: id, src, w: 960, h: 1280, n: 144, angle: 0.28, zoom: 2.9, vue: [0.55, 7.5, 1.13] })).split(",")[1], "base64");
  if (garde) fs.writeFileSync(garde, png);
  return png;
}

const grandes = {};
for (const id of process.argv.slice(2)) {
  // Le grain se voit plus sur une grande image : il est retiré un peu plus fort que pour les petites.
  const image = (grandes[id] = await ombre(await debruiter(await rendu(id), 0.11, 4), true));
  await sharp(image).webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile(path.join(public_, "bande/entiere", `${id}-2x.webp`));
  if (fs.existsSync(path.join(public_, "bande/tetes", `${id}.webp`))) {
    const [x, y, cote] = (TETES[id] ?? bande.find((b) => b.id === id).tete).map((v) => Math.round(v * 1.6));
    await sharp(image).extract({ left: x, top: y, width: cote, height: cote }).resize(256).webp({ quality: 72, effort: 6 }).toFile(path.join(public_, "bande/tetes", `${id}-2x.webp`));
  }
  console.log(id);
}
await nav?.close();

// La carte Inviter : le Chat et le Roi gobelin, au même cadre que composer.mjs, deux fois plus grand.
if (grandes.chat && grandes.gobelin) {
  const L = 724, H = 600, couches = [];
  for (const [id, x, y, e] of [["chat", -20, 20, 0.45], ["gobelin", 200, -100, 0.5505]]) {
    const w = Math.round(960 * e), h = Math.round(1280 * e), dx = Math.max(0, -x), dy = Math.max(0, -y);
    const png = await sharp(grandes[id]).resize(w, h).png().toBuffer();
    couches.push({ input: await sharp(png).extract({ left: dx, top: dy, width: Math.min(w - dx, L - Math.max(0, x)), height: Math.min(h - dy, H - Math.max(0, y)) }).png().toBuffer(), left: Math.max(0, x), top: Math.max(0, y) });
  }
  await sharp({ create: { width: L, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(couches).webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile(path.join(public_, "partage/potes-2x.webp"));
  console.log("potes");
}

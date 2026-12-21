// Les images d'une figurine spéciale (un personnage tout fait, hors des membres : SPECIALES dans src/lib/bande.ts).
// Écrit ce que l'inscription, la Tierlist et les jeux demandent, comme pour un membre : public/bande/entiere/<id>.webp,
// public/bande/tours/<id>.webp (12 vues, 6 × 2), public/bande/figurines/<id>.webp et public/bande/tetes/<id>.webp (la tête et le haut du corps),
// plus images/<id>.webp et images/tete-<id>.webp. Trois navigateurs à la fois : une dizaine de minutes sans carte graphique.
// Les portraits (portraits.mjs) et le corps 3D (cuire-corps.mjs) se font à part, avec NOEL=1 pour les versions de Noël.
// node speciale.mjs <id> [gauche haut côté] : le carré de la tête dans l'image de 900 × 1200 (par défaut 210 290 480, celui de l'IA, id « fee »).
import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ici = import.meta.dirname;
const racine = path.join(ici, "..", "..", "..", "..");
const bande = path.join(racine, "public", "bande");
const images = path.join(ici, "..", "images");
const [, , qui, ...carre] = process.argv;
if (!/^[a-z0-9-]+$/.test(qui ?? "") || !fs.existsSync(path.join(ici, qui + ".glsl"))) {
  console.error("node speciale.mjs <id> [gauche haut côté]");
  process.exit(1);
}
const [gauche, haut, cote] = carre.length === 3 ? carre.map(Number) : [210, 290, 480];
const GPU = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const src = fs.readFileSync(path.join(ici, qui + ".glsl"), "utf8");

async function rendre({ l, h, passes, angles }) {
  const nav = await chromium.launch({ args: GPU, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
  try {
    const page = await nav.newPage();
    await page.goto("file://" + path.join(ici, "moteur.html"));
    const vues = [];
    for (const angle of angles) {
      const url = await page.evaluate((a) => globalThis.rendre(a), { nom: qui, src, w: l, h, n: passes, angle, zoom: 2.9, vue: [0.55, 7.5, 1.13] });
      vues.push(await fondu(Buffer.from(url.split(",")[1], "base64")));
      process.stdout.write(".");
    }
    return vues;
  } finally {
    await nav.close();
  }
}

/** Adoucit l'ombre au bord de l'image (comme figurine.mjs). */
async function fondu(png) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: l, height: h } = info;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const i = (y * l + x) * 4;
      if (data[i + 3] >= 200 || Math.max(data[i], data[i + 1], data[i + 2]) >= 40) continue;
      const f = Math.min(1, (Math.min(x, l - 1 - x) / l) * 5) * Math.min(1, ((h - 1 - y) / h) * 9);
      data[i + 3] = Math.round(data[i + 3] * f);
    }
  return sharp(data, { raw: { width: l, height: h, channels: 4 } }).png().toBuffer();
}

const angle = (i) => 0.28 + (i / 12) * Math.PI * 2;
const vues = (de, a) => rendre({ l: 480, h: 640, passes: 120, angles: Array.from({ length: a - de }, (_, k) => angle(de + k)) });
const [[grande], debut, suite] = await Promise.all([rendre({ l: 900, h: 1200, passes: 300, angles: [angle(0)] }), vues(0, 6), vues(6, 12)]);
process.stdout.write("\n");
// Gardée dans le dossier temporaire, pour vérifier le carré de la tête.
fs.writeFileSync(path.join(os.tmpdir(), `speciale-${qui}.png`), grande);

await sharp(grande).resize(720).webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(images, `${qui}.webp`));
await sharp(grande).resize(480).webp({ quality: 80, alphaQuality: 80 }).toFile(path.join(bande, "entiere", `${qui}.webp`));
const tete = () => sharp(grande).extract({ left: gauche, top: haut, width: cote, height: cote });
await tete().resize(176).webp({ quality: 86 }).toFile(path.join(images, `tete-${qui}.webp`));
await tete().resize(176).webp({ quality: 72 }).toFile(path.join(bande, "figurines", `${qui}.webp`));
await tete().resize(96).webp({ quality: 62 }).toFile(path.join(bande, "tetes", `${qui}.webp`));
const cases = await Promise.all([...debut, ...suite].map(async (v, i) => ({ input: await sharp(v).resize(240, 320).png().toBuffer(), left: (i % 6) * 240, top: Math.floor(i / 6) * 320 })));
await sharp({ create: { width: 1440, height: 640, channels: 4, background: "#0000" } }).composite(cases).webp({ quality: 80, alphaQuality: 80 }).toFile(path.join(bande, "tours", `${qui}.webp`));
console.log("Images écrites pour", qui);

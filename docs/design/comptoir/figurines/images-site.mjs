// Toutes les images fixes d'une figurine, en une commande, partout où le site en montre une (hors portraits : portraits.mjs).
//   node images-site.mjs <id…>   TOUR=1 : seulement le tour
// Écrit dans public/bande/ : entiere (480), animateur (720 et 330), figurines et tetes (la tête et le haut du corps), tours (12 vues), danse (sans ombre),
// et dans docs/design/comptoir/images/ : <id>, tete-<id> et tour-<id> (24 cases : 24 vues pour le nain, dont le jeu les utilise toutes, ou avec LONG=1 ; sinon 12 vues doublées). Seuls les dossiers où la figurine est déjà présente sont touchés.
// Peu de passes, puis le grain est retiré (debruiter.mjs) : environ 5 minutes par figurine sans carte graphique (CHEMIN_CHROMIUM=/opt/pw-browsers/chromium).
import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { debruiter } from "./debruiter.mjs";

const ici = import.meta.dirname, images = path.join(ici, "../images"), public_ = path.join(ici, "../../../../public/bande");
const bande = JSON.parse(fs.readFileSync(path.join(ici, "bande.json"), "utf8"));
const PASSES = +(process.env.PASSES ?? 144), PASSES_TOUR = +(process.env.PASSES_TOUR ?? 32);
/** Le carré de la tête, dans l'image de 600 de large : celui de bande.json, ou celui de l'IA et de la figurine de base. */
const TETES = { fee: [140, 193.3, 320], base: [115, 130, 350] };
const GPU = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const estOmbre = (d, i) => d[i + 3] < 200 && Math.max(d[i], d[i + 1], d[i + 2]) < 40;

/** Adoucit l'ombre au bord de l'image, pour qu'elle ne soit jamais coupée net ; ou l'enlève tout à fait. */
async function ombre(png, garder, noir = 12) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: l, height: h } = info;
  // L'ombre vient de peu de rayons : son grain est fondu avec celui des points d'ombre autour.
  const fondre = (dx, dy) => {
    const avant = Float32Array.from({ length: l * h }, (_, i) => (data[i * 4 + 3] === 0 || (data[i * 4 + 3] < 200 && Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < noir) ? data[i * 4 + 3] : -1)), r = Math.round(l / 60);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < l; x++) {
        const i = y * l + x;
        if (avant[i] < 0) continue;
        let somme = 0, n = 0;
        for (let k = -r; k <= r; k++) {
          const u = x + k * dx, v = y + k * dy;
          if (u >= 0 && v >= 0 && u < l && v < h && avant[v * l + u] >= 0) {
            somme += avant[v * l + u];
            n++;
          }
        }
        data[i * 4 + 3] = Math.round(somme / n);
        data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 0;
      }
  };
  if (garder) for (const sens of [[1, 0], [0, 1], [1, 0], [0, 1]]) fondre(...sens);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const i = (y * l + x) * 4;
      if (estOmbre(data, i)) data[i + 3] = garder ? Math.round(data[i + 3] * Math.min(1, (Math.min(x, l - 1 - x) / l) * 5) * Math.min(1, ((h - 1 - y) / h) * 9)) : 0;
    }
  return sharp(data, { raw: { width: l, height: h, channels: 4 } }).png().toBuffer();
}

const nav = await chromium.launch({ args: GPU, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.goto("file://" + path.join(ici, "moteur.html"));
for (const id of process.argv.slice(2)) {
  const t = Date.now(), src = fs.readFileSync(path.join(ici, id + ".glsl"), "utf8");
  const vue = async (w, h, n, angle, force) => debruiter(Buffer.from((await page.evaluate((a) => globalThis.rendre(a), { nom: id, src, w, h, n, angle, zoom: 2.9, vue: [0.55, 7.5, 1.13] })).split(",")[1], "base64"), force);
  const deja = (...f) => fs.existsSync(path.join(...f));
  if (!process.env.TOUR) {
    const brute = await vue(900, 1200, PASSES, 0.28), image = await ombre(brute, true);
    await sharp(image).resize(720).webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(images, `${id}.webp`));
    await sharp(image).resize(480).webp({ quality: 80, alphaQuality: 80 }).toFile(path.join(public_, "entiere", `${id}.webp`));
    if (deja(public_, "animateur", `${id}-l.webp`)) for (const [nom, l] of [["l", 720], ["s", 330]]) await sharp(image).resize(l).webp({ quality: 80, alphaQuality: 80 }).toFile(path.join(public_, "animateur", `${id}-${nom}.webp`));
    const [x, y, cote] = TETES[id] ?? bande.find((b) => b.id === id).tete;
    const carre = (e) => { const c = Math.round(cote * 1.5 * e), m = (cote * 1.5 * (e - 1)) / 2; return sharp(image).extract({ left: Math.max(0, Math.round(x * 1.5 - m)), top: Math.max(0, Math.round(y * 1.5 - m)), width: c, height: c }); };
    if (deja(images, `tete-${id}.webp`)) await carre(1).resize(176).webp({ quality: 86 }).toFile(path.join(images, `tete-${id}.webp`));
    if (deja(public_, "figurines", `${id}.webp`)) await carre(1).resize(176).webp({ quality: 72 }).toFile(path.join(public_, "figurines", `${id}.webp`));
    if (deja(public_, "tetes", `${id}.webp`)) await carre(1).resize(96).webp({ quality: 62 }).toFile(path.join(public_, "tetes", `${id}.webp`));
    if (deja(public_, "danse", `${id}.webp`)) await sharp(await sharp(await ombre(brute, false)).trim({ background: "#0000", threshold: 1 }).png().toBuffer()).resize({ height: 160 }).webp({ quality: 80, alphaQuality: 80 }).toFile(path.join(public_, "danse", `${id}.webp`));
    console.log(id, "image", Math.round((Date.now() - t) / 1000), "s");
  }
  const long = id === "nain" || Boolean(process.env.LONG), nb = long ? 24 : 12, vues = [];
  for (let i = 0; i < nb; i++) vues.push(await ombre(await vue(480, 640, PASSES_TOUR, 0.28 + (i / nb) * Math.PI * 2, 0.13), true));
  const planche = async (liste, l, h, f) => {
    const cases = await Promise.all(liste.map(async (v, i) => ({ input: await sharp(v).resize(l, h).png().toBuffer(), left: (i % 6) * l, top: Math.floor(i / 6) * h })));
    await sharp({ create: { width: l * 6, height: h * (liste.length / 6), channels: 4, background: "#0000" } }).composite(cases).webp({ quality: 80, alphaQuality: 80 }).toFile(f);
  };
  if (deja(images, `tour-${id}.webp`)) await planche(long ? vues : vues.flatMap((v) => [v, v]), 360, 480, path.join(images, `tour-${id}.webp`));
  if (deja(public_, "tours", `${id}.webp`)) await planche(long ? vues.filter((_, i) => i % 2 === 0) : vues, 240, 320, path.join(public_, "tours", `${id}.webp`));
  console.log(id, "tour", Math.round((Date.now() - t) / 1000), "s");
}
await nav.close();

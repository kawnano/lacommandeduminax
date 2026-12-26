// Les objets du décor du Nouvel An (champagne, flûtes, ballons, « 2027 »), dessinés par le moteur des figurines, dans le même style que ceux de Noël.
//   node decor.mjs apercu [id…]   quatre angles, vite, dans le dossier temporaire
//   node decor.mjs [id…]          les images du site → public/decor/nouvel-an/<id>.webp (sans id : tous)
// Session cloud : CHEMIN_CHROMIUM=/opt/pw-browsers/chromium (rendu logiciel, quelques minutes par objet).
import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { debruiter } from "../figurines/debruiter.mjs";

const ici = import.meta.dirname;
const racine = path.resolve(ici, "../../../..");
const sortie = path.join(racine, "public/decor/nouvel-an");

/** Chaque objet : sa source, l'angle sous lequel on le montre, la hauteur de l'image sur le site (en px, écran Retina compris), le cadre du rendu s'il est plus large que haut. */
const OBJETS = {
  champagne: { angle: 0.5, hauteur: 300, vue: [0.55, 7.5, 0.95], zoom: 2.9 },
  flutes: { angle: 0.2, hauteur: 260, vue: [0.55, 7.5, 0.8], zoom: 3.6 },
  ballons: { angle: 0.3, hauteur: 380, vue: [0.55, 7.5, 1.25], zoom: 2.4 },
  annee: { angle: 0.15, hauteur: 260, vue: [0.55, 7.5, 1.0], zoom: 2.6, cadre: [1000, 600] },
};

// Chaque objet a sa source ici, dans un fichier .glsl à son nom.
const source = (id) => fs.readFileSync(path.join(ici, ".", id + ".glsl"), "utf8");

const [, , ordre, ...reste] = process.argv;
const apercu = ordre === "apercu";
const ids = (apercu ? reste : [ordre, ...reste]).filter(Boolean);
const liste = ids.length ? ids : Object.keys(OBJETS);

const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const nav = await chromium.launch({ args: gpu, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
page.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 600)));
await page.goto("file://" + path.join(ici, "../figurines/moteur.html"));
const rendre = (id, o) => page.evaluate((a) => globalThis.rendre(a), { nom: id, src: source(id), zoom: OBJETS[id].zoom ?? 2.9, vue: OBJETS[id].vue ?? [0.55, 7.5, 1.13], ...o }).then((u) => Buffer.from(u.split(",")[1], "base64"));

if (apercu) {
  const pieces = [];
  for (const [i, id] of liste.entries()) {
    for (const [j, angle] of [OBJETS[id].angle, 1.6, 3.1, -1.2].entries()) pieces.push({ input: await rendre(id, { w: OBJETS[id].cadre ? 400 : 300, h: OBJETS[id].cadre ? 240 : 400, n: Number(process.env.PASSES ?? 24), angle }), left: j * 300, top: i * 400 });
    console.log("aperçu", id);
  }
  const f = path.join(os.tmpdir(), `decor-${liste.join("-")}.png`);
  await sharp({ create: { width: 1200, height: 400 * liste.length, channels: 4, background: "#e4e8ea" } }).composite(pieces).png().toFile(f);
  console.log("Aperçu :", f);
} else {
  fs.mkdirSync(sortie, { recursive: true });
  for (const id of liste) {
    const t = Date.now();
    const png = await debruiter(await rendre(id, { w: OBJETS[id].cadre?.[0] ?? 600, h: OBJETS[id].cadre?.[1] ?? 800, n: Number(process.env.PASSES ?? 128), angle: OBJETS[id].angle }));
    const f = path.join(sortie, `${id}.webp`);
    await sharp(png).trim({ threshold: 1 }).resize({ height: OBJETS[id].hauteur, kernel: "lanczos3" }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(f);
    console.log(id, Math.round(fs.statSync(f).size / 1024), "Ko,", Math.round((Date.now() - t) / 1000), "s");
  }
}
await nav.close();

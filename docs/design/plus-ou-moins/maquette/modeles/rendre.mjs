// Calcule les poses du Gorille avec le moteur des figurines : node rendre.mjs <pose> <hauteur> <passes> <sortie.png>
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ici = import.meta.dirname;
const [, , pose, hauteur, passes, sortie] = process.argv;
const nav = await chromium.launch({ args: process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await nav.newPage();
page.setDefaultTimeout(0);
await page.goto("file://" + path.join(ici, "../../../comptoir/figurines/moteur.html"));
const h = +hauteur;
const url = await page.evaluate((a) => globalThis.rendre(a), { nom: pose, src: fs.readFileSync(path.join(ici, `gorille-${pose}.glsl`), "utf8"), w: Math.round(h * 0.85), h, n: +passes, angle: 0, zoom: 2.9, vue: [0.55, 7.5, 1.13] });
fs.writeFileSync(sortie, Buffer.from(url.split(",")[1], "base64"));
await nav.close();

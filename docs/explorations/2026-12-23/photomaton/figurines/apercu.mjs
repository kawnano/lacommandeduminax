// Regarde des sculptures de face et de trois quarts, en quelques secondes : node apercu.mjs <nom…> → /tmp/photomaton/<nom>.png
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { articulee, figurines, membre, BRAS } from "./sculptures.mjs";
const autres = await import("./accessoires.mjs").catch(() => ({ MODELES: {} }));
const noms = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(BRAS);
const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await nav.newPage({ viewport: { width: 900, height: 420 } });
page.on("pageerror", (e) => console.error(e.message));
await page.goto("file://" + path.join(figurines, "moteur.html"));
fs.mkdirSync("/tmp/photomaton", { recursive: true });
for (const nom of noms) {
  const objet = autres.MODELES[nom];
  const src = objet ? objet.src : nom.startsWith("bras-") ? membre(nom.slice(5).replace("-g", ""), nom.endsWith("-g")) : articulee(nom.replace("-nu", ""), nom.endsWith("-nu"));
  const images = await page.evaluate(async ({ nom, src, vue, zoom }) => { const r = []; for (const angle of [0, 0.7, 3.4]) r.push(await rendre({ nom, src, w: 210, h: 280, n: +(8), angle, zoom, vue })); return r; }, { nom, src, vue: objet?.vue ?? [0.55, 7.5, 1.13], zoom: objet?.zoom ?? 4.6 }).catch((e) => { console.error(nom, e.message.slice(0, 600)); return null; });
  if (!images) continue;
  await page.evaluate((im) => { document.body.style.cssText = "margin:0;background:#cfd5dc;display:flex"; document.body.innerHTML = im.map((i) => `<img src="${i}">`).join(""); }, images);
  await page.waitForTimeout(100);
  await page.screenshot({ path: `/tmp/photomaton/${nom}.png`, clip: { x: 0, y: 0, width: 630, height: 280 } });
  await page.goto("file://" + path.join(figurines, "moteur.html"));
}
await nav.close();

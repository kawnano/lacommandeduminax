/** Photographie les vignettes : `node photographier.mjs <page.html> <dossier> [noms…]`. */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const [page, dossier, ...noms] = process.argv.slice(2);
mkdirSync(dossier, { recursive: true });
const n = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await n.newPage({ viewport: { width: 880, height: 660 } });
p.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 400)));
p.on("pageerror", (e) => console.log("ERREUR", e.stack?.slice(0, 600)));
await p.goto(`file://${page}?pas&visages&nettete=1`);
await p.waitForFunction(() => window.__pret === true, null, { timeout: 90000 });
for (const nom of noms.length ? noms : await p.evaluate(() => window.__noms)) {
  await p.evaluate((x) => { window.__scene(x); window.__avance(0.7); window.__avance(0.2); }, nom);
  const url = await p.evaluate(() => window.__photo());
  writeFileSync(`${dossier}/${nom}.webp`, Buffer.from(url.split(",")[1], "base64"));
}
await n.close();

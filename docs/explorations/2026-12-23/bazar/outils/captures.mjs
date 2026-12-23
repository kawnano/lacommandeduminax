// Ouvre la présentation au téléphone et à l'ordinateur, joue un scénario, photographie.
//   node captures.mjs <scénario.json> [dossier des images]
// Un scénario : [{ "nom", "ecran": "tel"|"ordi"|"couche", "sombre", "calme", "faire": "code dans la page", "avance": [ms…], "attend": ms }]
// La boucle de dessin est arrêtée : l'heure avance image par image, sans dépendre de la vitesse de la machine.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "@playwright/test";

const site = process.env.PAGE ?? "/tmp/bazar-page", sortie = process.argv[3] ?? "/tmp/bazar/captures";
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", woff2: "font/woff2", bin: "application/octet-stream" };
const serveur = http.createServer((q, r) => { const f = path.join(site, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[f.split(".").pop()] ?? "text/plain" }); r.end(d ?? ""); }); });
await new Promise((ok) => serveur.listen(0, ok));
const adresse = `http://localhost:${serveur.address().port}/`;
const ECRANS = { tel: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, petit: { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }, couche: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, ordi: { viewport: { width: 1440, height: 900 } } };
const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
fs.mkdirSync(sortie, { recursive: true });
let fautes = 0;
const jouer = async (s) => {
  const page = await nav.newPage({ ...ECRANS[s.ecran ?? "tel"], deviceScaleFactor: Number(process.env.DENSITE ?? 1), colorScheme: s.sombre ? "dark" : "light", reducedMotion: s.calme ? "reduce" : "no-preference" });
  page.on("pageerror", (e) => { fautes++; console.error(s.nom, e.message); });
  page.on("console", (m) => { if (m.type() === "error") { fautes++; console.error(s.nom, m.text()); } });
  await page.goto(adresse);
  await page.evaluate(() => window.bazar.figer());
  const prete = () => page.waitForFunction(() => window.bazar.pret());
  await prete();
  // L'heure de la page, à la main : les entrées et les animations déjà lancées se terminent d'abord.
  await page.evaluate(() => { let h = performance.now(); performance.now = () => h; window.avancer = (ms) => { h += ms; window.bazar.image(h); }; });
  const avancer = (l) => page.evaluate(async (l) => { for (const m of l) { window.avancer(m); await new Promise((r) => setTimeout(r)); } }, l);
  await avancer([300, 1500, 1500, 1500]);
  if (s.faire) { const v = await page.evaluate(s.faire); if (v !== undefined && v !== null && typeof v !== "object") console.log(s.nom, "→", v); await page.waitForTimeout(60); await prete(); }
  await avancer(s.avance ?? [16, 1500, 1500, 1500]);
  if (s.attend) await page.waitForTimeout(s.attend);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(sortie, `${s.nom}.png`) });
  const deborde = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  if (deborde) { fautes++; console.error(s.nom, "déborde en largeur"); }
  await page.close();
};
const file = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
await Promise.all([0, 1, 2].map(async () => { for (let s; (s = file.shift()); ) await jouer(s).catch((e) => { fautes++; console.error(s.nom, e.message.slice(0, 300)); }); }));
await nav.close();
serveur.close();
console.log(fautes ? `${fautes} faute(s)` : "aucune faute", "·", sortie);
process.exitCode = fautes ? 1 : 0;

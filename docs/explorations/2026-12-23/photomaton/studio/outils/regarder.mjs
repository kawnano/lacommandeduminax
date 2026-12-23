// Ouvre la page construite et suit un petit scénario : node outils/regarder.mjs <nom> <téléphone|ordinateur|…> "<étapes>"
// Étapes séparées par « ; » : clic <sélecteur>, js <code>, attendre <ms>, voir <fichier>. Les images vont dans /tmp/photomaton/.
import { chromium, devices } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
const page0 = path.join(import.meta.dirname, "../page"), [nom, ecran, etapes, adresse = "?neuf"] = process.argv.slice(2);
const types = { html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", jpg: "image/jpeg", woff2: "font/woff2" };
const serveur = http.createServer((q, r) => { const f = path.join(page0, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": types[f.split(".").pop()] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const TAILLES = { telephone: { ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 }, petit: { viewport: { width: 375, height: 620 }, hasTouch: true, isMobile: true }, couche: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, ordinateur: { viewport: { width: 1440, height: 900 } } };
const [taille, ...options] = ecran.split("+");
const { defaultBrowserType, ...reste } = TAILLES[taille]; void defaultBrowserType;
const ctx = await nav.newContext({ ...reste, colorScheme: options.includes("sombre") ? "dark" : "light", reducedMotion: options.includes("calme") ? "reduce" : "no-preference" });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.error("ERREUR", e.message.slice(0, 700)));
page.on("console", (m) => m.type() === "error" && console.error("console", m.text().slice(0, 300)));
await page.goto(`http://localhost:${serveur.address().port}/${adresse}`);
fs.mkdirSync("/tmp/photomaton", { recursive: true });
const t0 = Date.now();
for (const e of (etapes ?? "attendre 9000;voir a").split(";").map((x) => x.trim()).filter(Boolean)) {
  const [quoi, ...r] = e.split(" "), a = r.join(" ");
  try {
    if (quoi === "clic") await page.locator(a).first().click({ timeout: 8000 });
    if (quoi === "js") console.log(JSON.stringify(await page.evaluate(a)));
    if (quoi === "attendre") await page.waitForTimeout(+a);
    if (quoi === "pour") await page.waitForSelector(a, { timeout: 60000 });
    if (quoi === "voir") await page.screenshot({ path: `/tmp/photomaton/${nom}-${a}.png` });
  } catch (x) { console.error("ÉTAPE", e, x.message.slice(0, 300)); await page.screenshot({ path: `/tmp/photomaton/${nom}-echec.png` }); }
}
console.log(nom, Math.round((Date.now() - t0) / 1000), "s");
await nav.close(); serveur.close();

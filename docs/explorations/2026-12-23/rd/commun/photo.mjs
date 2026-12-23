/**
 * Photographier un prototype : `node photo.mjs page.html sortie.png --l 390 --h 844 [--fin 1] [--fait "code"] [--avance 2]`.
 * `--fait` et `--avance` se répètent, joués dans l'ordre ; `--photo chemin.png` prend une photo au milieu.
 */
import { chromium } from "playwright";
const [page, sortie, ...reste] = process.argv.slice(2);
const opt = { l: 390, h: 844, fin: 1 };
const gestes = [];
for (let i = 0; i < reste.length; i += 2) {
  const [k, v] = [reste[i].slice(2), reste[i + 1]];
  if (["fait", "avance", "photo", "touche", "attend"].includes(k)) gestes.push([k, v]);
  else opt[k] = Number(v);
}
const n = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await n.newPage({ viewport: { width: opt.l, height: opt.h }, deviceScaleFactor: opt.fin, hasTouch: opt.l < 800 });
p.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU stall/.test(m.text()) && console.log(m.type(), m.text().slice(0, 600)));
p.on("pageerror", (e) => console.log("ERREUR", e.stack?.slice(0, 900)));
await p.goto(`file://${page}?pas&visages&nettete=${opt.fin}`);
await p.evaluate(() => document.fonts.ready);
await p.waitForFunction(() => window.__pret === undefined || window.__pret === true, null, { timeout: 90000 });
for (const [k, v] of gestes) {
  if (k === "avance") await p.evaluate((s) => window.__avance(s), Number(v));
  if (k === "fait") { const r = await p.evaluate(v); if (r !== undefined) console.log(JSON.stringify(r)); }
  if (k === "touche") await p.click(v);
  if (k === "attend") await p.waitForTimeout(Number(v));
  if (k === "photo") await p.screenshot({ path: v });
}
await p.screenshot({ path: sortie });
await n.close();

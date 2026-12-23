// Regarder une loge entière : node outils/loge.mjs maison [mine …]     → /tmp/loges/loge-<id>.png
//   HEURE=jour|soir|nuit  LACET=0.62  PENTE=0.42  DIST=17  L=1200 H=800  FIG=gobelin:0,0,1:0.5 (figurine : x,y,z : lacet ; plusieurs avec /)
import { chromium } from "@playwright/test";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { empaqueter, ICI, RACINE } from "./empaqueter.mjs";

const e = process.env;
fs.mkdirSync("/tmp/loges", { recursive: true });
const js = `/tmp/loges/essai-${process.pid}.js`;
await empaqueter("essai.ts", js);
const serveur = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (u === "/") return r.setHeader("content-type", "text/html").end("<!doctype html><body><canvas></canvas><script src=/essai.js></script></body>");
  const f = u === "/essai.js" ? js : u.startsWith("/loges/") ? path.join(ICI, u.slice(7)) : path.join(RACINE, "public", u);
  fs.existsSync(f) ? fs.createReadStream(f).pipe(r) : r.writeHead(404).end();
});
await new Promise((r) => serveur.listen(0, r));
const nav = await chromium.launch({ executablePath: e.CHEMIN_CHROMIUM ?? (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined), args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await nav.newPage();
page.on("pageerror", (x) => console.error(x.message));
page.on("console", (m) => console.log(m.text()));
await page.goto(`http://localhost:${serveur.address().port}/?visages`);
const nb = (k, d) => +(e[k] ?? d);
for (const id of process.argv.slice(2)) {
  const figurines = (e.FIG ?? "").split("/").filter(Boolean).map((t) => {
    const [i, p, lacet = "0.4", plus = "{}"] = t.split(":");
    const [x, y, z] = p.split(",").map(Number);
    return { id: i, o: { x, y, z, lacet: +lacet, ...JSON.parse(plus.replaceAll(";", ",").replaceAll("=", ":").replace(/(\w+):/g, '"$1":')) } };
  });
  const image = await page.evaluate((o) => window.loge(o), { id, heure: e.HEURE, l: nb("L", 1200), h: nb("H", 800), vue: { lacet: nb("LACET", 0.62), pente: nb("PENTE", 0.42), dist: nb("DIST", 17), ...(e.CIBLE ? { cible: e.CIBLE.split(",").map(Number) } : {}) }, figurines });
  fs.writeFileSync(e.SORTIE ?? `/tmp/loges/loge-${id}.png`, Buffer.from(image.split(",")[1], "base64"));
}
await nav.close();
serveur.close();
fs.unlinkSync(js);

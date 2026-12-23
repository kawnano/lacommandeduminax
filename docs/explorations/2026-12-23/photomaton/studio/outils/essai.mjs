// Rend des scènes sans l'interface : node essai.mjs <fichier.json> → /tmp/photomaton/essai-<i>.jpg. Le fichier : [{ l, h, n, s: Scene }]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
const ici = path.join(import.meta.dirname, ".."), page0 = "/tmp/page-essai-" + process.pid;
execFileSync("node", [path.join(ici, "construire.mjs")], { env: { ...process.env, ENTREE: "essai.ts", SORTIE: page0, LISIBLE: "1" }, stdio: "inherit" });
fs.writeFileSync(page0 + "/index.html", '<!doctype html><meta charset="utf-8"><canvas></canvas><script src="studio.js"></script>');
const serveur = http.createServer((q, r) => { const f = path.join(page0, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html" : f.endsWith(".js") ? "text/javascript" : "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message.slice(0, 900)));
page.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 600)));
await page.goto(`http://localhost:${serveur.address().port}/`);
const cas = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
fs.mkdirSync("/tmp/photomaton", { recursive: true });
for (const [i, c] of cas.entries()) {
  const r = await page.evaluate(({ s, l, h, n }) => essai(s, l, h, n), c).catch((e) => console.error(e.message.slice(0, 900)));
  if (!r) continue;
  fs.writeFileSync(`/tmp/photomaton/essai-${c.nom ?? i}.jpg`, Buffer.from(r.u.split(",")[1], "base64"));
  console.log(c.nom ?? i, "charge", Math.round(r.charge), "dessin", Math.round(r.dessin), "erreur", r.err);
}
await nav.close(); serveur.close();
fs.rmSync(page0, { recursive: true, force: true });

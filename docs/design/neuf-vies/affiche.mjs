// L'affiche des Neuf vies (public/jeux/neuf-vies/ville.webp) : une photo de la vraie ville du jeu, avec le Chat posé sur un balcon.
// node affiche.mjs [graine] [prise] [sortie]   À relancer quand la figurine du Chat ou des voisins change.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const racine = path.join(import.meta.dirname, "../../.."), [graine = "2725", prises = "20", sortie = path.join(racine, "public/jeux/neuf-vies/ville.webp")] = process.argv.slice(2);
const L = 480, H = 640, paquet = path.join(os.tmpdir(), `affiche-neuf-vies-${process.pid}.js`);
execFileSync(path.join(racine, "node_modules/.bin/esbuild"), ["--bundle", "--format=iife", "--global-name=NV", `--alias:@=${path.join(racine, "src")}`, '--define:process.env.NODE_ENV="production"', "--define:process.env.BANDE_VERSION=\"\"", `--outfile=${paquet}`, "--log-level=error"], {
  input: 'export * from "@/components/neuf-vies/scene"; export { Partie } from "@/lib/neuf-vies/jeu";', cwd: racine,
});
const serveur = http.createServer((q, r) => {
  const u = q.url.split("?")[0], f = u === "/nv.js" ? paquet : path.join(racine, "public", path.normalize(u));
  if (u === "/") return r.setHeader("content-type", "text/html"), r.end('<canvas></canvas><script src="/nv.js"></script>');
  if (!fs.existsSync(f)) return (r.statusCode = 404), r.end();
  r.end(fs.readFileSync(f));
}).listen(0);
const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await nav.newPage();
page.on("pageerror", (e) => console.log(e.message));
await page.goto(`http://localhost:${serveur.address().port}/`);
for (const n of prises.split(",")) {
  const url = await page.evaluate(async ({ graine, n, L, H }) => {
    const c = document.querySelector("canvas"), s = (window.scene ??= NV.creerScene(c));
    if (!window.pret) { await Promise.all(["chat", ...NV.VOISINS].map((id) => s.charger(id))); window.pret = true; }
    s.taille(L * 2, H * 2);
    const p = new NV.Partie(graine, { demo: true });
    while (p.p.plats.length <= n) p.p.prolonger(p.p.plats.at(-1).y + 20);
    const sur = p.p.plats[n];
    Object.assign(p.c, { x: sur.x, y: sur.y, sol: sur }); p.sur = sur;
    s.nouvelle(p);
    for (let i = 0; i < 3; i++) s.rendre(0.016, { fixe: true });
    return c.toDataURL();
  }, { graine: +graine, n: +n, L, H });
  await sharp(Buffer.from(url.split(",")[1], "base64")).resize(L, H).webp({ quality: 82 }).toFile(prises.includes(",") ? sortie.replace(/\.webp$/, `-${n}.webp`) : sortie);
}
await nav.close();
serveur.close();
fs.rmSync(paquet);

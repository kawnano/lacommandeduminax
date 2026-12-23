// Assemble la présentation interactive : node construire.mjs [dossier]   (sinon /tmp/bazar-page). Le dossier s'ouvre tel quel par un serveur.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { BAZAR, RACINE } from "./commun.mjs";

const sortie = process.argv[2] ?? "/tmp/bazar-page", pub = path.join(RACINE, "public"), page = path.join(BAZAR, "page");
for (const d of ["modeles", "figurines", "vignettes", "tetes", "polices"]) fs.mkdirSync(path.join(sortie, d), { recursive: true });
execFileSync(path.join(RACINE, "node_modules/.bin/esbuild"), [path.join(page, "bazar.ts"), "--bundle", "--format=iife", "--minify", "--target=es2022", `--alias:@=${path.join(RACINE, "src")}`, '--define:process.env.NODE_ENV="production"', '--define:process.env.BANDE_VERSION=""', `--outfile=${path.join(sortie, "bazar.js")}`], { stdio: "inherit" });

const src = (f) => fs.readFileSync(path.join(RACINE, "src/styles", f), "utf8");
const bungee = '@font-face{font-family:Bungee;src:url(polices/bungee.woff2) format("woff2");font-display:swap}';
fs.writeFileSync(path.join(sortie, "style.css"), [bungee, src("tokens.css"), src("composants.css"), src("progression.css"), fs.readFileSync(path.join(page, "style.css"), "utf8")].join("\n").replaceAll("url(/polices/", "url(polices/").replace(/url\(\/[^)]*\)/g, "none"));
fs.copyFileSync(path.join(page, "index.html"), path.join(sortie, "index.html"));
for (const p of ["bungee", "geologica-400", "geologica-600"]) fs.copyFileSync(path.join(pub, "polices", `${p}.woff2`), path.join(sortie, "polices", `${p}.woff2`));
for (const id of ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee", "base"]) {
  fs.copyFileSync(path.join(pub, "bande/visages", `${id}.corps`), path.join(sortie, "figurines", `${id}.bin`));
  fs.copyFileSync(path.join(pub, "bande/portraits", `${id}-128.webp`), path.join(sortie, "tetes", `${id}.webp`));
}
for (const f of fs.readdirSync(path.join(BAZAR, "figurines"))) fs.copyFileSync(path.join(BAZAR, "figurines", f), path.join(sortie, "figurines", f.replace(".corps", ".bin")));
for (const f of fs.readdirSync(path.join(BAZAR, "modeles"))) if (f.endsWith(".corps")) fs.copyFileSync(path.join(BAZAR, "modeles", f), path.join(sortie, "modeles", f.replace(".corps", ".bin")));
for (const f of fs.readdirSync(path.join(BAZAR, "vignettes"))) fs.copyFileSync(path.join(BAZAR, "vignettes", f), path.join(sortie, "vignettes", f));
const poids = fs.readdirSync(sortie, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => fs.statSync(path.join(f.parentPath, f.name)).size);
console.log(sortie, poids.length, "fichiers,", (poids.reduce((a, b) => a + b) / 1e6).toFixed(1), "Mo");

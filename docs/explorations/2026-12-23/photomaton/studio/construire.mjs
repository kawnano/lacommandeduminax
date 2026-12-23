// Assemble le studio : node construire.mjs → page/ (index.html, studio.js, modèles, décors, portraits). À ouvrir derrière un petit serveur.
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { BAZAR, LOGES } from "./outils/sources.mjs";
import { BRAS, NUES, peau } from "../figurines/sculptures.mjs";

const ici = import.meta.dirname, racine = path.join(ici, "../../../../.."), page = process.env.SORTIE ?? path.join(ici, "page");
fs.mkdirSync(path.join(page, "modeles"), { recursive: true });
for (const d of ["bazar", "decors", "origine", "portraits", "polices"]) fs.mkdirSync(path.join(page, d), { recursive: true });
// le squelette des figurines, d'après les sculptures (mêmes nombres, à la taille du modèle)
const os = Object.fromEntries(Object.entries(BRAS).map(([id, b]) => { const e = b.e ?? 1; return [id, { E: b.epaule.map((x) => +(x * e).toFixed(4)), a: b.a * e, b: b.b * e, r: b.r.map((x) => +(x * e).toFixed(4)), main: b.main * e, peau: peau(id) }]; }));
fs.writeFileSync(path.join(ici, "squelette.json"), JSON.stringify(os, null, 1) + "\n");
await build({ entryPoints: [path.join(ici, process.env.ENTREE ?? "interface.ts")], bundle: true, minify: !process.env.LISIBLE, format: "iife", target: "es2022", outfile: path.join(page, "studio.js"), alias: { "@": path.join(racine, "src") }, tsconfigRaw: "{}", logLevel: "warning" });
const copier = (de, vers) => { if (fs.existsSync(de)) fs.copyFileSync(de, path.join(page, vers)); else console.log("manque", vers); };
const modeles = path.join(ici, "../figurines/modeles"), decors = path.join(ici, "../decors");
for (const f of fs.readdirSync(modeles)) copier(path.join(modeles, f), "modeles/" + f);
for (const f of fs.readdirSync(decors)) if (f.endsWith(".decor")) copier(path.join(decors, f), "decors/" + f);
for (const id of Object.keys(os)) { copier(path.join(racine, `public/bande/visages/${id}.corps`), `origine/${id}.corps`); copier(path.join(racine, `public/bande/portraits/${id}-128.webp`), `portraits/${id}.webp`); copier(path.join(racine, `public/bande/entiere/${id}.webp`), `origine/${id}.webp`); }
for (const id of Object.keys(NUES)) copier(path.join(BAZAR, `figurines/${id}-nu.corps`), `origine/${id}-nu.corps`);
const bazar = JSON.parse(fs.readFileSync(path.join(ici, "bazar.json"), "utf8"));
for (const id of [...Object.keys(bazar.accessoires), ...Object.keys(bazar.compagnons)]) {
  const site = path.join(LOGES, `compagnons3d/${id}.corps`), a = fs.existsSync(site) && bazar.compagnons[id];
  copier(a ? site : path.join(BAZAR, `modeles/${id}.corps`), `bazar/${id}.corps`);
  copier(a ? path.join(racine, `public/bande/compagnons/${id}.webp`) : path.join(BAZAR, `vignettes/${id}.webp`), `bazar/${id}.webp`);
}
copier(path.join(ici, "index.html"), "index.html");
const css = (f) => fs.readFileSync(path.join(racine, "src/styles", f), "utf8").replaceAll("/polices/", "polices/");
fs.writeFileSync(path.join(page, "style.css"), css("tokens.css") + css("composants.css") + fs.readFileSync(path.join(ici, "style.css"), "utf8"));
for (const f of ["geologica-400", "geologica-600", "bowlby-one", "limelight"]) copier(path.join(racine, `public/polices/${f}.woff2`), `polices/${f}.woff2`);
fs.mkdirSync(path.join(page, "vignettes"), { recursive: true });
if (fs.existsSync(path.join(ici, "vignettes"))) for (const f of fs.readdirSync(path.join(ici, "vignettes"))) copier(path.join(ici, "vignettes", f), "vignettes/" + f);
let total = 0;
const compter = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? compter(path.join(d, f.name)) : (total += fs.statSync(path.join(d, f.name)).size); };
compter(page);
console.log("page :", (total / 1e6).toFixed(1), "Mo");

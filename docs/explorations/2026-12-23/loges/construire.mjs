// Construit la maquette dans dist/ : node construire.mjs        (les vignettes d'abord, si un objet a changé : node outils/vignettes.mjs ; et node outils/photos.mjs, si une loge a changé)
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { ICI, options, RACINE } from "./outils/empaqueter.mjs";
import { BAZAR, modeles } from "./outils/raretes.mjs";

const D = path.join(ICI, "dist");
fs.rmSync(D, { recursive: true, force: true });
fs.mkdirSync(D, { recursive: true });
const copier = (de, vers) => (fs.mkdirSync(path.dirname(path.join(D, vers)), { recursive: true }), fs.copyFileSync(de, path.join(D, vers)));
await build({ ...options, entryPoints: [path.join(ICI, "src/app.ts")], outfile: path.join(D, "app.js"), define: { ...options.define, FICHIERS: '"fichiers"' }, minifyWhitespace: true, minifySyntax: true });
for (const f of ["index.html", "styles.css"]) copier(path.join(ICI, f), f);
const P = path.join(RACINE, "public");
for (const f of ["bungee", "geologica-400", "geologica-600"]) copier(path.join(P, `polices/${f}.woff2`), `polices/${f}.woff2`);
const FIGURINES = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee"];
for (const f of FIGURINES) {
  copier(path.join(P, `bande/visages/${f}.corps`), `fichiers/bande/visages/${f}.bin`);
  copier(path.join(P, `bande/corps/${f}.corps`), `fichiers/bande/corps/${f}.bin`);
  for (const t of [128, 256]) copier(path.join(P, `bande/portraits/${f}-${t}.webp`), `fichiers/bande/portraits/${f}-${t}.webp`);
}
for (const f of ["course", "lucarne", "neuf", "poids", "bal", "plus", "tour", "etage", "balance", "nain", "contrat", "file", "tierlist"]) copier(path.join(P, `jeux/affiches/${f}.webp`), `fichiers/jeux/affiches/${f}.webp`);
for (const f of fs.readdirSync(path.join(ICI, "compagnons"))) copier(path.join(ICI, "compagnons", f), `fichiers/compagnons/${f.replace(".corps", ".bin")}`);
for (const f of modeles()) copier(path.join(BAZAR, `modeles/${f}.corps`), `fichiers/loges/bazar/${f}.bin`);
for (const f of fs.readdirSync(path.join(ICI, "vignettes"))) copier(path.join(ICI, "vignettes", f), `fichiers/vignettes/${f}`);
for (const f of fs.existsSync(path.join(ICI, "photos")) ? fs.readdirSync(path.join(ICI, "photos")) : []) copier(path.join(ICI, "photos", f), `fichiers/photos/${f}`);
const tout = fs.readdirSync(D, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
console.log(`${tout.length} fichiers, ${Math.round(tout.reduce((s, f) => s + fs.statSync(path.join(f.parentPath, f.name)).size, 0) / 1024)} Ko ; app.js ${Math.round(fs.statSync(path.join(D, "app.js")).size / 1024)} Ko`);

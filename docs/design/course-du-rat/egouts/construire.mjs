// Construit la maquette dans ./dist : la page, le jeu en un seul fichier, le rat, les polices.
// node docs/design/course-du-rat/hauteur/construire.mjs (depuis la racine du dépôt)
import { build } from "esbuild";
import { cpSync, mkdirSync } from "node:fs";
const ici = new URL(".", import.meta.url).pathname;
const racine = new URL("../../../../", import.meta.url).pathname;
mkdirSync(ici + "dist", { recursive: true });
await build({ entryPoints: [ici + "maquette.ts"], bundle: true, minify: true, format: "iife", target: "es2022", outfile: ici + "dist/maquette.js", logLevel: "warning" });
cpSync(ici + "page.html", ici + "dist/index.html");
cpSync(racine + "public/jeux/course-du-rat/rat.corps", ici + "dist/rat.corps");
for (const p of ["bungee.woff2", "geologica-400.woff2", "geologica-600.woff2"]) cpSync(racine + "public/polices/" + p, ici + "dist/" + p);
console.log("dist prêt");

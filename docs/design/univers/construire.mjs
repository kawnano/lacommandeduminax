// Assemble les deux maquettes : node docs/design/univers/construire.mjs [dossier] (sinon /tmp/univers)
// Produit <dossier>/mine et <dossier>/classe : à ouvrir directement, ou à publier. Rien de tout ça n'est gardé dans le dépôt.
// Les visages qui bougent viennent de la PR 124 : tant qu'elle n'est pas fusionnée, ils sont lus sur sa branche.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url)), racine = join(ici, "../../.."), sortie = process.argv[2] ?? "/tmp/univers";
const BRANCHE = "origin/claude/project-thread-ylq3o3";
const lire = (chemin) => (existsSync(join(racine, chemin)) ? readFileSync(join(racine, chemin)) : execFileSync("git", ["show", `${BRANCHE}:${chemin}`], { cwd: racine, maxBuffer: 1e8 }));
const JEUX = {
  mine: ["nain", "base", "gobelin", "chat", "parrain", "ours", "gorille"],
  classe: ["controleur", "nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"],
};
// Les visages : trois fichiers du site, réunis en un seul script.
const src = join(sortie, "src");
for (const f of ["src/components/figurines/visage3d.ts", "src/lib/expressions.ts", "src/lib/visages.ts"]) { mkdirSync(dirname(join(sortie, f)), { recursive: true }); writeFileSync(join(sortie, f), lire(f)); }
const esbuild = process.env.ESBUILD ?? join(racine, "node_modules/.bin/esbuild");
const visages = execFileSync(esbuild, [join(ici, "commun/visages.mjs"), "--bundle", "--format=iife", "--global-name=Visages", "--target=es2020", `--alias:@=${src}`], { encoding: "utf8", maxBuffer: 1e8 });
rmSync(src, { recursive: true });
for (const [jeu, ids] of Object.entries(JEUX)) {
  const d = join(sortie, jeu); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true });
  cpSync(join(ici, jeu), d, { recursive: true });
  for (const f of ["moteur.js", "ui.js", "ui.css"]) cpSync(join(ici, "commun", f), join(d, f));
  cpSync(join(ici, "../neuf-vies/maquette/briques.js"), join(d, "briques.js"));
  writeFileSync(join(d, "visages.js"), visages);
  mkdirSync(join(d, "polices"), { recursive: true });
  for (const p of ["geologica-400.woff2", "geologica-600.woff2"]) cpSync(join(racine, "public/polices", p), join(d, "polices", p));
  const M = ids.map((i) => `  "${i}": { corps: "${lire(`public/bande/visages/${i}.corps`).toString("base64")}", portrait: "data:image/webp;base64,${readFileSync(join(racine, `public/bande/portraits/${i}-128.webp`)).toString("base64")}" },`);
  writeFileSync(join(d, "modeles.js"), `// Fichier produit par construire.mjs : modèles 3D et portraits des figurines.\nwindow.MODELES = {\n${M.join("\n")}\n};\n`);
}
console.log("ok", sortie);

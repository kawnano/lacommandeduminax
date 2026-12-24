/**
 * node construire.mjs <dossier> : assemble la maquette prête à ouvrir (et à publier) dans <dossier>.
 * Les images, polices et couleurs du site ne sont pas recopiées dans le dépôt : elles viennent de public/ et de src/ à chaque assemblage,
 * comme les règles d'aujourd'hui (regles-du-site.js sort de src/lib/progression.ts et bazar.ts).
 */
import fs from "node:fs";
import path from "node:path";
import { enJavaScript } from "../simulation/site.mjs";

const ICI = import.meta.dirname;
const DEPOT = path.join(ICI, "../../../../..");
const sortie = path.resolve(process.argv[2] ?? "/tmp/progression");
const copier = (de, vers) => {
  fs.mkdirSync(path.dirname(path.join(sortie, vers)), { recursive: true });
  fs.copyFileSync(de, path.join(sortie, vers));
};
const dossier = (de, vers, garder = () => true) => {
  for (const f of fs.readdirSync(de, { recursive: true })) if (fs.statSync(path.join(de, f)).isFile() && garder(f)) copier(path.join(de, f), path.join(vers, f));
};

// On écrit par-dessus, sans jamais vider le dossier : il est choisi par celui qui lance.
fs.mkdirSync(sortie, { recursive: true });
for (const f of fs.readdirSync(ICI)) if (/\.(html|css|js)$/.test(f)) copier(path.join(ICI, f), f);
dossier(path.join(ICI, "images"), "images");
copier(path.join(ICI, "../simulation/moteur.mjs"), "moteur.js");
copier(path.join(ICI, "../simulation/resultats.json"), "resultats.json");
const { objets: OBJETS, familles } = JSON.parse(fs.readFileSync(path.join(ICI, "../simulation/catalogues.json"), "utf8"));
const dessines = JSON.parse(fs.readFileSync(path.join(ICI, "images/objets-tous.json"), "utf8"));
fs.writeFileSync(path.join(sortie, "catalogue.js"), `/** Les objets du Bazar et des loges, avec leur prix proposé ; \`n\` : leur place dans images/objets-tous.webp. */\nexport const FAMILLES = ${JSON.stringify(familles)};\nexport const OBJETS = ${JSON.stringify(OBJETS.map((o) => ({ ...o, n: dessines.indexOf(o.id) })))};\n`);
const sansImports = (t) => t.replace(/^import .*$/gm, "");
fs.writeFileSync(path.join(sortie, "regles-du-site.js"), `// Sorti tel quel de src/lib/progression.ts et src/lib/bazar.ts : les règles d'aujourd'hui.\n${sansImports(enJavaScript("progression.ts"))}\n${sansImports(enJavaScript("bazar.ts"))}`);
fs.writeFileSync(path.join(sortie, "tokens.css"), fs.readFileSync(path.join(DEPOT, "src/styles/tokens.css"), "utf8").replaceAll("/polices/", "polices/"));

const P = path.join(DEPOT, "public");
for (const f of ["bungee", "geologica-400", "geologica-600"]) copier(`${P}/polices/${f}.woff2`, `polices/${f}.woff2`);
const FIGURINES = "nain gobelin chat parrain randonneur coureur gorille ours durag".split(" ");
for (const f of FIGURINES) copier(`${P}/bande/entiere/${f}-2x.webp`, `site/entiere/${f}-2x.webp`), copier(`${P}/bande/portraits/${f}-256.webp`, `site/portraits/${f}-256.webp`);
dossier(`${P}/bande/compagnons`, "site/compagnons");
const poids = fs.readdirSync(sortie, { recursive: true }).reduce((s, f) => s + fs.statSync(path.join(sortie, f)).size, 0);
console.log(`${sortie} : ${Math.round(poids / 1024)} Ko`);

/** Fabrique la maquette dans un dossier prêt à publier : node maquette/construire.mjs <dossier>. Aucune ressource externe. */
import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";

const ICI = new URL("./", import.meta.url), RACINE = new URL("../../../../../", ICI), IMAGES = new URL("../images/", ICI);
const sortie = new URL(`file://${process.argv[2] ?? "/tmp/journal/maquette"}/`);
const chemin = (u) => fileURLToPath(u);
await rm(sortie, { recursive: true, force: true });
for (const d of ["images/decors", "images/decors-petit", "images/corps", "images/tetes", "images/portraits", "images/accueil", "polices"]) await mkdir(new URL(d, sortie), { recursive: true });
await build({ entryPoints: [chemin(new URL("app.ts", ICI))], bundle: true, minify: true, format: "esm", target: "es2022", outfile: chemin(new URL("app.js", sortie)) });
for (const f of ["index.html", "style.css"]) await cp(new URL(f, ICI), new URL(f, sortie));
for (const p of ["geologica-400", "geologica-600", "grenze-gotisch-800", "big-shoulders-800"]) await cp(new URL(`public/polices/${p}.woff2`, RACINE), new URL(`polices/${p}.woff2`, sortie));
// Les grandes images, et une petite version des décors pour les vignettes et le kiosque. (L'IA est prête, mais aucun ami inventé ne la porte.)
const illisibles = [];
const petite = async (dossier, largeur) => {
  await Promise.all((await readdir(new URL(dossier, IMAGES))).filter((f) => f.endsWith(".webp") && !f.startsWith("fee-")).map(async (f) => {
    await cp(new URL(`${dossier}/${f}`, IMAGES), new URL(`images/${dossier}/${f}`, sortie));
    if (largeur && !/^(objet|kiosque|temps|meteo)/.test(f)) await sharp(chemin(new URL(`${dossier}/${f}`, IMAGES))).resize(largeur).webp({ quality: 80, alphaQuality: 85 }).toFile(chemin(new URL(`images/${dossier}-petit/${f}`, sortie))).catch(() => illisibles.push(f));
  }));
};
await Promise.all([petite("decors", 640), petite("corps", 0), petite("tetes", 0), petite("accueil", 0)]);
for (const f of await readdir(new URL("public/bande/portraits/", RACINE))) if (/^(nain|gobelin|chat|parrain|randonneur|coureur|gorille|ours|durag|rat|arbitre|controleur|troll)-256\.webp$/.test(f)) await cp(new URL(`public/bande/portraits/${f}`, RACINE), new URL(`images/portraits/${f.replace("-256", "")}`, sortie));
if (illisibles.length) console.error("Images illisibles :", illisibles.join(", "));
console.log("Maquette prête :", chemin(sortie));

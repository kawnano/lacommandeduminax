// Réglages et cuisson d'un corps entier, repris par docs/design/expressions/nus.mjs, qui fait maintenant les modèles du site (puis au-repos.mjs).
// La figurine de l'accueil : transforme un personnage entier (pas seulement la tête) en modèle 3D léger pour le site.
// node cuire-corps.mjs [id…]   NOEL=1 : avec le bonnet de Noël (noel.mjs), dans <id>-noel.corps. Sans nom : les membres qui ont une phrase dans src/components/accueil/phrases.json.
// Sur un Mac, la carte graphique calcule en une minute ou deux ; sans carte graphique (serveur, session cloud), compter 3 à 5 minutes par personnage, 18 pour le randonneur.
// CHEMIN_CHROMIUM=/chemin/vers/chromium pour utiliser un Chromium déjà installé.
import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { avecNoel, habiller, suffixeNoel } from "./noel.mjs";

const ici = import.meta.dirname, racine = path.join(ici, "../../../.."), sortie = path.join(racine, "public/bande/corps");
const phrases = JSON.parse(fs.readFileSync(path.join(racine, "src/components/accueil/phrases.json"), "utf8"));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : [...new Set(phrases.map((p) => p.membre))];

// Le personnage entier tient dans une boule centrée vers 1,2 de haut (comme dans moteur.html).
// La grille part de l'arrière du personnage : rien n'est tranché. `k` réduit tout pour tenir dans le format des têtes.
// ECHELLE réduit le personnage autour de ses pieds : à 0,8 seul, le chat sur la tête du Chat et les oreilles du Coureur et de l'Ours
// sortaient par le haut du cadre de l'accueil et du profil, et les poings du Gorille par les côtés. Les pieds ne bougent pas (l'ombre reste dessous).
const ECHELLE = 0.9, CENTRE = 1.15 / ECHELLE, COUPE = -1.5, K = 0.8 / ECHELLE;
// Le détail : plus petit, plus fin et plus lourd. Avec ces réglages, un personnage pèse 80 à 120 Ko.
// À 0,04, la fourrure et les grandes surfaces montraient des facettes ; à 0,06, les petites pièces fines fondaient dans les grandes ; COULEUR garde les points là où seule la couleur change
// (albums de la doublure). Les motifs des tenues, eux, sont de vraies pièces (`pose` dans moteur.html) ; FINESSE simplifie moins
// celles qui mesurent moins de 1 ou qui sont minces (numéro, lacets, rayures).
const TOLERANCE = 0.035, MAX_ARETE = 0.35, NETTETE = 2, COULEUR = 4, FINESSE = 1;
// Les matières vont jusqu'à 41 (le compagnon du randonneur numérote les siennes à partir de 30) : on les passe toutes.
const MATIERES = 48, PASSES = 1024;

// Le format des fichiers est celui des têtes du logo (emballer, dans cuire.mjs) : on reprend la même fonction.
const source = fs.readFileSync(path.join(ici, "cuire.mjs"), "utf8");
// Un corps entier a plus de points qu'une tête : sa lumière est notée un peu moins finement (invisible à l'œil, 10 % plus léger).
const code = source.slice(source.indexOf("function emballer"), source.indexOf("const nav = await")).replace("(k === 10 ? 1 : k < 14 ? 2 : 4)", "(k === 10 ? 1 : k < 14 ? 4 : 16)");
const emballer = new Function("gzipSync", "Buffer", code + "; return emballer;")(gzipSync, Buffer);

const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const nav = await chromium.launch({ args: gpu, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.goto("file://" + path.join(ici, "moteur.html"));
await page.addScriptTag({ path: path.join(ici, "cuisson.js") });
fs.mkdirSync(sortie, { recursive: true });
for (const id of ids) {
  const t = Date.now();
  const src = (avecNoel() ? habiller(id) : fs.readFileSync(path.join(ici, id + ".glsl"), "utf8")).replace(/\/\/.*$/gm, "");
  const r = await page.evaluate((o) => globalThis.cuireTete(o), { id, src, boule: [CENTRE, COUPE, K], tolerance: TOLERANCE, nettete: NETTETE, maxArete: MAX_ARETE, couleur: COULEUR, finesse: FINESSE, matieres: MATIERES, passes: PASSES });
  for (const s of r.sommets) s[2] += COUPE / K; // le cuiseur compte la profondeur depuis la coupe : on la remet au centre
  const o = emballer(r);
  fs.writeFileSync(path.join(sortie, `${id}${suffixeNoel()}.corps`), o);
  console.log(id, r.sommets.length, "points,", r.triangles.length / 3, "triangles,", Math.round(o.length / 1024), "Ko,", Math.round((Date.now() - t) / 1000), "s");
}
await nav.close();
const empreinte = createHash("sha256");
for (const f of fs.readdirSync(sortie).sort()) empreinte.update(fs.readFileSync(path.join(sortie, f)));
fs.writeFileSync(path.join(racine, "src/components/accueil/corps.json"), JSON.stringify({ version: empreinte.digest("hex").slice(0, 8) }) + "\n");

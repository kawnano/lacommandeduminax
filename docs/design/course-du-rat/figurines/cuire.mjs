// Les figurines articulées de La course du rat : le rat et le contrôleur, debout et immobiles, en modèles 3D légers.
// Le jeu les fait courir lui-même (src/components/jeux/figurines-articulees.ts) : jambes, bras, tête et queue tournent
// autour des articulations de coureur-anime.glsl et controleur-anime.glsl, les mêmes que pour les anciennes planches.
// node cuire.mjs [rat] [controleur]   Sortie : public/jeux/course-du-rat/<nom>.corps (150 Ko environ chacun).
// Sur un Mac, une minute ; sans carte graphique, 3 à 5 minutes par figurine (CHEMIN_CHROMIUM=/opt/pw-browsers/chromium).
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const ici = import.meta.dirname, comptoir = path.join(ici, "../../comptoir/figurines"), racine = path.join(ici, "../../../..");
const sortie = process.env.SORTIE ?? path.join(racine, "public/jeux/course-du-rat");
const FIGURINES = { rat: "coureur-anime.glsl", controleur: "controleur-anime.glsl" };
// La pose de repos : debout, sans foulée. Les articulations du jeu partent de là.
const REPOS = { PHI: 0, FOULEE: 0, GROUPE: 0, GLISSE: 0, REGARD: 0, CHUTE: 0, TAMPON: 0 };
// Mêmes réglages que les figurines de l'accueil (cuire-corps.mjs), pour la même finesse et le même poids.
const reglages = fs.readFileSync(path.join(comptoir, "cuire-corps.mjs"), "utf8"), ligne = (nom) => reglages.match(new RegExp(`^const ${nom}.*$`, "m"))[0];
const { CENTRE, COUPE, K, TOLERANCE, MAX_ARETE, NETTETE, COULEUR, FINESSE, MATIERES, PASSES } = new Function(ligne("ECHELLE") + ligne("TOLERANCE") + ligne("MATIERES") + "return {CENTRE,COUPE,K,TOLERANCE,MAX_ARETE,NETTETE,COULEUR,FINESSE,MATIERES,PASSES};")();

const source = fs.readFileSync(path.join(comptoir, "cuire.mjs"), "utf8");
const code = source.slice(source.indexOf("function emballer"), source.indexOf("const nav = await")).replace("(k === 10 ? 1 : k < 14 ? 2 : 4)", "(k === 10 ? 1 : k < 14 ? 4 : 16)");
const emballer = new Function("gzipSync", "Buffer", code + "; return emballer;")(gzipSync, Buffer);

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(FIGURINES);
const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const nav = await chromium.launch({ args: gpu, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.goto("file://" + path.join(comptoir, "moteur.html"));
await page.addScriptTag({ path: path.join(comptoir, "cuisson.js") });
for (const id of ids) {
  const t = Date.now();
  let src = fs.readFileSync(path.join(ici, FIGURINES[id]), "utf8");
  for (const [k, v] of Object.entries(REPOS)) src = src.replace(new RegExp(`const float ${k}=[^;]*;`), `const float ${k}=${v.toFixed(4)};`);
  src = src.replace(/\/\/.*$/gm, "");
  const r = await page.evaluate((o) => globalThis.cuireTete(o), { id, src, boule: [CENTRE, COUPE, K], tolerance: TOLERANCE, nettete: NETTETE, maxArete: MAX_ARETE, couleur: COULEUR, finesse: FINESSE, matieres: MATIERES, passes: PASSES });
  for (const s of r.sommets) s[2] += COUPE / K;
  const o = emballer(r);
  fs.writeFileSync(path.join(sortie, `${id}.corps`), o);
  console.log(id, r.sommets.length, "points,", r.triangles.length / 3, "triangles,", Math.round(o.length / 1024), "Ko,", Math.round((Date.now() - t) / 1000), "s");
}
await nav.close();

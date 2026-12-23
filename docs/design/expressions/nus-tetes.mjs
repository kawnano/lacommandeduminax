// Les têtes seules, sans leur visage peint : pour la Tierlist, où chaque carte est une tête qui réagit.
// Même recette que nus.mjs (la peau est entière sous le visage, modelé en direct par src/components/figurines/visage3d.ts), mais on
// ne garde que la tête du modèle, entre //@tete et //@corps, comme le logo et les portraits : le menton est entier, rien n'est tranché.
//
//   node nus-tetes.mjs [id…]          tous, sans rien préciser   → public/bande/visages/tetes/<id>.corps
//   NOEL=1 node nus-tetes.mjs [id…]   avec le bonnet             → public/bande/visages/tetes/<id>-noel.corps
// Session cloud : CHEMIN_CHROMIUM=/opt/pw-browsers/chromium.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { avecNoel, habiller, suffixeNoel } from "../comptoir/figurines/noel.mjs";

const figurines = path.join(import.meta.dirname, "../comptoir/figurines"), racine = path.join(import.meta.dirname, "../../..");
const sortie = process.env.SORTIE ?? path.join(racine, "public/bande/visages/tetes");

const YEUX = "yeux(", SOURIRE = "sourire(", CILS = ["cap(q,vec3(.215,1.415", "cap(q,vec3(.195,1.425"];
/** Les pièces à retirer de chaque sculpture : un morceau de la ligne qui les pose. */
const TRAITS = {
  base: [YEUX, SOURIRE, "rc(q,vec3(.1,1.475"],
  nain: [YEUX, "risette(", "rc(tq,vec3(.1,1.485"],
  gobelin: ["ell(q-vec3(.18,1.35,.385)", "ell(q-vec3(.17,1.345", "length(p-vec3(.185,1.372", "length(p-vec3(-.155,1.372", "U(h,so,9)", SOURIRE, "rc(q,vec3(.12,1.07"],
  chat: ["ell(q-vec3(.175,1.375", "length(p-vec3(.195,1.406", "length(p-vec3(-.155,1.406", "rc(q,vec3(.115,1.508", "U(h,so*.8,12)"],
  parrain: [YEUX, "max(ell(q-vec3(.18,1.395", "rc(q,vec3(.09,1.49", "ell(p-vec3(0,1.165,.5)"],
  randonneur: [YEUX, "rc(p,vec3(.09,1.555", "rc(p,vec3(-.09,1.55", SOURIRE],
  coureur: [YEUX, "rc(q,vec3(.1,1.565", SOURIRE, "box(q-vec3(.03,1.215"],
  gorille: [YEUX, "rc(d,vec3(.055,.085", "U(h,bo*.7,10)"],
  ours: [YEUX, "U(h,(sc+", "ell(p-vec3(0,1.185,.5)"],
  durag: [YEUX, SOURIRE],
  fee: ["min(cap(y,", "max(length(vec2(length(s)"],
  arbitre: [YEUX, ...CILS, "rc(q,vec3(.08,1.49", "box(p-vec3(0,1.17,.43)"],
  controleur: [YEUX, "rc(q,vec3(.07,1.47"],
  dore: [YEUX, ...CILS, "rc(q,vec3(.1,1.475", SOURIRE],
  livreur: [YEUX, ...CILS, "rc(q,vec3(.1,1.49", SOURIRE],
  "pere-noel": [YEUX, "rc(q,vec3(.1,1.475", SOURIRE],
  rat: [YEUX, "rc(q,vec3(.08,1.56", "box(q-vec3(.026,1.1"],
  troll: [YEUX, "rc(q,vec3(.04,1.53", SOURIRE, "rc(q,vec3(.15,1.08"],
};
/** Où est la tête dans le modèle, quand elle n'est pas à sa place habituelle : `place` de src/lib/visages.ts. */
const PLACES = { nain: [0.81, 0, -0.2541, 0], gorille: [0.84, 0, 0.252, 0.2016], fee: [0.8, 0, 0, 0] };

/** Retire du modèle l'appel `U(…)` ou `yeux(…)` qui contient ce morceau. */
function retirer(src, morceau, id) {
  const fin = (i) => { let n = 0; for (let j = src.indexOf("(", i); j < src.length; j++) { if (src[j] === "(") n++; if (src[j] === ")" && !--n) return j + 1; } throw new Error(id + " : parenthèse"); };
  const trouves = [...src.matchAll(/\b(?:U|yeux)\([hk],/g)].filter((m) => { const appel = src.slice(m.index, fin(m.index)); return appel.includes(morceau); });
  if (!trouves.length) throw new Error(`${id} : « ${morceau} » introuvable`);
  for (const m of trouves.reverse()) { const f = fin(m.index); src = src.slice(0, m.index) + src.slice(src[f] === ";" ? f + 1 : f); }
  return src;
}

// Les réglages et le format sont ceux de cuire-corps.mjs : seul le visage est plus serré.
const reglages = fs.readFileSync(path.join(figurines, "cuire-corps.mjs"), "utf8");
const { ECHELLE, CENTRE, COUPE, K, TOLERANCE, MAX_ARETE, NETTETE, COULEUR, FINESSE, MATIERES, PASSES } = new Function(
  reglages.match(/^const ECHELLE.*$/m)[0] + reglages.match(/^const TOLERANCE.*$/m)[0] + reglages.match(/^const MATIERES.*$/m)[0] + "return {ECHELLE,CENTRE,COUPE,K,TOLERANCE,MAX_ARETE,NETTETE,COULEUR,FINESSE,MATIERES,PASSES};")();
void ECHELLE;
const source = fs.readFileSync(path.join(figurines, "cuire.mjs"), "utf8");
const emballer = new Function("gzipSync", "Buffer", source.slice(source.indexOf("function emballer"), source.indexOf("const nav = await")).replace("(k === 10 ? 1 : k < 14 ? 2 : 4)", "(k === 10 ? 1 : k < 14 ? 4 : 16)") + "; return emballer;")(gzipSync, Buffer);
/** Sur le visage, les arêtes restent courtes : c'est ce qui permet à la peau de se plier sans facettes. */
const ARETE_VISAGE = 0.03;
/** La tête seule : la fonction du logo, reprise telle quelle. Le compagnon du Randonneur vole à côté, comme sur son portrait. */
const tete = new Function("fs", "path", "ici", source.slice(source.indexOf("function tete"), source.indexOf("/** Range le modèle")) + "; return tete;")(fs, path, figurines);
const cuisson = fs.readFileSync(path.join(figurines, "cuisson.js"), "utf8").replace("> maxArete) return;", "> (globalThis.areteMax?.(V, a, maxArete) ?? maxArete)) return;");
if (!cuisson.includes("areteMax")) throw new Error("cuisson.js a changé : la limite des arêtes est introuvable");

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TRAITS);
const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const nav = await chromium.launch({ args: gpu, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.goto("file://" + path.join(figurines, "moteur.html"));
await page.addScriptTag({ content: cuisson });
fs.mkdirSync(sortie, { recursive: true });
for (const id of ids) {
  const t = Date.now();
  let src = avecNoel() ? habiller(id) : fs.readFileSync(path.join(figurines, id + ".glsl"), "utf8");
  src = "#define PORTRAIT\n" + tete(id, src);
  for (const morceau of TRAITS[id]) src = retirer(src, morceau, id);
  const r = await page.evaluate(({ place: [e, x, y, z], arete, ...o }) => {
    globalThis.areteMax = (V, a, max) => (Math.abs((V[a * 3] - x) / e) < 0.42 && Math.abs((V[a * 3 + 1] - y) / e - 1.33) < 0.36 && (V[a * 3 + 2] - z) / e > 0.12 ? arete * e : max);
    return globalThis.cuireTete(o);
  }, { place: PLACES[id] ?? [1, 0, 0, 0], arete: ARETE_VISAGE, id, src, boule: [CENTRE, COUPE, K], tolerance: TOLERANCE, nettete: NETTETE, maxArete: MAX_ARETE, couleur: COULEUR, finesse: FINESSE, matieres: MATIERES, passes: PASSES });
  for (const s of r.sommets) s[2] += COUPE / K;
  const o = emballer(r);
  fs.writeFileSync(path.join(sortie, `${id}${suffixeNoel()}.corps`), o);
  console.log(id + suffixeNoel(), r.sommets.length, "points,", r.triangles.length / 3, "triangles,", Math.round(o.length / 1024), "Ko,", Math.round((Date.now() - t) / 1000), "s");
}
await nav.close();

// Les morceaux des figurines rapides de la Tierlist (« Quelqu'un d'autre ») : une tête par coupe, et ce qu'on y ajoute (barbe,
// moustache, lunettes). Mêmes formes que l'atelier : elles sont lues dans src/components/atelier/moteur.ts, jamais recopiées.
// Le visage n'est pas peint : il est modelé en direct (src/components/figurines/visage3d.ts). Les couleurs sont des repères
// (REPERES de src/lib/figurine-rapide.ts), remplacés par celles de la personne au moment d'assembler (src/lib/figurine-rapide-modele.ts).
//
//   node tetes-rapides.mjs [nom…]   tous, sans rien préciser   → public/bande/visages/rapides/<nom>.corps
// Session cloud : CHEMIN_CHROMIUM=/opt/pw-browsers/chromium, moins d'une minute par morceau, un quart d'heure pour les boucles.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const racine = path.join(import.meta.dirname, "../../.."), figurines = path.join(racine, "docs/design/comptoir/figurines");
const sortie = process.env.SORTIE ?? path.join(racine, "public/bande/visages/rapides");
const lire = (f) => fs.readFileSync(f, "utf8");

/** Le rang de chaque forme dans le moteur de l'atelier (FORMES de src/lib/atelier.ts). `garde` : la seule matière à garder. */
const MORCEAUX = {
  aucun: { uCh: 0 }, courts: { uCh: 2 }, boucles: { uCh: 3 }, longs: { uCh: 4 }, queue: { uCh: 6 }, couettes: { uCh: 7 }, carre: { uCh: 8 }, frange: { uCh: 9 },
  moustache: { uCh: 0, uBa: 1, garde: "barbe" }, barbe: { uCh: 0, uBa: 2, garde: "barbe" }, lunettes: { uCh: 0, uLu: 1, garde: "lunettes" },
};
const REPERES = Object.fromEntries([...lire(path.join(racine, "src/lib/figurine-rapide.ts")).matchAll(/^ {2}(peau|cheveux|barbe|lunettes): \[(.+?)\],$/gm)].map(([, nom, c]) => [nom, c.split(",").map(Number)]));
if (Object.keys(REPERES).length !== 4) throw new Error("REPERES introuvables dans src/lib/figurine-rapide.ts");

// La tête de l'atelier, sans les traits du visage (ils sont entre #ifndef VIVANT et #endif).
const moteur = lire(path.join(racine, "src/components/atelier/moteur.ts"));
const brut = moteur.slice(moteur.indexOf(" // tête\n"), moteur.indexOf(" // sur la tête"));
if (brut.length < 2000) throw new Error("La tête de l'atelier est introuvable dans moteur.ts");
const lignes = [];
let etat = "garde";
for (const l of brut.split("\n")) {
  if (l.startsWith("#ifdef") || l.startsWith("#ifndef")) etat = "saute";
  else if (l.startsWith("#else")) etat = "garde";
  else if (l.startsWith("#endif")) etat = "garde";
  else if (etat === "garde") lignes.push(l);
}
// Sans corps pour les cacher, les cheveux longs se refermeraient sous le menton : ici, ils s'arrêtent net.
const tete = lignes.join("\n"), coupe = "if(uCh==4||uCh==9)ch=smax(ch,.88-p.y,.03);", ou = "ch=max(ch,sous);U(h,(ch+(uCh==9";
if (tete.split(ou).length !== 2) throw new Error("Les cheveux de l'atelier ont changé dans moteur.ts");
const formesTete = tete.replace(ou, coupe + ou);
const rb2 = moteur.match(/^float rb2\(.*$/m)[0];
const vec = (c) => `vec3(${c.map((x) => x.toFixed(4)).join(",")})`;
function sculpture({ uCh, uBa = 0, uLu = 0 }) {
  return `const int uCh=${uCh},uBa=${uBa},uLu=${uLu},uCo=0,uOr=0,uLev=0,uSo=0,uCils=0;\n${rb2}\nH map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);\n${formesTete}\nreturn h;}
vec3 mat(int m,vec3 p,out float g){g=.5;if(m==1)return ${vec(REPERES.peau)};g=.35;if(m==2)return ${vec(REPERES.cheveux)};if(m==7)return ${vec(REPERES.barbe)};g=1.;return ${vec(REPERES.lunettes)};}`;
}

// Les réglages, la cuisson et le format sont ceux des têtes seules (docs/design/expressions/nus-tetes.mjs).
const reglages = lire(path.join(figurines, "cuire-corps.mjs"));
const { CENTRE, COUPE, K, TOLERANCE, MAX_ARETE, NETTETE, COULEUR, FINESSE, PASSES } = new Function(
  reglages.match(/^const ECHELLE.*$/m)[0] + reglages.match(/^const TOLERANCE.*$/m)[0] + reglages.match(/^const MATIERES.*$/m)[0] + "return {ECHELLE,CENTRE,COUPE,K,TOLERANCE,MAX_ARETE,NETTETE,COULEUR,FINESSE,MATIERES,PASSES};")();
const source = lire(path.join(figurines, "cuire.mjs"));
const emballer = new Function("gzipSync", "Buffer", source.slice(source.indexOf("function emballer"), source.indexOf("const nav = await")).replace("(k === 10 ? 1 : k < 14 ? 2 : 4)", "(k === 10 ? 1 : k < 14 ? 4 : 16)") + "; return emballer;")(gzipSync, Buffer);
const cuisson = lire(path.join(figurines, "cuisson.js")).replace("> maxArete) return;", "> (globalThis.areteMax?.(V, a, maxArete) ?? maxArete)) return;");
if (!cuisson.includes("areteMax")) throw new Error("cuisson.js a changé : la limite des arêtes est introuvable");
/** Sur le visage, les arêtes restent courtes : la peau s'y plie sans facettes. */
const ARETE_VISAGE = 0.03;

/** Ne garde que les triangles d'une matière, et renumérote leurs points. */
function trier({ sommets, triangles }, repere) {
  const sien = (i) => repere.every((x, k) => Math.abs(sommets[i][6 + k] - x) < 0.002), numero = new Map(), s = [], t = [];
  for (let f = 0; f < triangles.length; f += 3) {
    const c = triangles.slice(f, f + 3);
    if (!c.every(sien)) continue;
    for (const i of c) { if (!numero.has(i)) { numero.set(i, s.length); s.push(sommets[i]); } t.push(numero.get(i)); }
  }
  return { sommets: s, triangles: t };
}

const noms = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MORCEAUX);
const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const nav = await chromium.launch({ args: gpu, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.goto("file://" + path.join(figurines, "moteur.html"));
await page.addScriptTag({ content: cuisson });
fs.mkdirSync(sortie, { recursive: true });
for (const nom of noms) {
  const t = Date.now(), { garde, ...formes } = MORCEAUX[nom];
  let r = await page.evaluate(({ arete, ...o }) => {
    globalThis.areteMax = (V, a, max) => (Math.abs(V[a * 3]) < 0.42 && Math.abs(V[a * 3 + 1] - 1.33) < 0.36 && V[a * 3 + 2] > 0.12 ? arete : max);
    return globalThis.cuireTete(o);
  }, { arete: ARETE_VISAGE, id: "rapide-" + nom, src: sculpture(formes), boule: [CENTRE, COUPE, K], tolerance: TOLERANCE, nettete: NETTETE, maxArete: MAX_ARETE, couleur: COULEUR, finesse: FINESSE, matieres: 11, passes: +(process.env.PASSES ?? PASSES) });
  if (garde) r = trier(r, REPERES[garde]);
  for (const s of r.sommets) s[2] += COUPE / K;
  const o = emballer(r);
  fs.writeFileSync(path.join(sortie, `${nom}.corps`), o);
  console.log(nom, r.sommets.length, "points,", r.triangles.length / 3, "triangles,", Math.round(o.length / 1024), "Ko,", Math.round((Date.now() - t) / 1000), "s");
}
await nav.close();

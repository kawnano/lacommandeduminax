// Transforme une sculpture (objets/<id>.glsl) en objet 3D léger, au format des figurines du site, avec ses pièces mobiles.
//   node cuire.mjs <id…>      sans nom : tous ceux dont la sculpture a changé.   Une à trois minutes par objet sans carte graphique.
// Sortie : modeles/<id>.corps = un .corps du site (tous les moteurs du site le lisent tel quel), suivi d'une colonne « pièce » par point :
// la matière numéro m appartient à la pièce m/10 (1 à 9 : le corps, 11 à 19 : la pièce 1…). FORMAT.md raconte la suite.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { BAZAR, FIGURINES, lire, ouvrir, sansNotes, SCULPTURES } from "./commun.mjs";

const sortie = path.join(BAZAR, "modeles"), memoire = path.join(sortie, "empreintes.json");
fs.mkdirSync(sortie, { recursive: true });
const lireFaits = () => (fs.existsSync(memoire) ? JSON.parse(fs.readFileSync(memoire, "utf8")) : {});
const empreinte = (s) => createHash("sha256").update(s).digest("hex").slice(0, 10);

// Mêmes réglages que les figurines (cuire-corps.mjs) : un objet se pose dans leur repère sans rien convertir.
const ECHELLE = 0.9, CENTRE = 1.15 / ECHELLE, COUPE = -1.5, K = 0.8 / ECHELLE;
const PASSES = Number(process.env.PASSES ?? 640);
const source = fs.readFileSync(path.join(FIGURINES, "cuire.mjs"), "utf8");
const emballer = new Function("gzipSync", "Buffer", source.slice(source.indexOf("function emballer"), source.indexOf("const gpu =")).replace("(k === 10 ? 1 : k < 14 ? 2 : 4)", "(k === 10 ? 1 : k < 14 ? 4 : 16)") + "; return emballer;")(gzipSync, Buffer);

// Le cuiseur des têtes, avec trois différences : seulement les matières de l'objet, une grille un peu plus large pour les grandes pièces,
// et ce qui est caché dans une pièce mobile est gardé (une aile qui se lève montre sa racine).
let cuisson = fs.readFileSync(path.join(FIGURINES, "cuisson.js"), "utf8");
const changer = (a, b) => { if (!cuisson.includes(a)) throw new Error("cuisson.js a changé : " + a); cuisson = cuisson.replace(a, () => b); };
changer("for (let m = 1; m <= matieres; m++) {", "for (const m of matieres) {");
changer("Math.min(0.006, Math.max(0.0025, taille / 100))", "Math.min(taille > 1.2 ? 0.009 : 0.0065, Math.max(0.0025, taille / 110))");
changer("(t.every(cache) ? douteux : vus).push(t)", "(t.every(cache) && !(mats[t[0]] >= 10 && t.every(valide)) ? douteux : vus).push(t)");
changer("return { triangles: T, sommets:", "return { pieces: S.map((i) => Math.floor(mats[i] / 10)), triangles: T, sommets:");

const demandes = process.argv.slice(2), faits = lireFaits();
const ids = demandes.length ? demandes : fs.readdirSync(SCULPTURES).filter((f) => f.endsWith(".glsl") && !f.startsWith("_")).map((f) => f.slice(0, -5)).filter((id) => faits[id] !== empreinte(sansNotes(lire(id))));
const { nav, page } = await ouvrir();
await page.addScriptTag({ content: cuisson });
for (const id of ids) {
  const t = Date.now(), src = sansNotes(lire(id)), matieres = [...new Set([...src.slice(src.lastIndexOf("vec3 mat(")).matchAll(/m==(\d+)/g)].map((m) => +m[1]))].sort((a, b) => a - b);
  try {
    const r = await page.evaluate((o) => globalThis.cuireTete(o), { id, src, boule: [CENTRE, COUPE, K], tolerance: Number(src.match(/TOLERANCE\s*=\s*([\d.]+)/)?.[1] ?? 0.03), nettete: 2, maxArete: 0.35, couleur: 4, finesse: 1, matieres, passes: PASSES });
    for (const s of r.sommets) s[2] += COUPE / K;
    if (r.sommets.length > 65000) throw new Error("trop de points : " + r.sommets.length);
    const brut = Buffer.concat([gunzipSync(emballer(r)), Buffer.from(r.pieces)]), o = gzipSync(brut, { level: 9 });
    fs.writeFileSync(path.join(sortie, `${id}.corps`), o);
    fs.writeFileSync(memoire, JSON.stringify({ ...lireFaits(), [id]: empreinte(src) }, null, 1) + "\n");
    console.log(id, r.sommets.length, "points,", r.triangles.length / 3, "triangles,", Math.max(...r.pieces) + 1, "pièces,", Math.round(o.length / 1024), "Ko,", Math.round((Date.now() - t) / 1000), "s");
  } catch (e) { console.error(id, String(e.message).slice(0, 1200)); }
}
await nav.close();

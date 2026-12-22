// node decor.mjs [essai|fin] : écrit travail/liste.json (jour et nuit de chaque immeuble d'immeubles.json),
// à calculer avec `node rendre.mjs travail/liste.json`, puis `python3 planche.py` pour la planche du jeu.
import fs from "node:fs";
import path from "node:path";
const D = import.meta.dirname, T = path.join(D, "travail");
fs.mkdirSync(T, { recursive: true });
const modele = fs.readFileSync(path.join(D, "facade.glsl"), "utf8");
const vec = (h) => { const n = parseInt(h.slice(1), 16); return `vec3(${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ((v / 255) ** 2.2).toFixed(3)).join(",")})`; };
export const PX = { essai: 40, fin: 128 };
export const hauteur = (b) => 2.35 + b.NE * 1.05 + 0.5 + (b.TOIT === 2 ? 0.45 : b.TOIT === 3 ? b.L * 0.3 + 0.25 : 1.33);
export function source(b, graine, nuit) {
  let s = modele;
  const r = { ...b, STORE: b.store ? 1 : 0, TOILE: b.store ?? "#000000", CADRE: b.CADRE ?? "#ffffff", PORTE: b.PORTE ?? b.BOIS };
  for (const k of ["L", "NE", "NF", "STYLE", "TOIT", "ARC", "VOLETS", "BALCON", "BOUTIQUE", "FLEURS", "STORE", "MUR", "VOLET", "BOIS", "CADRE", "PORTE", "TOILE"]) {
    const x = r[k] ?? 0;
    const v = typeof x === "string" ? vec(x) : k !== "L" ? String(x) : x.toFixed(2);
    const re = new RegExp(`(const (?:float|int|vec3) ${k}=)[^;]+;`);
    if (!re.test(s)) throw new Error(k);
    s = s.replace(re, `$1${v};`);
  }
  s = s.replace(/const float GRAINE=[^;]+;/, `const float GRAINE=${graine.toFixed(1)};`);
  return (nuit ? "#define NUIT 1\n" : "") + s;
}
const mode = process.argv[2] === "fin" ? "fin" : "essai";
const immeubles = JSON.parse(fs.readFileSync(path.join(D, "immeubles.json"), "utf8"));
const liste = [];
immeubles.forEach((b, i) => {
  const px = PX[mode], H = hauteur(b), SC = 0.27, d = 30;
  for (const nuit of [false, true]) {
    liste.push({ nom: `${b.id}${nuit ? "-nuit" : ""}`, src: source(b, i + 1, nuit), w: Math.round(b.L * px), h: Math.round(H * px), n: nuit ? (mode === "fin" ? 24 : 4) : mode === "fin" ? 64 : 8, angle: 0, zoom: d / (H * SC), vue: [0, d, (H * SC) / 2], sol: false, out: path.join(T, `${b.id}${nuit ? "-nuit" : ""}.png`) });
  }
});
fs.writeFileSync(path.join(T, "liste.json"), JSON.stringify(liste));
console.log(liste.length, "images");

// Le logo : transforme les têtes de la bande en modèles 3D légers pour le site.
// node cuire.mjs [id…]   NOEL=1 : avec le bonnet de Noël (noel.mjs), dans <id>-noel.tete   (macOS, pour la carte graphique ; ailleurs, rendu logiciel plus lent, CHEMIN_CHROMIUM=/chemin/vers/chromium au besoin)
import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { avecNoel, habiller, suffixeNoel } from "./noel.mjs";

const ici = import.meta.dirname, racine = path.join(ici, "../../../.."), sortie = path.join(racine, "public/bande");
const bande = JSON.parse(fs.readFileSync(path.join(ici, "bande.json"), "utf8"));
const seuls = process.argv.slice(2);

/** Ne garde que la tête d'un personnage : entre //@tete et //@corps. */
function tete(id, src = fs.readFileSync(path.join(ici, id + ".glsl"), "utf8")) {
  const debut = src.indexOf("H map(vec3 p){"), fin = src.indexOf("return h;}", debut) + 10, corps = src.slice(debut, fin).split("\n");
  let garde = false;
  const lignes = corps.slice(1).filter((l) => ((garde = l.includes("//@tete") || (garde && !l.includes("//@corps"))), garde));
  if (!garde) lignes.push(corps.at(-1));
  return (src.slice(0, debut) + corps[0] + "\n" + lignes.join("\n") + src.slice(fin)).replace(/\/\/.*$/gm, "");
}
/** Range le modèle en colonnes d'octets, en notant les écarts d'un point au suivant, puis compresse. */
function emballer({ sommets, triangles }) {
  // Une lumière invalide (NaN, vue en rendu logiciel sur les oreilles du nain) rendrait toute la tête noire : on la reprend des points voisins.
  const voisins = sommets.map(() => []);
  for (let i = 0; i < triangles.length; i += 3) for (let j = 0; j < 3; j++) voisins[triangles[i + j]].push(triangles[i + ((j + 1) % 3)], triangles[i + ((j + 2) % 3)]);
  for (let k = 3; k < sommets[0].length; k++)
    for (let tour = 0; tour < 20; tour++) {
      const faux = sommets.flatMap((s, i) => (Number.isFinite(s[k]) ? [] : [i]));
      if (!faux.length) break;
      const neuves = faux.map((i) => { const v = voisins[i].map((j) => sommets[j][k]).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b) / v.length : tour === 19 ? 0 : NaN; });
      faux.forEach((i, n) => { sommets[i][k] = neuves[n]; });
    }
  const n = sommets.length, plusGrand = (de, a) => sommets.reduce((g, s) => Math.max(g, ...s.slice(de, a).map(Math.abs)), 0), e = plusGrand(0, 3), l = plusGrand(10);
  const b = [], tete = Buffer.alloc(16); tete.writeUInt32LE(n, 0); tete.writeUInt32LE(triangles.length, 4); tete.writeFloatLE(e, 8); tete.writeFloatLE(l, 12); b.push(tete);
  // Un point nouveau se devine à partir des points déjà connus de son triangle : on ne note que l'écart.
  const parents = new Int32Array(n * 2).fill(-1);
  for (let i = 0, neuf = 0; i < triangles.length; i++) if (triangles[i] === neuf) { const f = i - (i % 3), c = [0, 1, 2].map((k) => triangles[f + k]).filter((x) => x < neuf); if (c.length) { parents[neuf * 2] = c[0]; parents[neuf * 2 + 1] = c.at(-1); } neuf++; }
  const prevu = (v, i) => (parents[i * 2] < 0 ? 0 : (v[parents[i * 2]] + v[parents[i * 2 + 1]]) >> 1);
  const colonne16 = (v) => { const bas = Buffer.alloc(v.length), haut = Buffer.alloc(v.length); v.forEach((x, i) => { const d = (x - prevu(v, i)) << 16 >> 16, z = ((d << 1) ^ (d >> 31)) & 0xffff; bas[i] = z & 255; haut[i] = z >> 8; }); b.push(bas, haut); };
  const colonne8 = (v) => { const o = Buffer.alloc(v.length); v.forEach((x, i) => { o[i] = (x - prevu(v, i)) & 255; }); b.push(o); };
  let neuf = 0; const ecarts = triangles.map((i) => { const x = neuf - i; if (!x) neuf++; return x; });
  b.push(Buffer.from(ecarts.map((x) => x & 255)), Buffer.from(ecarts.map((x) => x >> 8)));
  for (let k = 0; k < 3; k++) colonne16(sommets.map((s) => Math.round((s[k] / e) * 2047)));
  const oct = sommets.map(([, , , x, y, z]) => { const a = Math.abs(x) + Math.abs(y) + Math.abs(z); let u = x / a, v = y / a; if (z < 0) [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)]; return [Math.round(u * 127), Math.round(v * 127)]; });
  for (let k = 0; k < 2; k++) colonne8(oct.map((o) => o[k]));
  for (let k = 6; k < 9; k++) colonne8(sommets.map((s) => Math.round(Math.sqrt(Math.min(1, Math.max(0, s[k]))) * 255)));
  colonne8(sommets.map((s) => Math.round(Math.min(2, s[9]) * 127)));
  const pasLumiere = (k) => (k === 10 ? 1 : k < 14 ? 2 : 4);
  for (let k = 10; k < 19; k++) colonne8(sommets.map((s) => Math.round(((s[k] / l) * 63) / pasLumiere(k)) * pasLumiere(k)));
  return gzipSync(Buffer.concat(b), { level: 9 });
}
const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const nav = await chromium.launch({ args: gpu, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.goto("file://" + path.join(ici, "moteur.html"));
await page.addScriptTag({ path: path.join(ici, "cuisson.js") });
fs.mkdirSync(sortie, { recursive: true });
for (const b of bande) {
  if (seuls.length && !seuls.includes(b.id)) continue;
  const t = Date.now(), r = await page.evaluate((o) => globalThis.cuireTete(o), { id: b.id, src: avecNoel() ? tete(b.id, habiller(b.id)) : tete(b.id), boule: b.boule ?? [1.42, 0, 1], tolerance: b.precision ?? 0.0085, maxArete: 0.13, nettete: 4.5, passes: 1024 }), o = emballer(r);
  fs.writeFileSync(path.join(sortie, `${b.id}${suffixeNoel()}.tete`), o);
  console.log(b.nom, r.sommets.length, "points,", r.triangles.length / 3, "triangles,", Math.round(o.length / 1024), "Ko,", Math.round((Date.now() - t) / 1000), "s");
}
await nav.close();
const empreinte = createHash("sha256");
for (const b of bande) for (const s of ["", "-noel"]) { const f = path.join(sortie, `${b.id}${s}.tete`); if (fs.existsSync(f)) empreinte.update(fs.readFileSync(f)); }
fs.writeFileSync(path.join(racine, "src/components/site/bande.json"), JSON.stringify({ version: empreinte.digest("hex").slice(0, 8), ids: bande.map((b) => b.id) }) + "\n");

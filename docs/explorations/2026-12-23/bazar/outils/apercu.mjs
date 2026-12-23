// L'aperçu d'une sculpture sous plusieurs angles, en quelques secondes.
//   node apercu.mjs <id…>                 → /tmp/bazar/<id>.png     (PASSES=24 pour un grain plus fin, ANGLES=0.3,1.6 pour d'autres angles)
//   SUR=nain node apercu.mjs <id>         l'objet posé sur la tête d'une figurine (lunettes, chapeaux), tel que sculpté
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { FIGURINES, lire, ouvrir, sansNotes } from "./commun.mjs";

const ids = process.argv.slice(2), sortie = "/tmp/bazar", n = Number(process.env.PASSES ?? 12), sur = process.env.SUR, C = Number(process.env.COTE ?? 320);
const angles = (process.env.ANGLES ?? "0.3,-0.75,1.6,3.4").split(",").map(Number);
fs.mkdirSync(sortie, { recursive: true });
/** Deux sculptures en une : la figurine garde ses matières, l'objet prend les siennes à partir de 100. */
function poser(fig, objet) {
  const f = sansNotes(fs.readFileSync(path.join(FIGURINES, `${fig}.glsl`), "utf8")), nomme = (s, a, b) => s.replace(/\bH map\(/, `H ${a}(`).replace(/\bvec3 mat\(/, `vec3 ${b}(`);
  return nomme(f, "mapF", "matF") + nomme(objet.replace(/\bTAILLE\b/g, "TAILLEO"), "mapO", "matO") + "H map(vec3 p){H h=mapF(p),o=mapO(p);if(o.d<h.d){h=o;h.m+=100;}return h;}vec3 mat(int m,vec3 p,out float g){return m>=100?matO(m-100,p,g):matF(m,p,g);}";
}
const { nav, page } = await ouvrir();
for (const id of ids) {
  const t = Date.now(), objet = sansNotes(lire(id)), src = sur ? poser(sur, objet) : objet, vues = [];
  try {
    for (const angle of angles) {
      const u = await page.evaluate((a) => globalThis.rendre(a), { nom: id, src, w: C, h: Math.round(C * 1.25), n, angle, zoom: Number(process.env.ZOOM ?? 2.6), vue: [Number(process.env.HAUT ?? 0.9), 7.5, Number(process.env.VISE ?? 1.05)] });
      vues.push({ input: Buffer.from(u.split(",")[1], "base64"), left: vues.length * C, top: 0 });
    }
    await sharp({ create: { width: C * vues.length, height: Math.round(C * 1.25), channels: 4, background: "#e6dfcf" } }).composite(vues).png().toFile(`${sortie}/${id}.png`);
    console.log(id, Math.round((Date.now() - t) / 1000), "s", `${sortie}/${id}.png`);
  } catch (e) { console.error(id, e.message.slice(0, 1200)); }
}
await nav.close();

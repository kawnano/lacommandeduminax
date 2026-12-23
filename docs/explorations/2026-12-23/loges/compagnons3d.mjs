// Les compagnons du Bazar en vraie 3D : leurs sculptures (docs/design/comptoir/figurines/compagnons/<id>.glsl) deviennent des modèles
// légers au format des figurines (.corps), pour marcher dans une loge. Même cuisson que cuire-corps.mjs, sans rien changer au site.
//   CHEMIN_CHROMIUM=… node compagnons3d.mjs <id…>     sans nom : tous.     SORTIE=dossier (par défaut ./compagnons)
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const ici = import.meta.dirname, fig = path.join(ici, "../../../design/comptoir/figurines"), sortie = process.env.SORTIE ?? path.join(ici, "compagnons");
const ids = process.argv.slice(2);
if (!ids.length) ids.push(...fs.readdirSync(path.join(fig, "compagnons")).map((f) => path.basename(f, ".glsl")));
const ECHELLE = 0.9, CENTRE = 1.15 / ECHELLE, COUPE = -1.5, K = 0.8 / ECHELLE;
const source = fs.readFileSync(path.join(fig, "cuire.mjs"), "utf8");
const code = source.slice(source.indexOf("function emballer"), source.indexOf("const nav = await")).replace("(k === 10 ? 1 : k < 14 ? 2 : 4)", "(k === 10 ? 1 : k < 14 ? 4 : 16)");
const emballer = new Function("gzipSync", "Buffer", code + "; return emballer;")(gzipSync, Buffer);
const args = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const nav = await chromium.launch({ args, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.goto("file://" + path.join(fig, "moteur.html"));
await page.addScriptTag({ path: path.join(fig, "cuisson.js") });
fs.mkdirSync(sortie, { recursive: true });
for (const id of ids) {
  const t = Date.now(), f = path.join(sortie, `${id}.corps`);
  if (fs.existsSync(f)) continue;
  const src = fs.readFileSync(path.join(fig, "compagnons", `${id}.glsl`), "utf8").replace(/\/\/.*$/gm, "");
  try {
    // Un compagnon est montré petit : un peu moins de détail qu'une figurine.
    const r = await page.evaluate((o) => globalThis.cuireTete(o), { id, src, boule: [CENTRE, COUPE, K], tolerance: 0.045, nettete: 2, maxArete: 0.4, couleur: 4, finesse: 1, matieres: 48, passes: 512 });
    for (const s of r.sommets) s[2] += COUPE / K;
    const o = emballer(r);
    fs.writeFileSync(f, o);
    console.log(id, r.sommets.length, "points,", r.triangles.length / 3, "triangles,", Math.round(o.length / 1024), "Ko,", Math.round((Date.now() - t) / 1000), "s");
  } catch (e) { console.error(id, e.message.slice(0, 400)); }
}
await nav.close();

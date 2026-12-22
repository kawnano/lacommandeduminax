// Les planches 2D de La course du rat (appareils sans carte graphique) : rend chaque pose, les range, et met à jour leurs positions.
//   node poses.mjs [rat] [controleur] [attrape]   → public/jeux/course-du-rat/{rat,controleur,controleur-attrape}.webp et src/components/course-du-rat/poses.ts
// Sans carte graphique : cinq minutes en tout (CHEMIN_CHROMIUM=/opt/pw-browsers/chromium).
import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { debruiter } from "../../comptoir/figurines/debruiter.mjs";

const ici = import.meta.dirname, racine = path.join(ici, "../../../.."), sortie = path.join(racine, "public/jeux/course-du-rat"), positions = path.join(racine, "src/components/course-du-rat/poses.ts");
const L = 330, H = 440, ANCRE = [165, 368], ECHELLE = 0.8, PASSES = +(process.env.PASSES ?? 64), DOS = Math.PI;
const foulees = (nom, plus = {}) => Object.fromEntries([...Array(8).keys()].map((i) => [`${nom}-${i}`, { PHI: (i / 8) * Math.PI * 2, ...plus }]));
const POSES = {
  rat: {
    ...foulees("course"), ...foulees("regard", { REGARD: 1.9 }),
    "saut-0": { PHI: 1.2, GROUPE: 0.5 }, "saut-1": { GROUPE: 1 }, "glisse-0": { GLISSE: 0.35 }, "glisse-1": { GLISSE: 1 }, chute: { PHI: 2.6, FOULEE: 0.6, CHUTE: 0.4 },
    gauche: { PHI: 1.6, angle: DOS - 0.35 }, droite: { PHI: 4.7, angle: DOS + 0.35 },
  },
  controleur: foulees("course"),
};
const demandes = process.argv.slice(2).length ? process.argv.slice(2) : ["rat", "controleur", "attrape"];

const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const nav = await chromium.launch({ args: gpu, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.setContent(fs.readFileSync(path.join(ici, "../../comptoir/figurines/moteur.html"), "utf8").replace("sh=b[s]>0?", "sh=0&&b[s]>0?")); // sans ombre au sol
async function rendre(qui, { angle = DOS, ...poses }, o) {
  let src = fs.readFileSync(path.join(ici, qui === "rat" ? "coureur-anime.glsl" : "controleur-anime.glsl"), "utf8");
  for (const [k, v] of Object.entries(poses)) src = src.replace(new RegExp(`const float ${k}=[^;]*;`), `const float ${k}=${v.toFixed(4)};`);
  return debruiter(Buffer.from((await page.evaluate((a) => globalThis.rendre(a), { nom: qui + JSON.stringify(poses), src, angle, n: PASSES, ...o })).split(",")[1], "base64"));
}

for (const qui of demandes) {
  if (qui === "attrape") {
    // De face, le tampon levé : l'écran de fin.
    const image = await rendre("controleur", { FOULEE: 0, TAMPON: 1, angle: 0.28 }, { w: 510, h: 680, zoom: 2.9, vue: [0.55, 7.5, 1.13] });
    await sharp(image).trim({ background: "#0000", threshold: 1 }).resize({ height: 300 }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(path.join(sortie, "controleur-attrape.webp"));
    continue;
  }
  const large = 1400, cases = [], lignes = [];
  let x = 0, y = 0, rang = 0;
  for (const [nom, pose] of Object.entries(POSES[qui])) {
    // Même caméra que le jeu : derrière, et d'en haut.
    const { data, info } = await sharp(await rendre(qui, pose, { w: L, h: H, zoom: 2.9, vue: [3.2, 7.1, 1] })).trim({ background: "#0000", threshold: 1 }).png().toBuffer({ resolveWithObject: true });
    const { width: l, height: h } = info;
    if (x + l > large) { x = 0; y += rang + 2; rang = 0; }
    lignes.push(`  "${nom}": [${x}, ${y}, ${l}, ${h}, ${-info.trimOffsetLeft - ANCRE[0]}, ${-info.trimOffsetTop - ANCRE[1]}],`);
    cases.push({ input: data, left: x, top: y });
    x += l + 2;
    rang = Math.max(rang, h);
  }
  const planche = await sharp({ create: { width: large, height: y + rang, channels: 4, background: "#0000" } }).composite(cases).png().toBuffer();
  await sharp(planche).resize(large * ECHELLE, Math.round((y + rang) * ECHELLE), { fit: "fill" }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(path.join(sortie, `${qui}.webp`));
  const nom = `POSES_${qui.toUpperCase()}: Poses = {\n`, ts = fs.readFileSync(positions, "utf8"), debut = ts.indexOf(nom) + nom.length;
  fs.writeFileSync(positions, ts.slice(0, debut) + lignes.join("\n") + "\n" + ts.slice(ts.indexOf("};", debut)));
  console.log(qui, lignes.length, "poses");
}
await nav.close();

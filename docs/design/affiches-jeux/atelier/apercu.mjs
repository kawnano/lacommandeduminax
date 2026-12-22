// L'affiche habillée comme sur le site (pastille, titre, voile), aux trois tailles où on la voit : accueil au téléphone (188), page Jeux (225), accueil sur ordinateur (336).
//   node apercu.mjs <jeu> [jeu…]   lit /tmp/affiches/<jeu>.png (ou -fini.png s'il est plus récent) et <jeu>.json → /tmp/affiches/apercu-<jeu>.png
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const ici = import.meta.dirname, racine = path.join(ici, "../../../.."), css = fs.readFileSync(path.join(racine, "src/styles/accueil.css"), "utf8");
const police = (n) => `data:font/woff2;base64,${fs.readFileSync(path.join(fs.existsSync(path.join(racine, "public/polices", n + ".woff2")) ? path.join(racine, "public/polices") : ici, n + ".woff2")).toString("base64")}`;
const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM || "/opt/pw-browsers/chromium" });
for (const id of process.argv.slice(2)) {
  const j = JSON.parse(fs.readFileSync(path.join(ici, id + ".json"), "utf8"));
  const f = [`/tmp/affiches/${id}.png`, `/tmp/affiches/${id}-fini.png`].filter((x) => fs.existsSync(x)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
  const img = `data:image/png;base64,${fs.readFileSync(f).toString("base64")}`;
  const carte = (l) => `<div style="width:${l}px"><a class="carte-jeu" style="--fond-affiche:${j.fond};--encre:${j.encre};--titre:${j.titre};--voile:${j.voile};--taille-nom:${j.taille}cqi">
    <span class="cj-decor"><img src="${img}" style="inset:0;width:100%;height:100%;object-fit:cover;-webkit-mask-image:linear-gradient(#000 ${j.masque?.[0] ?? 52}%,rgb(0 0 0 / .12) ${j.masque?.[1] ?? 78}%)"></span>
    <span class="cj-haut"><span class="cj-joueurs">${j.joueurs}</span>${j.direct ? '<span class="cj-direct">En direct</span>' : ""}</span>
    <span class="cj-bas"><b class="carte-jeu-nom" style="font-family:T;text-shadow:${j.ombre ?? "none"}">${j.nom}</b><span class="carte-jeu-accroche">${j.accroche}</span></span></a></div>`;
  const p = await nav.newPage({ viewport: { width: 830, height: 480 }, deviceScaleFactor: 1.5 });
  await p.setContent(`<style>@font-face{font-family:T;src:url(${police(j.police)})}@font-face{font-family:G;src:url(${police("geologica-600")})}:root{--police:G;--r-carte:20px;--r-bouton:999px;--fort:600;--ombre-objet:0 10px 20px -10px rgb(0 0 0/.5)}*{box-sizing:border-box}body{margin:16px;display:flex;gap:16px;background:#e4e9ec;font-family:G}</style><style>${css}</style>${[188, 225, 336].map(carte).join("")}`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `/tmp/affiches/apercu-${id}.png` });
  await p.close();
}
await nav.close();

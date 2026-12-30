// Les images d'aperçu des liens (1200 x 630), faites avec les affiches 3D et les polices du site.
//   node docs/design/partage/atelier/liens.mjs [nom…]   → public/partage/liens/<nom>.jpg (toutes sans nom)
// Un jeu : son affiche à droite, son titre à gauche. En bas à gauche, une place vide où le serveur pose le code d'une invitation.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const racine = path.join(import.meta.dirname, "../../../.."), pub = path.join(racine, "public"), jeux = path.join(racine, "docs/design/affiches-jeux/atelier");
const url = (f, type) => `data:${type};base64,${fs.readFileSync(path.join(pub, f)).toString("base64")}`;
const image = (f) => url(f, "image/webp");
const police = (n) => url(`polices/${n}.woff2`, "font/woff2");
const affiche = (id) => image(`jeux/affiches/${id}-2x.webp`);

/** Le haut de l'affiche à montrer, en pixels de l'image finale (affiche de 760 x 1013) : les visages au milieu. */
const JEUX = {
  bal: { haut: 215 }, balance: { haut: 130 }, contrat: { haut: 150 }, course: { haut: 70 }, etage: { haut: 150 }, file: { haut: 60 }, lucarne: { haut: 110 },
  nain: { haut: 220 }, neuf: { haut: 190 }, plus: { haut: 180 }, poids: { haut: 70 }, tierlist: { haut: 100 }, tour: { haut: 150 },
};
const BAL = { nom: "Le bal masqué", accroche: "Qui est l'intrus ?", fond: "#0a231e", encre: "#f8edd6", titre: "#f8edd6", taille: 14.5, police: "rozha-one", ombre: "0 .4cqi 0 #b07f17" };
const fiche = (id) => (id === "bal" ? BAL : JSON.parse(fs.readFileSync(path.join(jeux, `${id}.json`), "utf8")));

const base = `@font-face{font-family:G;src:url(${police("geologica-600")})}@font-face{font-family:B;src:url(${police("bungee")})}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:G}`;

function jeu(id) {
  const j = fiche(id);
  // Le bord de l'ombre du titre est écrit en largeur d'affiche (cqi) : même épaisseur ici, au pixel.
  const ombre = j.ombre.replace(/([\d.]+)cqi/g, (_, n) => `${(Number(n) * 10).toFixed(1)}px`);
  const long = Math.max(...j.nom.split(" ").map((m) => m.length)), lignes = j.nom.length;
  const taille = Math.min(104, 640 / long, lignes > 18 ? 74 : 104) * (["rozha-one", "berkshire-swash", "big-shoulders-800", "grenze-gotisch-800"].includes(j.police) ? 1.18 : 1);
  return `<style>${base}@font-face{font-family:T;src:url(${police(j.police)})}
body{background:${j.fond};color:${j.encre}}
.a{position:absolute;right:0;top:${-JEUX[id].haut}px;width:760px;height:1013px;-webkit-mask-image:linear-gradient(90deg,transparent 0,rgb(0 0 0/.9) 17%,#000 24%)}
.t{position:absolute;left:64px;top:64px;width:520px}
h1{font:400 ${taille}px/.98 T;color:${j.titre};text-shadow:${ombre};text-wrap:balance}
p{margin-top:26px;font-size:34px;line-height:1.15;max-width:420px}</style>
<img class="a" src="${affiche(id)}"><div class="t"><h1>${j.nom}</h1><p>${j.accroche}</p></div>`;
}

/** Des affiches en éventail sous un grand titre. */
function eventail({ titre, taille, fond, encre, ombre, cartes, largeur, haut }) {
  const n = cartes.length, pas = (1200 - largeur + 60) / (n - 1);
  const c = cartes.map((src, i) => {
    const k = i - (n - 1) / 2;
    return `<img src="${src}" style="left:${-30 + i * pas}px;top:${haut + k * k * 7}px;width:${largeur}px;height:${(largeur * 4) / 3}px;rotate:${k * 3.4}deg;z-index:${20 - Math.abs(k) * 2}">`;
  });
  return `<style>${base}body{background:${fond};color:${encre}}img{position:absolute;object-fit:cover;object-position:50% 40%;border-radius:22px;box-shadow:0 0 0 6px #fff6e0,0 18px 34px -8px rgb(0 0 0/.65)}
h1{position:absolute;inset:44px 0 auto;text-align:center;font:400 ${taille}px/.95 B;text-shadow:${ombre}}</style><h1>${titre}</h1>${c.join("")}`;
}

const PAGES = {
  site: () =>
    eventail({
      titre: "La Commande<br>du Minax", taille: 108, fond: "radial-gradient(circle at 50% 30%,#e0402f,#a81d11 85%)", encre: "#fff6e0", ombre: "0 7px 0 #6d0f07", largeur: 262, haut: 296,
      cartes: [affiche("course"), affiche("poids"), affiche("bal"), image("bande/jungles/scene-courte.webp"), affiche("tour"), affiche("lucarne"), affiche("neuf")],
    }),
  jeux: () =>
    eventail({
      titre: "Les jeux", taille: 128, fond: "radial-gradient(circle at 50% 30%,#3b46c4,#141a5e 85%)", encre: "#ffd23f", ombre: "0 7px 0 #0b0f3c", largeur: 300, haut: 214,
      cartes: ["file", "nain", "course", "poids", "lucarne", "neuf"].map(affiche),
    }),
  recos: () => `<style>${base}body{background:#1a0f1c;color:#fff6e0}
.f{position:absolute;inset:0;width:1200px;height:800px;top:-60px;filter:blur(7px) brightness(.72);scale:1.04}
h1{position:absolute;inset:64px 0 auto;text-align:center;font:400 150px/1 B;color:#ffd23f;text-shadow:0 8px 0 #7a2413,0 18px 40px rgb(0 0 0/.6)}
p{position:absolute;inset:226px 0 auto;text-align:center;font-size:40px;text-shadow:0 3px 10px rgb(0 0 0/.8)}
.o{position:absolute;height:210px;filter:drop-shadow(0 18px 18px rgb(0 0 0/.6))}</style>
<img class="f" src="${image("recos/lieu-cinema.webp")}"><h1>Recos</h1><p>Films, sons, restos et bons plans</p>
${[["film", 60, 350, -8], ["disque", 290, 330, 6], ["tele", 500, 355, -4], ["burger", 730, 340, 7], ["livre", 940, 350, -7]].map(([n, x, y, r]) => `<img class="o" src="${image(`recos/${n}.webp`)}" style="left:${x}px;top:${y}px;rotate:${r}deg">`).join("")}`,
};
const TOUT = { ...PAGES, ...Object.fromEntries(Object.keys(JEUX).map((id) => [id, () => jeu(id)])) };

const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM || "/opt/pw-browsers/chromium" });
const p = await nav.newPage({ viewport: { width: 1200, height: 630 } });
for (const nom of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(TOUT)) {
  await p.setContent(TOUT[nom]());
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
  const png = await p.screenshot();
  const jpg = await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  fs.writeFileSync(path.join(pub, "partage/liens", `${nom}.jpg`), jpg);
  console.log(nom, Math.round(jpg.length / 1024), "Ko");
}
await nav.close();

// Assemble la page à essayer en un seul fichier : node docs/design/expressions/construire.mjs [sortie.html] (sinon /tmp/expressions.html)
// Le moteur du site (src/), son style, ses polices et les modèles des figurines sont recopiés dedans.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const racine = join(ici, "../../..");
const sortie = process.argv[2] ?? "/tmp/expressions.html";
const lire = (...c) => readFileSync(join(racine, ...c), "utf8");
const base64 = (...c) => readFileSync(join(racine, ...c)).toString("base64");
const police = (nom) => `data:font/woff2;base64,${base64("public/polices", nom)}`;

const moteur = execFileSync(
  join(racine, "node_modules/.bin/esbuild"),
  [join(ici, "moteur.ts"), "--bundle", "--format=iife", "--global-name=Moteur", "--minify", `--alias:@=${join(racine, "src")}`, '--define:process.env.NODE_ENV="production"'],
  { encoding: "utf8", maxBuffer: 1e8 },
);
const css = (lire("src/styles/tokens.css") + lire("src/styles/composants.css"))
  .replace(/url\(\/polices\/([\w-]+\.woff2)\)/g, (_, nom) => `url(${police(nom)})`)
  .replace(/url\(\/bande\/[^)]*\)/g, "none")
  .replaceAll("[data-theme=sombre]", ".sombre");
const ORDRE = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee", "rat", "controleur", "arbitre", "livreur", "troll", "pere-noel", "dore", "base"];
const donnees = Object.fromEntries(ORDRE.map((id) => [id, { corps: base64("public/bande/visages", `${id}.corps`), tete: `data:image/webp;base64,${base64("public/bande/portraits", `${id}-128.webp`)}` }]));

const page = lire("docs/design/expressions/page.src.html")
  .replace("/*STYLE*/", () => css)
  .replace("/*BUNGEE*/", () => police("bungee.woff2"))
  .replace("/*MOTEUR*/", () => moteur.replaceAll("</script", "<\\/script"))
  .replace("/*DONNEES*/", () => JSON.stringify(donnees));
writeFileSync(sortie, page);
console.log(sortie, Math.round(page.length / 1024), "Ko");

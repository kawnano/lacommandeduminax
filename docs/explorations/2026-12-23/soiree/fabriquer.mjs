// Refait les images de fichiers/ (affiches, têtes de la photo, plateau sans carte graphique) : node docs/explorations/2026-12-23/soiree/fabriquer.mjs [affiches|tetes|dessins|plat [nom]]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const ici = dirname(fileURLToPath(import.meta.url));
const racine = join(ici, "../../../..");
const INDEX = join(ici, "fichiers/plat/index.json");
mkdirSync(dirname(INDEX), { recursive: true });
if (!existsSync(INDEX)) writeFileSync(INDEX, "{}");
const js = execFileSync(join(racine, "node_modules/.bin/esbuild"), [join(ici, "src/fabriquer.ts"), "--bundle", `--alias:@=${join(racine, "src")}`, `--alias:server-only=${join(racine, "node_modules/server-only/empty.js")}`, '--define:process.env.NODE_ENV="production"', '--define:process.env.BANDE_VERSION=""'], { maxBuffer: 1e8 });
const serveur = createServer((q, r) => {
  const c = q.url.split("?")[0];
  if (c === "/") return r.writeHead(200, { "content-type": "text/html" }).end('<!DOCTYPE html><style>@font-face{font-family:"Bowlby One";src:url(/polices/bowlby-one.woff2)}</style><body><script src="/f.js"></script>');
  if (c === "/f.js") return r.writeHead(200, { "content-type": "text/javascript" }).end(js);
  const f = join(racine, "public", c);
  if (!existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200).end(readFileSync(f));
}).listen(0);
const navigateur = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM });
const ecrire = (dossier, images) => {
  mkdirSync(join(ici, "fichiers", dossier), { recursive: true });
  for (const [n, d] of Object.entries(images)) writeFileSync(join(ici, "fichiers", dossier, `${n}.webp`), Buffer.from(d.split(",")[1], "base64"));
  console.log(dossier, Object.keys(images).join(" "));
};
const lancer = async (appel) => {
  const page = await navigateur.newPage();
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(`http://localhost:${serveur.address().port}/?visages`);
  const r = await page.evaluate(`fabriquer.${appel}`);
  await page.close();
  return r;
};
const [, , voulu, un] = process.argv;
if (!voulu || voulu === "affiches") ecrire("affiches", await lancer("affiches(640,853)"));
if (!voulu || voulu === "tetes") ecrire("tetes", await lancer("tetes(224)"));
if (!voulu || voulu === "dessins") ecrire("dessins", await lancer("dessins(320,260)"));
if (!voulu || voulu === "plat") {
  const file = un ? [un] : ["fond", "quais", "objets", "bateau", "controleur", "fee", "nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"];
  const index = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, "utf8")) : {};
  await Promise.all(
    [0, 1, 2].map(async () => {
      for (let q; (q = file.shift()); ) {
        const r = await lancer(`plat(${JSON.stringify(q)})`);
        ecrire("plat", r.images);
        Object.assign(index, r.index);
      }
    }),
  );
  writeFileSync(INDEX, `{\n${Object.keys(index).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(index[k])}`).join(",\n")}\n}\n`);
}
await navigateur.close();
serveur.close();

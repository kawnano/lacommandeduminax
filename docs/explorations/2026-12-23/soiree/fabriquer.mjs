// Refait les images de fichiers/ (affiches et têtes de la photo) : node docs/explorations/2026-12-23/soiree/fabriquer.mjs [affiches|tetes]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const ici = dirname(fileURLToPath(import.meta.url));
const racine = join(ici, "../../../..");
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
await Promise.all(
  [["affiches", "affiches(640,853)"], ["tetes", "tetes(224)"]].filter(([n]) => !process.argv[2] || process.argv[2] === n).map(async ([dossier, appel]) => {
    const page = await navigateur.newPage();
    page.on("pageerror", (e) => console.error(e.message));
    await page.goto(`http://localhost:${serveur.address().port}/?visages`);
    const images = await page.evaluate(`fabriquer.${appel}`);
    mkdirSync(join(ici, "fichiers", dossier), { recursive: true });
    for (const [n, d] of Object.entries(images)) writeFileSync(join(ici, "fichiers", dossier, `${n}.webp`), Buffer.from(d.split(",")[1], "base64"));
    console.log(dossier, Object.keys(images).length);
  }),
);
await navigateur.close();
serveur.close();

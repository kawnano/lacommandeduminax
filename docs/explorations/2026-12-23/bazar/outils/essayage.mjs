// Toutes les figurines avec un objet, sur une seule image : pour régler les morphologies d'un coup d'œil.
//   node essayage.mjs <id>[+<id>…] …      → /tmp/bazar/essai-<ids>.png     TOURS=0,0.8,3.1 : les angles    QUI=nain,ours : quelques-unes
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { BAZAR, corps, ouvrir, RACINE } from "./commun.mjs";

const fiches = Object.fromEntries(["compagnons", "accessoires", "meubles"].flatMap((f) => JSON.parse(fs.readFileSync(path.join(BAZAR, "catalogue", `${f}.json`), "utf8"))).map((o) => [o.id, o]));
const qui = (process.env.QUI ?? "nain,gobelin,chat,parrain,randonneur,coureur,gorille,ours,durag,fee,base").split(","), tours = (process.env.TOURS ?? "0,0.8").split(",").map(Number), C = Number(process.env.COTE ?? 190);
const code = execFileSync(path.join(RACINE, "node_modules/.bin/esbuild"), [path.join(BAZAR, "page/essai.ts"), "--bundle", "--format=iife", `--alias:@=${path.join(RACINE, "src")}`, '--define:process.env.NODE_ENV="production"', '--define:process.env.BANDE_VERSION=""'], { encoding: "utf8", maxBuffer: 1e8 });
const { nav, page } = await ouvrir();
await page.setContent("<body></body>");
await page.addScriptTag({ content: code });
const b64 = (f) => fs.readFileSync(f).toString("base64");
for (const demande of process.argv.slice(2)) {
  const ids = demande.split("+"), t0 = Date.now(), vues = [];
  const objets = ids.map((id) => ({ fiche: fiches[id], brut: b64(path.join(BAZAR, "modeles", `${id}.corps`)) }));
  const tete = objets.every((o) => ["yeux", "crane"].includes(o.fiche.repere)) && !process.env.ENTIER;
  for (const [i, q] of qui.entries())
    for (const [j, tour] of tours.entries()) {
      const nom = await page.evaluate(([id, chapeau]) => window.tetePour(id, chapeau), [q, objets.find((o) => o.fiche.repere === "crane")?.fiche]);
      const u = await page.evaluate((o) => window.porter(o), { qui: q, corps: b64(corps(nom)), objets, l: C, h: C, cadre: tete ? 1.75 : 2.6, vise: tete ? (q === "nain" ? 1.05 : q === "fee" ? 1.25 : 1.6) : 1.15, tour, geste: process.env.GESTE ? JSON.parse(process.env.GESTE) : undefined });
      vues.push({ input: Buffer.from(u.split(",")[1], "base64"), left: i * C, top: j * C });
    }
  const f = `/tmp/bazar/essai-${demande.slice(0, 80)}.png`;
  await sharp({ create: { width: qui.length * C, height: tours.length * C, channels: 4, background: "#f0dca0" } }).composite(vues).png().toFile(f);
  console.log(f, Math.round((Date.now() - t0) / 1000), "s");
}
await nav.close();

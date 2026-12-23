// Regarder des objets de près : node outils/planche.mjs canape lit …      → /tmp/loges/planche.png (trois angles par objet)
//   NUIT=1 : la nuit, lampes allumées.  COULEUR=1 : la deuxième version.  SORTIE=fichier.png   VUES=0.5,-0.6   sans nom : la liste
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { empaqueter } from "./empaqueter.mjs";

const sortie = process.env.SORTIE ?? "/tmp/loges/planche.png";
fs.mkdirSync(path.dirname(sortie), { recursive: true });
const js = `/tmp/loges/planche-${process.pid}.js`;
await empaqueter("planche.ts", js);
const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined), args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await nav.newPage();
page.on("pageerror", (e) => console.error(e.message));
page.on("console", (m) => m.type() === "error" && console.error(m.text()));
await page.setContent("<!doctype html><body></body>");
await page.addScriptTag({ path: js });
fs.unlinkSync(js);
const ids = process.argv.slice(2);
if (!ids.length) console.log((await page.evaluate(() => window.liste())).join(" "));
else {
  const o = { ids, nuit: !!process.env.NUIT, couleur: +(process.env.COULEUR ?? 0), t: +(process.env.T ?? 0.4), ...(process.env.VUES ? { vues: process.env.VUES.split(",").map(Number) } : {}), ...(process.env.PENTE ? { pente: +process.env.PENTE } : {}) };
  const image = await page.evaluate((o) => window.planche(o), o);
  fs.writeFileSync(sortie, Buffer.from(image.split(",")[1], "base64"));
  console.log(sortie);
}
await nav.close();

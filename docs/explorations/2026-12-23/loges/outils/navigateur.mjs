// Ouvre un point d'entrée TypeScript dans un navigateur, avec les fichiers du site à leur adresse.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { empaqueter, ICI, RACINE } from "./empaqueter.mjs";
import { BAZAR } from "./raretes.mjs";

export async function ouvrir(entree) {
  fs.mkdirSync("/tmp/loges", { recursive: true });
  const js = `/tmp/loges/${path.basename(entree, ".ts")}-${process.pid}.js`;
  await empaqueter(entree, js);
  const serveur = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split("?")[0]);
    if (u === "/") return r.setHeader("content-type", "text/html").end("<!doctype html><body><script src=/essai.js></script></body>");
    const f = u === "/essai.js" ? js : u.startsWith("/loges/bazar/") ? path.join(BAZAR, "modeles", u.slice(13)) : u.startsWith("/loges/") ? path.join(ICI, u.slice(7)) : path.join(RACINE, "public", u);
    fs.existsSync(f) ? fs.createReadStream(f).pipe(r) : r.writeHead(404).end();
  });
  await new Promise((r) => serveur.listen(0, r));
  const nav = await lancer();
  const page = await nav.newPage();
  page.on("pageerror", (x) => console.error(x.message));
  page.on("console", (m) => !/GPU stall|404/.test(m.text()) && console.log(m.text()));
  await page.goto(`http://localhost:${serveur.address().port}/?visages`);
  return { page, fermer: async () => (await nav.close(), serveur.close(), fs.unlinkSync(js)) };
}
export const lancer = () =>
  chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined), args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

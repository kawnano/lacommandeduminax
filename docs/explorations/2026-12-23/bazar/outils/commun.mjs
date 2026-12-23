// Ce que partagent l'aperçu et la cuisson : le navigateur sans écran, les sources, les bouts de sculpture communs aux objets.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

export const BAZAR = path.join(import.meta.dirname, "..");
export const RACINE = path.join(BAZAR, "../../../..");
export const FIGURINES = path.join(RACINE, "docs/design/comptoir/figurines");
export const SCULPTURES = path.join(BAZAR, "objets");

/** La sculpture d'un objet, avec les outils communs (objets/_outils.glsl) devant. */
export function lire(id) {
  const outils = path.join(SCULPTURES, "_outils.glsl"), propre = path.join(SCULPTURES, `${id}.glsl`);
  const src = fs.readFileSync(fs.existsSync(propre) ? propre : path.join(FIGURINES, "compagnons", `${id}.glsl`), "utf8");
  return (fs.existsSync(outils) ? fs.readFileSync(outils, "utf8") : "") + src;
}
export const sansNotes = (s) => s.replace(/\/\/.*$/gm, "");

const binaire = process.env.CHEMIN_CHROMIUM ?? (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : null);

export async function ouvrir() {
  const args = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
  const nav = await chromium.launch({ args, ...(binaire ? { executablePath: binaire } : {}) });
  const page = await nav.newPage();
  page.on("pageerror", (e) => console.error(e.message.slice(0, 1500)));
  await page.goto("file://" + path.join(FIGURINES, "moteur.html"));
  return { nav, page };
}

/** Le corps 3D d'une figurine : celui du site, ou sa version tête nue (`ours-nu`) calculée ici. */
export const corps = (id) => (id.endsWith("-nu") ? path.join(BAZAR, "figurines", `${id}.corps`) : path.join(RACINE, "public/bande/visages", `${id}.corps`));

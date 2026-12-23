// Une aide pour essayer la maquette construite (dist/) dans un vrai navigateur, en faisant avancer son horloge à la main.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { ICI } from "./empaqueter.mjs";
import { lancer } from "./navigateur.mjs";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2" };
export const TAILLES = { tel: [390, 844], petit: [320, 640], couche: [844, 390], tablette: [820, 1180], pc: [1440, 900], portable: [1280, 720], grand: [1920, 1080], apercu: [1200, 800] };
export async function maquette() {
  const D = path.join(ICI, "dist");
  const serveur = http.createServer((q, r) => {
    const f = path.join(D, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html"));
    if (!f.startsWith(D) || !fs.existsSync(f)) return r.writeHead(404).end();
    r.setHeader("content-type", TYPES[path.extname(f)] ?? "application/octet-stream");
    fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => serveur.listen(0, r));
  const nav = await lancer();
  const erreurs = [];
  async function page(taille, params = "", { calme = false, finesse = 1 } = {}) {
    const [width, height] = TAILLES[taille];
    const tactile = ["tel", "petit", "couche", "tablette"].includes(taille);
    const c = await nav.newContext({ viewport: { width, height }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: finesse, reducedMotion: calme ? "reduce" : "no-preference" });
    const p = await c.newPage();
    p.setDefaultTimeout(6000);
    p.on("pageerror", (e) => erreurs.push(`${taille} : ${e.message}`));
    p.on("console", (m) => m.type() === "error" && erreurs.push(`${taille} : ${m.text()}`));
    await p.goto(`http://localhost:${serveur.address().port}/?visages&fige&${params}`, { timeout: 30000 });
    await p.waitForFunction(() => window.ouvrirLoges);
    p.avancer = async (s, pas = 0.05) => {
      // Seule la dernière image compte : les autres se calculent dans une toile minuscule.
      await p.evaluate(([s, pas]) => {
        const { moteur, avancer } = window.loges;
        const rendre = moteur.rendre;
        const n = Math.round(s / pas);
        for (let i = 0; i < n; i++) {
          if (i < n - 1) moteur.rendre = (q) => moteur.cadrer?.(q.vue);
          else moteur.rendre = rendre;
          avancer(pas);
        }
        moteur.rendre = rendre;
      }, [s, pas]);
    };
    /** Attend que tout soit chargé et posé. */
    p.pret = async () => {
      for (let i = 0; i < 40; i++) {
        await p.avancer(0.5);
        if (await p.evaluate(() => window.loges.etat().mode === "couloir" || (window.loges.decor.pret() && window.loges.gens().length > 0))) break;
        await p.waitForTimeout(150);
      }
      await p.waitForTimeout(500);
      await p.avancer(0.6);
    };
    p.photo = (nom) => p.screenshot({ path: `/tmp/loges/${nom}.png` });
    return p;
  }
  return { page, erreurs, fermer: async () => (await nav.close(), serveur.close()) };
}

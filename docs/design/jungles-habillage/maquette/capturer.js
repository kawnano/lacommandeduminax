// Copie les vrais écrans du site (mode simulation) dans un seul fichier : node capturer.js <sortie> [port propositions] [port nominations]
// La maquette part donc exactement de la structure actuelle, l'habillage se pose par-dessus.
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const fs = require("fs"), path = require("path");
const R = path.resolve(__dirname, "../../../..");
const [sortie, P = 3100, N = 3101] = process.argv.slice(2);
const codes = JSON.parse(fs.readFileSync(R + "/db/editions/2026-the-jungles.json", "utf8"));
const liste = [];
(function lire(x) { if (Array.isArray(x)) x.forEach(lire); else if (x && typeof x === "object") { if (x.code && x.etape !== "vote") liste.push(x.code); Object.values(x).forEach(lire); } })(codes);
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-proxy-server"] });
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const pages = {}, images = new Set();
  let coque = null;
  const feuilles = new Set();
  async function prendre(p, nom, url, avant) {
    await p.goto(url, { timeout: 60000 });
    await p.waitForSelector("main .questionnaire, main .affiche, main .editions, main .fin-cartes", { timeout: 30000 });
    await p.waitForFunction(() => !document.querySelector('main .danse'), null, { timeout: 12000 }).catch(() => {});
    await p.waitForTimeout(300);
    if (avant) await avant(p);
    (await p.$$eval('link[rel=stylesheet]', (l) => l.map((x) => x.href))).forEach((h) => feuilles.add(h));
    const r = await p.evaluate(() => {
      const m = document.querySelector("main"), k = m.cloneNode(true);
      k.querySelectorAll("script,template,[style*='display: none']").forEach((e) => e.remove());
      k.querySelectorAll("canvas").forEach((e) => e.remove());
      return { html: k.innerHTML.replace(/<!--.*?-->/g, ""), classe: m.className };
    });
    const actuel = new URL(p.url()).searchParams.get("q");
    if (nom === "?" ) { if (!actuel) return; nom = "q:" + actuel; }
    pages[nom] = r;
  }
  const lots = [[], [], []];
  liste.forEach((q, i) => lots[i % 3].push(q));
  await Promise.all([
    (async () => {
      const p = await c.newPage();
      await prendre(p, "accueil", `http://localhost:${P}/`);
      coque = await p.evaluate(() => {
        const t = (s) => { const e = document.querySelector(s)?.cloneNode(true); e?.querySelectorAll("canvas,script").forEach((x) => x.remove()); return e ? e.outerHTML.replace(/<!--.*?-->/g, "") : ""; };
        return { haut: t(".haut"), neige: t(".neige"), saison: t(".scene-saison"), html: { ...document.documentElement.dataset }, htmlClasse: document.documentElement.className, corps: document.body.className };
      });
      await prendre(p, "jungles", `http://localhost:${P}/jungles`);
      await prendre(p, "fin", `http://localhost:${P}/jungles?q=${liste.at(-1)}`, async (p) => { await p.click(".bas-questions .bouton"); await p.waitForSelector(".fin-cartes"); await p.waitForTimeout(3500); });
    })(),
    ...lots.map(async (l) => { const p = await c.newPage(); for (const q of l) await prendre(p, "?", `http://localhost:${P}/jungles?q=${q}`).catch((e) => console.log(q, String(e).slice(0, 90))); }),
    (async () => {
      const p = await c.newPage();
      await p.goto(`http://localhost:${N}/jungles?q=nommes`, { timeout: 90000 }); await p.waitForSelector(".piste button"); await p.waitForTimeout(1500);
      const n = await p.$$eval(".piste button", (x) => x.length);
      for (let i = 0; i < n; i++) {
        await p.click(`.piste li:nth-child(${i + 1}) button`); await p.waitForTimeout(250);
        pages["n:" + i] = await p.evaluate(() => ({ html: document.querySelector("main").innerHTML.replace(/<!--.*?-->|<script[\s\S]*?<\/script>/g, ""), classe: document.querySelector("main").className }));
      }
    })().catch((e) => console.log("nommés", String(e).slice(0, 120))),
  ]);
  const css = (await Promise.all([...feuilles].map((h) => fetch(h).then((r) => r.text())))).join("\n");
  const ordre = liste.filter((q) => pages["q:" + q]);
  fs.writeFileSync(sortie, JSON.stringify({ coque, css, pages, ordre }));
  console.log(Object.keys(pages).length, "écrans,", ordre.length, "questions,", (fs.statSync(sortie).size / 1e6).toFixed(1), "Mo");
  await b.close();
})();

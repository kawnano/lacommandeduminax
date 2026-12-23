// Capture les vraies pages du site (données simulées) pour la maquette : npm run dev, puis node capturer.mjs
import { chromium } from "playwright";
import { writeFileSync, mkdirSync } from "fs";
const PAGES = { accueil: "", jeux: "jeux", bazar: "bazar", profil: "profil", jungles: "jungles" };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? "/opt/pw-browsers/chromium" });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  mkdirSync(`${import.meta.dirname}/pages`, { recursive: true });
  for (const [nom, u] of Object.entries(PAGES)) {
    await p.goto(`http://localhost:3000/${u}`);
    await p.waitForTimeout(3000);
    const r = await p.evaluate(() => {
      const sans = (e) => {
        const c = e.cloneNode(true);
        c.querySelectorAll("script,template,link,style,next-route-announcer,nextjs-portal").forEach((x) => x.remove());
        return c.outerHTML;
      };
      const vu = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === "fixed");
      const css = [...document.styleSheets].map((s) => { try { return [...s.cssRules].map((x) => x.cssText).join("\n"); } catch { return ""; } }).join("\n");
      return {
        html: Object.fromEntries([...document.documentElement.attributes].map((a) => [a.name, a.value])),
        corps: document.body.className,
        haut: [...document.body.children].map((e) => `${e.tagName}.${e.className}`),
        main: vu("main").map(sans).join(""),
        reste: [...document.body.children].filter((e) => !e.matches("main,script,template,nextjs-portal,next-route-announcer")).map((e) => { const c = e.cloneNode(true); c.querySelectorAll("main,script,template").forEach((x) => x.remove()); return c.outerHTML; }).join(""),
        css,
      };
    });
    writeFileSync(`${import.meta.dirname}/pages/${nom}.html`, r.main);
    if (nom === "accueil") writeFileSync(`${import.meta.dirname}/pages/cadre.html`, r.reste);
    writeFileSync(`/tmp/w/css-${nom}.css`, r.css);
    console.log(nom, r.html, r.corps, r.haut, r.main.length, r.reste.length, r.css.length);
  }
  await b.close();
})();

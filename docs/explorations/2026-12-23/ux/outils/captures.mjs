// Photographie chaque écran à chaque format et mesure ce qui se mesure : défilement de côté, textes coupés ou recouverts,
// petites cibles, petits textes, erreurs de la page, règles d'accessibilité (axe-core, installé hors du dépôt : AXE=chemin).
// Usage : node captures.mjs <sortie> --formats=t390,pc --themes=clair,sombre --qui=membre,visiteur --pages=accueil,jeux
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const args = Object.fromEntries(process.argv.slice(3).map((a) => a.replace(/^--/, "").split("=")));
const SORTIE = process.argv[2];
const SITE = args.site ?? "http://localhost:3000";
const ETAT = args.etat ?? "/home/user/ux/etat";
const FORMATS = {
  t320: { width: 320, height: 568, tel: true },
  t390: { width: 390, height: 844, tel: true },
  safari: { width: 390, height: 664, tel: true },
  t430: { width: 430, height: 932, tel: true },
  couche: { width: 844, height: 390, tel: true },
  tablette: { width: 820, height: 1180, tel: true },
  pc: { width: 1366, height: 768 },
  grand: { width: 1920, height: 1080 },
  geant: { width: 2560, height: 1440 },
};
const PAGES = {
  accueil: "/", jungles: "/jungles", question: "/jungles?q=suite", editions: "/historique", palmares: "/historique/@2025", ceremonie: "/ceremonie",
  recap: "/recap/bande/@2025", jeux: "/jeux", classements: "/jeux/classements", bazar: "/bazar", profil: "/profil", atelier: "/profil/figurine", admin: "/admin",
  contrat: "/contrat", ecrire: "/contrat/ecrire", pile: "/contrat/pile",
  tierlist: "/tierlist", "tl-toutes": "/tierlist/toutes", "tl-creer": "/tierlist/creer", "tl-stats": "/tierlist/statistiques", "tl-membres": "/tierlist/@tl0", "tl-aclasser": "/tierlist/@tl1", "tl-mots": "/tierlist/@tl2",
  balance: "/jouer", file: "/jouer/file", nain: "/jouer/nain", etage: "/jouer/etage", course: "/jeux/course-du-rat", lucarne: "/jeux/lucarne", poids: "/jeux/poids-lourd",
  bal: "/jeux/bal-masque", plus: "/jeux/plus-ou-moins", neuf: "/jeux/neuf-vies", tour: "/jeux/tour-gobelin",
  connexion: "/connexion", inscription: "/inscription", reinit: "/reinitialiser", perdu: "/nulle-part",
};
const ids = JSON.parse(readFileSync(args.ids ?? "/home/user/ux/ids.json", "utf8"));
const adresse = (p) => PAGES[p].replace(/@(\w+)/, (_, k) => ids[k]);
const liste = (v, tout) => (v ? v.split(",") : tout);
const formats = liste(args.formats, Object.keys(FORMATS));
const themes = liste(args.themes, ["clair"]);
const quis = liste(args.qui, ["membre"]);
const pages = liste(args.pages, Object.keys(PAGES));
const axe = process.env.AXE ? readFileSync(process.env.AXE, "utf8") : null;
mkdirSync(SORTIE, { recursive: true });

function mesurer() {
  const l = window.innerWidth, h = window.innerHeight;
  const vu = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest("[aria-hidden=true],[inert]");
  const nom = (e) => `${e.tagName.toLowerCase()}${typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/).slice(0, 3).join(".") : ""}`;
  const texte = (e) => (e.getAttribute("aria-label") ?? e.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  const r = { cote: document.documentElement.scrollWidth - l, page: document.documentElement.scrollHeight / h, coupes: [], recouverts: [], hors: [], petits: [], cibles: [] };
  for (const e of document.querySelectorAll("body *")) {
    if (!vu(e)) continue;
    const propre = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (!propre) continue;
    const s = getComputedStyle(e), b = e.getBoundingClientRect();
    if (b.width < 3 || b.height < 3 || s.clipPath.includes("50%")) continue;
    if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && s.overflowX !== "visible") r.coupes.push(`${nom(e)} « ${texte(e)} » ${e.clientWidth}/${e.scrollWidth}`);
    if (parseFloat(s.fontSize) < 11.5) r.petits.push(`${nom(e)} « ${texte(e)} » ${s.fontSize}`);
    // Le texte lui-même (pas sa boîte) : hors de l'écran sur le côté, ou recouvert par autre chose.
    const plage = document.createRange();
    const n = [...e.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim().length > 1);
    plage.selectNodeContents(n);
    for (const t of [...plage.getClientRects()].slice(0, 2)) {
      if (t.bottom < 0 || t.top > h) continue;
      if ((t.right > l + 1 || t.left < -1) && !e.closest("ul,ol,[class*=carrousel],[class*=piste]")) r.hors.push(`${nom(e)} « ${texte(e)} » ${Math.round(t.left)}→${Math.round(t.right)}`);
      for (const f of [0.15, 0.5, 0.85]) {
        const x = t.left + t.width * f, y = t.top + t.height / 2;
        if (x < 0 || y < 0 || x > l || y > h) continue;
        const d = document.elementFromPoint(x, y);
        if (d && d !== e && !e.contains(d) && !d.contains(e) && !(getComputedStyle(e).pointerEvents === "none")) { r.recouverts.push(`${nom(e)} « ${texte(e)} » sous ${nom(d)}`); break; }
      }
    }
  }
  for (const e of document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]")) {
    if (!vu(e)) continue;
    const b = e.getBoundingClientRect(), z = e.labels?.[0]?.getBoundingClientRect() ?? b, a = getComputedStyle(e, "::before");
    if (b.width < 3) continue;
    const d = (v) => (a.position === "absolute" && v.endsWith("px") ? Math.max(0, -parseFloat(v)) : 0);
    const w = Math.max(b.width + d(a.left) + d(a.right), z.width), H = Math.max(b.height + d(a.top) + d(a.bottom), z.height);
    if (w < 43.5 || H < 43.5) r.cibles.push(`${nom(e)} « ${texte(e)} » ${Math.round(w)}×${Math.round(H)}`);
  }
  for (const k of ["coupes", "recouverts", "hors", "petits", "cibles"]) r[k] = [...new Set(r[k])].slice(0, 12);
  return r;
}

const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const f of formats) for (const theme of themes) for (const qui of quis) {
  const { tel, ...viewport } = FORMATS[f];
  const c = await nav.newContext({
    viewport, deviceScaleFactor: 1, isMobile: !!tel, hasTouch: !!tel, locale: "fr-FR", colorScheme: theme === "sombre" ? "dark" : "light",
    ...(qui === "visiteur" ? {} : { storageState: `${ETAT}/${qui}.json` }),
  });
  if (args.sansdecor) await c.addInitScript(() => localStorage.setItem("minax:decor", "non"));
  for (const p of pages) {
    const page = await c.newPage();
    const erreurs = [];
    page.on("console", (m) => m.type() === "error" && erreurs.push(m.text().slice(0, 200)));
    page.on("pageerror", (e) => erreurs.push("PLANTE " + e.message.slice(0, 200)));
    page.on("response", (x) => x.status() >= 400 && erreurs.push(`${x.status()} ${x.url().replace(SITE, "")}`));
    const nom = `${p}-${qui}-${f}-${theme}`;
    try {
      await page.goto(SITE + adresse(p), { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(Number(args.attente ?? 1600));
      const m = await page.evaluate(mesurer);
      let regles = [];
      if (axe) {
        await page.evaluate(axe);
        regles = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations.map((v) => ({ regle: v.id, gravite: v.impact, ou: v.nodes.slice(0, 5).map((n) => `${n.target.join(" ")} ${(n.any[0]?.message ?? n.failureSummary ?? "").slice(0, 160)}`) })));
      }
      await page.screenshot({ path: `${SORTIE}/${nom}.jpg`, type: "jpeg", quality: 80, fullPage: args.entier === "oui", animations: "allow", timeout: 20000 });
      appendFileSync(`${SORTIE}/mesures-${f}-${theme}.jsonl`, JSON.stringify({ nom, url: page.url().replace(SITE, ""), ...m, regles, erreurs: [...new Set(erreurs)] }) + "\n");
    } catch (e) {
      appendFileSync(`${SORTIE}/mesures-${f}-${theme}.jsonl`, JSON.stringify({ nom, echec: e.message.slice(0, 200) }) + "\n");
    }
    await page.close();
  }
  await c.close();
}
await nav.close();

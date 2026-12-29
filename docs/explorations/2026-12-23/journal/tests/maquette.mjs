/** La maquette dans un vrai navigateur, à toutes les tailles : node tests/maquette.mjs <dossier construit>. Rien ne dépasse, rien ne casse, les gestes marchent. */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const dossier = process.argv[2] ?? "/tmp/journal/maquette";
const TYPES = { html: "text/html", css: "text/css", js: "text/javascript", webp: "image/webp", woff2: "font/woff2" };
const serveur = createServer(async (q, r) => {
  const f = q.url.split("?")[0].replace(/^\/$/, "/index.html");
  try { const d = await readFile(dossier + decodeURIComponent(f)); r.writeHead(200, { "content-type": TYPES[f.split(".").pop()] ?? "text/plain" }); r.end(d); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const adresse = `http://localhost:${serveur.address().port}/`;
const navigateur = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? "/opt/pw-browsers/chromium" });
const erreurs = [];
const verifier = (ok, quoi) => { if (!ok) erreurs.push(quoi); };

/** Les textes coupés ou qui sortent de leur page, les boutons trop petits. */
const examiner = () => {
  const l = [];
  const dialogue = document.querySelector("dialog[open]");
  const zones = dialogue ? [dialogue] : [...document.querySelectorAll("#livre .page, #barre, .bande")];
  for (const z of zones) {
    const Z = z.getBoundingClientRect();
    for (const e of z.querySelectorAll("h1,h2,h3,h4,p,b,span,small,li,button")) {
      if (e.closest(".mini,.membres,.grappe,[hidden]") || !e.checkVisibility()) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const nom = `${e.tagName.toLowerCase()}.${e.className} « ${(e.textContent || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 28)} »`;
      if (r.left < Z.left - 1.5 || r.right > Z.right + 1.5) l.push(`dépasse en largeur : ${nom}`);
      if (!dialogue && (r.top < Z.top - 1.5 || r.bottom > Z.bottom + 1.5) && !e.closest(".quoi")) l.push(`dépasse en hauteur : ${nom}`);
      if (e.matches("#barre button, dialog button:not(.toucher)") && (r.width < 24 || r.height < 40)) l.push(`trop petit au doigt : ${nom} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    // Un visage n'est jamais sous un titre : le menton reste au-dessus des grandes lettres (sauf corps allongé).
    for (const g of z.querySelectorAll(".gens")) {
      if (g.closest(".mini,.petit,.coupure,.siens") || !g.checkVisibility() || g.src.includes("-ko.")) continue;
      const G = g.getBoundingClientRect();
      const milieu = G.top + G.height * Number(g.dataset.tete);
      const [haut, menton, gauche, droite] = [milieu - G.height * 0.09, milieu + G.height * 0.06, G.left + G.width * 0.35, G.right - G.width * 0.35];
      for (const m of z.querySelectorAll(".manchette,.titre-journal h1")) {
        if (m.matches("h1") && G.top < m.getBoundingClientRect().top) continue;
        const M = m.getBoundingClientRect();
        if (!m.matches("h1") && M.top < menton && M.bottom > haut && M.left < droite && M.right > gauche) l.push(`titre sur un visage : « ${m.textContent.slice(0, 20)} » ${Math.round(menton - M.top)} px`);
      }
      const P = (g.closest(".photo") ?? z).getBoundingClientRect();
      if (menton > P.bottom + 1 || haut < P.top - 1) l.push(`visage hors de la photo : ${g.src.split("/").pop()} ${Math.round(P.top - haut)} ${Math.round(menton - P.bottom)}`);
    }
    // La phrase de la une commence sous la photo, et s'arrête avant les petites nouvelles.
    const [une, phrase, bas] = [".une-photo", ".une-titre h3", ".appels .art"].map((q) => z.querySelector(q)?.getBoundingClientRect());
    if (une && phrase && phrase.left < une.right && phrase.top < une.bottom - 2) l.push(`phrase sur la photo : ${Math.round(une.bottom - phrase.top)} px`);
    const fin = z.querySelector(".une-titre")?.getBoundingClientRect();
    if (fin && bas && fin.bottom > bas.top + 2) l.push(`la une déborde sur les petites nouvelles : ${Math.round(fin.bottom - bas.top)} px`);
    // Une phrase n'est jamais coupée, un texte jamais plus petit que 13 pixels.
    for (const e of z.querySelectorAll(".corps,.petit p,.appels span,h3")) if (!e.closest(".mini") && e.checkVisibility() && e.clientHeight && getComputedStyle(e).overflowY === "hidden" && e.scrollHeight > e.clientHeight + 3) l.push(`phrase coupée : « ${e.textContent.slice(0, 30)} »`);
    for (const e of z.querySelectorAll("p,span,b,small,li,button")) if (!e.closest(".mini") && e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12.9) l.push(`trop petit à lire : « ${e.textContent.slice(0, 24)} »`);
    // Deux textes l'un sur l'autre dans une page.
    const t = [...z.querySelectorAll("h1,h2,h3,.appels b,.appels span,.corps,.tetiere span,.tetiere b,section li,.speciale")].filter((e) => !e.closest(".mini") && e.checkVisibility());
    for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
      if (t[i].contains(t[j]) || t[j].contains(t[i])) continue;
      const [a, b] = [t[i].getBoundingClientRect(), t[j].getBoundingClientRect()];
      const [w, h] = [Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)];
      if (w > 4 && h > Math.min(a.height, b.height) * 0.34) l.push(`se chevauchent : « ${t[i].textContent.slice(0, 24)} » et « ${t[j].textContent.slice(0, 24)} »`);
    }
  }
  if (document.documentElement.scrollWidth > innerWidth) l.push("la page défile en largeur");
  return [...new Set(l)];
};

const TAILLES = { "petit téléphone": [320, 568], téléphone: [390, 844], "grand téléphone": [430, 932], couché: [844, 390], tablette: [768, 1024], portable: [1280, 720], ordinateur: [1440, 900], "grand écran": [2560, 1440] };
await Promise.all(Object.entries(TAILLES).map(async ([nom, [width, height]]) => {
  const tactile = width < 900;
  const page = await navigateur.newPage({ viewport: { width, height }, hasTouch: tactile, isMobile: tactile, reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => erreurs.push(`${nom} : ${e.message}`));
  page.on("response", (r) => r.status() >= 400 && !r.url().endsWith("favicon.ico") && erreurs.push(`${nom} : introuvable ${r.url().split("/").pop()}`));
  page.on("request", (r) => !/^(http:\/\/localhost|data:|blob:)/.test(r.url()) && erreurs.push(`ressource externe : ${r.url()}`));
  await page.goto(adresse);
  await page.waitForFunction(() => globalThis.__journal);
  if (await page.locator("#plie").isHidden()) erreurs.push(`${nom} : pas de journal sur l'accueil`);
  const p = await page.locator("#plie").boundingBox();
  await page.mouse.click(p.x + p.width * 0.5, p.y + p.height * 0.22);
  verifier(await page.evaluate(() => document.body.classList.contains("lecture")), `${nom} : le journal ne s'ouvre pas depuis l'accueil`);
  const voir = async (ou) => { for (const x of await page.evaluate(examiner)) erreurs.push(`${nom}, ${ou} : ${x}`); };
  for (const graine of [0, 1, 2, 3, 4, 5]) {
    const n = await page.evaluate((g) => { const j = globalThis.__journal; j.s.graine = g; j.s.page = 0; j.calculer(); j.dessiner(); return document.querySelectorAll("#points button").length; }, graine);
    for (let i = 0; i < n; i++) { await page.evaluate((p) => { const j = globalThis.__journal; j.s.page = p; j.dessiner(); }, i); await voir(`histoire ${graine}, vue ${i + 1}`); }
  }
  await page.evaluate(() => { const j = globalThis.__journal; Object.assign(j.s, { recul: 3, dimanche: true, page: 0 }); j.calculer(); j.dessiner(); });
  for (const i of [0, 1, 2].slice(0, tactile || width < 900 ? 3 : 2)) { await page.evaluate((p) => { const j = globalThis.__journal; j.s.page = p; j.dessiner(); }, i); await voir(`dimanche, vue ${i + 1}`); }
  for (const calme of ["une", "aucune", "premier"]) for (const graine of [0, 1, 2]) {
    const n = await page.evaluate(([c, g]) => { const j = globalThis.__journal; Object.assign(j.s, { recul: 0, dimanche: false, page: 0, graine: g, calme: c }); j.calculer(); j.dessiner(); return document.querySelectorAll("#points button").length; }, [calme, graine]);
    for (let i = 0; i < n; i++) { await page.evaluate((p) => { const j = globalThis.__journal; j.s.page = p; j.dessiner(); }, i); await voir(`jour calme (${calme}), histoire ${graine}, vue ${i + 1}`); }
    if (calme !== "une") verifier(await page.locator("#nouveau").isHidden(), `${nom} : un jour calme annonce des nouvelles`);
  }
  await page.evaluate(() => { const j = globalThis.__journal; Object.assign(j.s, { calme: "", graine: 0, page: 0 }); j.calculer(); j.dessiner(); });

  // Les gestes : ouvrir la une, réagir, répondre, retirer, la fiche, le kiosque, l'édition spéciale.
  const clic = (q) => page.locator(q).first().click();
  await clic("#livre .une-titre .toucher");
  await voir("article");
  await clic("#ouvrir-reactions");
  await voir("choix de la réaction");
  await clic("[data-reagir=choc]");
  verifier(await page.locator(".deja .moi").count() === 1, `${nom} : la réaction ne se pose pas`);
  await clic("#coupure .puce");
  verifier(await page.locator("#fiche[open]").count() === 1, `${nom} : la fiche ne s'ouvre pas`);
  await voir("fiche");
  await clic("#fiche .croix");
  await clic("#barre [data-ouvrir=kiosque]");
  await voir("kiosque");
  await page.locator(".casier [data-numero]").nth(3).click();
  verifier(await page.locator("#livre .speciale").first().textContent() === "Le numéro du dimanche", `${nom} : le dimanche n'est pas au kiosque`);
  await clic("#kiosque-retour");
  await page.evaluate(() => document.querySelector("#barre [data-ouvrir=essais]").click());
  await voir("panneau d'essai");
  await clic("[data-evenement=raclee]");
  verifier(await page.locator("#livre .speciale").first().textContent() === "Édition spéciale", `${nom} : pas d'édition spéciale`);
  await voir("édition spéciale");
  await clic("#livre .une-titre .toucher");
  await page.locator("#reponse").fill("Le terrain penchait <b>beaucoup</b>");
  await page.locator("#repondre button").click();
  verifier((await page.locator(".reponses blockquote").allTextContents()).some((t) => t.includes("<b>beaucoup</b>")), `${nom} : la réponse ne s'affiche pas telle quelle`);
  await clic("[data-retirer]");
  verifier(await page.locator("#coupure .manchette").textContent() === "Censuré", `${nom} : l'article reste visible`);
  await voir("article retiré");
  await page.keyboard.press("Escape");
  verifier(await page.locator("#livre .une-titre .manchette").textContent() === "Censuré", `${nom} : la une garde l'article retiré`);

  // Tourner les pages : au doigt, au clavier, au bouton.
  const vue = () => page.evaluate(() => globalThis.__journal.s.page);
  const cadre = await page.locator("#livre").boundingBox();
  const [x, y] = [cadre.x + cadre.width * 0.9, cadre.y + cadre.height * 0.8];
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x - (cadre.width * 0.6 * i) / 8, y);
  await page.mouse.up(); await page.waitForTimeout(150);
  verifier((await vue()) === 1, `${nom} : le geste ne tourne pas la page`);
  verifier(await page.locator("dialog[open]").count() === 0, `${nom} : tourner la page ouvre un article`);
  await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(150);
  verifier((await vue()) === 0, `${nom} : la flèche ne revient pas`);
  await clic("#refermer");
  verifier(await page.locator("#plie").isVisible(), `${nom} : refermer ne ramène pas à l'accueil`);
  await page.close();
}).map((essai, i) => essai.catch((e) => erreurs.push(`${Object.keys(TAILLES)[i]} : ${e.message.split("\n").slice(0, 3).join(" ")}`))));
await navigateur.close();
serveur.close();
const uniques = [...new Set(erreurs)];
console.log(uniques.length ? uniques.join("\n") : `Tout va bien : ${Object.keys(TAILLES).length} tailles d'écran.`);
process.exitCode = uniques.length ? 1 : 0;

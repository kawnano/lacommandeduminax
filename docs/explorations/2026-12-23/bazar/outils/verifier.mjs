// Les tests de la présentation : le catalogue tient debout, puis la page est jouée avec de vrais clics.   node verifier.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "@playwright/test";
import { BAZAR } from "./commun.mjs";

const lire = (f) => JSON.parse(fs.readFileSync(path.join(BAZAR, f), "utf8"));
const c = lire("catalogue.json"), ids = new Set(c.objets.map((o) => o.id)), gestes = Object.values(c.gestes).flat();
const connus = new Set([...ids, ...gestes.map((g) => g.id), ...c.auras.map((a) => a.id), ...c.decors.map((d) => d.id)]);
let n = 0, rates = 0;
const test = async (nom, faire) => { try { await faire(); n++; console.log("  ok  ", nom); } catch (e) { rates++; console.log("  RATÉ", nom, "·", e.message.split("\n").slice(0, 6).join(" ")); } };

await test("chaque objet a son modèle et sa vignette", () => { for (const id of ids) for (const f of [`modeles/${id}.corps`, `vignettes/${id}.webp`]) assert.ok(fs.existsSync(path.join(BAZAR, f)), f); });
await test("les figurines tête nue sont là", () => { for (const [id, f] of Object.entries(lire("ajustements.json"))) if (f.nu) assert.ok(fs.existsSync(path.join(BAZAR, "figurines", `${id}-nu.corps`)), id); });
await test("aucun modèle ne dépasse 300 Ko", () => { for (const id of ids) assert.ok(fs.statSync(path.join(BAZAR, "modeles", `${id}.corps`)).size < 300 * 1024, id); });
await test("les animations ne bougent que des pièces connues", () => { for (const o of c.objets) for (const l of Object.values(o.anims ?? {})) for (const [p] of l) assert.ok(p === "tout" || o.pieces?.[p], `${o.id} : ${p}`); });
await test("chaque compagnon sait vivre", () => { for (const o of c.objets) if (o.rayon === "compagnon") for (const a of ["repos", "marche", "joie", "special", "dodo"]) assert.ok(o.anims[a], `${o.id} : ${a}`); });
await test("les collections ne citent que des objets qui existent", () => { for (const x of c.collections) for (const o of x.objets) assert.ok(connus.has(o), `${x.id} : ${o}`); });
await test("un objet se gagne ou s'achète", () => { for (const o of [...c.objets, ...gestes, ...c.auras, ...c.decors]) if (o.rayon !== "effet") assert.ok(o.prix !== undefined || o.comment, o.id); });
await test("chaque figurine a ses quatre endroits", () => { const a = lire("ajustements.json"); assert.equal(Object.keys(a).length, 11); for (const f of Object.values(a)) for (const r of ["crane", "yeux", "cou", "dos"]) assert.ok(f[r].length === 16 && f[r].every(Number.isFinite)); });

const site = process.env.PAGE ?? "/tmp/bazar-page", TYPES = { html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", woff2: "font/woff2" };
const serveur = http.createServer((q, r) => { const f = path.join(site, q.url.split("?")[0].replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[f.split(".").pop()] ?? "application/octet-stream" }); r.end(d ?? ""); }); });
await new Promise((ok) => serveur.listen(0, ok));
const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const TEL = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, ORDI = { viewport: { width: 1440, height: 900 } };
async function ouvrir(ecran, plus = {}) {
  const page = await nav.newPage({ ...ecran, ...plus }), erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()));
  await page.goto(`http://localhost:${serveur.address().port}/`);
  // La boucle est arrêtée : les images se dessinent à la demande, la machine de test n'a pas de carte graphique.
  await page.evaluate(() => { window.bazar.figer(); let h = performance.now(); performance.now = () => h; window.avancer = (ms) => { h += ms; window.bazar.image(h); }; });
  const pret = async () => { await page.waitForFunction(() => window.bazar.pret()); await page.evaluate(() => { avancer(16); avancer(3000); }); };
  await pret();
  return { page, erreurs, pret, etat: () => page.evaluate(() => window.bazar.etat()), rayon: (r) => page.click(`#rayons [data-id=${r}]`) };
}
/** Ce qui est coupé, trop petit ou qui dépasse. */
const lisible = (page) => page.evaluate(() => {
  const maux = [];
  if (document.documentElement.scrollWidth > innerWidth) maux.push("la page déborde");
  for (const e of document.querySelectorAll("h1,h2,p,b,small,.bouton,.minax,.album-compte")) {
    if (!e.getClientRects().length || !e.textContent.trim() || e.closest(".panne") || e.matches(".entete h1")) continue;
    if (parseFloat(getComputedStyle(e).fontSize) < 13) maux.push(`petit : ${e.textContent}`);
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") maux.push(`coupé : ${e.textContent}`);
  }
  for (const b of document.querySelectorAll("button")) { const r = b.getBoundingClientRect(); if (r.width && (r.width < 43.5 || r.height < 43.5)) maux.push(`cible ${Math.round(r.width)}x${Math.round(r.height)} : ${b.textContent || b.ariaLabel}`); }
  return [...new Set(maux)];
});

const series = [["téléphone", TEL], ["ordinateur", ORDI]].map(([ecran, taille]) => async () => {
  const { page, erreurs, rayon } = await ouvrir(taille);
  await test(`${ecran} : tout s'essaie, la figurine ne change jamais de place`, async () => {
    const place = () => page.evaluate(() => { const r = document.querySelector("#scene").getBoundingClientRect(), f = document.querySelector("#fiche").getBoundingClientRect(); return [r.top, r.height, f.top, f.height].map(Math.round).slice(-2).join(); });
    const avant = await place();
    for (const r of ["compagnons", "porter", "gestes", "decor"]) {
      await rayon(r);
      for (const id of await page.$$eval("#etal .carte-objet", (l) => l.map((x) => x.dataset.id))) {
        await page.locator(`#etal .carte-objet[data-id=${id}]`).click();
        await page.waitForFunction(() => window.bazar.pret());
        const f = await page.evaluate(() => { avancer(16); const h = document.querySelector("#fiche"); return { trop: h.scrollHeight > h.clientHeight + 1 || h.scrollWidth > h.clientWidth + 1, porte: document.querySelector("#etal [aria-pressed=true]") !== null }; });
        assert.ok(!f.trop, `la fiche déborde : ${id}`);
        assert.equal(await place(), avant, `la fiche a bougé : ${id}`);
      }
      assert.deepEqual(await lisible(page), [], r);
    }
    assert.deepEqual(erreurs, []);
  });
  await page.close();
});
series.push(async () => {
  const { page, erreurs, pret, etat, rayon } = await ouvrir(TEL);
  await test("acheter complète une collection et paie la récompense", async () => {
    await rayon("porter");
    await page.click("[data-id=sombrero]"); await pret();
    await page.click("#fiche .bouton");
    assert.equal((await etat()).bourse, 640 - 110 + 100);
    await page.waitForSelector("#mot:not([hidden])");
    await rayon("collections");
    assert.ok(await page.locator(".album[data-id=fiesta][data-complete]").isVisible());
    assert.deepEqual(await lisible(page), []);
  });
  await test("sans assez de Minax, on ne peut pas acheter", async () => {
    await rayon("decor");
    for (const id of ["socle-tresor", "decor-coffre", "socle-piste"]) { await page.click(`[data-id=${id}]`); await pret(); await page.click("#fiche .bouton"); }
    await page.click("[data-id=machine-pince]"); await pret();
    assert.ok(await page.locator("#fiche .bouton").isDisabled());
    assert.ok((await etat()).bourse >= 0);
  });
  await test("un compagnon grandit", async () => {
    await rayon("compagnons");
    await page.click("[data-id=dragon-1]"); await pret();
    await page.locator(".ages button").nth(1).click(); await pret();
    assert.equal((await etat()).tenue.compagnon, "dragon-2");
  });
  await test("les quatre secrets se trouvent", async () => {
    await rayon("porter");
    await page.click("[data-id=casserole]"); await pret();
    await page.click("[data-id=toque]"); await pret();
    await page.waitForFunction(() => window.bazar.etat().trouves.includes("oeuf-au-plat"));
    await page.waitForTimeout(1000); await pret();
    const b = await page.locator("#toile").boundingBox();
    for (let i = 0; i < 6 && !(await etat()).trouves.includes("genie"); i++) { await page.mouse.move(b.x + 10, b.y + 200); await page.mouse.down(); await page.mouse.move(b.x + b.width - 10, b.y + 200, { steps: 12 }); await page.mouse.up(); }
    assert.ok((await etat()).trouves.includes("genie"), "le Génie");
    await page.waitForTimeout(100); await pret();
    const chapeau = (await etat()).tenue.crane;
    await page.evaluate(() => window.bazar.trouver("aureole"));
    await page.waitForFunction(() => window.bazar.etat().tenue.crane === "aureole");
    // Elle ne fait que passer : le chapeau revient tout seul.
    await page.waitForFunction((c) => window.bazar.etat().tenue.crane === c, chapeau, { timeout: 15000 });
    await page.waitForFunction(() => window.bazar.etat().trouves.includes("armoire-secrete"), null, { timeout: 9000 });
    await pret();
    await rayon("collections");
    assert.ok(await page.locator(".album[data-id=secrets][data-complete]").count());
  });
  await test("la tenue au hasard et tout enlever", async () => {
    for (let i = 0; i < 6; i++) { await page.click("#hasard"); await pret(); }
    await page.click("#rien"); await pret();
    assert.deepEqual(Object.values((await etat()).tenue).filter(Boolean), []);
    assert.deepEqual(erreurs, []);
  });
  await page.close();
});
series.push(async () => {
  const { page, erreurs, pret, rayon } = await ouvrir(ORDI, { reducedMotion: "reduce" });
  await test("mouvements réduits : la scène reste immobile", async () => {
    const photo = () => page.evaluate(() => { avancer(700); return document.querySelector("#toile").toDataURL(); });
    await page.click("#tetes [data-id=ours]"); await pret(); await pret();
    const a = await photo();
    assert.equal(await photo() === a, true);
    await rayon("gestes"); await page.click("[data-id=vic-salto]"); await pret();
    assert.deepEqual(erreurs, []);
  });
  await page.close();
  const q = await ouvrir({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });
  await test("petit téléphone (360 px) : rien n'est coupé", async () => { for (const r of ["compagnons", "porter", "gestes", "decor", "collections"]) { await q.rayon(r); assert.deepEqual(await lisible(q.page), [], r); } });
  await q.page.close();
});
await Promise.all(series.map((s) => s().catch((e) => { rates++; console.log("  RATÉ", e.message.slice(0, 300)); })));
await nav.close();
serveur.close();
console.log(`${n} tests passés, ${rates} ratés`);
process.exitCode = rates ? 1 : 0;

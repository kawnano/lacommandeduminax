// Essaie la maquette comme une personne : souris, doigt, clavier. node outils/verifier.mjs [amenagement|vie|cadres|secours|memoire|lecture]    (après node construire.mjs)
import fs from "node:fs";
import path from "node:path";
import { RACINE } from "./empaqueter.mjs";
import { maquette, TAILLES } from "./essai.mjs";
import { compter } from "./memoire.mjs";

const m = await maquette();
const bilan = [];
const dire = (qui, quoi, ok, plus = "") => bilan.push(`${ok ? "ok " : "NON"} ${qui} · ${quoi}${plus ? ` (${plus})` : ""}`);
const etat = (p) => p.evaluate(() => window.loges.etat());
const objet = (p, i) => p.evaluate((i) => window.loges.etat().loge.objets.find((o) => o.i === i) ?? null, i);
/** Le point de l'écran où se voit un objet. */
const point = (p, i, h = 0.5) => p.evaluate(([i, h]) => { const v = window.loges.decor.vivant(i); const q = window.loges.projeter([v.x, v.y + (v.o.mur ? 0 : v.m.pose === "plafond" ? -v.m.h * 0.6 : v.m.h * h), v.z]); return [q.x, q.y]; }, [i, h]);
const sol = (p, x, z, y = 0) => p.evaluate(([x, y, z]) => { const q = window.loges.projeter([x, y, z]); return [q.x, q.y]; }, [x, y, z]);
const vider = (p, objets) => p.evaluate((objets) => { const L = window.loges; L.changer({ ...L.etat().loge, objets, compagnon: null }); }, objets);
const glisser = async (p, a, b, tactile) => {
  if (tactile) {
    const c = await p.context().newCDPSession(p);
    const env = (type, q) => c.send("Input.dispatchTouchEvent", { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] });
    await env("touchStart", a);
    for (let k = 1; k <= 8; k++) (await env("touchMove", [a[0] + ((b[0] - a[0]) * k) / 8, a[1] + ((b[1] - a[1]) * k) / 8]), await p.avancer(0.05));
    await env("touchEnd");
  } else {
    await p.mouse.move(...a);
    await p.mouse.down();
    for (let k = 1; k <= 8; k++) (await p.mouse.move(a[0] + ((b[0] - a[0]) * k) / 8, a[1] + ((b[1] - a[1]) * k) / 8), await p.avancer(0.05));
    await p.mouse.up();
  }
  await p.avancer(0.8);
};
const toucher = async (p, [x, y], tactile) => { tactile ? await p.touchscreen.tap(x, y) : await p.mouse.click(x, y); await p.avancer(0.3); };

/** Fait avancer la maquette jusqu'à ce que ce soit vrai, `s` secondes au plus. */
const jusqua = async (p, f, s) => {
  for (let k = 0; k < s * 4; k++) {
    await p.avancer(0.25);
    await p.waitForTimeout(40);
    if (await p.evaluate(f)) return true;
  }
  return false;
};
async function amenagement(taille) {
  const t = ["tel", "petit", "couche", "tablette"].includes(taille);
  const p = await m.page(taille, "moi=nain");
  await p.pret();
  const D = (q, ok, plus) => dire(taille, q, ok, plus);
  await p.click("#amenager");
  await vider(p, [{ i: 1, m: "canape", x: -2, z: -1 }, { i: 2, m: "table-haute", x: 1, z: 0.5 }, { i: 3, m: "cactus", sur: 2, k: 0, x: 0, z: 0 }, { i: 4, m: "horloge", mur: "fond", x: 0, y: 1.8, z: 0 }]);
  await p.avancer(2.5);
  await p.waitForTimeout(350);
  await p.avancer(0.5);
  // Au téléphone, la vue s'approche de l'objet choisi : on reprend du recul avant le geste suivant.
  const recul = async () => { if (t && (await etat(p)).choisi !== null) await p.click("#bulle [data-geste=fini]"); if (t) await p.avancer(2); };
  // Déplacer
  let a = await point(p, 1);
  const s0 = await sol(p, -2, -1), s1 = await sol(p, 1.5, -1.5);
  await glisser(p, a, [a[0] + s1[0] - s0[0], a[1] + s1[1] - s0[1]], t);
  let o = await objet(p, 1);
  D("un canapé glissé arrive où on le lâche", Math.abs(o.x - 1.5) < 0.4 && Math.abs(o.z + 1.5) < 0.4, `${o.x}, ${o.z}`);
  D("il est choisi, ses réglages s'ouvrent", (await etat(p)).choisi === 1 && (await p.isVisible("#bulle [data-geste=tourner]")));
  // Collision : le lâcher sur la table le ramène
  await recul();
  const avant = await objet(p, 1);
  a = await point(p, 1);
  const b0 = await sol(p, avant.x, avant.z), b1 = await sol(p, 1, 0.5);
  await glisser(p, a, [a[0] + b1[0] - b0[0], a[1] + b1[1] - b0[1]], t);
  const libres = await p.evaluate(() => { const L = window.loges; const l = L.etat().loge; return l.objets.filter((q) => !q.mur && q.sur === undefined).map((q) => [q.i, q.x, q.z]); });
  o = await objet(p, 1);
  D("lâché sur la table, il ne la traverse pas", Math.hypot(o.x - 1, o.z - 0.5) > 0.9, JSON.stringify(libres));
  // Tourner, colorer, annuler
  if ((await etat(p)).choisi === null) await toucher(p, await point(p, 1), t);
  const r0 = (await objet(p, 1)).r ?? 0;
  await p.click("#bulle [data-geste=tourner]");
  D("tourner d'un huitième", (await objet(p, 1)).r === (r0 + 1) % 8);
  if (t) D("un seul bouton rouge quand un objet est choisi", !(await p.isVisible("#fini")));
  await p.click('#bulle [data-c="2"]');
  D("changer de couleur", (await objet(p, 1)).c === 2);
  if (t) await p.click("#bulle [data-geste=fini]");
  await p.click("#defaire");
  await p.click("#defaire");
  D("annuler deux fois", ((await objet(p, 1)).r ?? 0) === r0 && !(await objet(p, 1)).c);
  await p.click("#refaire");
  D("refaire", (await objet(p, 1)).r === (r0 + 1) % 8);
  // Le cactus suit la table, puis descend au sol
  await recul();
  a = await point(p, 2, 0.4);
  const t0 = await sol(p, 1, 0.5), t1 = await sol(p, -1.5, 1.25);
  await glisser(p, a, [a[0] + t1[0] - t0[0], a[1] + t1[1] - t0[1]], t);
  const table = await objet(p, 2), v = await p.evaluate(() => { const q = window.loges.decor.vivant(3); return [q.x, q.z]; });
  D("ce qui est posé sur la table la suit", Math.hypot(v[0] - table.x, v[1] - table.z) < 0.05 && Math.abs(table.x + 1.5) < 0.5, `${table.x}, ${table.z}`);
  await p.avancer(0.5);
  await recul();
  const bas = await sol(p, 2.6, 1.6);
  await glisser(p, await point(p, 3, 0.4), [bas[0], bas[1] + (t ? 34 : 0)], t); // au doigt, l'objet flotte au-dessus
  let c = await objet(p, 3);
  D("le cactus descend de la table", c.sur === undefined && Math.abs(c.x - 2.6) < 0.8, JSON.stringify(c));
  await recul();
  const dessus = await p.evaluate(() => { const L = window.loges; const q = L.decor.vivant(2); const s = L.projeter([q.x, 0.9, q.z]); return [s.x, s.y + 0]; });
  await glisser(p, await point(p, 3, 0.4), [dessus[0], dessus[1] + (t ? 34 : 0)], t);
  c = await objet(p, 3);
  D("et y remonte", c.sur === 2, JSON.stringify(c));
  // Au mur : du fond vers la gauche
  await recul();
  const g = await p.evaluate(() => { const q = window.loges.projeter([-4, 1.9, 0]); return [q.x, q.y]; });
  await glisser(p, await point(p, 4), g, t);
  const h = await objet(p, 4);
  D("le coucou passe d'un mur à l'autre", h.mur === "gauche", JSON.stringify(h));
  // Ranger, trophée non gagné, ajout
  if ((await etat(p)).choisi === null) await toucher(p, await point(p, 4), t);
  await p.click("#bulle [data-geste=ranger]");
  D("ranger", (await objet(p, 4)) === null);
  await p.click("[data-rayon=trophees]");
  const nb = (await etat(p)).loge.objets.length;
  const verrou = p.locator("[data-verrou]").first();
  if (await verrou.count()) {
    await verrou.click();
    D("un trophée pas gagné ne se pose pas", (await etat(p)).loge.objets.length === nb && /\d+ \/ \d+/.test(await p.textContent("#mot")), await p.textContent("#mot"));
  }
  await p.locator('[data-objet^="tr-"]:not([aria-pressed=true])').first().click();
  const der = (await etat(p)).loge.objets.at(-1);
  D("un trophée gagné se pose sur un meuble", der.m.startsWith("tr-") && (await etat(p)).loge.objets.length === nb + 1, JSON.stringify(der));
  if (t) await p.click("#bulle [data-geste=fini]");
  // Recharger garde tout
  await p.click("[data-rayon=piece]");
  await p.click('[data-mur="briques"]');
  // Une ambiance d'un toucher, et le retour en arrière
  await p.click("[data-rayon=ambiances]");
  await p.click('[data-ambiance="tresor"]');
  await p.click("#mot button");
  D("« Remettre ma pièce » après une ambiance", (await etat(p)).loge.mur === "briques" && !(await p.locator("#mot[data-ici]").count()));
  // Un compagnon et un meuble du Bazar
  await p.click("[data-rayon=compagnon]");
  await p.click('[data-compagnon="cactus-2"]');
  await p.click("[data-rayon=jeux]");
  await p.click('[data-objet="bazar-juke-box"]');
  D("un compagnon et un meuble du Bazar arrivent", (await jusqua(p, () => window.loges.ami()?.id === "cactus-2" && window.loges.decor.pret(), 15)) && (await etat(p)).loge.objets.some((o) => o.m === "bazar-juke-box"));
  if (t) await p.click("#bulle [data-geste=fini]");
  await p.click("#fini");
  const garde = JSON.stringify((await etat(p)).loge);
  await p.reload();
  await p.waitForFunction(() => window.loges);
  const relue = (await etat(p)).loge;
  D("la loge est la même après rechargement", relue.mur === "briques" && relue.objets.length === JSON.parse(garde).objets.length);
  if (!t) {
    // Clavier
    await p.keyboard.press("e");
    await p.pret();
    await toucher(p, await point(p, 1), t);
    const k0 = await objet(p, 1);
    await p.keyboard.press("r");
    await p.keyboard.press("ArrowDown");
    const k1 = await objet(p, 1);
    D("clavier : R tourne, les flèches poussent", (k1.r ?? 0) !== (k0.r ?? 0) && (k1.z !== k0.z || k1.x !== k0.x), `${k0.x},${k0.z},${k0.r} → ${k1.x},${k1.z},${k1.r}`);
    await p.keyboard.press("Delete");
    await p.keyboard.press("Control+z");
    D("clavier : Suppr range, Ctrl+Z ramène", (await objet(p, 1)) !== null);
    // Tirer une vignette dans la pièce
    if ((await etat(p)).choisi !== null) await p.keyboard.press("Escape"); // sans objet choisi, Échap quitterait
    await p.click("[data-rayon=assises]");
    const tu = await p.locator('[data-objet="tabouret"]').boundingBox();
    const n = (await etat(p)).loge.objets.length;
    await glisser(p, [tu.x + 40, tu.y + 40], await sol(p, 2.5, 2), false);
    const nv = (await etat(p)).loge.objets.at(-1);
    D("tirer une vignette du panneau dans la pièce", (await etat(p)).loge.objets.length === n + 1 && Math.abs(nv.x - 2.5) < 0.4 && Math.abs(nv.z - 2) < 0.4, JSON.stringify(nv));
  }
}
async function vie(taille) {
  const t = ["tel", "petit", "couche", "tablette"].includes(taille);
  const D = (q, ok, plus) => dire(taille, q, ok, plus);
  const p = await m.page(taille, "moi=randonneur");
  await p.pret();
  await p.avancer(4);
  const i = await p.evaluate(() => window.loges.etat().loge.objets.find((o) => o.m === "canape").i);
  await toucher(p, await point(p, i, 0.45), t);
  await p.avancer(6);
  D("toucher le canapé : la figurine s'y assoit", await p.evaluate((i) => window.loges.gens()[0].but()?.i === i && window.loges.gens()[0].mode() === "fait", i));
  const lampe = await p.evaluate(() => window.loges.etat().loge.objets.find((o) => o.m === "lampadaire")?.i);
  if (lampe) {
    await toucher(p, await point(p, lampe, 0.85), t);
    D("toucher la lampe l'éteint", (await objet(p, lampe)).e === 1);
  }
  await toucher(p, await sol(p, 0.5, 2), t);
  await p.avancer(4);
  const ou = await p.evaluate(() => window.loges.gens()[0].ou());
  D("toucher le sol : elle y va", Math.hypot(ou.x - 0.5, ou.z - 2) < 0.4, `${ou.x.toFixed(2)}, ${ou.z.toFixed(2)}`);
  // Couloir, visite, retour
  await p.click("#visiter");
  await p.waitForTimeout(700);
  await p.avancer(1);
  D("le couloir s'ouvre", (await etat(p)).mode === "couloir");
  const avant = +(await p.textContent("#neufs"));
  await p.evaluate(() => window.loges.couloir.vers(1));
  await p.avancer(3);
  await p.click("#entrer");
  for (let k = 0; k < 12; k++) (await p.avancer(0.2), await p.waitForTimeout(150));
  await p.pret();
  const e = await etat(p);
  D("on entre chez quelqu'un", e.mode === "visite" && e.hote !== e.moi, e.hote);
  await p.avancer(3);
  D("les deux figurines sont là", (await p.evaluate(() => window.loges.gens().length)) === 2);
  D("ce qui est nouveau se montre", await jusqua(p, () => /Nouveau chez/.test(document.querySelector("#mot[data-ici]")?.textContent ?? ""), 20));
  await p.click("#coucou");
  D("le coucou : les deux se rejoignent", await jusqua(p, () => { const [a, b] = window.loges.gens(); return a.mode() === "repos" && b.mode() === "repos" && Math.hypot(a.ou().x - b.ou().x, a.ou().z - b.ou().z) < 1.7; }, 16));
  const lui = await p.evaluate(() => window.loges.etat().loge.objets.length);
  await p.click("#maison");
  await p.waitForTimeout(500);
  await p.pret();
  D("une nouveauté vue ne compte plus", +(await p.textContent("#neufs")) === avant - 1);
  D("on rentre chez soi", (await etat(p)).mode === "vivre" && (await etat(p)).hote === "randonneur" && lui > 5);
}
async function cadres(taille) {
  const p = await m.page(taille, "moi=coureur");
  await p.pret();
  const D = (q, ok, plus) => dire(taille, q, ok, plus);
  const dehors = () => p.evaluate(() => [...document.querySelectorAll("button,h1")].filter((b) => b.checkVisibility({ visibilityProperty: true }) && !b.closest("#contenu,#onglets,dialog,.couleurs")).filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1); }).map((b) => b.id || b.textContent));
  const petits = () => p.evaluate(() => [...document.querySelectorAll("button")].filter((b) => b.checkVisibility({ visibilityProperty: true })).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 30 || r.height < 30; }).map((b) => b.id || b.className));
  for (const mode of ["vivre", "amenager"]) {
    if (mode === "amenager") {
      await p.click("#amenager");
      await p.waitForTimeout(350);
    }
    const d = await dehors(), q = await petits();
    D(`${mode} : tout tient à l'écran, boutons assez grands`, !d.length && !q.length && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), [...d, ...q].join(", "));
  }
}
/** Ce que fait Safari : reprendre la 3D, la rendre ou non, geler l'appli en arrière-plan. */
async function secours(taille) {
  const D = (q, ok, plus) => dire(taille, q, ok, plus);
  const p = await m.page(taille, "moi=nain");
  await p.pret();
  const perdre = (rendre) => p.evaluate((rendre) => {
    const x = window.loges.moteur.gl.getExtension("WEBGL_lose_context");
    x.loseContext();
    if (rendre) setTimeout(() => x.restoreContext(), 200);
  }, rendre);
  const cacher = (oui) => p.evaluate((oui) => (Object.defineProperty(document, "hidden", { configurable: true, get: () => oui }), document.dispatchEvent(new Event("visibilitychange"))), oui);
  // Le doigt tient un meuble quand l'appli passe en arrière-plan
  await p.click("#amenager");
  await vider(p, [{ i: 1, m: "canape", x: -1, z: -1 }]);
  await p.avancer(2.5);
  await p.waitForTimeout(350);
  await p.click("[data-rayon=piece]");
  await p.click('[data-mur="briques"]');
  const a = await point(p, 1);
  const c = await p.context().newCDPSession(p);
  await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a[0], y: a[1] }] });
  await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: a[0] + 60, y: a[1] + 30 }] });
  await p.avancer(0.2);
  const tenu = await p.evaluate(() => window.loges.decor.vivant(1).tenu);
  await cacher(true);
  D("parti en tenant un meuble : il revient à sa place", tenu && (await objet(p, 1)).x === -1 && !(await p.evaluate(() => window.loges.decor.vivant(1).tenu)));
  // La 3D tombe pendant ce temps, et n'est pas rendue
  await perdre(false);
  await p.waitForTimeout(1600);
  D("en arrière-plan, on ne rouvre rien", await p.evaluate(() => window.loges.moteur.perdue()));
  await cacher(false);
  await p.waitForFunction(() => !window.loges.moteur.perdue());
  await p.pret();
  let e = await etat(p);
  D("au retour, la loge est là, encore en train d'aménager", e.mode === "amenager" && e.loge.mur === "briques" && e.loge.objets.length === 1);
  await p.waitForTimeout(350);
  await p.click("#defaire");
  D("et on peut toujours annuler", (await etat(p)).loge.mur !== "briques");
  await p.click("#fini");
  // Elle tombe en visite, et Safari la rend
  await p.click("#visiter");
  await p.waitForTimeout(600);
  await p.evaluate(() => window.loges.entrer(7));
  await p.waitForFunction(() => window.loges.etat().mode === "visite");
  await p.pret();
  await perdre(true);
  await p.waitForTimeout(700);
  await p.pret();
  e = await etat(p);
  D("perdue puis rendue en visite : on est toujours chez l'Ours", e.mode === "visite" && e.hote === "ours" && !(await p.evaluate(() => window.loges.moteur.perdue())));
  // Une troisième fois : la photo
  await perdre(false);
  await p.waitForFunction(() => document.documentElement.hasAttribute("data-sans3d"));
  D("trois pertes en une minute : la photo prend le relais", (await p.locator("#plat > img").count()) === 1 && /La loge de l'Ours/.test(await p.getAttribute("#plat > img", "alt")));
  await p.click("#coucou");
  D("sans 3D : faire coucou", /saura en rentrant/.test(await p.textContent("#mot")));
  await p.click("#retour");
  D("sans 3D : dix portes en images", (await p.locator("#plat .portes button").count()) === 10);
  await p.locator(".portes button:has(.neuf)").first().click();
  D("sans 3D : ce qui est nouveau se dit", /Nouveau chez/.test(await p.textContent("#mot")));
  await p.click("#maison");
  await p.click("#encore");
  await p.pret();
  D("« Essayer la 3D » la ramène", !(await p.evaluate(() => document.documentElement.hasAttribute("data-sans3d"))) && (await etat(p)).mode === "vivre");
  // Un appareil qui n'a pas la 3D du tout
  const q = await p.context().newPage();
  await q.addInitScript(() => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...o) { return /webgl/.test(t) ? null : f.call(this, t, ...o); }; });
  await q.goto(p.url());
  await q.waitForSelector("#plat > img");
  D("un appareil sans 3D voit sa loge en photo, sans « Aménager »", !(await q.isVisible("#amenager")) && (await q.isVisible("#visiter")));
}
/** Dix visites de suite : la mémoire ne doit pas monter. */
async function memoire(taille) {
  const p = await m.page(taille, "moi=nain");
  await p.addInitScript(compter);
  await p.reload();
  await p.pret();
  const c = await p.context().newCDPSession(p);
  const mo = [];
  for (let i = 1; i <= 10; i++) {
    await p.click("#visiter");
    await p.waitForFunction(() => window.loges.etat().mode === "couloir");
    await p.avancer(0.4);
    await p.evaluate((i) => window.loges.entrer(i), (i % 9) + 1);
    await p.waitForFunction(() => window.loges.etat().mode === "visite");
    await p.waitForTimeout(400);
    await p.pret();
    await c.send("HeapProfiler.collectGarbage");
    const { usedSize, backingStorageSize = 0 } = await c.send("Runtime.getHeapUsage");
    mo.push(Math.round(((await p.evaluate(() => window.memoire.octets)) + usedSize + backingStorageSize) / 1e6));
    await p.click("#maison");
    await p.waitForFunction(() => window.loges.etat().mode === "vivre");
    await p.pret();
  }
  dire(taille, "dix visites de suite : la mémoire reste la même", Math.max(...mo.slice(3)) < 60 && mo[9] < mo[2] * 1.35, `${mo.join(", ")} Mo`);
}
/** Au clavier et au lecteur d'écran, sans jamais toucher la souris. */
async function lecture(taille) {
  const D = (q, ok, plus) => dire(taille, q, ok, plus);
  const p = await m.page(taille, "moi=randonneur");
  await p.pret();
  const foyer = () => p.evaluate(() => { const a = document.activeElement; return a === document.body ? "" : a.id || a.dataset.cle || a.dataset.rayon || a.dataset.geste || a.dataset.objet || a.textContent; });
  const vers = async (voulu, touche = "Tab", max = 40) => { for (let k = 0; k < max; k++) { if (voulu(await foyer())) return true; await p.keyboard.press(touche); } return false; };
  const axe = fs.readFileSync(path.join(RACINE, "node_modules/axe-core/axe.min.js"), "utf8");
  const controler = async (ou) => {
    await p.evaluate((axe) => window.axe || (0, eval)(axe), axe);
    const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((q) => `${q.id} : ${q.nodes.slice(0, 2).map((n) => n.target).join(" ")}`));
    D(`contrôle d'accessibilité, ${ou}`, !v.length, v.join(" | "));
  };
  D("la loge se décrit en mots", /La loge du Randonneur, .*Murs : .*objets/.test(await p.getAttribute("#toile", "aria-label")), await p.getAttribute("#toile", "aria-label"));
  await controler("chez soi");
  D("Tab atteint les choses de la pièce", await vers((f) => f.startsWith("qui:")));
  for (let k = 0; k < 40 && !/^Canapé/.test(await p.evaluate(() => document.activeElement.textContent)); k++) await p.keyboard.press("ArrowRight");
  const nom = await p.evaluate(() => document.activeElement.textContent);
  D("les flèches vont jusqu'au canapé", /^Canapé/.test(nom));
  await p.keyboard.press("Enter");
  D("Entrée : la figurine va s'y asseoir", await jusqua(p, () => window.loges.gens()[0].mode() === "fait", 10), nom);
  // Aménager
  await p.focus("#amenager");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(400);
  await p.avancer(1);
  D("« Aménager » donne la main aux rayons", (await foyer()) === "ambiances", await foyer());
  await controler("aménager");
  await vers((f) => f.startsWith("objet:"));
  const cle = await foyer();
  const i = +cle.split(":")[1];
  await p.keyboard.press("Enter");
  await p.avancer(0.5);
  D("Entrée choisit l'objet, et le garde en main", (await etat(p)).choisi === i && (await foyer()) === cle);
  const o0 = await objet(p, i);
  for (const t of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]) (await p.keyboard.press(t), await p.waitForTimeout(420));
  const dit = await p.textContent("#dit");
  D("les flèches le poussent, et on entend où il est", /mur|Bloqué|sur/.test(dit), dit);
  await p.keyboard.press("r");
  await p.waitForTimeout(420);
  D("R le tourne, et on entend vers où", o0.mur || ((await objet(p, i)).r ?? 0) !== (o0.r ?? 0) ? true : /place/.test(await p.textContent("#dit")), await p.textContent("#dit"));
  await p.keyboard.press("Tab");
  D("Tab passe à ses réglages", await p.evaluate(() => !!document.activeElement.closest("#bulle")), await foyer());
  await controler("un objet choisi");
  await p.keyboard.press("Escape");
  await p.keyboard.press("Escape");
  D("Échap repose, puis termine", (await etat(p)).mode === "vivre");
  // Couloir et visite
  await p.focus("#visiter");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(700);
  await p.avancer(1);
  D("le couloir donne la main à une porte", (await foyer()).startsWith("porte:"), await foyer());
  await controler("le couloir");
  await vers((f) => f === "porte:gorille", "ArrowRight", 9);
  D("la porte dit qui, et s'il y a du nouveau", (await p.evaluate(() => document.activeElement.textContent)) === "Entrer chez le Gorille, nouveau");
  await p.keyboard.press("Enter");
  await p.avancer(1.5);
  await p.waitForFunction(() => window.loges.etat().mode === "visite");
  await p.waitForTimeout(700);
  D("on entre, la main est sur « Faire coucou »", (await foyer()) === "coucou", await foyer());
  D("et la loge se raconte", /La loge du Gorille/.test(await p.textContent("#dit")), await p.textContent("#dit"));
  await controler("en visite");
  await p.evaluate(() => { history.replaceState(null, "", location.search + "&sans3d"); });
  await p.reload();
  await p.waitForSelector("#plat > img");
  await controler("sans la 3D");
}
// Peu de pages à la fois : sans carte graphique, chacune occupe un processeur entier.
const essais = { amenagement: ["pc", "tel"], vie: ["pc", "tel"], cadres: Object.keys(TAILLES).filter((t) => t !== "apercu"), secours: ["tel"], memoire: ["tel"], lecture: ["pc", "tel"] };
const faire = { amenagement, vie, cadres, secours, memoire, lecture };
const voulu = process.argv[2];
const file = Object.entries(essais).filter(([k]) => !voulu || k === voulu).flatMap(([k, tt]) => tt.map((t) => [k, t]));
await Promise.all([0, 1, 2].map(async () => {
  for (let q; (q = file.shift()); ) await faire[q[0]](q[1]).catch((e) => dire(q[1], `${q[0]} : ${e.message.split("\n").slice(0, 6).join(" ")} ${e.stack?.match(/verifier\.mjs:\d+/g)?.[0] ?? ""}`, false));
}));
console.log(bilan.join("\n"));
console.log(m.erreurs.length ? `Erreurs : ${m.erreurs.join(" ; ")}` : "Aucune erreur dans la console.");
await m.fermer();
process.exitCode = bilan.some((b) => b.startsWith("NON")) || m.erreurs.length ? 1 : 0;

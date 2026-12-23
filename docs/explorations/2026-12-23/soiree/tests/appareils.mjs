/**
 * De vrais navigateurs autour du vrai serveur : une télé et des téléphones, chacun derrière un petit relais qu'on coupe ou qu'on gèle.
 * node tests/appareils.mjs [dossier du serveur assemblé]   (CHEMIN_CHROMIUM si le navigateur du projet n'est pas là)
 */
import { spawn } from "node:child_process";
import { createConnection, createServer } from "node:net";
import { chromium } from "playwright";

const dossier = process.argv[2] ?? "/tmp/soiree/serveur";
const PORT = 4401;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const resultats = [];
const noter = (nom, ok, detail = "") => {
  resultats.push(ok);
  console.log(`${ok ? "bon " : "RATE"}  ${nom}${detail ? `  (${detail})` : ""}`);
};

/** Un relais entre un appareil et le serveur. « couper » : plus rien ne passe et tout se ferme. « geler » : le Wi-Fi meurt sans prévenir. */
function relais(port) {
  let mode = "passe";
  const paires = new Set();
  createServer((a) => {
    if (mode === "coupe") return a.destroy();
    const b = createConnection(PORT, "127.0.0.1");
    const p = { a, b, mort: mode === "gele" };
    paires.add(p);
    a.on("data", (d) => !p.mort && b.write(d));
    b.on("data", (d) => !p.mort && a.write(d));
    const fin = () => {
      paires.delete(p);
      a.destroy();
      b.destroy();
    };
    for (const s of [a, b]) s.on("close", () => !p.mort && fin()).on("error", () => {});
  }).listen(port, "127.0.0.1");
  return {
    couper() {
      mode = "coupe";
      for (const p of paires) {
        p.a.destroy();
        p.b.destroy();
      }
    },
    geler() {
      mode = "gele";
      for (const p of paires) p.mort = true;
    },
    rendre: () => (mode = "passe"),
  };
}

const serveur = spawn(process.execPath, [`${dossier}/soiree.mjs`, "--port", String(PORT), "--code", "ABCD"], { stdio: "ignore" });
await attendre(600);
const nav = await chromium.launch(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {});
const erreurs = [];
let port = 4410;
async function appareil(chemin, options) {
  const p = ++port;
  const r = relais(p);
  const c = await nav.newContext(options);
  const page = await c.newPage();
  page.on("pageerror", (e) => erreurs.push(e.message));
  await page.goto(`http://127.0.0.1:${p}${chemin}`);
  return { page, ...r };
}
const TEL = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
async function telephone(nom, k) {
  const t = await appareil("/ABCD", TEL);
  await t.page.locator(".gs-figurines button").nth(k).tap();
  await t.page.getByRole("textbox").fill(nom);
  await t.page.getByRole("button", { name: "Rejoindre" }).tap();
  await t.page.locator("header").waitFor();
  return t;
}
const vu = (page, texte, ms) => page.getByText(texte).first().waitFor({ timeout: ms }).then(() => true, () => false);
const parti = (page, texte, ms) => page.getByText(texte).first().waitFor({ state: "hidden", timeout: ms }).then(() => true, () => false);
try {
  const tele = await appareil("/ecran", { viewport: { width: 1280, height: 720 } });
  const [a, b, c] = [await telephone("Un", 1), await telephone("Deux", 2), await telephone("Trois", 3)];
  noter("Trois téléphones arrivent sur la télé", (await tele.page.locator(".gs-aplat [data-gagne], .gs-aplat > div").count()) === 3);
  await a.page.getByRole("button", { name: "Lancer la soirée" }).tap();
  noter("La soirée part sur tous les écrans", (await vu(tele.page, "Épreuve 1", 3000)) && (await vu(c.page, "Regarde l'écran", 3000)));

  // Un trou d'une demi-seconde
  b.couper();
  await attendre(500);
  b.rendre();
  await attendre(2500);
  noter("Un trou d'une demi-seconde ne se voit pas", !(await b.page.getByText("Connexion perdue").isVisible()) && !(await tele.page.locator("[data-absent]").count()));

  // Une vraie coupure
  b.couper();
  const dit = await vu(b.page, "Connexion perdue", 4000);
  await attendre(5500);
  const dort = await tele.page.locator(".gs-aplat [data-absent]").count();
  b.rendre();
  let t = Date.now();
  const revenu = await parti(b.page, "Connexion perdue", 6000);
  noter("Une coupure de sept secondes : le téléphone le dit, la figurine s'endort", dit && dort === 1);
  noter("Il revient tout seul à sa place", revenu && !(await tele.page.locator(".gs-aplat [data-absent]").count()), `${Date.now() - t} ms`);

  // Le Wi-Fi meurt sans prévenir
  c.geler();
  await attendre(1000);
  c.rendre();
  t = Date.now();
  const flux = await c.page.waitForResponse((r) => r.url().endsWith("/flux/moi"), { timeout: 25_000 }).then(() => true, () => false);
  noter("Un flux mort en silence est repéré et rouvert", flux, `${((Date.now() - t) / 1000).toFixed(1)} s`);

  // La télé
  await tele.page.reload();
  noter("La télé rechargée retrouve la soirée", await tele.page.locator(".gs-code").waitFor({ timeout: 4000 }).then(() => true, () => false));
  tele.couper();
  const pause = await vu(a.page, "Le grand écran a décroché", 9000);
  await attendre(1500);
  tele.rendre();
  t = Date.now();
  noter("Sans télé, la soirée attend", pause);
  noter("Au retour de la télé, elle reprend", await parti(a.page, "Le grand écran a décroché", 8000), `${Date.now() - t} ms`);

  // Un retardataire, puis l'hôte s'en va
  const d = await telephone("Quatre", 4);
  noter("Un retardataire entre en pleine soirée", await d.page.locator("header").isVisible());
  a.couper();
  const passe = await b.page.getByRole("button", { name: "Régie" }).waitFor({ timeout: 26_000 }).then(() => true, () => false);
  noter("L'hôte parti, un autre prend la régie", passe);
  a.rendre();
  await parti(a.page, "Connexion perdue", 6000);
  await a.page.reload();
  noter("Il revient avec ses points, page rechargée comprise", await a.page.getByText("Un", { exact: true }).first().waitFor({ timeout: 4000 }).then(() => true, () => false));
  noter("Aucune erreur dans les pages", !erreurs.length, erreurs[0]);
} catch (e) {
  noter("Le scénario va jusqu'au bout", false, e.message.split("\n")[0]);
} finally {
  await nav.close();
  serveur.kill();
}
console.log(`${resultats.filter(Boolean).length} sur ${resultats.length}`);
process.exit(resultats.every(Boolean) ? 0 : 1);

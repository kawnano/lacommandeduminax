import { defineConfig, devices, type Project } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const enCI = Boolean(process.env.CI);

// Permet d'utiliser un Chromium déjà installé (ex. sessions cloud) :
// CHEMIN_CHROMIUM=/chemin/vers/chromium npm run e2e -- --project=ordinateur
const chromiumLocal = process.env.CHEMIN_CHROMIUM
  ? { launchOptions: { executablePath: process.env.CHEMIN_CHROMIUM } }
  : {};
const ordinateur = { ...devices["Desktop Chrome"], ...chromiumLocal };
const iphone = devices["iPhone 14"];

/**
 * Deux suites, chacune sur sa propre base (elles ne peuvent pas partager la même) :
 * - la suite principale (par défaut) : l'édition 2026 ouverte aux propositions, ouverte une fois
 *   par le projet « preparation » avant tous les tests ; téléphone (iPhone) et ordinateur ;
 * - `SUITE=edition` : une édition jouée de bout en bout (propositions, nommés, vote, cérémonie, palmarès)
 *   sur une base neuve. Guide : docs/qualite/tests-automatiques.md.
 * Deux fichiers passent dans la suite `edition`, après elle, chacun seul sur la machine :
 * - les mesures de vitesse des pages (`budgets.spec.ts`) : un autre test lancé à côté gonflait le temps de blocage mesuré ;
 * - l'atelier de la figurine : sans carte graphique, le processeur dessine chaque figurine et chaque tuile,
 *   et ralentissait les tests qui tournaient à côté (salons, vitesse des pages).
 */
/**
 * Le décor de saison (Noël, Nouvel An : src/components/site/periode.ts) suit la vraie date. Dans la suite principale, il est
 * coupé comme dans les réglages (« Décor de saison ») : les tests donnent le même résultat toute l'année, et la neige qui tombe,
 * dessinée sans carte graphique par le Safari des tests, ne ralentit plus chaque page au point de ne plus finir de charger.
 * Le décor a ses propres tests, qui le remettent : periodes.spec.ts.
 */
const sansDecor = {
  storageState: { cookies: [], origins: [{ origin: `http://localhost:${Number(process.env.PORT ?? 3000)}`, localStorage: [{ name: "minax:decor", value: "non" }] }] },
};
const budgets = /budgets\.spec\.ts$/;
const atelier = /atelier\.spec\.ts$/;
const suiteEdition = process.env.SUITE === "edition";

const projets: Project[] = suiteEdition
  ? [
      { name: "edition", testDir: "tests/navigateur/edition", fullyParallel: false, use: ordinateur },
      { name: "budgets", testMatch: budgets, fullyParallel: false, use: ordinateur, dependencies: ["edition"] },
      { name: "atelier", testMatch: atelier, use: ordinateur, dependencies: ["budgets"] },
    ]
  : [
      // Prépare la base (édition ouverte, compte administrateur) avec le navigateur du job.
      { name: "preparation", testMatch: /preparation\.setup\.ts/, use: { ...(process.env.NAVIGATEUR === "webkit" ? iphone : ordinateur), ...sansDecor } },
      // Téléphone d'abord : iPhone (Safari / WebKit), 390 px de large.
      { name: "iphone", testMatch: /zz-variantes/, repeatEach: 3, use: { ...iphone, ...sansDecor }, dependencies: ["preparation"] }, // DIAGNOSTIC TEMPORAIRE
      { name: "ordinateur", testMatch: /zz-variantes/, repeatEach: 3, use: { ...ordinateur, ...sansDecor }, dependencies: ["preparation"] }, // DIAGNOSTIC TEMPORAIRE
    ];

export default defineConfig({
  testDir: "tests/navigateur",
  testIgnore: suiteEdition ? undefined : ["edition/**", budgets, atelier],
  fullyParallel: true,
  forbidOnly: enCI,
  retries: enCI ? 2 : 0,
  // Les machines de GitHub ont 2 processeurs : 2 navigateurs à la fois (le serveur attend surtout la base).
  // Safari (WebKit) dessine tout sans carte graphique, figurines 3D comprises : un seul à la fois, sinon les pages
  // n'ont plus le temps de se dessiner et les clics attendent en vain (passage Safari de la PR 91).
  workers: enCI ? (process.env.NAVIGATEUR === "webkit" ? 1 : 2) : undefined,
  reporter: enCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "fr-FR",
    trace: "off",
  },
  projects: projets,
  webServer: {
    command: "npm run build && npm run start",
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !enCI,
    timeout: 180_000,
    stdout: "pipe", // DIAGNOSTIC TEMPORAIRE
    env: { PORT: String(PORT), HOSTNAME: "127.0.0.1" },
  },
});

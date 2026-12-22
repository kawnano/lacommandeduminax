import { expect, test, type Page } from "@playwright/test";
import { creerCompte, sansDefilementHorizontal } from "./aide";

/** Le site à toutes les tailles (le PO, 22/12) : un grand écran montre plus au lieu de grossir, un petit téléphone ne coupe rien. Règle : docs/design/grands-ecrans/. */

test.beforeEach(({}, infos) => {
  test.skip(infos.project.name !== "ordinateur", "Les tailles sont posées par le test : un seul navigateur suffit.");
});

const GRAND = { width: 1920, height: 1080 };
const TRES_GRAND = { width: 2560, height: 1440 };

/** Les affiches du carrousel que l'on voit vraiment. */
const affichesVisibles = (page: Page) =>
  page.locator(".carrousel-jeux > li").evaluateAll((l) => l.filter((li) => getComputedStyle(li).visibility !== "hidden" && Number(getComputedStyle(li).opacity) > 0.02).length);

test("accueil : cinq affiches de jeux sur un grand écran, trois sur un portable", async ({ page }) => {
  await page.setViewportSize(GRAND);
  await page.goto("/");
  await expect.poll(() => affichesVisibles(page)).toBe(5);
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect.poll(() => affichesVisibles(page)).toBe(3);
});

test("grand écran : tous les jeux sans défiler, cinq par rangée", async ({ page }) => {
  await creerCompte(page);
  await page.setViewportSize(GRAND);
  // Les parties que d'autres tests ouvrent en même temps ajouteraient des affiches.
  await page.route("**/api/presence*", (r) => r.abort());
  await page.goto("/jeux");
  const cartes = page.locator(".grille-jeux > li");
  await expect(cartes.first()).toBeVisible();
  await expect(cartes.last()).toBeInViewport({ ratio: 0.95 });
  const hauts = await cartes.evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(hauts.filter((h) => h === hauts[0]).length).toBeGreaterThanOrEqual(5);
});

test("très grand écran : le texte ne grossit que d'un cran, le contenu garde une largeur lisible", async ({ page }) => {
  const texte = () => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/connexion");
  expect(await texte()).toBe(16);
  await page.setViewportSize({ width: 3840, height: 2160 });
  expect(await texte()).toBeLessThanOrEqual(21);
  await page.goto("/");
  // Le contenu arrive par morceaux (la page est remplacée une fois lue) : on mesure jusqu'à ce qu'il soit posé.
  await expect(async () => {
    const accueil = (await page.locator(".accueil").boundingBox())!;
    expect(accueil.width).toBeLessThan(3840 * 0.7);
    // Posé au milieu : autant de vide au-dessus qu'au-dessous, à peu de chose près.
    expect(Math.abs(accueil.y - (2160 - accueil.y - accueil.height))).toBeLessThan(80);
  }).toPass({ timeout: 10_000 });
});

test("très grand écran : la partie se tient au milieu, sans défilement de côté", async ({ page }) => {
  await page.setViewportSize(TRES_GRAND);
  for (const chemin of ["/", "/jouer", "/jouer/nain", "/jeux/plus-ou-moins", "/tierlist/toutes", "/connexion"]) {
    await page.goto(chemin);
    await sansDefilementHorizontal(page, `${chemin} en 2560`);
  }
});

test("petit téléphone (320 px) : les trois temps des Jungles et « Passer » ne sont pas coupés", async ({ page }) => {
  await creerCompte(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/jungles");
  await expect(async () => {
    const carte = (await page.locator(".editions .affiche").first().boundingBox())!;
    const droites = await page.locator(".editions .temps b").evaluateAll((l) => l.map((e) => e.getBoundingClientRect().left + e.scrollWidth));
    expect(droites).toHaveLength(3);
    expect(Math.max(...droites)).toBeLessThanOrEqual(carte.x + carte.width);
  }).toPass({ timeout: 10_000 });
  await page.goto("/jungles?q=suite");
  await expect(async () => {
    const suivant = (await page.locator(".bas-questions .bouton").last().boundingBox())!;
    expect(suivant.x + suivant.width).toBeLessThanOrEqual(320);
  }).toPass({ timeout: 10_000 });
});

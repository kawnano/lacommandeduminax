import { expect, type Page } from "@playwright/test";
import { creerCompte, nouvelAppareil, ouvrirJeuAccueil, sansDefilementHorizontal, test } from "./aide";

/**
 * La tour du Roi gobelin (docs/design/tour-gobelin/README.md) : un jeu idle solo en plein écran, sans compte ou avec.
 * `?test` donne la partie au test (window.__tour) : on avance l'or d'un coup au lieu d'attendre des heures.
 * Sans carte graphique, le processeur met plusieurs secondes par personnage en 3D : les tests ne les dessinent pas
 * (la mine, les boutons et les règles, eux, sont les vrais).
 */
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    WebGL2RenderingContext.prototype.drawArrays = () => {};
  });
});
type Fenetre = { __tour: { partie: { e: Record<string, unknown> & { or: number; total: number; vie: number; b: number[]; tours: number; couronnes: number }; acheter: (k: number) => boolean } } };
const pret = (page: Page) => expect(page.locator(".tg-jeu[data-pret]")).toBeVisible({ timeout: 60_000 });
const etat = (page: Page) => page.evaluate(() => (window as unknown as Fenetre).__tour.partie.e);
const donnerOr = (page: Page, or: number) =>
  page.evaluate((n) => {
    const e = (window as unknown as Fenetre).__tour.partie.e;
    e.or += n;
    e.total += n;
    e.vie += n;
  }, or);

/** Pioche : sur la mine en 3D, ou avec le bouton quand l'appareil ne sait pas la dessiner. */
async function piocher(page: Page, fois: number) {
  const bouton = page.getByRole("button", { name: "Piocher" });
  if (await bouton.isVisible()) {
    for (let i = 0; i < fois; i++) await bouton.click();
    return;
  }
  const filon = page.getByRole("button", { name: /Le filon/ });
  for (let i = 0; i < fois; i++) await filon.press("Enter");
}

async function sansDefiler(page: Page, etape: string) {
  const l = await page.evaluate(() => ({ haut: document.documentElement.scrollHeight - innerHeight, large: document.documentElement.scrollWidth - innerWidth }));
  expect(l.haut, `${etape} : l'écran défile`).toBeLessThanOrEqual(0);
  expect(l.large, `${etape} : l'écran défile de côté`).toBeLessThanOrEqual(0);
}

test("l'affiche mène au jeu : la mine se dessine, « Comment jouer » s'ouvre", async ({ page }) => {
  await page.goto("/jeux");
  await ouvrirJeuAccueil(page, "tour");
  await expect(page).toHaveURL(/\/jeux\/tour-gobelin$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("La tour du Roi gobelin");
  await pret(page);
  await sansDefiler(page, "écran du jeu");
  await sansDefilementHorizontal(page, "/jeux/tour-gobelin");

  await page.getByRole("button", { name: "Comment jouer" }).click();
  const aide = page.getByRole("dialog", { name: "Comment jouer" });
  await expect(aide.getByText(/Recrute/)).toBeVisible();
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toBeHidden();
});

test("sans compte : piocher, recruter, s'améliorer ; la partie reste sur l'appareil", async ({ browser }) => {
  const contexte = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await contexte.newPage();
  await page.goto("/jeux/tour-gobelin?test");
  await pret(page);
  await piocher(page, 16);
  expect((await etat(page)).or).toBeGreaterThanOrEqual(15);

  // Le premier métier se recrute ; le suivant reste caché.
  const piocheur = page.getByRole("button", { name: /^Gobelin à la pioche/ });
  await piocheur.click();
  expect((await etat(page)).b[0]).toBe(1);
  await expect(page.getByRole("button", { name: "Métier pas encore dévoilé" })).toBeVisible();

  // Une amélioration apparaît, et double le toucher.
  await donnerOr(page, 400);
  await piocheur.click();
  const amelioration = page.getByRole("button", { name: /^Doigts de troll/ });
  await expect(amelioration).toBeVisible();
  await amelioration.click();
  await expect(page.locator(".tg-clic")).toHaveText("+2 par toucher");
  await sansDefiler(page, "partie");

  await expect(page.getByRole("link", { name: "Connecte-toi" })).toBeVisible();
  await page.reload();
  await pret(page);
  const apres = await etat(page);
  expect(apres.b[0]).toBe(2);
  expect(apres.up).toEqual(["c0"]);
  await contexte.close();
});

test("le trône : au milliard, une tour neuve rapporte des couronnes ; un décret se garde", async ({ page }) => {
  await page.goto("/jeux/tour-gobelin?test");
  await pret(page);
  await expect(page.getByRole("button", { name: /Le trône/ })).toBeHidden();
  await donnerOr(page, 9e9);
  await page.getByRole("button", { name: /Le trône/ }).click();
  const trone = page.getByRole("dialog", { name: "Le trône" });
  await expect(trone.getByText("+2 couronnes")).toBeVisible();
  // Deux touches : la première demande si l'on est sûr.
  await trone.getByRole("button", { name: "Bâtir la tour neuve" }).click();
  await trone.getByRole("button", { name: /Sûr/ }).click();
  await expect(trone).toBeHidden();
  const e = await etat(page);
  expect([e.tours, e.couronnes, e.or]).toEqual([1, 2, 0]);

  await page.getByRole("button", { name: /Le trône/ }).click();
  await trone.getByRole("button", { name: /^Doigts bénis/ }).click();
  await expect(trone.getByText("1 à dépenser")).toBeVisible();
  await expect(trone.getByRole("button", { name: /^Doigts bénis.*déjà pris/ })).toBeVisible();
});

test("avec un compte : la partie suit le compte et entre au classement", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const pseudo = await creerCompte(page, "roi");
  await page.goto("/jeux/tour-gobelin?test");
  await pret(page);
  await donnerOr(page, 2e9);
  // Ouvrir le classement garde la partie sur le compte.
  await page.getByRole("button", { name: /^Classement/ }).click();
  const classement = page.getByRole("dialog", { name: "Classement" });
  await expect(classement.getByText(pseudo)).toBeVisible();
  await classement.getByRole("button", { name: "Fermer" }).click();

  // Sur un appareil vide, la partie revient du compte.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await pret(page);
  expect((await etat(page)).vie).toBeGreaterThanOrEqual(2e9);

  const autre = (await nouvelAppareil(browser)).page;
  await autre.goto("/jeux/classements");
  await expect(autre.getByRole("region", { name: "La tour du Roi gobelin" }).getByText(pseudo)).toBeVisible();
});

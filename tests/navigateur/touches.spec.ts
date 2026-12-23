import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard } from "./aide";

/**
 * Régler sans quitter la partie (le PO, 22/12) : musique, clair ou sombre, et les touches du clavier dans les jeux qui s'y jouent.
 * Les règles des touches (échange, relecture) sont dans tests/unitaires/touches.test.ts.
 */

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

const feuille = (page: Page) => page.getByRole("dialog", { name: "Réglages" });

test("au clavier : changer une touche en pleine course, elle sert tout de suite et reste sur l'appareil", async ({ page, isMobile }) => {
  test.skip(isMobile, "pas de clavier au téléphone");
  test.setTimeout(60_000);
  await page.goto("/jeux/course-du-rat");
  await page.getByRole("button", { name: "Courir" }).click({ timeout: 15_000 });
  const scene = page.locator(".cr-scene");
  await scene.locator(".cr-hud").getByRole("button", { name: "Réglages" }).click();
  await expect(scene).toHaveAttribute("data-ecran", "pause");

  const f = feuille(page);
  await expect(f.getByRole("switch", { name: "Musique" })).toBeVisible();
  await f.getByRole("radio", { name: "Sombre" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "sombre");

  // Échap pendant l'attente annule, sans fermer la feuille.
  await f.getByRole("button", { name: "Pause : P, changer" }).click();
  await expect(f.getByRole("button", { name: "Pause : appuie sur une touche" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(f.getByRole("button", { name: "Pause : P, changer" })).toBeVisible();

  // Espace est déjà « Sauter » : les deux touches échangent, et la case ne se rouvre pas toute seule.
  await f.getByRole("button", { name: "Pause : P, changer" }).click();
  await page.keyboard.press("Space");
  await expect(f.getByRole("button", { name: "Pause : Espace, changer" })).toBeVisible();
  await expect(f.getByRole("button", { name: "Sauter : P, changer" })).toBeVisible();
  // Une touche libre.
  await f.getByRole("button", { name: "Pause : Espace, changer" }).click();
  await page.keyboard.press("m");
  await expect(f.getByRole("button", { name: "Pause : M, changer" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(f).toBeHidden();

  // Dans la partie : M reprend la course puis la remet en pause ; P n'est plus la pause.
  await expect(scene).toHaveAttribute("data-ecran", "pause");
  await page.keyboard.press("p");
  await expect(scene).toHaveAttribute("data-ecran", "pause");
  await page.keyboard.press("m");
  await expect(scene).toHaveAttribute("data-ecran", "jeu");
  await page.keyboard.press("m");
  await expect(scene).toHaveAttribute("data-ecran", "pause");
  // « Comment jouer » montre les touches choisies.
  await page.getByRole("button", { name: "Comment jouer" }).click();
  await expect(page.getByRole("dialog", { name: "Comment jouer" }).locator("li", { hasText: "Pause" }).locator("kbd")).toHaveText("M");

  // Gardé sur l'appareil ; « Touches de départ » remet tout.
  await page.reload();
  await page.getByRole("button", { name: "Réglages" }).filter({ visible: true }).click();
  await expect(f.getByRole("button", { name: "Pause : M, changer" })).toBeVisible();
  await f.getByRole("button", { name: "Touches de départ" }).click();
  await expect(f.getByRole("button", { name: "Pause : P, changer" })).toBeVisible();
  await expect(f.getByRole("button", { name: "Touches de départ" })).toBeHidden();
});

test("La lucarne : les réglages sont à côté de la pause pendant le match, et mettent le match en pause", async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await page.goto("/jeux/lucarne");
  await expect(page.locator(".lu-chargement").filter({ visible: true })).toHaveCount(0, { timeout: 30_000 });
  await page.getByRole("button", { name: "Match rapide" }).click();
  await page.locator(".lu-hud").getByRole("button", { name: "Réglages" }).click();
  await expect(feuille(page).getByRole("switch", { name: "Musique" })).toBeVisible();
  await expect(feuille(page).getByRole("radiogroup", { name: "Apparence" })).toBeVisible();
  // Les touches : seulement avec un clavier.
  await expect(feuille(page).getByRole("heading", { name: "Touches" })).toHaveCount(isMobile ? 0 : 1);
  await feuille(page).getByRole("button", { name: "Fermer" }).click();
  await expect(page.getByRole("region", { name: "Pause" })).toBeVisible();
});

test("sur le site, hors des jeux, pas de touches dans les réglages", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Réglages" }).filter({ visible: true }).first().click();
  await expect(feuille(page).getByRole("switch", { name: "Musique" })).toBeVisible();
  await expect(feuille(page).getByRole("heading", { name: "Touches" })).toHaveCount(0);
});

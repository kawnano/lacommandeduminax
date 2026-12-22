import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, ouvrirReglages } from "./aide";

// L'apparence : Clair, Sombre ou Automatique (par défaut), réglée sur l'appareil, avec ou sans compte.
// Le bon thème est posé avant le premier affichage : pas d'éclair clair quand on est en sombre.

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

const theme = (page: Page) => page.locator("html");

/** Le thème au moment où le HTML vient d'être lu, avant React : c'est ce que voit le premier affichage. */
async function themeAvantReact(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener("readystatechange", () => {
      if (document.readyState === "interactive") (window as unknown as { premierTheme?: string }).premierTheme = document.documentElement.dataset.theme;
    });
  });
}

test("Automatique suit l'appareil dès le premier affichage, et change avec lui", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await themeAvantReact(page);
  await page.goto("/");
  expect(await page.evaluate(() => (window as unknown as { premierTheme?: string }).premierTheme)).toBe("sombre");
  await expect(theme(page)).toHaveAttribute("data-theme", "sombre");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 24, 26)");
  // La barre du navigateur au téléphone prend le même fond (Next peut écrire la balise deux fois).
  expect(await page.locator('meta[name="theme-color"]').evaluateAll((l) => [...new Set(l.map((m) => m.getAttribute("content")))])).toEqual(["#14181a"]);

  await page.emulateMedia({ colorScheme: "light" });
  await expect(theme(page)).toHaveAttribute("data-theme", "clair");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(228, 232, 234)");
});

test("sans compte : le choix se fait dans les réglages du haut et reste sur l'appareil", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Réglages" }).click();
  const feuille = page.getByRole("dialog", { name: "Réglages" });
  await expect(feuille.getByRole("radio", { name: "Automatique" })).toHaveAttribute("aria-checked", "true");
  await feuille.getByRole("radio", { name: "Clair" }).click();
  await expect(feuille.getByRole("radio", { name: "Clair" })).toHaveAttribute("aria-checked", "true");
  await expect(theme(page)).toHaveAttribute("data-theme", "clair");

  // L'appareil reste en sombre, le choix Clair l'emporte, dès le premier affichage.
  await themeAvantReact(page);
  await page.reload();
  expect(await page.evaluate(() => (window as unknown as { premierTheme?: string }).premierTheme)).toBe("clair");
  await expect(theme(page)).toHaveAttribute("data-theme", "clair");
});

test("avec un compte : le choix est aussi dans les réglages, depuis le profil", async ({ page }) => {
  await creerCompte(page, "apparence");
  await page.goto("/profil");
  const reglages = () => ouvrirReglages(page);
  const choix = page.getByRole("dialog", { name: "Réglages" }).getByRole("radiogroup", { name: "Apparence" });
  await reglages();
  await expect(choix.getByRole("radio", { name: "Automatique" })).toHaveAttribute("aria-checked", "true");
  await choix.getByRole("radio", { name: "Sombre" }).click();
  await expect(theme(page)).toHaveAttribute("data-theme", "sombre");
  await expect(theme(page)).toHaveAttribute("data-apparence", "sombre");
  await page.getByRole("dialog", { name: "Réglages" }).getByRole("button", { name: "Fermer" }).click();

  // Aux questions des Jungles, la page prend le ton du thème (ici « Ton année »), le même en clair et en sombre ; la navigation garde l'apparence.
  await page.getByRole("link", { name: "The Jungles" }).first().click();
  await expect(page).toHaveURL(/\/jungles$/);
  await page.locator(".editions .affiche-actions a.bouton.large").click();
  await expect(page).toHaveURL(/\/jungles\?q=/);
  await expect(theme(page)).toHaveAttribute("data-theme", "sombre");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(154, 92, 0)");

  await page.goto("/profil");
  await reglages();
  await expect(choix.getByRole("radio", { name: "Sombre" })).toHaveAttribute("aria-checked", "true");
});

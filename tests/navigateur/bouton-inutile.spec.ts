import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard, animationsFinies, sansDefilementHorizontal } from "./aide";
import { diagnostiquer } from "./diag-temp"; // DIAGNOSTIC TEMPORAIRE

diagnostiquer(test); // DIAGNOSTIC TEMPORAIRE

// Le bouton inutile : un appui, une surprise, et la page revient comme avant (docs/design/bouton-inutile/README.md).
test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

const bouton = (page: Page) => page.getByRole("button", { name: "Le bouton inutile" });
const TELEPHONE = { width: 390, height: 844 };
const ORDINATEUR = { width: 1366, height: 768 };

/** Choisit la prochaine surprise. (Une fois sur cent, la rare passe devant : on la met de côté.) */
async function prochaine(page: Page, surprise: string) {
  await page.evaluate((s) => {
    localStorage.setItem("minax:bouton", JSON.stringify({ sac: [s], derniere: null }));
    const vrai = Math.random;
    Math.random = () => Math.max(0.011, vrai());
  }, surprise);
}
/** Les styles posés sur la page : identiques avant et après une surprise. */
const styles = (page: Page) =>
  page.evaluate(() =>
    [document.body, ...document.querySelectorAll<HTMLElement>(".haut,.logo,.menu>a,.barre.fixe>a,.carte-compte,.affiche,.bi")].map((e) => [e.style.translate, e.style.rotate, e.style.visibility, e.style.overflow, e.style.overflowX].join("|")),
  );

test("sur ordinateur, il est dans la colonne de chaque page, sans la faire défiler", async ({ page }) => {
  await page.setViewportSize(ORDINATEUR);
  for (const chemin of ["/", "/jeux/classements"]) {
    await page.goto(chemin);
    await expect(bouton(page)).toBeInViewport({ ratio: 1 });
    expect(await page.locator(".haut").evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
  }
});

test("au téléphone, il est posé sur le menu, à l'accueil seulement", async ({ page }) => {
  await page.setViewportSize(TELEPHONE);
  await page.goto("/");
  await expect(bouton(page)).toBeInViewport({ ratio: 1 });
  await sansDefilementHorizontal(page, "/");
  await page.goto("/jeux/classements");
  // Le menu s'affiche tout de suite, puis son exemplaire définitif (onglet en cours marqué) prend sa place : on attend l'échange.
  await expect(page.locator(".barre.fixe")).toHaveCount(1);
  await expect(page.locator(".barre.fixe")).toBeVisible();
  await expect(bouton(page)).toBeHidden();
});

test("un appui, une surprise, puis plus rien sur la page", async ({ page }) => {
  await page.setViewportSize(TELEPHONE);
  await page.goto("/");
  await expect(bouton(page)).toBeVisible();
  await animationsFinies(page);
  const avant = await styles(page);
  await prochaine(page, "rien");
  await bouton(page).click();
  await expect(page.locator(".bi-bulle")).toHaveText("Rien.");
  await expect(page.locator(".bi-dessus")).toHaveCount(0, { timeout: 15_000 });
  expect(await styles(page)).toEqual(avant);
});

test("Échap coupe la surprise et remet tout en place", async ({ page }) => {
  await page.setViewportSize(ORDINATEUR);
  await page.goto("/");
  await expect(bouton(page)).toBeVisible();
  await animationsFinies(page);
  const avant = await styles(page);
  await prochaine(page, "gravite");
  await bouton(page).click();
  await expect(page.locator(".bi-dessus")).toHaveCount(1);
  await page.waitForTimeout(1500);
  await page.keyboard.press("Escape");
  await expect(page.locator(".bi-dessus")).toHaveCount(0);
  expect(await styles(page)).toEqual(avant);
});

test("avec les mouvements réduits, une phrase et rien qui bouge", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize(TELEPHONE);
  await page.goto("/");
  await expect(bouton(page)).toBeVisible();
  const avant = await styles(page);
  await prochaine(page, "atterrissage");
  await bouton(page).click();
  await expect(page.locator(".bi-bulle")).toHaveText("Pardon.");
  expect((await styles(page)).slice(1)).toEqual(avant.slice(1));
});

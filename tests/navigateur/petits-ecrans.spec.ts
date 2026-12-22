import { expect, test } from "@playwright/test";
import { sansDefilementHorizontal } from "./aide";

/** Les défauts relevés par le bilan du 22/12 : adresse inconnue, erreur de connexion hors de l'écran, téléphone couché. */

test("une adresse inconnue : notre page, avec le retour à l'accueil", async ({ page }) => {
  const reponse = await page.goto("/cette-page-n-existe-pas");
  expect(reponse?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Tu t'es perdu." })).toBeVisible();
  await page.getByRole("link", { name: "Retour à l'accueil" }).click();
  await expect(page).toHaveURL("/");
});

test("mauvais mot de passe : le message est à l'écran, au-dessus du bouton", async ({ page }) => {
  await page.goto("/connexion");
  await page.getByRole("button", { name: "Avec un mot de passe" }).click();
  await page.getByLabel("Pseudo").fill("personne-de-ce-nom");
  await page.getByLabel("Mot de passe").fill("un mauvais mot de passe");
  const entrer = page.getByRole("button", { name: "Se connecter" });
  await entrer.click();
  const message = page.getByText("Pseudo ou mot de passe incorrect.");
  await expect(message).toBeInViewport();
  expect((await message.boundingBox())!.y).toBeLessThan((await entrer.boundingBox())!.y);
});

for (const [nom, adresse, action] of [
  ["La file", "/jouer/file", "Créer un salon"],
  ["La balance", "/jouer", "Créer un salon"],
  ["La course du rat", "/jeux/course-du-rat", "Courir"],
  ["La lucarne", "/jeux/lucarne", "Jouer le tournoi"],
] as const) {
  test(`téléphone couché : ${nom} montre son action en entier, à côté de la démo`, async ({ page }) => {
    await page.setViewportSize({ width: 750, height: 340 });
    await page.goto(adresse);
    const bouton = page.getByRole("button", { name: action });
    await expect(bouton).toBeInViewport({ ratio: 1 });
    const titre = (await page.getByRole("heading", { level: 1 }).first().boundingBox())!;
    expect(titre.y + titre.height).toBeLessThan((await bouton.boundingBox())!.y);
    expect(titre.x + titre.width).toBeLessThan(500);
    await sansDefilementHorizontal(page, `${nom}, téléphone couché`);
  });
}

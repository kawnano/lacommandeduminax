import { expect, test, type Page } from "@playwright/test";
import { nouvelAppareil, ouvrirJeuAccueil, sansDefilementHorizontal } from "./aide";

/**
 * Le poids lourd (docs/design/poids-lourd/README.md) : une mêlée sur un ring, le dernier debout gagne. Seul contre l'ordinateur,
 * ou à distance par un salon où l'ordinateur prend les places vides. Celui qui ne touche à rien finit dehors, puis dans le public.
 */

async function sansDefiler(page: Page, etape: string) {
  const l = await page.evaluate(() => ({ haut: document.documentElement.scrollHeight - innerHeight, large: document.documentElement.scrollWidth - innerWidth }));
  expect(l.haut, `${etape} : l'écran défile`).toBeLessThanOrEqual(0);
  expect(l.large, `${etape} : l'écran défile de côté`).toBeLessThanOrEqual(0);
}

async function pret(page: Page) {
  // Next garde la page quittée dans le document, cachée : on ne regarde que celle qui se voit.
  await expect(page.locator(".pl-jeu").filter({ visible: true })).toHaveCount(1);
  await expect(page.locator(".pl-chargement").filter({ visible: true })).toHaveCount(0, { timeout: 30_000 });
}

test("sans compte : la carte mène au jeu ; règles, figurine, adversaires, combat, pause", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/jeux");
  await ouvrirJeuAccueil(page, "poids");
  await expect(page).toHaveURL(/\/jeux\/poids-lourd$/);
  await pret(page);
  await expect(page.getByRole("heading", { name: "Le poids lourd" })).toBeVisible();
  await sansDefiler(page, "accueil du jeu");
  await sansDefilementHorizontal(page, "/jeux/poids-lourd");

  await page.getByRole("button", { name: "Comment jouer" }).click();
  const aide = page.getByRole("dialog", { name: "Comment jouer" });
  await expect(aide.getByText("Rester le dernier sur le ring")).toBeVisible();
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toHaveCount(0);

  // Sa figurine et le nombre d'adversaires restent sur l'appareil.
  await page.getByRole("button", { name: "Changer" }).click();
  await page.getByRole("radio", { name: "Le Chat" }).click();
  await expect(page.getByText("74 kg")).toBeVisible();
  await page.getByRole("radio", { name: "3", exact: true }).click();
  await sansDefiler(page, "choix de la figurine");
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await expect(page.locator(".pl-moi")).toContainText("Le Chat");

  await page.getByRole("button", { name: "Monter sur le ring" }).click();
  await expect(page.locator(".pl-rang li")).toHaveCount(4);
  await expect(page.locator(".pl-rang [data-toi]")).toHaveAttribute("data-id", "chat");
  await sansDefiler(page, "combat");

  // En pause, le temps du ring s'arrête ; les règles et les réglages restent à portée.
  await page.keyboard.press("Escape");
  const pause = page.getByRole("region", { name: "Pause" });
  await expect(pause).toBeVisible();
  const temps = await page.locator(".pl-retrecit").innerText();
  await page.waitForTimeout(1500);
  expect(await page.locator(".pl-retrecit").innerText(), "le combat continue pendant la pause").toBe(temps);
  await expect(pause.getByRole("button", { name: "Comment jouer" })).toBeVisible();
  await pause.getByRole("button", { name: "Reprendre" }).click();
  await expect(pause).toHaveCount(0);
  await page.getByRole("button", { name: "Pause" }).click();
  await pause.getByRole("button", { name: "Quitter" }).click();
  await expect(page.getByRole("heading", { name: "Le poids lourd" })).toBeVisible();

  // Partir en plein combat puis revenir : on retombe sur l'accueil du jeu, prêt à jouer.
  await page.getByRole("button", { name: "Monter sur le ring" }).click();
  await expect(page.locator(".pl-rang li")).toHaveCount(4);
  await page.goBack();
  await expect(page).toHaveURL(/\/jeux$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/jeux\/poids-lourd$/);
  await pret(page);
  await expect(page.locator(".pl-moi")).toContainText("Le Chat");
  await page.getByRole("button", { name: "Monter sur le ring" }).click();
  await expect(page.locator(".pl-rang li")).toHaveCount(4);

  await page.reload();
  await expect(page.locator(".pl-moi")).toContainText("Le Chat");
});

test("sans bouger, on finit dehors, on lance depuis le public, puis le combat a un gagnant", async ({ page }) => {
  test.setTimeout(200_000);
  // Un écran de téléphone : moins de pixels à dessiner sans carte graphique, le combat garde son rythme.
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/jeux/poids-lourd");
  await pret(page);
  await page.getByRole("button", { name: "Changer" }).click();
  await page.getByRole("radio", { name: "3", exact: true }).click();
  await page.getByRole("button", { name: "Monter sur le ring" }).click();
  const fin = page.getByRole("region", { name: "Fin du combat" });
  const passer = page.getByRole("button", { name: "Passer la fin" });
  await expect(fin.or(passer)).toBeVisible({ timeout: 170_000 });
  if (await passer.isVisible()) {
    await page.getByRole("radio", { name: "Chaise" }).click();
    await expect(page.getByRole("radio", { name: "Chaise" })).toBeChecked();
    await sansDefiler(page, "dans le public");
    await passer.click();
  }
  await expect(fin).toBeVisible({ timeout: 60_000 });
  await expect(fin.getByRole("heading")).toHaveText(/gagne/);
  await expect(fin.locator(".pl-ordre li")).toHaveCount(4);
  await sansDefiler(page, "fin du combat");
  await fin.getByRole("button", { name: "Revanche" }).click();
  await expect(page.locator(".pl-rang li")).toHaveCount(4);
});

test("à distance : l'un crée le salon, l'autre rejoint par le lien, l'ordinateur prend les places vides ; quitter libère la place", async ({ page, browser }) => {
  test.setTimeout(120_000);
  // Deux scènes à la fois sans carte graphique : la taille d'un téléphone, comme au-dessus.
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/jeux/poids-lourd");
  await pret(page);
  await page.getByRole("button", { name: "Avec des amis" }).click();
  await page.getByRole("button", { name: "Créer un salon" }).click();
  await expect(page).toHaveURL(/\/jeux\/poids-lourd\/[A-Z0-9]+$/);
  const code = page.url().split("/").pop()!;
  await page.getByPlaceholder("Ton pseudo").fill("Hôte");
  await page.getByRole("radio", { name: "L'Ours" }).click();
  await page.getByRole("button", { name: "Rejoindre" }).click();
  await expect(page.getByRole("button", { name: "En attente d'un ami" })).toBeDisabled();
  await pret(page);
  await sansDefiler(page, "salon");

  const autre = (await nouvelAppareil(browser)).page;
  await autre.setViewportSize(page.viewportSize()!);
  await autre.goto(`/jouer/${code}`);
  await expect(autre).toHaveURL(new RegExp(`/jeux/poids-lourd/${code}$`));
  await autre.getByPlaceholder("Ton pseudo").fill("Invité");
  await autre.getByRole("button", { name: "Rejoindre" }).click();
  await expect(autre.getByText("En attente de Hôte")).toBeVisible();
  await expect(autre.locator(".pl-places")).toContainText("+7");
  // La même figurine que l'autre : la couleur et le nom les distinguent.
  await autre.getByRole("button", { name: "Ma figurine" }).click();
  await autre.getByRole("radio", { name: "L'Ours" }).click();
  await autre.getByRole("button", { name: "OK" }).click();

  await page.getByRole("radio", { name: "4", exact: true }).click();
  await expect(autre.locator(".pl-places")).toContainText("+2");
  await page.getByRole("button", { name: "Lancer le combat" }).click();
  for (const p of [page, autre]) await expect(p.locator(".pl-rang li")).toHaveCount(4);
  for (const p of [page, autre]) {
    await expect(p.locator(".pl-rang [data-id=ours]")).toHaveCount(2);
    await expect(p.locator(".pl-rang [data-toi] .mq-sigle")).toHaveText("TOI");
    await expect(p.locator(".pl-pseudo")).toHaveCount(2);
  }
  await expect(autre.locator(".pl-pseudo").filter({ hasText: "Hôte" })).toHaveCount(1);
  await sansDefiler(page, "combat à distance");

  await page.getByRole("button", { name: "Quitter le salon" }).click();
  await expect(page).toHaveURL(/\/jeux\/poids-lourd$/);
  await expect(autre.locator(".pl-pseudo").filter({ hasText: "Hôte" })).toHaveCount(0);
  await expect(autre.locator(".pl-rang li")).toHaveCount(4);
});

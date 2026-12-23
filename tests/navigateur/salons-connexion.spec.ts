import { expect, type Page } from "@playwright/test";
import { creerCompte, nouvelAppareil, test } from "./aide";

/**
 * La connexion d'un salon qui flanche (src/components/jeux/flux.ts) : le site répond en erreur le temps d'une mise à jour, le joueur
 * est prévenu et revient tout seul ; il ne lit « La partie est finie » que si le salon a vraiment disparu.
 */
const COUPURE = "Connexion perdue. On réessaie…";

async function entrer(page: Page, pseudo: string) {
  await page.getByPlaceholder("Ton pseudo").fill(pseudo);
  await page.getByRole("button", { name: "Entrer dans le salon" }).click();
}

test("le site répond en erreur un moment : le joueur est prévenu, puis retrouve son salon", async ({ browser, page }) => {
  test.setTimeout(90_000);
  const hote = (await nouvelAppareil(browser)).page;
  await hote.setViewportSize(page.viewportSize()!);
  await hote.goto("/jouer/etage");
  await hote.getByRole("button", { name: "Ouvrir une cabine" }).click();
  await expect(hote).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);

  let panne = true;
  await hote.route(/\/api\/etage\/[A-Z]{4}\/flux$/, (route) => (panne ? route.fulfill({ status: 502 }) : route.continue()));
  await entrer(hote, "Hôte du test");
  await expect(hote.getByText(COUPURE)).toBeVisible({ timeout: 10_000 });
  await expect(hote.getByText("Ce code n'existe plus")).toBeHidden();
  panne = false;
  await expect(hote.getByRole("button", { name: "Monter" })).toBeEnabled({ timeout: 15_000 });
  await expect(hote.getByText(COUPURE)).toBeHidden();
});

test("la place quittée dans un autre onglet : l'écran resté ouvert l'apprend", async ({ browser, page }) => {
  test.setTimeout(90_000);
  const hote = (await nouvelAppareil(browser)).page;
  await hote.setViewportSize(page.viewportSize()!);
  await hote.goto("/jouer/etage");
  await hote.getByRole("button", { name: "Ouvrir une cabine" }).click();
  await expect(hote).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  await entrer(hote, "Hôte du test");
  await expect(hote.getByRole("button", { name: "Monter" })).toBeEnabled();
  const second = await hote.context().newPage();
  await second.goto(hote.url());
  await second.getByRole("button", { name: "Quitter la cabine" }).click();
  await expect(second).toHaveURL(/\/jeux$/);
  await expect(hote.getByRole("heading", { name: "La partie est finie" })).toBeVisible({ timeout: 15_000 });
});

test("un membre arrive pendant une coupure : il entre dès que le réseau revient, sans rien toucher", async ({ browser, page }) => {
  test.setTimeout(90_000);
  const hote = (await nouvelAppareil(browser)).page;
  await hote.goto("/jouer/etage");
  await hote.getByRole("button", { name: "Ouvrir une cabine" }).click();
  await expect(hote).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  await entrer(hote, "Hôte du test");
  await expect(hote.getByRole("button", { name: "Monter" })).toBeEnabled();

  await creerCompte(page, "coupure");
  let coupe = true;
  await page.route(/\/api\/etage\/[A-Z]{4}$/, (route) => (coupe ? route.abort("connectionreset") : route.continue()));
  await page.goto(new URL(hote.url()).pathname);
  await expect(page.getByRole("alert").filter({ hasText: "Réessaie" }).first()).toBeVisible({ timeout: 10_000 });
  coupe = false;
  await expect(page.getByText("En attente de Hôte du test")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("alert").filter({ hasText: "Réessaie" })).toHaveCount(0);
});

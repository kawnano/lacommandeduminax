import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, sansDefilementHorizontal } from "./aide";

// Les éditions passées : la liste en affiches, le palmarès de 2025 (un thème par écran),
// son image à télécharger et son diaporama à revoir.

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

async function ouvrirPalmares2025(page: Page) {
  await page.goto("/historique");
  await expect(page.getByRole("heading", { level: 1, name: "Les éditions" })).toBeVisible();
  await page.getByRole("link", { name: /The Jungles 2025/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "The Jungles 2025" })).toBeVisible();
}

test("palmarès 2025 : un thème par écran, la piste et les boutons font passer de l'un à l'autre", async ({ page }) => {
  await creerCompte(page, "palmares");
  await ouvrirPalmares2025(page);
  // On ouvre sur des gagnants ; les réponses de chacun (« Ton année ») sont à la fin.
  await expect(page.getByRole("region", { name: "Musique" })).toBeVisible();
  const themes = page.getByRole("navigation", { name: "Thèmes" });
  await expect(themes.getByRole("button", { name: "Thème précédent" })).toBeDisabled();
  await themes.getByRole("button").last().click();
  await expect(page.getByRole("region", { name: "Musique" })).toHaveCount(0);
  await page.getByRole("list", { name: "Thèmes" }).getByRole("button", { name: /^Ton année/ }).click();
  await expect(page.getByRole("region", { name: "Ton année" }).getByRole("heading", { name: "En un mot ?" })).toBeVisible();

  await page.getByRole("list", { name: "Thèmes" }).getByRole("button", { name: /^Cinéma/ }).click();
  await expect(page.getByRole("region", { name: "Cinéma" })).toBeVisible();
  await sansDefilementHorizontal(page, "palmarès, Cinéma");

  await page.getByRole("link", { name: "Toutes les éditions" }).click();
  await expect(page).toHaveURL(/\/historique$/);
});

test("palmarès 2025 : l'image se télécharge (PNG)", async ({ page }) => {
  await creerCompte(page, "image");
  await ouvrirPalmares2025(page);
  const lien = page.getByRole("link", { name: "Télécharger l'image" });
  const r = await page.request.get((await lien.getAttribute("href"))!);
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toBe("image/png");
  expect((await r.body()).length).toBeGreaterThan(10_000);
});

test("revoir 2025 en diaporama : suivante, précédente, clavier, quitter", async ({ page }) => {
  await creerCompte(page, "diapo");
  await ouvrirPalmares2025(page);
  await page.getByRole("link", { name: "Revoir en diaporama" }).click();
  await expect(page).toHaveURL(/\/ceremonie\?edition=/);
  await expect(page.getByRole("heading", { level: 1, name: "The Jungles 2025" })).toBeVisible();
  const compteur = page.getByLabel(/^Diapo \d+ sur \d+$/);
  await expect(compteur).toHaveText(/^1 \/ \d+$/);
  const total = Number((await compteur.textContent())!.split("/")[1]);
  expect(total).toBeGreaterThan(10);

  // Le son se coupe (le diaporama se partage sur Discord).
  await page.getByRole("button", { name: "Son", exact: true }).click();
  await expect(page.getByRole("button", { name: "Muet", exact: true })).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("button", { name: "Suivante" }).click();
  await expect(compteur).toHaveText(`2 / ${total}`);
  await page.keyboard.press("ArrowRight");
  await expect(compteur).toHaveText(`3 / ${total}`);
  await page.keyboard.press("ArrowLeft");
  await expect(compteur).toHaveText(`2 / ${total}`);
  await page.getByRole("button", { name: "Précédente" }).click();
  await expect(compteur).toHaveText(`1 / ${total}`);
  await expect(page.getByRole("button", { name: "Précédente" })).toBeDisabled();

  // Une diapo précise s'ouvre par son adresse (reprendre la cérémonie là où on en était).
  await page.goto(`${page.url()}&pas=5`);
  await expect(compteur).toHaveText(`6 / ${total}`);

  await page.getByRole("link", { name: "Quitter" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "The Jungles 2025" })).toBeVisible();
});

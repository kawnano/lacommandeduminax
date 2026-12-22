import { expect, test } from "@playwright/test";
import { adresseAuHasard, creerCompte, ouvrirPorte } from "./aide";

// Mon récap : après avoir répondu, il est dans le profil, en paquet de cartes, et le profil reprend son aspect au retour.
// Chacun ne voit que le sien. Le paquet lui-même (cartes, export, secrets) : recap-cartes.spec.ts.

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

test("après une réponse, mon récap est dans le profil, et un autre compte ne le voit pas", async ({ page, browser }) => {
  await creerCompte(page, "recap");
  await page.goto("/jungles?q=mot");
  const mot = page.locator("input[id^='mot-']");
  const envoi = page.waitForResponse((r) => r.request().method() === "POST");
  await mot.fill("Mémorable");
  await mot.blur();
  await envoi;

  // Passer par les awards avant le profil : leurs couleurs ne doivent pas déteindre.
  await page.getByRole("link", { name: "Profil" }).or(page.locator('a[href="/profil"]')).first().click();
  await expect(page).toHaveURL(/\/profil$/);
  const lien = (await ouvrirPorte(page, "Souvenirs")).getByRole("link", { name: /Mon récap/ });
  await expect(lien).toBeVisible();
  const href = (await lien.getAttribute("href"))!;
  await lien.click();
  await expect(page.getByRole("heading", { name: "Mon récap The Jungles 2026" })).toBeAttached();
  await expect(page.locator("[data-secret]").filter({ hasText: "Mémorable" }).first()).toBeAttached();

  // Retour au profil, là où on l'a laissé, qui reprend ses couleurs.
  await page.getByRole("link", { name: "Retour", exact: true }).click();
  await expect(page).toHaveURL(/\/profil$/);
  await expect(page.getByRole("heading", { name: "Mes souvenirs" })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(228, 232, 234)");

  // Un autre compte, sur la même adresse : son propre récap, sans ma réponse.
  const autre = await browser.newPage({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
  await creerCompte(autre, "autre");
  await autre.goto(href);
  await expect(autre.getByRole("heading", { name: "Mon récap The Jungles 2026" })).toBeAttached();
  await expect(autre.getByText("Mémorable")).toHaveCount(0);
  await autre.close();
});

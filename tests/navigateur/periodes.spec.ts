import { expect, test } from "@playwright/test";
import { adresseAuHasard, creerCompte, ouvrirReglages } from "./aide";

// Le site s'habille selon la période (Noël, Nouvel An) : décor, têtes à bonnet, musique.
// Les tests tournent à la vraie date : on choisit la période par l'adresse (?periode=…), gardée le temps de l'onglet.

// Le reste de la suite tourne décor coupé (playwright.config.ts, sansDecor) : ici, l'appareil part des réglages par défaut, décor allumé.
test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() }, storageState: { cookies: [], origins: [] } });

test("à Noël : guirlande, neige et scène du bas ; ?periode=aucune rend le comptoir de tous les jours", async ({ page }) => {
  await page.goto("/?periode=noel");
  await expect(page.locator("html")).toHaveAttribute("data-periode", "noel");
  await expect(page.locator(".guirlande")).toBeVisible();
  // La scène du bas ne fait jamais défiler une page qui tient dans l'écran : montrée dans le vide du bas, sinon cachée.
  await expect(page.locator("html")).toHaveAttribute("data-scene", /^(fond|cache|pied)$/);
  if ((await page.locator("html").getAttribute("data-scene")) !== "pied") expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  // Sur un écran trop bas pour la page, elle vient tout en bas, après le contenu.
  const ecran = page.viewportSize()!;
  await page.setViewportSize({ width: ecran.width, height: 420 });
  await expect(page.locator("html")).toHaveAttribute("data-scene", "pied");
  await expect(page.locator(".scene-saison")).toBeVisible();
  await expect(page.locator(".scene-saison img.pere-noel")).toHaveJSProperty("complete", true);
  await page.setViewportSize(ecran);
  // Rien ne dépasse de l'écran du téléphone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

  // La période reste choisie en changeant de page.
  await page.goto("/jeux");
  await expect(page.locator("html")).toHaveAttribute("data-periode", "noel");

  await page.goto("/?periode=aucune");
  await expect(page.locator("html")).not.toHaveAttribute("data-periode");
  await expect(page.locator(".guirlande")).toBeHidden();
  await expect(page.locator(".scene-saison")).toBeHidden();
});

test("au Nouvel An : étoiles à la place des ampoules, confettis, champagne et ballons ; rien de Noël n'est téléchargé", async ({ page }) => {
  await page.goto("/?periode=nouvel-an");
  await expect(page.locator("html")).toHaveAttribute("data-periode", "nouvel-an");
  await expect(page.locator(".guirlande-etoiles")).toBeVisible();
  await expect(page.locator(".guirlande")).toBeHidden();
  await expect(page.locator(".neige")).toBeVisible();
  const ecran = page.viewportSize()!;
  await page.setViewportSize({ width: ecran.width, height: 420 });
  await expect(page.locator("html")).toHaveAttribute("data-scene", "pied");
  // À l'accueil d'un téléphone court, les ballons laissent leur place au bouton violet (bouton-inutile.css) : le champagne reste.
  await expect(page.locator(".scene-saison img.na-champagne")).toBeVisible();
  await expect(page.locator(".scene-saison img.na-champagne")).toHaveJSProperty("complete", true);
  await expect(page.locator(".scene-saison img.pere-noel")).toBeHidden();
  // Ailleurs, sans le bouton violet, les ballons et « 2027 » sont là.
  await page.goto("/jeux");
  await expect(page.locator("html")).toHaveAttribute("data-scene", "pied");
  await expect(page.locator(".scene-saison img.na-ballons")).toBeVisible();
  await expect(page.locator(".scene-saison img.na-annee")).toBeVisible();
  await page.setViewportSize(ecran);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await page.evaluate(() => performance.getEntriesByType("resource").filter((e) => e.name.includes("/decor/noel/")).length)).toBe(0);
});

test("le décor de saison se coupe dans les réglages, et reste coupé sur l'appareil", async ({ page, isMobile }) => {
  await creerCompte(page, "saison");
  await page.goto("/?periode=noel");
  // La tête du compte, en haut, porte le bonnet.
  const tete = page.getByRole("banner").locator('img[src*="/bande/portraits/"]').first();
  await expect(tete).toHaveAttribute("src", /-noel-\d+\.webp/);

  // Au téléphone, avec un compte, les Réglages sont dans le haut du profil.
  if (isMobile) await page.goto("/profil?periode=noel");
  const decor = (await ouvrirReglages(page)).getByRole("switch", { name: "Décor de saison" });
  await expect(decor).toHaveAttribute("aria-checked", "true");
  await decor.click();
  await expect(decor).toHaveAttribute("aria-checked", "false");
  await expect(page.locator("html")).not.toHaveAttribute("data-periode");
  await expect(page.locator(".guirlande")).toBeHidden();
  await expect(tete).not.toHaveAttribute("src", /-noel-/);

  await page.goto("/?periode=noel");
  await expect(page.locator("html")).toHaveAttribute("data-saison", "noel");
  await expect(page.locator("html")).not.toHaveAttribute("data-periode");
  await expect(page.locator(".scene-saison")).toBeHidden();
});

test("hors période, pas d'interrupteur de décor dans les réglages", async ({ page }) => {
  await page.goto("/?periode=aucune");
  await page.getByRole("banner").getByRole("button", { name: "Réglages" }).click();
  await expect(page.getByRole("dialog", { name: "Réglages" }).getByRole("radio", { name: "Clair" })).toBeVisible();
  await expect(page.getByRole("switch", { name: "Décor de saison" })).toHaveCount(0);
});

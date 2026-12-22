import { expect as attendre, test, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, sansDefilementHorizontal, ouvrirPorte } from "./aide";

// L'atelier de la figurine (maquette choisie par le PO le 18/12, docs/design/atelier/) : on part de la figurine neutre,
// on la peint étape par étape, on l'enregistre ; elle devient l'avatar du compte et se modifie ensuite depuis le profil.

// Au format téléphone, mouvements réduits : la figurine est dessinée sans glissement de caméra. Sur les machines de GitHub,
// sans carte graphique, c'est le processeur qui dessine : on lui épargne les grandes toiles et les images de transition.
// Le premier dessin compile la figurine : sans carte graphique, il fige la page plusieurs secondes. On attend donc plus longtemps.
const expect = attendre.configure({ timeout: 30_000 });
test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() }, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });

/** Le portrait du haut du site (caché au téléphone sur le profil, où la figurine est déjà en grand). */
const avatarProfil = (page: Page) => page.getByRole("link", { name: /^Mon profil/, includeHidden: true }).locator("img");
const rangee = (page: Page, nom: string) => page.getByRole("group", { name: nom, exact: true });

test("créer sa figurine pas à pas, la porter, puis la modifier", async ({ page }) => {
  // Sur les machines de GitHub, sans carte graphique, le processeur dessine chaque figurine et chaque tuile : c'est lent.
  test.setTimeout(240_000);
  await creerCompte(page, "atelier");
  await page.goto("/profil");
  await (await ouvrirPorte(page, "Ma tenue")).getByRole("link", { name: "Créer la mienne" }).click();
  await expect(page).toHaveURL(/\/profil\/figurine$/);
  await expect(page.getByRole("heading", { level: 1, name: "Ma figurine" })).toBeVisible();

  // 8 étapes, la silhouette d'abord ; « Retour » est grisé au départ.
  await expect(page.getByRole("heading", { level: 2, name: "Silhouette" })).toBeVisible();
  await expect(page.getByText("1 sur 8")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retour" })).toBeDisabled();
  await rangee(page, "Taille").getByRole("button", { name: "Grand" }).click();
  await expect(rangee(page, "Taille").getByRole("button", { name: "Grand" })).toHaveAttribute("aria-pressed", "true");

  // Défaire revient au choix d'avant.
  await rangee(page, "Carrure").getByRole("button", { name: "Costaud" }).click();
  await page.getByRole("button", { name: "Défaire" }).click();
  await expect(rangee(page, "Carrure").getByRole("button", { name: "Normale" })).toHaveAttribute("aria-pressed", "true");

  // On saute au visage par les points d'étape : la couleur de la barbe n'apparaît qu'avec une barbe.
  await page.getByRole("button", { name: "Visage" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Visage" })).toBeVisible();
  await expect(rangee(page, "Couleur de la barbe")).toHaveCount(0);
  await rangee(page, "Barbe").getByRole("button", { name: "Longue" }).click();
  await rangee(page, "Couleur de la barbe").getByRole("button", { name: "Noir" }).click();
  await sansDefilementHorizontal(page, "/profil/figurine");

  // Jusqu'à la dernière étape, où « Suivant » devient « Enregistrer ».
  for (let i = 4; i < 8; i++) await page.getByRole("button", { name: "Suivant" }).click();
  await expect(page.getByText("8 sur 8")).toBeVisible();
  const portrait = page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/profil/figurine"));
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await portrait;

  // De retour au profil : l'avatar est le portrait de la nouvelle figurine, servi par notre serveur.
  await expect(page).toHaveURL(/\/profil$/, { timeout: 60_000 });
  await expect(avatarProfil(page)).toHaveAttribute("src", /^\/api\/figurines\/[0-9a-f-]{36}\/[0-9a-f]{8}-128\.webp$/);
  const src = (await avatarProfil(page).getAttribute("src"))!;
  const image = await page.request.get(src.replace("-128.", "-512."));
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toBe("image/webp");

  // La modifier : l'atelier rouvre avec ses choix ; sans changement, rien à enregistrer.
  // Le profil est resté là où on l'a quitté : sur « Ma tenue », avec la nouvelle figurine portée.
  const tenue = page.getByRole("region", { name: "Ma tenue" });
  await expect(tenue.getByRole("list", { name: "Les figurines" }).getByRole("button", { name: "La mienne" })).toHaveAttribute("aria-pressed", "true");
  await tenue.getByRole("link", { name: "Modifier la mienne" }).click();
  await page.getByRole("button", { name: "Visage" }).click();
  await expect(rangee(page, "Barbe").getByRole("button", { name: "Longue" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Bas" }).click();
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  await rangee(page, "Baskets").getByRole("button", { name: "Rouge" }).click();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(/\/profil$/, { timeout: 60_000 });
  await expect(avatarProfil(page)).not.toHaveAttribute("src", src);
});

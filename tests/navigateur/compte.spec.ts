import { expect, test } from "@playwright/test";
import { connecteEnTantQue, ouvrirReglages } from "./aide";

// Chaque test se présente avec sa propre adresse (comme un appareil différent derrière Caddy) :
// la limite de 5 inscriptions par heure et par adresse reste active, mais les tests ne se gênent pas.
test.use({
  extraHTTPHeaders: { "x-forwarded-for": `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` },
});

test("inscription avec un mot de passe, profil, puis déconnexion", async ({ page }) => {
  const pseudo = `essai${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  await page.goto("/inscription");
  await expect(page.getByRole("heading", { level: 1, name: "Prends ta place" })).toBeVisible();
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  // Le pseudo s'écrit sur le ticket de la figurine.
  await expect(page.locator(".ins-ticket")).toContainText(pseudo);
  await page.getByRole("button", { name: "Mot de passe à la place" }).click();
  await page.getByLabel("Mot de passe").filter({ visible: true }).fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();

  await expect(page.getByRole("heading", { level: 1, name: `Bienvenue, ${pseudo}` })).toBeVisible();
  await expect(connecteEnTantQue(page, pseudo)).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Navigation principale" })).toBeVisible();

  await page.getByRole("link", { name: /Mon profil/ }).click();
  await expect(page.getByRole("heading", { name: "Mon profil" })).toBeVisible();
  const reglages = await ouvrirReglages(page);
  await expect(reglages.getByText(`@${pseudo}`)).toBeVisible();
  await reglages.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page.getByRole("link", { name: "Créer mon compte" })).toBeVisible();
});

test("un pseudo tapé avant la fin du chargement est gardé", async ({ page }) => {
  // Comme sur un téléphone lent : la page est affichée, son code arrive plus tard.
  await page.route(/_next\/static\/.*\.js/, async (route) => {
    await new Promise((suite) => setTimeout(suite, 1000));
    await route.continue();
  });
  const pseudo = `lent${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  await page.goto("/inscription", { waitUntil: "commit" });
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  const motDePasse = page.getByLabel("Mot de passe").filter({ visible: true });
  // Le bouton ne répond qu'une fois le code arrivé ; sans passkey possible, le champ s'affiche tout seul.
  await expect(async () => {
    const bouton = page.getByRole("button", { name: "Mot de passe à la place" });
    if (await bouton.isVisible()) await bouton.click({ timeout: 500 });
    await expect(motDePasse).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(page.getByRole("textbox", { name: "Ton pseudo" })).toHaveValue(pseudo);
  await motDePasse.fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(connecteEnTantQue(page, pseudo)).toBeVisible();
});

test("après un mauvais mot de passe, le pseudo reste : corriger le mot de passe suffit", async ({ page, browser }) => {
  const pseudo = `retour${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  await page.goto("/inscription");
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  await page.getByRole("button", { name: "Mot de passe à la place" }).click();
  await page.getByLabel("Mot de passe").filter({ visible: true }).fill("le bon mot de passe");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(connecteEnTantQue(page, pseudo)).toBeVisible();

  // Un autre appareil, sans session.
  const autre = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } });
  const p = await autre.newPage();
  await p.goto("/connexion");
  await p.getByRole("button", { name: "Avec un mot de passe" }).click();
  await p.getByRole("textbox", { name: "Pseudo" }).fill(pseudo);
  await p.getByLabel("Mot de passe").fill("un mauvais mot de passe");
  await p.getByRole("button", { name: "Se connecter" }).click();
  await expect(p.getByText("Pseudo ou mot de passe incorrect.")).toBeVisible();
  await expect(p.getByRole("textbox", { name: "Pseudo" })).toHaveValue(pseudo);

  await p.getByLabel("Mot de passe").fill("le bon mot de passe");
  await p.getByRole("button", { name: "Se connecter" }).click();
  await expect(connecteEnTantQue(p, pseudo)).toBeVisible();
  await autre.close();
});

test("inscription : un pseudo déjà pris s'affiche sous le champ, le mot de passe reste", async ({ page }) => {
  const pseudo = `pris${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  await page.goto("/inscription");
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  await page.getByRole("button", { name: "Mot de passe à la place" }).click();
  await page.getByLabel("Mot de passe").filter({ visible: true }).fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(connecteEnTantQue(page, pseudo)).toBeVisible();
  await page.context().clearCookies();

  await page.goto("/inscription");
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  await page.getByRole("button", { name: "Mot de passe à la place" }).click();
  const motDePasse = page.getByLabel("Mot de passe").filter({ visible: true });
  await motDePasse.fill("un autre mot de passe");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  const champ = page.getByRole("textbox", { name: "Ton pseudo" });
  await expect(champ).toHaveAccessibleDescription("Ce pseudo est déjà pris.");
  await expect(motDePasse).toHaveValue("un autre mot de passe");
});

test("un lien ouvert sans compte : après l'inscription ou la connexion, on revient à cette page", async ({ page, browser }) => {
  // Comme un lien reçu sur Discord : la page demande la connexion.
  await page.goto("/historique");
  await page.getByRole("link", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/inscription\?suite=%2Fhistorique$/);
  // Passer par « Se connecter » et revenir garde la page demandée.
  await page.getByRole("link", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/connexion\?suite=%2Fhistorique$/);
  await page.getByRole("link", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/inscription\?suite=%2Fhistorique$/);

  const pseudo = `lien${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  await page.getByRole("button", { name: "Mot de passe à la place" }).click();
  await page.getByLabel("Mot de passe").filter({ visible: true }).fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(page).toHaveURL(/\/historique$/);
  await expect(page.getByRole("heading", { name: "Les éditions" })).toBeVisible();

  // Un autre appareil, sans session : la connexion ramène aussi à la page demandée.
  const autre = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `10.8.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } });
  const p = await autre.newPage();
  await p.goto("/profil");
  await p.locator("main").getByRole("link", { name: "Se connecter" }).click();
  await expect(p).toHaveURL(/\/connexion\?suite=%2Fprofil$/);
  await p.getByRole("button", { name: "Avec un mot de passe" }).click();
  await p.getByRole("textbox", { name: "Pseudo" }).fill(pseudo);
  await p.getByLabel("Mot de passe").fill("un mot de passe solide");
  await p.getByRole("button", { name: "Se connecter" }).click();
  await expect(p).toHaveURL(/\/profil$/);
  await expect(p.getByRole("heading", { name: "Mon profil" })).toBeVisible();
  await autre.close();
});

test("inscription : un pseudo trop court est refusé sous le champ, sans rien envoyer", async ({ page }) => {
  await page.goto("/inscription");
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill("a");
  await page.getByRole("button", { name: "Mot de passe à la place" }).click();
  await page.getByLabel("Mot de passe").filter({ visible: true }).fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Ton pseudo" })).toHaveAccessibleDescription("2 caractères au moins.");
  await expect(page.getByRole("heading", { level: 1, name: "Prends ta place" })).toBeVisible();
});

test("une adresse de retour vers un autre site est ignorée", async ({ page }) => {
  await page.goto("/inscription?suite=%2F%2Fexemple.com");
  const pseudo = `piege${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  await page.getByRole("button", { name: "Mot de passe à la place" }).click();
  await page.getByLabel("Mot de passe").filter({ visible: true }).fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(connecteEnTantQue(page, pseudo)).toBeVisible();
  expect(new URL(page.url()).host).not.toBe("exemple.com");
});

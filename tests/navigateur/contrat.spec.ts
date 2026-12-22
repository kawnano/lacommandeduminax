import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, ouvrirJeuAccueil, pageAdmin } from "./aide";

/** Le contrat (docs/briefs/contrat.md) : demander, lire, accepter, prouver, écrire pour la pile, retirer (admin).
 *  L'aveu, le vote de la bande et la détection sur le site sont couverts par tests/unitaires/back/contrat.test.ts
 *  (la cible est tirée au hasard parmi tous les comptes de la base des tests). */

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
// Ces tests partagent la pile : l'admin qui retire une mission annule le contrat qui l'a tirée. Joués l'un après l'autre,
// le retrait ne tombe plus sur le contrat qu'un autre test est en train de remplir.
test.describe.configure({ mode: "default" });

/** Lire et remplir un contrat se fait sans défiler (le PO, 17/12) : la carte et l'action tiennent dans l'écran. */
async function toutTientSansDefiler(page: Page, action: string) {
  for (const taille of [{ width: 375, height: 667 }, { width: 390, height: 844 }, { width: 1280, height: 720 }]) {
    await page.setViewportSize(taille);
    await page.evaluate(() => scrollTo(0, 0));
    await expect(page.locator(".ct-carte")).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: action })).toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 390, height: 844 });
}

test("sans compte : rien à voir", async ({ page }) => {
  await page.goto("/contrat");
  await expect(page.locator("main").getByRole("link", { name: "Se connecter" })).toBeVisible();
  await page.goto("/");
  await expect(page.locator(".carte-jeu[data-jeu=contrat]")).toHaveCount(0);
});

test("demander un contrat, le lire, l'accepter, envoyer la preuve", async ({ page, browser }) => {
  // La pile ne contient que les contrats écrits par les membres : un autre en écrit un d'abord.
  const autre = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
  const auteur = await autre.newPage();
  await creerCompte(auteur, "auteur");
  await auteur.goto("/contrat/ecrire");
  // Safari peut afficher la page avant qu'elle réponde : on ressaisit jusqu'à ce que le bouton s'allume.
  const glisser = auteur.getByRole("button", { name: "Glisser dans la pile" });
  await expect(async () => {
    await auteur.getByLabel("La mission").fill(`Fais-lui dire « au revoir ${Date.now().toString(36)} » en arrivant.`);
    await expect(glisser).toBeEnabled({ timeout: 1000 });
  }).toPass();
  await glisser.click();
  await expect(auteur.getByRole("heading", { name: "Glissé dans la pile." })).toBeVisible();
  await autre.close();

  await creerCompte(page, "tueur");
  await page.goto("/");
  // La carte du contrat, sur l'accueil, propose d'en demander un ; elle mène au bureau du parrain.
  const carteJeu = page.locator(".carte-jeu[data-jeu=contrat]");
  await expect(carteJeu).toContainText("Demander un contrat");
  // L'accueil tient toujours sans défiler au téléphone, avec le contrat.
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);

  await ouvrirJeuAccueil(page, "contrat");
  await expect(page).toHaveURL(/\/contrat$/);
  // Sans contrat, l'accueil du jeu : écrire en rouge, demander à côté, les règles derrière « ? ».
  await expect(page.getByRole("heading", { name: "Le contrat", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Écrire un contrat" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Demander un contrat" })).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Comment jouer" }).click();
  await expect(page.getByRole("dialog", { name: "Comment jouer" })).toContainText("Dans la pile");
  await page.getByRole("button", { name: "Fermer" }).click();
  await page.getByRole("button", { name: "Demander un contrat" }).click();
  const carte = page.locator(".ct-carte");
  await expect(carte).toBeVisible();
  await expect(carte.locator(".ct-tampon")).toHaveText("Secret");
  // Le contrat en main, les règles restent derrière « ? ».
  await expect(page.getByRole("button", { name: "Comment jouer" })).toBeVisible();
  await toutTientSansDefiler(page, "Accepter le contrat");
  // Un seul contrat à la fois.
  await expect(page.getByRole("button", { name: "Demander un contrat" })).toHaveCount(0);

  await page.getByRole("button", { name: "Accepter le contrat" }).click();
  // Le délai vient de la mission tirée (les autres tests en écrivent aussi) : un nombre de jours qui reste.
  await expect(carte.locator(".ct-delai")).toHaveText(/\d+ jours?\s*reste/);
  await toutTientSansDefiler(page, "Envoyer la preuve");
  await page.getByRole("button", { name: "Envoyer la preuve" }).click();
  await page.getByLabel("Une phrase").fill("Samedi, 23 h");
  await page.getByRole("button", { name: "Envoyer", exact: true }).click();
  await expect(carte.locator(".ct-tampon")).toHaveText("En attente");
  // La carte de l'accueil le dit : la preuve est partie.
  await page.goto("/");
  await expect(carteJeu).toContainText("Preuve envoyée");
});

test("écrire un contrat en secret, puis l'admin le retire de la pile", async ({ page, browser }) => {
  await creerCompte(page, "auteur");
  await page.goto("/contrat/ecrire");
  const texte = `Fais-lui dire « bonjour ${Date.now().toString(36)} » en arrivant.`;
  await expect(page.getByRole("button", { name: "Glisser dans la pile" })).toBeDisabled();
  await expect(async () => {
    await page.getByLabel("La mission").fill(texte);
    await expect(page.getByRole("button", { name: "Glisser dans la pile" })).toBeEnabled({ timeout: 1000 });
  }).toPass();
  await page.getByRole("button", { name: "Glisser dans la pile" }).click();
  await expect(page.getByRole("heading", { name: "Glissé dans la pile." })).toBeVisible();

  // Un contrat visé : on choisit sa cible parmi les membres.
  await page.getByRole("button", { name: "En écrire un autre" }).click();
  const pourQui = page.getByRole("group", { name: "Pour qui ?" });
  await expect(pourQui.getByRole("button", { name: "Au hasard" })).toHaveAttribute("aria-pressed", "true");
  const membre = pourQui.getByRole("button").nth(1);
  const nom = (await membre.innerText()).trim();
  await membre.click();
  await expect(membre).toHaveAttribute("aria-pressed", "true");
  // Le délai : 7 jours par défaut, l'auteur choisit.
  await expect(page.getByRole("radio", { name: "7 jours" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "14 jours" }).click();
  const vise = `Fais-lui chanter un refrain ${Date.now().toString(36)}.`;
  await page.getByLabel("La mission").fill(vise);
  await page.getByRole("button", { name: "Glisser dans la pile" }).click();
  await expect(page.getByRole("heading", { name: "Glissé dans la pile." })).toBeVisible();

  // La pile est réservée à l'admin.
  await page.goto("/contrat/pile");
  await expect(page.getByText("Réservé à l'administrateur.")).toBeVisible();

  const { contexte, page: admin } = await pageAdmin(browser);
  await admin.goto("/contrat/pile");
  const retirer = admin.getByRole("button", { name: `Retirer : ${texte}` });
  await expect(retirer).toBeVisible();
  await expect(admin.getByRole("listitem").filter({ hasText: vise })).toContainText(`pour ${nom} · 14 jours`);
  await retirer.click();
  await expect(retirer).toHaveCount(0);
  await contexte.close();
});

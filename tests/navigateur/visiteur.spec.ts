import { expect, test } from "@playwright/test";
import { adresseAuHasard } from "./aide";

// Un visiteur sans compte : il voit l'accueil et les pages d'entrée ; tout le reste l'invite à se connecter,
// sans rien montrer de l'édition, et les adresses des données lui répondent « non connecté ».

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

const RESERVEES = ["/jungles", "/jungles?q=mot", "/profil", "/historique", "/admin", "/ceremonie", "/recap/00000000-0000-0000-0000-000000000000"];

test("chaque page réservée invite à se connecter ou à créer un compte", async ({ page }) => {
  for (const chemin of RESERVEES) {
    await page.goto(chemin);
    const main = page.locator("main");
    await expect(main.getByRole("link", { name: "Se connecter" }), chemin).toBeVisible();
    await expect(main.getByRole("link", { name: "Créer mon compte" }), chemin).toBeVisible();
    // Rien de l'édition ne fuit : ni questions, ni thèmes, ni participants.
    await expect(page.getByRole("list", { name: "Thèmes" }), chemin).toHaveCount(0);
    await expect(page.getByText("Participation"), chemin).toHaveCount(0);
  }
  // Le lien mène à la connexion, en gardant la page où revenir ensuite.
  await page.goto("/jungles?q=mot");
  await page.locator("main").getByRole("link", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/connexion\?suite=%2Fjungles%3Fq%3Dmot$/);
  await expect(page.getByRole("button", { name: /^Entrer (avec|sans)/ })).toBeVisible();
});

test("les données réservées répondent « non connecté » à un visiteur", async ({ request }) => {
  const adresses = [
    "/api/catalogue/recherche?question=00000000-0000-0000-0000-000000000000&q=arcane",
    "/api/editions/00000000-0000-0000-0000-000000000000/cartes/annee/image",
    "/api/editions/00000000-0000-0000-0000-000000000000/palmares/image",
  ];
  for (const adresse of adresses) {
    const r = await request.get(adresse);
    expect(r.status(), adresse).toBe(401);
  }
  // Envoyer un fichier demande aussi d'être connecté.
  const envoi = await request.post("/api/fichiers", { multipart: { fichier: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("x") } } });
  expect([401, 403]).toContain(envoi.status());
});

test("un visiteur a les trois onglets, sans profil ni admin", async ({ page }) => {
  await page.goto("/");
  // Les jeux se jouent sans compte : le menu est le même pour tous (le PO, 18/12).
  const menu = page.getByRole("navigation", { name: "Navigation principale" }).filter({ visible: true });
  await expect(menu.getByRole("link")).toHaveText(["Accueil", "The Jungles", "Jeux"]);
  await expect(page.getByRole("link", { name: /Mon profil/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
});

test("réinitialiser : lien incomplet, lien faux, mots de passe différents", async ({ page }) => {
  await page.goto("/reinitialiser");
  await expect(page.getByText("Ce lien est incomplet.")).toBeVisible();

  // Le jeton est après « # » : il est lu puis effacé de l'adresse (lien ouvert dans un nouvel onglet).
  const onglet = await page.context().newPage();
  await onglet.goto("/reinitialiser#jeton-qui-n-existe-pas");
  await expect(onglet).toHaveURL(/\/reinitialiser$/);
  await onglet.getByLabel("Nouveau mot de passe").fill("un nouveau mot de passe");
  await onglet.getByLabel("Encore une fois").fill("un autre mot de passe");
  await onglet.getByRole("button", { name: "Changer et me connecter" }).click();
  await expect(onglet.getByText("Les deux mots de passe sont différents.")).toBeVisible();

  await onglet.getByLabel("Encore une fois").fill("un nouveau mot de passe");
  await onglet.getByRole("button", { name: "Changer et me connecter" }).click();
  await expect(onglet.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible();
  await expect(onglet).toHaveURL(/\/reinitialiser$/);
});

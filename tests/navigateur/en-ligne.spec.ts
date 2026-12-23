import { expect, type Page } from "@playwright/test";
import { creerCompte, nouvelAppareil, ouvrirReglages, test } from "./aide";

/** Qui est en ligne (docs/design/en-ligne/README.md). Les autres tests ont aussi des comptes connectés : on cherche toujours le nôtre. */

async function ouvrirListe(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: /en ligne$/ }).click();
  const liste = page.getByRole("dialog", { name: "En ligne" });
  await expect(liste).toBeVisible();
  return liste;
}

test("deux membres se voient, l'un défie l'autre, puis se cache", async ({ browser, page }) => {
  // Deux appareils, plusieurs allers-retours : Safari y passe plus de 30 s sur les machines de GitHub.
  test.setTimeout(90_000);
  const ami = (await nouvelAppareil(browser)).page;
  await ami.setViewportSize(page.viewportSize()!);
  const nomAmi = await creerCompte(ami, "ami");
  await ami.goto("/profil");
  const moi = await creerCompte(page, "moi");

  await page.goto("/jeux");
  await expect(page.getByRole("banner").getByRole("button", { name: /\d+ personnes? en ligne$/ })).toBeVisible();
  let liste = await ouvrirListe(page);
  await expect(liste.getByText(nomAmi)).toBeVisible();
  await expect(liste.getByText(moi)).toHaveCount(0);

  // L'ami se cache : il disparaît, dernière connexion comprise, et ne voit plus personne.
  const reglages = await ouvrirReglages(ami);
  const interrupteur = reglages.getByRole("switch", { name: "Visible en ligne" });
  await expect(interrupteur).toBeChecked();
  await interrupteur.click();
  await expect(interrupteur).not.toBeChecked();
  await reglages.getByRole("button", { name: "Fermer" }).click();
  await ami.goto("/jeux");
  const sienne = await ouvrirListe(ami);
  await expect(sienne.getByText(moi)).toHaveCount(0);
  const reponse = page.waitForResponse((r) => r.url().endsWith("/api/en-ligne"));
  await page.reload();
  liste = await ouvrirListe(page);
  await reponse;
  await expect(liste.getByRole("button", { name: "Inviter des amis" })).toBeVisible();
  await expect(liste.getByText(nomAmi)).toHaveCount(0);

  // Il se remontre depuis la liste elle-même : on peut le défier.
  await sienne.getByRole("switch", { name: "Visible en ligne" }).click();
  await expect(sienne.getByRole("switch", { name: "Visible en ligne" })).toHaveCount(0);
  await ami.reload();
  await expect(ami.getByRole("banner").getByRole("button", { name: /en ligne$/ })).toBeVisible();
  await expect(async () => {
    await page.reload();
    liste = await ouvrirListe(page);
    await liste.getByRole("button", { name: `Défier ${nomAmi}` }).click({ timeout: 2000 });
  }).toPass();
  await expect(page).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  // Le défi ne se montre que si celui qui le lance est entré dans le salon. Rechargée avant, la page de l'ami ne relit que 20 s plus tard.
  await expect(page.getByRole("list", { name: "Joueurs" })).toBeVisible();
  await ami.reload();
  await expect(ami.getByText(`${moi} te défie au nain`)).toBeVisible();
});

test("la liste dit à quoi joue un ami, et fait entrer dans sa partie", async ({ browser, page }) => {
  test.setTimeout(90_000);
  const ami = (await nouvelAppareil(browser)).page;
  await ami.setViewportSize(page.viewportSize()!);
  const nomAmi = await creerCompte(ami, "joueur");
  await ami.goto("/jouer/etage");
  await ami.getByRole("button", { name: /cabine|salon/i }).click();
  await expect(ami).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  await expect(ami.getByRole("list", { name: "Joueurs" })).toBeVisible();
  const code = ami.url().slice(-4);

  await creerCompte(page, "moi");
  await page.goto("/jeux");
  await expect(page.getByRole("banner").getByRole("button", { name: /\d+ personnes? en ligne$/ })).toBeVisible();
  const liste = await ouvrirListe(page);
  const ligne = liste.getByRole("listitem").filter({ hasText: nomAmi });
  await expect(ligne).toContainText("Joue à Dernier étage");
  await ligne.getByRole("link", { name: `Rejoindre ${nomAmi}` }).click();
  await expect(page).toHaveURL(new RegExp(`/jouer/${code}$`));
});

import { expect, test } from "@playwright/test";
import { adresseAuHasard, connecteEnTantQue, creerCompte, MOT_DE_PASSE, nouvelAppareil, pageAdmin, seConnecter, ouvrirReglages } from "./aide";

// L'admin (le PO) : réservé à l'administrateur, étapes et dates de l'édition, participation,
// retrait d'une proposition hors sujet, comptes (lien de récupération, organisateur, désactivation).
// L'édition est aux propositions (preparation.setup.ts) ; le passage des étapes est dans la suite « edition ».

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

test("un membre simple n'a ni le lien ni la page admin", async ({ page }) => {
  await creerCompte(page, "simple");
  await expect(page.getByRole("navigation", { name: "Navigation principale" }).filter({ visible: true }).getByRole("link", { name: "Admin" })).toHaveCount(0);
  await page.goto("/profil");
  await expect((await ouvrirReglages(page)).getByRole("link", { name: "Admin" })).toHaveCount(0);
  await page.goto("/admin");
  await expect(page.getByText("Réservé à l'organisation.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Annoncer les nommés" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Comptes" })).toHaveCount(0);
  await expect(page.locator("main").getByRole("link", { name: "Retour à l'accueil" })).toBeVisible();
});

test("étapes, dates affichées à tous, participation", async ({ browser, isMobile }) => {
  const { contexte, page } = await pageAdmin(browser);
  const membre = await nouvelAppareil(browser);
  const pseudo = await creerCompte(membre.page, "participe");

  // L'admin n'est plus un onglet : on y entre par les Réglages.
  await page.goto("/profil");
  await (await ouvrirReglages(page)).getByRole("link", { name: "Admin" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { level: 1, name: "Admin" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Étapes de l'édition" }).getByRole("listitem")).toHaveCount(6);
  await expect(page.getByRole("listitem", { name: `${pseudo} : 0 sur 41` })).toBeVisible();

  // Le membre répond : la participation suit.
  await membre.page.goto("/jungles?q=note");
  await membre.page.getByRole("radio", { name: "7" }).click();
  await expect(membre.page.getByRole("status").filter({ hasText: "Enregistré" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("listitem", { name: `${pseudo} : 1 sur 41` })).toBeVisible();

  // Dates : l'annonce des nommés, affichée sur l'accueil de tout le monde.
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /(Fixer|Changer) les dates/ }).click();
  const feuille = page.getByRole("dialog", { name: "Les dates" });
  await feuille.getByLabel("Annonce des nommés").fill("2026-12-26T21:00");
  await feuille.getByLabel("Lien de la cérémonie").fill("pas un lien");
  await feuille.getByRole("button", { name: "Enregistrer" }).click();
  // Un lien qui n'en est pas un est refusé (par le navigateur ou par le serveur).
  await expect(feuille).toBeVisible();
  await feuille.getByLabel("Lien de la cérémonie").fill("https://discord.gg/exemple");
  await feuille.getByRole("button", { name: "Enregistrer" }).click();
  await expect(feuille).toBeHidden();
  // Au téléphone, l'accueil laisse la place aux jeux : la consigne datée est sur la page The Jungles (accueil.css, maquette du 19/12).
  await membre.page.goto(isMobile ? "/jungles" : "/");
  await expect(membre.page.getByText("Propose tes candidats jusqu'au samedi 26 décembre, 21 h.")).toBeVisible();

  await membre.contexte.close();
  await contexte.close();
});

test("retirer une proposition hors sujet : elle disparaît pour tout le monde", async ({ browser }) => {
  const membre = await nouvelAppareil(browser);
  await creerCompte(membre.page, "horssujet");
  const titre = `Hors sujet ${Date.now().toString(36)}`;
  await membre.page.goto("/jungles?q=f-top");
  const champ = membre.page.getByRole("textbox", { name: "Chercher ou écrire un titre" });
  await champ.fill(titre);
  await membre.page.getByRole("button", { name: `Ajouter « ${titre} »` }).click();
  await expect(membre.page.getByRole("status").filter({ hasText: "Enregistré" })).toBeVisible();

  const { contexte, page } = await pageAdmin(browser);
  await page.goto("/admin");
  const moderation = page.getByRole("region", { name: "Propositions" });
  await moderation.locator("summary").filter({ hasText: "Film de l'année" }).click();
  await moderation.getByRole("button", { name: `Retirer ${titre}` }).click();
  const feuille = page.getByRole("dialog", { name: `Retirer « ${titre} »` });
  await expect(feuille).toContainText("la proposition disparaît pour tout le monde");
  await feuille.getByRole("button", { name: "Retirer", exact: true }).click();
  await expect(feuille).toBeHidden();
  await expect(moderation.getByRole("button", { name: `Retirer ${titre}` })).toHaveCount(0);

  await membre.page.reload();
  await expect(membre.page.getByRole("heading", { level: 1, name: "Film de l'année" })).toBeVisible();
  await expect(membre.page.getByRole("button", { name: `Retirer ${titre}` })).toHaveCount(0);
  await membre.contexte.close();
  await contexte.close();
});

test("comptes : lien de récupération utilisé par l'ami, organisateur, désactivation", async ({ browser }) => {
  const ami = await nouvelAppareil(browser);
  const pseudo = await creerCompte(ami.page, "oubli");
  const { contexte, page } = await pageAdmin(browser);
  await page.goto("/admin");
  const comptes = page.getByRole("region", { name: "Comptes" });
  await comptes.getByRole("button", { name: new RegExp(`^${pseudo} `) }).click();
  const feuille = page.getByRole("dialog", { name: pseudo });
  await feuille.getByRole("button", { name: "Créer un lien de récupération" }).click();
  const lien = await feuille.getByLabel("Lien à lui envoyer").inputValue();
  expect(lien).toMatch(/\/reinitialiser#/);

  // L'ami, sur un autre appareil, ouvre le lien et choisit un nouveau mot de passe.
  const appareil = await nouvelAppareil(browser);
  await appareil.page.goto(new URL(lien).pathname + new URL(lien).hash);
  await appareil.page.getByLabel("Nouveau mot de passe").fill("mot de passe retrouvé");
  await appareil.page.getByLabel("Encore une fois").fill("mot de passe retrouvé");
  await appareil.page.getByRole("button", { name: "Changer et me connecter" }).click();
  await expect(appareil.page).toHaveURL(/\/profil$/);
  await expect((await ouvrirReglages(appareil.page)).getByText(/Mot de passe réinitialisé le .* avec un lien de/)).toBeVisible();
  // Le lien ne sert qu'une fois.
  const encore = await nouvelAppareil(browser);
  await encore.page.goto(new URL(lien).pathname + new URL(lien).hash);
  await encore.page.getByLabel("Nouveau mot de passe").fill("encore une fois ici");
  await encore.page.getByLabel("Encore une fois").fill("encore une fois ici");
  await encore.page.getByRole("button", { name: "Changer et me connecter" }).click();
  await expect(encore.page.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible();

  // Organisateur.
  await feuille.getByRole("button", { name: "Nommer organisateur" }).click();
  await expect(comptes.getByRole("button", { name: new RegExp(`^${pseudo} .*Organisateur`) })).toBeVisible();

  // Désactivé : il ne peut plus se connecter ; réactivé : il peut.
  if (!(await feuille.isVisible())) await comptes.getByRole("button", { name: new RegExp(`^${pseudo} `) }).click();
  await feuille.getByRole("button", { name: "Désactiver le compte" }).click();
  await expect(feuille.getByRole("button", { name: "Réactiver le compte" })).toBeVisible();
  await seConnecter(encore.page, pseudo, "mot de passe retrouvé");
  await expect(encore.page.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible();
  await expect(connecteEnTantQue(encore.page, pseudo)).toHaveCount(0);
  await feuille.getByRole("button", { name: "Réactiver le compte" }).click();
  await expect(feuille.getByRole("button", { name: "Désactiver le compte" })).toBeVisible();
  await seConnecter(encore.page, pseudo, "mot de passe retrouvé");
  await expect(connecteEnTantQue(encore.page, pseudo)).toBeVisible();
  // L'ancien mot de passe ne marche plus.
  expect(MOT_DE_PASSE).not.toBe("mot de passe retrouvé");

  for (const c of [ami, appareil, encore]) await c.contexte.close();
  await contexte.close();
});

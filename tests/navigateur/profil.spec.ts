import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard, connecteEnTantQue, creerCompte, MOT_DE_PASSE, nouvelAppareil, pseudoAdmin, pseudoNeuf, seConnecter } from "./aide";

// Le profil (maquette validée par le PO le 18/12) : la figurine entière en 3D dans une vitrine, choisie par chacun
// (jamais une photo envoyée), changée dans la vitrine même ; nom affiché, mot de passe. Chaque changement reste après un rechargement.

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

/** Le portrait du compte, en haut du site. */
const avatarProfil = (page: Page) => page.getByRole("link", { name: /^Mon profil/ }).locator("img");
const vitrine = (page: Page) => page.getByRole("region", { name: "Ma figurine" });

// Pendant Noël (les tests tournent à la vraie date), les portraits portent le bonnet : <id>-noel-128.webp.
test("figurine : choisie à l'inscription, changée dans le profil ; deux comptes peuvent avoir la même", async ({ page, browser }) => {
  // Deux comptes et une dizaine de figurines 3D dessinées : sans carte graphique, Safari dépasse les 30 s habituelles.
  test.slow();
  // À l'inscription : la figurine neutre est prise d'office, on en choisit une autre (par sa tête, puis par les flèches).
  const pseudo = pseudoNeuf("figurine");
  await page.goto("/inscription");
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  const choix = page.getByRole("group", { name: "Ta figurine" });
  // La neutre, les 9 membres, puis les figurines spéciales (l'IA, 19/12).
  await expect(choix.getByRole("button")).toHaveCount(11);
  await expect(choix.getByRole("button").last()).toHaveAccessibleName("L'IA");
  await expect(choix.getByRole("button", { name: "Figurine neutre" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("img", { name: "Figurine neutre" })).toBeVisible();
  await choix.getByRole("button", { name: "Le Roi gobelin" }).click();
  await page.getByRole("button", { name: "Figurine suivante" }).click();
  await expect(choix.getByRole("button", { name: "Le Chat" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("img", { name: "Le Chat" })).toHaveAttribute("src", /^\/bande\/entiere\/chat\.webp(\?v=[0-9a-f]+)?$/);
  const motDePasse = page.getByLabel("Mot de passe").filter({ visible: true });
  await expect(async () => {
    const bouton = page.getByRole("button", { name: "Mot de passe à la place" });
    if (await bouton.isVisible()) await bouton.click({ timeout: 1000 });
    await expect(motDePasse).toBeVisible({ timeout: 1000 });
  }).toPass();
  await motDePasse.fill(MOT_DE_PASSE);
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(connecteEnTantQue(page, pseudo)).toBeVisible();
  await page.goto("/profil");
  await expect(avatarProfil(page)).toHaveAttribute("src", /^\/bande\/portraits\/chat(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);
  await expect(page.locator("input[type=file]")).toHaveCount(0);

  // La vitrine : la figurine entière en 3D, son surnom sur la plaque.
  // À Noël (les tests tournent à la vraie date), la figurine porte son bonnet : chat-noel.corps.
  const modele = page.waitForResponse((r) => /\/bande\/corps\/chat(-noel)?\.corps/.test(r.url()) && r.ok());
  await page.reload();
  await modele;
  await expect(vitrine(page).getByText("Le Chat", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(pseudo);
  await expect(page.getByText(`@${pseudo}`)).toBeVisible();

  // Changer dans la vitrine : on regarde, on annule, rien ne change.
  await vitrine(page).getByRole("button", { name: "Changer de figurine" }).click();
  const choixProfil = vitrine(page).getByRole("list", { name: "Les figurines" });
  await expect(choixProfil.getByRole("button", { name: "Le Chat" })).toHaveAttribute("aria-pressed", "true");
  await expect(vitrine(page).getByText("4 sur 11")).toBeVisible();
  await vitrine(page).getByRole("button", { name: "Figurine précédente" }).click();
  await expect(vitrine(page).getByText("Le Roi gobelin", { exact: true })).toBeVisible();
  await vitrine(page).getByRole("button", { name: "Annuler" }).click();
  await expect(vitrine(page).getByText("Le Chat", { exact: true })).toBeVisible();

  // Puis une autre, prise : elle reste après un rechargement.
  await vitrine(page).getByRole("button", { name: "Changer de figurine" }).click();
  await choixProfil.getByRole("button", { name: "Le Roi gobelin" }).click();
  await vitrine(page).getByRole("button", { name: "Prendre" }).click();
  await expect(choixProfil).toBeHidden();
  await expect(vitrine(page).getByText("Le Roi gobelin", { exact: true })).toBeVisible();
  await expect(avatarProfil(page)).toHaveAttribute("src", /^\/bande\/portraits\/gobelin(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);
  await page.reload();
  await expect(vitrine(page).getByText("Le Roi gobelin", { exact: true })).toBeVisible();
  await expect(avatarProfil(page)).toHaveAttribute("src", /^\/bande\/portraits\/gobelin(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);

  // Un autre compte : la base par défaut, puis la même figurine que le premier.
  const { contexte, page: autre } = await nouvelAppareil(browser);
  await creerCompte(autre, "pareil");
  await autre.goto("/profil");
  await expect(avatarProfil(autre)).toHaveAttribute("src", /^\/bande\/portraits\/base(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);
  // Une figurine spéciale se prend comme les autres.
  await vitrine(autre).getByRole("button", { name: "Changer de figurine" }).click();
  await vitrine(autre).getByRole("list", { name: "Les figurines" }).getByRole("button", { name: "L'IA" }).click();
  await vitrine(autre).getByRole("button", { name: "Prendre" }).click();
  await expect(avatarProfil(autre)).toHaveAttribute("src", /^\/bande\/portraits\/fee(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);
  await vitrine(autre).getByRole("button", { name: "Changer de figurine" }).click();
  await vitrine(autre).getByRole("list", { name: "Les figurines" }).getByRole("button", { name: "Le Roi gobelin" }).click();
  await vitrine(autre).getByRole("button", { name: "Prendre" }).click();
  await expect(avatarProfil(autre)).toHaveAttribute("src", /^\/bande\/portraits\/gobelin(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);
  await contexte.close();
});

test("nom affiché et mot de passe se changent ; l'ancien mot de passe ne marche plus", async ({ page, browser }) => {
  const pseudo = await creerCompte(page, "nom");
  const nom = `Minax ${pseudo.slice(-6)}`;
  await page.goto("/profil");

  const titre = page.getByRole("heading", { level: 1 });
  await page.getByRole("button", { name: "Modifier mon nom" }).click();
  const feuilleNom = page.getByRole("dialog", { name: "Mon nom" });
  await feuilleNom.getByLabel("Le nom que voient les autres").fill(nom);
  await feuilleNom.getByRole("button", { name: "Enregistrer" }).click();
  await expect(feuilleNom).toBeHidden();
  await expect(titre).toContainText(nom);
  await page.reload();
  await expect(titre).toContainText(nom);
  await expect(page.getByText(`@${pseudo}`)).toBeVisible();
  // Deux membres ne peuvent pas avoir le même nom affiché.
  await page.getByRole("button", { name: "Modifier mon nom" }).click();
  await feuilleNom.getByLabel("Le nom que voient les autres").fill(pseudoAdmin());
  await feuilleNom.getByRole("button", { name: "Enregistrer" }).click();
  await expect(feuilleNom.getByText("Ce nom est déjà utilisé.")).toBeVisible();
  await feuilleNom.getByRole("button", { name: "Fermer" }).click();

  await page.getByRole("button", { name: /^Connexion/ }).click();
  await page.getByRole("dialog", { name: "Connexion" }).getByRole("button", { name: /^Mot de passe/ }).click();
  const feuilleMdp = page.getByRole("dialog", { name: "Changer le mot de passe" });
  // Un mauvais mot de passe actuel est refusé.
  await feuilleMdp.getByLabel("Mot de passe actuel").fill("pas le bon du tout");
  await feuilleMdp.getByLabel("Nouveau mot de passe").fill("le nouveau mot de passe");
  await feuilleMdp.getByRole("button", { name: "Enregistrer" }).click();
  await expect(feuilleMdp.getByText("Mot de passe actuel incorrect.")).toBeVisible();
  // Après l'erreur, le formulaire est vidé : on retape les deux.
  await feuilleMdp.getByLabel("Mot de passe actuel").fill(MOT_DE_PASSE);
  await feuilleMdp.getByLabel("Nouveau mot de passe").fill("le nouveau mot de passe");
  await feuilleMdp.getByRole("button", { name: "Enregistrer" }).click();
  await expect(feuilleMdp).toBeHidden();
  await expect(page.getByText("Mot de passe enregistré.")).toBeVisible();

  const { contexte, page: autre } = await nouvelAppareil(browser);
  await seConnecter(autre, pseudo, MOT_DE_PASSE);
  await expect(autre.getByText("Pseudo ou mot de passe incorrect.")).toBeVisible();
  await seConnecter(autre, pseudo, "le nouveau mot de passe");
  await expect(connecteEnTantQue(autre, nom)).toBeVisible();
  await contexte.close();
});

// Retour du PO (18/12) : au premier passage sur chaque figurine, l'ancienne retombait puis la nouvelle la remplaçait d'un coup.
test("vitrine : une figurine pas encore téléchargée n'arrive qu'une fois prête ; ouvrir le choix précharge les autres", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await creerCompte(page, "vitrine");
  // Les figurines suivantes restent « en téléchargement » tant que le test ne les lâche pas : sans carte graphique,
  // Safari peut mettre plus d'une seconde à faire le clic suivant, et la figurine serait déjà là.
  const demandes: string[] = [];
  let lacher = () => {};
  let porte = Promise.resolve();
  await page.route(/\/bande\/corps\//, async (r) => { demandes.push(new URL(r.request().url()).pathname); await porte; await r.continue(); });
  await page.goto("/profil");
  const v = page.getByRole("region", { name: "Ma figurine" });
  await expect(page.locator(".pf-figurine.prete")).toBeVisible({ timeout: 20000 });
  porte = new Promise((f) => (lacher = f));
  await v.getByRole("button", { name: "Changer de figurine" }).click();
  await v.getByRole("button", { name: "Figurine suivante" }).click();
  // Pendant le téléchargement : l'ancienne est effacée (pas de chute de l'ancienne).
  await expect(page.locator(".pf-anim.attend")).toHaveCount(1);
  await expect(page.locator(".pf-anim.arrive")).toHaveCount(0);
  lacher();
  await expect(page.locator(".pf-anim.attend")).toHaveCount(0, { timeout: 15000 });
  // Préchargement : toutes les autres finissent demandées, chacune une seule fois
  // (11 figurines : la neutre, les 9 membres et L'IA, figurine spéciale du 21/12).
  await expect.poll(() => new Set(demandes).size, { timeout: 30000 }).toBe(11);
  expect(demandes).toHaveLength(11);
  await page.waitForTimeout(2500);
  await v.getByRole("button", { name: "Figurine suivante" }).click();
  await expect(page.locator(".pf-anim.arrive")).toHaveCount(1);
  expect(await page.locator(".pf-anim.attend").count()).toBe(0);
  // Prendre : elle reste montrée pendant l'enregistrement, sans revenir un instant à l'ancienne.
  const choisie = await v.locator(".pf-plaque").textContent();
  await v.getByRole("button", { name: "Prendre" }).click();
  for (let i = 0; i < 15; i++) { expect(await v.locator(".pf-plaque").textContent()).toBe(choisie); await page.waitForTimeout(50); }
});

test("profil : les deux liens de création restent lisibles pendant le choix", async ({ page }) => {
  await creerCompte(page, "creation");
  await page.goto("/profil");
  const atelier = page.getByRole("link", { name: "Créer ma figurine" });
  const tierlist = page.getByRole("link", { name: "Créer une tierlist" });
  await expect(atelier).toHaveAttribute("href", "/profil/figurine");
  await expect(tierlist).toHaveAttribute("href", "/tierlist/creer");
  const avant = await atelier.boundingBox();
  await vitrine(page).getByRole("button", { name: "Changer de figurine" }).click();
  await expect(vitrine(page).getByRole("list", { name: "Les figurines" })).toBeVisible();
  await expect(atelier).toBeVisible();
  expect((await atelier.boundingBox())?.width).toBe(avant?.width);
  for (const lien of [atelier, tierlist]) {
    expect(await lien.evaluate((el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await tierlist.click();
  await expect(page).toHaveURL(/\/tierlist\/creer$/);
  await page.goto("/profil");
  await atelier.click();
  await expect(page).toHaveURL(/\/profil\/figurine$/);
});

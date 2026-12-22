import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { adresseAuHasard, connecteEnTantQue, creerCompte, MOT_DE_PASSE, nouvelAppareil, ouvrirPorte, ouvrirReglages, pseudoAdmin, pseudoNeuf, seConnecter } from "./aide";
import { diagnostiquer, installerDiag } from "./diag-tmp"; // DIAGNOSTIC TEMPORAIRE

// Le profil, une loge (docs/design/navigation/progression.md) : la figurine entière en 3D, choisie par chacun (jamais une photo envoyée), le nom,
// et une porte à la fois : la tenue, les niveaux, les exploits, les souvenirs. Chaque changement reste après un rechargement.

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
test.beforeEach(async ({ page }) => installerDiag(page)); // DIAGNOSTIC TEMPORAIRE
test.afterEach(async ({ page }, info) => diagnostiquer(page, info)); // DIAGNOSTIC TEMPORAIRE

// La connexion se ferme d'elle-même : un même processus peut reprendre ce fichier pour un autre test après la fin du premier.
const sql = postgres(process.env.DATABASE_URL!, { max: 1, idle_timeout: 2, onnotice: () => {} });

/** Le portrait du compte, en haut du site. */
/** Le portrait du haut du site (caché au téléphone sur le profil, où la figurine est déjà en grand). */
const avatarProfil = (page: Page) => page.getByRole("link", { name: /^Mon profil/, includeHidden: true }).locator("img");
/** Le nom de la figurine portée, en haut de « Ma tenue ». */
const portee = (page: Page, nom: string) => page.locator(".loge-tiroir header").getByText(nom, { exact: true });
const rayon = (page: Page, nom = "Les figurines") => page.getByRole("list", { name: nom });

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

  // La figurine entière en 3D. À Noël (les tests tournent à la vraie date), elle porte son bonnet : chat-noel.corps.
  const modele = page.waitForResponse((r) => /\/bande\/corps\/chat(-noel)?\.corps/.test(r.url()) && r.ok());
  await page.reload();
  await modele;
  await expect(page.getByRole("heading", { level: 1 })).toContainText(pseudo);

  // Ma tenue : toucher une figurine la prend tout de suite ; elle reste après un rechargement.
  await ouvrirPorte(page, "Ma tenue");
  await expect(portee(page, "Le Chat")).toBeVisible();
  await expect(rayon(page).getByRole("button")).toHaveCount(11);
  await expect(rayon(page).getByRole("button", { name: "Le Chat" })).toHaveAttribute("aria-pressed", "true");
  await rayon(page).getByRole("button", { name: "Le Roi gobelin" }).click();
  await expect(portee(page, "Le Roi gobelin")).toBeVisible();
  await expect(avatarProfil(page)).toHaveAttribute("src", /^\/bande\/portraits\/gobelin(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);
  await page.reload();
  await expect(avatarProfil(page)).toHaveAttribute("src", /^\/bande\/portraits\/gobelin(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);
  await ouvrirPorte(page, "Ma tenue");
  await expect(portee(page, "Le Roi gobelin")).toBeVisible();

  // Un autre compte : la base par défaut, puis une figurine spéciale, puis la même figurine que le premier.
  const { contexte, page: autre } = await nouvelAppareil(browser);
  await creerCompte(autre, "pareil");
  await autre.goto("/profil");
  await expect(avatarProfil(autre)).toHaveAttribute("src", /^\/bande\/portraits\/base(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);
  await ouvrirPorte(autre, "Ma tenue");
  await rayon(autre).getByRole("button", { name: "L'IA" }).click();
  await expect(avatarProfil(autre)).toHaveAttribute("src", /^\/bande\/portraits\/fee(-noel)?-128\.webp(\?v=[0-9a-f]+)?$/);
  await rayon(autre).getByRole("button", { name: "Le Roi gobelin" }).click();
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
  // Deux membres ne peuvent pas avoir le même nom affiché.
  await page.getByRole("button", { name: "Modifier mon nom" }).click();
  await feuilleNom.getByLabel("Le nom que voient les autres").fill(pseudoAdmin());
  await feuilleNom.getByRole("button", { name: "Enregistrer" }).click();
  await expect(feuilleNom.getByText("Ce nom est déjà utilisé.")).toBeVisible();
  await feuilleNom.getByRole("button", { name: "Fermer" }).click();

  const reglages = await ouvrirReglages(page);
  // Le pseudo de connexion ne change pas avec le nom affiché.
  await expect(reglages.getByText(`@${pseudo}`)).toBeVisible();
  await reglages.getByRole("button", { name: /^Connexion/ }).click();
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
test("une figurine pas encore téléchargée n'arrive qu'une fois prête ; ouvrir la tenue précharge les autres", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await creerCompte(page, "vitrine");
  // Les figurines suivantes restent « en téléchargement » tant que le test ne les lâche pas : sans carte graphique,
  // Safari peut mettre plus d'une seconde à faire le clic suivant, et la figurine serait déjà là.
  const demandes: string[] = [];
  let lacher = () => {};
  let porte = Promise.resolve();
  await page.route(/\/bande\/corps\//, async (r) => { demandes.push(new URL(r.request().url()).pathname); await porte; await r.continue(); });
  await page.goto("/profil");
  await expect(page.locator(".pf-figurine.prete")).toBeVisible({ timeout: 20000 });
  porte = new Promise((f) => (lacher = f));
  await ouvrirPorte(page, "Ma tenue");
  await rayon(page).getByRole("button", { name: "Le Nain" }).click();
  // Pendant le téléchargement : l'ancienne est effacée (pas de chute de l'ancienne), et le choix est déjà montré.
  await expect(page.locator(".pf-anim.attend")).toHaveCount(1);
  await expect(page.locator(".pf-anim.arrive")).toHaveCount(0);
  await expect(portee(page, "Le Nain")).toBeVisible();
  lacher();
  await expect(page.locator(".pf-anim.attend")).toHaveCount(0, { timeout: 15000 });
  // Préchargement : toutes les autres finissent demandées, chacune une seule fois
  // (11 figurines : la neutre, les 9 membres et L'IA, figurine spéciale du 21/12).
  await expect.poll(() => new Set(demandes).size, { timeout: 30000 }).toBe(11);
  expect(demandes).toHaveLength(11);
});

test("une porte à la fois : tenue, niveaux, exploits, souvenirs, et retour à la même place", async ({ page, isMobile }) => {
  await creerCompte(page, "portes");
  await page.goto("/profil");
  const tenue = await ouvrirPorte(page, "Ma tenue");
  // Rien d'autre que la tenue ; un compagnon que l'on n'a pas mène au Bazar.
  await expect(page.getByRole("button", { name: "Exploits" })).toHaveCount(0);
  await expect(tenue.getByRole("link", { name: "Créer la mienne" })).toHaveAttribute("href", "/profil/figurine");
  await tenue.getByRole("button", { name: "Compagnon" }).click();
  await expect(rayon(page, "Les compagnons").getByRole("link", { name: /^Mini-ours, 75 Minax/ })).toHaveAttribute("href", "/bazar?objet=ours");
  if (isMobile) {
    await tenue.getByRole("button", { name: "Figurine" }).click();
    const [bas, menu] = [(await tenue.getByRole("list").boundingBox())!, (await page.locator("nav.barre.fixe").boundingBox())!];
    expect(bas.y + bas.height, "les figurines passent sous le menu").toBeLessThanOrEqual(menu.y + 1);
  }
  await tenue.getByRole("button", { name: "Retour au profil" }).click();
  await expect(page.getByRole("button", { name: "Ma tenue" })).toBeFocused();

  await page.getByRole("button", { name: /^Niveau 1\./ }).click();
  const niveaux = page.getByRole("region", { name: "Mes niveaux" });
  await expect(niveaux.getByRole("listitem")).toHaveCount(5);
  await expect(niveaux).toContainText("Plus que 100 XP");
  await niveaux.getByRole("button", { name: "Retour au profil" }).click();

  const exploits = await ouvrirPorte(page, "Exploits");
  await expect(exploits.getByRole("listitem")).toHaveText([/Ballon d’or0 \/ 100 buts/, /Le grand patron0 \/ 10 contrats/, /Tout en haut0 \/ 15 étages/]);
  await exploits.getByRole("button", { name: "Retour au profil" }).click();

  const souvenirs = await ouvrirPorte(page, "Souvenirs");
  await souvenirs.getByRole("link", { name: "Créer une Tierlist" }).click();
  await expect(page).toHaveURL(/\/tierlist\/creer$/);
});

test("un compagnon acheté se porte et se retire depuis le profil", async ({ page, isMobile }) => {
  await creerCompte(page, "compagnon");
  await page.goto("/bazar?objet=ours");
  const fiche = isMobile ? page.getByRole("dialog") : page.getByRole("region", { name: "Ma figurine" });
  await fiche.getByRole("button", { name: /^Acheter/ }).click();
  await expect(fiche).toContainText("Sur ta figurine");
  await page.goto("/profil");
  await expect(page.locator(".loge .scene-ami")).toBeVisible();
  const tenue = await ouvrirPorte(page, "Ma tenue");
  await tenue.getByRole("button", { name: "Compagnon" }).click();
  const ours = rayon(page, "Les compagnons").getByRole("button", { name: "Mini-ours" });
  await expect(ours).toHaveAttribute("aria-pressed", "true");
  await ours.click();
  await expect(ours).toHaveAttribute("aria-pressed", "false");
  await page.mouse.move(0, 0);
  await page.reload();
  await expect(page.locator(".loge .scene-socle")).toBeAttached();
  await expect(page.locator(".loge .scene-ami")).toHaveCount(0);
});

// Les parties sont écrites dans la base comme le font les jeux (src/server/activite/service.ts).
test("mes statistiques : un chiffre à la fois, le total puis un jeu ; un compte neuf est invité à jouer", async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 390, height: 664 });
  const pseudo = await creerCompte(page, "chiffres");
  await page.goto("/profil");
  let exploits = await ouvrirPorte(page, "Exploits");
  const chiffre = page.locator(".loge-chiffre");
  const sujet = (nom: string) => exploits.getByRole("button", { name: nom, exact: true });
  await expect(sujet("Médailles")).toHaveAttribute("aria-pressed", "true");
  await expect(chiffre).toHaveCount(0);
  await sujet("Parties").click();
  await expect(chiffre).toHaveText("0");
  await expect(exploits.getByRole("link", { name: "Choisir un jeu" })).toHaveAttribute("href", "/jeux");

  const [{ id }] = await sql`select id from compte where identifiant = ${pseudo}`;
  for (const [jeu, gagnant] of [["lucarne", true], ["lucarne", false], ["course", null]] as const) {
    const [p] = await sql`insert into partie (jeu, debut_le, fin_le, duree) values (${jeu}, now() - interval '60 s', now(), 60) returning id`;
    await sql`insert into partie_joueur (partie_id, place, compte_id, nom, score, gagnant) values (${p.id}, 0, ${id}, 'x', 3, ${gagnant})`;
  }
  await sql`insert into score_course (compte_id, magot, billets, duree) values (${id}, 3240, 10, 60)`;
  await page.reload();
  exploits = await ouvrirPorte(page, "Exploits");
  await sujet("Parties").click();
  await expect(chiffre).toHaveText("3");
  await exploits.getByRole("button", { name: "La lucarne : 2" }).click();
  await expect(chiffre).toHaveText("2");
  await expect(page.locator(".loge-etiquette")).toHaveText("La lucarne");
  // Toucher encore le même jeu : retour au total.
  await exploits.getByRole("button", { name: "La lucarne : 2" }).click();
  await expect(chiffre).toHaveText("3");
  await expect(exploits.getByRole("link", { name: "La file : à essayer" })).toHaveAttribute("href", "/jouer/file");
  await sujet("Victoires").click();
  await expect(chiffre).toHaveText("1");
  await expect(exploits).toContainText("sur 2 parties");
  await sujet("Records").click();
  await expect(chiffre).toHaveText("3\u00a0240€");
  // Au téléphone, tout tient : le chiffre dans la largeur, le détail au-dessus du menu.
  const [nombre, detail, menu] = [(await chiffre.boundingBox())!, (await exploits.getByRole("list").boundingBox())!, (await page.locator("nav.barre.fixe").boundingBox())!];
  expect(nombre.x).toBeGreaterThanOrEqual(0);
  expect(nombre.x + nombre.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(detail.y + detail.height, "le détail passe sous le menu").toBeLessThanOrEqual(menu.y + 1);
  await sujet("Médailles").click();
  await expect(chiffre).toHaveCount(0);
  await expect(page.locator(".loge .scene-socle")).toBeVisible();
});

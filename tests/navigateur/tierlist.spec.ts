import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte } from "./aide";

/** Tierlist (docs/briefs/tierlist.md) : créer, classer une carte à la fois, partager, comparer. */

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

/** Des parcours longs (jusqu'à dix cartes posées une par une) : le Safari des tests, sans carte graphique, y met 25 à 30 s. */
test.describe.configure({ timeout: 60_000 });

async function creerTierlistDeLaBande(page: Page, titre: string, membres: string[]): Promise<string> {
  await page.goto("/tierlist/creer");
  await page.getByLabel("Titre").fill(titre);
  await page.getByRole("radio", { name: /Vierge/ }).click();
  await page.getByRole("button", { name: "Les membres" }).click();
  for (const m of membres) await page.getByRole("button", { name: m, exact: true }).click();
  await page.getByRole("button", { name: "Mots" }).click();
  await page.getByRole("textbox", { name: "Un mot à classer" }).fill("Le chat");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await page.getByRole("button", { name: `Publier ${membres.length + 1} cartes` }).click();
  await expect(page).toHaveURL(/\/tierlist\/[0-9a-f-]{36}\?jouer=1$/);
  return new URL(page.url()).pathname;
}

/** Classer se fait sans défiler (le PO, 17/12) : sur un petit téléphone comme sur ordinateur, tout l'écran de jeu est visible. */
async function toutTientSansDefiler(page: Page) {
  for (const taille of [{ width: 375, height: 600 }, { width: 390, height: 664 }, { width: 1280, height: 720 }]) {
    await page.setViewportSize(taille);
    const debord = await page.locator(".tl-plein").evaluate((e) => e.scrollHeight - e.clientHeight);
    expect(debord, `écran de jeu à ${taille.width} × ${taille.height}`).toBeLessThanOrEqual(0);
    await expect(page.locator(".tl-carte")).toBeInViewport();
    await expect(page.getByRole("button", { name: "Passer" })).toBeInViewport();
    await expect(page.locator('[data-ligne="4"]')).toBeInViewport();
  }
  await page.setViewportSize({ width: 390, height: 844 });
}

/** Pose chaque carte sur la ligne donnée (index), une par une. */
async function classer(page: Page, lignes: number[]) {
  for (const n of lignes) {
    await page.locator(`[data-ligne="${n}"]`).click();
  }
  await expect(page.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();
}

test("sans compte : créer, classer et récupérer l'image", async ({ page, request }) => {
  const chemin = await creerTierlistDeLaBande(page, "Qui survit aux zombies", ["Roi gobelin", "Parrain", "Ours", "Dealer"]);
  await expect(page.locator(".tl-carte b")).toHaveText("Le Roi gobelin");
  await toutTientSansDefiler(page);
  await page.locator('[data-ligne="0"]').click();
  await expect(page.locator(".tl-carte b")).toHaveText("Le Parrain");
  // Annuler remet le Roi gobelin en jeu.
  await page.getByRole("button", { name: "Annuler la dernière" }).click();
  await expect(page.locator(".tl-carte b")).toHaveText("Le Roi gobelin");
  await classer(page, [0, 1, 4, 2, 3]);
  await expect(page.getByRole("button", { name: "Partager l'image" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Créer un compte pour comparer" })).toBeVisible();

  // Déplacer une carte : la toucher, puis une ligne.
  await page.getByRole("button", { name: "Ours, déplacer" }).click();
  await page.getByRole("button", { name: "Poser en S" }).click();
  await expect(page.locator('.tl-rang[data-n="0"] [data-carte]')).toHaveCount(2);

  // Le classement reste sur l'appareil.
  await page.goto(chemin);
  await expect(page.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();

  // L'image à partager.
  const r = await request.get(`/api/tierlist/${chemin.split("/").at(-1)}/image?p=00-1-`);
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toContain("image/png");

  // Elle est dans la liste, pour tout le monde.
  await page.goto("/tierlist/toutes");
  await expect(page.getByRole("heading", { name: "Qui survit aux zombies" }).or(page.getByRole("link", { name: /Qui survit aux zombies/ })).first()).toBeVisible();
});

test("changer d'avis en plein classement : reprendre une carte posée, la glisser, annuler", async ({ page }) => {
  await creerTierlistDeLaBande(page, "Qui change d'avis", ["Roi gobelin", "Parrain", "Ours", "Dealer"]);
  const enMain = page.locator(".tl-carte b");
  const surLigne = (n: number) => page.locator(`.tl-rang[data-n="${n}"] [data-carte]`);
  const avancement = page.locator(".avance span");
  await page.locator('[data-ligne="0"]').click();
  await expect(page.getByText("Touche une carte posée pour la changer")).toBeVisible();
  await page.locator('[data-ligne="0"]').click();
  await expect(enMain).toHaveText("L'Ours");

  // Toucher une carte posée la reprend en grand ; la carte en cours attend, tout tient encore à l'écran.
  await page.getByRole("button", { name: "Le Roi gobelin, déplacer" }).click();
  await expect(enMain).toHaveText("Le Roi gobelin");
  await expect(page.getByText("Touche une carte posée pour la changer")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Laisser en S" })).toBeInViewport();
  // Sa nouvelle ligne, et la carte en cours revient. L'avancement n'a pas bougé.
  await page.getByRole("button", { name: "Poser en C" }).click();
  await expect(enMain).toHaveText("L'Ours");
  await expect(surLigne(0)).toHaveCount(1);
  await expect(surLigne(3)).toHaveCount(1);
  await expect(avancement).toHaveText("2 / 5");

  // Annuler défait ce changement, sans rejouer la carte.
  await page.getByRole("button", { name: "Annuler la dernière" }).click();
  await expect(surLigne(0)).toHaveCount(2);
  await expect(enMain).toHaveText("L'Ours");
  await expect(avancement).toHaveText("2 / 5");

  // Changer d'avis sur le changement d'avis : elle reste où elle était.
  await page.getByRole("button", { name: "Le Parrain, déplacer" }).click();
  await page.getByRole("button", { name: "Laisser en S" }).click();
  await expect(enMain).toHaveText("L'Ours");
  await expect(surLigne(0)).toHaveCount(2);

  // Une carte en main se pose aussi en touchant une ligne à l'endroit où une autre carte est déjà.
  await page.locator('[data-ligne="2"]').click();
  await expect(enMain).toHaveText("Le Dealer");
  await page.getByRole("button", { name: "Le Parrain, déplacer" }).click();
  await surLigne(2).first().click();
  await expect(surLigne(2)).toHaveCount(2);
  await expect(enMain).toHaveText("Le Dealer");

  // La glisser jusqu'à une autre ligne ; la carte en cours n'est pas posée au passage.
  const glisser = async (n: number) => {
    const roi = page.getByRole("button", { name: "Le Roi gobelin, déplacer" });
    // Une carte qui vient d'être posée vole encore vers sa ligne : on l'attrape une fois arrivée. Le vol ne part qu'à l'image
    // suivante : sans attendre deux images, on visait sa place d'arrivée pendant qu'elle était encore ailleurs, et l'appui
    // tombait sur la ligne, qui y posait la carte en main (Safari des tests, 22/12).
    await roi.evaluate(async (e) => {
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      await Promise.all(e.getAnimations().map((a) => a.finished));
    });
    const carte = (await roi.boundingBox())!;
    const ligne = (await page.locator(`.tl-rang[data-n="${n}"]`).boundingBox())!;
    await page.mouse.move(carte.x + carte.width / 2, carte.y + carte.height / 2);
    await page.mouse.down();
    await page.mouse.move(ligne.x + ligne.width * 0.7, ligne.y + ligne.height / 2, { steps: 8 });
    await page.mouse.up();
  };
  await glisser(4);
  await expect(surLigne(4)).toHaveCount(1);
  await expect(surLigne(0)).toHaveCount(0);
  await expect(page.locator(".tl-copie")).toHaveCount(0);
  await expect(enMain).toHaveText("Le Dealer");
  // Lâchée plus loin sur sa propre ligne : rien ne bouge.
  await glisser(4);
  await expect(surLigne(4)).toHaveCount(1);
  await expect(avancement).toHaveText("3 / 5");

  await classer(page, [1, 1]);
  await expect(surLigne(1)).toHaveCount(2);
  await expect(surLigne(2)).toHaveCount(2);
  await expect(surLigne(4)).toHaveCount(1);
});

test("à l'aveugle : une carte posée ne se reprend pas", async ({ page }) => {
  const chemin = await creerTierlistDeLaBande(page, "Sans retour", ["Nain", "Chat", "Ours"]);
  await page.goto(chemin);
  await page.getByRole("radio", { name: /À l'aveugle/ }).click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.locator('[data-ligne="0"]').click();
  await expect(page.locator('.tl-rang[data-n="0"] [data-carte]')).toHaveCount(1);
  await expect(page.getByRole("button", { name: /, déplacer$/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Annuler la dernière" })).toBeDisabled();
});

test("avec un compte : la comparaison, le jumeau, l'ardoise d'un ami", async ({ browser }) => {
  // Deux comptes, deux tierlists classées carte par carte : sans carte graphique, Safari dépasse les 30 s habituelles.
  test.slow();
  const a = await browser.newPage({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
  const pseudoA = await creerCompte(a, "tla");
  const chemin = await creerTierlistDeLaBande(a, "Qui arrive à l'heure", ["Nain", "Chat", "Roi du mercato", "Gorille"]);
  await classer(a, [0, 1, 2, 3, 4]);
  await expect(a.getByText("Personne d'autre ne l'a faite")).toBeVisible();

  const b = await browser.newPage({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
  await creerCompte(b, "tlb");
  await b.goto(chemin);
  await b.getByRole("button", { name: "Faire la mienne" }).click();
  await b.getByRole("button", { name: "Commencer" }).click();
  await classer(b, [0, 1, 2, 4, 4]);
  await b.getByRole("button", { name: "Comparer" }).click();
  await expect(b.getByRole("heading", { name: "Tout le monde" })).toBeVisible();
  await expect(b.getByText("Moyenne de 2 tierlists")).toBeVisible();
  await expect(b.getByText("Ton jumeau")).toBeVisible();
  await expect(b.getByText(`${pseudoA}, 95 % pareil`)).toBeVisible();
  await b.getByRole("button", { name: pseudoA }).first().click();
  await expect(b.getByText("Vos plus gros écarts")).toBeVisible();

  // Son classement est gardé : en revenant, on revoit d'abord celui de l'ami, le sien est à une touche.
  await b.goto(chemin);
  await expect(b.getByRole("heading", { name: pseudoA })).toBeVisible();
  await b.getByRole("button", { name: "Ta tierlist" }).click();
  await expect(b.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();
  await a.close();
  await b.close();
});

test("la tierlist d'un ami s'ouvre sur son classement, avec ou sans compte ; la faire vient ensuite", async ({ browser }) => {
  test.slow();
  const nouvelle = () => browser.newPage({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
  const surLigne = (p: Page, n: number) => p.locator(`.tl-rang[data-n="${n}"] [data-carte]`);
  const a = await nouvelle();
  const pseudoA = await creerCompte(a, "vua");
  const chemin = await creerTierlistDeLaBande(a, "Celui qui paie sa tournée sans qu'on ait besoin de lui rappeler trois fois", ["Nain", "Chat", "Roi du mercato"]);
  await classer(a, [0, 0, 3, 4]);
  // L'adresse du navigateur, copiée telle quelle, est celle de son classement ; pour lui, elle rouvre la sienne.
  await expect(a).toHaveURL(/\?de=[0-9a-f-]{36}$/);
  const lien = a.url();
  await a.reload();
  await expect(a.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();

  // Sans compte, par ce lien : son classement d'abord, rien à déplacer.
  const v = await nouvelle();
  await v.goto(lien);
  await expect(v.getByRole("heading", { name: pseudoA })).toBeVisible();
  await expect(surLigne(v, 0)).toHaveCount(2);
  await expect(v.getByRole("button", { name: /^Poser en|, déplacer$/ })).toHaveCount(0);
  for (const taille of [{ width: 320, height: 568 }, { width: 390, height: 664 }, { width: 844, height: 390 }, { width: 1280, height: 720 }]) {
    await v.setViewportSize(taille);
    await expect(v.getByRole("button", { name: "Faire la mienne" })).toBeInViewport({ ratio: 1 });
    await expect(v.locator('.tl-rang[data-n="4"]')).toBeInViewport({ ratio: 1 });
    expect(await v.locator(".tl-entete-fini p").evaluate((e) => e.scrollWidth - e.clientWidth), `titre entier à ${taille.width} px`).toBeLessThanOrEqual(0);
    expect(await v.locator(".tl-plein").evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
  }
  await v.getByRole("button", { name: "Faire la mienne" }).click();
  await v.getByRole("button", { name: `Revoir ${pseudoA}` }).click();
  await expect(surLigne(v, 0)).toHaveCount(2);
  // Commencée puis quittée : en rouvrant le lien, l'ami d'abord, et de quoi reprendre.
  await v.getByRole("button", { name: "Faire la mienne" }).click();
  await v.getByRole("button", { name: "Commencer" }).click();
  await v.locator('[data-ligne="2"]').click();
  await v.goto(lien);
  await expect(v.getByRole("heading", { name: pseudoA })).toBeVisible();
  await v.getByRole("button", { name: "Reprendre, 1 sur 4" }).click();
  await classer(v, [2, 2, 2]);

  // Avec un compte, sans rien dans l'adresse (depuis la liste) ou avec un vieux « jouer » : l'auteur d'abord.
  const b = await nouvelle();
  const pseudoB = await creerCompte(b, "vub");
  for (const adresse of [chemin, `${chemin}?jouer=1`]) {
    await b.goto(adresse);
    await expect(b.getByRole("heading", { name: pseudoA })).toBeVisible();
    await expect(surLigne(b, 0)).toHaveCount(2);
  }
  // Fait sans compte, le lien porte le classement : il s'ouvre dessus, et on passe aux autres d'une touche.
  await expect(v).toHaveURL(/\?p=2222$/);
  await b.goto(v.url());
  await expect(b.getByRole("heading", { name: "Un ami" })).toBeVisible();
  await expect(surLigne(b, 2)).toHaveCount(4);
  await b.getByRole("button", { name: pseudoA }).click();
  await expect(b.getByRole("heading", { name: pseudoA })).toBeVisible();
  await expect(surLigne(b, 0)).toHaveCount(2);
  await b.getByRole("button", { name: "Faire la mienne" }).click();
  await b.getByRole("button", { name: "Commencer" }).click();
  await classer(b, [4, 4, 4, 4]);
  await expect(b).toHaveURL(/\?de=/);

  // L'auteur, par le lien de l'autre : le classement de l'autre d'abord, puis la comparaison.
  await a.goto(b.url());
  await expect(a.getByRole("heading", { name: pseudoB })).toBeVisible();
  await expect(surLigne(a, 4)).toHaveCount(4);
  await a.getByRole("button", { name: "Comparer" }).click();
  await expect(a.getByText("Vos plus gros écarts")).toBeVisible();
  // L'accueil de la Tierlist propose de voir, plus de classer.
  await b.goto("/tierlist/toutes");
  await expect(b.locator(".tl-du-jour .bouton")).toHaveText(/^(Voir|Classer|Créer une tierlist)$/);
  for (const p of [a, b, v]) await p.close();
});

test("réagir à la tierlist d'un ami : un cœur, une tomate, un mot ; il les retrouve sur la sienne", async ({ browser }) => {
  test.slow();
  const nouvelle = () => browser.newPage({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
  const a = await nouvelle();
  const pseudoA = await creerCompte(a, "rea");
  await creerTierlistDeLaBande(a, "Qui chante sous la douche", ["Nain", "Chat", "Ours"]);
  await classer(a, [0, 1, 2, 3]);
  await expect(a.getByRole("button", { name: /^Réactions/ })).toHaveCount(0);
  await expect(a).toHaveURL(/\?de=/);
  const lien = a.url();

  // Sans compte : on voit, sans réagir.
  const v = await nouvelle();
  await v.goto(lien);
  await expect(v.getByRole("button", { name: "Faire la mienne" })).toBeVisible();
  await expect(v.getByRole("group", { name: "Réagir" })).toHaveCount(0);

  const b = await nouvelle();
  const pseudoB = await creerCompte(b, "reb");
  await b.goto(lien);
  const aime = b.getByRole("button", { name: /^J'aime/ });
  const nul = b.getByRole("button", { name: /^Nul/ });
  for (const taille of [{ width: 320, height: 568 }, { width: 390, height: 664 }, { width: 844, height: 390 }, { width: 1280, height: 720 }]) {
    await b.setViewportSize(taille);
    for (const e of [aime, nul, b.getByRole("button", { name: "Faire la mienne" }), b.locator('.tl-rang[data-n="4"]')]) await expect(e).toBeInViewport({ ratio: 1 });
    expect(await b.locator(".tl-plein").evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
    const [cote, cadre] = [(await b.locator(".tl-actions").boundingBox())!, (await b.locator(".tl-ardoise").boundingBox())!];
    expect(cote.y + cote.height <= cadre.y || cote.x + cote.width <= cadre.x, `boutons hors de l'ardoise à ${taille.width} px`).toBe(true);
  }
  await b.setViewportSize({ width: 390, height: 664 });
  await aime.click();
  await expect(aime).toHaveAttribute("aria-pressed", "true");
  // Une seule réaction : la tomate remplace le cœur, et s'écrase sur l'ardoise.
  await nul.click();
  await expect(b.locator(".tl-ardoise .eclat")).toBeVisible();
  await expect(aime).toHaveAttribute("aria-pressed", "false");
  await b.getByRole("button", { name: /^Un mot/ }).click();
  const feuille = b.getByRole("dialog", { name: pseudoA });
  await feuille.getByRole("textbox", { name: "Ton mot" }).fill("Le chat chante faux");
  await feuille.getByRole("button", { name: "Envoyer" }).click();
  await feuille.getByRole("button", { name: "Je conteste" }).click();
  await expect(feuille.getByRole("list", { name: "Les mots" }).getByRole("listitem")).toHaveCount(2);
  // Le même toucher le retire.
  await expect(feuille.getByRole("button", { name: "Effacer « Je conteste »" })).toBeVisible();
  await feuille.getByRole("button", { name: "Je conteste", exact: true }).click();
  await expect(feuille.getByRole("list", { name: "Les mots" }).getByRole("listitem")).toHaveCount(1);
  await b.keyboard.press("Escape");
  await expect(feuille).toHaveCount(0);
  // Rechargée : tout est gardé.
  await b.reload();
  await expect(nul).toHaveAttribute("aria-pressed", "true");
  await expect(b.getByRole("button", { name: "Un mot, 1" })).toBeVisible();

  await a.reload();
  await a.getByRole("button", { name: "Réactions : Nul, 1 ; Mots, 1" }).click();
  const recues = a.getByRole("dialog", { name: "Ta tierlist" });
  await expect(recues.getByRole("list", { name: "Les mots" })).toContainText(`${pseudoB} Le chat chante faux`);
  await expect(recues.getByRole("list", { name: "Les réactions" })).toContainText(pseudoB);
  await expect(recues.getByRole("button", { name: /^Effacer/ })).toHaveCount(0);
  for (const p of [a, b, v]) await p.close();
});

test("modèle Jungle : les 9 membres d'office, on en retire, on en remet ; puis on change les cartes en classant", async ({ page }) => {
  await page.goto("/tierlist/creer");
  await expect(page.getByRole("radio", { name: /Jungle/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("list", { name: "9 cartes" })).toBeVisible();
  // Modèle Jungle : seulement les membres, pas d'autres rubriques (le PO, 17/12).
  await expect(page.getByRole("button", { name: "Musique" })).toHaveCount(0);
  // Les membres sont visés par leur place, sans leur nom.
  const pile = page.getByRole("list", { name: /cartes$/ }).getByRole("button");
  const membres = page.locator(".tl-membres button");
  await pile.last().click();
  await pile.last().click();
  await expect(page.getByRole("list", { name: "7 cartes" })).toBeVisible();
  await membres.last().click();
  await expect(page.getByRole("list", { name: "8 cartes" })).toBeVisible();
  await page.getByLabel("Titre").fill("Qui survit dans la jungle");
  await page.getByRole("button", { name: "Publier 8 cartes" }).click();
  await expect(page).toHaveURL(/jouer=1$/);

  // Sans compte, l'appareil qui l'a créée peut changer les cartes en plein jeu.
  await page.locator('[data-ligne="0"]').click();
  await expect(page.locator(".avance span")).toHaveText("1 / 8");
  await page.getByRole("button", { name: "Modifier les cartes" }).click();
  await page.locator(".tl-feuille .tl-choisies button").last().click();
  await page.getByRole("button", { name: "Mots" }).click();
  await page.getByRole("textbox", { name: "Un mot à classer" }).fill("Le chat");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await page.getByRole("button", { name: "Enregistrer 8 cartes" }).click();
  await expect(page.locator(".tl-feuille")).toHaveCount(0);
  await expect(page.locator(".avance span")).toHaveText("1 / 8");
  await classer(page, [1, 2, 3, 4, 4, 3, 2]);
  await expect(page.getByRole("region", { name: "Tierlist" })).toContainText("Le chat");

  // Rechargée : la modification est gardée. Un autre appareil ne peut pas modifier.
  const chemin = new URL(page.url()).pathname;
  await page.goto(chemin);
  await expect(page.getByRole("button", { name: "Modifier les cartes" })).toBeVisible();
  await page.evaluate(() => localStorage.clear());
  await page.goto(chemin);
  await expect(page.getByRole("button", { name: "Commencer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Modifier les cartes" })).toHaveCount(0);
});

test("quelqu'un d'autre : une figurine, un nom, à la création puis en cours de route", async ({ page }) => {
  await page.goto("/tierlist/creer");
  const cartes = page.getByRole("list", { name: /cartes$/ });
  const nom = page.getByRole("textbox", { name: "Son nom" });
  const ajouter = page.getByRole("button", { name: "Ajouter", exact: true });
  await expect(ajouter).toBeDisabled();
  // Deux personnes sur la même figurine : leurs noms les distinguent.
  await page.getByRole("radio", { name: "Neutre" }).click();
  for (const n of ["Le cousin", "La voisine"]) {
    await nom.fill(n);
    await nom.press("Enter");
    await expect(cartes.getByText(n)).toBeVisible();
    await expect(nom).toHaveValue("");
  }
  await expect(page.getByRole("list", { name: "11 cartes" })).toBeVisible();
  // Le même nom sur la même figurine ne s'ajoute pas deux fois.
  await nom.fill("le cousin");
  await expect(ajouter).toBeDisabled();
  await page.getByLabel("Titre").fill("Le repas de famille");
  await page.getByRole("button", { name: "Publier 11 cartes" }).click();
  await expect(page).toHaveURL(/jouer=1$/);

  // En plein jeu : une troisième personne, avec une autre figurine.
  await page.getByRole("button", { name: "Modifier les cartes" }).click();
  await page.getByRole("button", { name: "Quelqu'un d'autre" }).click();
  await page.locator(".tl-feuille .tl-figurines button").last().click();
  await nom.fill("La prof");
  await ajouter.click();
  await page.getByRole("button", { name: "Enregistrer 12 cartes" }).click();
  await expect(page.locator(".avance span")).toHaveText("0 / 12");
  await classer(page, [0, 1, 2, 3, 4, 0, 1, 2, 3, 0, 0, 1]);
  const ardoise = page.getByRole("region", { name: "Tierlist" });
  for (const n of ["Le cousin", "La voisine", "La prof"]) await expect(ardoise.locator(".tl-nom", { hasText: n })).toBeVisible();
});

test("quelqu'un d'autre : sa figurine créée en quelques touches, la même partout", async ({ page }) => {
  await page.goto("/tierlist/creer");
  const creer = page.getByRole("radio", { name: "Créer sa figurine" });
  await expect(page.getByRole("radiogroup", { name: "Peau" })).toHaveCount(0);
  await creer.click();
  await expect(creer).toBeChecked();
  await page.getByRole("radiogroup", { name: "Peau" }).getByRole("radio", { name: "Foncée", exact: true }).click();
  await page.getByRole("radiogroup", { name: "Cheveux" }).getByRole("radio", { name: "Couettes" }).click();
  await page.getByRole("radiogroup", { name: "Couleur des cheveux" }).getByRole("radio", { name: "Roux" }).click();
  await page.getByRole("button", { name: "Lunettes" }).click();
  // La barbe remplace la moustache.
  await page.getByRole("button", { name: "Moustache" }).click();
  await page.getByRole("button", { name: "Barbe" }).click();
  await expect(page.getByRole("button", { name: "Moustache" })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Barbe" }).click();
  const apercu = page.locator(".tl-rapide-tete img");
  await expect(apercu).toHaveAttribute("src", /rapide\/56401-/);
  await expect.poll(() => apercu.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("textbox", { name: "Son nom" }).fill("Mamie");
  await page.getByRole("textbox", { name: "Son nom" }).press("Enter");
  await expect(page.getByRole("button", { name: "Retirer Mamie" }).locator("img")).toHaveAttribute("src", /rapide\/56401-/);
  // Rien ne déborde de l'écran du téléphone.
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByLabel("Titre").fill("La famille");
  await page.getByRole("button", { name: "Publier 10 cartes" }).click();
  await expect(page).toHaveURL(/jouer=1$/);
  await classer(page, [0, 1, 2, 3, 4, 0, 1, 2, 3, 0]);
  await expect(page.getByRole("region", { name: "Tierlist" }).locator('img[src*="rapide/56401"]')).toBeVisible();
});

test("l'accueil : une démo, une action, les règles derrière « ? », la liste à part", async ({ page }) => {
  await page.goto("/tierlist");
  await expect(page.getByRole("heading", { name: "Tierlist", level: 1 })).toBeVisible();
  // Une seule action principale, visible sans défiler ; les règles ne sont pas affichées.
  const action = page.locator(".j-accueil-actions > .bouton.large").first();
  await expect(action).toBeInViewport({ ratio: 1 });
  await expect(action).toHaveText(/^(Classer|Créer une tierlist)$/);
  await page.getByRole("button", { name: "Comment jouer" }).click();
  await expect(page.getByRole("dialog", { name: "Comment jouer" })).toContainText("Touche sa ligne");
  await page.getByRole("button", { name: "Fermer" }).click();
  await page.getByRole("link", { name: "Toutes les tierlists" }).click();
  await expect(page).toHaveURL(/\/tierlist\/toutes$/);
  await expect(page.getByRole("heading", { name: "Toutes les tierlists" })).toBeVisible();
  // Sur ordinateur : le titre et l'action à gauche, la démo à droite.
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/tierlist");
  const titre = await page.getByRole("heading", { name: "Tierlist", level: 1 }).boundingBox();
  const demo = await page.locator(".j-accueil-demo").boundingBox();
  expect(titre!.x + titre!.width).toBeLessThan(demo!.x);
});

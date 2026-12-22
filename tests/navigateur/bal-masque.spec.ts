import { expect, test, type Page } from "@playwright/test";
import { nouvelAppareil, ouvrirJeuAccueil, sansDefilementHorizontal } from "./aide";

/**
 * Le bal masqué (docs/design/bal-masque/README.md) : un mot chacun, l'intrus n'a pas le même. Deux tours d'indices, puis on vote
 * pour quelqu'un ou pour un tour de plus. Seul contre l'ordinateur, ou à distance par un salon où il prend les places vides.
 */

/** Un téléphone : moins de pixels à dessiner sans carte graphique. */
const TELEPHONE = { width: 390, height: 664 };

async function sansDefiler(page: Page, etape: string) {
  const l = await page.evaluate(() => ({ haut: document.documentElement.scrollHeight - innerHeight, large: document.documentElement.scrollWidth - innerWidth }));
  expect(l.haut, `${etape} : l'écran défile`).toBeLessThanOrEqual(0);
  expect(l.large, `${etape} : l'écran défile de côté`).toBeLessThanOrEqual(0);
}

async function pret(page: Page) {
  // Next garde la page quittée dans le document, cachée : on ne regarde que celle qui se voit.
  await expect(page.locator(".bm-jeu").filter({ visible: true })).toHaveCount(1);
  await expect(page.locator(".bm-chargement").filter({ visible: true })).toHaveCount(0, { timeout: 45_000 });
}

/** Lit son carton et rend son mot (« Rien » pour l'intrus sans mot). */
async function lireCarton(page: Page) {
  await page.getByRole("button", { name: "Retourner ton carton" }).click();
  const mot = page.locator(".bm-recto b");
  await expect(mot).not.toBeEmpty();
  const lu = await mot.innerText();
  await page.getByRole("button", { name: "C'est retenu" }).click();
  return lu;
}

test("sans compte : la carte mène au jeu ; règles, figurine, réglages, carton, puis retour en arrière", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/jeux");
  await ouvrirJeuAccueil(page, "bal");
  await expect(page).toHaveURL(/\/jeux\/bal-masque$/);
  await pret(page);
  await expect(page.getByRole("heading", { name: "Le bal masqué" })).toBeVisible();
  await sansDefiler(page, "accueil du jeu");
  await sansDefilementHorizontal(page, "/jeux/bal-masque");

  await page.getByRole("button", { name: "Comment jouer" }).click();
  const aide = page.getByRole("dialog", { name: "Comment jouer" });
  await expect(aide).toBeVisible();
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toHaveCount(0);

  await page.getByRole("button", { name: "Entrer au bal" }).click();
  await page.getByRole("radio", { name: "Le Nain" }).click();
  await page.getByRole("radio", { name: "4", exact: true }).click();
  await page.getByRole("radio", { name: "Proche" }).click();
  await page.getByRole("radio", { name: "Mots" }).click();
  await sansDefiler(page, "choix de la figurine");
  await page.getByRole("button", { name: "Lancer la partie" }).click();
  // L'intrus a toujours un mot : personne ne lit « Rien », et le mot reste affiché, sauf si on le cache.
  const mot = await lireCarton(page);
  expect(mot).not.toBe("Rien");
  await expect(page.locator(".bm-carnet li")).toHaveCount(4);
  await expect(page.locator(".bm-carnet [data-toi]")).toHaveAttribute("data-id", "nain");
  await page.getByRole("button", { name: `Ton carton : ${mot}. Le cacher` }).click();
  await expect(page.getByRole("button", { name: "Montrer ton carton" })).toBeVisible();
  await sansDefiler(page, "partie");

  // Partir en pleine partie puis revenir : on retombe sur l'accueil du jeu, avec ses choix.
  await page.goBack();
  await expect(page).toHaveURL(/\/jeux$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/jeux\/bal-masque$/);
  await pret(page);
  await page.getByRole("button", { name: "Entrer au bal" }).click();
  await expect(page.getByRole("radio", { name: "Le Nain" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Proche" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Mots" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "4", exact: true })).toBeChecked();
});

test("un carton illustré : l'image, une phrase pour qui ne connaît pas ; on le rouvre et on le cache", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize(TELEPHONE);
  // Les catalogues sont coupés pendant les tests : une image à nous, à la même adresse.
  await page.route("**/api/bal-masque/carton/film-*", (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#345"/></svg>' }));
  await page.goto("/jeux/bal-masque");
  await pret(page);
  await page.getByRole("button", { name: "Entrer au bal" }).click();
  await page.getByRole("radio", { name: "Films" }).click();
  await page.getByRole("radio", { name: "Proche" }).click();
  await page.getByRole("button", { name: "Lancer la partie" }).click();
  await page.getByRole("button", { name: "Retourner ton carton" }).click();
  const recto = page.locator(".bm-recto");
  await expect(recto).toContainText("Ton film");
  await expect(recto).toContainText("L'intrus a un film proche");
  await expect(recto.locator("img")).toHaveJSProperty("naturalWidth", 200);
  const film = await recto.locator("b").innerText();
  await sansDefiler(page, "carton illustré");
  await page.getByRole("button", { name: "C'est retenu" }).click();

  await page.getByRole("button", { name: `Ton film : ${film}. Relire ton carton` }).click();
  const carton = page.getByRole("dialog", { name: "Ton carton" });
  await expect(carton).toContainText(film);
  await carton.getByRole("button", { name: "Cacher" }).click();
  await expect(carton).toHaveCount(0);
  await page.getByRole("button", { name: "Montrer ton carton" }).click();
  await carton.getByRole("button", { name: "OK" }).click();
  await expect(page.getByRole("button", { name: `Ton film : ${film}. Relire ton carton` })).toBeVisible();
});

test("contre l'ordinateur : deux tours d'indices, un tour de plus si on veut, le vote, puis un gagnant", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize(TELEPHONE);
  await page.goto("/jeux/bal-masque");
  await pret(page);
  await page.getByRole("button", { name: "Entrer au bal" }).click();
  await page.getByRole("radio", { name: "4", exact: true }).click();
  await page.getByRole("button", { name: "Lancer la partie" }).click();
  await lireCarton(page);

  const fin = page.getByRole("region", { name: "Fin de la partie" });
  const champ = page.getByLabel(/^(Ton indice|Fais semblant)$/);
  const encore = page.getByRole("button", { name: "Encore un tour" });
  const choisir = page.getByRole("button", { name: "Choisis quelqu'un" });
  let indices = 0;
  let votes = 0;
  while (!(await fin.isVisible())) {
    await expect(champ.or(choisir).or(fin).first()).toBeVisible({ timeout: 60_000 });
    if (await champ.isVisible()) {
      if (indices === 0) {
        // Une phrase est refusée, avec la raison.
        await champ.fill("une phrase bien trop longue");
        await page.getByRole("button", { name: "Dire" }).click();
        await expect(page.locator(".bm-question [data-erreur]")).toBeVisible();
      }
      await page.getByRole("button", { name: "Une idée ?" }).click();
      await expect(page.locator("#bm-indice")).not.toHaveValue(/^$|phrase/);
      await page.getByRole("button", { name: "Dire" }).click();
      await expect(page.locator("#bm-indice")).toHaveCount(0);
      indices++;
    } else if (await choisir.isVisible()) {
      if (votes === 0) {
        expect(indices, "on vote après deux tours").toBe(2);
        await expect(encore).toBeVisible();
        await sansDefiler(page, "vote");
      }
      await page.locator(".bm-carnet button").first().click();
      await page.getByRole("button", { name: /^Démasquer/ }).click();
      await expect(choisir).toHaveCount(0);
      await expect(page.locator(".bm-carnet[data-vote]")).toHaveCount(0, { timeout: 30_000 });
      votes++;
    }
  }
  expect(votes).toBeGreaterThan(0);
  expect(indices, "un tour d'indices de plus par vote sans démasqué").toBe(1 + votes);
  await expect(fin.getByRole("heading").first()).toBeVisible();
  await sansDefiler(page, "fin de la partie");
  await page.getByRole("button", { name: "Rejouer" }).click();
  await expect(page.getByRole("button", { name: "Retourner ton carton" })).toBeVisible();
});

test("à distance : l'un crée le salon, l'autre rejoint par le lien, chacun a son carton ; quitter libère la place", async ({ page, browser }) => {
  test.setTimeout(150_000);
  await page.setViewportSize(TELEPHONE);
  await page.goto("/jeux/bal-masque");
  await pret(page);
  await page.getByRole("button", { name: "Avec des amis" }).click();
  await page.getByRole("button", { name: "Créer un salon" }).click();
  await expect(page).toHaveURL(/\/jeux\/bal-masque\/[A-Z0-9]+$/);
  const code = page.url().split("/").pop()!;
  await page.getByPlaceholder("Ton pseudo").fill("Hôte");
  await page.getByRole("radio", { name: "L'Ours" }).click();
  await page.getByRole("button", { name: "Rejoindre" }).click();
  await expect(page.getByRole("button", { name: "En attente d'un ami" })).toBeDisabled();
  await sansDefiler(page, "salon");

  const autre = (await nouvelAppareil(browser)).page;
  await autre.setViewportSize(TELEPHONE);
  await autre.goto(`/jouer/${code}`);
  await expect(autre).toHaveURL(new RegExp(`/jeux/bal-masque/${code}$`));
  await autre.getByPlaceholder("Ton pseudo").fill("Invité");
  await autre.getByRole("button", { name: "Rejoindre" }).click();
  await expect(autre.getByText("En attente de Hôte")).toBeVisible();
  // Chacun sa figurine : celle de l'autre n'est plus à prendre.
  await autre.getByRole("button", { name: "Figurine" }).click();
  await expect(autre.getByRole("radio", { name: "L'Ours, déjà prise" })).toBeDisabled();
  await autre.getByRole("radio", { name: "Le Chat" }).click();
  await autre.getByRole("button", { name: "OK" }).click();

  await page.locator(".bm-bas").getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("radio", { name: "4", exact: true }).click();
  await page.getByRole("radio", { name: "Rien", exact: true }).click();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(autre.locator(".bm-vides")).toContainText("+2");
  await page.getByRole("button", { name: "Lancer la partie" }).click();

  // Sans mot pour l'intrus : au plus l'un des deux lit « Rien » ; sinon ils ont le même mot.
  const [a, b] = [await lireCarton(page), await lireCarton(autre)];
  if (a !== "Rien" && b !== "Rien") expect(a).toBe(b);
  else expect(a).not.toBe(b);
  for (const p of [page, autre]) await expect(p.locator(".bm-carnet li")).toHaveCount(4);
  await expect(page.locator(".bm-carnet [data-toi]")).toHaveAttribute("data-id", "ours");
  await expect(autre.locator(".bm-carnet [data-id=ours]")).toContainText("Hôte");
  // Chaque joueur a son nom au-dessus de la tête, à sa couleur ; l'ordinateur n'en a pas.
  await expect(autre.locator(".bm-noms [data-nom]")).toHaveCount(2);
  await expect(autre.locator(".bm-noms [data-nom=ours]")).toHaveText("Hôte");
  await expect(autre.locator(".bm-noms [data-nom=chat]")).toHaveText("Toi");
  await expect(autre.locator(".bm-carnet .mq-nom")).toHaveCount(2);
  await expect(autre.getByRole("timer")).toBeVisible({ timeout: 30_000 });
  await sansDefiler(page, "partie à distance");

  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Quitter" }).click();
  await expect(page).toHaveURL(/\/jeux\/bal-masque$/);
  // La partie continue pour celui qui reste.
  await expect(autre.locator(".bm-carnet li")).toHaveCount(4);
});

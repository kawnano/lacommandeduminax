import { expect, type Page } from "@playwright/test";
import { nouvelAppareil, ouvrirJeuAccueil, test } from "./aide";

/**
 * La file (docs/design/la-file/README.md) : un salon en direct entre deux appareils, sans compte.
 * Créer depuis Jeux, rejoindre par le lien, régler, écrire une carte, lancer, voir son ticket, répondre (mot, œuvre),
 * se ranger, l'appel, puis la fin. Sans carte graphique, la partie se joue à plat ; le grand huit en 3D a son essai à la fin. Jouer se fait sans jamais défiler (le PO, 17/12).
 */

async function sansDefiler(page: Page, etape: string) {
  const debord = await page.locator(".bl-plein").evaluate((e) => e.scrollHeight - e.clientHeight);
  expect(debord, `${etape} : l'écran de jeu défile`).toBeLessThanOrEqual(0);
}

async function entrer(page: Page, pseudo: string, figurine?: string) {
  await page.getByPlaceholder("Ton pseudo").fill(pseudo);
  if (figurine) await page.getByRole("radio", { name: figurine }).click();
  await page.getByRole("button", { name: "Entrer dans le salon" }).click();
}

/** Mon ticket, lu dans le haut (on le retourne d'abord). */
async function monTicket(page: Page) {
  const bouton = page.locator(".lf-ticket-petit");
  if ((await bouton.getAttribute("aria-label")) === "Voir mon ticket") await bouton.click();
  await expect(bouton).toHaveAttribute("aria-label", /Mon ticket/);
  return Number((await bouton.innerText()).trim());
}

test("une partie à deux, en direct, sans compte", async ({ browser, page }) => {
  // Trois manches complètes à deux appareils : plus long que les 30 s par défaut sur les machines de GitHub.
  test.setTimeout(120_000);
  const hote = (await nouvelAppareil(browser)).page;
  await hote.setViewportSize(page.viewportSize()!);
  await hote.goto("/jeux");
  await ouvrirJeuAccueil(hote, "file");
  await expect(hote).toHaveURL(/\/jouer\/file$/);
  await hote.getByRole("button", { name: "Créer un salon" }).click();
  await expect(hote).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  const lien = new URL(hote.url()).pathname;
  await entrer(hote, "Hôte du test");
  await expect(hote.getByRole("button", { name: "En attente des joueurs" })).toBeDisabled();
  await sansDefiler(hote, "salon");

  const invite = (await nouvelAppareil(browser)).page;
  await invite.setViewportSize(page.viewportSize()!);
  await invite.goto(lien);
  await entrer(invite, "Invité", "gobelin");
  await expect(hote.getByRole("button", { name: "Lancer la partie" })).toBeEnabled();

  // Les réglages de l'hôte arrivent chez l'invité, qui ne peut pas les changer.
  await hote.getByRole("button", { name: "Réglages de la partie" }).click();
  await hote.getByRole("radiogroup", { name: "Manches" }).getByRole("radio", { name: "3", exact: true }).click();
  await hote.getByRole("radiogroup", { name: "Boulons" }).getByRole("radio", { name: "1", exact: true }).click();
  await hote.getByRole("radiogroup", { name: "Tickets" }).getByRole("radio", { name: "1 à 10", exact: true }).click();
  await sansDefiler(hote, "réglages");
  await invite.getByRole("button", { name: "Réglages de la partie" }).click();
  await expect(invite.getByRole("radiogroup", { name: "Manches" }).getByRole("radio", { name: "3", exact: true })).toHaveAttribute("aria-checked", "true");
  await expect(invite.getByRole("radiogroup", { name: "Manches" }).getByRole("radio", { name: "8", exact: true })).toBeDisabled();
  await invite.getByRole("button", { name: "OK" }).click();

  // Une carte perso, seule dans la pile : elle sort à la première manche.
  await hote.getByRole("button", { name: "Écrire une carte" }).click();
  await hote.getByPlaceholder("Le pire endroit pour dormir").fill("Le pire réveil");
  await hote.getByPlaceholder("Hôtel 5 étoiles").fill("Doux");
  await hote.getByPlaceholder("Sur l'autoroute").fill("Alarme incendie");
  await hote.getByRole("button", { name: "Ajouter à la pile" }).click();
  await expect(hote.getByText("Doux · Alarme incendie · Hôte du test")).toBeVisible();
  await hote.getByRole("button", { name: "Retour aux réglages" }).click();
  for (const p of ["Entre nous", "Bouffe", "Culture", "Absurde"]) await hote.getByRole("button", { name: p, exact: true }).click();
  await hote.getByRole("button", { name: "OK" }).click();
  await hote.getByRole("button", { name: "Lancer la partie" }).click();

  // Chacun a son ticket secret (caché jusqu'au toucher), entre 1 et 10, différent de l'autre.
  for (const p of [hote, invite]) {
    await expect(p.getByRole("heading", { name: "Le pire réveil" })).toBeVisible();
    await expect(p.locator(".lf-ticket-petit")).toHaveAttribute("aria-label", "Voir mon ticket");
    await sansDefiler(p, "écrire");
  }
  const tHote = await monTicket(hote);
  const tInvite = await monTicket(invite);
  expect(tHote).not.toBe(tInvite);
  for (const t of [tHote, tInvite]) {
    expect(t).toBeGreaterThanOrEqual(1);
    expect(t).toBeLessThanOrEqual(10);
  }

  // Réponses : un mot pour l'hôte, une œuvre (catalogue simulé) pour l'invité. Cachées jusqu'à ce que tous valident.
  await hote.getByPlaceholder("Ta réponse").fill("Le chat sur la tête");
  await hote.getByRole("button", { name: "Valider" }).click();
  await expect(invite.getByRole("listitem", { name: "Hôte du test : validé" })).toBeVisible();
  await expect(invite.getByText("Le chat sur la tête")).toHaveCount(0);
  await invite.route(/\/api\/tierlist\/recherche\?/, (r) => r.fulfill({ json: { resultats: [{ cle: "film:1", titre: "Le Roi lion", image: null }] } }));
  await invite.getByRole("radio", { name: "Une œuvre" }).click();
  await invite.getByPlaceholder("Chercher").fill("roi");
  await invite.getByRole("radio", { name: "Le Roi lion" }).click();
  await invite.getByRole("button", { name: "Valider" }).click();

  // La file : les deux réponses, chacun ne bouge que sa tête.
  for (const p of [hote, invite]) {
    await expect(p.getByRole("list", { name: /La file/ }).getByText("Le chat sur la tête")).toBeVisible();
    await expect(p.getByRole("list", { name: /La file/ }).getByText("Le Roi lion")).toBeVisible();
    await sansDefiler(p, "ranger");
  }
  // Le plus grand est en haut, le plus petit en bas : l'hôte se met à sa place.
  const hoteEnBas = (await hote.locator(".lf-rang").last().getAttribute("data-moi")) === "";
  if (tHote < tInvite && !hoteEnBas) await hote.getByRole("button", { name: "Descendre, vers 1" }).click();
  if (tHote > tInvite && hoteEnBas) await hote.getByRole("button", { name: "Monter, vers 10" }).click();
  await expect(invite.locator(".lf-rang").nth(tHote < tInvite ? 0 : 1)).toHaveAttribute("data-moi", "");
  await invite.getByRole("button", { name: "Bien placé" }).click();
  await expect(hote.getByRole("img", { name: "Bien placé" })).toBeVisible();
  await hote.getByRole("button", { name: "Bien placé" }).click();
  await expect(hote.getByRole("button", { name: "Je rebouge" }).or(hote.locator(".lf-ticket-rang"))).not.toHaveCount(0);

  // L'appel : les tickets se retournent un par un ; file rangée = tour parfait, la manche suivante pour l'hôte.
  for (const p of [hote, invite]) {
    await expect(p.locator(".lf-tampon")).toHaveText("Tour parfait", { timeout: 10_000 });
    await expect(p.locator(".lf-ticket-rang[data-retourne]")).toHaveCount(2);
    await sansDefiler(p, "appel");
  }
  await expect(invite.getByRole("button", { name: "Manche suivante" })).toHaveCount(0);
  await hote.getByRole("button", { name: "Manche suivante" }).click();

  // Les manches suivantes : l'hôte n'attend pas (« Ne plus attendre ») ; une file mal rangée coûte la seule patience.
  for (let manche = 2; manche <= 3; manche++) {
    // La manche suivante, ou la fin si la patience est épuisée.
    await expect(hote.getByText(`${manche}/3`).or(hote.locator(".lf-fin-salon")).first()).toBeVisible();
    if (await hote.locator(".lf-fin-salon").isVisible()) break;
    await hote.getByRole("button", { name: "Ne plus attendre" }).click();
    await expect(hote.locator(".lf-file")).toBeVisible();
    await hote.getByRole("button", { name: "Ne plus attendre" }).click();
    await hote.getByRole("button", { name: /Voir la fin|Manche suivante/ }).click({ timeout: 10_000 });
  }

  // La fin : un tampon, les chiffres de l'équipe, une pastille par manche ; l'hôte revient au salon.
  await expect(hote.locator(".lf-fin-salon .j-tampon")).toHaveText(/Manège fermé|Terminus/);
  await expect(invite.locator(".j-tampon")).toBeVisible();
  await expect(invite.locator(".lf-pastilles li").first()).toHaveAttribute("aria-label", "Manche 1 : parfaite");
  await sansDefiler(invite, "fin");
  await hote.getByRole("button", { name: "Changer les réglages" }).click();
  await expect(hote.getByRole("button", { name: "Lancer la partie" })).toBeVisible();
});

test("un code de La file mène à son salon, depuis le champ de Jeux", async ({ page, browser }) => {
  const hote = (await nouvelAppareil(browser)).page;
  await hote.goto("/jouer/file");
  await hote.getByRole("button", { name: "Créer un salon" }).click();
  await expect(hote).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  const code = new URL(hote.url()).pathname.split("/").pop()!;
  await page.goto("/jeux");
  await page.getByPlaceholder("Code d'une partie").fill(code.toLowerCase());
  await page.getByRole("button", { name: "Rejoindre" }).click();
  await expect(page).toHaveURL(new RegExp(`/jouer/${code}$`));
  await expect(page.getByPlaceholder("Ton pseudo")).toBeVisible();
  await expect(page).toHaveTitle(/La file/);
});

test("le grand huit s'affiche, et on range son wagon avec les flèches", async ({ browser, page }) => {
  // La 3D est dessinée par le processeur sur les machines sans carte graphique (« ?file3d » la force).
  test.setTimeout(90_000);
  const erreurs: string[] = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  await page.goto("/jouer/file");
  await page.getByRole("button", { name: "Créer un salon" }).click();
  await expect(page).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  const lien = new URL(page.url()).pathname;
  await page.goto(`${lien}?file3d`);
  await entrer(page, "Hôte");
  const invite = (await nouvelAppareil(browser)).page;
  await invite.goto(lien);
  await entrer(invite, "Invité", "gobelin");
  await page.getByRole("button", { name: "Lancer la partie" }).click();
  await expect(page.locator(".lf[data-relief] canvas.lf-toile")).toBeVisible({ timeout: 30_000 });
  await sansDefiler(page, "écrire, en 3D");
  await page.getByRole("button", { name: "Ne plus attendre" }).click();
  const liste = page.getByRole("list", { name: /La file/ });
  await expect(liste.getByRole("listitem")).toHaveCount(2);
  const enHaut = async () => (await page.locator(".lf-rang").first().getAttribute("data-moi")) === "";
  const avant = await enHaut();
  await page.getByRole("button", { name: avant ? "Descendre, vers 1" : "Monter, vers 100" }).click();
  await expect.poll(enHaut).toBe(!avant);
  await page.keyboard.press(avant ? "ArrowUp" : "ArrowDown");
  await expect.poll(enHaut).toBe(avant);
  await sansDefiler(page, "ranger, en 3D");
  expect(erreurs).toEqual([]);
});

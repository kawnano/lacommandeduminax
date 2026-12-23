import { expect, type Page } from "@playwright/test";
import type { Presence } from "../../src/lib/presence";
import { creerCompte, nouvelAppareil, ouvrirJeuAccueil, test } from "./aide";

/**
 * Le nain et les 5 questions (docs/design/nain-5-questions/README.md) : un duel en direct entre deux appareils.
 * Sans compte par le lien, puis entre deux membres avec « Défier ». Jouer se fait sans jamais défiler.
 */

async function sansDefiler(page: Page, etape: string, ecran = ".bl-plein") {
  const debord = await page.locator(ecran).filter({ visible: true }).evaluate((e) => e.scrollHeight - e.clientHeight);
  expect(debord, `${etape} : l'écran de jeu défile`).toBeLessThanOrEqual(0);
}

async function entrer(page: Page, pseudo: string) {
  await page.getByPlaceholder("Ton pseudo").fill(pseudo);
  await page.getByRole("button", { name: "Entrer dans le salon" }).click();
}

const reponses = (p: Page) => p.getByRole("group", { name: "Réponses" }).getByRole("button");

test("un duel complet à deux, sans compte, par le lien", async ({ browser, page }) => {
  // Cinq questions à deux appareils, révélations comprises.
  test.setTimeout(120_000);
  const hote = (await nouvelAppareil(browser)).page;
  await hote.setViewportSize(page.viewportSize()!);
  await hote.goto("/jeux");
  await ouvrirJeuAccueil(hote, "nain");
  await expect(hote).toHaveURL(/\/jouer\/nain$/);
  await expect(hote.getByRole("heading", { name: /Le nain/ })).toBeVisible();
  await sansDefiler(hote, "accueil", ".j-accueil");
  // Les règles et la commande pour répondre sont derrière le « ? ».
  await hote.getByRole("button", { name: "Comment jouer" }).click();
  await expect(hote.getByRole("dialog", { name: "Comment jouer" })).toContainText("5 questions");
  const aide = hote.getByRole("dialog", { name: "Comment jouer" });
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toBeHidden();
  await hote.getByRole("button", { name: "Créer un salon" }).click();
  await expect(hote).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  const lien = new URL(hote.url()).pathname;
  await entrer(hote, "Hôte du test");
  await expect(hote.getByRole("button", { name: "En attente d'un adversaire" })).toBeDisabled();
  await sansDefiler(hote, "salon");

  const invite = (await nouvelAppareil(browser)).page;
  await invite.setViewportSize(page.viewportSize()!);
  await invite.goto(lien);
  await entrer(invite, "Invité");
  await expect(hote.getByRole("button", { name: "Lancer la partie" })).toBeEnabled();
  await expect(invite.getByText("En attente de Hôte du test")).toBeVisible();

  // Les réglages de l'hôte (dans la feuille) arrivent chez l'invité, qui ne peut pas les changer.
  await hote.getByRole("button", { name: "Réglages de la partie" }).click();
  await hote.getByRole("radiogroup", { name: "Temps" }).getByRole("radio", { name: "10 s" }).click();
  await hote.getByRole("button", { name: "OK" }).click();
  await expect(hote.getByRole("button", { name: "Réglages de la partie" })).toContainText("10 s");
  await invite.getByRole("button", { name: "Réglages de la partie" }).click();
  await expect(invite.getByRole("radiogroup", { name: "Temps" }).getByRole("radio", { name: "10 s" })).toHaveAttribute("aria-checked", "true");
  await expect(invite.getByRole("radiogroup", { name: "Temps" }).getByRole("radio", { name: "20 s" })).toBeDisabled();
  await invite.getByRole("button", { name: "OK" }).click();
  await hote.getByRole("button", { name: "Lancer la partie" }).click();

  // La révélation dure 3,5 s : quand un match de La lucarne tourne à côté, sans carte graphique, 5 s d'attente ne suffisent pas.
  const PATIENCE = { timeout: 15_000 };
  for (let n = 1; n <= 5; n++) {
    for (const p of [hote, invite]) {
      await expect(p.getByRole("list", { name: `Question ${n} sur 5` })).toBeVisible(PATIENCE);
      await expect(reponses(p).first()).toBeEnabled({ timeout: 6000 });
      await sansDefiler(p, `question ${n}`);
    }
    if (n === 5) await expect(hote.getByText("Compte double", { exact: true })).toBeVisible();
    await reponses(hote).nth(0).click();
    await expect(invite.getByRole("img", { name: "A répondu" })).toBeVisible();
    await reponses(invite).nth(1).click();
    // La bonne réponse s'affiche chez les deux, avec le choix de chacun.
    // Les deux écrans se regardent en même temps : l'un après l'autre, la révélation (3,5 s) était parfois finie sur le second.
    await Promise.all(
      [hote, invite].map(async (p) => {
        await expect(p.locator(".nn-reponse[data-etat=juste]")).toHaveCount(1, PATIENCE);
        await expect(p.locator(".nn-qui img")).toHaveCount(2);
        await sansDefiler(p, `révélation ${n}`);
      }),
    );
  }

  for (const p of [hote, invite]) {
    await expect(p.locator(".j-tampon").filter({ visible: true })).toHaveText(/^(Gagné|Perdu|Égalité)$/, { timeout: 8000 });
    await sansDefiler(p, "fin");
  }
  await expect(invite.getByText("En attente de Hôte du test")).toBeVisible();
  await hote.getByRole("button", { name: "Revanche" }).click();
  await expect(invite.getByRole("list", { name: "Question 1 sur 5" })).toBeVisible();
});

test("défier un membre en ligne : il reçoit le défi et rejoint le duel", async ({ browser, page }) => {
  test.setTimeout(90_000);
  const a = (await nouvelAppareil(browser)).page;
  const b = (await nouvelAppareil(browser)).page;
  for (const p of [a, b]) await p.setViewportSize(page.viewportSize()!);
  const pseudoA = await creerCompte(a, "defieur");
  const pseudoB = await creerCompte(b, "defie");

  await a.goto("/jouer/nain");
  await a.getByRole("radiogroup", { name: "En ligne maintenant" }).getByRole("radio", { name: pseudoB }).click();
  await a.getByRole("button", { name: `Défier ${pseudoB}` }).click();
  await expect(a).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  // Le défié garde sa place dans le salon, grisée, en attendant qu'il arrive.
  await expect(a.getByRole("list", { name: "Joueurs" }).getByText(pseudoB)).toBeVisible();

  await b.goto("/jeux");
  const defi = b.getByRole("status").filter({ hasText: "te défie" });
  await expect(defi).toContainText(pseudoA);
  await defi.getByRole("link", { name: "Jouer" }).click();
  await expect(b.getByText(`En attente de ${pseudoA}`)).toBeVisible();
  await expect(a.getByRole("button", { name: "Lancer la partie" })).toBeEnabled();
});

test("des amis arrivent en ligne pendant qu'on appuie sur « Créer un salon » : l'appui compte, et le salon s'ouvre", async ({ browser, page }) => {
  const a = (await nouvelAppareil(browser)).page;
  const b = (await nouvelAppareil(browser)).page;
  await a.setViewportSize(page.viewportSize()!);
  await creerCompte(a, "appui");
  const ami = await creerCompte(b, "arrive");
  // Personne en ligne d'abord, puis l'ami, au moment choisi.
  let arrive = false;
  await a.route("**/api/presence*", async (route) => {
    const p = (await (await route.fetch()).json()) as Presence;
    await route.fulfill({ json: arrive ? p : { ...p, enLigne: [] } });
  });
  await a.goto("/jouer/nain");
  const creer = a.getByRole("button", { name: "Créer un salon" });
  await expect(creer).toBeVisible();
  const place = (await creer.boundingBox())!;
  await a.mouse.move(place.x + place.width / 2, place.y + place.height / 2);
  await a.mouse.down();
  arrive = true;
  const lue = a.waitForResponse(/\/api\/presence/);
  await a.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await lue;
  // L'ami est connu, mais rien ne bouge sous le doigt.
  await a.waitForTimeout(500);
  await expect(a.getByRole("radio", { name: ami })).toHaveCount(0);
  // (Le bouton appuyé descend de 3 px.)
  const dessous = (await creer.boundingBox())!;
  expect(dessous.width).toBe(place.width);
  expect(Math.abs(dessous.y - place.y)).toBeLessThan(5);
  await a.mouse.up();
  await expect(a).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/, { timeout: 15_000 });
});

test("dès l'appui sur « Créer un salon », la démo en 3D s'arrête et laisse la place à l'écran suivant ; un refus la relance", async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // On compte les dessins sans les faire : sans carte graphique, les vrais prennent toute la machine de GitHub et rien ne répond à temps.
  await page.addInitScript(() => {
    const p = WebGL2RenderingContext.prototype;
    const fenetre = window as unknown as { dessins: number };
    fenetre.dessins = 0;
    for (const nom of ["drawArrays", "drawElements"] as const)
      p[nom] = function (this: WebGL2RenderingContext) {
        if ((this.canvas as HTMLCanvasElement).closest?.(".nn-accueil")) fenetre.dessins++;
      };
  });
  const dessins = () => page.evaluate(() => (window as unknown as { dessins: number }).dessins);
  // Le serveur ne répond que quand on le décide.
  let repondre = () => {};
  await page.route("**/api/nain", async (route) => {
    await new Promise<void>((ok) => (repondre = ok));
    await route.fulfill({ json: { ok: false, erreur: "TROP_DE_TENTATIVES", message: "Réessaie plus tard." } });
  });
  // `?nain3d` : la démo ne passe pas au dessin à plat, même sans carte graphique.
  await page.goto("/jouer/nain?nain3d");
  await expect.poll(dessins, { timeout: 30_000 }).toBeGreaterThan(10);
  await page.getByRole("button", { name: "Créer un salon" }).click();
  await page.waitForTimeout(500);
  const avant = await dessins();
  await page.waitForTimeout(1500);
  expect(await dessins()).toBe(avant);
  repondre();
  await expect(page.getByText("Réessaie plus tard.")).toBeVisible();
  await expect.poll(dessins, { timeout: 10_000 }).toBeGreaterThan(avant);
});

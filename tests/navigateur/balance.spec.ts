import { expect, type Page } from "@playwright/test";
import { debordementDuJeu, nouvelAppareil, ouvrirJeuAccueil, test } from "./aide";

/**
 * La balance (docs/briefs/la-balance.md) : un salon en direct entre deux appareils, sans compte.
 * Créer, rejoindre par le lien, régler, ajouter une carte perso, lancer, donner l'indice, poser, voir la révélation.
 * Jouer se fait sans jamais défiler (le PO, 17/12), au téléphone comme sur ordinateur.
 */

async function sansDefiler(page: Page, etape: string, ecran = ".bl-plein") {
  expect(await debordementDuJeu(page, ecran), `${etape} : l'écran de jeu défile`).toBeLessThanOrEqual(0);
}

async function entrer(page: Page, pseudo: string, figurine?: string) {
  await page.getByPlaceholder("Ton pseudo").fill(pseudo);
  if (figurine) await page.getByRole("radio", { name: figurine }).click();
  await page.getByRole("button", { name: "Entrer dans le salon" }).click();
}

test("une manche à deux, en direct, sans compte", async ({ browser, page }) => {
  // L'hôte part de la carte de l'accueil, puis crée le salon : un toucher, et il est dedans.
  const hote = (await nouvelAppareil(browser, { aPlat: "balance" })).page;
  await hote.setViewportSize(page.viewportSize()!);
  await hote.goto("/");
  await ouvrirJeuAccueil(hote, "balance");
  await expect(hote).toHaveURL(/\/jouer$/);
  // L'accueil : la démo joue, les règles sont derrière le « ? », une seule action.
  await expect(hote.getByRole("heading", { name: "La balance" })).toBeVisible();
  await sansDefiler(hote, "accueil", ".j-accueil");
  await hote.getByRole("button", { name: "Comment jouer" }).click();
  await expect(hote.getByRole("dialog", { name: "Comment jouer" })).toContainText("La balance");
  const aide = hote.getByRole("dialog", { name: "Comment jouer" });
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toBeHidden();
  // La fiche du jeu, en vue sous la phrase (le PO, 21/12) : le but et les étapes en images.
  await hote.getByRole("button", { name: "La fiche du jeu" }).click();
  await expect(aide.getByText("Le but")).toBeVisible();
  await expect(aide.locator(".jf-etapes li")).toHaveCount(4);
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toBeHidden();
  await hote.getByRole("button", { name: "Créer un salon" }).click();
  await expect(hote).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  const lien = new URL(hote.url()).pathname;
  await entrer(hote, "Hôte du test");
  await expect(hote.getByRole("button", { name: "En attente des joueurs" })).toBeDisabled();
  await sansDefiler(hote, "salon");

  // L'invité arrive par le lien reçu sur Discord.
  const invite = (await nouvelAppareil(browser, { aPlat: "balance" })).page;
  await invite.setViewportSize(page.viewportSize()!);
  await invite.goto(lien);
  await entrer(invite, "Invité", "gobelin");
  await expect(hote.getByRole("button", { name: "Lancer la partie" })).toBeEnabled();

  // Les réglages de l'hôte (dans la feuille) arrivent chez l'invité, qui ne peut pas les changer.
  await hote.getByRole("button", { name: "Réglages de la partie" }).click();
  await hote.getByRole("radiogroup", { name: "Poser" }).getByRole("radio", { name: "45 s" }).click();
  await expect(hote.getByRole("button", { name: "Réglages de la partie" })).toContainText("Poser 45 s");
  await invite.getByRole("button", { name: "Réglages de la partie" }).click();
  await expect(invite.getByRole("radiogroup", { name: "Poser" }).getByRole("radio", { name: "45 s" })).toHaveAttribute("aria-checked", "true");
  await expect(invite.getByRole("radiogroup", { name: "Poser" }).getByRole("radio", { name: "20 s" })).toBeDisabled();
  await invite.keyboard.press("Escape");

  // Une carte perso : jouée en premier. Fermer les cartes ramène aux réglages.
  await hote.getByRole("button", { name: "Cartes perso" }).click();
  await hote.getByLabel("Bout gauche").fill("Jamais en retard");
  await hote.getByLabel("Bout droit").fill("Toujours en retard");
  await hote.getByRole("button", { name: "Ajouter" }).click();
  await expect(hote.getByRole("dialog", { name: "Cartes perso" }).getByText("Toujours en retard")).toBeVisible();
  await hote.keyboard.press("Escape");
  await expect(hote.getByRole("dialog", { name: "Réglages" })).toBeVisible();
  await hote.keyboard.press("Escape");
  await expect(hote.getByRole("dialog")).toHaveCount(0);
  await hote.getByRole("button", { name: "Lancer la partie" }).click();

  // L'un des deux est la balance : lui seul voit la cible et donne l'indice.
  await expect(hote.getByText("Toujours en retard").first()).toBeVisible();
  await expect(invite.getByText("Toujours en retard").first()).toBeVisible();
  const hoteBalance = await hote.getByRole("button", { name: "Balancer" }).isVisible();
  const [balance, devin] = hoteBalance ? [hote, invite] : [invite, hote];
  await sansDefiler(balance, "indice");
  await balance.getByLabel("Ton indice").fill("Le chat");
  await balance.getByRole("button", { name: "Balancer" }).click();

  // Le devin voit l'indice, glisse sa tête et pose.
  await expect(devin.getByText("Le chat").first()).toBeVisible();
  await sansDefiler(devin, "poser");
  const cadran = (await devin.locator(".bl-cadran").boundingBox())!;
  await devin.mouse.click(cadran.x + cadran.width * 0.7, cadran.y + cadran.height * 0.35);
  await devin.getByRole("button", { name: "Je pose" }).click();

  // La révélation, chez les deux : la cible, les points, et la manche suivante pour l'hôte.
  for (const p of [hote, devin]) {
    await expect(p.locator(".bl-cadran .bl-zones")).toBeVisible();
    await sansDefiler(p, "révélation");
  }
  await expect(hote.getByRole("button", { name: /Manche suivante|Le podium/ })).toBeVisible();
});

test("au poste de police, en 3D : l'aiguille suit le doigt, et le résultat attend qu'elle s'arrête", async ({ browser, page }) => {
  // La 3D est dessinée par le processeur sur les machines sans carte graphique (« ?balance3d » la force).
  // Une minute sur une machine rapide de GitHub, bien plus quand elle est chargée : la limite laisse le double.
  test.setTimeout(150_000);
  const erreurs: string[] = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  await page.goto("/jouer");
  await page.getByRole("button", { name: "Créer un salon" }).click();
  await expect(page).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  const lien = new URL(page.url()).pathname;
  await page.goto(`${lien}?balance3d`);
  await entrer(page, "Hôte");
  const invite = (await nouvelAppareil(browser)).page;
  await invite.goto(lien);
  await entrer(invite, "Invité", "gobelin");
  await page.getByRole("button", { name: "Lancer la partie" }).click();
  await expect(page.locator(".bp[data-relief] canvas.bp-toile")).toBeVisible({ timeout: 30_000 });
  // Au plus deux manches : à la première ou à la seconde, c'est à la page en 3D de deviner.
  const suite = page.getByRole("button", { name: /Manche suivante|Le podium/ });
  for (let manche = 0; manche < 2; manche++) {
    const balancer = page.getByRole("button", { name: "Balancer" });
    await expect(balancer.or(page.getByText("Invité cherche"))).toBeVisible();
    await sansDefiler(page, "indice, en 3D");
    if (await balancer.isVisible()) {
      await page.getByLabel("Ton indice").fill("Le chat");
      await balancer.click();
      await invite.getByRole("button", { name: "Je pose" }).click();
      await suite.click();
      continue;
    }
    await invite.getByLabel("Ton indice").fill("Le chat");
    await invite.getByRole("button", { name: "Balancer" }).click();
    const glissiere = page.getByRole("slider", { name: "Ta tête sur le cadran" });
    await expect(glissiere).toHaveValue("50");
    const zone = (await page.locator(".bp-libre").boundingBox())!;
    await page.mouse.click(zone.x + zone.width * 0.95, zone.y + zone.height * 0.75);
    await expect.poll(async () => Number(await glissiere.inputValue())).toBeGreaterThan(55);
    await sansDefiler(page, "poser, en 3D");
    await page.getByRole("button", { name: "Je pose" }).click();
    // Les points tombent après l'aiguille : jusque-là, ni score ni suite.
    await expect(page.getByRole("img", { name: /La cible était à/ })).toHaveCount(0);
    // La suite arrive 3,6 s après l'annonce (poste/horloge.ts) : sur une machine lente, la 3D ne laisse pas assez de marge dans les 5 s habituelles.
    await expect(suite).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("img", { name: /La cible était à/ })).toBeVisible();
    await sansDefiler(page, "révélation, en 3D");
    if (manche === 0) await suite.click();
  }
  expect(erreurs).toEqual([]);
});

test("un code inconnu ne mène nulle part", async ({ page }) => {
  await page.goto("/jouer/ZZZZ");
  await expect(page.getByRole("heading", { name: "Ce code n'existe plus" })).toBeVisible();
  await page.goto("/jouer");
  await page.getByRole("button", { name: "J'ai un code" }).click();
  await page.getByPlaceholder("Code").fill("zz");
  await expect(page.getByRole("button", { name: "Rejoindre" })).toBeDisabled();
});

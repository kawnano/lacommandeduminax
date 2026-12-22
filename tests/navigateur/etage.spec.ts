import { expect, test, type Page } from "@playwright/test";
import { nouvelAppareil, ouvrirJeuAccueil } from "./aide";

/**
 * Dernier étage (docs/design/quiz-paliers/README.md) : un quiz à paliers joué ensemble, en direct, sur deux appareils.
 * Sans compte, par le lien. On vote, la majorité répond, un joker, puis on descend ou on tombe. Jamais de défilement.
 */

async function sansDefiler(page: Page, etape: string) {
  // L'écran du jeu, l'accueil commun ou le milieu du salon commun : rien ne doit déborder.
  await expect(page.locator(".bl-plein, .j-accueil").filter({ visible: true }).first()).toBeVisible();
  const debord = await page.evaluate(() =>
    Math.max(...[...document.querySelectorAll<HTMLElement>(".bl-plein, .j-accueil, .j-salon-milieu")].filter((e) => e.checkVisibility()).map((e) => e.scrollHeight - e.clientHeight)),
  );
  expect(debord, `${etape} : l'écran de jeu défile`).toBeLessThanOrEqual(0);
}

async function monter(page: Page, pseudo: string) {
  await page.getByPlaceholder("Ton pseudo").fill(pseudo);
  await page.getByRole("button", { name: "Entrer dans le salon" }).click();
}

const reponses = (p: Page) => p.getByRole("group", { name: "Réponses" }).getByRole("button");

test("une montée à deux, sans compte, par le lien", async ({ browser, page }) => {
  test.setTimeout(120_000);
  const hote = (await nouvelAppareil(browser)).page;
  await hote.setViewportSize(page.viewportSize()!);
  await hote.goto("/jeux");
  await ouvrirJeuAccueil(hote, "etage");
  await expect(hote).toHaveURL(/\/jouer\/etage$/);
  await expect(hote.getByRole("heading", { name: "Dernier étage" })).toBeVisible();
  await sansDefiler(hote, "accueil");
  // Les règles ne sont plus à l'écran : elles sont derrière le « ? » (le PO, 19/12).
  await hote.getByRole("button", { name: "Comment jouer" }).click();
  await expect(hote.getByRole("dialog", { name: "Comment jouer" }).getByText("La majorité")).toBeVisible();
  const aide = hote.getByRole("dialog", { name: "Comment jouer" });
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toBeHidden();
  await hote.getByRole("button", { name: "Ouvrir une cabine" }).click();
  await expect(hote).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  const lien = new URL(hote.url()).pathname;
  await monter(hote, "Hôte du test");
  await expect(hote.getByRole("button", { name: "Monter" })).toBeEnabled();
  await sansDefiler(hote, "salon");

  const invite = (await nouvelAppareil(browser)).page;
  await invite.setViewportSize(page.viewportSize()!);
  await invite.goto(lien);
  await monter(invite, "Invité");
  await expect(invite.getByText("En attente de Hôte du test")).toBeVisible();
  await expect(hote.getByRole("list", { name: "Joueurs" }).getByRole("listitem")).toHaveCount(2);

  // Les réglages de l'hôte arrivent chez l'invité, qui ne peut pas les changer.
  await hote.getByRole("button", { name: "Réglages de la partie" }).click();
  await hote.getByRole("radiogroup", { name: "Temps" }).getByRole("radio", { name: "Long" }).click();
  await hote.getByRole("button", { name: "OK" }).click();
  await expect(invite.getByRole("button", { name: "Réglages de la partie" })).toContainText("Temps long");
  await invite.getByRole("button", { name: "Réglages de la partie" }).click();
  await expect(invite.getByRole("radiogroup", { name: "Temps" }).getByRole("radio", { name: "Long" })).toHaveAttribute("aria-checked", "true");
  await expect(invite.getByRole("radiogroup", { name: "Temps" }).getByRole("radio", { name: "Court" })).toBeDisabled();
  await invite.getByRole("button", { name: "OK" }).click();
  await hote.getByRole("button", { name: "Monter" }).click();

  // Premier étage : les portes s'ouvrent ; l'hôte est capitaine et joue Confiance sur l'invité.
  for (const p of [hote, invite]) {
    await expect(reponses(p).first()).toBeEnabled({ timeout: 6000 });
    await sansDefiler(p, "question");
  }
  await expect(hote.getByText("Tu es capitaine.", { exact: false })).toBeVisible();
  await invite.locator("[data-joker=confiance]").click();
  await expect(invite.getByText("Le capitaine décide : Hôte du test")).toBeVisible();
  await invite.getByRole("button", { name: "Fermer" }).click();
  await hote.locator("[data-joker=confiance]").click();
  await hote.getByRole("radiogroup", { name: "Le joueur de confiance" }).getByRole("radio", { name: "Invité" }).click();
  await hote.getByRole("button", { name: "Utiliser" }).click();
  await expect(invite.getByText("Confiance : ton vote compte double.")).toBeVisible();

  // Les votes restent cachés jusqu'au verrou ; chacun voit qui a voté.
  await reponses(hote).nth(0).click();
  await expect(invite.getByRole("listitem", { name: /Hôte du test.*a voté/ })).toBeVisible();
  await expect(invite.locator(".de-pions img")).toHaveCount(0);
  await reponses(invite).nth(1).click();
  // Le vote double de l'invité l'emporte : le groupe répond B, chacun voit les votes.
  // Seulement ce qui est à l'écran : la page d'accueil du jeu, quittée, reste cachée dans le document avec sa démo qui joue.
  for (const p of [hote, invite]) {
    await expect(p.locator(".de-choix button[data-groupe]").filter({ visible: true })).toHaveText(/^B/);
    await expect(p.locator(".de-choix .de-pions img").filter({ visible: true })).toHaveCount(2);
    // Chaque vote garde sa petite figurine, avec le nom de son joueur.
    await expect(p.locator(".de-choix .de-pions .mq-sigle").filter({ visible: true, hasText: "TOI" })).toHaveCount(1);
  }
  await expect(hote.locator(".de-choix button[data-juste]").filter({ visible: true })).toHaveCount(1, { timeout: 5000 });
  await sansDefiler(hote, "révélation");

  // Ensuite : si la cabine est montée, on descend avec le gain ; sinon elle tombe. Dans les deux cas, la fin.
  const fin = hote.locator(".de-fin");
  const descendre = hote.locator(".de-descendre");
  await expect(fin.or(descendre)).toBeVisible({ timeout: 12_000 });
  if (await descendre.isVisible()) {
    await expect(descendre).toBeEnabled({ timeout: 6000 });
    await descendre.click();
    await invite.locator(".de-descendre").click();
    await expect(hote.getByText("Descendus", { exact: true })).toBeVisible({ timeout: 8000 });
  }
  for (const p of [hote, invite]) {
    await expect(p.getByRole("list", { name: "Bonnes réponses" })).toBeVisible({ timeout: 8000 });
    await sansDefiler(p, "fin");
  }
  await expect(invite.getByText("En attente de Hôte du test")).toBeVisible();
  await hote.getByRole("button", { name: "Rejouer" }).click();
  await expect(reponses(invite).first()).toBeEnabled({ timeout: 6000 });
});

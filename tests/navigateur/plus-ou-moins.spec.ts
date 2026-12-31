import { expect, type Page } from "@playwright/test";
import { mesure } from "../../src/lib/plus-ou-moins";
import { creerCompte, nouvelAppareil, ouvrirJeuAccueil, sansDefilementHorizontal, test } from "./aide";

/** Les questions du football, joueurs et transferts mêlés : le jeu en tire une au hasard. */
const QUESTIONS_FOOT = (["taille", "naissance", "selections", "buts", "prix", "transfert"] as const).map((m) => mesure(m).question);

/**
 * Plus ou moins (docs/design/plus-ou-moins/README.md) : un jeu solo en plein écran, sans compte ou avec.
 * Les catalogues sont coupés pendant les tests : le jeu tourne avec ses cartes écrites à la main.
 */

async function sansDefiler(page: Page, etape: string) {
  const l = await page.evaluate(() => ({ haut: document.documentElement.scrollHeight - innerHeight, large: document.documentElement.scrollWidth - innerWidth }));
  expect(l.haut, `${etape} : l'écran défile`).toBeLessThanOrEqual(0);
  expect(l.large, `${etape} : l'écran défile de côté`).toBeLessThanOrEqual(0);
}
/** Le PO, 23/12 : ce qu'on compare se voit sans chercher, et le Gorille passe après les cartes. */
async function questionEtCartesDAbord(page: Page) {
  // L'arrivée de la question et des cartes finie.
  await page.waitForFunction(() => document.getAnimations().every((a) => !(a.effect as KeyframeEffect | null)?.target?.matches(".pm-question, .pm-carte") || a.playState === "finished"));
  const m = await page.evaluate(() => {
    const boite = (s: string) => document.querySelector(s)!.getBoundingClientRect();
    const [q, carte, gorille] = [boite(".pm-question"), boite(".pm-carte"), boite(".pm-porteur")];
    return { taille: parseFloat(getComputedStyle(document.querySelector(".pm-question")!).fontSize), ecart: carte.top - q.bottom, carte: carte.width * carte.height, gorille: gorille.width * gorille.height };
  });
  // Une vraie question tient sur une ligne au téléphone (disposition choisie par le PO le 31/12).
  expect(m.taille, "la question est écrite trop petit").toBeGreaterThanOrEqual(15);
  expect(Math.abs(m.ecart), "la question n'est pas juste au-dessus des cartes").toBeLessThanOrEqual(24);
  expect(m.carte, "le Gorille prend plus de place qu'une carte").toBeGreaterThan(m.gorille * 2);
}
const chrono = (page: Page) => page.getByRole("timer", { name: "Temps restant" });
const kilos = async (page: Page) => Number(await page.locator(".pm-kilos b").innerText());
const fin = (page: Page) => page.getByRole("region", { name: "Résultat" });

/** Joue jusqu'à la première erreur, en touchant toujours la carte de droite ; rend les kilos affichés à la fin. */
async function jouerJusquALaFin(page: Page, pendant?: () => Promise<void>): Promise<string> {
  await expect(async () => {
    if (await fin(page).isVisible()) return;
    const plus = page.locator("[data-choix=plus]");
    // La carte peut disparaître entre-temps, remplacée par le résultat : on ne l'attend pas.
    if ((await plus.getAttribute("aria-disabled", { timeout: 1000 })) === null) {
      await plus.click({ timeout: 1000 });
      await pendant?.();
    }
    await expect(fin(page)).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 60_000, intervals: [100] });
  return (await page.locator(".pm-total b").innerText()).trim();
}

test("sans compte : la carte mène au jeu, on répond, la barre se charge, le record reste sur l'appareil", async ({ page }) => {
  test.setTimeout(90_000);
  // « Record » se mérite : il faut en avoir déjà un à battre.
  await page.addInitScript(() => localStorage.getItem("plus-ou-moins") ?? localStorage.setItem("plus-ou-moins", JSON.stringify({ record: 20 })));
  await page.goto("/jeux");
  await ouvrirJeuAccueil(page, "plus");
  await expect(page).toHaveURL(/\/jeux\/plus-ou-moins$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Plusoumoins");
  await sansDefiler(page, "accueil du jeu");
  await sansDefilementHorizontal(page, "/jeux/plus-ou-moins");
  // La démo joue toute seule.
  await expect(page.locator(".pm-legende")).toBeVisible({ timeout: 10_000 });

  await page.getByRole("button", { name: "Comment jouer" }).click();
  const aide = page.getByRole("dialog", { name: "Comment jouer" });
  await expect(aide.getByText("10 secondes par carte")).toBeVisible();
  await expect(aide.getByText("This product uses the TMDB API but is not endorsed or certified by TMDB.")).toBeVisible();
  await aide.getByRole("button", { name: "Fermer" }).click();

  // Un thème se touche, et sa partie part.
  await page.getByRole("button", { name: "Football" }).click();
  await expect(chrono(page)).toBeVisible();
  expect(QUESTIONS_FOOT).toContain((await page.locator(".pm-question").innerText()).trim());
  expect(await kilos(page)).toBe(20);
  // Les cartes sont les seuls boutons de la réponse ; et la réponse n'est nulle part.
  await expect(page.locator(".pm-toucher")).toHaveCount(2);
  await expect(page.locator(".pm-carte").nth(1).locator(".pm-val")).toHaveText("?");
  await sansDefiler(page, "partie");
  await questionEtCartesDAbord(page);

  // Les réglages arrêtent le temps et cachent les cartes.
  await page.getByRole("button", { name: "Réglages" }).click();
  await expect(page.locator(".pm-carte .pm-nom").first()).toBeHidden();
  const avant = await chrono(page).innerText();
  await page.waitForTimeout(1500);
  expect(await chrono(page).innerText()).toBe(avant);
  await page.keyboard.press("Escape");
  await expect(page.locator(".pm-carte .pm-nom").first()).toBeVisible();

  let total = await jouerJusquALaFin(page);
  // Une fois sur deux, la carte de droite est fausse dès la première carte : on recommence jusqu'à charger la barre.
  for (let i = 0; i < 12 && total === "20"; i++) {
    await page.getByRole("button", { name: "Rejouer" }).click();
    await expect(fin(page)).toBeHidden();
    total = await jouerJusquALaFin(page);
  }
  expect(Number(total)).toBeGreaterThan(20);
  await sansDefiler(page, "fin");
  await expect(fin(page).getByText("Record", { exact: true })).toBeVisible();
  await expect(fin(page).getByRole("link", { name: "Connecte-toi" })).toBeVisible();
  await expect(fin(page).locator("[data-toi]")).toContainText(`${total} kg`);

  // On revient aux thèmes, et le record reste sur l'appareil.
  await page.getByRole("button", { name: "Autre thème" }).click();
  await expect(page.getByRole("button", { name: "Cinéma" })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("plus-ou-moins")!).record)).toBe(Number(total));
});

test("avec un compte : la barre entre au classement, que les autres voient", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const pseudo = await creerCompte(page, "barre");
  await page.goto("/jeux/plus-ou-moins");
  await page.getByRole("button", { name: "Soulever" }).click();
  const total = await jouerJusquALaFin(page);
  await expect(fin(page).locator("[data-toi]")).toContainText(pseudo);
  await expect(fin(page).locator("[data-toi]")).toContainText(`${total} kg`);
  await expect(fin(page).getByRole("link", { name: "Connecte-toi" })).toBeHidden();

  const autre = (await nouvelAppareil(browser)).page;
  await autre.goto("/jeux/classements");
  await expect(autre.getByRole("region", { name: "Plus ou moins" }).getByText(pseudo)).toBeVisible();
});

test("dix secondes sans répondre : il lâche la barre", async ({ page }) => {
  await page.goto("/jeux/plus-ou-moins");
  await page.getByRole("button", { name: "Soulever" }).click();
  await expect(chrono(page)).toBeVisible();
  await expect(fin(page)).toBeVisible({ timeout: 20_000 });
  await expect(fin(page)).toContainText("Temps écoulé");
});

test("au clavier : les flèches répondent", async ({ page, isMobile }) => {
  test.skip(isMobile, "pas de clavier au téléphone");
  await page.goto("/jeux/plus-ou-moins");
  await page.getByRole("button", { name: "Soulever" }).click();
  await expect(chrono(page)).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("[data-choix=moins]")).toHaveAttribute("aria-pressed", "true");
  // La bonne carte passe au vert, qu'on l'ait touchée ou non.
  await expect(page.locator(".pm-carte[data-juste=true]")).toHaveCount(1);
});

test("réseau coupé : la carte attend, on peut répondre à nouveau", async ({ page }) => {
  await page.goto("/jeux/plus-ou-moins");
  await page.getByRole("button", { name: "Soulever" }).click();
  await expect(chrono(page)).toBeVisible();
  await page.route("**/jeux/plus-ou-moins", (r) => (r.request().method() === "POST" ? r.abort() : r.continue()));
  await page.locator("[data-choix=plus]").click();
  await expect(page.getByText("Pas de réseau. Réessaie.")).toBeVisible({ timeout: 8_000 });
  await page.unroute("**/jeux/plus-ou-moins");
  await page.locator("[data-choix=plus]").click();
  await expect(page.locator(".pm-carte").nth(1).locator(".pm-val")).not.toHaveText("?");
});

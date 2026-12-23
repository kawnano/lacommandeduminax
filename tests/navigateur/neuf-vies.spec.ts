import { expect, type Page } from "@playwright/test";
import { creerCompte, nouvelAppareil, ouvrirJeuAccueil, sansDefilementHorizontal, test } from "./aide";

/**
 * Les neuf vies (docs/design/neuf-vies/README.md) : un jeu solo en plein écran, sans compte ou avec.
 * Sans carte graphique, le processeur met un dixième de seconde par image : les parties entières se jouent donc sans dessiner la ville
 * (`sansDessin`), avec l'horloge du navigateur avancée d'un coup. Les règles et l'écran, eux, sont les vrais.
 */
async function sansDessin(page: Page) {
  await page.addInitScript(() => {
    const p = WebGL2RenderingContext.prototype;
    p.drawElements = p.drawArrays = p.drawArraysInstanced = () => {};
  });
  await page.clock.install();
  // Vingt images par seconde au lieu de soixante : les règles avancent au même pas, et Safari sans carte graphique suit.
  await page.addInitScript(() => {
    window.requestAnimationFrame = (f) => window.setTimeout(() => f(performance.now()), 50);
    window.cancelAnimationFrame = (n) => window.clearTimeout(n);
  });
}
const pret = (page: Page) => expect(page.locator(".nv-jeu[data-pret]")).toBeVisible({ timeout: 30_000 });
const grimper = (page: Page) => page.getByRole("button", { name: "Grimper", exact: true }).click();
const fin = (page: Page) => page.getByRole("dialog").filter({ has: page.getByRole("button", { name: "Regrimper" }) });

/** Saute vers la droite puis vers la gauche jusqu'à ce que la brume ait pris les trois vies ; rend les mètres. */
async function jouerJusquALaFin(page: Page): Promise<number> {
  for (let i = 0; i < 60 && !(await fin(page).isVisible()); i++) {
    const sens = i % 2 ? "ArrowLeft" : "ArrowRight";
    if (i < 6) {
      await page.keyboard.down(sens);
      await page.keyboard.down("Space");
    }
    await page.clock.runFor(i < 6 ? 900 : 8_000);
    await page.keyboard.up("Space");
    await page.keyboard.up(sens);
  }
  await expect(fin(page)).toBeVisible();
  return parseInt((await fin(page).getByRole("heading").innerText()).replace(/\s/g, ""), 10);
}
async function sansDefiler(page: Page, etape: string) {
  const l = await page.evaluate(() => ({ haut: document.documentElement.scrollHeight - innerHeight, large: document.documentElement.scrollWidth - innerWidth }));
  expect(l.haut, `${etape} : l'écran défile`).toBeLessThanOrEqual(0);
  expect(l.large, `${etape} : l'écran défile de côté`).toBeLessThanOrEqual(0);
}

test("l'affiche mène au jeu : la ville se dessine, « Comment jouer » s'ouvre", async ({ page }) => {
  // La toile garde son image, pour la relire quand on veut.
  await page.addInitScript(() => {
    const d = HTMLCanvasElement.prototype.getContext as (type: string, o?: object) => RenderingContext | null;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, o?: object) {
      return d.call(this, type, { ...o, preserveDrawingBuffer: true });
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto("/jeux");
  await ouvrirJeuAccueil(page, "neuf");
  await expect(page).toHaveURL(/\/jeux\/neuf-vies$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Les neuf vies");
  await pret(page);
  await sansDefiler(page, "accueil du jeu");
  await sansDefilementHorizontal(page, "/jeux/neuf-vies");
  // La ville est vraiment dessinée : l'image a beaucoup de couleurs, pas un aplat.
  expect(await page.locator(".nv-toile").evaluate((c: HTMLCanvasElement) => c.toDataURL("image/png").length)).toBeGreaterThan(20_000);

  await page.getByRole("button", { name: "Comment jouer" }).click();
  const aide = page.getByRole("dialog", { name: "Comment jouer" });
  await expect(aide.getByText(/Ressaute dès qu.il touche/)).toBeVisible();
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toBeHidden();
});

test("la démo grimpe toute seule et dit ce qu'elle fait", async ({ page }) => {
  await sansDessin(page);
  // Sans carte graphique (ici), l'accueil reste sur une image ; `?ville3d` garde la démo animée.
  await page.goto("/jeux/neuf-vies?ville3d");
  await page.clock.runFor(500);
  await pret(page);
  const legende = page.locator(".nv-demo .j-legende");
  for (let i = 0; i < 40 && !(await legende.isVisible()); i++) await page.clock.runFor(500);
  await expect(legende).toBeVisible();
});

test("sans compte : on grimpe, la pause arrête la brume, le record reste sur l'appareil", async ({ page }) => {
  test.setTimeout(90_000);
  await sansDessin(page);
  await page.goto("/jeux/neuf-vies");
  await page.clock.runFor(500);
  await pret(page);
  await grimper(page);
  await expect(page.getByRole("img", { name: "3 vies" })).toBeVisible();
  await expect(page.locator(".nv-conseil")).toContainText("sauter");
  await sansDefiler(page, "partie");

  await page.getByRole("button", { name: "Pause" }).click();
  const pause = page.getByRole("dialog", { name: "Pause" });
  await expect(pause).toBeVisible();
  await page.clock.runFor(120_000);
  await pause.getByRole("button", { name: "Reprendre" }).click();
  await expect(page.getByRole("img", { name: "3 vies" })).toBeVisible();
  // Les réglages mettent aussi en pause.
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.keyboard.press("Escape");
  await expect(pause).toBeVisible();
  await pause.getByRole("button", { name: "Reprendre" }).click();

  const metres = await jouerJusquALaFin(page);
  await expect(fin(page)).toContainText(metres > 0 ? "Ton premier record" : "Ton record");
  await expect(fin(page).getByRole("link", { name: "Connecte-toi" })).toBeVisible();
  await sansDefiler(page, "fin");
  if (metres > 0) expect(await page.evaluate(() => JSON.parse(localStorage.getItem("neuf-vies")!).record)).toBe(metres);

  await fin(page).getByRole("button", { name: "Regrimper" }).click();
  await expect(page.getByRole("img", { name: "3 vies" })).toBeVisible();
});

test("avec un compte : la montée entre au classement, que les autres voient", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const pseudo = await creerCompte(page, "grimpe");
  await sansDessin(page);
  // Le navigateur avance son horloge d'un coup, pas le serveur, qui vérifie que la montée tient dans le temps passé sur la page
  // (tests/unitaires/back/neuf-vies.test.ts) : l'envoi porte ici les secondes vraiment écoulées.
  const ouverture = Date.now();
  await page.route("**/jeux/neuf-vies", (route) => {
    const corps = route.request().postData()?.replace(/"duree":\d+/, `"duree":${Math.floor((Date.now() - ouverture) / 1000)}`);
    return route.continue(corps ? { postData: corps } : {});
  });
  await page.goto("/jeux/neuf-vies");
  await page.clock.runFor(500);
  await pret(page);
  await grimper(page);
  await jouerJusquALaFin(page);
  await expect(fin(page).getByRole("link", { name: "Connecte-toi" })).toBeHidden();
  await expect(fin(page).getByRole("alert")).toHaveCount(0);

  const autre = (await nouvelAppareil(browser)).page;
  await autre.goto("/jeux/classements");
  await expect(autre.getByRole("region", { name: "Les neuf vies" }).getByText(pseudo)).toBeVisible();
});

test("au doigt : les flèches et le saut sont sous les pouces, et le pouce glisse de l'une à l'autre", async ({ browser }) => {
  const contexte = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce" });
  const page = await contexte.newPage();
  await sansDessin(page);
  await page.goto("/jeux/neuf-vies");
  await page.clock.runFor(500);
  await pret(page);
  await grimper(page);
  const zone = page.locator(".nv-commandes");
  await expect(zone).toBeVisible();
  const doigt = (type: string, x: number, y = 780, id = 5) => zone.dispatchEvent(type, { pointerId: id, pointerType: "touch", clientX: x, clientY: y, bubbles: true });
  const appuyes = () => page.locator(".nv-pouce[data-appuye]").evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.r));
  await doigt("pointerdown", 50);
  expect(await appuyes()).toEqual(["p-g"]);
  await doigt("pointermove", 140);
  expect(await appuyes()).toEqual(["p-d"]);
  await doigt("pointerdown", 330, 780, 6);
  expect(await appuyes()).toEqual(["p-d", "p-saut"]);
  await doigt("pointerup", 140);
  await doigt("pointerup", 330, 780, 6);
  expect(await appuyes()).toEqual([]);
  await contexte.close();
});

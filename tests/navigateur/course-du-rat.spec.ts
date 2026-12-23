import { expect, type Page } from "@playwright/test";
import { creerCompte, nouvelAppareil, ouvrirJeuAccueil, sansDefilementHorizontal, test } from "./aide";

/**
 * La course du rat (docs/design/course-du-rat/README.md) : un jeu solo en plein écran, sans compte ou avec.
 * On ne touche à rien pendant la course : le rat finit toujours par tomber sur un obstacle de son couloir.
 */

async function sansDefiler(page: Page, etape: string) {
  const l = await page.evaluate(() => ({ haut: document.documentElement.scrollHeight - innerHeight, large: document.documentElement.scrollWidth - innerWidth }));
  expect(l.haut, `${etape} : l'écran défile`).toBeLessThanOrEqual(0);
  expect(l.large, `${etape} : l'écran défile de côté`).toBeLessThanOrEqual(0);
}

/** Lance une course et attend qu'elle finisse ; rend le magot affiché. */
async function courirJusquALaFin(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Courir" }).click();
  await expect(page.locator(".cr-pts")).toContainText("€");
  const fin = page.getByRole("dialog", { name: /factures|péage|guichet|fourgon|contrôleur/ });
  await expect(fin).toBeVisible({ timeout: 60_000 });
  return (await fin.locator(".cr-score").innerText()).trim();
}

test("sans compte : la carte mène au jeu, pause, course, record gardé sur l'appareil", async ({ page }) => {
  test.setTimeout(90_000);
  // « Record » se mérite : il faut en avoir déjà un à battre.
  await page.addInitScript(() => localStorage.getItem("course-du-rat") ?? localStorage.setItem("course-du-rat", JSON.stringify({ record: 1 })));
  await page.goto("/jeux");
  await ouvrirJeuAccueil(page, "course");
  await expect(page).toHaveURL(/\/jeux\/course-du-rat$/);
  await expect(page.getByRole("heading", { name: "La course du rat" })).toBeVisible();
  await expect(page.getByText("Fuis le fisc.")).toBeVisible();
  // Les commandes ne sont plus affichées en permanence (le PO, 19/12) : elles sont derrière le « ? ».
  await expect(page.getByText("Changer de couloir")).toBeHidden();
  await sansDefiler(page, "accueil du jeu");
  await sansDefilementHorizontal(page, "/jeux/course-du-rat");
  // La démo joue toute seule et montre les gestes.
  // La démo vit au rythme de l'affichage (50 ms de jeu au plus par image) : sa première légende arrive après environ 3 s
  // de jeu, soit 3 s sur un téléphone, mais une vingtaine dans le Safari des tests, qui dessine la 3D sans carte graphique
  // (4 images par seconde mesurées sur GitHub le 22/12).
  await expect(page.locator(".cr-demo .j-legende")).toBeVisible({ timeout: 40_000 });
  await page.getByRole("button", { name: "Comment jouer" }).click();
  const aide = page.getByRole("dialog", { name: "Comment jouer" });
  await expect(aide.getByText("Change de couloir", { exact: true })).toBeVisible();
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toBeHidden();
  await page.locator(".cr-abattre").click();
  const classement = page.getByRole("dialog", { name: "Meilleurs magots" });
  await expect(classement.getByText("Sans compte, ton score reste sur cet appareil.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(classement).toBeHidden();

  // Pause pendant le décompte, puis on reprend.
  await page.getByRole("button", { name: "Courir" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("dialog", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Comment jouer" })).toBeVisible();
  await sansDefiler(page, "pause");
  await page.getByRole("button", { name: "Reprendre" }).click();
  await expect(page.getByRole("dialog", { name: "Pause" })).toBeHidden();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Quitter" }).click();

  const magot = await courirJusquALaFin(page);
  await sansDefiler(page, "fin de course");
  await expect(page.getByText("Record", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Connecte-toi" })).toBeVisible();
  await page.getByRole("button", { name: "Quitter" }).click();
  await page.locator(".cr-abattre").click();
  await expect(page.locator(".cr-feuille .cr-rangs li.toi")).toContainText(magot);

  // Le record reste sur l'appareil.
  await page.reload();
  await page.locator(".cr-abattre").click();
  await expect(page.locator(".cr-feuille .cr-rangs li.toi")).toContainText(magot);
});

test("avec un compte : le magot entre au classement, que les autres voient", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const pseudo = await creerCompte(page, "rat");
  await page.goto("/jeux/course-du-rat");
  await page.locator(".cr-abattre").click();
  await expect(page.getByRole("dialog", { name: "Meilleurs magots" })).toBeVisible();
  await expect(page.getByText("Sans compte, ton score reste sur cet appareil.")).toBeHidden();
  await page.keyboard.press("Escape");
  const magot = await courirJusquALaFin(page);
  const fin = page.getByRole("dialog");
  await expect(fin.locator(".cr-rangs li.toi")).toContainText(pseudo);
  await expect(fin.getByRole("link", { name: "Connecte-toi" })).toBeHidden();
  await page.getByRole("button", { name: "Quitter" }).click();
  await page.locator(".cr-abattre").click();
  await expect(page.locator(".cr-feuille .cr-rangs li.toi")).toContainText(magot);

  // Un autre appareil, sans compte, voit ce magot dans les meilleurs.
  const autre = (await nouvelAppareil(browser)).page;
  await autre.setViewportSize(page.viewportSize()!);
  await autre.goto("/jeux/course-du-rat");
  await autre.locator(".cr-abattre").click();
  await expect(autre.locator(".cr-feuille .cr-rangs").getByText(pseudo)).toBeVisible();
});

test("une 3D trop lente passe en aplats sans arrêter la course", async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    // Un téléphone poussif : une image toutes les 80 ms, sous le seuil des 22 images par seconde…
    const image = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (suite) => window.setTimeout(() => image(suite), 80);
    // … mais avec une vraie carte graphique, sinon le jeu est en aplats dès le départ.
    const lire = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (nom: number) {
      return nom === 0x9246 || nom === this.RENDERER ? "Carte du test" : lire.call(this, nom);
    };
    // Rien n'est dessiné : seule la lenteur compte ici, et un ordinateur sans carte graphique y passerait la minute.
    for (const dessin of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"] as const) WebGL2RenderingContext.prototype[dessin] = () => {};
  });
  await page.goto("/jeux/course-du-rat");
  const scene = page.locator(".cr-scene");
  const rue = page.locator("canvas[data-rue3d]");
  await page.getByRole("button", { name: "Courir" }).click();
  await expect(rue).toBeVisible();
  // Retenir les écrans vus : la course peut finir avant qu'on regarde.
  await scene.evaluate((s) => {
    new MutationObserver(() => (s.dataset.vus = `${s.dataset.vus ?? ""} ${s.dataset.ecran}`)).observe(s, { attributeFilter: ["data-ecran"] });
  });
  await expect(rue).toBeHidden({ timeout: 30_000 });
  // La carte graphique rendue prévient la page juste après.
  await page.waitForTimeout(500);
  expect((await scene.getAttribute("data-vus")) ?? "").not.toContain("pause");
  await expect(scene).not.toHaveAttribute("data-ecran", "pause");
});

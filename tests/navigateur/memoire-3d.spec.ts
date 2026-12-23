import { expect as attendre, test, type Page } from "@playwright/test";
import { adresseAuHasard } from "./aide";

// La 3D partagée et la mémoire du téléphone : Safari n'accorde que quelques toiles 3D à la fois et reprend les leurs aux pages
// qui en gardent trop. Un jeu quitté rend la sienne, un jeu qui la perd la retrouve, et une image fixe ne se redessine pas sans arrêt.

// Sans carte graphique, le premier dessin d'une scène prend plusieurs secondes.
const expect = attendre.configure({ timeout: 30_000 });
test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() }, viewport: { width: 390, height: 844 } });
test.beforeEach(({}, infos) => {
  test.skip(infos.project.name !== "ordinateur", "La sonde et la taille sont posées par le test : un seul navigateur suffit.");
  test.setTimeout(120_000);
});

type Sonde = { gl: WebGL2RenderingContext; perte: WEBGL_lose_context | null; images: number; dessine: boolean };
declare global {
  interface Window {
    sonde3d: Sonde[];
  }
}

/** Note chaque contexte 3D ouvert par la page, et compte les images qu'il dessine. */
async function poserSonde(page: Page) {
  await page.addInitScript(() => {
    window.sonde3d = [];
    const connus = new Map<unknown, Sonde>();
    const ouvrir = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
      const gl = (ouvrir as (...x: unknown[]) => unknown).apply(this, a) as WebGL2RenderingContext | null;
      if (a[0] === "webgl2" && gl && !connus.has(gl)) {
        const s = { gl, perte: gl.getExtension("WEBGL_lose_context"), images: 0, dessine: false };
        connus.set(gl, s);
        window.sonde3d.push(s);
      }
      return gl;
    } as typeof ouvrir;
    const P = WebGL2RenderingContext.prototype as unknown as Record<string, (...x: unknown[]) => unknown>;
    for (const nom of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
      const dessiner = P[nom];
      P[nom] = function (this: unknown, ...a: unknown[]) {
        const s = connus.get(this);
        if (s && !s.dessine) {
          s.images++;
          s.dessine = true;
          setTimeout(() => (s.dessine = false), 0);
        }
        return dessiner.apply(this, a);
      };
    }
  });
}

/** Les contextes encore vivants d'une page quittée (cachée par Next, ou retirée). */
const gardes = (page: Page) =>
  page.evaluate(() => window.sonde3d.filter(({ gl }) => !gl.isContextLost() && !(gl.canvas as HTMLCanvasElement).checkVisibility()).map(({ gl }) => (gl.canvas as HTMLCanvasElement).className));
/** Les images dessinées jusqu'ici sur la toile du jeu, la dernière ouverte (null : perdue ou absente). */
const images = (page: Page, toile: string) =>
  page.evaluate((c) => window.sonde3d.findLast(({ gl }) => !gl.isContextLost() && (gl.canvas as HTMLCanvasElement).matches(c) && (gl.canvas as HTMLCanvasElement).checkVisibility())?.images ?? null, toile);
/** Le jeu dessine : son compteur d'images avance. */
async function dessine(page: Page, toile: string) {
  await expect.poll(() => images(page, toile), `une image de ${toile}`).toBeGreaterThan(0);
  const n = (await images(page, toile)) ?? 0;
  await expect.poll(() => images(page, toile), `${toile} dessine toujours`).toBeGreaterThan(n);
}
/** Le navigateur reprend toutes les toiles 3D, comme Safari au retour d'arrière-plan ; `rendre` : il les redonne ensuite. */
async function perdre(page: Page, rendre: boolean) {
  await page.evaluate(() => window.sonde3d.forEach((s) => !s.gl.isContextLost() && s.perte?.loseContext()));
  if (!rendre) return;
  await page.waitForTimeout(300);
  await page.evaluate(() => window.sonde3d.forEach((s) => (s.gl.canvas as HTMLCanvasElement).isConnected && s.gl.isContextLost() && s.perte?.restoreContext()));
}
/** Changer de page sans recharger, comme un lien du site. */
async function aller(page: Page, chemin: string) {
  await page.evaluate((c) => (window as unknown as { next: { router: { push(c: string): void } } }).next.router.push(c), chemin);
  await expect(page).toHaveURL(new RegExp(`${chemin.replace(/[?]/g, "\\?")}$`));
}

for (const [jeu, chemin, toile] of [
  ["La course du rat", "/jeux/course-du-rat?rue3d", "canvas[data-rue3d]"],
  ["La Lucarne", "/jeux/lucarne", ".lu-toile"],
  ["Le poids lourd", "/jeux/poids-lourd", ".pl-toile"],
  ["Le bal masqué", "/jeux/bal-masque", ".bm-toile"],
] as const)
  test(`${jeu} : la page quittée rend sa toile 3D, et la retrouve au retour`, async ({ page }) => {
    await poserSonde(page);
    await page.goto("/jeux/classements");
    for (let i = 0; i < 2; i++) {
      await aller(page, chemin);
      await expect.poll(() => images(page, toile), "le jeu dessine").toBeGreaterThan(0);
      await aller(page, "/jeux/classements");
      await expect.poll(() => gardes(page), "aucune toile 3D gardée par une page cachée").toEqual([]);
    }
  });

test("La Lucarne quittée en plein match : au retour, l'accueil du jeu et sa démo", async ({ page }) => {
  await poserSonde(page);
  await page.goto("/jeux/lucarne");
  await page.getByRole("button", { name: "Match rapide" }).click();
  const jeu = page.locator(".lu-jeu[data-ecran]").filter({ visible: true });
  await expect(jeu).toHaveAttribute("data-ecran", "match");
  await aller(page, "/jeux/classements");
  await aller(page, "/jeux/lucarne");
  await expect(jeu).toHaveAttribute("data-ecran", "accueil");
  await expect(page.getByRole("button", { name: "Jouer le tournoi" })).toBeVisible();
  await dessine(page, ".lu-toile");
});

test("La course du rat : la toile 3D reprise en pleine course met en pause, puis la rue revient", async ({ page }) => {
  await poserSonde(page);
  await page.goto("/jeux/course-du-rat?rue3d");
  await dessine(page, "canvas[data-rue3d]");
  await page.getByRole("button", { name: "Courir" }).click();
  await expect(page.locator(".cr-scene")).toHaveAttribute("data-ecran", "jeu");
  await perdre(page, true);
  await expect(page.locator(".cr-scene")).toHaveAttribute("data-ecran", "pause");
  await expect.poll(() => images(page, "canvas[data-rue3d]"), "la rue est redessinée").toBeGreaterThan(0);

  // En pause, l'image est fixe : rien ne se redessine.
  await page.waitForTimeout(1500);
  const n = (await images(page, "canvas[data-rue3d]")) ?? 0;
  await page.waitForTimeout(1500);
  expect(await images(page, "canvas[data-rue3d]")).toBe(n);
  await page.getByRole("button", { name: "Reprendre" }).click();
  await dessine(page, "canvas[data-rue3d]");
});

test("La Lucarne : la toile 3D reprise puis rendue, les joueurs reviennent", async ({ page }) => {
  await poserSonde(page);
  await page.goto("/jeux/lucarne");
  await dessine(page, ".lu-toile");
  await perdre(page, true);
  await dessine(page, ".lu-toile");
});

test("La Balance : la toile 3D reprise pour de bon, le décor en ouvre une neuve", async ({ page }) => {
  await poserSonde(page);
  await page.goto("/jouer?balance3d");
  await dessine(page, ".bp-toile");
  await perdre(page, false);
  await expect.poll(() => images(page, ".bp-toile")).toBeNull();
  await dessine(page, ".bp-toile");
});

test.describe("mouvements réduits", () => {
  test.use({ reducedMotion: "reduce" });
  test("La Balance : la démo immobile se redessine quelques fois par seconde, pas à chaque image", async ({ page }) => {
    await poserSonde(page);
    await page.goto("/jouer?balance3d");
    await dessine(page, ".bp-toile");
    await page.waitForTimeout(4000);
    const n = (await images(page, ".bp-toile")) ?? 0;
    await page.waitForTimeout(3000);
    expect(((await images(page, ".bp-toile")) ?? 0) - n).toBeLessThanOrEqual(15);
  });
});

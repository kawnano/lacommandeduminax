import { expect, type Page } from "@playwright/test";
import { ouvrirJeuAccueil, test } from "./aide";

/**
 * L'iPhone du PO, 31/12 : Plus ou moins s'affichait sans sa mise en page, et recharger ne changeait rien.
 * Si le fichier de mise en page manque ou arrive vide, le site le redemande tout seul (src/components/site/mise-en-page.ts).
 */

/** Abîme le fichier de mise en page du jeu à son adresse habituelle ; rend les adresses des demandes de secours. */
async function abimer(page: Page, comment: "coupé" | "vide", secoursRates = 0) {
  const secours: string[] = [];
  await page.route(/\/_next\/static\/.*\.css/, async (route) => {
    const adresse = route.request().url();
    const reponse = await route.fetch();
    if (!(await reponse.text()).includes(".pm-app")) return route.fulfill({ response: reponse });
    if (adresse.includes("secours=")) {
      secours.push(adresse);
      return secours.length > secoursRates ? route.fulfill({ response: reponse }) : route.abort();
    }
    return comment === "coupé" ? route.abort() : route.fulfill({ status: 200, contentType: "text/css", body: "" });
  });
  return secours;
}
// Une demande encore en route à la fin d'un test ne le fait pas échouer.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));
const misEnPage = (page: Page) => expect(page.locator(".pm-app[data-phase]")).toHaveCSS("position", "fixed", { timeout: 15_000 });

for (const comment of ["coupé", "vide"] as const)
  test(`fichier de mise en page ${comment} : l'écran du jeu se répare tout seul`, async ({ page }) => {
    const erreurs: string[] = [];
    page.on("pageerror", (e) => erreurs.push(e.message));
    const secours = await abimer(page, comment);
    await page.goto("/jeux/plus-ou-moins");
    await misEnPage(page);
    // Recharger garde le même fichier abîmé : la réparation recommence.
    await page.reload();
    await misEnPage(page);
    expect(secours).toHaveLength(2);
    expect(erreurs).toEqual([]);
  });

test("en venant de la page Jeux, et même si le premier secours échoue", async ({ page }) => {
  const secours = await abimer(page, "coupé", 1);
  await page.goto("/jeux");
  await ouvrirJeuAccueil(page, "plus");
  await misEnPage(page);
  expect(secours).toHaveLength(2);
});

test("quand tout arrive bien, rien n'est redemandé", async ({ page }) => {
  let secours = 0;
  page.on("request", (r) => void (r.url().includes("secours=") && secours++));
  await page.goto("/jeux/plus-ou-moins");
  await misEnPage(page);
  await page.waitForTimeout(4500);
  expect(secours).toBe(0);
});

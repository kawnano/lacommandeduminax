import { expect, type Page } from "@playwright/test";
import { adresseAuHasard, pageAdmin, PAGES_CONNECTEES, PAGES_PUBLIQUES, test } from "./aide";

// Le PO (18/12) : « aucun bouton ne soit juste un texte souligné ». Tout ce qui se touche a une forme
// (pilule, rond, ligne, case) : docs/design/comptoir/README.md, « Les boutons ».

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

/** Les éléments cliquables visibles dont le texte est souligné. */
async function soulignes(page: Page, chemin: string): Promise<string[]> {
  await page.goto(chemin);
  await page.waitForLoadState("networkidle");
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("a[href], button, summary, [role=button]")]
      .filter((el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).textDecorationLine.includes("underline"))
      .map((el) => `${el.tagName.toLowerCase()} « ${(el.innerText || el.getAttribute("aria-label") || "").trim()} »`),
  );
}

test("aucun bouton ni lien n'est un simple texte souligné, sans compte", async ({ page }) => {
  for (const chemin of PAGES_PUBLIQUES) expect(await soulignes(page, chemin), chemin).toEqual([]);
});

test("aucun bouton ni lien n'est un simple texte souligné, connecté (admin)", async ({ browser }) => {
  const { contexte, page } = await pageAdmin(browser);
  for (const chemin of [...PAGES_CONNECTEES, "/admin", "/contrat/ecrire", "/contrat/pile"]) expect(await soulignes(page, chemin), chemin).toEqual([]);
  await contexte.close();
});

import { expect, test, type Page, type Request } from "@playwright/test";
import { adresseAuHasard, creerCompte } from "./aide";

/**
 * Temps passé sur le site (src/components/site/TempsPasse.tsx) : rien au chargement, un petit envoi par minute
 * pour un compte, page visible seulement ; un visiteur sans compte n'envoie qu'une fois. L'horloge de la page est avancée à la main.
 */

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

function envois(page: Page): Request[] {
  const liste: Request[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/temps")) liste.push(r);
  });
  return liste;
}

test("un compte envoie son temps une fois par minute, rien au chargement", async ({ page, context }) => {
  await page.clock.install();
  await creerCompte(page, "temps");
  // L'inscription recharge la page : en la quittant, elle envoie le temps passé sur le formulaire (pagehide), ce que
  // Safari montre au test. On regarde donc un chargement tout neuf, dans un autre onglet du même compte.
  await page.close();
  page = await context.newPage();
  const liste = envois(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(liste, "rien au chargement").toHaveLength(0);

  // Un geste (Safari sur téléphone ne connaît pas la molette) : la page compte le temps.
  await page.keyboard.press("Shift");
  const reponse = page.waitForResponse((r) => r.url().endsWith("/api/temps"));
  await page.clock.fastForward(61_000);
  expect(await (await reponse).json()).toEqual({ suivre: true });
  const corps = liste[0].postDataJSON() as { zones: Record<string, number> };
  expect(Object.keys(corps.zones)).toContain("accueil");
  expect(Object.values(corps.zones).reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(55);
});

test("un visiteur sans compte n'envoie qu'une fois, puis plus rien", async ({ page }) => {
  await page.clock.install();
  const liste = envois(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const reponse = page.waitForResponse((r) => r.url().endsWith("/api/temps"));
  await page.clock.fastForward(61_000);
  expect(await (await reponse).json()).toEqual({ suivre: false });
  await page.clock.fastForward(61_000);
  await page.clock.fastForward(61_000);
  await page.waitForTimeout(300);
  expect(liste).toHaveLength(1);
});

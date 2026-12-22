import { expect, test, type Browser, type Page } from "@playwright/test";
import type { Presence } from "../../src/lib/presence";
import { creerCompte, nouvelAppareil } from "./aide";

// DIAGNOSTIC TEMPORAIRE : ce que montre chaque page ouverte quand un test échoue.
test.afterEach(async ({ browser }, info) => {
  if (info.status === info.expectedStatus) return;
  info.setTimeout(info.timeout + 30_000);
  for (const ctx of browser.contexts())
    for (const p of ctx.pages()) {
      const texte = await Promise.race([p.locator("body").innerText().catch((e: unknown) => String(e)), new Promise<string>((r) => setTimeout(() => r("(pas de réponse)"), 5000))]);
      console.log(`DIAG ${p.url()} : ${texte.replace(/\s+/g, " ").slice(0, 400)}`);
    }
});

/**
 * Les parties en cours (docs/design/parties-en-cours/README.md) : un membre ouvre un salon, ses amis le voient dans le carrousel de
 * l'accueil et dans Jeux, et y entrent en touchant l'affiche. D'autres tests ouvrent des salons en même temps : chaque test ne regarde que le sien.
 */
async function membre(browser: Browser, page: Page, prefixe: string) {
  const appareil = (await nouvelAppareil(browser)).page;
  await appareil.setViewportSize(page.viewportSize()!);
  return { page: appareil, pseudo: await creerCompte(appareil, prefixe) };
}

/** Ouvre un salon depuis l'accueil du jeu et y entre ; rend son code. */
async function ouvrirSalon(page: Page, jeu: string, bouton: string | RegExp) {
  await page.goto(jeu);
  await page.getByRole("button", { name: bouton }).click();
  await expect(page).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
  await expect(page.getByRole("list", { name: "Joueurs" })).toBeVisible();
  return page.url().slice(-4);
}

/** Cet écran ne voit que les parties données (celles des autres tests ne prennent pas les places du carrousel). */
async function neVoirQue(page: Page, codes: string[]) {
  await page.route("**/api/presence*", async (route) => {
    const r = await route.fetch();
    const p = (await r.json()) as Presence;
    await route.fulfill({ json: { ...p, parties: p.parties.filter((x) => codes.includes(x.code)) } });
  });
}

test("une partie s'ouvre : elle arrive sur l'accueil de ses amis, et un toucher y fait entrer", async ({ browser, page }) => {
  test.setTimeout(90_000);
  const hote = await membre(browser, page, "hote");
  const ami = await membre(browser, page, "ami");
  const codes: string[] = [];
  await neVoirQue(ami.page, codes);
  await ami.page.goto("/");
  await expect(ami.page.locator(".carrousel-jeux")).toBeVisible();

  const code = await ouvrirSalon(hote.page, "/jouer/etage", /cabine|salon/i);
  codes.push(code);
  const affiche = ami.page.locator(`.carrousel-jeux [data-partie=${code}]`);
  await expect(affiche).toHaveCount(1, { timeout: 20_000 });
  await expect(affiche).toHaveAccessibleName(`Rejoindre Dernier étage, On attend, 1 sur 8, avec ${hote.pseudo}`);
  // Le carrousel tourne vers elle tout seul.
  await expect(ami.page.locator(`li[data-centre] [data-partie=${code}]`)).toHaveCount(1);
  await affiche.click();
  await expect(ami.page).toHaveURL(new RegExp(`/jouer/${code}$`));
  await expect(hote.page.getByRole("list", { name: "Joueurs" }).getByText(ami.pseudo)).toBeVisible();

  // Un visiteur ne voit pas qui joue.
  const visiteur = (await nouvelAppareil(browser)).page;
  await visiteur.goto("/");
  await expect(visiteur.locator(".carrousel-jeux")).toBeVisible();
  await expect(visiteur.locator("[data-partie]")).toHaveCount(0);
  expect(await (await visiteur.request.get("/api/presence")).json()).toEqual({ enLigne: [], parties: [], defis: [] });
});

test("« Sur l'accueil : Cachée » : la partie ne s'affiche plus, on y entre toujours avec le code", async ({ browser, page }) => {
  test.setTimeout(90_000);
  const hote = await membre(browser, page, "discret");
  const ami = await membre(browser, page, "curieux");
  const code = await ouvrirSalon(hote.page, "/jouer/etage", /cabine|salon/i);
  await neVoirQue(ami.page, [code]);
  await ami.page.goto("/jeux");
  const affiche = ami.page.locator(`.grille-jeux [data-partie=${code}]`);
  await expect(affiche).toContainText("Rejoindre", { timeout: 20_000 });

  const reglage = hote.page.getByRole("radiogroup", { name: "Sur l'accueil" });
  await hote.page.getByRole("button", { name: "Réglages de la partie" }).click();
  await expect(reglage.getByRole("radio", { name: "Visible" })).toHaveAttribute("aria-checked", "true");
  await reglage.getByRole("radio", { name: "Cachée" }).click();
  await hote.page.getByRole("button", { name: "OK" }).click();
  await expect(affiche).toContainText("Terminée", { timeout: 20_000 });
  await expect(affiche).not.toHaveAttribute("href");
  // Le choix est gardé.
  await hote.page.getByRole("button", { name: "Réglages de la partie" }).click();
  await expect(reglage.getByRole("radio", { name: "Cachée" })).toHaveAttribute("aria-checked", "true");

  await ami.page.goto(`/jouer/${code}`);
  await expect(ami.page.getByRole("list", { name: "Joueurs" }).getByText(hote.pseudo)).toBeVisible();
});

test("un duel lancé ne se rejoint pas : les deux têtes sont sur l'affiche du nain", async ({ browser, page }) => {
  test.setTimeout(90_000);
  const [a, b, c] = [await membre(browser, page, "duela"), await membre(browser, page, "duelb"), await membre(browser, page, "temoin")];
  const code = await ouvrirSalon(a.page, "/jouer/nain", "Créer un salon");
  await b.page.goto(`/jouer/${code}`);
  await a.page.getByRole("button", { name: "Lancer la partie" }).click();
  await expect(a.page.getByRole("list", { name: "Question 1 sur 5" })).toBeVisible();
  await neVoirQue(c.page, [code]);
  await c.page.goto("/jeux");
  const affiche = c.page.locator(".grille-jeux [data-jeu=nain]:not([data-partie])");
  await expect(affiche).toContainText("En duel", { timeout: 20_000 });
  await expect(affiche).toContainText(a.pseudo);
  await expect(affiche.locator(".cp-la img")).toHaveCount(2);
  await expect(affiche).toHaveAttribute("href", "/jouer/nain");
});

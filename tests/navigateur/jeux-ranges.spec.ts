import { expect, type Page } from "@playwright/test";
import postgres from "postgres";
import { adresseAuHasard, creerCompte, nouvelAppareil, sansDefilementHorizontal, test } from "./aide";

/** Les rangements de la page Jeux (docs/design/jeux-ranges/README.md) : favoris, récents, familles, sur une seule grille. */
test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

const sql = postgres(process.env.DATABASE_URL!, { max: 1, idle_timeout: 2, onnotice: () => {} });

// Les jeux seulement : un membre voit en plus les parties que d'autres tests ouvrent en même temps.
const jeux = (page: Page) => page.locator(".grille-jeux > .place-jeu");
const montres = (page: Page) => jeux(page).evaluateAll((l) => l.map((li) => (li as HTMLElement).dataset.place));
const ranger = (page: Page, nom: string) => page.getByRole("group", { name: "Ranger les jeux" }).getByRole("button", { name: nom, exact: true });
const etoile = (page: Page, jeu: string) => page.getByRole("button", { name: `${jeu} en favori` });

test("un toucher ne garde que les jeux d'un rangement, un second les remontre tous", async ({ page }) => {
  await page.goto("/jeux");
  await expect(jeux(page)).toHaveCount(12);
  await expect(ranger(page, "Tous")).toHaveAttribute("aria-pressed", "true");
  await ranger(page, "Quiz").click();
  await expect.poll(() => montres(page)).toEqual(["plus", "etage", "nain"]);
  await expect(ranger(page, "Quiz")).toHaveAttribute("aria-pressed", "true");
  await ranger(page, "Tranquille").click();
  await expect.poll(() => montres(page)).toEqual(["tour", "tierlist"]);
  await ranger(page, "Tranquille").click();
  await expect(jeux(page)).toHaveCount(12);
  await sansDefilementHorizontal(page, "/jeux, rangements");
});

test("sans compte : les favoris restent sur l'appareil, puis passent au compte créé", async ({ page, browser }) => {
  test.setTimeout(60_000);
  await page.goto("/jeux");
  await ranger(page, "Favoris").click();
  await expect(page.getByText("Touche l'étoile d'un jeu")).toBeVisible();
  await ranger(page, "Récents").click();
  await expect(page.getByText("Rien de joué encore")).toBeVisible();
  await ranger(page, "Tous").click();
  await etoile(page, "La lucarne").click();
  await expect(etoile(page, "La lucarne")).toHaveAttribute("aria-pressed", "true");
  // L'étoile n'ouvre pas le jeu.
  await expect(page).toHaveURL(/\/jeux$/);
  await page.reload();
  await expect(etoile(page, "La lucarne")).toHaveAttribute("aria-pressed", "true");

  const pseudo = await creerCompte(page, "etoile");
  await page.goto("/jeux");
  await expect(etoile(page, "La lucarne")).toHaveAttribute("aria-pressed", "true");
  const gardes = () => sql`select jeu from jeu_favori f join compte c on c.id = f.compte_id where c.identifiant = ${pseudo}`.then((l) => l.map((x) => x.jeu));
  await expect.poll(gardes).toEqual(["lucarne"]);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("minax:favoris"))).toBeNull();
  // Un autre appareil sans compte n'en voit rien.
  const autre = (await nouvelAppareil(browser)).page;
  await autre.goto("/jeux");
  await expect(etoile(autre, "La lucarne")).toHaveAttribute("aria-pressed", "false");
});

test("Favoris : une étoile retirée laisse l'affiche en place jusqu'à la prochaine ouverture", async ({ page }) => {
  await creerCompte(page, "favori");
  await page.goto("/jeux");
  const envoyee = () => page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/jeux"));
  for (const jeu of ["La file", "La course du rat"]) await Promise.all([envoyee(), etoile(page, jeu).click()]);
  await page.reload();
  await ranger(page, "Favoris").click();
  await expect.poll(() => montres(page)).toEqual(["course", "file"]);
  await Promise.all([envoyee(), etoile(page, "La course du rat").click()]);
  await expect(etoile(page, "La course du rat")).toHaveAttribute("aria-pressed", "false");
  expect(await montres(page)).toEqual(["course", "file"]);
  await ranger(page, "Tous").click();
  await ranger(page, "Favoris").click();
  await expect.poll(() => montres(page)).toEqual(["file"]);
});

test("une étoile que le serveur n'a pas gardée revient comme avant", async ({ page }) => {
  await creerCompte(page, "coupure");
  await page.goto("/jeux");
  await expect(etoile(page, "La file")).toBeVisible();
  await page.route("**/jeux", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await etoile(page, "La file").click();
  await expect(etoile(page, "La file")).toHaveAttribute("aria-pressed", "false");
});

test("Récents : le dernier joué d'abord, avec quand, et à jour au retour sur la page", async ({ page }) => {
  const pseudo = await creerCompte(page, "recent");
  const [{ id }] = await sql`select id from compte where identifiant = ${pseudo}`;
  const jouer = async (jeu: string, minutes: number) => {
    const fin = new Date(Date.now() - minutes * 60_000);
    const [p] = await sql`insert into partie (jeu, debut_le, fin_le, duree, resultat) values (${jeu}, ${new Date(fin.getTime() - 60_000)}, ${fin}, 60, '{}') returning id`;
    await sql`insert into partie_joueur (partie_id, place, compte_id, nom, score) values (${p.id}, 0, ${id}, 'x', 1)`;
  };
  await jouer("nain", 90);
  await jouer("course", 40);
  await page.goto("/jeux");
  await ranger(page, "Récents").click();
  await expect.poll(() => montres(page)).toEqual(["course", "nain"]);
  await expect(jeux(page).first()).toContainText("Il y a 40 min");
  await expect(jeux(page).last()).toContainText("Il y a 1 h");

  // La page quittée puis retrouvée, sans la recharger.
  const menu = page.getByRole("navigation", { name: "Navigation principale" });
  await menu.getByRole("link", { name: "Accueil" }).click();
  await expect(page.locator(".carrousel-jeux")).toBeVisible();
  await jouer("file", 0);
  await menu.getByRole("link", { name: "Jeux" }).click();
  await expect(jeux(page).first()).toBeVisible();
  if ((await ranger(page, "Récents").getAttribute("aria-pressed")) !== "true") await ranger(page, "Récents").click();
  await expect.poll(() => montres(page)).toEqual(["file", "course", "nain"]);
});

test("très grand écran : ranger ne fait pas bouger la page", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/jeux");
  await expect(jeux(page)).toHaveCount(12);
  const haut = () => page.getByRole("group", { name: "Ranger les jeux" }).evaluate((e) => Math.round(e.getBoundingClientRect().top));
  const avant = await haut();
  await ranger(page, "Tranquille").click();
  await expect(jeux(page)).toHaveCount(2);
  expect(await haut()).toBe(avant);
});

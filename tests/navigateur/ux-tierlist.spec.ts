import { expect, type Locator, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, MOT_DE_PASSE, nouvelAppareil, pseudoNeuf, test } from "./aide";

/** Tierlist : les défauts d'interface trouvés le 23/12 (rien de couvert, rien de coupé, rien de perdu). */

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
test.describe.configure({ timeout: 60_000 });

const PETIT = { width: 320, height: 568 };
const TELEPHONE = { width: 390, height: 664 };
const COUCHE = { width: 844, height: 390 };
const ORDINATEUR = { width: 1366, height: 768 };

const enMain = (page: Page) => page.locator(".tl-carte b");
const avancement = (page: Page) => page.locator(".avance span");
const surLigne = (page: Page, n: number) => page.locator(`.tl-rang[data-n="${n}"] [data-carte]`);

/** Une tierlist de mots, avec ou sans compte. Rend son adresse, prête à classer. */
async function creerMots(page: Page, titre: string, mots: string[]): Promise<string> {
  await page.goto("/tierlist/creer");
  await page.getByRole("radio", { name: /Vierge/ }).click();
  await page.getByLabel("Titre").fill(titre);
  await page.getByRole("button", { name: "Mots" }).click();
  const champ = page.getByRole("textbox", { name: "Un mot à classer" });
  for (const m of mots) {
    await champ.fill(m);
    await champ.press("Enter");
    await expect(champ).toHaveValue("");
  }
  return publier(page, mots.length);
}

/** Les neuf membres. */
async function creerJungle(page: Page, titre: string): Promise<string> {
  await page.goto("/tierlist/creer");
  await page.getByLabel("Titre").fill(titre);
  return publier(page, 9);
}

async function publier(page: Page, nb: number): Promise<string> {
  await page.getByRole("button", { name: `Publier ${nb} cartes` }).click();
  await expect(page).toHaveURL(/\/tierlist\/[0-9a-f-]{36}\?jouer=1$/);
  return new URL(page.url()).pathname;
}

async function classer(page: Page, lignes: number[]) {
  for (const n of lignes) await page.locator(`[data-ligne="${n}"]`).click();
}

/** Deux éléments ne se marchent pas dessus. */
async function separes(a: Locator, b: Locator, quoi: string) {
  const [p, q] = [(await a.boundingBox())!, (await b.boundingBox())!];
  const communs = p.x < q.x + q.width - 1 && q.x < p.x + p.width - 1 && p.y < q.y + q.height - 1 && q.y < p.y + p.height - 1;
  expect(communs, quoi).toBe(false);
}

/** Touché n'importe où sur sa largeur, c'est bien lui qui répond. */
const repondPartout = (e: Element) => {
  const r = e.getBoundingClientRect();
  return [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95].every((k) => {
    const d = document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2);
    return d === e || e.contains(d);
  });
};

/** La plus petite taille de texte de ces éléments, en pixels. */
const plusPetit = (l: Locator) => l.evaluateAll((es) => Math.min(...es.map((e) => parseFloat(getComputedStyle(e).fontSize))));

test("modifier les cartes : rien sur « Enregistrer », Échap ferme et rend la main au bouton", async ({ page }) => {
  await page.setViewportSize(TELEPHONE);
  await creerJungle(page, "La feuille des cartes");
  const ouvrir = page.getByRole("button", { name: "Modifier les cartes" });
  await ouvrir.click();
  const feuille = page.getByRole("dialog", { name: "Les cartes" });
  await feuille.getByRole("button", { name: /^Enlever/ }).first().click();
  const enregistrer = feuille.getByRole("button", { name: "Enregistrer 8 cartes" });
  for (const taille of [TELEPHONE, PETIT, COUCHE]) {
    await page.setViewportSize(taille);
    // À mi-course : c'est là que les têtes passaient dessus.
    for (const haut of [0, 60, 120]) {
      await feuille.evaluate((e, y) => e.scrollTo(0, y), haut);
      expect(await enregistrer.evaluate(repondPartout), `« Enregistrer » à ${taille.width} px, feuille descendue de ${haut}`).toBe(true);
    }
  }
  expect(await plusPetit(feuille.locator(".tl-membres b"))).toBeGreaterThanOrEqual(11);

  // Au clavier : le focus reste dans la feuille.
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !document.activeElement || document.activeElement === document.body || !!document.activeElement.closest(".tl-feuille"))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(feuille).toHaveCount(0);
  await expect(ouvrir).toBeFocused();
});

test("façon de jouer : les flèches du clavier changent le choix", async ({ page }) => {
  await page.goto(await creerMots(page, "Au clavier", ["Un", "Deux", "Trois", "Quatre"]));
  const classique = page.getByRole("radio", { name: /Classique/ });
  const aveugle = page.getByRole("radio", { name: /À l'aveugle/ });
  await classique.focus();
  await page.keyboard.press("ArrowDown");
  await expect(aveugle).toBeChecked();
  await expect(aveugle).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(classique).toBeChecked();
  await page.keyboard.press("ArrowUp");
  await expect(aveugle).toBeChecked();
});

test("sept cartes sur une ligne restent sur un seul rang, à toutes les largeurs d'ordinateur", async ({ page }) => {
  await page.setViewportSize(ORDINATEUR);
  await creerJungle(page, "Tous en haut");
  await classer(page, [0, 0, 0, 0, 0, 0, 0]);
  for (const width of [1280, 1340, 1366, 1373, 1440]) {
    await page.setViewportSize({ width, height: 768 });
    await expect.poll(() => surLigne(page, 0).evaluateAll((es) => new Set(es.map((e) => Math.round(e.getBoundingClientRect().top))).size), { message: `à ${width} px` }).toBe(1);
  }
});

const TITRE_LONG = "Les meilleurs goûters de tous les temps, de la maternelle au quatre-heures";

test("titre et mots longs : rien de coupé, rien sous 11 px, au petit téléphone comme couché", async ({ page }) => {
  await creerMots(page, TITRE_LONG, ["Barre de céréales aux noisettes", "Chocolatine", "Pain au chocolat", "Tartine beurrée"]);
  const mots = page.locator(".tl-jeu .tl-mot>span");
  await classer(page, [0, 0, 1]);
  for (const taille of [PETIT, TELEPHONE, COUCHE]) {
    await page.setViewportSize(taille);
    expect(await plusPetit(mots), `mots à ${taille.width} px`).toBeGreaterThanOrEqual(11);
  }
  await classer(page, [2]);
  const titre = page.getByRole("heading", { name: "Ta tierlist" });
  await expect(titre).toBeVisible();
  for (const taille of [PETIT, TELEPHONE, COUCHE]) {
    await page.setViewportSize(taille);
    await separes(titre, page.locator(".tl-haut-jeu"), `titre et boutons du haut à ${taille.width} px`);
    await separes(page.locator(".tl-actions"), page.locator(".tl-perchoir"), `actions et haut du cadre à ${taille.width} px`);
    const sousTitre = page.locator(".tl-entete-fini p");
    const [colonne, texte] = [(await page.locator(".tl-cote").boundingBox())!, (await sousTitre.boundingBox())!];
    expect(texte.x, `titre à ${taille.width} px`).toBeGreaterThanOrEqual(colonne.x - 1);
    expect(texte.x + texte.width).toBeLessThanOrEqual(colonne.x + colonne.width + 1);
    expect(await page.locator(".tl-plein").evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
  }
});

test("créer : le bouton ne couvre pas l'ardoise, les noms se lisent", async ({ page }) => {
  for (const taille of [PETIT, COUCHE, { width: 820, height: 1180 }]) {
    await page.setViewportSize(taille);
    await page.goto("/tierlist/creer");
    const noms = page.locator(".tl-membres b");
    expect(await noms.evaluateAll((es) => es.filter((e) => e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent)), `noms coupés à ${taille.width} px`).toEqual([]);
    await separes(page.getByRole("button", { name: "Ajoute un titre" }), page.locator(".tl-brouillon"), `bouton et ardoise à ${taille.width} px`);
    expect(await plusPetit(noms)).toBeGreaterThanOrEqual(11);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("quitter en cours de classement : on reprend où on en était, même après avoir rechargé", async ({ page }) => {
  await page.setViewportSize(TELEPHONE);
  const chemin = await creerJungle(page, "À reprendre");
  await classer(page, [0, 1, 1, 2]);
  const suivante = await enMain(page).textContent();
  await page.getByRole("button", { name: "Quitter" }).click();
  const reprendre = page.getByRole("button", { name: "Reprendre, 4 sur 9" });
  await expect(reprendre).toBeInViewport({ ratio: 1 });
  await reprendre.click();
  await expect(avancement(page)).toHaveText("4 / 9");
  await expect(enMain(page)).toHaveText(suivante!);
  await expect(surLigne(page, 1)).toHaveCount(2);
  // Annuler marche encore.
  await page.getByRole("button", { name: "Annuler la dernière" }).click();
  await expect(avancement(page)).toHaveText("3 / 9");

  // Rechargée en plein jeu, puis ouverte plus tard par son adresse.
  await page.goto(chemin);
  await expect(page.getByRole("button", { name: "Reprendre, 3 sur 9" })).toBeVisible();
  await page.goto(`${chemin}?jouer=1`);
  await expect(avancement(page)).toHaveText("3 / 9");

  // Recommencer repart de zéro, avec le choix de la façon de jouer.
  await page.getByRole("button", { name: "Quitter" }).click();
  await page.getByRole("button", { name: "Recommencer" }).click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(avancement(page)).toHaveText("0 / 9");

  // Une fois finie, il n'y a plus rien à reprendre ; refaire et quitter redonne la tierlist finie, et ce qui était commencé.
  await classer(page, [0, 1, 2, 3, 4, 0, 1, 2, 3]);
  await page.goto(chemin);
  await expect(page.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();
  await page.getByRole("button", { name: "Refaire" }).click();
  await classer(page, [4, 4]);
  await page.getByRole("button", { name: "Quitter" }).click();
  await expect(page.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();
  await expect(surLigne(page, 4)).toHaveCount(1);
  await page.getByRole("button", { name: "Reprendre, 2 sur 9" }).click();
  await expect(surLigne(page, 4)).toHaveCount(2);
});

test("passer une carte : elle revient à la fin, et reste à poser si on la laisse", async ({ page }) => {
  await creerMots(page, "Les passées", ["Un", "Deux", "Trois", "Quatre"]);
  const mot = page.locator(".tl-carte .tl-mot");
  const passer = page.locator(".tl-passer");
  await expect(mot).toHaveText("Un");
  await passer.click();
  await expect(mot).toHaveText("Deux");
  await expect(avancement(page)).toHaveText("0 / 4");
  // Annuler la ramène tout de suite.
  await page.getByRole("button", { name: "Annuler la dernière" }).click();
  await expect(mot).toHaveText("Un");
  await passer.click();
  await classer(page, [0, 1, 2]);
  await expect(mot).toHaveText("Un");
  await expect(avancement(page)).toHaveText("3 / 4");
  // Laissée pour de bon : la tierlist est finie, et la carte attend sur le cadre.
  await page.getByRole("button", { name: "Laisser de côté" }).click();
  await expect(page.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();
  await page.getByRole("button", { name: "Un, à poser" }).click();
  await classer(page, [3]);
  await expect(surLigne(page, 3)).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Un, à poser" })).toHaveCount(0);
  await page.reload();
  await expect(surLigne(page, 3)).toHaveCount(1);
});

test("classée sans compte, puis inscription : elle est retrouvée et s'enregistre", async ({ browser }) => {
  const { page } = await nouvelAppareil(browser);
  const chemin = await creerMots(page, "Avant le compte", ["Un", "Deux", "Trois", "Quatre"]);
  await classer(page, [0, 2, 2, 4]);
  await page.getByRole("link", { name: "Créer un compte pour comparer" }).click();
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudoNeuf("garde"));
  const motDePasse = page.getByLabel("Mot de passe").filter({ visible: true });
  await expect(async () => {
    const bouton = page.getByRole("button", { name: "Mot de passe à la place" });
    if (await bouton.isVisible()) await bouton.click({ timeout: 1000 });
    await expect(motDePasse).toBeVisible({ timeout: 1000 });
  }).toPass();
  await motDePasse.fill(MOT_DE_PASSE);
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await page.waitForURL((u) => u.pathname === chemin);
  await expect(page.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();
  await expect(surLigne(page, 2)).toHaveCount(2);
  const enregistrer = page.getByRole("button", { name: "Enregistrer ma tierlist" });
  await enregistrer.click();
  await expect(enregistrer).toHaveCount(0);
  // Elle est dans le compte, plus seulement sur l'appareil.
  await page.evaluate(() => localStorage.clear());
  await page.goto(chemin);
  await expect(page.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();
  await expect(surLigne(page, 2)).toHaveCount(2);
  await expect(enregistrer).toHaveCount(0);
});

test("comparer au téléphone et statistiques : les noms entiers, le chiffre jamais couvert, pas de trou", async ({ browser }) => {
  test.slow();
  const { page: a } = await nouvelAppareil(browser);
  await creerCompte(a, "sta");
  const chemin = await creerJungle(a, "Pour les statistiques");
  // Deux en haut et trois en bas : les records montrent plusieurs figurines côte à côte.
  await classer(a, [0, 0, 1, 2, 3, 3, 4, 4, 4]);
  await expect(a.getByRole("heading", { name: "Ta tierlist" })).toBeVisible();
  const { page: b } = await nouvelAppareil(browser);
  await creerCompte(b, "stb");
  await b.goto(chemin);
  await b.getByRole("button", { name: "Faire la mienne" }).click();
  await b.getByRole("button", { name: "Commencer" }).click();
  await classer(b, [0, 0, 1, 2, 3, 3, 4, 4, 4]);
  await b.setViewportSize(TELEPHONE);
  await b.getByRole("button", { name: "Comparer" }).click();
  const nom = b.locator(".tl-personne>span:last-child").first();
  await nom.evaluate((e) => (e.textContent = "Capitaine"));
  expect(await nom.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);

  for (const taille of [PETIT, TELEPHONE, { width: 820, height: 1180 }, ORDINATEUR]) {
    await b.setViewportSize(taille);
    await b.goto("/tierlist/statistiques");
    const records = b.locator(".tl-record");
    await expect(records.first()).toBeVisible();
    for (const r of await records.all()) {
      const nb = r.locator(".tl-record-nb");
      await nb.scrollIntoViewIfNeeded();
      expect(await nb.evaluate((e) => {
        const c = e.getBoundingClientRect();
        return [...e.parentElement!.querySelectorAll("img")].every((i) => i.getBoundingClientRect().left >= c.right - 8);
      }), `chiffre libre à ${taille.width} px`).toBe(true);
    }
    // La dernière carte finit au bord : pas de moitié de rangée vide.
    const bords = await b.locator(".tl-records").evaluate((e) => [e.getBoundingClientRect().right, [...e.querySelectorAll(".tl-record")].at(-1)!.getBoundingClientRect().right]);
    expect(Math.abs(bords[0] - bords[1]), `dernière carte à ${taille.width} px`).toBeLessThanOrEqual(1);
    expect(await plusPetit(b.locator(".tl-chacun-rang i"))).toBeGreaterThanOrEqual(11);
  }
});

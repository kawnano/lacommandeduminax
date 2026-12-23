import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, ouvrirPorte } from "./aide";

// Next garde les pages quittées dans le document, cachées (`display: none`). Une règle de style
// « s'il y a un questionnaire / un récap / les awards sur la page » restait donc vraie sur la page suivante :
// menu du bas disparu, en-tête resté compact, fond sombre ou jaune resté (PR 70 et 71).
// Chaque page doit avoir exactement le même aspect qu'on y arrive directement ou après les questions et le récap.

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

type Aspect = { fond: string; hautEnTete: number; menuDuBas: boolean; margeBas: string };

async function aspect(page: Page): Promise<Aspect> {
  await expect(page.locator("main").last()).toBeVisible();
  // Le haut du site arrive en différé (le compte) : on mesure une fois qu'il est en place.
  await expect(page.getByRole("banner").getByRole("link", { name: /ouvrir le Bazar/ })).toBeVisible();
  // Les transitions de couleur ont le temps de finir.
  await page.waitForTimeout(400);
  return page.evaluate(() => {
    const visibles = [...document.querySelectorAll<HTMLElement>("main")].filter((m) => m.getBoundingClientRect().height > 0);
    const main = visibles.at(-1)!;
    const haut = document.querySelector<HTMLElement>(".haut");
    const barre = document.querySelector<HTMLElement>("nav.barre.fixe");
    return {
      fond: getComputedStyle(document.body).backgroundColor,
      hautEnTete: Math.round(haut?.getBoundingClientRect().height ?? 0),
      menuDuBas: Boolean(barre && barre.getBoundingClientRect().height > 0 && getComputedStyle(barre).display !== "none"),
      margeBas: getComputedStyle(main).paddingBottom,
    };
  });
}

const menu = (page: Page) => page.getByRole("navigation", { name: "Navigation principale" }).filter({ visible: true });

test("après les questions et le récap, chaque page retrouve son aspect (menu, en-tête, fond)", async ({ page, isMobile }) => {
  await creerCompte(page, "aspect");
  // Une réponse : mon récap existe.
  await page.goto("/jungles?q=mot");
  const envoi = page.waitForResponse((r) => r.request().method() === "POST");
  await page.locator("input[id^='mot-']").fill("Fidèle");
  await page.locator("input[id^='mot-']").blur();
  await envoi;

  const pages = { "/": "Accueil", "/jeux": "Jeux" } as const;
  const attendus: Record<string, Aspect> = {};
  for (const chemin of [...Object.keys(pages), "/profil"]) {
    await page.goto(chemin);
    attendus[chemin] = await aspect(page);
  }

  for (const [chemin, lien] of Object.entries(pages)) {
    await page.goto("/");
    // L'onglet The Jungles montre les éditions ; l'action de l'affiche ouvre les questions.
    await menu(page).getByRole("link", { name: "The Jungles" }).click();
    await page.locator(".editions .affiche-actions a.bouton.large").click();
    await expect(page.locator(".questionnaire")).toBeVisible();
    if (isMobile) {
      // Au téléphone, le menu du bas est caché pendant les questions : l'en-tête ramène à l'accueil.
      await page.getByRole("link", { name: "La Commande du Minax" }).click();
      await expect(page).toHaveURL(/\/$/);
      if (chemin !== "/") await menu(page).getByRole("link", { name: lien }).click();
    } else await menu(page).getByRole("link", { name: lien }).click();
    await expect(page).toHaveURL(new RegExp(`${chemin === "/" ? "/$" : chemin}`));
    expect(await aspect(page), `${chemin} après les questions`).toEqual(attendus[chemin]);
  }

  // Le récap en cartes, sans le haut du site, puis retour au profil.
  await page.goto("/profil");
  await (await ouvrirPorte(page, "Souvenirs")).getByRole("link", { name: /Mon récap/ }).click();
  await expect(page.locator("[data-carte]").first()).toBeVisible();
  // Quitté après avoir changé de carte.
  await page.keyboard.press("ArrowRight");
  await page.getByRole("link", { name: "Retour", exact: true }).click();
  await expect(page).toHaveURL(/\/profil$/);
  expect(await aspect(page), "/profil après le récap").toEqual(attendus["/profil"]);
  // Puis l'accueil, par le menu.
  await page.getByRole("link", { name: "La Commande du Minax" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await aspect(page), "/ après le récap").toEqual(attendus["/"]);
});

test("au téléphone, le menu du bas disparaît pendant les questions et revient après", async ({ page, isMobile }) => {
  test.skip(!isMobile, "menu du bas : téléphone seulement");
  await creerCompte(page, "menubas");
  // Le menu s'affiche tout de suite, puis son exemplaire définitif (onglet en cours marqué) prend sa place : on attend l'échange.
  const barre = page.locator("nav.barre.fixe");
  await expect(barre).toHaveCount(1);
  await expect(barre).toBeVisible();
  await barre.getByRole("link", { name: "The Jungles" }).click();
  await expect(page).toHaveURL(/\/jungles$/);
  await expect(barre).toBeVisible();
  await page.locator(".editions .affiche-actions a.bouton.large").click();
  await expect(page.locator(".questionnaire")).toBeVisible();
  await expect(barre).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/\/jungles$/);
  await expect(barre).toBeVisible();
});

test("sur ordinateur, la colonne de gauche est entière et ne recouvre jamais la page", async ({ page, isMobile }) => {
  test.skip(isMobile, "colonne : ordinateur seulement");
  await creerCompte(page, "colonne");
  for (const taille of [{ width: 1100, height: 640 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(taille);
    for (const chemin of ["/", "/jungles", "/jeux", "/profil"]) {
      await page.goto(chemin);
      const haut = page.locator('header.haut:not([style*="display: none"])');
      await expect(haut.getByRole("link", { name: /^Mon profil/ })).toBeVisible();
      await expect(page.locator("nav.barre.fixe")).toBeHidden();
      const m = await page.evaluate(() => {
        const visible = (e: Element) => e.getBoundingClientRect().width > 0;
        const colonne = [...document.querySelectorAll("header.haut")].find(visible)!;
        const enfants = [...document.querySelectorAll("main > *")].filter(visible).map((e) => e.getBoundingClientRect().left);
        return { droite: colonne.getBoundingClientRect().right, gauche: Math.min(...enfants), coupe: colonne.scrollHeight - colonne.clientHeight, deborde: document.documentElement.scrollWidth - innerWidth };
      });
      const ou = `${chemin} à ${taille.width} px`;
      expect(m.gauche, `${ou} : la colonne recouvre la page`).toBeGreaterThanOrEqual(m.droite);
      expect(m.coupe, `${ou} : la colonne ne tient pas en hauteur`).toBeLessThanOrEqual(1);
      expect(m.deborde, `${ou} : la page déborde`).toBeLessThanOrEqual(0);
    }
  }
});

test("sur ordinateur, le menu se replie, le choix reste d'une page à l'autre, et un jeu le couvre", async ({ page, isMobile }) => {
  test.skip(isMobile, "colonne : ordinateur seulement");
  await page.goto("/");
  const colonne = page.locator('header.haut:not([style*="display: none"])');
  const large = (await colonne.boundingBox())!.width;
  await page.getByRole("button", { name: "Replier le menu" }).click();
  expect((await colonne.boundingBox())!.width).toBeLessThan(large / 2);
  // Les entrées gardent leur nom, montré au survol.
  const jeux = page.locator("nav.menu").getByRole("link", { name: "Jeux" });
  await jeux.hover();
  await expect(jeux.locator("span")).toHaveCSS("opacity", "1");
  await jeux.click();
  await expect(page).toHaveURL(/\/jeux$/);
  await page.reload();
  await expect(page.getByRole("button", { name: "Déplier le menu" })).toHaveAttribute("aria-expanded", "false");
  expect((await colonne.boundingBox())!.width).toBeLessThan(large / 2);
  await page.getByRole("button", { name: "Déplier le menu" }).click();
  expect((await colonne.boundingBox())!.width).toBe(large);
  // Pendant un jeu, plein écran : rien du menu ne se voit ni ne se touche.
  for (const chemin of ["/jeux/course-du-rat", "/jeux/lucarne", "/jeux/poids-lourd", "/jeux/bal-masque", "/jeux/plus-ou-moins", "/jeux/neuf-vies", "/jouer", "/jouer/etage", "/jouer/file", "/jouer/nain"]) {
    await page.goto(chemin);
    await page.getByRole("heading").first().waitFor();
    const dessous = await page.evaluate(() => [60, 200, 400, innerHeight - 60].some((y) => document.elementFromPoint(100, y)?.closest("header.haut")));
    expect(dessous, `${chemin} : le menu se voit`).toBe(false);
  }
});

/** Le site défile encore : rien ne bloque <html> ni <body>, et une page plus haute que l'écran descend (molette sur ordinateur). */
async function defileEncore(page: Page, etape: string, telephone: boolean) {
  const bloque = await page.evaluate(() =>
    [document.documentElement, document.body].some((e) => getComputedStyle(e).overflowY === "hidden"),
  );
  expect(bloque, `${etape} : le défilement est bloqué`).toBe(false);
  await page.evaluate(() => scrollTo(0, 0));
  const reste = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  if (reste > 40) {
    // Le Safari des tests, en téléphone, n'a ni molette ni glissé du doigt : la page défile par le code, le style ci-dessus fait foi.
    if (telephone) await page.evaluate(() => scrollBy(0, 400));
    else {
      await page.mouse.move(100, 200);
      await page.mouse.wheel(0, 400);
    }
    await expect.poll(() => page.evaluate(() => scrollY), { message: `${etape} : la page ne défile pas` }).toBeGreaterThan(0);
  }
}

// Les jeux en plein écran (course du rat, lucarne, poids lourd, bal masqué, plus ou moins, neuf vies) bloquaient le défilement de <html> ; la règle restait vraie
// sur toutes les pages suivantes, jusqu'à ce qu'on recharge.
for (const [jeu, attente] of [
  ["course", "La course du rat"],
  ["lucarne", "La lucarne"],
  ["poids", "Le poids lourd"],
  ["bal", "Le bal masqué"],
  ["plus", "Plus ou moins"],
  ["neuf", "Les neuf vies"],
] as const) {
  test(`après ${attente}, les autres pages défilent encore`, async ({ page, isMobile }) => {
    await page.goto("/jeux");
    await defileEncore(page, "/jeux avant le jeu", isMobile);
    await page.locator(`.carte-jeu[data-jeu=${jeu}]`).click();
    await expect(page.getByRole("heading", { name: attente })).toBeVisible({ timeout: 30_000 });
    await page.getByRole("link", { name: "Retour aux jeux" }).click();
    await expect(page).toHaveURL(/\/jeux$/);
    await defileEncore(page, `/jeux après ${attente}`, isMobile);
    await menu(page).getByRole("link", { name: "Accueil" }).click();
    await expect(page).toHaveURL(/\/$/);
    await defileEncore(page, `/ après ${attente}`, isMobile);
  });
}

test("une feuille restée ouverte sur la page quittée ne bloque pas la suivante", async ({ page }) => {
  await page.goto("/");
  await menu(page).getByRole("link", { name: "Jeux" }).click();
  await expect(page).toHaveURL(/\/jeux$/);
  // Une feuille ouverte (comme celles des jeux) sur la page Jeux, puis retour arrière du téléphone.
  // On attend la grille : l'accueil quitté reste dans le document (caché) avec ses propres affiches.
  await expect(page.locator(".grille-jeux .carte-jeu").first()).toBeVisible();
  await page.evaluate(() => {
    const d = document.createElement("dialog");
    d.textContent = "Feuille";
    document.querySelector(".grille-jeux")!.append(d);
    d.showModal();
  });
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await menu(page).getByRole("link", { name: "Jeux" }).click();
  await expect(page).toHaveURL(/\/jeux$/);
});

for (const [jeu, adresse, bouton] of [
  ["Le nain", "/jouer/nain", "Créer un salon"],
  ["La balance", "/jouer", "Créer un salon"],
  ["La file", "/jouer/file", "Créer un salon"],
  ["Dernier étage", "/jouer/etage", "Ouvrir une cabine"],
] as const) {
  test(`${jeu} : retour en arrière depuis un salon qu'on vient d'ouvrir, on peut en ouvrir un autre`, async ({ page }) => {
    await page.goto(adresse);
    const ouvrir = page.getByRole("button", { name: bouton }).filter({ visible: true });
    await ouvrir.click();
    await expect(page).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/, { timeout: 15_000 });
    await expect(page.getByPlaceholder("Ton pseudo")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${adresse}$`));
    await expect(ouvrir).toBeEnabled();
  });
}

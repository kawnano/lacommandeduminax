import { expect, type Page } from "@playwright/test";
import { creerCompte, envoyerLeVraiTemps, nouvelAppareil, test } from "./aide";

/**
 * Les jeux en solo sur les petits écrans, et ce qu'ils disent à la fin (audit du 23/12/2026) : rien de coupé à 320 px ni couché,
 * une vraie pause, des rangs et des messages justes.
 */
test.use({ hasTouch: true, isMobile: true });

const PETIT = { width: 320, height: 568 };
const COUCHE = { width: 844, height: 390 };
const ORDINATEUR = { width: 1366, height: 768 };

async function pret(page: Page) {
  await expect(page.locator(".lu-chargement, .pl-chargement, .bm-chargement").filter({ visible: true })).toHaveCount(0, { timeout: 45_000 });
}

/** Tout ce qui se touche est entier à l'écran. */
async function toutTient(page: Page, ecran: string) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const racine = document.querySelector("dialog[open]") ?? document;
          return [...racine.querySelectorAll("button, a[href], input, [role=radio]")]
            .filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
            .map((e) => ({ nom: e.getAttribute("aria-label") ?? e.textContent, r: e.getBoundingClientRect() }))
            .filter(({ r }) => r.width > 0 && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1))
            .map(({ nom, r }) => `${nom} [${Math.round(r.left)}, ${Math.round(r.top)}, ${Math.round(r.right)}, ${Math.round(r.bottom)}]`);
        }),
      { message: `${ecran} : hors de l'écran` },
    )
    .toEqual([]);
}
/** Assez grand pour le doigt. */
async function assezGrand(page: Page, selecteur: string, ecran: string) {
  const cotes = await page.locator(selecteur).evaluateAll((l) => l.map((e) => (e as HTMLElement).offsetWidth));
  expect(cotes.length).toBeGreaterThan(0);
  expect(Math.min(...cotes), `${ecran} : trop petit pour le doigt`).toBeGreaterThanOrEqual(44);
}

test("La lucarne : accueil, choix, classement et match tiennent à 320 px ; quitter l'application met en pause", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize(PETIT);
  await page.goto("/jeux/lucarne");
  await pret(page);
  await toutTient(page, "accueil");
  await page.getByRole("button", { name: "Changer" }).click();
  await toutTient(page, "choix");
  await assezGrand(page, ".lu-grille button", "choix");
  await page.setViewportSize(COUCHE);
  await toutTient(page, "choix couché");
  await assezGrand(page, ".lu-grille button", "choix couché");
  await page.setViewportSize(PETIT);
  await page.getByRole("button", { name: "Retour" }).click();
  await page.getByRole("button", { name: "Match rapide" }).click();
  await expect(page.locator(".lu-touche")).toHaveCount(5);
  await toutTient(page, "match");

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByRole("region", { name: "Pause" })).toBeVisible();
});

test("La lucarne, duel : on entre et on lance avec le téléphone couché, et chacun sait qui on attend", async ({ page, browser }) => {
  test.setTimeout(90_000);
  await page.setViewportSize(COUCHE);
  await page.goto("/jeux/lucarne");
  await pret(page);
  await page.getByRole("button", { name: "Duel" }).click();
  await page.getByRole("button", { name: "Créer un duel" }).click();
  await expect(page).toHaveURL(/\/jeux\/lucarne\/[A-Z0-9]+$/);
  await pret(page);
  await page.getByPlaceholder("Ton pseudo").fill("Hôte");
  await toutTient(page, "Qui es-tu, couché");
  await page.getByRole("button", { name: "Rejoindre" }).click();
  await expect(page.getByRole("button", { name: "En attente d'un ami" })).toBeDisabled();
  await toutTient(page, "salon seul, couché");

  const autre = (await nouvelAppareil(browser)).page;
  await autre.setViewportSize(COUCHE);
  await autre.goto(`/jouer/${page.url().split("/").pop()}`);
  await pret(autre);
  await autre.getByPlaceholder("Ton pseudo").fill("Un pseudo bien long");
  await autre.getByRole("button", { name: "Rejoindre" }).click();
  await expect(autre.getByText("En attente de Hôte")).toBeVisible();
  await expect(page.getByRole("button", { name: "Lancer le match" })).toBeEnabled();
  await toutTient(page, "salon à deux, couché");
  await page.setViewportSize(PETIT);
  await toutTient(page, "salon à deux, 320 px");
  const nom = await page.locator(".lu-places .mq-nom").last().boundingBox();
  expect(nom!.x + nom!.width, "le pseudo sort de l'écran").toBeLessThanOrEqual(PETIT.width);
});

test("Le bal masqué : le choix tient à 320 px et couché ; les réglages restent à portée et le menu dit que le bal continue", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize(PETIT);
  await page.goto("/jeux/bal-masque");
  await pret(page);
  await page.getByRole("button", { name: "Entrer au bal" }).click();
  await toutTient(page, "choix");
  await assezGrand(page, ".bm-grille button", "choix");
  await page.setViewportSize(COUCHE);
  await toutTient(page, "choix couché");
  await assezGrand(page, ".bm-grille button", "choix couché");
  await page.setViewportSize(PETIT);
  await page.getByRole("button", { name: "Lancer la partie" }).click();
  await page.getByRole("button", { name: "Retourner ton carton" }).click();
  await page.getByRole("button", { name: "C'est retenu" }).click();
  await expect(page.getByRole("button", { name: "Réglages" })).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("heading", { name: "Le bal continue" })).toBeVisible();
});

test("Le poids lourd : le choix tient couché, le bouton rouge se lit, et les réglages en plein combat mettent en pause", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize(COUCHE);
  await page.goto("/jeux/poids-lourd");
  await pret(page);
  await page.locator(".pl-moi").click();
  await toutTient(page, "choix couché");
  await assezGrand(page, ".pl-grille button", "choix couché");
  const contraste = await page.getByRole("button", { name: "Monter sur le ring" }).evaluate((e) => {
    const lumiere = (c: string) => {
      const [r, v, b] = c.match(/[\d.]+/g)!.map((x) => (Number(x) / 255 <= 0.03928 ? Number(x) / 255 / 12.92 : ((Number(x) / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * v + 0.0722 * b;
    };
    const s = getComputedStyle(e);
    const [clair, fonce] = [lumiere(s.color), lumiere(s.backgroundColor)].sort((a, b) => b - a);
    return (clair + 0.05) / (fonce + 0.05);
  });
  expect(contraste).toBeGreaterThanOrEqual(4.5);
  await page.getByRole("button", { name: "Monter sur le ring" }).click();
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: "Pause" })).toBeVisible();
});

test("La course du rat, fin couchée : les boutons sont à l'écran, et le rang est celui du record", async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => localStorage.setItem("course-du-rat", JSON.stringify({ record: 500_000, vuTuto: true })));
  await page.setViewportSize(COUCHE);
  await page.goto("/jeux/course-du-rat");
  await page.getByRole("button", { name: "Courir" }).click();
  await expect(page.locator(".cr-fin")).toBeVisible({ timeout: 60_000 });
  await toutTient(page, "fin couchée");
  await expect(page.locator(".cr-detail")).toContainText(/Ton record : 500\s000\s€ · 1er/);
  await expect(page.locator(".cr-fin .cr-rangs li.toi .n")).toHaveText("1");
});

/** Comme dans neuf-vies.spec.ts : les règles sont les vraies, seul le dessin est coupé et l'horloge avancée. Rend l'écran de fin. */
async function monter(page: Page, sauts: number) {
  await page.addInitScript(() => {
    const p = WebGL2RenderingContext.prototype;
    p.drawElements = p.drawArrays = p.drawArraysInstanced = () => {};
  });
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (f) => window.setTimeout(() => f(performance.now()), 50);
    window.cancelAnimationFrame = (n) => window.clearTimeout(n);
  });
  await envoyerLeVraiTemps(page);
  await page.goto("/jeux/neuf-vies");
  await page.clock.runFor(500);
  await expect(page.locator(".nv-jeu[data-pret]")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Grimper", exact: true }).click();
  const fin = page.getByRole("dialog").filter({ has: page.getByRole("button", { name: "Regrimper" }) });
  for (let i = 0; i < 60 && !(await fin.isVisible()); i++) {
    const sens = i % 2 ? "ArrowLeft" : "ArrowRight";
    if (i < sauts) {
      await page.keyboard.down(sens);
      await page.keyboard.down("Space");
    }
    await page.clock.runFor(i < sauts ? 900 : 8_000);
    await page.keyboard.up("Space");
    await page.keyboard.up(sens);
  }
  await expect(fin).toBeVisible();
  return fin;
}

test("Les neuf vies, fin : on n'annonce pas quelqu'un que le record a déjà passé", async ({ page, browser }) => {
  test.setTimeout(120_000);
  // Quelqu'un au classement, au-dessus de la petite montée qui suit.
  const autre = (await nouvelAppareil(browser)).page;
  await creerCompte(autre, "grimpe");
  await monter(autre, 6);

  await page.addInitScript(() => localStorage.setItem("neuf-vies", JSON.stringify({ record: 900_000 })));
  const fin = await monter(page, 0);
  await expect(fin).toContainText("Ton record");
  await expect(fin.locator(".nv-rangs li").first()).toContainText("Toi");
  await expect(fin.getByText("Personne n'est plus haut que toi.")).toBeVisible();
});

test("Plus ou moins : les thèmes tiennent à 320 px, et la flèche en pleine partie mène au résultat", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize(PETIT);
  await page.goto("/jeux/plus-ou-moins");
  const coupes = await page.locator(".pm-themes button, .pm-classique").evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
  await expect(page.locator(".pm-themes button")).toHaveCount(8);
  expect(coupes, "un thème dépasse de son bouton").toEqual([]);

  // Une bonne réponse d'abord (une fois sur deux, la carte de droite est fausse : on recommence) ; puis on part.
  const fin = page.getByRole("region", { name: "Résultat" });
  const kilos = page.locator(".pm-kilos b");
  await page.getByRole("button", { name: "Soulever" }).click();
  await expect(async () => {
    if (await fin.isVisible()) await page.getByRole("button", { name: "Rejouer" }).click();
    const plus = page.locator("[data-choix=plus]");
    if ((await plus.getAttribute("aria-disabled")) === null) await plus.click();
    await expect(kilos).not.toHaveText("20", { timeout: 2_500 });
  }).toPass({ timeout: 60_000, intervals: [100] });
  const total = await kilos.innerText();
  await page.getByRole("button", { name: "Quitter la partie" }).click();
  await expect(fin).toBeVisible({ timeout: 10_000 });
  await expect(page.locator(".pm-total b")).toHaveText(total);
  await expect(fin.getByText("Temps écoulé")).toHaveCount(0);
  await page.getByRole("button", { name: "Autre thème" }).click();
  await expect(page.getByRole("button", { name: "Soulever" })).toBeVisible();
});

test("Réglages ouverts depuis l'accueil : le titre et la croix sont en tête de la feuille", async ({ page }) => {
  await page.setViewportSize(ORDINATEUR);
  for (const jeu of ["lucarne", "neuf-vies"]) {
    await page.goto(`/jeux/${jeu}`);
    await pret(page);
    await page.getByRole("button", { name: "Réglages" }).click();
    const feuille = page.locator("dialog[open]");
    await expect(feuille).toBeVisible();
    const m = await feuille.evaluate((d) => ({ feuille: d.getBoundingClientRect().top, titre: d.querySelector("h2")!.getBoundingClientRect(), curseur: d.querySelector("input")!.getBoundingClientRect().top }));
    expect(m.titre.top - m.feuille, `${jeu} : un vide au-dessus du titre`).toBeLessThan(48);
    expect(m.titre.bottom, `${jeu} : le titre est sous les réglages`).toBeLessThan(m.curseur);
  }
});

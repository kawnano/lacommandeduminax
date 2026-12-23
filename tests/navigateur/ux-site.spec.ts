import { expect, type Locator, type Page } from "@playwright/test";
import { adresseAuHasard, animationsFinies, creerCompte, ouvrirReglages, sansDefilementHorizontal, test } from "./aide";

/** Les défauts d'interface relevés écran par écran le 23/12, hors des jeux : ce qui compte tient dans l'écran, à toutes les tailles. */

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() }, reducedMotion: "reduce" });

const MINUSCULE = { width: 320, height: 568 };
const SAFARI = { width: 390, height: 664 };
const COUCHE = { width: 844, height: 390 };
const TABLETTE = { width: 820, height: 1180 };
const PORTABLE = { width: 1366, height: 768 };
const GRAND = { width: 2560, height: 1440 };

/** L'atelier dessine huit aperçus en 3D en s'ouvrant : sans carte graphique, la page peut rester bloquée plusieurs secondes. */
const PATIENCE = { timeout: 20_000 };

/** Entier dans l'écran, et rien posé dessus : le doigt au milieu du bas de l'élément le touche bien. */
async function bienVisible(l: Locator, nom: string) {
  await expect(l, `${nom} : dans l'écran`).toBeInViewport({ ratio: 0.99, ...PATIENCE });
  await expect
    .poll(
      () =>
        l.evaluate((e) => {
          const b = e.getBoundingClientRect();
          const touche = document.elementFromPoint(b.left + b.width / 2, b.bottom - 4);
          return Boolean(touche && (e.contains(touche) || touche.contains(e)));
        }),
      { message: `${nom} : caché dessous`, ...PATIENCE },
    )
    .toBe(true);
}

const milieu = async (l: Locator) => {
  const b = (await l.boundingBox())!;
  return b.y + b.height / 2;
};

async function ouvrirRecap(page: Page) {
  await creerCompte(page, "uxrecap");
  for (const q of ["mot", "pred"]) {
    await page.goto(`/jungles?q=${q}`);
    const champ = page.locator("input[id^='mot-']");
    const envoi = page.waitForResponse((r) => r.request().method() === "POST");
    await champ.fill("Cadenas");
    await champ.blur();
    await envoi;
  }
  await page.getByRole("button", { name: "Terminer" }).click();
  await page.getByRole("link", { name: "Voir mes cartes" }).click();
  await expect(page.locator("[data-carte]").first()).toBeVisible();
}

test("récap : la carte et ses boutons tiennent dans l'écran, du petit téléphone au grand écran", async ({ page }) => {
  await ouvrirRecap(page);
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveCount(1);
  for (const taille of [MINUSCULE, SAFARI, COUCHE, PORTABLE, GRAND]) {
    await page.setViewportSize(taille);
    const nom = `${taille.width}x${taille.height}`;
    await sansDefilementHorizontal(page, `récap ${nom}`);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), nom).toBeLessThanOrEqual(0);
    await bienVisible(page.getByRole("button", { name: "Partager", exact: true }), `Partager ${nom}`);
    const telecharger = page.getByRole("button", { name: "Télécharger" }).filter({ visible: true }).first();
    await bienVisible(telecharger, `Télécharger ${nom}`);
    expect((await telecharger.boundingBox())!.width, `Télécharger ${nom}`).toBeGreaterThanOrEqual(44);
    await expect(page.locator(".kc-rail [data-carte]").first(), `carte ${nom}`).toBeInViewport({ ratio: 0.95 });
  }
});

test("atelier : une rangée de choix se voit sans défiler, les boutons aussi", async ({ page }) => {
  test.setTimeout(120_000);
  await creerCompte(page, "uxatelier");
  for (const taille of [MINUSCULE, SAFARI, COUCHE]) {
    await page.setViewportSize(taille);
    await page.goto("/profil/figurine");
    const nom = `${taille.width}x${taille.height}`;
    await bienVisible(page.getByRole("group", { name: "Taille", exact: true }).getByRole("button", { name: "Moyen" }), `Moyen ${nom}`);
    await bienVisible(page.getByRole("button", { name: "Suivant" }), `Suivant ${nom}`);
  }
});

test("accueil : l'affiche, la commande du jour et les jeux trouvent leur place", async ({ page }) => {
  await creerCompte(page, "uxaccueil");
  const menu = page.getByRole("navigation", { name: "Navigation principale" });
  const action = page.locator(".accueil .gs-affiche .bouton").first();

  await page.setViewportSize(MINUSCULE);
  await sansDefilementHorizontal(page, "accueil 320");
  await bienVisible(action, "l'action de l'affiche, 320");

  // Couché : le bouton de l'affiche reste sur une ligne.
  await page.setViewportSize(COUCHE);
  await bienVisible(action, "l'action de l'affiche, couché");
  expect((await action.boundingBox())!.height).toBeLessThan(60);

  // Tablette : l'affiche du jeu au milieu du cercle est entière au-dessus du menu.
  for (const taille of [TABLETTE, { width: 768, height: 1024 }, { width: 1024, height: 1366 }]) {
    await page.setViewportSize(taille);
    await page.goto("/");
    await animationsFinies(page);
    const affiche = page.locator(".carrousel-jeux li[data-centre] .carte-jeu");
    await expect(affiche).toBeVisible();
    const jeu = (await affiche.boundingBox())!;
    const barre = (await menu.filter({ visible: true }).boundingBox())!;
    expect(jeu.y + jeu.height, `${taille.width}x${taille.height}`).toBeLessThanOrEqual(barre.y + 1);
  }
});

test("question des Jungles, téléphone couché : toutes les notes au-dessus de la barre", async ({ page }) => {
  await creerCompte(page, "uxquestion");
  await page.setViewportSize(COUCHE);
  await page.goto("/jungles?q=annee");
  const notes = page.getByRole("radiogroup", { name: "Ta note sur 10" }).getByRole("radio");
  await expect(notes).toHaveCount(10);
  await animationsFinies(page);
  await bienVisible(notes.first(), "1");
  await bienVisible(notes.last(), "10");
});

test("écrire un contrat à 320 : tout tient, et la flèche ramène au contrat", async ({ page }) => {
  await creerCompte(page, "uxcontrat");
  await page.setViewportSize(MINUSCULE);
  await page.goto("/contrat");
  await expect(page.getByRole("heading", { level: 1, name: "Le contrat" })).toBeVisible();
  await sansDefilementHorizontal(page, "contrat 320");
  await page.goto("/contrat/ecrire");
  await sansDefilementHorizontal(page, "écrire un contrat 320");
  await page.locator("main").getByRole("link", { name: "Retour" }).click();
  await expect(page).toHaveURL(/\/contrat$/);
});

test("accueil plein écran d'un jeu : le menu du site, derrière, ne se lit ni ne s'atteint ; il revient ensuite", async ({ page }) => {
  await page.setViewportSize(PORTABLE);
  await page.goto("/jeux/course-du-rat");
  await expect(page.getByRole("button", { name: "Courir" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Accueil", exact: true })).toHaveCount(0);
  await expect(page.getByRole("banner").getByRole("link")).toHaveCount(0);
  // Next garde la page du jeu, cachée, dans le document : elle ne doit plus rien cacher.
  await page.getByRole("link", { name: "Retour aux jeux" }).click();
  await expect(page).toHaveURL(/\/jeux$/);
  await expect(page.getByRole("link", { name: "Accueil", exact: true })).toBeVisible();
});

test("sans compte : un titre, la phrase et les deux portes au milieu de l'écran", async ({ page }) => {
  for (const [adresse, titre] of [
    ["/contrat", "Le contrat"],
    ["/contrat/ecrire", "Écrire un contrat"],
    ["/contrat/pile", "La pile du parrain"],
    ["/ceremonie", "La cérémonie"],
    ["/profil", "Mon profil"],
    ["/historique", "Les éditions"],
  ]) {
    await page.setViewportSize(PORTABLE);
    await page.goto(adresse);
    await expect(page.getByRole("heading", { level: 1, name: titre }), adresse).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 }), adresse).toHaveCount(1);
    const connexion = page.locator("main").getByRole("link", { name: "Se connecter" });
    expect(Math.abs((await milieu(connexion)) - PORTABLE.height / 2), `${adresse} : au milieu`).toBeLessThan(90);
    await page.setViewportSize(COUCHE);
    await bienVisible(page.locator("main").getByRole("link", { name: "Créer mon compte" }), `${adresse} couché`);
  }
});

test("réglages d'un jeu, téléphone couché : la feuille reste dans l'écran", async ({ page }) => {
  await page.setViewportSize(COUCHE);
  for (const adresse of ["/jeux/poids-lourd", "/jeux/bal-masque"]) {
    await page.goto(adresse);
    await page.getByRole("button", { name: "Réglages" }).filter({ visible: true }).click();
    const b = (await page.getByRole("dialog", { name: "Réglages" }).boundingBox())!;
    expect(b.x, adresse).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width, adresse).toBeLessThanOrEqual(COUCHE.width);
    expect(b.y + b.height, adresse).toBeLessThanOrEqual(COUCHE.height);
  }
  // Ailleurs, elle s'ouvre toujours sous son bouton.
  await page.goto("/");
  const feuille = await ouvrirReglages(page);
  await expect(feuille).toBeInViewport({ ratio: 1 });
});

test("le solde et « Tout voir » se lisent à voix haute comme ils s'affichent", async ({ page }) => {
  await creerCompte(page, "uxnoms");
  const solde = page.locator("a.solde").filter({ visible: true }).first();
  await expect(solde).toHaveAccessibleName(/^\d[\d\s]* Minax, ouvrir le Bazar$/);
  await expect(page.locator(".carte-jeu").filter({ hasText: "Tout voir" }).first()).toHaveAccessibleName(/^Tout voir/);
});

test("derrière un jeu en plein écran, le logo en 3D ne se dessine plus : la machine est toute au jeu", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const p = WebGL2RenderingContext.prototype;
    const fenetre = window as unknown as { dessinsLogo: number };
    fenetre.dessinsLogo = 0;
    for (const nom of ["drawArrays", "drawElements"] as const) {
      const d = p[nom] as (...a: unknown[]) => void;
      p[nom] = function (this: WebGL2RenderingContext, ...a: unknown[]) {
        if ((this.canvas as HTMLCanvasElement).closest?.(".logo-bande")) fenetre.dessinsLogo++;
        return d.apply(this, a);
      } as never;
    }
  });
  const dessins = () => page.evaluate(() => (window as unknown as { dessinsLogo: number }).dessinsLogo);
  // Sur le site, il tourne.
  await page.goto("/jeux");
  await expect.poll(dessins, { timeout: 20_000 }).toBeGreaterThan(10);
  // Derrière l'accueil d'un jeu : une image pour l'avoir prêt, puis une par tour pour l'icône de l'onglet.
  await page.goto("/jouer/nain");
  await expect(page.locator(".logo-bande canvas[data-pret]")).toBeAttached({ timeout: 20_000 });
  const avant = await dessins();
  await page.waitForTimeout(3000);
  expect((await dessins()) - avant).toBeLessThanOrEqual(4);
});

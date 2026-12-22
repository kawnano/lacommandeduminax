import { expect, test } from "@playwright/test";
import { adresseAuHasard, creerCompte } from "./aide";
import { diagnostiquer, installerDiag } from "./diag-tmp"; // DIAGNOSTIC TEMPORAIRE

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
test.beforeEach(async ({ page }) => installerDiag(page)); // DIAGNOSTIC TEMPORAIRE
test.afterEach(async ({ page }, info) => diagnostiquer(page, info)); // DIAGNOSTIC TEMPORAIRE

/** Les balises de l'aperçu d'un lien, comme les lisent Discord, WhatsApp ou iMessage (sans JavaScript). */
async function apercu(request: import("@playwright/test").APIRequestContext, chemin: string) {
  const html = await (await request.get(chemin, { headers: { "user-agent": "WhatsApp/2.24" } })).text();
  const lire = (prop: string) => html.match(new RegExp(`<meta property="${prop}" content="([^"]*)"`))?.[1] ?? null;
  return { titre: lire("og:title"), image: lire("og:image"), largeur: lire("og:image:width"), carte: /<meta name="twitter:card" content="summary_large_image"/.test(html) };
}

test("un lien collé montre une image et un titre, sur le site, The Jungles et une partie", async ({ request }) => {
  for (const [chemin, titre] of [
    ["/", "La Commande du Minax"],
    ["/jungles", "The Jungles 2026"],
    ["/jouer/KQXB", "Rejoins ma partie de La balance"],
  ] as const) {
    const a = await apercu(request, chemin);
    expect(a.titre, chemin).toBe(titre);
    expect(a.largeur, chemin).toBe("1200");
    expect(a.carte, chemin).toBe(true);
    expect(a.image, chemin).toMatch(/^https?:\/\/[^/]+\/.*opengraph-image/);
    // L'image vient de notre serveur, en JPEG.
    const r = await request.get(new URL(a.image!).pathname + new URL(a.image!).search);
    expect(r.status(), chemin).toBe(200);
    expect(r.headers()["content-type"], chemin).toBe("image/jpeg");
  }
});

test("Inviter, sur ordinateur : l'aperçu, le lien à copier et le code à scanner", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium" || !!test.info().project.use.isMobile, "la fenêtre est celle de l'ordinateur");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  // À gauche de Tout voir, un premier clic amène Inviter au milieu,
  // le second l'ouvre. L'accueil tient toujours dans l'écran.
  await page.locator(".carrousel-jeux [data-jeu=catalogue]").click();
  const inviter = page.locator(".carrousel-jeux [data-jeu=inviter]");
  await inviter.click();
  await expect(page.locator(".carrousel-jeux li[data-centre] [data-jeu=inviter]")).toHaveCount(1);
  await expect(page.getByRole("dialog", { name: "Inviter" })).toBeHidden();
  await inviter.click();
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  const fenetre = page.getByRole("dialog", { name: "Inviter" });
  await expect(fenetre).toBeVisible();
  await expect(fenetre.getByRole("img", { name: "L'aperçu que verront tes amis" })).toBeVisible();
  await expect(fenetre.getByRole("img", { name: "Code à scanner vers le site" })).toBeVisible();
  await fenetre.getByRole("button", { name: "Copier le lien" }).click();
  await expect(fenetre.getByRole("button", { name: "Copié" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL(page.url()).origin);
  await fenetre.getByRole("button", { name: "Fermer" }).click();
  await expect(fenetre).toBeHidden();
});

test("Inviter, au téléphone : la feuille de partage du téléphone reçoit le lien", async ({ page, browserName }) => {
  test.skip(!test.info().project.use.isMobile, "au téléphone seulement");
  test.skip(browserName !== "webkit", "Safari");
  await page.addInitScript(() => {
    (window as unknown as { partages: ShareData[] }).partages = [];
    Object.defineProperty(navigator, "share", { value: async (d: ShareData) => void (window as unknown as { partages: ShareData[] }).partages.push(d) });
  });
  // Visiteur : l'icône du haut partage (la carte du carrousel fait la même chose).
  await page.goto("/");
  await expect(page.locator(".carrousel-jeux [data-jeu=inviter]")).toHaveCount(1);
  await page.locator("header.haut").getByRole("button", { name: "Inviter des amis" }).click();
  const partages = await page.evaluate(() => (window as unknown as { partages: ShareData[] }).partages);
  expect(partages).toHaveLength(1);
  expect(partages[0].url).toBe(new URL(page.url()).origin);
  await expect(page.getByRole("dialog", { name: "Inviter" })).toBeHidden();
});

test("visiteur : l'icône Inviter est dans le haut, à côté de Réglages, et tient sur une ligne", async ({ page }) => {
  await page.goto("/jeux");
  const haut = page.locator("header.haut");
  const inviter = haut.getByRole("button", { name: "Inviter des amis" });
  await expect(inviter).toBeVisible();
  const [a, b] = [await inviter.boundingBox(), await haut.getByRole("button", { name: "Réglages" }).boundingBox()];
  expect(a && b && a.x < b.x && Math.abs(a.y - b.y) < 4).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await inviter.click();
  if (!test.info().project.use.isMobile) await expect(page.getByRole("dialog", { name: "Inviter" })).toBeVisible();
});

test("membre : le même bouton ouvre les amis en ligne, et Inviter est au bas de la liste", async ({ page, isMobile }) => {
  await creerCompte(page, "inviter");
  await page.goto("/jeux");
  const haut = page.locator("header.haut");
  const amis = haut.getByRole("button", { name: /en ligne$/ });
  await expect(amis).toBeVisible();
  // Au téléphone, avec un compte, les Réglages n'encombrent que le haut du profil.
  if (isMobile) await expect(haut.getByRole("button", { name: "Réglages" })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await amis.click();
  const liste = page.getByRole("dialog", { name: "En ligne" });
  await liste.getByRole("button", { name: "Inviter des amis" }).click();
  if (!isMobile) {
    await expect(page.getByRole("dialog", { name: "Inviter" })).toBeVisible();
    // Fermer l'invitation ramène à la liste.
    await page.getByRole("dialog", { name: "Inviter" }).getByRole("button", { name: "Fermer" }).click();
    await expect(liste).toBeVisible();
  }
});

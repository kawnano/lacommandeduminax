import { expect, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, sansDefilementHorizontal, test } from "./aide";
import { cartesPropres, fichiersZip, taillePng } from "./cartes-aide";

// Récaps en cartes (chantier F, docs/design/recap/v3/parcours.md, contrat docs/architecture/recap-cartes.md).
// Mon récap en paquet de cartes : pieds qui ne débordent pas, l'édition affichée une seule fois par carte,
// réponses secrètes cachées à l'export, partager et télécharger chaque carte, clavier, mouvements réduits,
// l'écran de fin des nominations.
//
// « Après la cérémonie » (carte face cachée, retournée) : tests/navigateur/edition/edition-complete.spec.ts, étape 6.
// Les repères (data-carte, data-edition, data-pied, data-secret, data-cachee) sont convenus avec le chantier B.

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

const MOT = "Cadenas";
const PREDICTION = "Une prédiction gardée";

/** Répond à quelques questions (dont deux secrètes) puis termine, comme à la fin des nominations. */
async function repondreEtTerminer(page: Page) {
  for (const [q, texte] of [
    ["mot", MOT],
    ["pred", PREDICTION],
  ]) {
    await page.goto(`/jungles?q=${q}`);
    const champ = page.locator("input[id^='mot-']");
    const envoi = page.waitForResponse((r) => r.request().method() === "POST");
    await champ.fill(texte);
    await champ.blur();
    await envoi;
  }
  // « Ta prédiction » est la dernière question : « Terminer » mène à l'écran de fin.
  await page.getByRole("button", { name: "Terminer" }).click();
}

/** Un compte neuf avec ses réponses, sur son paquet de cartes. Rend l'adresse du récap. */
async function ouvrirMesCartes(page: Page): Promise<string> {
  await creerCompte(page, "cartes");
  await repondreEtTerminer(page);
  await page.getByRole("link", { name: "Voir mes cartes" }).click();
  await expect(page).toHaveURL(/\/recap\/[^/?]+/);
  await expect(page.locator("[data-carte]").first()).toBeVisible();
  return new URL(page.url()).pathname;
}

const carteEnCours = (page: Page) => page.getByRole("navigation", { name: "Les cartes" }).locator("[aria-current='true']");

test.describe("fin des nominations", () => {
  test("« Tes nominations sont envoyées », trois cartes en éventail sans chevauchement, « Voir mes cartes »", async ({ page }) => {
    await creerCompte(page, "fin");
    await repondreEtTerminer(page);
    await expect(page.getByRole("heading", { name: "Tes nominations sont envoyées." })).toBeVisible();
    await expect(page.getByText("2e édition")).toHaveCount(0);

    // L'éventail : trois cartes déjà retournées. Le bug vu par le PO le 18/12 (« THE 2026 » : l'année sur « Jungles »)
    // est un en-tête qui sort de la carte ou se chevauche.
    await expect(page.locator("[data-carte]")).toHaveCount(3);
    await expect(page.locator("[data-cachee]")).toHaveCount(0);
    await cartesPropres(page);
    await sansDefilementHorizontal(page, "fin des nominations");

    await page.getByRole("link", { name: "Voir mes cartes" }).click();
    await expect(page).toHaveURL(/\/recap\/[^/?]+/);
  });
});

test.describe("paquet de cartes", () => {
  test("chaque carte : un seul en-tête d'édition, pied et en-tête dans la carte, rien ne dépasse", async ({ page }) => {
    await ouvrirMesCartes(page);
    await sansDefilementHorizontal(page, "paquet");
    // Avant la cérémonie, « La suite » est fermée et toutes les autres arrivent retournées.
    await expect(page.locator("[data-carte='suite']")).toBeVisible();
    await expect(page.locator("[data-cachee]")).toHaveCount(0);
    // Chaque carte de la main, une à une.
    const main = page.getByRole("navigation", { name: "Les cartes" }).getByRole("button");
    const n = await main.count();
    expect(n).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < n; i++) {
      await main.nth(i).click();
      await expect(main.nth(i)).toHaveAttribute("aria-current", "true");
      await cartesPropres(page, "body", { piedObligatoire: true });
    }
    await expect(page.getByText(/\b\d+e édition\b/)).toHaveCount(0);
    await expect(page.getByText(/\bparis\b/i)).toHaveCount(0);
  });

  test("mes réponses secrètes portent un cadenas, et un autre compte ne les voit pas", async ({ page, browser }) => {
    const adresse = await ouvrirMesCartes(page);
    await page.getByRole("navigation", { name: "Les cartes" }).getByRole("button", { name: "L'année" }).click();
    await expect(page.locator("[data-secret]").filter({ hasText: MOT }).first()).toBeVisible();
    // Partout où mon mot est écrit (carte, détail, ticket), il est dans un élément marqué secret. Les pages quittées que
    // Next.js garde dans le document sans les afficher (« Mes réponses » des questions, display: none) ne comptent pas.
    const sansCadenas = await page.evaluate(
      (mot) =>
        [...document.querySelectorAll("body *")].filter(
          (e) => [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.includes(mot)) && !e.closest("[data-secret]") && e.checkVisibility(),
        ).length,
      MOT,
    );
    expect(sansCadenas).toBe(0);

    const autre = await browser.newPage({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
    await creerCompte(autre, "curieux");
    await autre.goto(adresse);
    await expect(autre.getByText(MOT)).toHaveCount(0);
    await expect(autre.getByText(PREDICTION)).toHaveCount(0);
    await autre.close();
  });

  test("les flèches du clavier changent de carte", async ({ page }) => {
    await ouvrirMesCartes(page);
    const premiere = await carteEnCours(page).textContent();
    await page.keyboard.press("ArrowRight");
    await expect(carteEnCours(page)).not.toHaveText(premiere!);
    await page.keyboard.press("ArrowLeft");
    await expect(carteEnCours(page)).toHaveText(premiere!);
  });

  test("mouvements réduits : changer de carte ne lance aucune animation", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await ouvrirMesCartes(page);
    await page.keyboard.press("ArrowRight");
    const longues = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.playState === "running")
        .map((a) => Number(a.effect?.getTiming().duration ?? 0))
        .filter((d) => d > 20),
    );
    expect(longues).toEqual([]);
  });

  test("Télécharger donne l'image de la carte ; Partager ouvre la feuille de partage avec l'image", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { partages: { nom: string; type: string }[] };
      w.partages = [];
      Object.assign(navigator, {
        canShare: () => true,
        share: async (d: { files?: File[] }) => {
          for (const f of d.files ?? []) w.partages.push({ nom: f.name, type: f.type });
        },
      });
    });
    await ouvrirMesCartes(page);

    const telechargement = page.waitForEvent("download");
    await page.getByRole("button", { name: "Télécharger" }).or(page.getByRole("link", { name: "Télécharger" })).first().click();
    expect((await telechargement).suggestedFilename()).toMatch(/\.png$/);

    await page.getByRole("button", { name: "Partager" }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { partages: { type: string }[] }).partages)).toEqual([expect.objectContaining({ type: "image/png" })]);
  });

  test("Partager sans feuille de partage télécharge l'image", async ({ page }) => {
    await page.addInitScript(() => Object.assign(navigator, { share: undefined, canShare: undefined }));
    await ouvrirMesCartes(page);
    const telechargement = page.waitForEvent("download");
    await page.getByRole("button", { name: "Partager" }).click();
    expect((await telechargement).suggestedFilename()).toMatch(/\.png$/);
  });

  test("Tout exporter : réponses secrètes cachées par défaut, l'interrupteur les remet", async ({ page }) => {
    await ouvrirMesCartes(page);
    const demandes: string[] = [];
    page.on("request", (r) => {
      if (/\/cartes\//.test(r.url())) demandes.push(r.url());
    });
    await page.getByRole("button", { name: "Tout exporter" }).click();
    const secrets = page.getByRole("switch", { name: "Montrer mes réponses secrètes" });
    await expect(secrets).not.toBeChecked();

    // Sans l'interrupteur, aucune demande d'export ne montre les secrets ; avec, toutes.
    // Un lien de téléchargement ne passe pas par l'évènement « request » : on relève aussi l'adresse du téléchargement.
    const exporter = async () => {
      const telechargement = page.waitForEvent("download");
      await page.getByRole("button", { name: /Toutes les cartes/ }).or(page.getByRole("link", { name: /Toutes les cartes/ })).first().click();
      demandes.push((await telechargement).url());
    };
    await exporter();
    expect(demandes.length).toBeGreaterThan(0);
    expect(demandes.filter((u) => /[?&]secrets=1/.test(u))).toEqual([]);
    demandes.length = 0;
    // Choisir un export ferme la feuille : on la rouvre, l'interrupteur garde son état.
    await page.getByRole("button", { name: "Tout exporter" }).click();
    await expect(secrets).not.toBeChecked();
    await secrets.click();
    await expect(secrets).toBeChecked();
    await exporter();
    await page.getByRole("button", { name: "Tout exporter" }).click();
    await expect(secrets).toBeChecked();
    expect(demandes.length).toBeGreaterThan(0);
    expect(demandes.filter((u) => !/[?&]secrets=1/.test(u))).toEqual([]);
  });

  test("au téléphone (390 px), Détails fait monter le détail sans quitter la carte", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await ouvrirMesCartes(page);
    const carte = await carteEnCours(page).textContent();
    await page.getByRole("button", { name: "Détails" }).or(page.getByRole("button", { name: "Le ticket" })).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await sansDefilementHorizontal(page, "détail au téléphone");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(carteEnCours(page)).toHaveText(carte!);
  });
});

test.describe("export", () => {
  /** Un compte avec des réponses, et l'identifiant de l'édition de son récap. */
  async function compteAvecRecap(page: Page): Promise<string> {
    await creerCompte(page, "export");
    await repondreEtTerminer(page);
    const lien = page.getByRole("link", { name: "Voir mes cartes" });
    const href = (await lien.getAttribute("href"))!;
    return decodeURIComponent(href.match(/\/recap\/([^/?]+)/)![1]);
  }

  test("une carte en PNG 1080 × 1350 ; refusée si fermée ; le ticket en image longue", async ({ page }) => {
    const id = await compteAvecRecap(page);
    const carte = await page.request.get(`/api/editions/${id}/cartes/annee/image`);
    expect(carte.status()).toBe(200);
    expect(carte.headers()["content-type"]).toBe("image/png");
    expect(taillePng(await carte.body())).toEqual({ largeur: 1080, hauteur: 1350 });

    expect((await page.request.get(`/api/editions/${id}/cartes/suite/image`)).status()).toBeGreaterThanOrEqual(400);

    const ticket = await page.request.get(`/api/editions/${id}/cartes/ticket/image`);
    expect(ticket.status()).toBe(200);
    const t = taillePng(await ticket.body());
    expect(t.largeur).toBe(1080);
    // Jamais moins haut qu'une carte ; plus long à mesure qu'il y a de réponses (ici, deux seulement).
    expect(t.hauteur).toBeGreaterThanOrEqual(1350);
  });

  test("les réponses secrètes sont cachées sur l'image, sauf avec secrets=1", async ({ page }) => {
    const id = await compteAvecRecap(page);
    const image = async (carte: string, secrets: boolean) => (await page.request.get(`/api/editions/${id}/cartes/${carte}/image${secrets ? "?secrets=1" : ""}`)).body();
    // La carte de l'année porte mon mot (secret) : l'image change avec l'interrupteur.
    expect((await image("annee", false)).equals(await image("annee", true))).toBe(false);
    // La carte des prédictions aussi.
    expect((await image("predictions", false)).equals(await image("predictions", true))).toBe(false);
  });

  test("tout en .zip (les cartes ouvertes et le ticket) et en PDF", async ({ page }) => {
    const id = await compteAvecRecap(page);
    const zip = await page.request.get(`/api/editions/${id}/cartes/toutes`);
    expect(zip.status()).toBe(200);
    expect(zip.headers()["content-type"]).toMatch(/zip/);
    const noms = fichiersZip(await zip.body());
    expect(noms.some((n) => /ticket/i.test(n))).toBe(true);
    expect(noms.filter((n) => /suite/i.test(n))).toEqual([]);
    expect(noms.every((n) => /\.png$/.test(n))).toBe(true);

    const pdf = await page.request.get(`/api/editions/${id}/cartes/pdf`);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toBe("application/pdf");
    const corps = await pdf.body();
    expect(corps.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    // Le PDF sans secrets=1 ne contient pas mes réponses secrètes en clair.
    expect(corps.includes(MOT)).toBe(false);
  });

  test("sans compte, rien ; le récap de tout le monde seulement pour une édition publiée", async ({ page, browser }) => {
    const id = await compteAvecRecap(page);
    const visiteur = await browser.newContext();
    for (const chemin of ["annee/image", "ticket/image", "toutes", "pdf"])
      expect((await visiteur.request.get(`http://localhost:${process.env.PORT ?? 3000}/api/editions/${id}/cartes/${chemin}`)).status(), chemin).toBeGreaterThanOrEqual(400);
    await visiteur.close();
    // L'édition 2026 de la suite principale est aux propositions : pas encore de récap de tout le monde.
    expect((await page.request.get(`/api/editions/${id}/cartes/annee/image?tous=1`)).status()).toBeGreaterThanOrEqual(400);
  });
});

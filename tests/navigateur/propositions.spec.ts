import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, simulerCatalogue, simulerExtraits } from "./aide";

// Les propositions, comme un ami sur son téléphone : la piste des thèmes, les questions simples,
// les catégories (idées de l'équipe, déjà proposés, recherche dans les catalogues, titre libre),
// la cloche, les extraits musicaux, l'écran de fin et « Mes réponses ».
// L'édition 2026 est ouverte avant les tests (preparation.setup.ts). Les catalogues sont simulés.

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

const piste = (page: Page) => page.getByRole("list", { name: "Thèmes" });
const titre = (page: Page) => page.getByRole("heading", { level: 1 });
const enregistre = (page: Page) => page.getByRole("status").filter({ hasText: "Enregistré" });
const mur = (page: Page, nom: string) => page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: nom, exact: true }) });

test("la piste mène à chaque thème, l'adresse suit la question, le retour du téléphone revient en arrière", async ({ page }) => {
  await creerCompte(page, "piste");
  await page.goto("/jungles?q=suite");
  await expect(titre(page)).toHaveText("Note de ton année");
  await expect(piste(page).getByRole("button")).toHaveCount(9);
  await expect(piste(page).getByRole("button", { name: "Ton année : 0 sur 3" })).toHaveAttribute("aria-current", "step");

  await piste(page).getByRole("button", { name: /^Musique/ }).click();
  await expect(titre(page)).toHaveText("Artiste de l'année");
  await expect(page).toHaveURL(/\/jungles\?q=m-artiste$/);
  await piste(page).getByRole("button", { name: /^Cinéma/ }).click();
  await expect(titre(page)).toHaveText("Film de l'année");

  await page.goBack();
  await expect(titre(page)).toHaveText("Artiste de l'année");
  // Un lien vers une question ouvre cette question.
  await page.goto("/jungles?q=j-top");
  await expect(titre(page)).toHaveText("Jeu de l'année");
  await expect(page.getByText("Anonyme")).toBeVisible();
});

test("questions simples : la note passe toute seule à la suite, le mot et les choix s'enregistrent", async ({ page }) => {
  await creerCompte(page, "simple");
  await page.goto("/jungles?q=note");
  await page.getByRole("radio", { name: "8" }).click();
  await expect(enregistre(page)).toBeVisible();
  // Après une note, la question suivante arrive seule.
  await expect(titre(page)).toHaveText("Ton année en un mot");
  await expect(piste(page).getByRole("button", { name: "Ton année : 1 sur 3" })).toBeVisible();

  await page.locator("input[id^='mot-']").fill("Inoubliable");
  await page.locator("input[id^='mot-']").blur();
  await expect(enregistre(page)).toBeVisible();
  await expect(piste(page).getByRole("button", { name: "Ton année : 2 sur 3" })).toBeVisible();

  // Le mood est libre, avec des idées à toucher (17/12) : deux idées posées restent après rechargement.
  await page.goto("/jungles?q=mood");
  await expect(titre(page)).toHaveText("Ton mood");
  const humeurs = mur(page, "Idées").locator("button.tuile");
  await humeurs.nth(0).click();
  await expect(humeurs.nth(0)).toHaveAttribute("aria-pressed", "true");
  await humeurs.nth(1).click();
  await expect(page.getByRole("button", { name: /^Retirer / })).toHaveCount(2);
  await expect(enregistre(page)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: /^Retirer / })).toHaveCount(2);
  await page.goto("/jungles?q=note");
  await expect(page.getByRole("radio", { name: "8" })).toBeChecked();
});

test("catégorie : les idées de l'équipe se choisissent, trois au plus, et restent après rechargement", async ({ page }) => {
  await creerCompte(page, "idees");
  await page.goto("/jungles?q=m-artiste");
  const idees = mur(page, "Idées");
  await expect(idees.getByRole("button", { name: /^PLK/ })).toBeVisible();
  const tuiles = idees.locator("button.tuile");
  for (const i of [0, 1, 2]) {
    await tuiles.nth(i).click();
    await expect(tuiles.nth(i)).toHaveAttribute("aria-pressed", "true");
  }
  await expect(enregistre(page)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Retirer / })).toHaveCount(3);
  // Plein : la quatrième ne se pose pas, le champ le dit.
  await expect(tuiles.nth(3)).toHaveAttribute("aria-disabled", "true");
  await tuiles.nth(3).click({ force: true });
  await expect(page.getByText("C'est complet : 3 sur 3.", { exact: false })).toBeAttached();
  await expect(page.getByRole("button", { name: /^Retirer / })).toHaveCount(3);
  await expect(page.getByPlaceholder("C'est complet")).toBeDisabled();

  // Toucher un choix sur l'assiette le retire.
  const premier = (await page.getByRole("button", { name: /^Retirer / }).first().getAttribute("aria-label"))!;
  await page.getByRole("button", { name: premier }).click();
  await expect(page.getByRole("button", { name: /^Retirer / })).toHaveCount(2);
  await expect(enregistre(page)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: /^Retirer / })).toHaveCount(2);
  await expect(piste(page).getByRole("button", { name: "Musique : 1 sur 8" })).toBeVisible();
});

test("les idées de musique ont un bouton lecture : l'extrait joue, la barre s'affiche, on coupe", async ({ page }) => {
  await simulerExtraits(page);
  await creerCompte(page, "extrait");
  await page.goto("/jungles?q=m-artiste");
  const idees = mur(page, "Idées");
  const lecture = idees.getByRole("button", { name: "Écouter un extrait de PLK" });
  await expect(lecture).toBeVisible();
  // Choisir un artiste ne lance aucun son (le PO, 18/12).
  await idees.getByRole("button", { name: /^PLK/ }).click();
  await expect(idees.getByRole("button", { name: /^PLK/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".barre-lecture")).toBeHidden();
  await idees.getByRole("button", { name: /^PLK/ }).click();
  await expect(idees.getByRole("button", { name: /^PLK/ })).toHaveAttribute("aria-pressed", "false");
  // Le bouton lecture est à côté de l'affiche, pas dedans : écouter ne choisit pas.
  await lecture.click();
  const barre = page.locator(".barre-lecture");
  await expect(barre).toBeVisible();
  await expect(barre).toContainText("PLK");
  await expect(idees.getByRole("button", { name: "Arrêter l'extrait de PLK" })).toHaveAttribute("aria-pressed", "true");
  await expect(idees.getByRole("button", { name: /^PLK/ })).toHaveAttribute("aria-pressed", "false");
  await barre.getByRole("button", { name: "Couper le son" }).click();
  await expect(barre).toBeHidden();

  // Une autre question coupe le son.
  await lecture.click();
  await expect(barre).toBeVisible();
  await piste(page).getByRole("button", { name: /^Séries/ }).click();
  await expect(titre(page)).toHaveText("Série de l'année");
  await expect(barre).toBeHidden();
});

test("recherche dans le catalogue, puis un titre libre tapé à la main", async ({ page }) => {
  await simulerCatalogue(page, [
    { cle: "anilist:anime:1", type: "serie", titre: "Arcane", sousTitre: "Saison 2", annee: "2024" },
    { cle: "anilist:anime:2", type: "serie", titre: "Arcane : la suite", annee: "2026" },
  ]);
  await creerCompte(page, "cherche");
  await page.goto("/jungles?q=s-top");
  const champ = page.getByRole("textbox", { name: "Chercher ou écrire un titre" });
  await champ.fill("arc");
  const resultats = mur(page, "Résultats");
  await expect(resultats.getByRole("button", { name: "Arcane, Saison 2 · 2024" })).toBeVisible();
  await expect(page.getByText("Source :")).toContainText("Catalogue de test");

  // Un titre que les catalogues ne connaissent pas : on l'ajoute tel quel.
  await champ.fill("Ma série introuvable");
  await page.getByRole("button", { name: "Ajouter « Ma série introuvable »" }).click();
  await expect(page.getByRole("button", { name: "Retirer Ma série introuvable" })).toBeVisible();
  await expect(champ).toHaveValue("");
  await expect(enregistre(page)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Retirer Ma série introuvable" })).toBeVisible();
});

test("Culture & internet : la recherche propose vidéos et chaînes YouTube", async ({ page }) => {
  await simulerCatalogue(
    page,
    [
      { cle: "youtube:video:dQw4w9WgXcQ", type: "video", titre: "La vidéo de l'année", sousTitre: "Une chaîne" },
      { cle: "youtube:chaine:UC1234567890", type: "chaine", titre: "Une chaîne" },
    ],
    { nom: "YouTube", site: "https://www.youtube.com", mention: null },
  );
  await creerCompte(page, "youtube");
  await page.goto("/jungles?q=c-video");
  await expect(titre(page)).toHaveText("Vidéo, podcast ou documentaire de l'année");
  await page.getByRole("textbox", { name: "Chercher ou écrire un titre" }).fill("vidéo");
  const resultats = mur(page, "Résultats");
  await expect(resultats.getByRole("button", { name: "La vidéo de l'année, Une chaîne" })).toBeVisible();
  await expect(resultats.getByRole("button", { name: "Une chaîne", exact: true })).toBeVisible();
  await expect(page.getByText("Source :")).toContainText("YouTube");
  // Les miniatures sont carrées pour YouTube, comme pour la musique.
  await expect(resultats.locator(".tuile-image").first()).toHaveClass(/forme-carre/);
});

test("la cloche se pose sur les choix avant la question suivante", async ({ page }) => {
  await creerCompte(page, "cloche");
  await page.goto("/jungles?q=m-son");
  await mur(page, "Idées").locator("button.tuile").first().click();
  await expect(enregistre(page)).toBeVisible();
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await expect(page.locator(".plateau.ferme")).toBeVisible();
  await expect(titre(page)).toHaveText("Album de l'année");
});

test("mouvements réduits : pas de cloche, on passe tout de suite", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await creerCompte(page, "calme");
  await page.goto("/jungles?q=m-son");
  await mur(page, "Idées").locator("button.tuile").first().click();
  await expect(enregistre(page)).toBeVisible();
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await expect(titre(page)).toHaveText("Album de l'année");
  await expect(page.locator(".plateau.ferme")).toHaveCount(0);
});

test("Terminer : l'écran de fin, ce qui reste à faire, Mes réponses et retour à une question", async ({ page, isMobile }) => {
  await creerCompte(page, "merci");
  await page.goto("/jungles?q=pred");
  await expect(titre(page)).toHaveText("Ta prédiction");
  const champ = page.locator("input[id^='mot-']");
  await champ.fill("La bande au complet en 2027");
  await champ.blur();
  await expect(enregistre(page)).toBeVisible();
  await page.getByRole("button", { name: "Terminer" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Tes nominations sont envoyées." })).toBeVisible();
  await expect(page.getByRole("button", { name: "40 questions sans réponse" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Voir mes cartes" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Retour à l'accueil" })).toBeVisible();

  // Mes réponses : chaque ligne rouvre sa question.
  const ligne = page.getByRole("button", { name: /Ta prédiction/ });
  await expect(ligne).toContainText("La bande au complet en 2027");
  await expect(page.getByRole("button", { name: /Artiste de l'année/ })).toContainText("Pas de réponse");
  await ligne.click();
  await expect(titre(page)).toHaveText("Ta prédiction");

  // « questions sans réponse » mène à la première question à faire.
  await page.getByRole("button", { name: "Terminer" }).click();
  await page.getByRole("button", { name: "40 questions sans réponse" }).click();
  await expect(titre(page)).toHaveText("Note de ton année");

  // L'affiche montre l'avancement : sur l'accueil à l'ordinateur ; au téléphone, l'accueil laisse la place aux jeux
  // et l'avancement reste sur la page The Jungles (accueil.css, maquette du 19/12).
  await page.goto(isMobile ? "/jungles" : "/");
  await expect(page.getByText("1 / 41")).toBeVisible();
});

test("ordinateur : retour et Suivant au même endroit sur chaque sorte de question, à l'écran sans défiler", async ({ page, isMobile }) => {
  test.skip(isMobile, "au téléphone, la barre du bas est collée en bas de l'écran");
  await creerCompte(page, "boutons");
  // Écran d'ordinateur portable assez bas, comme Safari avec ses barres (le PO, 18/12).
  await page.setViewportSize({ width: 1470, height: 760 });
  const positions: Record<string, { haut: number; bas: number }> = {};
  // Une note, trois affiches, une seule affiche, des pochettes carrées, un membre.
  for (const q of ["note", "s-top", "s-lachee", "m-artiste", "j-temps", "b-perso"]) {
    await page.goto(`/jungles?q=${q}`);
    const bouton = page.locator(".bas-questions .bouton");
    await expect(bouton).toBeVisible();
    await expect(page.locator(".questionnaire .titre-question")).toBeVisible();
    const boite = (await bouton.boundingBox())!;
    positions[q] = { haut: Math.round(boite.y), bas: Math.round(boite.y + boite.height) };
    // La figurine animateur est posée en entier sur la page, sans case autour (le PO, 22/12 : un rectangle se voyait derrière elle).
    const fond = await page.locator(".animateur-scene").evaluate((e) => { const s = getComputedStyle(e); return `${s.backgroundColor} ${s.backgroundImage} ${s.overflow}`; });
    expect(fond, q).toBe("rgba(0, 0, 0, 0) none visible");
  }
  const hauts = new Set(Object.values(positions).map((p) => p.haut));
  expect(hauts.size, JSON.stringify(positions)).toBe(1);
  for (const [q, p] of Object.entries(positions)) expect(p.bas, `${q} : le bouton dépasse de l'écran`).toBeLessThanOrEqual(760);
});

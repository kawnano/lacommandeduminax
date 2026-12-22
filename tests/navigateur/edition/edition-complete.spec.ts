import postgres from "postgres";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, lancerEtape, nommerAdmin, npm, sansDefilementHorizontal, simulerCatalogue, simulerExtraits, ouvrirPorte } from "../aide";
import { cartesPropres } from "../cartes-aide";

// Une édition jouée de bout en bout, sur une base neuve (suite « edition », lancée à part) :
// un administrateur et trois amis ; propositions, nommés (avec retour aux propositions), vote,
// cérémonie (diaporama, bouton « Voir la vidéo » quand une vidéo YouTube gagne), palmarès publié,
// image du palmarès et récaps en cartes. Les tests se suivent : chacun reprend où le précédent s'arrête.

// Pas de nouvel essai automatique : la base a avancé, rejouer le début n'aurait pas de sens.
test.describe.configure({ mode: "serial", retries: 0 });
test.setTimeout(60_000);

const VIDEO = { cle: "youtube:video:dQw4w9WgXcQ", titre: "La vidéo de l'année", chaine: "Une chaîne" };
const FILMS = ["Film Alpha", "Film Bravo", "Film Charlie"];

type Joueur = { pseudo: string; contexte: BrowserContext; page: Page };
let admin: Joueur;
const amis: Joueur[] = [];

async function joueur(browser: Browser, prefixe: string, telephone = false): Promise<Joueur> {
  const contexte = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() },
    ...(telephone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
  });
  const page = await contexte.newPage();
  const pseudo = await creerCompte(page, prefixe);
  return { pseudo, contexte, page };
}

const enregistre = (page: Page) => page.getByRole("status").filter({ hasText: "Enregistré" });

/** Propose des titres libres dans une catégorie. */
async function proposerTitres(page: Page, code: string, titres: string[]) {
  await page.goto(`/jungles?q=${code}`);
  const champ = page.getByRole("textbox", { name: "Chercher ou écrire un titre" });
  for (const t of titres) {
    await champ.fill(t);
    await page.getByRole("button", { name: `Ajouter « ${t} »` }).click();
    await expect(page.getByRole("button", { name: `Retirer ${t}` })).toBeVisible();
  }
  await expect(enregistre(page)).toBeVisible();
}

/** Vote dans une catégorie : touche les nommés dans l'ordre du podium. */
async function voter(page: Page, code: string, ordre: string[]) {
  await page.goto(`/jungles?q=${code}`);
  for (const [i, nom] of ordre.entries()) {
    await page.locator("button.tuile").filter({ hasText: nom }).click();
    await expect(page.locator("button.tuile").filter({ hasText: nom })).toHaveAttribute("aria-label", new RegExp(`, ${["1er", "2e", "3e"][i]}$`));
  }
  await expect(enregistre(page)).toBeVisible();
}

test.beforeAll(async ({ browser }) => {
  npm("db:importer");
  admin = await joueur(browser, "orga");
  nommerAdmin(admin.pseudo);
  // Le dernier ami est sur un téléphone de 390 px.
  for (const [i, nom] of ["ours", "bob", "cyd"].entries()) amis.push(await joueur(browser, nom, i === 2));
  // Une vidéo YouTube déjà connue du site (les catalogues sont coupés pendant les tests).
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
  await sql`insert into oeuvre (cle, type, titre, sous_titre, source, url)
            values (${VIDEO.cle}, 'video', ${VIDEO.titre}, ${VIDEO.chaine}, 'youtube', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
            on conflict do nothing`;
  await sql.end();
});

test.afterAll(async () => {
  for (const j of [admin, ...amis]) await j?.contexte.close();
});

test("1. propositions : l'admin ouvre, les amis proposent", async () => {
  await admin.page.goto("/");
  await expect(admin.page.getByText("Les propositions ouvrent bientôt.")).toBeVisible();
  await lancerEtape(admin.page, "Ouvrir les propositions", "Annoncer les nommés");

  const titresParAmi = [FILMS, [FILMS[0], FILMS[1]], [FILMS[0]]];
  for (const [i, ami] of amis.entries()) {
    await proposerTitres(ami.page, "f-top", titresParAmi[i]);
    // La vidéo, trouvée par la recherche YouTube (simulée).
    await simulerCatalogue(ami.page, [{ cle: VIDEO.cle, type: "video", titre: VIDEO.titre, sousTitre: VIDEO.chaine }]);
    await ami.page.goto("/jungles?q=c-video");
    await ami.page.getByRole("textbox", { name: "Chercher ou écrire un titre" }).fill("vidéo");
    await ami.page.getByRole("button", { name: `${VIDEO.titre}, ${VIDEO.chaine}` }).click();
    await expect(ami.page.getByRole("button", { name: `Retirer ${VIDEO.titre}` })).toBeVisible();
    await expect(enregistre(ami.page)).toBeVisible();
    // Une idée de l'équipe en musique.
    await ami.page.goto("/jungles?q=m-artiste");
    await ami.page.getByRole("button", { name: /^PLK/ }).click();
    await expect(enregistre(ami.page)).toBeVisible();
    // Une note pour le récap.
    // Une note se donne d'un seul toucher : on attend que la page soit prête (un toucher avant serait perdu).
    await ami.page.goto("/jungles?q=note");
    await ami.page.waitForLoadState("networkidle");
    await ami.page.getByRole("radio", { name: String(6 + i) }).click();
    await expect(enregistre(ami.page)).toBeVisible();
  }
  // Ce que les autres ont proposé apparaît, avec le nombre de fois.
  await amis[2].page.goto("/jungles?q=f-top");
  await expect(amis[2].page.getByRole("button", { name: `${FILMS[1]}, proposé 2 fois` })).toBeVisible();

  await admin.page.goto("/admin");
  await expect(admin.page.getByRole("listitem", { name: new RegExp(`^${amis[0].pseudo} : 4 sur 41$`) })).toBeVisible();
});

test("2. nominations : les nommés s'affichent ; rouvrir les propositions puis réannoncer", async () => {
  await lancerEtape(admin.page, "Annoncer les nommés", "Ouvrir le vote");
  const ami = amis[0].page;
  // L'onglet The Jungles montre l'affiche ; son action ouvre les nommés.
  await ami.goto("/jungles");
  await ami.getByRole("link", { name: "Voir les nommés" }).click();
  await expect(ami).toHaveURL(/\/jungles\?q=nommes$/);
  await expect(ami.getByRole("heading", { level: 1, name: "Les nommés" })).toBeVisible();
  // Un thème par écran : on va jusqu'au cinéma.
  for (let i = 0; i < 10 && !(await ami.getByRole("heading", { level: 2, name: "Cinéma" }).isVisible()); i++) {
    await ami.getByRole("navigation", { name: "Thèmes" }).getByRole("button").last().click();
  }
  for (const f of FILMS) await expect(ami.getByText(f).first()).toBeVisible();
  // Plus de proposition possible.
  await ami.goto("/jungles?q=f-top");
  await expect(ami.getByRole("textbox", { name: "Chercher ou écrire un titre" })).toHaveCount(0);

  // Retour aux propositions (personne n'a voté), puis nouvelle annonce.
  await admin.page.goto("/admin");
  await admin.page.waitForLoadState("networkidle");
  await admin.page.getByRole("button", { name: "Rouvrir les propositions" }).click();
  await admin.page.getByRole("dialog", { name: "Rouvrir les propositions" }).getByRole("button", { name: "Confirmer" }).click();
  await expect(admin.page.getByRole("button", { name: "Annoncer les nommés" })).toBeVisible();
  await ami.goto("/jungles?q=f-top");
  await expect(ami.getByRole("button", { name: `Retirer ${FILMS[0]}` })).toBeVisible();
  await lancerEtape(admin.page, "Annoncer les nommés", "Ouvrir le vote");
});

test("3. vote : chacun fait son podium, secret, modifiable ; le téléphone tient en 390 px", async () => {
  await lancerEtape(admin.page, "Ouvrir le vote", "Lancer la cérémonie");
  const ordres = [
    [FILMS[0], FILMS[1]],
    [FILMS[0], FILMS[2]],
    [FILMS[1], FILMS[0]],
  ];
  for (const [i, ami] of amis.entries()) {
    await voter(ami.page, "f-top", ordres[i]);
    await voter(ami.page, "c-video", [VIDEO.titre]);
    await expect(ami.page.getByText("Secret")).toBeVisible();
  }
  // Les extraits marchent aussi dans le vote.
  const premier = amis[0].page;
  await simulerExtraits(premier);
  await premier.goto("/jungles?q=m-artiste");
  await premier.getByRole("button", { name: "Écouter un extrait de PLK" }).click();
  await expect(premier.locator(".barre-lecture")).toContainText("PLK");

  // Modifiable : retirer puis remettre, l'ordre suit.
  await premier.goto("/jungles?q=f-top");
  await premier.getByRole("button", { name: `Retirer ${FILMS[0]}` }).click();
  await expect(premier.locator("button.tuile").filter({ hasText: FILMS[1] })).toHaveAttribute("aria-label", /, 1er$/);
  await premier.locator("button.tuile").filter({ hasText: FILMS[0] }).click();
  await expect(premier.locator("button.tuile").filter({ hasText: FILMS[0] })).toHaveAttribute("aria-label", /, 2e$/);
  // Remettre l'ordre de départ : retirer le 1er (le 2e monte), puis le reposer.
  await premier.getByRole("button", { name: `Retirer ${FILMS[1]}` }).click();
  await expect(premier.locator("button.tuile").filter({ hasText: FILMS[0] })).toHaveAttribute("aria-label", /, 1er$/);
  await premier.locator("button.tuile").filter({ hasText: FILMS[1] }).click();
  await expect(premier.locator("button.tuile").filter({ hasText: FILMS[1] })).toHaveAttribute("aria-label", /, 2e$/);
  await expect(enregistre(premier)).toBeVisible();
  await premier.reload();
  await expect(premier.locator("button.tuile").filter({ hasText: FILMS[0] })).toHaveAttribute("aria-label", /, 1er$/);

  // Au téléphone : rien ne dépasse sur le côté.
  const tel = amis[2].page;
  await tel.goto("/jungles?q=f-top");
  await sansDefilementHorizontal(tel, "vote au téléphone");

  // Fin du vote : l'écran de fin.
  await tel.goto("/jungles?q=b-perso");
  // On attend que l'écran soit là avant de regarder s'il propose « Terminer » (sinon on attend un « Suivant » qui ne viendra pas).
  const terminer = tel.getByRole("button", { name: "Terminer" });
  const suite = tel.getByRole("button", { name: /Passer|Suivant/ });
  await expect(async () => {
    await expect(terminer.or(suite).first()).toBeVisible({ timeout: 2000 });
    if (!(await terminer.isVisible())) await suite.first().click({ timeout: 2000 });
    await expect(terminer).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await terminer.click();
  // Des questions passées : c'est dit d'abord, avec le bouton pour y retourner.
  await expect(tel.getByRole("heading", { level: 1, name: /^\d+ questions sans réponse$/ })).toBeVisible();
  await expect(tel.getByRole("button", { name: "Y répondre" })).toBeVisible();
  await expect(tel.getByRole("link", { name: "Voir mes cartes" })).toBeVisible();

  // L'admin voit qui a voté, pas pour qui.
  await admin.page.goto("/admin");
  await expect(admin.page.getByRole("heading", { level: 2, name: "Participation" })).toBeVisible();
  await expect(admin.page.getByText(FILMS[0])).toHaveCount(0);
});

test("4. cérémonie : l'admin seul voit les résultats ; diaporama et bouton « Voir la vidéo »", async () => {
  await lancerEtape(admin.page, "Lancer la cérémonie", "Publier les gagnants");
  // Les amis ne voient pas encore les résultats.
  const ami = amis[1].page;
  await ami.goto("/ceremonie");
  await expect(ami.getByText(FILMS[0])).toHaveCount(0);
  await ami.goto("/jungles");
  await expect(ami.getByText(FILMS[0])).toHaveCount(0);

  const page = admin.page;
  // YouTube n'est contacté qu'au clic sur « Voir la vidéo » ; ici il répond une page vide.
  const appelsYoutube: string[] = [];
  await page.route(/youtube(-nocookie)?\.com/, (route) => {
    appelsYoutube.push(route.request().url());
    return route.fulfill({ body: "<!doctype html><title>vidéo</title>", contentType: "text/html" });
  });
  await page.goto("/admin");
  await page.getByRole("link", { name: "Ouvrir le diaporama" }).click();
  await expect(page).toHaveURL(/\/ceremonie$/);
  await page.getByRole("button", { name: "Son", exact: true }).click();
  const compteur = page.getByLabel(/^Diapo \d+ sur \d+$/);
  const total = Number((await compteur.getAttribute("aria-label"))!.match(/sur (\d+)/)![1]);
  const voirVideo = page.getByRole("button", { name: "Voir la vidéo" });
  let vuFilm = false;
  for (let i = 0; i < total * 3 && !(await voirVideo.isVisible()); i++) {
    if (!vuFilm && (await page.getByText(FILMS[0]).first().isVisible())) vuFilm = true;
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(60);
  }
  await expect(voirVideo).toBeVisible();
  expect(appelsYoutube).toEqual([]);
  await voirVideo.click();
  const video = page.getByRole("dialog", { name: "Vidéo YouTube" });
  await expect(video).toBeVisible();
  await expect(video.locator("iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  await page.keyboard.press("Escape");
  await expect(video).toBeHidden();
  // Le film qui a gagné passe aussi dans le diaporama.
  for (let i = 0; i < total * 3 && !vuFilm; i++) {
    vuFilm = await page.getByText(FILMS[0]).first().isVisible();
    if (!vuFilm) await page.keyboard.press("ArrowLeft");
  }
  expect(vuFilm).toBe(true);
});

test("5. palmarès publié : tout le monde le voit, l'image se télécharge, le récap est prêt", async () => {
  await lancerEtape(admin.page, "Publier les gagnants");
  const ami = amis[0].page;
  // L'onglet The Jungles : l'affiche de 2026 mène aux gagnants.
  await ami.goto("/jungles");
  await ami.locator(".editions .affiche").getByRole("link", { name: "Voir les gagnants" }).click();
  await expect(ami).toHaveURL(/\/historique\/[0-9a-f-]{36}$/);
  await expect(ami.getByRole("heading", { level: 1, name: "The Jungles 2026" })).toBeVisible();
  await ami.getByRole("list", { name: "Thèmes" }).getByRole("button", { name: /^Cinéma/ }).click();
  const cinema = ami.getByRole("region", { name: "Cinéma" });
  await expect(cinema).toBeVisible();
  await expect(cinema.getByText(FILMS[0]).first()).toBeVisible();

  const image = await ami.request.get((await ami.getByRole("link", { name: "Télécharger l'image" }).getAttribute("href"))!);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");

  // Le récap de tout le monde : le paquet s'ouvre, sa carte de l'année se télécharge.
  const edition = ami.url().split("/").pop()!;
  await ami.getByRole("link", { name: "Voir le récap" }).click();
  await expect(ami.getByRole("heading", { name: "The Jungles 2026, tout le monde" })).toBeAttached();
  await expect(ami.locator("[data-carte='global']")).toBeAttached();
  const carteBande = await ami.request.get(`/api/editions/${edition}/cartes/global/image?tous=1`);
  expect(carteBande.status()).toBe(200);
  expect(carteBande.headers()["content-type"]).toBe("image/png");

  // 2026 rejoint les éditions passées.
  await ami.goto("/historique");
  await expect(ami.getByRole("link", { name: /The Jungles 2026/ })).toBeVisible();

  // Mon récap, complété après la cérémonie : « Toi et les autres » arrive face cachée, les cartes se téléchargent.
  await ami.goto("/profil");
  await (await ouvrirPorte(ami, "Souvenirs")).getByRole("link", { name: /Mon récap/ }).click();
  await expect(ami.getByRole("heading", { name: "Mon récap The Jungles 2026" })).toBeAttached();
  await expect(ami.getByText("Mon récap, complété après la cérémonie")).toBeVisible();
  await expect(ami.locator("[data-carte='autres']")).toBeAttached();
  await expect(ami.locator("[data-carte='suite']")).toHaveCount(0);
  for (const carte of ["global", "autres", "ticket"]) {
    const recap = await ami.request.get(`/api/editions/${edition}/cartes/${carte}/image`);
    expect(recap.status(), carte).toBe(200);
    expect(recap.headers()["content-type"]).toBe("image/png");
  }
});

test("6. récap après la cérémonie : « Toi et les autres » face cachée, Partager grisé, une touche la retourne", async () => {
  const ami = amis[0].page;
  await ami.goto("/profil");
  await (await ouvrirPorte(ami, "Souvenirs")).getByRole("link", { name: /Mon récap/ }).click();
  const main = ami.getByRole("navigation", { name: "Les cartes" });
  await main.getByRole("button", { name: /Toi et les autres/ }).click();
  const autres = ami.locator("[data-carte='autres']");
  await expect(autres).toHaveAttribute("data-cachee", "");
  // Les autres cartes arrivent déjà retournées : seule la nouvelle est cachée.
  await expect(ami.locator("[data-cachee]")).toHaveCount(1);
  await expect(ami.getByRole("button", { name: "Partager" })).toBeDisabled();
  await expect(ami.getByRole("button", { name: "Télécharger" })).toBeDisabled();

  await ami.getByRole("button", { name: "Retourner" }).click();
  await expect(autres).not.toHaveAttribute("data-cachee");
  await expect(ami.getByRole("button", { name: "Partager" })).toBeEnabled();
  // Retournée une fois, elle le reste sur cet appareil.
  await ami.reload();
  await expect(ami.locator("[data-carte='autres']")).toBeAttached();
  await expect(ami.locator("[data-cachee]")).toHaveCount(0);

  // Au téléphone (390 px), avec les marques Gagnant et Nommé : chaque carte reste propre.
  const tel = amis[2].page;
  await tel.goto("/profil");
  await (await ouvrirPorte(tel, "Souvenirs")).getByRole("link", { name: /Mon récap/ }).click();
  await expect(tel.locator("[data-carte]").first()).toBeAttached();
  await sansDefilementHorizontal(tel, "récap après la cérémonie, 390 px");
  const boutons = tel.getByRole("navigation", { name: "Les cartes" }).getByRole("button");
  for (let i = 0; i < (await boutons.count()); i++) {
    await boutons.nth(i).click();
    await expect(boutons.nth(i)).toHaveAttribute("aria-current", "true");
    if (await tel.getByRole("button", { name: "Retourner" }).isVisible()) await tel.getByRole("button", { name: "Retourner" }).click();
    await cartesPropres(tel);
  }
});

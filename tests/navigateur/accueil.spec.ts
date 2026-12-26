import { expect, test } from "@playwright/test";
import phrases from "../../src/components/accueil/phrases.json";
import { adresseAuHasard, creerCompte } from "./aide";

const EMOJI = /\p{Extended_Pictographic}/u;
/** Le rouge d'action du comptoir (`--action`). */
const ROUGE_ACTION = "rgb(198, 42, 27)";

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

async function sansDefilementHorizontal(page: import("@playwright/test").Page) {
  const largeurs = await page.evaluate(() => ({ contenu: document.documentElement.scrollWidth, ecran: window.innerWidth }));
  expect(largeurs.contenu).toBeLessThanOrEqual(largeurs.ecran);
}

test("la page d'accueil affiche le nom du site et invite à créer un compte", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/La Commande du Minax/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("La Commande du Minax");
  await expect(page.getByRole("link", { name: "Créer mon compte" })).toBeVisible();
  await sansDefilementHorizontal(page);
});

test("le design system « Le comptoir » est chargé, police servie par notre serveur", async ({ page }) => {
  const externes: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost") && !r.url().startsWith("data:")) externes.push(r.url());
  });
  await page.goto("/");
  const fond = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(fond).toBe("rgb(228, 232, 234)");
  // `document.fonts.ready` peut se résoudre avant que la police ait commencé à charger : on attend qu'elle soit prête.
  await expect.poll(() => page.evaluate(() => document.fonts.check("16px Geologica"))).toBe(true);
  expect(externes).toEqual([]);
});

test("les pages publiques n'ont ni emoji ni défilement horizontal", async ({ page }) => {
  for (const chemin of ["/", "/connexion", "/inscription", "/reinitialiser"]) {
    await page.goto(chemin);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.locator("body").innerText(), chemin).not.toMatch(EMOJI);
    await sansDefilementHorizontal(page);
  }
});

test("la connexion propose la passkey d'abord, le mot de passe en secours", async ({ page }) => {
  await page.goto("/connexion");
  await expect(page.getByRole("button", { name: /^Entrer (avec|sans)/ })).toBeVisible();
  await page.getByRole("button", { name: "Avec un mot de passe" }).click();
  await expect(page.getByRole("textbox", { name: "Pseudo" })).toBeVisible();
});

test("une page réservée renvoie vers la connexion", async ({ page }) => {
  await page.goto("/jungles");
  await expect(page.locator("main").getByRole("link", { name: "Se connecter" })).toBeVisible();
});

test("le logo fait tourner les têtes de la bande, et reste fixe si les mouvements sont réduits", async ({ page }) => {
  await page.goto("/");
  const toile = page.locator(".haut .logo-bande canvas");
  const dessin = () => toile.evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  await expect(toile).toHaveAttribute("data-pret", "");
  const avant = await dessin();
  await expect.poll(dessin).not.toBe(avant);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(toile).toHaveAttribute("data-pret", "");
  const fixe = await dessin();
  await page.waitForTimeout(400);
  expect(await dessin()).toBe(fixe);
});

test("visiteur : une seule action rouge, créer son compte ; se connecter en second", async ({ page, isMobile }) => {
  await page.goto("/");
  const creer = page.getByRole("link", { name: "Créer mon compte" });
  const connecter = page.locator("main").getByRole("link", { name: "Se connecter" });
  await expect(creer).toBeVisible();
  await expect(connecter).toBeVisible();

  // Règle du comptoir : le rouge est réservé à l'action principale, une seule par écran.
  const rouges = await page.locator("main a, main button").evaluateAll(
    (els, rouge) => els.filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).backgroundColor === rouge).map((e) => e.textContent?.trim()),
    ROUGE_ACTION,
  );
  expect(rouges).toEqual(["Créer mon compte"]);

  // Les trois temps des awards sont montrés avant même d'avoir un compte.
  await expect(page.getByRole("list", { name: "Les étapes" }).getByRole("listitem")).toHaveCount(3);

  // Les deux sur une ligne : dans une colonne étroite (téléphone, affiche à gauche des jeux sur ordinateur),
  // le bouton rouge prend la place qui reste à côté de « Se connecter » ; dans une large, il garde sa taille.
  const colonne = await page.locator(".affiche-actions").evaluate((m) => m.clientWidth);
  const [b, c] = [(await creer.boundingBox())!, (await connecter.boundingBox())!];
  expect(Math.abs(b.y + b.height / 2 - (c.y + c.height / 2))).toBeLessThan(4);
  if (isMobile || colonne < 480) expect(b.width + c.width).toBeGreaterThanOrEqual(colonne * 0.85);
  else expect(b.width).toBeLessThan(colonne / 2);

  await creer.click();
  await expect(page).toHaveURL(/\/inscription$/);
  await page.goto("/");
  await connecter.click();
  await expect(page).toHaveURL(/\/connexion$/);
});

test("une figurine de l'affiche dit sa phrase, un toucher en fait parler une autre", async ({ page }) => {
  await page.goto("/");
  const affiche = page.locator(".affiche");
  const bulle = affiche.locator(".gs-bulle");
  const textes = phrases.map((p) => p.phrase);
  await expect(bulle).toHaveCount(1);
  // La scène est chargée (la bonne forme pour cet écran), et la bulle tient dans l'affiche.
  await expect.poll(() => affiche.locator(".gs-scene img").evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const cadre = (await affiche.boundingBox())!;
  const b = (await bulle.boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(cadre.x);
  expect(b.y).toBeGreaterThanOrEqual(cadre.y);
  expect(b.x + b.width).toBeLessThanOrEqual(cadre.x + cadre.width);
  expect(b.y + b.height).toBeLessThanOrEqual(cadre.y + cadre.height);
  const avant = (await bulle.textContent())!;
  expect(textes).toContain(avant);
  const parler = page.getByRole("button", { name: "Une autre phrase" });
  const zone = (await parler.boundingBox())!;
  await parler.click({ position: { x: zone.width / 2, y: zone.height / 2 } });
  await expect.poll(() => bulle.textContent()).not.toBe(avant);
  expect(textes).toContain(await bulle.textContent());
  await sansDefilementHorizontal(page);
});

test("chaque phrase tient dans l'affiche sans couvrir le titre, et tout le monde répond quand il le faut", async ({ page }) => {
  await page.goto("/");
  const affiche = page.locator(".affiche");
  const bulle = affiche.locator(".gs-bulle");
  const choeur = affiche.locator(".gs-choeur");
  const parler = page.getByRole("button", { name: "Une autre phrase" });
  // La bulle arrive une fois la page posée : on mesure l'affiche après.
  await expect(bulle).toHaveCount(1);
  const cadre = (await affiche.boundingBox())!;
  const titre = (await affiche.locator(".enseigne").boundingBox())!;
  const vues = new Set<string>();
  for (let i = 0; i < phrases.length; i++) {
    const texte = (await bulle.textContent())!;
    vues.add(texte);
    const reponse = phrases.find((p) => p.phrase === texte)!.reponse;
    if (reponse) await expect(choeur).toHaveText(reponse);
    else await expect(choeur).toHaveCount(0);
    for (const b of reponse ? [bulle, choeur] : [bulle]) {
      // La place finale, sans attendre la fin de l'animation d'arrivée (elle grossit depuis le milieu de la bulle).
      const place = await b.evaluate((e) => {
        e.style.animation = "none";
        const { left, right, top, bottom } = e.getBoundingClientRect();
        return { left, right, top, bottom };
      });
      expect(place.left, texte).toBeGreaterThanOrEqual(cadre.x);
      expect(place.right, texte).toBeLessThanOrEqual(cadre.x + cadre.width);
      expect(place.top, texte).toBeGreaterThanOrEqual(titre.y + titre.height + 3);
      expect(place.bottom, texte).toBeLessThanOrEqual(cadre.y + cadre.height);
    }
    await parler.click({ position: { x: cadre.width / 2, y: cadre.height / 2 } });
    await expect(bulle).not.toHaveText(texte);
  }
  expect([...vues].sort()).toEqual(phrases.map((p) => p.phrase).sort());
});

test("retour sur l'accueil : la scène et les phrases sont toujours là", async ({ page }) => {
  await creerCompte(page, "retour");
  await page.goto("/");
  const affiche = page.locator(".affiche").filter({ visible: true });
  await expect(affiche.locator(".gs-bulle")).toHaveCount(1);
  // Next garde l'accueil caché pendant qu'on est ailleurs, puis le remontre.
  const menu = page.getByRole("navigation", { name: "Navigation principale" }).filter({ visible: true });
  for (const ailleurs of ["The Jungles", "Jeux"]) {
    await menu.getByRole("link", { name: ailleurs }).click();
    await expect(page).not.toHaveURL(/\/$/);
    await page.getByRole("link", { name: "La Commande du Minax" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(affiche.locator(".gs-scene img")).toBeVisible();
    await page.getByRole("button", { name: "Une autre phrase" }).click();
    await expect(affiche.locator(".gs-bulle")).toHaveCount(1);
  }
});

test("membre : l'accueil = l'affiche des Jungles et la rangée des jeux", async ({ page, isMobile }) => {
  const pseudo = await creerCompte(page, "accueil");
  // Les parties que d'autres tests ouvrent en même temps peuvent être dans le carrousel : elles n'y bougent plus, et ne comptent pas comme des jeux.
  await page.route("**/api/presence*", (r) => r.abort());
  await page.goto("/");
  // Pas de « Salut » : le pseudo est sur le rond du profil, l'affiche prend toute la place.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("La Commande du Minax");
  await expect(page.getByRole("link", { name: `Mon profil (${pseudo})` })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /The Jungles/ })).toBeVisible();
  await expect(page.getByText("Au comptoir")).toHaveCount(0);
  // 2025 n'est plus sur l'affiche : il a sa carte dans l'onglet The Jungles.
  await expect(page.getByRole("link", { name: "Revoir 2025" })).toHaveCount(0);

  // Les jeux : une affiche par jeu (le PO, 19/12), qui dit à combien on joue ; le contrat pour les membres ; Inviter et Tout voir au bout.
  const rangee = page.getByRole("region", { name: "Jeux" });
  await expect(rangee).toBeVisible();
  const cartes = rangee.locator(".carte-jeu:not([data-partie])");
  for (const nom of ["Le contrat", "La course du rat", "La lucarne", "Le poids lourd", "Le bal masqué", "Plus ou moins", "Les neuf vies", "La tour du Roi gobelin", "La balance", "Dernier étage", "La file", "Le nain et les 5 questions", "Tierlist", "Inviter"])
    await expect(cartes.filter({ hasText: nom })).toHaveCount(1);
  await expect(cartes).toHaveCount(15);
  await expect(rangee.getByRole("heading")).toHaveCount(0);
  await expect(rangee.locator(".carte-jeu[data-jeu=course] .cj-joueurs")).toHaveText("Seul");
  await expect(cartes.and(page.locator("[data-jeu=file]")).locator(".cj-joueurs")).toHaveText("2 à 12");
  await expect(cartes.and(page.locator("[data-jeu=file]")).locator(".cj-direct")).toHaveText("En direct");
  await expect(rangee.getByRole("link", { name: "Tout voir" })).toHaveAttribute("href", "/jeux");

  // Le menu : 5 entrées (le Bazar : avec un compte), en icônes en bas au téléphone, en texte dans le haut sur ordinateur. Admin est dans le profil.
  const menu = page.getByRole("navigation", { name: "Navigation principale" }).filter({ visible: true });
  await expect(menu).toHaveCount(1);
  await expect(menu).toHaveClass(isMobile ? /barre/ : /menu/);
  await expect(menu.getByRole("link")).toHaveText(["Accueil", "The Jungles", "Recos", "Jeux", "Bazar"]);
  await expect(menu.getByRole("link", { name: "Accueil" })).toHaveAttribute("aria-current", "page");

  // L'essentiel tient sans défiler : l'affiche et la rangée de cartes sont dans l'écran.
  const bas = await page.evaluate(() => window.innerHeight - (document.querySelector<HTMLElement>("nav.barre.fixe")?.getBoundingClientRect().height ?? 0));
  for (const w of [page.locator(".affiche"), cartes.first()]) {
    const boite = (await w.boundingBox())!;
    expect(boite.y + boite.height).toBeLessThanOrEqual(bas + 1);
  }
  await sansDefilementHorizontal(page);

  // Le numéro de l'édition : un tampon rond « II » au coin bas droit du titre, qui reste dans l'affiche (le PO, 22/12).
  const tampon = page.locator(".affiche .nom-edition-tampon");
  await expect(tampon).toHaveText("II");
  const [t, a] = [(await tampon.boundingBox())!, (await page.locator(".affiche").boundingBox())!];
  expect(t.x + t.width).toBeLessThanOrEqual(a.x + a.width);
  expect(t.y).toBeGreaterThanOrEqual(a.y);
  const titre = (await page.locator(".affiche .affiche-nom").boundingBox())!;
  expect(t.x, "à droite du titre").toBeGreaterThan(titre.x + titre.width * 0.75);
  expect(t.y + t.height / 2, "en bas du titre").toBeGreaterThan(titre.y + titre.height * 0.6);

  // Le carrousel tourne en cercle (le PO, 21/12) : une seule affiche au milieu, nette ; ses deux voisines floues ; les autres cachées.
  // Après la dernière vient la première, sans retour en arrière. (Mouvements réduits : il ne tourne pas seul pendant le test.)
  await page.emulateMedia({ reducedMotion: "reduce" });
  const centre = rangee.locator("li[data-centre]");
  await expect(centre).toHaveCount(1);
  await expect(rangee.locator("li:not([data-centre])").filter({ visible: true })).toHaveCount(2);
  const auMilieu = () => rangee.locator(".carrousel-jeux").evaluate((u) => [...u.children].findIndex((li) => li.hasAttribute("data-centre")));
  const premier = await auMilieu();
  const nombre = await rangee.locator(".carrousel-jeux > li").count();
  const cercle = rangee.locator(".carrousel-jeux");
  for (let i = 0; i < nombre; i++) {
    await cercle.evaluate((u) => u.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
  }
  await expect.poll(auMilieu).toBe(premier);
  // Toucher une voisine l'amène au milieu, sans l'ouvrir.
  const droite = (await centre.boundingBox())!;
  await page.mouse.click(droite.x + droite.width + 24, droite.y + droite.height / 2);
  await expect.poll(auMilieu).not.toBe(premier);
  await expect(page).toHaveURL(/\/$/);

  // L'affiche du milieu mène à son jeu.
  await rangee.locator(".carte-jeu[data-jeu=tierlist]").evaluate((c) => c.closest("li")!.setAttribute("data-cible", ""));
  for (let i = 0; i < nombre && !(await rangee.locator("li[data-centre][data-cible]").count()); i++)
    await rangee.locator(".carrousel-jeux").evaluate((u) => u.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })));
  await centre.locator(".carte-jeu").click();
  await expect(page).toHaveURL(/\/tierlist$/);
  await expect(menu.getByRole("link", { name: "Jeux" })).toHaveAttribute("aria-current", "page");
});

test("membre : la page The Jungles montre une carte par édition", async ({ page }) => {
  await creerCompte(page, "editions");
  await page.goto("/jungles");
  const menu = page.getByRole("navigation", { name: "Navigation principale" }).filter({ visible: true });
  await expect(menu.getByRole("link", { name: "The Jungles" })).toHaveAttribute("aria-current", "page");
  // Pas de gros titre : l'onglet allumé suffit (le PO, 18/12) ; le titre reste pour les lecteurs d'écran.
  await expect(page.getByRole("heading", { level: 1, name: "The Jungles" })).toHaveClass(/cache/);
  // L'édition en cours : la même affiche que l'accueil, sans les phrases, avec son action.
  await expect(page.locator(".editions .affiche")).toBeVisible();
  await expect(page.locator(".editions .affiche .gs-bulle")).toHaveCount(0);
  // 2025 : sa carte, terminée, avec les gagnants et le récap. La 1re édition n'a pas de tampon (le PO, 17/12).
  const carte = page.locator(".carte-edition").filter({ hasText: "2025" });
  await expect(carte).toBeVisible();
  await expect(carte.getByText("Terminée")).toBeVisible();
  await expect(carte.locator(".nom-edition-tampon")).toHaveCount(0);
  // L'année reste sous le titre, pas au milieu de la carte.
  const [titre, annee] = [(await carte.locator(".affiche-nom").boundingBox())!, (await carte.locator(".affiche-annee").boundingBox())!];
  expect(annee.y - (titre.y + titre.height)).toBeLessThan(40);
  await expect(carte.getByRole("link", { name: "Le récap" })).toHaveAttribute("href", /^\/recap\/bande\//);
  await sansDefilementHorizontal(page);
  await carte.getByRole("link", { name: "Les gagnants" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /The Jungles 2025/ })).toBeVisible();
  await expect(menu.getByRole("link", { name: "The Jungles" })).toHaveAttribute("aria-current", "page");
});

test("sans compte, sur ordinateur : l'affiche des Jungles, seule sur la page, garde la forme de la scène", async ({ page }) => {
  for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/jungles");
    const cadre = page.locator(".editions .affiche");
    await expect(cadre).toBeVisible();
    const affiche = (await cadre.boundingBox())!;
    // Trop large, la scène ne montre plus que le haut du rideau : les figurines sortent du cadre.
    expect(affiche.width / affiche.height, `${width} x ${height}`).toBeLessThan(1.1);
    await sansDefilementHorizontal(page);
  }
});

test("l'écran Jeux : le code d'une partie en haut, les classements, puis toutes les affiches", async ({ page }) => {
  await page.goto("/jeux");
  await expect(page.getByRole("heading", { level: 1, name: "Jeux" })).toHaveClass(/cache/);
  const grille = page.locator(".grille-jeux .carte-jeu");
  // Sans compte : pas de contrat ; tous les autres jeux, dans une seule grille, chacun avec à combien on joue.
  await expect(grille).toHaveCount(12);
  await expect(grille.locator(".cj-joueurs")).toHaveCount(12);
  await expect(grille.filter({ hasText: "Le contrat" })).toHaveCount(0);
  await expect(grille.filter({ hasText: "Dernier étage" }).locator(".cj-joueurs")).toHaveText("1 à 8");
  await sansDefilementHorizontal(page);
  await expect(grille.filter({ hasText: "La balance" })).toHaveAttribute("href", "/jouer");
  await expect(grille.filter({ hasText: "La file" })).toHaveAttribute("href", "/jouer/file");
  await expect(grille.filter({ hasText: "La course du rat" })).toHaveAttribute("href", "/jeux/course-du-rat");
  // Le code : quatre places, la dernière lettre fait entrer.
  const code = page.getByRole("textbox", { name: "Code d'une partie" });
  await code.pressSequentially("ab1c");
  await expect(page.locator(".rp-places")).toHaveText("ABC");
  await expect(page).toHaveURL(/\/jeux$/);
  await code.press("d");
  await expect(page).toHaveURL(/\/jouer\/ABCD$/);
  await expect(page.getByRole("heading", { name: "Ce code n'existe plus" })).toBeVisible();
  // De retour, les places sont vides, et on reste sur Jeux.
  await page.goBack();
  await expect(code).toHaveValue("");
  await expect(page).toHaveURL(/\/jeux$/);
  // Un lien d'invitation collé vaut son code.
  await code.evaluate((champ) => {
    const presse = new DataTransfer();
    presse.setData("text", "Viens : https://lacommandeduminax.com/jouer/KBXT");
    champ.dispatchEvent(new ClipboardEvent("paste", { clipboardData: presse, bubbles: true, cancelable: true }));
  });
  await expect(page).toHaveURL(/\/jouer\/KBXT$/);
});

test("les classements, à un geste depuis Jeux : un tableau par jeu qui en a un", async ({ page }) => {
  await page.goto("/jeux");
  await page.getByRole("link", { name: "Classements" }).click();
  await expect(page).toHaveURL(/\/jeux\/classements$/);
  await expect(page.getByRole("heading", { level: 1, name: "Classements" })).toBeVisible();
  for (const [titre, lien] of [
    ["La course du rat", "/jeux/course-du-rat"],
    ["La lucarne", "/jeux/lucarne"],
    ["Plus ou moins", "/jeux/plus-ou-moins"],
    ["Les neuf vies", "/jeux/neuf-vies"],
  ]) {
    const tableau = page.getByRole("region", { name: titre });
    await expect(tableau).toBeVisible();
    await expect(tableau.getByRole("link", { name: "Jouer" })).toHaveAttribute("href", lien);
    await expect(tableau.getByText("Classement indisponible")).toHaveCount(0);
  }
  await sansDefilementHorizontal(page);
  await page.getByRole("link", { name: "Retour aux jeux" }).click();
  await expect(page).toHaveURL(/\/jeux$/);
});

test("Tout voir passe au centre puis ouvre la grille", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".affiche .gs-bulle")).toHaveCount(1);
  const catalogue = page.getByRole("region", { name: "Jeux" }).getByRole("link", { name: "Tout voir" });
  await catalogue.click();
  await expect(page.locator("li[data-centre] [data-jeu=catalogue]")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await catalogue.click();
  await expect(page).toHaveURL(/\/jeux$/);
  await expect(page.locator(".grille-jeux")).toBeVisible();
});

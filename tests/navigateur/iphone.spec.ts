import { expect, test, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, PAGES_CONNECTEES, PAGES_PUBLIQUES, sansDefilementHorizontal } from "./aide";

// Ce que l'iPhone (Safari) punit en premier : zoom forcé sur les petits champs, doigts trop gros
// pour les petites cibles, menu du bas qui cache la fin de la page, défilement de côté.
// Ces tests tournent dans les deux projets ; ceux propres au téléphone sont sautés sur ordinateur.

const EMOJI = /\p{Extended_Pictographic}/u;
const CIBLE_MIN = 44;

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

/** Boutons, liens et champs visibles plus petits que 44 px (les champs pièges cachés de 1 px sont ignorés). */
function ciblesTropPetites(page: Page) {
  return page.evaluate((min) => {
    const trouvees: string[] = [];
    const selecteur = "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab]";
    for (const el of document.querySelectorAll<HTMLElement>(selecteur)) {
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none" || el.closest("[aria-hidden=true], [inert]")) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 2 || r.height <= 2) continue;
      // Une case à cocher ou un bouton radio compte avec son étiquette, qui reçoit aussi le doigt.
      const zone = (el as HTMLInputElement).labels?.[0]?.getBoundingClientRect() ?? r;
      // Une zone de toucher agrandie sans se voir (::before posé en absolu, bords négatifs) compte aussi.
      const avant = getComputedStyle(el, "::before");
      const deborde = (v: string) => (avant.position === "absolute" && v.endsWith("px") ? Math.max(0, -parseFloat(v)) : 0);
      let largeur = Math.max(r.width + deborde(avant.left) + deborde(avant.right), zone.width);
      const hauteur = Math.max(r.height + deborde(avant.top) + deborde(avant.bottom), zone.height);
      // Une rangée qui n'a pas la place (les 10 thèmes de la piste sur 390 px) : la cible doit couvrir toute sa colonne.
      const colonne = el.parentElement?.tagName === "LI" ? el.parentElement.getBoundingClientRect().width : 0;
      if (colonne && colonne < min && largeur >= colonne - 0.5) largeur = min;
      if (largeur < min - 0.5 || hauteur < min - 0.5) {
        const nom = (el.getAttribute("aria-label") ?? el.textContent ?? el.getAttribute("name") ?? "").trim().slice(0, 30);
        trouvees.push(`${el.tagName.toLowerCase()} « ${nom} » ${Math.round(largeur)}×${Math.round(hauteur)}`);
      }
    }
    return trouvees;
  }, CIBLE_MIN);
}

/** Champs de saisie visibles dont le texte fait moins de 16 px : Safari zoome toute la page dessus. */
function champsQuiFontZoomer(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), select, textarea")]
      .filter((el) => el.getBoundingClientRect().width > 2 && getComputedStyle(el).visibility !== "hidden")
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
      .map((el) => `${el.getAttribute("name") ?? el.tagName} : ${getComputedStyle(el).fontSize}`),
  );
}

test("le zoom reste permis", async ({ page }) => {
  await page.goto("/");
  const viewport = await page.locator('meta[name="viewport"]').getAttribute("content");
  expect(viewport).toContain("width=device-width");
  expect(viewport).not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/);
});

test("pages publiques : cibles de 44 px et champs sans zoom forcé", async ({ page }) => {
  for (const chemin of PAGES_PUBLIQUES) {
    await page.goto(chemin);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect.soft(await ciblesTropPetites(page), `${chemin} : cibles trop petites`).toEqual([]);
    expect.soft(await champsQuiFontZoomer(page), `${chemin} : champs qui font zoomer`).toEqual([]);
  }
  // Les champs du mot de passe n'apparaissent qu'au choix « mot de passe ».
  await page.goto("/connexion");
  await page.getByRole("button", { name: "Avec un mot de passe" }).click();
  await expect(page.getByRole("textbox", { name: "Pseudo" })).toBeVisible();
  expect.soft(await ciblesTropPetites(page), "/connexion (mot de passe) : cibles trop petites").toEqual([]);
  expect.soft(await champsQuiFontZoomer(page), "/connexion (mot de passe) : champs qui font zoomer").toEqual([]);

  await page.goto("/inscription");
  await page.getByRole("button", { name: "Mot de passe à la place" }).click();
  await expect(page.getByLabel("Mot de passe").filter({ visible: true })).toBeVisible();
  expect.soft(await ciblesTropPetites(page), "/inscription (mot de passe) : cibles trop petites").toEqual([]);
  expect.soft(await champsQuiFontZoomer(page), "/inscription (mot de passe) : champs qui font zoomer").toEqual([]);
});

test("pages connectées : cibles de 44 px, champs sans zoom, ni emoji ni défilement de côté", async ({ page }) => {
  // Pseudo le plus long permis (30 caractères) : il ne doit élargir aucune page.
  await creerCompte(page, "iphone", 30);
  for (const chemin of PAGES_CONNECTEES) {
    await page.goto(chemin);
    await expect(page.locator("main")).toBeVisible();
    // Chaque page annonce son titre aux lecteurs d'écran.
    await expect.soft(page.getByRole("heading", { level: 1 }), `${chemin} : titre de la page`).toHaveCount(1);
    expect.soft(await ciblesTropPetites(page), `${chemin} : cibles trop petites`).toEqual([]);
    expect.soft(await champsQuiFontZoomer(page), `${chemin} : champs qui font zoomer`).toEqual([]);
    expect.soft(await page.locator("body").innerText(), `${chemin} : emoji`).not.toMatch(EMOJI);
    await sansDefilementHorizontal(page, chemin);
  }
});

test("au téléphone, le menu du bas reste en bas et ne cache pas la fin de la page", async ({ page, isMobile }) => {
  test.skip(!isMobile, "menu du bas : téléphone seulement");
  await creerCompte(page, "menu");
  // Pendant les questions (/jungles?q=…), le menu du bas laisse la place à la barre des questions : voir navigation.spec.ts.
  for (const chemin of PAGES_CONNECTEES) {
    await page.goto(chemin);
    // Le menu s'affiche tout de suite, puis son exemplaire définitif (onglet en cours marqué) prend sa place : on attend l'échange.
    const menu = page.locator("nav.barre.fixe");
    await expect(menu, chemin).toHaveCount(1);
    // L'accueil d'un jeu (ex. /contrat sans contrat en cours) couvre tout l'écran, menu compris, exprès (jeux.css) :
    // le menu, derrière, ne se voit pas et ne s'atteint pas (navigation.css).
    await expect(page.locator("main :is(h1,h2)").filter({ visible: true }).first(), chemin).toBeVisible();
    if (await page.locator(".j-accueil").filter({ visible: true }).count()) {
      await expect(menu, chemin).toBeHidden();
      continue;
    }
    await expect(menu, chemin).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(() => Math.abs(window.scrollY + window.innerHeight - document.documentElement.scrollHeight) < 2);
    const p = await page.evaluate(() => {
      const nav = document.querySelector("nav.barre.fixe")!.getBoundingClientRect();
      const main = document.querySelector("main")!;
      // Ce qui est replié (le détail de la commande du jour) n'est pas une fin de page.
      // Le décor du profil (la scène de la figurine) va jusqu'en bas de l'écran, derrière le menu : seul ce qui se lit et se touche compte.
      const elements = [...main.querySelectorAll<HTMLElement>("*")].filter((e) => e.getBoundingClientRect().height > 0 && e.checkVisibility({ visibilityProperty: true }) && getComputedStyle(e).position !== "fixed" && getComputedStyle(e).position !== "sticky" && !e.closest(".j-accueil,.j-salon,.loge-estrade") && !e.matches(".loge,.loge-identite"));
      const finContenu = Math.max(...elements.map((e) => e.getBoundingClientRect().bottom));
      return { hautMenu: nav.top, basMenu: nav.bottom, finContenu, ecran: window.innerHeight };
    });
    // Le menu flotte juste au-dessus du bord, entier (docs/design/navigation/progression.md, validé par le PO le 21/12).
    expect(p.ecran - p.basMenu, `${chemin} : le menu sort de l'écran`).toBeGreaterThanOrEqual(0);
    expect(p.ecran - p.basMenu, `${chemin} : le menu n'est plus en bas de l'écran`).toBeLessThanOrEqual(12);
    expect(p.finContenu, `${chemin} : la fin de la page passe sous le menu`).toBeLessThanOrEqual(p.hautMenu + 1);
    // Chaque entrée du menu se touche facilement.
    for (const lien of await menu.getByRole("link").all()) {
      const r = (await lien.boundingBox())!;
      expect(Math.min(r.width, r.height), `${chemin} : entrée du menu trop petite`).toBeGreaterThanOrEqual(CIBLE_MIN - 0.5);
    }
  }
});

test("mouvements réduits : rien ne tourne en boucle", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const parcours = [...PAGES_PUBLIQUES.map((c) => ({ c, connecte: false })), ...PAGES_CONNECTEES.map((c) => ({ c, connecte: true }))];
  for (const { c: chemin, connecte } of parcours) {
    if (connecte && !(await page.context().cookies()).length) await creerCompte(page, "calme");
    await page.goto(chemin);
    // Attaché plutôt que visible : le <main> d'un jeu plein écran n'a pas de taille (tout y est posé par-dessus).
    await expect(page.locator("main")).toBeAttached();
    const enBoucle = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity)
        .map((a) => (a as CSSAnimation).animationName ?? "animation"),
    );
    expect.soft(enBoucle, `${chemin} : animations en boucle`).toEqual([]);
  }
});

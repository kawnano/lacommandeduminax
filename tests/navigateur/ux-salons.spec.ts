import { expect, type Browser, type Page } from "@playwright/test";
import { creerCompte, nouvelAppareil, test } from "./aide";

/**
 * Les défauts relevés par l'audit des salons du 23/12 (La balance, La file, Le nain, Dernier étage) : ce qui sortait de l'écran
 * sur un petit téléphone ou un téléphone couché, les culs-de-sac (salon complet, code faux, adversaire parti), et ce qu'un appui
 * de trop faisait perdre.
 */

const PETIT = { width: 320, height: 568 };
const TELEPHONE = { width: 390, height: 664 };
const COUCHE = { width: 844, height: 390 };

async function entrer(page: Page, pseudo: string) {
  await page.getByPlaceholder("Ton pseudo").fill(pseudo);
  await page.getByRole("button", { name: "Entrer dans le salon" }).click();
  await expect(page.getByRole("button", { name: "Réglages de la partie" })).toBeVisible();
}

/** Un salon ouvert par le premier, rejoint par les autres, sans compte. */
async function salon(browser: Browser, accueil: string, n: number, aPlat?: "balance" | "file") {
  const pages: Page[] = [];
  for (let i = 0; i < n; i++) {
    const { page } = await nouvelAppareil(browser, { aPlat });
    if (i === 0) {
      await page.goto(accueil);
      await page.getByRole("button", { name: /Créer un salon|Ouvrir une cabine/ }).click();
      await expect(page).toHaveURL(/\/jouer\/[A-HJ-NP-Z]{4}$/);
    } else await page.goto(pages[0].url());
    await entrer(page, ["Mirabelle", "Anatole", "Basile"][i]);
    pages.push(page);
  }
  return pages;
}

/** Tout ce qui se touche dans `zone` est en entier dans la largeur de l'écran, et rien ne passe par-dessus. */
async function toutSeTouche(page: Page, zone: string) {
  const caches = await page.locator(zone).first().evaluate((racine) =>
    [...racine.querySelectorAll<HTMLElement>("button")]
      .filter((b) => b.checkVisibility())
      .flatMap((b) => {
        const r = b.getBoundingClientRect();
        const dessus = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const sorti = r.left < 0 || r.right > innerWidth + 0.5;
        const voulu = b.scrollWidth <= b.clientWidth + 1;
        const nom = b.getAttribute("aria-label") ?? b.textContent;
        return sorti || !voulu || !(dessus && (b.contains(dessus) || dessus.contains(b))) ? [`${nom} [${r.left.toFixed(0)}, ${r.right.toFixed(0)}, bas ${r.bottom.toFixed(0)}]`] : [];
      }),
  );
  expect(caches, `${zone} à ${page.viewportSize()!.width} px`).toEqual([]);
}

test("Dernier étage : les quatre réponses se touchent, couché et sur un petit téléphone", async ({ browser }) => {
  const [hote] = await salon(browser, "/jouer/etage", 1);
  await hote.getByRole("button", { name: "Monter" }).click();
  const reponses = hote.getByRole("group", { name: "Réponses" });
  await expect(reponses.getByRole("button").first()).toBeEnabled({ timeout: 15_000 });
  for (const ecran of [COUCHE, PETIT]) {
    await hote.setViewportSize(ecran);
    // Les portes finissent de s'ouvrir.
    await expect(async () => toutSeTouche(hote, ".de-choix")).toPass({ timeout: 4000 });
    for (const b of await reponses.getByRole("button").all()) await expect(b).toBeInViewport({ ratio: 1 });
  }
});

test("La file : le haut de la partie et les trois sortes de réponse tiennent dans la largeur", async ({ browser }) => {
  const [hote, invite] = await salon(browser, "/jouer/file", 2, "file");
  await hote.setViewportSize(PETIT);
  await hote.getByRole("button", { name: "Lancer la partie" }).click();
  await expect(hote.getByRole("radio", { name: "Œuvre" })).toBeVisible();
  for (const ecran of [PETIT, TELEPHONE, COUCHE])
    for (const p of [hote, invite]) {
      await p.setViewportSize(ecran);
      await toutSeTouche(p, ".lf-haut");
      await toutSeTouche(p, ".lf-genres");
    }
  // Couché, « Valider » ne couvre plus le champ.
  await invite.getByRole("radio", { name: "Mot" }).click();
  await invite.getByPlaceholder("Ta réponse").click({ trial: true });
});

test("Un duel complet : on le dit, avec une sortie, au lieu d'attendre pour rien", async ({ browser, page }) => {
  const [hote] = await salon(browser, "/jouer/nain", 2);
  await expect(hote.getByRole("button", { name: "Inviter", exact: true })).toHaveCount(0);
  await creerCompte(page);
  await page.goto(hote.url());
  await expect(page.getByRole("heading", { name: "Ce salon est complet" })).toBeVisible();
  await page.getByRole("link", { name: "Tous les jeux" }).click();
  await expect(page).toHaveURL(/\/jeux$/);
});

test("Un code faux : un écran sans jeu, et le champ pour le corriger", async ({ browser, page }) => {
  const [hote] = await salon(browser, "/jouer/nain", 1);
  await page.goto("/jouer/ZZZZ");
  await expect(page.getByRole("heading", { name: "Ce code n'existe plus" })).toBeVisible();
  await expect(page).toHaveTitle(/Rejoindre une partie/);
  await expect(page.getByRole("link", { name: "Nouveau salon" })).toHaveCount(0);
  const champ = page.getByRole("textbox", { name: "Code du salon" });
  await expect(champ).toHaveValue("ZZZZ");
  await champ.fill(hote.url().split("/").pop()!);
  await page.getByRole("button", { name: "Rejoindre" }).click();
  await expect(page.getByRole("heading", { name: "Qui es-tu ?" })).toBeVisible();
});

for (const [nom, accueil] of [
  ["La balance", "/jouer"],
  ["La file", "/jouer/file"],
  ["Dernier étage", "/jouer/etage"],
] as const)
  test(`${nom}, salon couché : le code, les joueurs et les réglages se voient sans défiler ; les règles sont sous le « ? »`, async ({ browser }) => {
    const [hote] = await salon(browser, accueil, 1);
    await hote.setViewportSize(COUCHE);
    await expect(hote.getByRole("heading", { name: /Code du salon/ })).toBeInViewport({ ratio: 1 });
    await expect(hote.getByRole("button", { name: "Réglages de la partie" })).toBeInViewport({ ratio: 1 });
    expect(await hote.locator(".j-salon-milieu").evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
    await hote.getByRole("button", { name: "Comment jouer" }).click();
    await expect(hote.getByRole("dialog", { name: "Comment jouer" }).getByText("Le but")).toBeVisible();
  });

test("Petit téléphone : aucun réglage ne sort de l'écran", async ({ browser }) => {
  test.setTimeout(60_000);
  for (const [accueil, zone] of [
    ["/jouer", ".bl-reglages"],
    ["/jouer/file", ".lf-reglages"],
    ["/jouer/etage", ".de-reglages"],
    ["/jouer/nain", ".nn-reglages"],
  ] as const) {
    const [hote] = await salon(browser, accueil, 1);
    await hote.setViewportSize(PETIT);
    await hote.getByRole("button", { name: "Réglages de la partie" }).click();
    await expect(hote.locator(zone)).toBeVisible();
    const sortis = await hote.locator(zone).evaluate((z) => [...z.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().right > innerWidth - 8 || b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent || b.ariaLabel));
    expect(sortis, zone).toEqual([]);
    // Un salon à la fois : quatre décors qui bougent ensemble saturent une machine sans carte graphique.
    await hote.context().close();
  }
});

test("La file, réglages au clavier : les flèches choisissent, Échap ferme et rend la main", async ({ browser }) => {
  const [hote] = await salon(browser, "/jouer/file", 1);
  const ouvrir = hote.getByRole("button", { name: "Réglages de la partie" });
  await ouvrir.click();
  const feuille = hote.getByRole("dialog", { name: "Réglages" });
  await expect(feuille.getByRole("button", { name: "Retour au salon" })).toBeFocused();
  const manches = feuille.getByRole("radiogroup", { name: "Manches" });
  await manches.getByRole("radio", { name: "5", exact: true }).focus();
  await hote.keyboard.press("ArrowRight");
  await expect(manches.getByRole("radio", { name: "8", exact: true })).toHaveAttribute("aria-checked", "true");
  await hote.keyboard.press("Escape");
  await expect(feuille).toBeHidden();
  await expect(ouvrir).toBeFocused();
});

test("La balance : un joueur coupé ne fait plus attendre ; à égalité, le même rang pour tous", async ({ browser }) => {
  test.setTimeout(90_000);
  const pages = await salon(browser, "/jouer", 3, "balance");
  const [hote] = pages;
  await hote.getByRole("button", { name: "Lancer la partie" }).click();
  // Les manches sans l'hôte à la balance : il n'attend pas, personne ne marque.
  const balancer = hote.getByRole("button", { name: "Balancer" });
  const passer = hote.getByRole("button", { name: "Ne plus attendre" });
  const suite = hote.getByRole("button", { name: /Manche suivante|Le podium/ });
  for (let manche = 1; manche <= 3; manche++) {
    await expect(hote.locator(".bl-manche")).toHaveText(`${manche}/3`);
    await expect(balancer.or(passer).first()).toBeVisible();
    if (await balancer.isVisible()) {
      await hote.getByLabel("Ton indice").fill("Chat");
      await balancer.click();
      if (pages.length === 3) {
        // Un des deux s'en va sans prévenir, l'autre ne pose pas : rien ne se révèle tout seul. Puis il pose.
        await pages.pop()!.context().close();
        await expect(hote.locator(".bl-bande li[data-hors]")).toHaveCount(1, { timeout: 10_000 });
        await expect(suite).toHaveCount(0);
        await pages[1].getByRole("button", { name: "Je pose" }).click();
        await expect(suite).toBeVisible({ timeout: 5000 });
      }
    } else await passer.click();
    await suite.click();
  }
  const podium = pages[1].getByRole("list", { name: "Podium" });
  await expect(podium.locator("li")).toHaveCount(3);
  // Même score, même rang.
  const rangs = await podium.locator("li").evaluateAll((l) => l.map((li) => [li.querySelector("b")!.textContent, li.querySelector("i")!.textContent] as const));
  for (const [score, rang] of rangs) expect(Number(rang)).toBe(1 + rangs.filter(([s]) => Number(s) > Number(score)).length);
});

test("Le nain : quitter demande d'abord en plein duel ; resté seul, on peut inviter", async ({ browser }) => {
  // Deux appareils dessinent la mine : dans le Safari des tests, sans carte graphique, il faut de 20 à 30 s.
  test.setTimeout(90_000);
  const [hote, invite] = await salon(browser, "/jouer/nain", 2);
  await hote.getByRole("button", { name: "Lancer la partie" }).click();
  await expect(invite.locator(".nn-partie")).toBeVisible();
  await invite.getByRole("button", { name: "Quitter le duel" }).click();
  const question = invite.getByRole("dialog", { name: "Quitter le duel ?" });
  await question.getByRole("button", { name: "Rester" }).click();
  await expect(question).toBeHidden();
  await expect(invite.locator(".nn-partie")).toBeVisible();
  await invite.getByRole("button", { name: "Quitter le duel" }).click();
  await question.getByRole("button", { name: "Quitter", exact: true }).click();
  await expect(invite).toHaveURL(/\/jeux$/);
  await expect(hote.getByRole("button", { name: "Inviter", exact: true })).toBeVisible();
  // Hors d'une partie, on sort sans question.
  await hote.getByRole("button", { name: "Quitter le duel" }).click();
  await expect(hote).toHaveURL(/\/jeux$/);
});

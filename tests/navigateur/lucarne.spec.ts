import { expect, test, type Page } from "@playwright/test";
import { nouvelAppareil, ouvrirJeuAccueil, sansDefilementHorizontal } from "./aide";

/**
 * La lucarne (docs/design/lucarne/README.md) : foot à grosses têtes en plein écran, solo sans compte ou avec,
 * et duel en direct par un salon. Pendant un match solo on ne touche à rien : l'ordinateur finit par marquer.
 */

async function sansDefiler(page: Page, etape: string) {
  const l = await page.evaluate(() => ({ haut: document.documentElement.scrollHeight - innerHeight, large: document.documentElement.scrollWidth - innerWidth }));
  expect(l.haut, `${etape} : l'écran défile`).toBeLessThanOrEqual(0);
  expect(l.large, `${etape} : l'écran défile de côté`).toBeLessThanOrEqual(0);
}

async function ouvrir(page: Page, chemin = "/jeux/lucarne") {
  await page.goto(chemin);
  await expect(page.locator(".lu-chargement")).toHaveCount(0, { timeout: 30_000 });
}

test("sans compte : la carte mène au jeu ; figurine, tournoi, match, pause, classement", async ({ page }) => {
  // Long parcours en 3D (figurine, tournoi, match, pause, classement) : comme les deux autres tests de La lucarne, il a plus que les 30 s par défaut.
  test.setTimeout(60_000);
  await page.goto("/jeux");
  await ouvrirJeuAccueil(page, "lucarne");
  await expect(page).toHaveURL(/\/jeux\/lucarne$/);
  await expect(page.locator(".lu-chargement")).toHaveCount(0, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "La lucarne" })).toBeVisible();
  await sansDefiler(page, "accueil du jeu");
  await sansDefilementHorizontal(page, "/jeux/lucarne");

  // Les commandes sont derrière le « ? » : rien n'est affiché pendant le match.
  await page.getByRole("button", { name: "Comment jouer" }).click();
  const aide = page.getByRole("dialog", { name: "Comment jouer" });
  await expect(aide.getByText("Jauge pleine : ton pouvoir")).toBeVisible();
  await expect(aide.getByText("Frappe", { exact: true })).toBeVisible();
  await aide.getByRole("button", { name: "Fermer" }).click();
  await expect(aide).toHaveCount(0);

  // Choisir sa figurine : elle reste sur l'appareil.
  await page.getByRole("button", { name: "Changer" }).click();
  await page.getByRole("radio", { name: "Le Gorille" }).click();
  await expect(page.getByText("Le séisme")).toBeVisible();
  await sansDefiler(page, "choix de la figurine");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await expect(page.locator(".lu-moi")).toContainText("Le Gorille");

  // Le tournoi : huit adversaires, jamais soi-même.
  await page.getByRole("button", { name: "Jouer le tournoi" }).click();
  await expect(page.locator(".lu-echelle li")).toHaveCount(8);
  await expect(page.locator(".lu-echelle img[alt='Le Gorille']")).toHaveCount(0);
  await expect(page.getByText("Tour 1 sur 8")).toBeVisible();
  await page.getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(page.locator(".lu-score")).toContainText("0 - 0");
  await sansDefiler(page, "match");

  // Pause, reprendre, puis abandonner.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: "Pause" })).toBeVisible();
  await page.getByRole("button", { name: "Reprendre" }).click();
  await expect(page.getByRole("region", { name: "Pause" })).toBeHidden();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Quitter" }).click();
  await expect(page.getByRole("heading", { name: "La lucarne" })).toBeVisible();

  await page.getByRole("button", { name: "Classement" }).click();
  await expect(page.getByRole("link", { name: "Connecte-toi" })).toBeVisible();
  await sansDefiler(page, "classement");

  await page.reload();
  await expect(page.locator(".lu-moi")).toContainText("Le Gorille");
});

test("les personnages à gagner : en ombre avec leur objectif, puis jouables une fois l'objectif atteint", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Changer" }).click();
  await page.getByRole("radio", { name: "Le Rat, verrouillé" }).click();
  await expect(page.getByText("Marque 5 buts de la tête")).toBeVisible();
  await expect(page.getByText("0/5")).toBeVisible();
  await expect(page.getByRole("button", { name: "Verrouillé" })).toBeDisabled();
  await expect(page.getByRole("radio", { name: "Personnage secret, verrouillé" })).toBeVisible();
  await sansDefiler(page, "choix avec les personnages à gagner");

  // Cinq buts de la tête comptés sur cet appareil : le Rat se prend.
  await page.evaluate(() => localStorage.setItem("lucarne", JSON.stringify({ compteurs: { tetes: 5 } })));
  await ouvrir(page);
  await page.getByRole("button", { name: "Changer" }).click();
  await page.getByRole("radio", { name: "Le Rat", exact: true }).click();
  await expect(page.getByText("Le sprint")).toBeVisible();
  await page.getByRole("button", { name: "C'est parti" }).click();
  await expect(page.locator(".lu-moi")).toContainText("Le Rat");
});

test("un match rapide va jusqu'au bout", async ({ page }) => {
  test.setTimeout(300_000);
  // Un écran de téléphone : moins de pixels à dessiner sans carte graphique, le match garde son rythme.
  await page.setViewportSize({ width: 390, height: 664 });
  await ouvrir(page);
  await page.getByRole("button", { name: "Match rapide" }).click();
  await expect(page.locator(".lu-score")).toBeVisible();
  const fin = page.getByRole("region", { name: "Fin du match" });
  // 60 s de jeu, mais l'horloge s'arrête 3,3 s après chaque but (célébration, engagement) : contre un joueur qui ne touche
  // à rien, l'ordinateur marque souvent et le match dure de 1 min 25 à plus de 2 min, même sur une machine rapide (mesuré
  // le 22/12). On attend la fin tant que le match avance : l'horloge ou le score bouge au moins toutes les 45 s
  // (le but en or arrête l'horloge jusqu'au prochain but).
  const tableau = page.locator(".lu-hud");
  let dernier = await tableau.innerText();
  let depuis = Date.now();
  // DIAGNOSTIC TEMPORAIRE
  const releve: string[] = [];
  page.on("pageerror", (e) => releve.push(`ERREUR ${e.message}`));
  page.on("console", (m) => m.type() === "error" && releve.push(`CONSOLE ${m.text().slice(0, 200)}`));
  await page.evaluate(() => {
    const w = window as unknown as { __img: number; __long: number };
    w.__img = 0;
    w.__long = 0;
    const f = () => {
      w.__img++;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.__long += e.duration))).observe({ type: "longtask" });
  });
  const t0 = Date.now();
  test.info().setTimeout(test.info().timeout + 10_000);
  try {
    while (!(await fin.isVisible())) {
      await page.waitForTimeout(2000);
      const d = Date.now();
      const m = await page
        .evaluate(() => {
          const w = window as unknown as { __img: number; __long: number };
          const r = `${w.__img} img, ${Math.round(w.__long)} ms longs`;
          w.__img = 0;
          w.__long = 0;
          return r;
        })
        .catch(() => "?");
      const maintenant = await tableau.innerText({ timeout: 1000 }).catch(() => dernier);
      releve.push(`${Math.round((d - t0) / 1000)} s : ${m} (réponse ${Date.now() - d} ms) ${maintenant.replace(/\s+/g, " ")}`);
      if (maintenant !== dernier) [dernier, depuis] = [maintenant, Date.now()];
      expect(Date.now() - depuis, `le match n'avance plus : ${dernier.replace(/\s+/g, " ")}`).toBeLessThan(45_000);
    }
  } finally {
    console.log(`DIAGLU\n${releve.join("\n")}`);
  }
  await expect(fin.getByRole("heading")).toHaveText(/Gagné|Perdu/);
  await sansDefiler(page, "fin du match");
  await fin.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("heading", { name: "La lucarne" })).toBeVisible();
});

test("duel en direct : l'un crée le salon, l'autre rejoint par le lien, le match part ; quitter donne la victoire à l'autre", async ({ page, browser }) => {
  test.setTimeout(90_000);
  await ouvrir(page);
  await page.getByRole("button", { name: "Duel" }).click();
  await page.getByRole("button", { name: "Créer un duel" }).click();
  await expect(page).toHaveURL(/\/jeux\/lucarne\/[A-Z0-9]+$/);
  const code = page.url().split("/").pop()!;
  await expect(page.locator(".lu-chargement")).toHaveCount(0, { timeout: 30_000 });
  await page.getByPlaceholder("Ton pseudo").fill("Hôte");
  await page.getByRole("radio", { name: "Le Chat" }).click();
  await page.getByRole("button", { name: "Rejoindre" }).click();
  await expect(page.getByRole("button", { name: "Lancer le match" })).toBeDisabled();
  await sansDefiler(page, "salon du duel");

  const autre = (await nouvelAppareil(browser)).page;
  await autre.setViewportSize(page.viewportSize()!);
  await ouvrir(autre, `/jouer/${code}`);
  await expect(autre).toHaveURL(new RegExp(`/jeux/lucarne/${code}$`));
  await autre.getByPlaceholder("Ton pseudo").fill("Invité");
  await autre.getByRole("button", { name: "Rejoindre" }).click();
  await expect(autre.getByText("Le match part quand l'autre le lance.")).toBeVisible();
  await expect(autre.locator(".lu-places")).toContainText("Hôte");

  await page.getByRole("button", { name: "Lancer le match" }).click();
  for (const p of [page, autre]) await expect(p.locator(".lu-score")).toContainText("0 - 0");
  await expect(autre.locator(".lu-hud")).toContainText("Hôte");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(500);
  await page.keyboard.up("ArrowRight");

  await page.getByRole("button", { name: "Quitter le duel" }).click();
  await expect(page).toHaveURL(/\/jeux\/lucarne$/);
  await expect(autre.getByRole("heading", { name: "Gagné par abandon" })).toBeVisible();
  await expect(autre.locator(".lu-places")).toContainText("1 victoire");
});

import { createHash, randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { adresseAuHasard, creerCompte, ouvrirPorte } from "./aide";

/**
 * La commande du jour (src/lib/progression.ts) : le ticket de l'accueil, le niveau dans le menu, et l'annonce des gains au retour d'un jeu.
 * Les parties sont écrites dans la base comme le font les jeux (src/server/activite/service.ts) : les défis changent chaque jour, un test
 * qui jouerait vraiment n'aurait pas le même travail d'un jour à l'autre.
 */

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() }, reducedMotion: "reduce" });

// La connexion se ferme d'elle-même : un même processus peut reprendre ce fichier pour un autre test après la fin du premier.
const sql = postgres(process.env.DATABASE_URL!, { max: 1, idle_timeout: 2, onnotice: () => {} });

/** Une partie de chaque jeu : tous les défis qui se font en jouant, quel que soit le jour. Pour un compte, ou pour l'appareil d'un visiteur. */
async function jouerTout({ compte = null, appareil = null }: { compte?: string | null; appareil?: string | null }) {
  const parties = [
    ["course", 900, { billets: 150 }],
    ["lucarne", 4, {}],
    ["etage", 5, { etage: 6 }],
    ["plus", 240, { kilos: 240, bonnes: 9 }],
    ["neuf", 70, { hauteur: 70 }],
  ] as const;
  for (const [jeu, score, resultat] of parties) {
    const [p] = await sql`insert into partie (jeu, debut_le, fin_le, duree, resultat) values (${jeu}, now() - interval '60 s', now(), 60, ${sql.json(resultat)}) returning id`;
    await sql`insert into partie_joueur (partie_id, place, compte_id, appareil, nom, score, gagnant) values (${p.id}, 0, ${compte}, ${appareil}, 'x', ${score}, true)`;
  }
}

/** Les parties, et une Tierlist classée : de quoi finir les trois défis. */
async function toutFaire(identifiant: string) {
  const [{ id }] = await sql`select id from compte where identifiant = ${identifiant}`;
  await jouerTout({ compte: id });
  const [t] = await sql`select id from tierlist limit 1`;
  const tierlist = t?.id ?? (await sql`insert into tierlist (titre, lignes) values ('Commande du jour', '["S"]') returning id`)[0].id;
  await sql`insert into classement_tierlist (tierlist_id, compte_id, places) values (${tierlist}, ${id}, '{}')`;
}

const ticket = (page: Page) => page.getByRole("region", { name: "La commande du jour" });
const lien = (page: Page, nom: string) => page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: nom });

test("la commande du jour : du premier défi au niveau 2, annoncée une seule fois", async ({ page }) => {
  const pseudo = await creerCompte(page, "defis");
  await page.goto("/");
  await expect(ticket(page)).toContainText(/0 ?\/ ?3/);
  await expect(ticket(page).getByRole("link", { name: "Jouer" })).toBeVisible();
  await expect(page.getByRole("link", { name: `Mon profil (${pseudo}), niveau 1` })).toBeVisible();

  await toutFaire(pseudo);
  // Le menu ne se recharge pas d'une page à l'autre : il doit quand même suivre.
  await lien(page, "Jeux").click();
  const gain = page.getByRole("dialog", { name: "Niveau 2" });
  await expect(gain).toBeVisible();
  await expect(gain).toContainText("+100 XP");
  await expect(gain).toContainText("+35 Minax");
  await gain.getByRole("button", { name: "Continuer" }).click();
  await expect(gain).toHaveCount(0);

  await lien(page, "Accueil").click();
  await expect(ticket(page)).toContainText(/3 ?\/ ?3/);
  await expect(ticket(page).getByRole("link", { name: "Jouer" })).toHaveCount(0);
  await expect(ticket(page).getByRole("link", { name: "Essayer" })).toBeVisible();
  await expect(page.locator(".haut .niveau")).toHaveText("2");
  await page.reload();
  await expect(ticket(page)).toContainText(/3 ?\/ ?3/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("le rappel « 0/3 » s'affiche ailleurs que sur l'accueil, et l'affiche d'un jeu porte son défi", async ({ page }) => {
  await creerCompte(page, "rappel");
  await page.goto("/jeux");
  await expect(page.locator(".rappel").filter({ visible: true })).toContainText("0/3");
  await expect(page.locator(".grille-jeux .cj-defi").first()).toBeVisible();
  await lien(page, "Accueil").click();
  await expect(ticket(page)).toBeVisible();
  await expect(page.locator(".rappel").filter({ visible: true })).toHaveCount(0);
});

test("le Bazar : essayer, acheter, porter, retirer, et retrouver tout au retour", async ({ page, isMobile }) => {
  await creerCompte(page, "bazar");
  await page.goto("/");
  await lien(page, "Bazar").click();
  await expect(page.getByRole("heading", { name: "Le Bazar" })).toBeVisible();
  await expect(page.getByRole("status", { name: "Tu as 100 Minax" })).toBeVisible();

  // Sur ordinateur, l'objet s'essaie à côté ; au téléphone, dans une feuille.
  const fiche = isMobile ? page.getByRole("dialog") : page.getByRole("region", { name: "Ma figurine" });
  await page.getByRole("button", { name: /^Le Fantôme/ }).click();
  await expect(fiche.locator(".scene-ami")).toBeVisible();
  await expect(fiche).toContainText("Il te restera 25 Minax");
  await fiche.getByRole("button", { name: /^Acheter/ }).click();
  await expect(fiche).toContainText("Sur ta figurine");
  // L'achat se fête : les confettis, puis plus rien dès qu'on regarde un autre objet.
  await expect(fiche.locator(".confetti").first()).toBeAttached();

  await page.reload();
  await expect(page.getByRole("status", { name: "Tu as 25 Minax" })).toBeVisible();
  const fantome = page.getByRole("button", { name: /Le Fantôme/ });
  await expect(fantome).toContainText("Équipé");
  await fantome.click();
  await fiche.getByRole("button", { name: "Retirer" }).click();
  await expect(fiche.getByRole("button", { name: "Équiper" })).toBeVisible();
  await expect(fiche.getByRole("button", { name: "Équiper" })).toBeEnabled();
  await fiche.getByRole("button", { name: isMobile ? "Fermer" : "Reposer" }).click();

  // Trop cher : le bouton mène au prochain défi, pas à un achat.
  await page.getByRole("button", { name: /^Boréale/ }).click();
  await expect(fiche).toContainText("Il te manque 95 Minax");
  await expect(fiche.getByRole("button", { name: /^Acheter/ })).toHaveCount(0);
  await expect(fiche.getByRole("link")).toBeVisible();
});

test("L'IA est offerte au Randonneur, et repart quand il change de figurine", async ({ page, isMobile }) => {
  await creerCompte(page, "randonneur");
  await page.goto("/profil");
  await ouvrirPorte(page, "Ma tenue");
  await page.getByRole("button", { name: "Le Randonneur" }).click();
  await expect(page.getByRole("button", { name: "Le Randonneur" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/bazar");
  const ia = page.getByRole("button", { name: /L'IA/ });
  await expect(ia).toContainText("Offerte");
  await expect(ia).toContainText("Équipé");
  await ia.click();
  const fiche = isMobile ? page.getByRole("dialog") : page.getByRole("region", { name: "Ma figurine" });
  await expect(fiche).toContainText("Offerte avec Le Randonneur");
  await expect(fiche.getByRole("button", { name: /Acheter|Retirer/ })).toHaveCount(0);
  // Elle est déjà dans l'image du Randonneur : pas une deuxième fois à côté.
  await expect(page.locator(".scene-ami")).toHaveCount(0);

  await page.goto("/profil");
  await ouvrirPorte(page, "Ma tenue");
  await page.getByRole("button", { name: "Le Nain" }).click();
  await expect(page.getByRole("button", { name: "Le Nain" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".loge .scene-ami")).toHaveCount(0);
  await page.goto("/bazar");
  await expect(page.getByRole("button", { name: /^L'IA/ })).toContainText("200");
});

test("le Bazar : la vitrine reste à sa place, quel que soit le rayon ou l'objet", async ({ page, isMobile }) => {
  test.skip(isMobile, "au téléphone, l'objet s'essaie dans une feuille");
  await creerCompte(page, "vitrine");
  // Bas, l'étal dépasse l'écran sur « Tout » mais pas sur un seul rayon ; le grand écran centre la page.
  for (const [width, height] of [[1470, 832], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/bazar");
    const vitrine = page.getByRole("region", { name: "Ma figurine" });
    const place = await vitrine.boundingBox();
    for (const rayon of ["Compagnons", "Auras", "Tout"]) {
      await page.getByRole("button", { name: rayon, exact: true }).click();
      expect(await vitrine.boundingBox(), `${width} px, ${rayon}`).toEqual(place);
    }
    await page.locator(".carte-objet").first().click();
    expect(await vitrine.boundingBox(), `${width} px, un objet choisi`).toEqual(place);
  }
});

test("sans compte : le Bazar n'est pas dans le menu, et sa page propose de se connecter", async ({ page }) => {
  await page.goto("/bazar");
  await expect(page.locator("main").getByRole("link", { name: "Se connecter" })).toBeVisible();
  await expect(lien(page, "Jeux")).toBeVisible();
  await expect(lien(page, "Bazar")).toHaveCount(0);
});

test("sans compte : un défi à faire, l'XP de côté, puis reprise en créant son compte", async ({ page, context, baseURL }) => {
  // Le jeton de l'appareil, comme le pose une première partie (src/server/salons/joueur.ts).
  const jeton = randomBytes(24).toString("base64url");
  await context.addCookies([{ name: "balance", value: jeton, url: baseURL!, httpOnly: true, sameSite: "Lax" }]);
  await page.goto("/");
  await expect(ticket(page)).toContainText("Sans compte");
  await expect(ticket(page).getByRole("link", { name: "Jouer" })).toBeVisible();
  await expect(page.locator(".niveau")).toHaveCount(0);

  await jouerTout({ appareil: createHash("sha256").update(`balance:${jeton}`).digest("base64url") });
  await lien(page, "Jeux").click();
  const feuille = page.getByRole("dialog", { name: /XP à garder/ });
  await expect(feuille).toBeVisible();
  const xp = Number((await feuille.getByRole("heading").textContent())!.match(/\d+/)![0]);
  expect(xp).toBeGreaterThanOrEqual(70);
  await feuille.getByRole("button", { name: "Plus tard" }).click();
  await lien(page, "Accueil").click();
  await expect(ticket(page)).toContainText(`${xp} XP à garder`);
  await page.reload();
  await expect(ticket(page).getByRole("link", { name: "Garder" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Le compte créé, l'XP est là ; l'appareil n'a plus rien à donner.
  const pseudo = await creerCompte(page, "garde");
  const [{ xp: recu }] = await sql`select p.xp from progression p join compte c on c.id = p.compte_id where c.identifiant = ${pseudo}`;
  expect(recu).toBe(xp);
  expect(await sql`select 1 from partie_joueur j join compte c on c.id = j.compte_id where c.identifiant = ${pseudo}`).toHaveLength(5);
});

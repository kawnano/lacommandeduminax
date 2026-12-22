import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { adresseAuHasard, creerCompte } from "./aide";

/**
 * La commande du jour (src/lib/progression.ts) : le ticket de l'accueil, le niveau dans le menu, et l'annonce des gains au retour d'un jeu.
 * Les parties sont écrites dans la base comme le font les jeux (src/server/activite/service.ts) : les défis changent chaque jour, un test
 * qui jouerait vraiment n'aurait pas le même travail d'un jour à l'autre.
 */

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() }, reducedMotion: "reduce" });

const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
test.afterAll(() => sql.end());

/** Une partie de chaque jeu et une Tierlist classée : de quoi finir les trois défis, quel que soit le jour. */
async function toutFaire(identifiant: string) {
  const [{ id }] = await sql`select id from compte where identifiant = ${identifiant}`;
  const parties = [
    ["course", 900, { billets: 150 }],
    ["lucarne", 4, {}],
    ["etage", 5, { etage: 6 }],
  ] as const;
  for (const [jeu, score, resultat] of parties) {
    const [p] = await sql`insert into partie (jeu, debut_le, fin_le, duree, resultat) values (${jeu}, now() - interval '60 s', now(), 60, ${sql.json(resultat)}) returning id`;
    await sql`insert into partie_joueur (partie_id, place, compte_id, nom, score, gagnant) values (${p.id}, 0, ${id}, 'x', ${score}, true)`;
  }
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
  await page.getByRole("button", { name: /^Mini-ours/ }).click();
  await expect(fiche.locator(".scene-ami")).toBeVisible();
  await expect(fiche).toContainText("Il te restera 25 Minax");
  await fiche.getByRole("button", { name: /^Acheter/ }).click();
  await expect(fiche).toContainText("Sur ta figurine");

  await page.reload();
  await expect(page.getByRole("status", { name: "Tu as 25 Minax" })).toBeVisible();
  const ours = page.getByRole("button", { name: /Mini-ours/ });
  await expect(ours).toContainText("Équipé");
  await ours.click();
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

test("sans compte : le Bazar n'est pas dans le menu, et sa page propose de se connecter", async ({ page }) => {
  await page.goto("/bazar");
  await expect(page.locator("main").getByRole("link", { name: "Se connecter" })).toBeVisible();
  await expect(lien(page, "Jeux")).toBeVisible();
  await expect(lien(page, "Bazar")).toHaveCount(0);
});

test("sans compte : pas de ticket, pas de niveau, et rien à lire", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Créer mon compte" })).toBeVisible();
  await expect(ticket(page)).toHaveCount(0);
  await expect(page.locator(".niveau")).toHaveCount(0);
  expect(await (await page.request.get("/api/progression")).json()).toBeNull();
});

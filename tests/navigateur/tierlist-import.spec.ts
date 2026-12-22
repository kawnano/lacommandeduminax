import { expect } from "@playwright/test";
import { adresseAuHasard, creerCompte, nouvelAppareil, pageAdmin, test } from "./aide";

// Les anciennes tierlists : l'admin envoie un fichier privé, les comptes les voient et les refont, un visiteur ne voit rien.

test.use({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });

test("l'admin importe d'anciennes tierlists, réservées aux comptes", async ({ browser, page }) => {
  const titre = `Vieille ${Date.now().toString(36)}`;
  const fichier = (contenu: unknown) => ({ name: "import.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(contenu)) });
  const bon = {
    tierlists: [
      {
        origine: `test:${titre}`,
        titre,
        faitLe: "2024-12-14T04:02:00+01:00",
        auteur: { nom: "Ancien ami", figurine: "ours" },
        reservee: true,
        lignes: ["GOAT", "S", "A", "B", "C", "Shit"],
        cartes: [{ figurine: "ours", ligne: 0 }, { figurine: "chat", ligne: 5 }, { titre: "Tacos", ligne: 2 }, { titre: "Grec", ligne: 3 }],
      },
    ],
  };
  const admin = await pageAdmin(browser);
  await admin.page.goto("/admin");
  await admin.page.waitForLoadState("networkidle");
  const envoi = admin.page.getByRole("region", { name: "Anciennes tierlists" });
  await envoi.locator("input[type=file]").setInputFiles(fichier({ tierlists: [] }));
  await expect(envoi.getByRole("alert")).toContainText("rien n'a changé");
  await envoi.locator("input[type=file]").setInputFiles(fichier(bon));
  await expect(envoi.getByRole("status")).toHaveText("1 ajoutée");
  await envoi.locator("input[type=file]").setInputFiles(fichier(bon));
  await expect(envoi.getByRole("status")).toHaveText("1 mise à jour");
  await admin.contexte.close();

  // Un visiteur ne la trouve pas ; un compte, si, avec le classement de l'époque.
  const visiteur = await nouvelAppareil(browser);
  await visiteur.page.goto("/tierlist/toutes");
  await expect(visiteur.page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(visiteur.page.getByText(titre)).toHaveCount(0);
  await creerCompte(page, "archive");
  await page.goto("/tierlist/toutes");
  // Mise en avant tout en haut, ou rangée dans un rayon : les deux mènent à la même page.
  const lien = page.getByRole("region", { name: titre }).getByRole("link", { name: "Classer" }).or(page.getByRole("link", { name: new RegExp(titre) })).first();
  await expect(lien).toBeVisible();
  const adresse = (await lien.getAttribute("href"))!;
  await visiteur.page.goto(adresse);
  await expect(visiteur.page.getByText("Tierlist introuvable.")).toBeVisible();
  await visiteur.contexte.close();
  await page.goto(adresse);
  await expect(page.getByText("Ancien ami").first()).toBeVisible();
});

test("les statistiques : un compte voit les records et touche une tête, un visiteur est invité à se connecter", async ({ browser, page }) => {
  const s = Date.now().toString(36);
  const tierlist = (n: number, places: Record<string, number>) => ({
    origine: `stats:${s}:${n}`,
    titre: `Stats ${s} ${n}`,
    faitLe: `2024-12-1${n}T04:02:00+01:00`,
    auteur: { nom: "L'Ours", figurine: "ours" },
    reservee: true,
    lignes: ["S", "A", "B", "C", "F"],
    cartes: Object.entries(places).map(([figurine, ligne]) => ({ figurine, ligne })),
  });
  const admin = await pageAdmin(browser);
  await admin.page.goto("/admin");
  await admin.page.waitForLoadState("networkidle");
  const envoi = admin.page.getByRole("region", { name: "Anciennes tierlists" });
  const contenu = { tierlists: [1, 2, 3].map((n) => tierlist(n, { ours: 1, chat: 0, nain: 4, gobelin: 2 })) };
  await envoi.locator("input[type=file]").setInputFiles({ name: "import.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(contenu)) });
  await expect(envoi.getByRole("status")).toHaveText("3 ajoutées");
  await admin.contexte.close();

  const visiteur = await nouvelAppareil(browser);
  await visiteur.page.goto("/tierlist/statistiques");
  await expect(visiteur.page.getByText("Connecte-toi pour voir les statistiques.")).toBeVisible();
  await visiteur.contexte.close();

  await creerCompte(page, "stats");
  await page.goto("/tierlist");
  await page.getByRole("link", { name: "Statistiques" }).click();
  // D'autres tests classent aussi les membres : on vérifie la forme, et ce qui vient de nos trois tierlists.
  const record = page.getByRole("region", { name: "Le plus souvent en S" });
  await expect(record).toContainText(/\d+fois sur \d+/);
  await record.getByRole("button", { name: /dans quelles tierlists/ }).click();
  await expect(record.getByRole("link").first()).toBeVisible();
  await page.getByRole("button", { name: "Le Chat", exact: true }).click();
  const ardoise = page.getByRole("region", { name: "Chacun sur l'ardoise" });
  await expect(ardoise.getByRole("heading", { name: "Le Chat" })).toBeVisible();
  await ardoise.getByRole("button", { name: /^S : \d+ fois$/ }).click();
  await expect(ardoise.getByText(`Stats ${s} 1`)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

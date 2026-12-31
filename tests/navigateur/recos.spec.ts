import { expect, type Page } from "@playwright/test";
import postgres from "postgres";
import { creerCompte, nouvelAppareil, test } from "./aide";

/** Recos (docs/design/recos/README.md). Les catalogues sont coupés pendant les tests : on ajoute à la main. */

const sql = postgres(process.env.DATABASE_URL!, { max: 1, idle_timeout: 2, onnotice: () => {} });

async function ajouterResto(page: Page, nom: string, phrase: string) {
  await page.goto("/recos");
  await page.getByRole("button", { name: "Ajouter une reco" }).click();
  await page.getByRole("button", { name: "Un resto" }).click();
  await page.getByRole("textbox", { name: "Quel resto ?" }).fill(nom);
  await page.getByRole("textbox", { name: "Une adresse ou un lien" }).fill("Paris 11e");
  await page.getByRole("textbox", { name: "Ton avis" }).fill(phrase);
  await page.getByRole("dialog").getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("article", { name: nom })).toBeVisible();
}

test("on conseille un resto, un ami réagit et répond, et la tomate arrive à la visite suivante", async ({ browser, page }) => {
  test.setTimeout(60_000);
  page.setDefaultTimeout(10_000);
  const nom = `Chez ${Date.now().toString(36)}`;
  await creerCompte(page, "chef");
  await ajouterResto(page, nom, "Demandez la table du fond.");
  const sienne = page.getByRole("article", { name: nom });
  await expect(sienne.getByText("Demandez la table du fond.")).toBeVisible();
  await expect(sienne.getByRole("link", { name: /Paris 11e/ })).toHaveAttribute("href", /google\.com\/maps/);

  const ami = (await nouvelAppareil(browser)).page;
  await ami.setViewportSize(page.viewportSize()!);
  ami.setDefaultTimeout(10_000);
  const nomAmi = await creerCompte(ami, "gourmand");
  await ami.goto("/recos");
  await ami.getByRole("button", { name: "Restos" }).click();
  const recue = ami.getByRole("article", { name: nom });
  await recue.getByRole("button", { name: /^Je note/ }).click();
  await ami.getByRole("button", { name: /^Ma liste/ }).click();
  await expect(ami.getByRole("dialog").getByText(nom)).toBeVisible();
  await ami.keyboard.press("Escape");
  await recue.getByRole("button", { name: /^Nul/ }).click();
  await expect(recue.getByRole("button", { name: /^Nul/ })).toHaveAttribute("aria-pressed", "true");
  const parler = recue.getByRole("button", { name: /^Écrire un mot/ });
  if (await parler.isVisible()) await parler.click();
  await recue.getByRole("textbox", { name: /mot/i }).fill("Trop salé.");
  await recue.getByRole("textbox", { name: /mot/i }).press("Enter");
  await expect(recue.getByText("Trop salé.")).toBeVisible();

  // Rechargée : tout est gardé.
  await ami.reload();
  await expect(recue.getByText("Trop salé.")).toBeVisible();
  await expect(recue.getByRole("button", { name: /^Nul/ })).toHaveAttribute("aria-pressed", "true");

  // Le chef la prend en pleine tête, une seule fois.
  await page.goto("/");
  const tomate = page.getByRole("dialog").filter({ hasText: nom });
  await expect(tomate).toContainText(nomAmi);
  await tomate.getByRole("button", { name: "M'essuyer" }).click();
  await expect(tomate).toBeHidden();
  await page.goto("/recos");
  await expect(page.getByRole("article", { name: nom })).toBeVisible();
  await expect(page.getByRole("dialog").filter({ hasText: "M'essuyer" })).toHaveCount(0);

  // Il la retire : elle part pour tout le monde.
  await page.getByRole("article", { name: nom }).getByRole("button", { name: /^Retirer/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Retirer", exact: true }).click();
  await expect(page.getByRole("article", { name: nom })).toHaveCount(0);
  await ami.goto("/recos");
  await expect(ami.getByRole("navigation", { name: "Les thèmes" })).toBeVisible();
  await expect(ami.getByRole("article", { name: nom })).toHaveCount(0);
});

test("« Regarder » demande une fois l'appli ou le navigateur, et « Mes applis » permet d'en changer", async ({ page }) => {
  page.setDefaultTimeout(10_000);
  const nom = `Film ${Date.now().toString(36)}`;
  await creerCompte(page, "cinephile");
  await page.goto("/recos");
  await page.getByRole("button", { name: "Ajouter une reco" }).click();
  await page.getByRole("searchbox", { name: "Chercher" }).fill(nom);
  await page.getByRole("button", { name: new RegExp(`Ajouter « ${nom} »`) }).click();
  await page.getByRole("textbox", { name: "Ton avis" }).fill("À voir.");
  await page.getByRole("dialog").getByRole("button", { name: "Envoyer" }).click();
  const film = page.getByRole("article", { name: nom });
  const vers = film.getByRole("link", { name: /^Regarder/ });

  // Sur iPhone, l'appli n'est pas dans l'App Store : on va droit au navigateur, sans question.
  if (await page.evaluate(() => /iPhone/.test(navigator.userAgent))) await expect(vers).toHaveAttribute("href", /^https:\/\/web\.stremio\.com/);
  else {
    await film.getByRole("button", { name: /^Regarder/ }).click();
    await expect(page.getByRole("dialog").getByRole("link", { name: "L'appli Stremio" })).toHaveAttribute("href", /^stremio:\/\/\/search/);
    await expect(page.getByRole("dialog").getByRole("link", { name: "Le navigateur" })).toHaveAttribute("href", /^https:\/\/web\.stremio\.com/);
    await page.keyboard.press("Escape");
  }

  await page.getByRole("button", { name: /^Ma liste/ }).click();
  await page.getByRole("button", { name: "Mes applis" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "L'appli Stremio" }).click();
  await page.keyboard.press("Escape");
  await expect(vers).toHaveAttribute("href", /^stremio:/);
  await page.reload();
  await expect(vers).toHaveAttribute("href", /^stremio:/);
});

test("sans compte, Recos propose de se connecter ; « Tes données » est lisible par tous", async ({ page }) => {
  await page.goto("/recos");
  await expect(page.getByRole("main").getByRole("link").first()).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
  await page.goto("/confidentialite");
  await expect(page.getByRole("heading", { name: "Tes données", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /conditions d'utilisation de YouTube/ })).toBeVisible();
});

test("un long avis montre l'essentiel dans le fil, et tout d'un toucher", async ({ page }) => {
  page.setDefaultTimeout(10_000);
  const nom = `Long ${Date.now().toString(36)}`;
  await creerCompte(page, "bavard");
  await page.goto("/recos");
  await page.getByRole("button", { name: "Ajouter une reco" }).click();
  await page.getByRole("button", { name: "Un resto" }).click();
  await page.getByRole("textbox", { name: "Quel resto ?" }).fill(nom);
  const feuille = page.getByRole("dialog");
  await feuille.getByRole("textbox", { name: "Ton avis" }).fill(`${"La pâte est fine et le patron est drôle. ".repeat(12)}\n\nViens avant 19 h 30.`);
  await feuille.getByRole("button", { name: "Les plus" }).click();
  for (const t of ["La bufala", "Le vin", "Le prix"]) {
    await page.keyboard.type(t);
    await page.keyboard.press("Enter");
  }
  await feuille.getByRole("button", { name: "Les moins" }).click();
  await page.keyboard.type("L'attente");

  // Fermée par mégarde : rien n'est perdu.
  await feuille.getByRole("button", { name: "Fermer" }).click();
  await page.getByRole("button", { name: "Ajouter une reco" }).click();
  await page.getByRole("button", { name: "Un resto" }).click();
  await expect(feuille.getByRole("textbox", { name: "Un plus, 3" })).toHaveValue("Le prix");
  await page.getByRole("textbox", { name: "Quel resto ?" }).fill(nom);
  await feuille.getByRole("button", { name: "Envoyer" }).click();

  const reco = page.getByRole("article", { name: nom });
  await expect(reco.getByRole("listitem").filter({ hasText: /^Un (plus|moins)/ })).toHaveText(["Un plus : La bufala", "Un plus : Le vin", "Un moins : L'attente"]);
  const ferme = (await reco.locator(".avis").boundingBox())!.height;
  await reco.getByRole("button", { name: "Tout lire" }).click();
  await expect(reco.getByText("Le prix")).toBeVisible();
  expect((await reco.locator(".avis").boundingBox())!.height).toBeGreaterThan(ferme * 1.5);
  await reco.getByRole("button", { name: "Réduire" }).click();
  await expect(reco.getByText("Le prix")).toHaveCount(0);
});

test("la bande-annonce se lit sur le site, ou chez YouTube quand il l'exige, et un jeu s'ouvre chez Steam", async ({ page }) => {
  const id = Date.now().toString(36);
  const [film, jeu] = [`Film ${id}`, `Jeu ${id}`];
  const numero = String(Date.now() % 1_000_000_000);
  const lecteur: string[] = [];
  await page.route("https://www.youtube-nocookie.com/**", (r) => {
    lecteur.push(r.request().url());
    return r.fulfill({ contentType: "text/html", body: "<p>Lecteur</p>" });
  });
  await creerCompte(page, "cinephile");
  await ajouterResto(page, `Chez ${id}`, "Vas-y.");
  // Les catalogues sont coupés pendant les tests : les deux œuvres sont posées en base, bande-annonce trouvée.
  const [{ auteur_id: auteur }] = await sql`select auteur_id from reco where titre = ${`Chez ${id}`}`;
  for (const [type, titre, ici] of [["jeu", jeu, false], ["film", film, true]] as const) {
    const [o] = await sql`insert into oeuvre (cle, type, titre, source, annonce, annonce_ici) values (${type === "jeu" ? `steam:jeu:${numero}` : `essai:${type}:${id}`}, ${type}, ${titre}, 'essai', 'aaaaaaaaaaa', ${ici}) returning id`;
    await sql`insert into reco (auteur_id, genre, titre, oeuvre_id) values (${auteur}, ${type}, ${titre}, ${o.id})`;
  }
  await page.reload();

  const reco = page.getByRole("article", { name: film });
  await expect(reco.getByRole("button", { name: "Bande-annonce" })).toBeVisible();
  expect(lecteur).toEqual([]);
  await reco.locator(".r-clap").click();
  const salle = page.getByRole("dialog");
  await expect(salle.getByTitle(`Bande-annonce : ${film}`)).toBeVisible();
  expect(lecteur[0]).toContain("/embed/aaaaaaaaaaa?autoplay=1");

  // Le lecteur refuse finalement : on propose YouTube, puis on revient au fil.
  await salle.frameLocator("iframe").locator("p").evaluate(() => parent.postMessage(JSON.stringify({ event: "onError", info: 150 }), "*"));
  await expect(salle.getByRole("link", { name: "Voir sur YouTube" })).toHaveAttribute("href", "https://www.youtube.com/watch?v=aaaaaaaaaaa");
  await salle.getByRole("button", { name: "Fermer" }).click();
  await expect(salle).toBeHidden();

  await expect(page.getByRole("article", { name: jeu }).getByRole("link", { name: /Bande-annonce/ })).toHaveAttribute("href", "https://www.youtube.com/watch?v=aaaaaaaaaaa");
  await expect(page.getByRole("article", { name: `Chez ${id}` }).getByText("Bande-annonce")).toHaveCount(0);

  // Un jeu venu de Steam s'ouvre chez Steam ; un film, non.
  await expect(page.getByRole("article", { name: jeu }).getByRole("link", { name: /Jouer/ })).toHaveAttribute("href", `https://store.steampowered.com/app/${numero}/`);
  await expect(reco.getByRole("link", { name: /Jouer/ })).toHaveCount(0);
});

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test as base, expect, type Browser, type BrowserContext, type Page } from "@playwright/test";

/**
 * Le `test` des fichiers qui ouvrent d'autres appareils (`browser.newContext`, `nouvelAppareil`, `pageAdmin`). Playwright ne ferme
 * pas ces appareils à la fin du test : restés ouverts, leurs pages (jeux en 3D, salons en direct) continuaient de tourner pendant
 * tous les tests suivants du même navigateur. Le Safari des tests, un seul navigateur pour toute la suite, finissait saturé :
 * échecs au premier essai, puis réussite à la relance, sur un navigateur neuf (22/12). Chaque appareil ouvert pendant un test est
 * maintenant fermé à sa fin.
 */
export const test = base.extend<{ fermerLesAppareils: void }>({
  fermerLesAppareils: [
    async ({ browser }, use) => {
      const avant = new Set(browser.contexts());
      await use();
      await Promise.all(browser.contexts().filter((c) => !avant.has(c)).map((c) => c.close()));
    },
    { auto: true },
  ],
});

/** Une adresse au hasard, comme un appareil différent derrière Caddy : la limite d'inscriptions par adresse reste active sans que les tests se gênent. */
export function adresseAuHasard(): string {
  const n = () => Math.floor(Math.random() * 250);
  return `10.${n()}.${n()}.${n()}`;
}

export const MOT_DE_PASSE = "un mot de passe solide";

/** Un pseudo neuf. `longueur` allonge le pseudo (30 au plus, la limite du site). */
export function pseudoNeuf(prefixe = "essai", longueur?: number): string {
  const base = `${prefixe}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  return longueur ? base.padEnd(longueur, "x").slice(-longueur) : base;
}

/** Crée un compte avec un mot de passe et reste connecté. `longueur` allonge le pseudo (30 au plus, la limite du site). */
export async function creerCompte(page: Page, prefixe = "essai", longueur?: number): Promise<string> {
  const pseudo = pseudoNeuf(prefixe, longueur);
  await page.goto("/inscription");
  await page.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  // Sans passkey possible, le champ du mot de passe s'affiche tout seul (Safari des tests) ; sinon on le demande.
  const motDePasse = page.getByLabel("Mot de passe").filter({ visible: true });
  await expect(async () => {
    const bouton = page.getByRole("button", { name: "Mot de passe à la place" });
    if (await bouton.isVisible()) await bouton.click({ timeout: 1000 });
    await expect(motDePasse).toBeVisible({ timeout: 1000 });
  }).toPass();
  await motDePasse.fill(MOT_DE_PASSE);
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  // Le mot de passe est chiffré exprès lentement, puis l'accueil se charge : 5 s ne suffisent pas quand un autre jeu tourne à côté.
  await expect(connecteEnTantQue(page, pseudo)).toBeVisible({ timeout: 15_000 });
  return pseudo;
}

/** Le signe qu'on est connecté sous ce nom : le lien vers son profil, en haut de chaque page. */
export function connecteEnTantQue(page: Page, nom: string) {
  return page.getByRole("link", { name: `Mon profil (${nom})` });
}

/** Dans le profil, ouvre une des portes (« Ma tenue », « Exploits », « Souvenirs ») et rend ce qu'elle montre. */
export async function ouvrirPorte(page: Page, nom: "Ma tenue" | "Exploits" | "Souvenirs") {
  await page.getByRole("region", { name: "Mon profil" }).getByRole("button", { name: nom, exact: true }).click();
  const tiroir = page.getByRole("region", { name: nom === "Ma tenue" ? nom : `Mes ${nom.toLowerCase()}` });
  await expect(tiroir).toBeVisible();
  return tiroir;
}

/** Les Réglages, en haut du site : au téléphone, avec un compte, ils sont dans le haut du profil. */
export async function ouvrirReglages(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: "Réglages" }).click();
  const feuille = page.getByRole("dialog", { name: "Réglages" });
  await expect(feuille).toBeVisible();
  return feuille;
}

/**
 * Un nouvel appareil (sans session), avec sa propre adresse. `aPlat` : le jeu y est déjà noté trop lent en 3D et se joue à plat
 * (src/components/jeux/plein-jour/toile.ts). Safari ne dit pas qu'il n'a pas de carte graphique : sans cela, il jouerait en 3D
 * un test écrit pour la partie à plat. La 3D a ses propres tests (`?balance3d`, `?file3d`).
 */
export async function nouvelAppareil(browser: Browser, { aPlat }: { aPlat?: "balance" | "file" } = {}): Promise<{ contexte: BrowserContext; page: Page }> {
  const contexte = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
  if (aPlat) await contexte.addInitScript((jeu) => sessionStorage.setItem(`${jeu}:a-plat`, "1"), aPlat);
  return { contexte, page: await contexte.newPage() };
}

/** Se connecte avec un mot de passe depuis la page de connexion. */
export async function seConnecter(page: Page, pseudo: string, motDePasse = MOT_DE_PASSE) {
  await page.goto("/connexion");
  await page.getByRole("button", { name: "Avec un mot de passe" }).click();
  await page.getByRole("textbox", { name: "Pseudo" }).fill(pseudo);
  await page.getByLabel("Mot de passe").fill(motDePasse);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

export const PAGES_PUBLIQUES = ["/", "/connexion", "/inscription", "/reinitialiser", "/tierlist", "/tierlist/toutes", "/tierlist/creer", "/jouer", "/jouer/file", "/jouer/nain", "/jouer/etage", "/jeux/course-du-rat", "/jeux/lucarne", "/jeux/poids-lourd", "/jeux/bal-masque", "/jeux/plus-ou-moins", "/jeux/neuf-vies", "/jeux/classements"] as const;
export const PAGES_CONNECTEES = ["/", "/jungles", "/jeux", "/historique", "/profil", "/contrat", "/bazar", "/recos"] as const;

export function npm(...args: string[]) {
  execFileSync("npm", ["run", "-s", ...args], { stdio: "pipe", env: process.env });
}

/** Nomme un compte administrateur du site (comme le PO sur le serveur). */
export function nommerAdmin(pseudo: string) {
  npm("compte:admin", "--", pseudo, "--oui");
}

// --- Le compte administrateur préparé avant les tests (preparation.setup.ts) ---------------

export const DOSSIER_ETAT = join(process.cwd(), "tests", ".etat");
export const ETAT_ADMIN = join(DOSSIER_ETAT, "admin.json");
export const PSEUDO_ADMIN = join(DOSSIER_ETAT, "admin.txt");

/** Le pseudo du compte administrateur préparé (sa session est dans ETAT_ADMIN). */
export function pseudoAdmin(): string {
  if (!existsSync(PSEUDO_ADMIN)) throw new Error("Pas de compte administrateur préparé : lancer les tests avec le projet « preparation ».");
  return readFileSync(PSEUDO_ADMIN, "utf8").trim();
}

/** Une page connectée avec le compte administrateur préparé. */
export async function pageAdmin(browser: Browser): Promise<{ contexte: BrowserContext; page: Page }> {
  const contexte = await browser.newContext({ storageState: ETAT_ADMIN, extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() } });
  return { contexte, page: await contexte.newPage() };
}

/** Passe l'édition à l'étape suivante depuis l'admin : bouton, puis « Confirmer » dans la feuille. */
export async function lancerEtape(page: Page, bouton: string, suivant?: string) {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Admin" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  const ouvrir = page.getByRole("button", { name: bouton });
  const confirmer = page.getByRole("button", { name: "Confirmer" });
  await expect(async () => {
    await ouvrir.click();
    await expect(confirmer).toBeVisible({ timeout: 1000 });
  }).toPass();
  await confirmer.click();
  // La feuille se ferme quand le serveur a changé d'étape : sans cette attente, la page ouverte juste après peut montrer l'étape d'avant.
  await expect(confirmer).toBeHidden();
  if (suivant) await expect(page.getByRole("button", { name: suivant })).toBeVisible();
}

// --- Les réponses des catalogues, simulées dans le navigateur ------------------------------
// Les tests coupent les catalogues externes (CATALOGUE_EXTERNE=non) : la recherche répond alors ici.

export type ResultatSimule = { cle: string; type: string; titre: string; sousTitre?: string | null; annee?: string | null; aUnExtrait?: boolean };

/** Répond à la recherche des catalogues avec ces résultats (tous les textes de 2 caractères ou plus). */
export async function simulerCatalogue(page: Page, resultats: ResultatSimule[], source = { nom: "Catalogue de test", site: "https://exemple.test", mention: null }) {
  await page.route(/\/api\/catalogue\/recherche\?/, (route) =>
    route.fulfill({
      json: {
        ok: true,
        donnees: {
          resultats: resultats.map((r) => ({
            genre: "oeuvre",
            cle: r.cle,
            oeuvre: { cle: r.cle, type: r.type, titre: r.titre, sousTitre: r.sousTitre ?? null, annee: r.annee ?? null, affiche: null, aUnExtrait: r.aUnExtrait ?? false, url: null },
          })),
          sources: [source],
        },
      },
    }),
  );
}

/** Un son WAV de silence : sert d'extrait musical pendant les tests. */
export function sonDeTest(): Buffer {
  const frequence = 8000;
  // 15 s : l'extrait ne doit pas finir (et la barre de lecture disparaître) pendant le test.
  const donnees = Buffer.alloc(frequence * 15); // 8 bits, mono, silence (128)
  donnees.fill(128);
  const entete = Buffer.alloc(44);
  entete.write("RIFF", 0);
  entete.writeUInt32LE(36 + donnees.length, 4);
  entete.write("WAVEfmt ", 8);
  entete.writeUInt32LE(16, 16);
  entete.writeUInt16LE(1, 20);
  entete.writeUInt16LE(1, 22);
  entete.writeUInt32LE(frequence, 24);
  entete.writeUInt32LE(frequence, 28);
  entete.writeUInt16LE(1, 32);
  entete.writeUInt16LE(8, 34);
  entete.write("data", 36);
  entete.writeUInt32LE(donnees.length, 40);
  return Buffer.concat([entete, donnees]);
}

/** Les extraits musicaux répondent avec le son de test (le serveur les relaierait depuis Deezer). */
export async function simulerExtraits(page: Page) {
  await page.route(/\/api\/catalogue\/extrait\?/, (route) => {
    if (route.request().url().includes("infos=1")) return route.fulfill({ json: { titre: "Le titre le plus connu" } });
    return route.fulfill({ body: sonDeTest(), contentType: "audio/wav" });
  });
}

/** Les actions du serveur (enregistrer une réponse, charger les idées…) : des POST avec l'en-tête Next-Action. */
export const estActionServeur = (r: { method(): string; headers(): Record<string, string> }) => r.method() === "POST" && "next-action" in r.headers();

/** Attend la fin des animations en cours (glissement d'un écran à l'autre) avant de mesurer. */
export async function animationsFinies(page: Page) {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity));
}

/**
 * De combien l'écran d'un jeu dépasse en hauteur, maintenant et à la première image de chaque animation d'arrivée :
 * une annonce agrandie dépasse un instant, que seul un navigateur lent laisse voir (Safari, 22/12/2026).
 */
export async function debordementDuJeu(page: Page, ecran = ".bl-plein"): Promise<number> {
  return page.locator(ecran).filter({ visible: true }).evaluate((e) => {
    const mesure = () => e.scrollHeight - e.clientHeight;
    let debord = mesure();
    for (const a of document.getAnimations()) {
      const cible = (a.effect as KeyframeEffect | null)?.target;
      if (!cible || !e.contains(cible) || a.effect?.getTiming().iterations === Infinity) continue;
      const instant = a.currentTime;
      a.currentTime = 0;
      debord = Math.max(debord, mesure());
      a.currentTime = instant;
    }
    return debord;
  });
}

/**
 * Rien ne dépasse sur le côté. En cas d'échec, le message nomme les éléments qui dépassent
 * (utile pour Safari, qu'on ne peut voir que dans les vérifications GitHub).
 */
export async function sansDefilementHorizontal(page: Page, chemin: string) {
  await animationsFinies(page);
  const l = await page.evaluate(() => {
    const ecran = window.innerWidth;
    const depassent = [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > ecran + 1)
      .filter((e) => !e.closest("[style*='display: none']"))
      .slice(0, 6)
      .map((e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).join(".") : ""} (${Math.round(e.getBoundingClientRect().right)} px)`);
    return { contenu: document.documentElement.scrollWidth, ecran, depassent };
  });
  expect(l.contenu, `${chemin} : défilement de côté, dépassent : ${l.depassent.join(", ")}`).toBeLessThanOrEqual(l.ecran);
}

/**
 * Ouvre un jeu depuis son affiche. Dans la grille de Jeux, un simple toucher. Sur l'accueil, les affiches tournent en cercle
 * et seule celle du milieu s'ouvre (le PO, 21/12) : on fait tourner le cercle au clavier jusqu'à elle (ce qui met aussi
 * l'avance automatique en pause), puis on la touche.
 */
export async function ouvrirJeuAccueil(page: Page, jeu: string) {
  // L'affiche du jeu, pas celle d'une partie en cours (parties.spec.ts) ouverte par un autre test.
  const affiche = `.carte-jeu[data-jeu=${jeu}]:not([data-partie])`;
  const carte = page.locator(affiche);
  await expect(carte).toHaveCount(1);
  const carrousel = page.locator(".carrousel-jeux");
  if (!(await carrousel.count())) return carte.click();
  const auMilieu = carrousel.locator(`li[data-centre] ${affiche}`);
  // Tant que la page n'est pas hydratée, les touches se perdent : on recommence (le pas est recalculé à chaque essai).
  await expect(async () => {
    await carrousel.evaluate((u, selecteur) => {
      const lis = [...u.children];
      const n = lis.length;
      const cible = lis.findIndex((li) => li.querySelector(selecteur));
      const centre = lis.findIndex((li) => li.hasAttribute("data-centre"));
      const pas = (cible - centre + n) % n;
      const touche = (key: string) => u.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      if (pas === 0) {
        touche("ArrowRight");
        touche("ArrowLeft");
      } else for (let i = 0; i < pas; i++) touche("ArrowRight");
    }, affiche);
    await expect(auMilieu).toHaveCount(1, { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await auMilieu.click();
}

/**
 * Les neuf vies jouées en avançant l'horloge du navigateur d'un coup : le serveur, lui, vérifie que la montée tient dans le temps
 * passé sur la page (tests/unitaires/back/neuf-vies.test.ts). L'envoi porte donc les secondes vraiment écoulées. À appeler avant d'ouvrir le jeu.
 */
export async function envoyerLeVraiTemps(page: Page) {
  const ouverture = Date.now();
  await page.route("**/jeux/neuf-vies", (route) => {
    const corps = route.request().postData()?.replace(/"duree":\d+/, `"duree":${Math.floor((Date.now() - ouverture) / 1000)}`);
    return route.continue(corps ? { postData: corps } : {});
  });
}

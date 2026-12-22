import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { adresseAuHasard, creerCompte, PAGES_CONNECTEES, PAGES_PUBLIQUES } from "./aide";

// Budgets de poids et de vitesse par page : le pourquoi est dans docs/qualite/budgets.md.
// Mesure d'une première visite (rien en cache), sur un écran de téléphone de 390 px.
// Les outils de mesure sont ceux de Chromium : ces tests ne tournent que dans le projet « ordinateur ».

/** Le poids n'est plus bloquant (décision du PO, 17/12) : il est imprimé pour suivre son évolution, et signalé au-delà de cet ordre de grandeur. */
const POIDS_A_SURVEILLER = 300;
/** Vitesse sur un téléphone moyen simulé : processeur 4 fois plus lent, 4G lente (1,6 Mb/s, 150 ms). */
const VITESSE = { lcp: 2500, cls: 0.1, blocage: 300 } as const;

test.skip(({ browserName }) => browserName !== "chromium", "mesures faites avec les outils de Chromium");
test.use({
  viewport: { width: 390, height: 844 },
  // L'écran aussi : sinon il reste celui d'un ordinateur (1920 px), et Chromium télécharge d'avance les images prévues pour lui.
  screen: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  extraHTTPHeaders: { "x-forwarded-for": adresseAuHasard() },
});

type Mesure = { total: number; parType: Record<string, number>; plusGros: string[] };
type Vitesse = { fcp: number; lcp: number; cls: number; blocage: number; apres: number; quoi: string };

const ko = (octets: number) => Math.round(octets / 1024);

async function mesurerPoids(context: BrowserContext, chemin: string): Promise<Mesure> {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  const requetes = new Map<string, { url: string; type: string; octets?: number }>();
  cdp.on("Network.responseReceived", (e) => requetes.set(e.requestId, { url: e.response.url, type: e.type }));
  cdp.on("Network.loadingFinished", (e) => {
    const r = requetes.get(e.requestId);
    if (r) r.octets = e.encodedDataLength;
  });
  await page.goto(chemin);
  await page.waitForLoadState("networkidle");
  await page.close();

  const finies = [...requetes.values()].filter((r) => r.octets);
  const parType: Record<string, number> = {};
  for (const r of finies) parType[r.type] = (parType[r.type] ?? 0) + ko(r.octets!);
  const total = ko(finies.reduce((s, r) => s + r.octets!, 0));
  const plusGros = finies
    .sort((a, b) => b.octets! - a.octets!)
    .slice(0, 4)
    .map((r) => `${ko(r.octets!)} Ko ${new URL(r.url).pathname}`);
  return { total, parType, plusGros };
}

async function mesurerVitesse(page: Page, chemin: string): Promise<Vitesse> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    const m = { lcp: 0, cls: 0, blocage: 0, apres: 0, quoi: "" };
    (window as unknown as { __mesure: typeof m }).__mesure = m;
    // Le plus grand élément est nommé dans le compte rendu : sans lui, un dépassement ne dit pas quoi corriger.
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => {
        const p = e as PerformanceEntry & { element: Element | null; url: string };
        m.lcp = e.startTime;
        m.quoi = p.element ? `${p.element.tagName.toLowerCase()}${p.element.className ? "." + String(p.element.className).trim().split(/\s+/).join(".") : ""}${p.url ? " " + p.url.replace(/^.*\//, "") : ""}` : "";
      }),
    ).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => {
        const decalage = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
        if (!decalage.hadRecentInput) m.cls += decalage.value;
      }),
    ).observe({ type: "layout-shift", buffered: true });
    // Blocage compté jusqu'à la fin du chargement : la page est-elle prête à répondre quand elle s'affiche ?
    // Après, le logo et la figurine 3D se dessinent en continu ; le navigateur de test les dessine sans carte graphique,
    // ce qui gonflerait la mesure bien au-delà de ce que fait un vrai téléphone.
    let chargee = false;
    addEventListener("load", () => setTimeout(() => (chargee = true), 0), { once: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => {
        if (chargee) m.apres += Math.max(0, e.duration - 50);
        else m.blocage += Math.max(0, e.duration - 50);
      })).observe({ type: "longtask", buffered: true });
  });
  await page.goto(chemin);
  await page.waitForLoadState("networkidle");
  const v = await page.evaluate(() => ({
    ...(window as unknown as { __mesure: { lcp: number; cls: number; blocage: number; apres: number; quoi: string } }).__mesure,
    fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
  }));
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  return { fcp: Math.round(v.fcp), lcp: Math.round(v.lcp), cls: Number(v.cls.toFixed(3)), blocage: Math.round(v.blocage), apres: Math.round(v.apres), quoi: v.quoi };
}

function verifierPoids(chemin: string, m: Mesure) {
  const detail = Object.entries(m.parType)
    .map(([t, n]) => `${t} ${n}`)
    .join(", ");
  console.log(`[poids] ${chemin} : ${m.total} Ko (${detail}) ; plus gros : ${m.plusGros.join(" | ")}`);
  if (m.total > POIDS_A_SURVEILLER) {
    test.info().annotations.push({ type: "poids à surveiller", description: `${chemin} : ${m.total} Ko` });
  }
}

test("poids des pages publiques au premier affichage", async ({ context }) => {
  for (const chemin of PAGES_PUBLIQUES) verifierPoids(chemin, await mesurerPoids(context, chemin));
});

test("poids des pages connectées au premier affichage", async ({ context, page }) => {
  await creerCompte(page, "poids");
  for (const chemin of PAGES_CONNECTEES) verifierPoids(chemin, await mesurerPoids(context, chemin));
});

/** Le temps laissé suit le nombre de pages (deux mesures d'environ 5 s chacune) : une page de plus ne fait pas échouer la suite entière. */
const DUREE_PAR_PAGE = 20_000;

/** Deux mesures, on garde la meilleure de chaque : les machines de GitHub sont partagées, une seule mesure peut tomber sur un moment chargé. */
async function mesurerVitesseDeuxFois(context: BrowserContext, chemin: string): Promise<Vitesse> {
  const mesures: Vitesse[] = [];
  for (let i = 0; i < 2; i++) {
    const onglet = await context.newPage();
    mesures.push(await mesurerVitesse(onglet, chemin));
    await onglet.close();
  }
  const [a, b] = mesures;
  return { fcp: Math.min(a.fcp, b.fcp), lcp: Math.min(a.lcp, b.lcp), cls: Math.min(a.cls, b.cls), blocage: Math.min(a.blocage, b.blocage), apres: Math.min(a.apres, b.apres), quoi: a.lcp <= b.lcp ? a.quoi : b.quoi };
}

function verifierVitesse(chemin: string, v: Vitesse) {
  console.log(`[vitesse] ${chemin} : premier affichage ${v.fcp} ms, plus grand élément ${v.lcp} ms (${v.quoi || "?"}), décalages ${v.cls}, blocage ${v.blocage} ms (puis ${v.apres} ms pendant les animations 3D, pour information)`);
  expect.soft(v.lcp, `${chemin} : contenu principal affiché (ms)`).toBeLessThanOrEqual(VITESSE.lcp);
  expect.soft(v.cls, `${chemin} : la page saute à l'écran`).toBeLessThanOrEqual(VITESSE.cls);
  expect.soft(v.blocage, `${chemin} : la page tarde à réagir au toucher (ms)`).toBeLessThanOrEqual(VITESSE.blocage);
}

test("vitesse des pages publiques sur un téléphone moyen", async ({ context }) => {
  test.setTimeout(PAGES_PUBLIQUES.length * DUREE_PAR_PAGE);
  for (const chemin of PAGES_PUBLIQUES) verifierVitesse(chemin, await mesurerVitesseDeuxFois(context, chemin));
});

test("vitesse des pages connectées sur un téléphone moyen", async ({ context, page }) => {
  test.setTimeout(PAGES_CONNECTEES.length * DUREE_PAR_PAGE);
  await creerCompte(page, "vitesse");
  // L'onglet où le compte a été créé reste sur l'accueil et y dessine la figurine 3D en continu, sans carte graphique :
  // ouvert à côté, il ajoutait environ 100 ms de blocage à chaque page mesurée (docs/qualite/budgets.md).
  await page.goto("about:blank");
  for (const chemin of PAGES_CONNECTEES) verifierVitesse(chemin, await mesurerVitesseDeuxFois(context, chemin));
});

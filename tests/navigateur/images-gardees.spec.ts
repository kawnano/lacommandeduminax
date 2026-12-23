import { expect } from "@playwright/test";
import { test } from "./aide";

/**
 * Ce que le téléphone garde d'une visite à l'autre (src/lib/images.ts, next.config.ts) : une image dont l'adresse porte
 * son empreinte ne se redemande plus, et une affiche hors de vue ne se télécharge pas à l'arrivée.
 */

const DOSSIERS = /^\/(awards|bande|decor|jeux|menu|partage)\//;

test("chaque image du site est gardée par le téléphone", async ({ page }) => {
  const refaites = new Set<string>();
  page.on("response", (r) => {
    const { pathname } = new URL(r.url());
    // Les images appelées par les feuilles de style n'ont pas d'empreinte : elles restent revérifiées.
    if (r.request().resourceType() !== "image" || !DOSSIERS.test(pathname) || r.request().headers()["referer"]?.includes(".css")) return;
    if (!/max-age=31536000/.test(r.headers()["cache-control"] ?? "")) refaites.add(pathname);
  });
  for (const adresse of ["/", "/jeux", "/jeux/plus-ou-moins"]) {
    await page.goto(adresse);
    await page.waitForLoadState("load");
  }
  expect([...refaites]).toEqual([]);
});

test("l'accueil ne télécharge que les affiches en vue", async ({ page }) => {
  const affiches = new Set<string>();
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    if (pathname.startsWith("/jeux/affiches/")) affiches.add(pathname);
  });
  await page.goto("/");
  await expect.poll(() => affiches.size).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  expect(affiches.size).toBeLessThanOrEqual(7);
});

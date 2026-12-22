import { test, type Page } from "@playwright/test";
import { creerCompte } from "./aide";

// DIAGNOSTIC TEMPORAIRE : qu'est-ce qui ralentit les pages à figurine dans le navigateur des tests ?
const VARIANTES: Record<string, string> = {
  base: "",
  sansFigurine: ".pf-figurine canvas,.fig-accueil canvas,main canvas{display:none!important}",
  sansLogo: "header canvas,.haut canvas{display:none!important}",
  sansAnimations: "*,*::before,*::after{animation-play-state:paused!important;transition:none!important}",
  sansFiltres: "*,*::before,*::after{filter:none!important;backdrop-filter:none!important;box-shadow:none!important}",
  sansToiles: "canvas{display:none!important}",
};

async function mesurer(page: Page) {
  return page.evaluate(
    () =>
      new Promise<string>((ok) => {
        let n = 0;
        let lent = 0;
        let der = performance.now();
        const fin = der + 4000;
        const f = (t: number) => {
          const d = t - der;
          if (d > 50) lent += d;
          der = t;
          n++;
          if (t < fin) requestAnimationFrame(f);
          else ok(`${(n / 4).toFixed(1)} ips, ${Math.round(lent / 40)} % lent`);
        };
        requestAnimationFrame(f);
      }),
  );
}

test("variantes", async ({ page }) => {
  test.setTimeout(240_000);
  await creerCompte(page, "variante");
  for (const ch of ["/profil", "/"]) {
    for (const [nom, css] of Object.entries(VARIANTES)) {
      await page.goto(ch);
      if (css) await page.addStyleTag({ content: css });
      await page.waitForTimeout(2500);
      const toiles = await page.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => `${c.parentElement?.className.toString().slice(0, 20)}:${c.width}x${c.height}`).join(" "));
      console.log(`VAR ${ch} ${nom} : ${await mesurer(page)} | ${toiles}`);
    }
  }
});

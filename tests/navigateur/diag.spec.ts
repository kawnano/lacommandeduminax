import { expect } from "@playwright/test";
import { creerCompte, nouvelAppareil, test } from "./aide";
for (const [i, cas] of ["comme le test", "autres pages vides", "seul", "comme le test"].entries()) for (const n of [1, 2])
  test(`diag ${cas} ${n} ${i}`, async ({ browser, page }) => {
    test.setTimeout(120_000);
    const pages = [];
    for (const p of cas === "seul" ? ["da"] : ["da", "db", "dc"]) {
      const q = (await nouvelAppareil(browser)).page;
      await q.setViewportSize(page.viewportSize()!);
      await creerCompte(q, p);
      pages.push(q);
    }
    if (cas === "autres pages vides") for (const q of pages.slice(1)) await q.goto("about:blank");
    const a = pages[0];
    const t0 = Date.now();
    const note: string[] = [];
    const dire = (s: string) => note.push(`${Date.now() - t0} ${s}`);
    a.on("request", (r) => /api|_rsc|jouer/.test(r.url()) && dire(`> ${r.method()} ${r.url().slice(21, 80)}`));
    a.on("response", (r) => /api|_rsc|jouer/.test(r.url()) && dire(`< ${r.status()} ${r.url().slice(21, 80)}`));
    a.on("console", (m) => /^D /.test(m.text()) && dire(m.text()));
    a.on("framenavigated", () => dire(`url ${a.url().slice(21)}`));
    await a.addInitScript(() => {
      const qui = (e: Event) => ((e.target as Element).closest("button,a")?.textContent ?? (e.target as Element).tagName).slice(0, 30);
      for (const t of ["pointerdown", "mousedown", "pointerup", "click"]) addEventListener(t, (e) => console.log("D", t, qui(e)), true);
      let n = 0, trou = 0, avant = performance.now();
      const f = () => { const m = performance.now(); trou = Math.max(trou, m - avant); avant = m; n++; requestAnimationFrame(f); };
      requestAnimationFrame(f);
      setInterval(() => { console.log("D images", n, "trou", Math.round(trou), location.pathname, document.querySelector(".nn-defier") ? "liste" : "", document.querySelector(".nn-attend") ? "attend" : ""); n = 0; trou = 0; }, 1000);
    });
    await a.goto("/jouer/nain");
    dire("page chargee");
    await a.getByRole("button", { name: "Créer un salon" }).click();
    dire("clic rendu");
    await a.waitForURL(/\/jouer\/[A-HJ-NP-Z]{4}$/, { timeout: 40_000, waitUntil: "commit" }).catch(() => dire("JAMAIS"));
    dire("adresse changee");
    console.log(`#### ${cas} ${n}\n${note.join("\n")}`);
    expect(true).toBe(true);
  });

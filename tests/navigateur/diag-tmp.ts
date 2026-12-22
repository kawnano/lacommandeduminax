import type { Page, TestInfo } from "@playwright/test";

// DIAGNOSTIC TEMPORAIRE : à retirer.
async function avecDelai<T>(p: Promise<T>, ms: number): Promise<T | string> {
  return Promise.race([p, new Promise<string>((r) => setTimeout(() => r(`(pas de réponse en ${ms} ms)`), ms))]);
}

export async function installerDiag(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __lt: number[][]; __nav: string[] };
    w.__lt = [];
    w.__nav = [];
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.__lt.push([Math.round(e.startTime), Math.round(e.duration)]);
      }).observe({ type: "longtask", buffered: true });
    } catch {}
  });
}

export async function diagnostiquer(page: Page, info: TestInfo) {
  if (info.status === info.expectedStatus) return;
  info.setTimeout(info.timeout + 40_000);
  const t0 = Date.now();
  const etat = await avecDelai(
    page.evaluate(async () => {
      const w = window as unknown as { __lt?: number[][] };
      let n = 0;
      const fin = performance.now() + 1000;
      await new Promise<void>((r) => {
        const f = () => (++n, performance.now() < fin ? requestAnimationFrame(f) : r());
        requestAnimationFrame(f);
        setTimeout(r, 2000);
      });
      const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      return {
        url: location.href,
        ready: document.readyState,
        visible: document.visibilityState,
        rafEn1s: n,
        mains: [...document.querySelectorAll("main")].map((m) => Math.round(m.getBoundingClientRect().height)),
        caches: document.querySelectorAll("div[hidden]").length,
        entete: document.querySelector("header")?.textContent?.slice(0, 120),
        longues: (w.__lt ?? []).filter((x) => x[1] > 300).slice(-10),
        lents: res.filter((r) => r.duration > 2000).map((r) => `${r.name.replace(location.origin, "")} ${Math.round(r.startTime)}+${Math.round(r.duration)}`).slice(-15),
        animations: document.getAnimations().filter((a) => a.playState === "running").length,
      };
    }),
    8000,
  );
  console.log(`DIAG ${info.title} (essai ${info.retry}) page:`, JSON.stringify(etat), `en ${Date.now() - t0} ms`);
  const t1 = Date.now();
  const r = await avecDelai(page.request.get("/").then((x) => `${x.status()}`), 15000);
  console.log(`DIAG serveur GET / :`, r, `en ${Date.now() - t1} ms`);
}

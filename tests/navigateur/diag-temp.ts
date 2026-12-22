// DIAGNOSTIC TEMPORAIRE : images par seconde et plus long trou entre deux images, toutes les 0,5 s, imprimés si le test échoue.
import type { TestType, PlaywrightTestArgs, PlaywrightTestOptions, PlaywrightWorkerArgs, PlaywrightWorkerOptions } from "@playwright/test";

type T = TestType<PlaywrightTestArgs & PlaywrightTestOptions, PlaywrightWorkerArgs & PlaywrightWorkerOptions>;

export function diagnostiquer(test: T) {
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => {
      const w = window as unknown as { __diag: string[] };
      w.__diag = [];
      let n = 0;
      let max = 0;
      let prev = performance.now();
      const debut = prev;
      const f = (t: number) => {
        n++;
        max = Math.max(max, t - prev);
        prev = t;
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
      setInterval(() => {
        const toiles = [...document.querySelectorAll("canvas")].filter((c) => c.getClientRects().length).map((c) => `${c.width}x${c.height}`);
        w.__diag.push(`${((performance.now() - debut) / 1000).toFixed(1)}s ${location.pathname} ${n * 2} ips, trou ${Math.round(max)} ms, toiles ${toiles.join(" ")}, anim ${document.getAnimations().length}`);
        if (w.__diag.length > 80) w.__diag.shift();
        n = 0;
        max = 0;
      }, 500);
    });
  });
  test.afterEach(async ({ context }, info) => {
    if (info.status === info.expectedStatus) return;
    info.setTimeout(info.timeout + 30_000);
    for (const p of context.pages()) {
      const r = await Promise.race([
        p.evaluate(() => (window as unknown as { __diag: string[] }).__diag.join("\n")).catch((e: unknown) => String(e)),
        new Promise<string>((ok) => setTimeout(() => ok("(pas de réponse)"), 8000)),
      ]);
      console.log(`DIAGSF ${info.title} ${p.url()}\n${r}`);
    }
  });
}

import { creerMoteur } from "./moteur";
import { creerStudio, type Scene } from "./scene";
Object.assign(window, {
  essai: async (s: Scene, l: number, h: number, n: number) => {
    const w = window as unknown as { m?: ReturnType<typeof creerMoteur>; st?: ReturnType<typeof creerStudio> };
    w.m ??= creerMoteur(document.querySelector("canvas")!); w.st ??= creerStudio(w.m, "./");
    const t0 = performance.now();
    await w.st.preparer(s); w.m.taille(l, h);
    w.m.bouger();
    const r = w.st.vue(s, l / h)!, t1 = performance.now();
    if (n) for (let i = 0; i < n; i++) w.m.poser(r.v, n); else w.m.montrer(r.v);
    const u = document.querySelector("canvas")!.toDataURL("image/jpeg", 0.92);
    return { u, charge: t1 - t0, dessin: performance.now() - t1, err: w.m.gl.getError() };
  },
});

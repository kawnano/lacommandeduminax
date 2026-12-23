/**
 * Le nécessaire commun aux prototypes de la R&D : fichiers embarqués dans la page, boucle d'image, son coupé ou non.
 * À importer en premier : il sert les adresses du site (/bande/…) depuis la page elle-même.
 */
declare global {
  interface Window {
    __FICHIERS__: Record<string, string>;
    /** Avance la scène de `s` secondes, image par image (captures, tests). */
    __avance?: (s: number) => void;
    __etat?: () => unknown;
  }
}

const octets = (donnee: string) => Uint8Array.from(atob(donnee.slice(donnee.indexOf(",") + 1)), (c) => c.charCodeAt(0));
const vraiFetch = window.fetch.bind(window);
window.fetch = async (quoi, options) => {
  const chemin = (typeof quoi === "string" ? quoi : quoi instanceof URL ? quoi.pathname : quoi.url).split("?")[0];
  const f = window.__FICHIERS__[chemin];
  return f ? new Response(octets(f)) : vraiFetch(quoi, options);
};
/** L'adresse d'une image embarquée (à lister dans ressources.json). */
export const fichier = (chemin: string) => window.__FICHIERS__[chemin] ?? "";

export const reglages = new URLSearchParams(location.search);
/** `?pas` : rien ne bouge tout seul, `__avance` fait passer le temps. */
export const PAS_A_PAS = reglages.has("pas");
export const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

export const $ = <T extends HTMLElement = HTMLElement>(selecteur: string) => document.querySelector(selecteur) as T;
export const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lisse = (x: number) => borne(x) * borne(x) * (3 - 2 * borne(x));
export const doux = (a: number, b: number, dt: number, vite: number) => a + (b - a) * (1 - Math.exp(-dt * vite));
export const attendre = (ms: number) => new Promise<void>((fini) => delais.push({ reste: ms / 1000, fini }));
const delais: { reste: number; fini: () => void }[] = [];

/** `pas(dt)` fait avancer, `dessiner()` montre. Les attentes (`attendre`) suivent le même temps. */
export function boucle(pas: (dt: number) => void, dessiner: () => void) {
  const avancer = (dt: number) => {
    for (const d of [...delais]) if ((d.reste -= dt) <= 0) {
      delais.splice(delais.indexOf(d), 1);
      d.fini();
    }
    pas(dt);
  };
  window.__avance = (s) => {
    avancer(1 / 30);
    dessiner(); // Un visage change d'expression à partir de la première image où on la lui demande.
    for (let t = 1 / 30; t < s; t += 1 / 30) avancer(1 / 30);
    dessiner();
  };
  if (PAS_A_PAS) return;
  let avant = performance.now();
  const image = (t: number) => {
    const dt = Math.min(0.1, Math.max(0, (t - avant) / 1000));
    avant = t;
    if (!document.hidden) {
      avancer(dt);
      dessiner();
    }
    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
}

/** La netteté de la toile : l'écran, sans dépasser 2, et moins si l'appareil peine. */
export function netteteSuivie() {
  let valeur = PAS_A_PAS ? Number(reglages.get("nettete") ?? 1) : Math.min(2, devicePixelRatio || 1);
  let lent = 0;
  return {
    valeur: () => valeur,
    /** À appeler avec la durée de l'image ; vrai quand la netteté vient de changer. */
    mesurer(dt: number) {
      if (PAS_A_PAS) return false;
      lent = lent * 0.95 + (dt > 1 / 36 ? 1 : 0) * 0.05;
      if (lent < 0.8 || valeur <= 0.7) return false;
      lent = 0;
      valeur = Math.max(0.7, valeur * 0.75);
      return true;
    },
  };
}

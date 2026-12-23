/**
 * La toile d'un prototype : elle suit la taille de la page, avance avec l'heure, s'allège si l'appareil peine.
 * Avec `#essai` dans l'adresse, rien n'avance tout seul : `window.__jeu` fait passer le temps (tests et captures).
 */
import { creerFinesse } from "@/components/jeux/finesse";
import { creerPleinJour, type PleinJour } from "./moteur";

export type Commande = {
  /** Avance de `secondes`, par pas de 1/60, puis dessine. */
  avancer: (secondes: number) => void;
  dessiner: () => void;
};
declare global {
  interface Window {
    __jeu?: Commande & Record<string, unknown>;
  }
}
export const ESSAI = location.hash.includes("essai");
export const CALME = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** `pas(dt)` : le jeu avance ; `dessiner()` : une image. Rend null si l'appareil ne sait pas dessiner en 3D. */
export function monter(hote: HTMLElement, creer: (moteur: PleinJour, taille: () => { l: number; h: number }) => { pas: (dt: number) => void; dessiner: () => void; surTaille?: () => void }) {
  const toile = document.createElement("canvas");
  toile.className = "toile";
  toile.setAttribute("aria-hidden", "true");
  hote.prepend(toile);
  const moteur = creerPleinJour(toile, { forcer: true });
  if (!moteur) {
    toile.remove();
    return null;
  }
  let l = 1;
  let h = 1;
  const finesse = creerFinesse();
  const scene = creer(moteur, () => ({ l, h }));
  const mesurer = () => {
    l = Math.max(1, hote.clientWidth);
    h = Math.max(1, hote.clientHeight);
    moteur.taille(l, h, ESSAI ? 1 : finesse.valeur());
    scene.surTaille?.();
  };
  new ResizeObserver(mesurer).observe(hote);
  mesurer();
  const commande: Commande = {
    avancer(s) {
      for (let i = Math.round(s * 60); i > 0; i--) scene.pas(1 / 60);
      scene.dessiner();
    },
    dessiner: () => scene.dessiner(),
  };
  if (ESSAI) {
    window.__jeu = { ...commande };
    return { commande };
  }
  let avant = performance.now();
  const boucle = (t: number) => {
    const ms = t - avant;
    avant = t;
    if (moteur.perdue()) return location.reload();
    scene.pas(Math.min(0.05, Math.max(0, ms / 1000)));
    scene.dessiner();
    if (finesse.mesurer(ms)) moteur.taille(l, h, finesse.valeur());
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
  return { commande };
}

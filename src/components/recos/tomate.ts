import "@/styles/recos-tomate.css";
import { jouerEffet } from "@/components/son/effets";
import { imageSite } from "@/lib/images";

/** Le milieu de quelque chose à l'écran : d'où part ce qu'on lance. */
export function milieu(e: Element): { x: number; y: number } {
  const r = e.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const alea = (a: number, b: number) => a + Math.random() * (b - a);

function image(nom: string, classe = ""): HTMLImageElement {
  const i = document.createElement("img");
  i.src = imageSite(`/recos/${nom}.webp`);
  i.alt = "";
  if (classe) i.className = classe;
  return i;
}

/** La tomate écrasée sur la cible : l'éclat, le jus qui coule, les gouttes qui volent, et la cible qui tremble. */
function ecraser(cible: HTMLElement, x: number, y: number, cote: number, garde: boolean) {
  const e = document.createElement("span");
  e.className = "eclat";
  e.style.cssText = `left:${x * 100}%;top:${y * 100}%;--l:${cote * (garde ? 0.92 : 0.86)}px`;
  const jus = image("eclat");
  jus.style.rotate = `${alea(-180, 180)}deg`;
  e.append(jus);
  for (let i = 0; i < 5; i++) {
    const c = document.createElement("i");
    c.className = "coulure";
    c.style.cssText = `left:${50 + (i - 2) * 13 + alea(-4, 4)}%;top:${alea(56, 68)}%;width:${alea(2.4, 4.6)}%;--h:${alea(18, 48)}%;animation-delay:${alea(0.25, 0.7)}s`;
    e.append(c);
  }
  cible.append(e);
  jouerEffet("tomate");
  if (calme()) {
    if (!garde) setTimeout(() => e.remove(), 1800);
    return;
  }
  jus.animate([{ scale: 0.15 }, { scale: 1.16, offset: 0.3 }, { scale: 0.95, offset: 0.55 }, { scale: 1 }], { duration: 380, easing: "ease-out" });
  for (let i = 0; i < 14; i++) {
    const g = document.createElement("i");
    const angle = (Math.PI * 2 * i) / 14 + alea(-0.2, 0.2);
    const loin = cote * alea(0.5, 0.95);
    const taille = cote * alea(0.025, 0.07);
    const [dx, dy] = [Math.cos(angle) * loin, Math.sin(angle) * loin];
    g.className = "giclure";
    g.style.cssText = `width:${taille}px;height:${taille}px`;
    e.append(g);
    g.animate([{ translate: "0 0", scale: 1 }, { translate: `${dx}px ${dy}px`, scale: 1, offset: 0.55 }, { translate: `${dx * 1.1}px ${dy * 1.1 + cote * 0.35}px`, scale: 0.3, opacity: 0 }], {
      duration: alea(520, 820),
      easing: "cubic-bezier(.1,.7,.4,1)",
      fill: "both",
    }).onfinish = () => g.remove();
  }
  cible.animate(
    [
      { translate: "0 0", rotate: "0deg" },
      { translate: "2% -2.5%", rotate: "2.2deg" },
      { translate: "-1.6% 1.4%", rotate: "-1.6deg" },
      { translate: ".8% -.6%", rotate: ".8deg" },
      { translate: "0 0", rotate: "0deg" },
    ],
    { duration: 420, easing: "ease-out" },
  );
  navigator.vibrate?.(35);
  if (!garde) {
    e.animate([{ opacity: 1, translate: "-50% -50%" }, { opacity: 0, translate: "-50% -28%" }], { delay: 2300, duration: 650, easing: "ease-in", fill: "forwards" }).onfinish = () => e.remove();
  }
}

/**
 * La tomate part d'où on l'a lancée, vole jusqu'à la cible et s'y écrase. `garde` : elle reste jusqu'à ce qu'on l'essuie.
 * Elle vise le milieu de ce qu'on voit de l'affiche, même quand l'affiche dépasse de l'écran.
 */
export async function lancerTomate(depuis: { x: number; y: number }, cible: HTMLElement, garde = false): Promise<void> {
  const c = cible.getBoundingClientRect();
  const cote = Math.min(c.width, c.height);
  const haut = Math.max(c.top, garde ? 0 : 70);
  const bas = Math.min(c.bottom, innerHeight);
  const fx = alea(0.42, 0.58);
  const fy = garde ? alea(0.46, 0.58) : bas - haut > 60 ? (haut + (bas - haut) * alea(0.4, 0.54) - c.top) / c.height : 0.45;
  if (calme()) return ecraser(cible, fx, fy, cote, garde);
  const t = image("nul", "tomate");
  const [x, y] = [c.left + c.width * fx, c.top + c.height * fy];
  t.style.cssText = `width:${Math.max(64, cote * 0.34)}px;left:${x}px;top:${y}px`;
  (cible.closest("dialog") ?? document.body).append(t);
  const [dx, dy] = [depuis.x - x, depuis.y - y];
  const cloche = -Math.max(60, Math.abs(dx) * 0.3);
  await t.animate(
    [
      { translate: `${dx}px ${dy}px`, scale: 0.45, rotate: "-60deg" },
      { translate: `${dx * 0.45}px ${dy * 0.45 + cloche}px`, scale: 1.5, rotate: "250deg", offset: 0.55, easing: "ease-in" },
      { translate: "0 0", scale: 0.9, rotate: "560deg" },
    ],
    { duration: 460, easing: "cubic-bezier(.3,.1,.6,1)", fill: "both" },
  ).finished.catch(() => {});
  t.remove();
  if (cible.isConnected) ecraser(cible, fx, fy, cote, garde);
}

/** Le cœur ou le marque-page, posé un instant sur l'affiche. */
export function poserObjet(nom: "jaime" | "signet", cible: HTMLElement) {
  const s = document.createElement("span");
  s.className = "jete";
  s.append(image(nom));
  cible.append(s);
  setTimeout(() => s.remove(), 1500);
}

/** Enlève ce qui est encore posé sur l'affiche avant d'y lancer autre chose. */
export const nettoyer = (cible: HTMLElement) => cible.querySelectorAll(".jete,.eclat").forEach((x) => x.remove());

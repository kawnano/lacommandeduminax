import { FIGURINES } from "./donnees.js";
import * as site from "./regles-du-site.js";

export { site };
export const $ = (s, ou = document) => ou.querySelector(s);
export const $$ = (s, ou = document) => [...ou.querySelectorAll(s)];
export const calme = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
export const nombre = (n) => Math.round(n).toLocaleString("fr-FR").replace(/\s/g, "\u00a0");
export const minax = (n) => `<span class="minax"><i class="piece">M</i>${nombre(n)}</span>`;
export const tete = (id, plus = "") => `<img class="tete ${plus}" src="site/portraits/${id}-256.webp" alt="${FIGURINES[id] ?? ""}" loading="lazy">`;
export const segments = (nom, choix, actif) => `<div class="segments" role="group" aria-label="${nom}">${choix.map(([v, t]) => `<button data-${nom}="${v}" aria-pressed="${v === actif}">${t}</button>`).join("")}</div>`;
export const ICONES = {
  jouer: '<svg viewBox="0 0 24 24" class="ic"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" class="ic"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
  gauche: '<svg viewBox="0 0 24 24" class="ic"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  droite: '<svg viewBox="0 0 24 24" class="ic"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fait: '<svg viewBox="0 0 24 24" class="ic"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fermer: '<svg viewBox="0 0 24 24" class="ic"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
};

/** Ce qui passe d'un écran à l'autre : la figurine choisie, la semaine de la caisse, la statue. Gardé sur l'appareil. */
const NEUF = { moi: "ours", minax: 340, caisse: null, statue: { qui: "parrain", or: 980, cout: 1800, donateurs: { gobelin: 120, chat: 60, nain: 40 } }, place: ["gorille", "chat"], titre: "Le presque" };
export const etat = structuredClone(NEUF);
try {
  Object.assign(etat, JSON.parse(localStorage.getItem("minax-progression") ?? "{}"));
} catch {}
export const garder = () => {
  try {
    localStorage.setItem("minax-progression", JSON.stringify(etat));
  } catch {}
};
export const remettre = () => {
  for (const k of Object.keys(etat)) delete etat[k];
  Object.assign(etat, structuredClone(NEUF));
  garder();
};

let minuterie;
export function mot(texte) {
  const m = $("#mot");
  m.innerHTML = texte;
  m.dataset.la = "";
  clearTimeout(minuterie);
  minuterie = setTimeout(() => delete m.dataset.la, 2600);
}

export function ouvrir(html, brancher) {
  const f = $("#feuille");
  f.innerHTML = `<button class="rond fermer" aria-label="Fermer">${ICONES.fermer}</button>${html}`;
  $(".fermer", f).onclick = () => f.close();
  f.onclick = (e) => e.target === f && f.close();
  brancher?.(f);
  if (!f.open) f.showModal();
  return f;
}

export function confettis(ou, n = 40) {
  if (calme()) return;
  const C = ["#c62a1b", "#f5c742", "#1f7f7a", "#2d62b8", "#f08db0"];
  const b = document.createElement("div");
  b.className = "pluie";
  b.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${C[i % 5]};animation-duration:${1.8 + (i % 7) * 0.22}s;animation-delay:${(i % 11) * 0.06}s;rotate:${(i * 97) % 90}deg"></i>`).join("");
  ou.append(b);
  setTimeout(() => b.remove(), 4200);
}

/** Des pièces qui volent d'un endroit de l'écran à un autre. */
export function pieces(de, vers, n = 8, fini) {
  if (calme()) return void fini?.();
  const a = de.getBoundingClientRect(), b = vers.getBoundingClientRect();
  const x0 = a.x + a.width / 2, y0 = a.y + a.height / 2, x1 = b.x + b.width / 2, y1 = b.y + b.height / 2;
  let reste = n;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("img");
    p.src = `images/objets/piece-${i % 8}.webp`;
    p.className = "vole";
    document.body.append(p);
    const ecart = (i / Math.max(1, n - 1) - 0.5) * 120;
    p.animate(
      [
        { transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 },
        { transform: `translate(${(x0 + x1) / 2 + ecart}px,${Math.min(y0, y1) - 90 - (i % 3) * 30}px) scale(1) rotate(${i * 60}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${x1 + ecart * 0.25}px,${y1}px) scale(.7) rotate(${i * 120}deg)`, opacity: 1 },
      ],
      { duration: 760, delay: i * 55, easing: "cubic-bezier(.4,.1,.5,1)", fill: "both" },
    ).onfinish = () => {
      p.remove();
      if (!--reste) fini?.();
    };
  }
}

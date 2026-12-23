/** Les petits outils de page des prototypes : éléments, boutons ronds, grande annonce, choix gardés sur l'appareil. */
import { basculerEffets, basculerMusique, effetsAllumes, musiqueAllumee } from "./sons";

export const q = <T extends HTMLElement = HTMLElement>(s: string, ou: ParentNode = document): T => {
  const e = ou.querySelector<T>(s);
  if (!e) throw new Error(`Élément absent : ${s}`);
  return e;
};
/** Un élément, avec ses attributs et ce qu'il contient ; le texte n'est jamais lu comme du code. */
export function el<K extends keyof HTMLElementTagNameMap>(nom: K, attributs: Record<string, string | boolean | ((e: Event) => void)> = {}, ...dedans: (Node | string | null)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(attributs)) {
    if (typeof v === "function") e.addEventListener(k, v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false) e.setAttribute(k, v);
  }
  e.append(...dedans.filter((d) => d !== null));
  return e;
}
export const tete = (id: string, classe = "tete") => el("img", { src: `portraits/${id}.webp`, alt: "", class: classe, draggable: "false" });

const TRAITS: Record<string, string> = {
  son: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  muet: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5",
  musique: "M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0z",
  sortir: "M10 5H5v14h5M14 8l4 4-4 4M18 12H9",
  recommencer: "M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4",
  fermer: "M6 6l12 12M18 6L6 18",
  suite: "M9 5l7 7-7 7",
};
export function icone(nom: string) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("class", "ic");
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", TRAITS[nom]);
  s.append(p);
  return s;
}
export const rond = (nom: string, titre: string, clic: () => void) => el("button", { class: "rond", type: "button", "aria-label": titre, title: titre, click: clic }, icone(nom));

/** Les deux boutons du son : les bruitages (allumés), la musique (à la demande). */
export function boutonsSon(avecMusique = true) {
  const son = rond("son", "Bruitages", () => {
    basculerEffets();
    maj();
  });
  const musique = rond("musique", "Musique", () => {
    basculerMusique();
    maj();
  });
  function maj() {
    son.replaceChildren(icone(effetsAllumes() ? "son" : "muet"));
    son.setAttribute("aria-pressed", String(effetsAllumes()));
    musique.classList.toggle("ici", musiqueAllumee());
    musique.setAttribute("aria-pressed", String(musiqueAllumee()));
  }
  maj();
  return avecMusique ? [son, musique] : [son];
}

/** La grande annonce au milieu de l'écran : elle claque, puis s'en va. */
export function annoncer(texte: string, sous = "", duree = 1500) {
  document.querySelector(".annonce")?.remove();
  const a = el("div", { class: "annonce", role: "status" }, el("b", {}, texte), sous ? el("span", {}, sous) : null);
  document.body.append(a);
  setTimeout(() => a.classList.add("part"), duree);
  setTimeout(() => a.remove(), duree + 350);
}

/** Un petit souvenir sur l'appareil (record, réglage) ; sans lui, tout marche. */
export function garder<T>(cle: string, defaut: T): { lire: () => T; ecrire: (v: T) => void } {
  let v = defaut;
  try {
    v = (JSON.parse(localStorage.getItem(cle) ?? "null") as T | null) ?? defaut;
  } catch {
    /* illisible ou navigation privée */
  }
  return {
    lire: () => v,
    ecrire(n) {
      v = n;
      try {
        localStorage.setItem(cle, JSON.stringify(n));
      } catch {
        /* pour cette visite seulement */
      }
    },
  };
}

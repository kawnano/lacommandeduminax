import { deverrouiller } from "@/components/son/moteur";
import { jouerEffet } from "@/components/son/effets";
import { Fini, Scene, trouver } from "./scene";

export { jouerEffet as son } from "@/components/son/effets";
export { note, glisse, habiboo } from "@/components/bouton-inutile/sons";
export { attenuer } from "@/components/son/moteur";
export * from "./scene";

export const arc = (k: number) => Math.sin(k * Math.PI);
export const aCote = (p: Promise<unknown>) => void p.catch(() => {});
export const choisir = <V>(l: readonly V[]): V => l[Math.floor(Math.random() * l.length)];
export const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- Les pages de la maquette ---

export type Page = "accueil" | "jeux" | "bazar" | "profil" | "jungles";
const CHEMINS: Record<string, Page> = { "/": "accueil", "/jeux": "jeux", "/bazar": "bazar", "/profil": "profil", "/jungles": "jungles" };
export const pageDe = (href: string): Page | null => CHEMINS[href.split("?")[0]] ?? null;
let page: Page = "accueil";
export const laPage = () => page;
const auChangement: ((p: Page) => void)[] = [];
export const quandLaPageChange = (f: (p: Page) => void) => void auChangement.push(f);

export function aller(p: Page) {
  arreter();
  page = p;
  for (const m of document.querySelectorAll<HTMLElement>("main[data-page]")) m.hidden = m.dataset.page !== p;
  for (const a of document.querySelectorAll("nav a, .lien-profil")) {
    const ici = pageDe(a.getAttribute("href") ?? "") === p;
    if (ici) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  // La même place pour le décor du bas que sur le site : au pied des pages longues, caché ailleurs.
  document.documentElement.dataset.scene = p === "jeux" || p === "bazar" ? "pied" : "cache";
  const bi = document.querySelector<HTMLElement>(".bi-place");
  if (bi) {
    if (p === "accueil") bi.dataset.accueil = "true";
    else delete bi.dataset.accueil;
  }
  scrollTo(0, 0);
  for (const f of auChangement) f(p);
}

// --- Un secret à la fois ---

let enCours: Scene | null = null;
export const occupe = () => enCours !== null;
export const laScene = () => enCours;
const auRepos: (() => void)[] = [];
/** Appelé chaque fois qu'un secret est fini : la loge se remet en place. */
export const quandCestFini = (f: () => void) => void auRepos.push(f);

export function arreter() {
  const c = enCours;
  enCours = null;
  c?.ranger();
}

/** Joue un secret : il coupe le précédent, et la page revient comme avant à la fin. */
export async function jouer(id: string, f: (c: Scene) => Promise<void>, ancre?: HTMLElement | null) {
  arreter();
  deverrouiller();
  const c = new Scene(ancre ?? trouver(".logo") ?? document.body);
  enCours = c;
  trouve(id);
  try {
    if (!c.en3D) jouerEffet("erreur");
    await f(c);
  } catch (e) {
    if (!(e instanceof Fini)) console.error(e);
  }
  if (enCours === c) {
    arreter();
    for (const g of auRepos) g();
  }
}

/** Prend la main pour longtemps (la loge) : n'est pas un secret, et n'arrête rien d'autre qu'elle-même. */
export function installer(f: (c: Scene) => Promise<void>) {
  arreter();
  const c = new Scene(trouver(".logo") ?? document.body);
  enCours = c;
  f(c).catch((e: unknown) => {
    if (!(e instanceof Fini)) console.error(e);
  });
  return c;
}

// --- Ce que l'on a trouvé (gardé pendant la visite) ---

const trouves = new Set<string>();
export function trouve(id: string) {
  if (!trouves.has(id)) trouves.add(id);
  parent.postMessage({ trouves: [...trouves] }, "*");
}

/** L'heure du site : la vraie, ou celle choisie dans la maquette. */
let heureChoisie: number | null = null;
/** La nuit ne se vit qu'une fois : après, la lumière revient, même à minuit. */
let nuitVecue = false;
export const heure = () => heureChoisie ?? new Date().getHours() + new Date().getMinutes() / 60;
export const direHeure = () => {
  const h = heure();
  return `${Math.floor(h)} h ${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
};
export const choisirHeure = (h: number | null) => {
  heureChoisie = h;
  nuitVecue = false;
  document.documentElement.toggleAttribute("data-nuit", estNuit());
};
export const finirLaNuit = () => {
  nuitVecue = true;
  document.documentElement.removeAttribute("data-nuit");
};
export const estNuit = () => !nuitVecue && (heure() < 5.5 || heure() >= 23.5);

/** Deux ou trois réponses sous la figurine qui parle. Rend celle qu'on a prise, ou undefined si on ne répond pas. */
export async function demander(c: Scene, reponses: readonly string[], x: number, y: number, ms = 12000): Promise<string | undefined> {
  const { el } = await import("./scene");
  const boite = c.poser(el("bi-choix"));
  const r = await c.geste<string>(ms, (ok) => {
    for (const mot of reponses) {
      const b = c.poser(el("bouton second", mot, "button"), boite);
      b.type = "button";
      b.onclick = () => ok(mot);
    }
    const l = boite.offsetWidth;
    Object.assign(boite.style, { left: `${Math.max(l / 2 + 8, Math.min(innerWidth - l / 2 - 8, x))}px`, top: `${y}px` });
  });
  boite.remove();
  return r;
}

const centre = (e: Element) => {
  const r = e.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
/** Un doigt appuie sur `de`, ou le tire jusqu'à `vers` : dans la maquette, il montre le geste à faire. */
export async function montrerDoigt(c: Scene, de: Element, vers?: Element, plusHaut = 0) {
  const { el } = await import("./scene");
  const d = c.poser(el("doigt"));
  const a = centre(de);
  a.y -= plusHaut;
  const b = vers ? centre(vers) : a;
  const placer = (k: number, appui: number) => (d.style.transform = `translate(${a.x + (b.x - a.x) * k}px,${a.y + (b.y - a.y) * k - (vers ? arc(k) * 90 : 0)}px) scale(${1.5 - 0.5 * appui})`);
  await c.faire(260, (k) => ((d.style.opacity = `${k}`), placer(0, k)));
  if (vers) await c.faire(620, (k) => placer(k * k * (3 - 2 * k), 1));
  aCote(c.faire(260, (k) => ((d.style.opacity = `${1 - k}`), placer(1, 1 - k))).then(() => d.remove()));
}

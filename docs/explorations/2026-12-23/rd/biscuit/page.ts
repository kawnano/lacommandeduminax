/**
 * Le biscuit : on casse un biscuit de la chance, on lit ses deux faces (ce qui va m'arriver ; ce que je dois faire arriver à quelqu'un),
 * la semaine passe sur le plateau tournant, puis on désigne son complice. Un biscuit sur quatre n'en a pas.
 */
import { $, attendre, borne, calme, doux, fichier } from "../commun/kit";
import { creerPlateau, type Cadre } from "../commun/plateau";
import { boutonSon, dureeVoix, parler } from "../commun/son";
import { Maille, type P3 } from "@/components/jeux/ville3d/briques";
import { creerPieces } from "@/components/jeux/plein-jour/pieces";
import { surnomDe } from "@/lib/bande";
import type { NomExpression } from "@/lib/expressions";
import { ASSIETTE, LONGUE, mesures, NB_CASES, MURAL, RONDE, type Mural } from "./decor";
import { COUPS, creerGateau } from "./gateau";
import { creerPapeterie, imprimerDevant, imprimerDos, insecable, RAPPORT, type Ruban, type Tampon } from "./papier";
import * as son from "./sons";
import { creerTablee, PAS_JOUR } from "./tablee";
import { AMIS, AVIS, citer, DUEL, FAUSSES_PISTES, GRILLE, JOUEUR, JOURS, MOI, PAPIERS, PENDANT_CE_TEMPS, SANS_EXCUSE, VEXE, VRAI, type Ami, type Avis, type Papier } from "./textes";

declare global {
  interface Window {
    __pret?: boolean;
    /** Essais : impose le hasard. */
    __force?: { destin?: boolean; reussir?: boolean; doute?: boolean; cible?: Ami };
    /** Avance sans dessiner (essais). */
    __muet?: boolean;
  }
}
window.__pret = false;

const page = $(".jeu");
const dit = $(".dit");
const zone = $(".actions");
const bulle = $(".parole");
const etiquette = $(".jour");
const tetes = $(".tetes");
const touche = $<HTMLButtonElement>(".touche-papier");
const cases = $(".cases");
const toi = $(".toi");
const classeur = $<HTMLButtonElement>(".classeur");
const toile = $<HTMLCanvasElement>("#toile");
const force = () => window.__force ?? {};
const auHasard = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
const melanger = <T,>(l: readonly T[]): T[] => l.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

type Ecran = "biscuit" | "papier" | "semaine" | "accuser" | "fin" | "collection";
let ecran: Ecran = "biscuit";
let cadrage: "biscuit" | "table" | "plateau" | "qui" | "face" | "mur" = "biscuit";
let vedette: Ami = "ours";
/** Sur un téléphone tenu debout : près de quelqu'un, ou assez loin pour voir tout le monde. */
let pres = false;

const plateau = creerPlateau(toile, {
  hauteur: 2.12,
  cadre: { cible: [0, 0.4, 1.9], lacet: 0, pente: 0.16, demiL: 0.6, demiH: 0.6, fov: 0.8, vite: 3 },
  image,
});
if (!plateau) {
  document.body.append(Object.assign(document.createElement("p"), { textContent: "Cet appareil ne sait pas casser un biscuit en 3D." }));
  throw new Error("Pas de 3D");
}
const P = plateau;
const table = creerTablee(P.moteur);
const gateau = creerGateau(P.moteur);
const papeterie = creerPapeterie(toile);
const miettes = creerPieces([[0.72, 0.42, 0.12], [0.85, 0.58, 0.22], [0.95, 0.78, 0.45], [0.5, 0.24, 0.06]]);
/** Le papier qui dépasse de la fente, avant que tout éclate. */
const languette = P.moteur.mailler(new Maille().peindre("#fff3d6", { brille: 0.1 }).nappe((u, v) => [(u - 0.5) * 0.2, (v - 1) * 0.34, 0.05 * Math.sin(v * 2) + 0.004], 2, 8).peindre("#b3182a", { brille: 0.1 }).nappe((u, v) => [(u - 0.5) * 0.2, (v - 1) * 0.34, 0.05 * Math.sin(v * 2) - 0.004], 2, 8));
let sortie = 0;
const mien = papeterie.ruban();
const sien = papeterie.ruban();
const portraits = new Map<string, HTMLImageElement>();

// --- La mise en page ---
const mode = () => (innerWidth >= 900 && innerHeight >= 560 ? "pc" : innerWidth > innerHeight ? "couche" : "haut");
/** Mon papier : en main (grand), ou rangé dans un coin pendant la semaine. */
let range = false;
let marge = 0;
function placer() {
  const [L, H, m] = [innerWidth, innerHeight, mode()];
  table.former(m === "haut" ? LONGUE : RONDE);
  page.classList.toggle("pc", m === "pc");
  page.classList.toggle("couche", m === "couche");
  const bas = $(".bas").offsetHeight;
  let grand: { x: number; y: number; l: number };
  let petit: { x: number; y: number; l: number };
  if (m === "pc") {
    const haut = Math.max(28, H * 0.12);
    const l = 430;
    const h = l / RAPPORT;
    grand = { x: L - 56 - l / 2, y: haut + 64 + 36 + h / 2, l };
    petit = grand;
    page.style.setProperty("--haut-jour", `${haut}px`);
    page.style.setProperty("--haut-bas", `${grand.y + h / 2 + 34}px`);
    if (ecran === "fin" || ecran === "collection") grand = { x: ecran === "fin" ? L - 56 - l / 2 : L / 2, y: ecran === "fin" ? grand.y : H * 0.45, l: ecran === "fin" ? l : 620 };
  } else if (m === "couche") {
    const l = Math.min(278, (H - bas - 20) * RAPPORT);
    grand = { x: L - 60 - 135, y: (H - bas) / 2 + 2, l };
    petit = { x: L - 275, y: 38, l: 104 };
    if (ecran === "collection") grand = { x: L / 2, y: (H - bas) / 2, l: Math.min(420, (H - bas - 30) * RAPPORT) };
  } else {
    const l = Math.min(L - 28, 460, (H - bas - 210) * RAPPORT);
    grand = { x: L / 2, y: H - bas - 14 - l / RAPPORT / 2, l };
    petit = { x: 70, y: 40, l: 112 };
    if (ecran === "collection") grand.y = H * 0.46;
  }
  Object.assign(mien.but, range ? petit : grand);
  Object.assign(sien.but, { x: grand.x, y: grand.y, l: grand.l });
  marge = m === "haut" ? Math.max(150, bas + 8) : 0;
  const enMain = (mien.montre && !range) || sien.montre;
  if (m === "haut" && enMain) marge = bas + 18 + grand.l / RAPPORT;

  // Où l'on touche le papier
  const r = sien.montre ? sien : mien;
  touche.hidden = !r.montre || r.but.alpha < 0.5 || ecran === "biscuit";
  touche.style.left = `${r.but.x - r.but.l / 2}px`;
  touche.style.top = `${r.but.y - r.but.l / RAPPORT / 2}px`;
  touche.style.width = `${r.but.l}px`;
  touche.style.height = `${r.but.l / RAPPORT}px`;
  touche.setAttribute("aria-label", range && m !== "pc" && r === mien ? "Relire mon papier" : "Retourner le papier");
  cadrer();
}
/** Le grand paravent prend la forme de l'écran : autant de colonnes qu'il faut pour que les papiers soient les plus grands possible. */
const FORMES: readonly Mural[] = [{ cols: 2, rangs: 8 }, { cols: 3, rangs: 5 }, { cols: 4, rangs: 4 }, { cols: 5, rangs: 3 }];
const TETE = 1.22;
function etendue(M: Mural) {
  const { haut, demi } = mesures(M);
  return { demiL: demi + (M.portrait ? 0.06 : 1.75), bas: MURAL.bas - (M.portrait ? 0.1 : 0.3), haut: haut + (M.portrait ? TETE : 0.34) };
}
function choisirMural(): Mural {
  const portrait = mode() === "haut";
  const [L, H] = [innerWidth, innerHeight - (portrait ? 58 : 12) - (portrait ? 90 : 84)];
  const taille = (M: Mural) => {
    const e = etendue(M);
    return Math.min(L / (2 * e.demiL), H / (e.haut - e.bas));
  };
  return FORMES.map((f) => ({ ...f, portrait })).sort((a, b) => taille(b) - taille(a))[0];
}
function cadreMural() {
  const e = etendue(table.S.mur ?? choisirMural());
  return { cible: [0, (e.haut + e.bas) / 2, MURAL.z] as P3, demiL: e.demiL, demiH: (e.haut - e.bas) / 2 };
}
function cadrer(sec = false) {
  const [H, m] = [innerHeight, mode()];
  const droite = m === "pc" ? 500 : m === "couche" ? 330 : 0;
  const c: Partial<Cadre> = { lacet: 0, vite: 3 };
  if (cadrage === "biscuit") {
    const bas = m === "haut" ? H * 0.17 : m === "pc" ? 110 : 70;
    Object.assign(c, { cible: [0, 0.3, ASSIETTE[2]], pente: m === "haut" ? 0.3 : 0.24, demiL: 0.6, demiH: m === "haut" ? 0.55 : 0.5, fov: m === "haut" ? 0.86 : 0.62, marges: [m === "haut" ? H * 0.36 : H * 0.3, 0, bas, 0] });
  } else if (cadrage === "mur") {
    const bas = m === "haut" ? 90 : 84;
    Object.assign(c, { ...cadreMural(), pente: 0.02, fov: 0.3, marges: [m === "haut" ? 58 : 12, 0, bas, 0] });
  } else if (cadrage === "face") {
    const t = table.tete(vedette);
    Object.assign(c, { cible: [t[0] * 0.93, t[1] - 0.1, t[2] * 0.93], pente: 0.04, lacet: -table.de(vedette).a * 0.8, demiL: m === "haut" ? 0.84 : 0.95, demiH: 0.95, fov: m === "haut" ? 1.25 : 0.85, marges: [m === "haut" ? 90 : 60, droite, m === "haut" ? marge : 20, 0], vite: 2.6 });
  } else {
    if (m === "haut") {
      // Debout : la table est en longueur, elle remplit l'écran, et les neuf restent dans l'image
      const v = cadrage === "qui" ? table.de(vedette) : null;
      const k = !v ? 0 : pres ? 0.6 : 0.1;
      const z = cadrage === "plateau" ? 0.88 : pres && v ? 0.7 : 1;
      Object.assign(c, {
        cible: [(v?.x ?? 0) * k, 0.3, -0.62 + ((v?.z ?? -0.62) + 0.62) * k],
        pente: 0.66,
        lacet: v ? -v.a * k * 0.4 : 0,
        demiL: 3.12 * z,
        demiH: (cadrage === "plateau" ? 2.4 : 2.72) * z,
        fov: 0.5,
        // Ce qui reste de hauteur va au paravent et aux lanternes, pas au sol
        marges: [74 + Math.max(0, H - 74 - marge - innerWidth * 0.98) * 0.7, 0, marge, 0],
      });
    } else {
      Object.assign(c, { cible: [0, 0.22, -0.5], pente: 0.4, demiL: 3.8, demiH: 2.12, fov: 0.42, marges: [m === "pc" ? 70 : 24, droite, m === "pc" ? 30 : 4, 0] });
      if (cadrage === "plateau") Object.assign(c, { cible: [0, 0.3, -0.35], demiL: 3.1, demiH: 1.75, pente: 0.5 });
      if (cadrage === "qui") {
        const t = table.tete(vedette);
        const k = 0.5;
        Object.assign(c, { cible: [t[0] * k, 0.22 + (t[1] - 0.22) * k * 0.7, -0.4 + (t[2] + 0.4) * k * 0.8], lacet: -table.de(vedette).a * 0.2, demiL: 3.8 * (m === "pc" ? 0.84 : 0.72), demiH: 2.2 * 0.72, pente: 0.38 });
      }
    }
  }
  P.viser(c, sec || calme);
  table.S.lacetBut = c.lacet ?? 0;
  if (sec) table.S.lacet = table.S.lacetBut;
}
addEventListener("resize", () => {
  if (table.S.mur) table.S.mur = choisirMural();
  placer();
  cadrer(true);
});

// --- Dire ---
let parleur: Ami | null = null;
let attente: { reste: number; mini: number; fini: () => void } | null = null;
/** Attend `s` secondes, ou que l'on touche l'écran. */
const lire = (s: number) => new Promise<void>((fini) => (attente = { reste: s, mini: 0.35, fini }));
const passer = () => {
  if (attente && attente.mini <= 0) attente.reste = 0;
};
const dureeLecture = (t: string) => 1.15 + t.length * 0.05;
function rejouer(e: Element) {
  e.classList.remove("neuf");
  void (e as HTMLElement).offsetWidth;
  e.classList.add("neuf");
}
function legende(texte: string | null, note?: string) {
  dit.hidden = !texte;
  if (texte) {
    dit.textContent = insecable(texte);
    if (note) dit.append(Object.assign(document.createElement("small"), { textContent: insecable(note) }));
    rejouer(dit);
  }
  placer();
}
function dire(qui: Ami, texte: string, force = 1) {
  parleur = qui;
  bulle.hidden = false;
  bulle.firstElementChild!.textContent = insecable(texte);
  rejouer(bulle);
  table.de(qui).parle = dureeVoix(qui, texte);
  parler(qui, texte, force);
}
const taire = () => {
  parleur = null;
  bulle.hidden = true;
};
/** Une ligne d'histoire : ce qui est entre guillemets sort de la bouche de `qui`, le reste se lit en bas. */
async function raconter(texte: string, qui?: Ami) {
  const m = qui ? /^« (.+?) »\s*(.*)$/.exec(texte) : null;
  if (m && qui) {
    legende(null);
    dire(qui, m[1]);
    if (m[2]) {
      await lire(Math.max(1.3, dureeVoix(qui, m[1]) + 0.2));
      legende(m[2]);
    }
  } else {
    taire();
    legende(texte);
  }
  await lire(dureeLecture(m && !m[2] ? m[1] : m ? m[2] : texte));
  taire();
}

// --- Agir ---
type Bouton = { t: string; cls?: string; svg?: string };
let choisir: ((n: number) => void) | null = null;
function boutons(liste: Bouton[], cls = "") {
  zone.className = `actions neuf ${cls}`;
  zone.replaceChildren(
    ...liste.map((b, i) => {
      const e = document.createElement("button");
      e.className = `bouton ${b.cls ?? ""}`;
      e.innerHTML = b.svg ?? "";
      e.append(Object.assign(document.createElement("span"), { textContent: insecable(b.t) }));
      e.addEventListener("click", () => {
        son.tic();
        choisir?.(i);
      });
      return e;
    }),
  );
  placer();
}
const rien = () => (zone.replaceChildren(), placer());
const demander = (liste: Bouton[], cls?: string) =>
  new Promise<number>((fini) => {
    boutons(liste, cls);
    choisir = (n) => {
      choisir = null;
      rien();
      fini(n);
    };
  });
function aller(e: Ecran, c: typeof cadrage) {
  ecran = e;
  cadrage = c;
  page.dataset.ecran = e;
  tetes.hidden = e !== "accuser";
  cases.hidden = e !== "collection";
  etiquette.hidden = e !== "semaine" && e !== "accuser";
  placer();
}
function regarderQui(qui: Ami | null, lampe = true, proche = false) {
  cadrage = qui ? "qui" : "table";
  pres = proche;
  if (qui) vedette = qui;
  table.S.lampe = qui && lampe ? qui : null;
  cadrer();
}

// --- La collection, gardée d'une fois sur l'autre si l'appareil veut bien ---
type Garde = { cible: Ami; mission: string; devant: Tampon; dos: Tampon };
const CLE = "biscuit-papiers";
let collection: Record<string, Garde> = {};
try {
  collection = JSON.parse(localStorage.getItem(CLE) ?? "{}");
} catch {}
const papierDe = (id: string) => PAPIERS.find((p) => p.id === id);
function compter() {
  const n = Object.keys(collection).length;
  classeur.hidden = ecran !== "biscuit" || !n || gateau.coups() > 0;
  classeur.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="13" height="7" rx="1"/><rect x="8" y="14" width="13" height="6" rx="1" fill="currentColor"/></svg><b>${n}</b>`;
}
/** Imprime un papier sur un ruban : ses deux faces, ses tampons. */
function imprimer(r: Ruban, p: Papier, dos: { texte: string; cible: Ami | null }, devantT?: Tampon, dosT?: Tampon) {
  imprimerDevant(r.devant.g, p.devant, p.chiffres, devantT);
  r.devant.maj();
  imprimerDos(r.dos.g, dos.texte, dos.cible ? (portraits.get(dos.cible) ?? null) : null, dosT);
  r.dos.maj();
}
/** Les papiers s'épinglent dans l'ordre où ils sont arrivés. */
const rang = (id: string) => Object.keys(collection).indexOf(id);
const missionDe = (id: string, cible: Ami) => citer(papierDe(id)!.dos, cible);
function epingler(id: string, sec = false) {
  const g = collection[id];
  const n = rang(id);
  const p = papierDe(id);
  if (!g || !p) return;
  const c = document.createElement("canvas");
  c.width = 1240;
  c.height = 580;
  imprimerDevant(c.getContext("2d")!, p.devant, p.chiffres, g.devant);
  table.epingler(n, (k, l, h) => k.drawImage(c, 0, 0, l, h), sec);
}

// --- Le doigt ---
let tournable: ((sens: 1 | -1) => void) | null = null;
let glisse: { a: number; id: number } | null = null;
const angleDuDoigt = (e: PointerEvent) => {
  const c = P.projeter(table.milieu());
  return Math.atan2(e.clientX - c.x, (e.clientY - c.y) / 0.6);
};
toile.addEventListener("pointerdown", (e) => {
  passer();
  if (ecran === "biscuit") return frapper(e.clientX, e.clientY);
  if (!range && ecran === "semaine" && mode() !== "pc" && mien.montre) {
    range = true;
    son.papier();
    placer();
  }
  if (tournable) {
    glisse = { a: angleDuDoigt(e), id: e.pointerId };
    toile.setPointerCapture(e.pointerId);
  }
});
toile.addEventListener("pointermove", (e) => {
  if (!glisse || glisse.id !== e.pointerId || !tournable) return;
  const a = angleDuDoigt(e);
  let d = a - glisse.a;
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  glisse.a = a;
  const avant = table.S.main;
  table.S.main = borne(avant + d, -PAS_JOUR, PAS_JOUR);
  if (Math.floor(avant * 9) !== Math.floor(table.S.main * 9)) son.tic();
  if (Math.abs(table.S.main) > PAS_JOUR * 0.8) finirTour();
});
const finirTour = () => {
  const s = table.S.main;
  glisse = null;
  if (Math.abs(s) > 0.3 && tournable) tournable(s > 0 ? 1 : -1);
  else table.S.main = 0;
};
for (const e of ["pointerup", "pointercancel"] as const) toile.addEventListener(e, () => glisse && finirTour());
$(".bas").addEventListener("pointerdown", passer);

// Le papier se retourne d'un toucher, ou en le tirant
let tire: { x: number; y: number; de: number; loin: number } | null = null;
let surRetourne: (() => void) | null = null;
const enMain = () => (sien.montre ? sien : mien);
function retourner(r = enMain()) {
  r.but.tour = Math.floor(r.but.tour + 0.001) + 1;
  son.papier();
  surRetourne?.();
}
/** Mon papier se tourne de ce côté, s'il n'y est pas : 0, ce qui va m'arriver ; 1, ce que je dois faire. */
function montrerFace(f: 0 | 1) {
  const t = Math.round(mien.but.tour);
  mien.but.tour = Math.abs(t % 2) === f ? t : t + 1;
}
touche.addEventListener("pointerdown", (e) => {
  tire = { x: e.clientX, y: e.clientY, de: Math.round(enMain().but.tour), loin: 0 };
  touche.setPointerCapture(e.pointerId);
});
touche.addEventListener("pointermove", (e) => {
  if (!tire || (range && mode() !== "pc")) return;
  tire.loin = Math.hypot(e.clientX - tire.x, e.clientY - tire.y);
  if (tire.loin > 8) {
    const r = enMain();
    r.tour = r.but.tour = tire.de + Math.min(0.92, tire.loin / 240);
  }
});
const lacherPapier = () => {
  const t = tire;
  tire = null;
  if (!t || t.loin <= 8) return;
  const r = enMain();
  if (t.loin > 60) retourner(r);
  else r.but.tour = t.de;
  setTimeout(() => (glissait = false), 0);
  glissait = true;
};
let glissait = false;
touche.addEventListener("pointerup", lacherPapier);
touche.addEventListener("pointercancel", lacherPapier);
touche.addEventListener("click", () => {
  if (glissait) return;
  if (range && mode() !== "pc" && !sien.montre) {
    range = false;
    son.papier();
    return placer();
  }
  retourner();
});

// --- 1. Casser ---
let surCasse: (() => void) | null = null;
let surCoup: (() => void) | null = null;
function frapper(px?: number, py?: number) {
  if (!surCasse) return;
  const c = P.projeter(gateau.milieu());
  const e = P.projeter([ASSIETTE[0] + 0.5, ASSIETTE[1] + 0.34, ASSIETTE[2]]);
  const k = Math.max(20, e.x - c.x);
  const x = px === undefined ? (Math.random() - 0.5) * 1.1 : (px - c.x) / k;
  const y = py === undefined ? 0.2 : (c.y - py) / k;
  if (Math.hypot(x, y) > 1.9) return;
  const avant = gateau.coups();
  const fini = gateau.taper(borne(x, -1, 1), borne(y, -1, 1));
  if (gateau.coups() === avant) return;
  const n = gateau.coups();
  const eclats = fini ? 120 : 6 + n * 9;
  for (let i = 0; i < eclats; i++) {
    const p = gateau.miette();
    const f = fini ? 1 : 0.55;
    miettes.lancer({ x: p[0], y: p[1], z: p[2], vx: (p[0] - ASSIETTE[0]) * 3 * f + (Math.random() - 0.5) * 2.2 * f, vy: (1 + Math.random() * 3.4) * f, vz: (Math.random() - 0.4) * 2.4 * f, va: Math.random() * 16, vb: Math.random() * 16, a: 0, b: 0, e: 0.012 + Math.random() ** 2 * 0.045, c: [0.55 + Math.random() * 0.4, 0.3 + Math.random() * 0.3, 0.08 + Math.random() * 0.16], vie: 0.9 + Math.random() * 0.8 });
  }
  if (!fini) {
    son.craquer(n);
    compter();
    surCoup?.();
    return;
  }
  son.eclater();
  surCasse();
}
async function casser() {
  aller("biscuit", "biscuit");
  mien.montre = sien.montre = false;
  range = false;
  legende(null);
  table.raz();
  table.airs();
  table.S.lampe = null;
  table.S.secretBut = table.S.ventBut = 0;
  gateau.servir();
  sortie = 0;
  compter();
  const mots = ["Casser", "Plus fort", "Encore", "Il va céder"];
  const poser = () => {
    boutons([{ t: mots[Math.min(gateau.coups(), COUPS - 1)] }]);
    zone.classList.toggle("neuf", gateau.coups() === 0);
    choisir = () => frapper();
  };
  await new Promise<void>((fini) => {
    surCoup = () => {
      poser();
      toi.hidden = true;
      table.tousVers(null);
      const c = auHasard(table.convives.slice(2, 7));
      c.saut = 0.6;
      c.humeur = auHasard(["surpris", "suspicieux", "inquiet"] as const);
    };
    surCasse = () => {
      surCasse = surCoup = null;
      choisir = null;
      fini();
    };
    poser();
  });
  classeur.hidden = true;
  toi.hidden = true;
  rien();
  table.convives.forEach((c, i) => {
    c.humeur = i % 2 ? "choque" : "surpris";
    c.saut = 1;
  });
}

// --- 2. Lire, et retourner ---
type Manche = { sort: Papier; mission: Papier; cible: Ami; complice: Ami | null; suspects: Suspect[]; temoins: Ami[]; souvenirs: Map<Ami, { fait: string; note?: string }>; dos?: Tampon };
/** Quelqu'un de louche. `avis` : ce qu'un voisin pense de son excuse ; sans avis, il ne s'explique pas. */
type Suspect = { qui: Ami; louche: string; alibi: string; avis: Avis | null };
async function lireLePapier(M: Manche) {
  imprimer(mien, M.sort, { texte: citer(M.mission.dos, M.cible), cible: M.cible });
  await attendre(calme ? 100 : 420);
  const c = P.projeter(gateau.milieu());
  Object.assign(mien, { montre: true, x: c.x, y: c.y, l: 70, alpha: 0, roule: 1, tour: 0, coin: 0, penche: -0.5, vite: 4.2 });
  Object.assign(mien.but, { alpha: 1, roule: 1, tour: 0, coin: 0, penche: -0.02 });
  ecran = "papier";
  page.dataset.ecran = "papier";
  son.papier();
  boutons([{ t: "Retourner" }]);
  zone.style.visibility = "hidden";
  await attendre(calme ? 100 : 520);
  mien.but.roule = 0;
  mien.vite = 7;
  aller("papier", "table");
  table.airs();
  await attendre(calme ? 200 : 1000);
  zone.style.visibility = "";
  rejouer(zone);
  mien.but.coin = 1;
  await new Promise<void>((fini) => {
    surRetourne = fini;
    choisir = () => retourner();
  });
  surRetourne = null;
  choisir = null;
  mien.but.coin = 0;
  zone.style.visibility = "hidden";
  // Le secret : la salle s'éteint, sauf sur la cible, qui ne se doute de rien
  son.secret();
  table.S.secretBut = 1;
  table.humeur(M.cible, "content");
  table.fixer(M.cible, true);
  regarderQui(M.cible);
  await attendre(calme ? 100 : 1300);
  zone.style.visibility = "";
  await demander([{ t: "Ni vu ni connu" }]);
  table.S.secretBut = 0;
  table.airs();
  range = true;
  montrerFace(0);
  regarderQui(null);
}

// --- 3. La semaine ---
const titreJour = (n: number) => {
  etiquette.textContent = JOURS[n];
  rejouer(etiquette);
};
async function tourner(n: number) {
  legende(null);
  regarderQui(null);
  cadrage = "plateau";
  table.lacher();
  boutons([{ t: "Faire tourner" }]);
  const sens = await new Promise<1 | -1>((fini) => {
    tournable = fini;
    choisir = () => fini(1);
  });
  tournable = null;
  choisir = null;
  rien();
  table.S.angleBut += sens * PAS_JOUR;
  table.S.main = 0;
  table.jour(n, -sens);
  son.tourner();
  await attendre(calme ? 100 : 480);
  titreJour(n);
  son.jour();
  await attendre(calme ? 100 : 420);
}
/** Quelqu'un a un drôle d'air. */
async function faireLouche(M: Manche, s: Manche["suspects"][number]) {
  son.louche();
  regarderQui(s.qui, true, true);
  table.humeur(s.qui, auHasard(["malicieux", "suspicieux", "siffle"] as const));
  table.fixer(s.qui, true);
  if (Math.random() < 0.5) table.detourner(s.qui);
  table.de(s.qui).avanceBut = 0.6;
  M.souvenirs.set(s.qui, { fait: s.louche, note: SANS_EXCUSE });
  await raconter(s.louche);
  table.de(s.qui).avanceBut = 0;
  remettre(s.qui, false);
}
/** … et il s'explique. Un voisin donne son avis : franc, il est sûr ; mou ou moqueur, il ne prouve rien. */
async function sExpliquer(M: Manche, s: Suspect) {
  if (!s.avis) return;
  regarderQui(s.qui, true, true);
  table.humeur(s.qui, auHasard(["blase", "boude", "gene"] as const));
  table.fixer(s.qui, true);
  await raconter(s.alibi, s.qui);
  const t = M.temoins.pop()!;
  table.regarder(t, s.qui);
  regarderQui(t, true, true);
  table.humeur(t, s.avis === "ferme" ? "content" : s.avis === "mou" ? "gene" : "sceptique");
  await raconter(`« ${auHasard(AVIS[s.avis].dit)} »`, t);
  M.souvenirs.set(s.qui, { fait: s.louche, note: citer(AVIS[s.avis].note, t) });
  remettre(t, false);
  remettre(s.qui, false);
}
const OEIL = [
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-label="discret"><path d="M3 10c3 5.300 15 5.300 18 0M5.500 13.500 4 16M12 14.500V17.500M18.500 13.500 20 16"/></svg>`,
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-label="un peu voyant"><path d="M2.500 11h19c-3 7-16 7-19 0z"/><path d="M8.800 11a3.200 3.200 0 0 0 6.400 0z" fill="currentColor"/></svg>`,
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-label="très voyant"><path d="M2 13C5.500 5.500 18.500 5.500 22 13c-3.500 7.500-16.500 7.500-20 0z"/><circle cx="12" cy="13" r="3.400" fill="currentColor"/><path d="M12 3.500V1.500M5.500 5.200 4.300 3.600M18.500 5.200l1.200-1.600"/></svg>`,
];
/** Ma mission. Rend vrai quand c'est réglé (en bien ou en mal) ; faux s'il faut réessayer demain. */
async function mission(M: Manche, faites: Set<number>): Promise<boolean> {
  const { cible, mission: p } = M;
  regarderQui(cible, true);
  montrerFace(1);
  table.S.secretBut = 0.35;
  table.humeur(cible, "neutre");
  son.secret();
  // À l'ordinateur, mon papier est déjà sous mes yeux
  legende(mode() === "pc" ? null : citer(p.dos, cible));
  const reste = [0, 1, 2].filter((i) => !faites.has(i));
  const n = reste[await demander(reste.map((i) => ({ t: p.approches[i].t, cls: "second approche", svg: OEIL[i] })))];
  faites.add(n);
  montrerFace(0);
  table.S.secretBut = 0;
  legende(null);
  const a = p.approches[n];
  const pris = force().reussir ?? Math.random() < [0.55, 0.72, 1][n];
  table.fixer(cible, true);
  table.humeur(cible, n === 2 ? "surpris" : "pensif");
  await attendre(calme ? 100 : 550);
  if (!pris && a.rate) {
    son.manque();
    table.humeur(cible, "blase");
    await raconter(a.rate, cible);
    if (faites.size < 2) {
      await raconter("Demain, peut-être.");
      remettre(cible);
      return false;
    }
    M.dos = { t: "Raté", ton: "or" };
    await raconter("Tant pis. Le destin fera un effort.");
    remettre(cible);
    return true;
  }
  table.de(cible).saut = 0.7;
  table.humeur(cible, n === 2 ? "choque" : auHasard(["content", "rire", "emerveille"] as const));
  await raconter(a.ok, cible);
  const doute = force().doute ?? Math.random() < [0, 0.45, 0.85][n];
  if (doute && !(await duel(cible))) {
    M.dos = { t: "Grillé", ton: "or" };
    remettre(cible);
    return true;
  }
  M.dos = { t: "Accompli", ton: "or" };
  son.reussi();
  // Son papier à lui : ma mission, c'était sa prédiction
  legende("Son papier, à lui.");
  imprimer(sien, p, { texte: p.dos, cible });
  sortirDe(sien, cible, 0);
  regarderQui(cible, true);
  await lire(dureeLecture(p.devant) + 1.4);
  ranger(sien);
  remettre(cible);
  return true;
}
/** Il se rassoit comme avant ; `sage` : et reprend un air innocent. */
function remettre(qui: Ami, sage = true) {
  const c = table.de(qui);
  Object.assign(c, { tenu: false, lacetBut: c.face, avanceBut: 0, leveBut: 0 });
  if (sage) c.humeur = "neutre" satisfies NomExpression;
}
/** Un papier sort de la poche de quelqu'un et vient sous mes yeux. */
function sortirDe(r: Ruban, qui: Ami, tour: number) {
  const c = P.projeter(table.tete(qui));
  Object.assign(r, { montre: true, x: c.x, y: c.y + 30, l: 60, alpha: 0, roule: 1, tour, coin: 0, penche: 0.5, vite: 5 });
  Object.assign(r.but, { alpha: 1, roule: 0, tour, coin: 0, penche: 0.015 });
  son.papier();
  placer();
}
function ranger(r: Ruban) {
  r.montre = false;
  placer();
}

/** Il se doute de quelque chose. Il faut tenir son regard, doigt appuyé, même quand il dit de lâcher. */
async function duel(cible: Ami): Promise<boolean> {
  legende(null);
  vedette = cible;
  table.S.duel = cible;
  table.S.lampe = cible;
  table.S.secretBut = 0.75;
  table.tousVers(cible);
  table.affronter(cible);
  table.humeur(cible, "suspicieux");
  table.de(cible).avanceBut = 0.3;
  cadrage = "face";
  cadrer();
  son.alerte();
  await attendre(calme ? 100 : 700);
  const repliques = auHasard(DUEL);
  const e = document.createElement("button");
  e.className = "bouton tenir";
  e.innerHTML = "<i></i><span>Soutenir son regard</span>";
  zone.className = "actions neuf";
  zone.replaceChildren(e);
  placer();
  let appuie = false;
  let tenu = 0;
  let essais = 0;
  const DUREE = 5.6;
  const gagne = await new Promise<boolean>((fini) => {
    const mot = $(".tenir span");
    const debut = (x: Event) => {
      x.preventDefault();
      if (appuie) return;
      appuie = true;
      tenu = 0;
      dite = -1;
      mot.textContent = "Ne lâche pas";
    };
    const fin = () => {
      if (!appuie) return;
      appuie = false;
      // Un simple toucher : on n'a pas encore compris, on recommence
      if (tenu < 0.7 && essais++ < 3) {
        mot.textContent = "Garde le doigt appuyé";
        e.style.setProperty("--tenu", "0");
        return;
      }
      surTemps = null;
      fini(false);
    };
    e.addEventListener("pointerdown", (x) => (e.setPointerCapture(x.pointerId), debut(x)));
    for (const k of ["pointerup", "pointercancel", "blur"]) e.addEventListener(k, fin);
    e.addEventListener("keydown", (x) => (x.key === " " || x.key === "Enter") && debut(x));
    e.addEventListener("keyup", fin);
    e.addEventListener("contextmenu", (x) => x.preventDefault());
    let dite = -1;
    let bat = 0;
    surTemps = (dt) => {
      if (!appuie) return;
      tenu += dt;
      bat -= dt;
      if (bat <= 0) {
        son.coeur();
        bat = 0.95 - tenu * 0.09;
      }
      e.style.setProperty("--tenu", String(borne(tenu / DUREE)));
      const k = Math.min(2, Math.floor((tenu - 0.5) / 1.65));
      if (k > dite && tenu > 0.5) {
        dite = k;
        dire(cible, repliques[k], 0.7);
        table.humeur(cible, (["suspicieux", "sceptique", "sourire"] as const)[k]);
      }
      table.de(cible).avanceBut = 0.3 + borne(tenu / DUREE) * 0.5;
      if (tenu >= DUREE) {
        surTemps = null;
        fini(true);
      }
    };
  });
  rien();
  if (gagne) {
    table.humeur(cible, "blase");
    dire(cible, repliques[3]);
    await lire(1.9);
  } else {
    son.alerte();
    table.humeur(cible, "crie");
    table.de(cible).leveBut = 1;
    table.de(cible).saut = 1;
    cadrer();
    dire(cible, auHasard(GRILLE), 1.4);
    await lire(2.4);
    taire();
    legende("Il sait. Il le dira à tout le monde.");
    await lire(2.4);
  }
  taire();
  table.de(cible).avanceBut = 0;
  table.S.duel = null;
  table.S.secretBut = 0;
  table.lacher();
  regarderQui(cible, true);
  return gagne;
}
let surTemps: ((dt: number) => void) | null = null;

async function semaine(M: Manche) {
  aller("semaine", "table");
  titreJour(0);
  const [s1, s2, s3, s4] = M.suspects;
  const faites = new Set<number>();
  const expliques = new Set<Suspect>();
  const expliquer = async (...qui: Suspect[]) => {
    for (const s of qui) if (!expliques.has(s)) {
      expliques.add(s);
      await sExpliquer(M, s);
    }
  };

  await tourner(1);
  const [a, b] = M.temoins;
  regarderQui(a, true, true);
  table.regarder(a, b);
  table.regarder(b, a);
  table.humeur(a, "malicieux");
  table.humeur(b, "surpris");
  const vu = citer(auHasard(PENDANT_CE_TEMPS), a, b);
  M.souvenirs.set(a, { fait: vu });
  await raconter(vu);
  table.lacher();
  await faireLouche(M, s1);

  await tourner(2);
  await faireLouche(M, s2);
  let regle = await mission(M, faites);

  await tourner(3);
  if (!regle) regle = await mission(M, faites);
  else await expliquer(s1);
  await faireLouche(M, s3);
  await expliquer(s1);

  await tourner(4);
  await faireLouche(M, s4);
  await expliquer(s2, s3, s4);
  // Et là, ça m'arrive
  regarderQui(JOUEUR, true);
  table.humeur(JOUEUR, "surpris");
  table.S.secretBut = 0.4;
  son.jour();
  for (const t of M.sort.arrive) await raconter(t);
  table.S.secretBut = 0;
  // Tout le monde me regarde. Sauf deux : le complice, et un autre qui n'y est pour rien. C'est le seul indice que personne ne commente.
  regarderQui(null);
  table.tousVers(JOUEUR);
  table.humeur(JOUEUR, "choque");
  table.de(JOUEUR).saut = 0.9;
  const ailleurs = melanger(AMIS.filter((q) => q !== JOUEUR && !M.suspects.some((s) => s.qui === q)));
  const fuyants = M.complice ? [M.complice, ailleurs[0]] : ailleurs.slice(0, 2);
  for (const c of table.convives) if (c.qui !== JOUEUR) {
    c.humeur = auHasard(["surpris", "sourire", "neutre"] as const);
    if (!fuyants.includes(c.qui)) continue;
    c.humeur = "siffle";
    table.fuir(c.qui, JOUEUR);
  }
  legende("Tout le monde te regarde. Enfin, presque.");
  await demander([{ t: "C'est arrivé !" }]);
  montrerFace(0);
  legende(null);
  son.reussi();
}

// --- 4. Accuser ---
async function accuser(M: Manche): Promise<Ami | null> {
  aller("accuser", "table");
  regarderQui(null);
  table.S.angleBut += PAS_JOUR;
  table.jour(5, -1);
  son.tourner();
  titreJour(5);
  table.lacher();
  const airs = melanger(["suspicieux", "malicieux", "sceptique", "siffle", "gene", "blase", "inquiet", "pensif", "neutre"] as const);
  table.convives.forEach((c, i) => {
    remettre(c.qui);
    c.humeur = airs[i];
  });
  legende("Qui était ton complice ?");
  const reponse = await new Promise<Ami | null>((fini) => {
    const destin: Bouton = { t: "Personne. C'est le destin.", cls: "second" };
    boutons([destin]);
    choisir = () => fini(null);
    toucher = (qui) => {
      if (table.S.lampe && table.S.lampe !== qui) remettre(table.S.lampe);
      if (qui === JOUEUR) {
        table.S.lampe = qui;
        table.humeur(qui, "blase");
        table.de(qui).saut = 0.7;
        taire();
        legende("Ça, c'est toi. Tu t'en souviendrais.");
        boutons([destin]);
        choisir = () => fini(null);
        return;
      }
      table.S.lampe = qui;
      table.fixer(qui, true);
      table.de(qui).saut = 0.7;
      table.humeur(qui, auHasard(["surpris", "gene", "inquiet", "sceptique", "choque"] as const));
      dire(qui, auHasard(MOI));
      const su = M.souvenirs.get(qui);
      legende(su?.fait ?? auHasard(["Rien à signaler. C'est bien ça qui est louche.", "Il n'a rien fait de la semaine. Trop facile.", "Aucun souvenir de lui. Pratique."]), su?.note);
      const cote = zone.childElementCount;
      boutons([{ t: "C'est toi" }, destin]);
      if (cote > 1) zone.classList.remove("neuf");
      choisir = (n) => fini(n === 0 ? qui : null);
    };
  });
  toucher = null;
  choisir = null;
  taire();
  rien();
  return reponse;
}
/** Le vent du destin emporte des papiers à travers la salle, pendant tant de secondes. */
let bourrasque = 0;
const PAPIERS_VOLANTS: P3[] = [[0.95, 0.85, 0.66], [0.95, 0.85, 0.66], [0.6, 0.03, 0.06], [0.7, 0.45, 0.16]];
function souffler(dt: number) {
  bourrasque -= dt;
  if (Math.random() > dt * 26) return;
  for (let i = 0; i < 3; i++) {
    miettes.lancer({ x: -5 - Math.random() * 1.5, y: 0.6 + Math.random() * 2.2, z: -3.4 + Math.random() * 5.4, vx: 7 + Math.random() * 5, vy: 1.6 + Math.random() * 2, vz: (Math.random() - 0.4) * 1.5, a: Math.random() * 6, b: Math.random() * 6, va: 5 + Math.random() * 9, vb: 4 + Math.random() * 9, e: 0.16 + Math.random() * 0.26, c: auHasard(PAPIERS_VOLANTS), vie: 2.2 });
  }
}
let toucher: ((qui: Ami) => void) | null = null;
for (const qui of AMIS) {
  const b = document.createElement("button");
  b.dataset.qui = qui;
  b.setAttribute("aria-label", surnomDe(qui));
  b.addEventListener("click", () => toucher?.(qui));
  tetes.append(b);
}

async function reveler(M: Manche, choix: Ami | null): Promise<Tampon> {
  const { complice } = M;
  tetes.hidden = true;
  legende(null);
  table.S.lampe = null;
  table.S.figes = true;
  table.S.secretBut = 1;
  regarderQui(null);
  // La lampe hésite, passe de l'un à l'autre, ralentit
  const tour = melanger(AMIS.filter((a) => a !== complice && a !== choix && a !== JOUEUR)).slice(0, calme ? 2 : 6);
  await attendre(calme ? 50 : 500);
  for (const [i, qui] of tour.entries()) {
    table.S.lampe = qui;
    table.humeur(qui, auHasard(["surpris", "inquiet", "choque", "gene"] as const));
    table.de(qui).saut = 0.35;
    if (i % 2) son.tic();
    else son.coeur();
    await attendre(calme ? 300 : 170 + i * i * 14);
  }
  table.S.lampe = null;
  await attendre(calme ? 50 : 500);
  if (choix && choix !== complice) {
    regarderQui(choix, true);
    table.fixer(choix, true);
    table.humeur(choix, "crie");
    table.de(choix).saut = 1;
    dire(choix, auHasard(VEXE), 1.3);
    await lire(2.3);
    taire();
    remettre(choix);
    table.humeur(choix, "boude");
  }
  let tampon: Tampon;
  if (complice) {
    // Il se lève
    table.S.trahi = complice;
    table.S.secretBut = 0.55;
    son.lever();
    const c = table.de(complice);
    c.leveBut = 1;
    c.saut = 0.8;
    regarderQui(complice, true);
    table.fixer(complice, true);
    table.tousVers(complice);
    const trouve = choix === complice;
    table.humeur(complice, trouve ? "gene" : "fier");
    await attendre(calme ? 100 : 700);
    if (!trouve) {
      dire(complice, choix ? VRAI.fier : VRAI.destin);
      await lire(2.3);
      table.humeur(complice, "victoire");
    }
    dire(complice, M.sort.aveu);
    await lire(dureeLecture(M.sort.aveu) + 0.3);
    taire();
    // Ce qu'il fallait voir
    legende(M.suspects.find((s) => s.qui === complice)?.avis ? "Son excuse était inventée. Et samedi, il regardait ailleurs." : "Pas d'excuse. Et samedi, il regardait ailleurs.");
    await lire(3);
    table.S.secretBut = 0.8;
    legende("Son papier, depuis mardi.");
    imprimer(sien, M.sort, { texte: M.sort.surToi, cible: null });
    sortirDe(sien, complice, 1);
    tampon = trouve ? { t: "Démasqué", ton: "rouge" } : { t: "Dupé", ton: "noir" };
  } else {
    // Personne. Le vent.
    table.S.ventBut = 1;
    table.S.secretBut = 0.3;
    son.vent();
    bourrasque = calme ? 0 : 3.2;
    regarderQui(null);
    table.S.figes = false;
    table.convives.forEach((c, i) => {
      c.humeur = (["inquiet", "peur", "choque"] as const)[i % 3];
      c.tenu = false;
    });
    await attendre(calme ? 100 : 1900);
    legende("Personne.");
    await lire(2.2);
    legende("Vraiment personne. C'est arrivé tout seul.");
    tampon = choix ? { t: "Parano", ton: "noir" } : { t: "Le destin, vraiment", ton: "rouge" };
  }
  await demander([{ t: "Tamponner" }]);
  ranger(sien);
  table.S.figes = false;
  return tampon;
}

// --- 5. Tamponner, garder ---
async function frapperTampon(face: "devant" | "dos", q: Tampon, imprimerFace: () => void) {
  papeterie.preparer(q);
  mien.frappe = 1;
  const duree = calme ? 0.05 : 0.2;
  await new Promise<void>((fini) => {
    surTemps = (dt) => {
      mien.frappe = Math.max(0, mien.frappe - dt / duree);
      if (mien.frappe > 0) return;
      surTemps = null;
      fini();
    };
  });
  imprimerFace();
  mien[face].maj();
  mien.frappe = -1;
  mien.choc = calme ? 0 : 1;
  son.tampon();
}
async function finir(M: Manche, devant: Tampon) {
  const dos = M.dos ?? { t: "Raté", ton: "or" };
  aller("fin", "table");
  table.S.ventBut = 0;
  table.S.secretBut = 0.6;
  regarderQui(null);
  range = false;
  legende(null);
  montrerFace(0);
  placer();
  await attendre(calme ? 100 : 750);
  await frapperTampon("devant", devant, () => imprimerDevant(mien.devant.g, M.sort.devant, M.sort.chiffres, devant));
  await attendre(calme ? 500 : 1250);
  retourner(mien);
  await attendre(calme ? 100 : 950);
  await frapperTampon("dos", dos, () => imprimerDos(mien.dos.g, citer(M.mission.dos, M.cible), portraits.get(M.cible) ?? null, dos));
  collection[M.sort.id] = { cible: M.cible, mission: M.mission.id, devant, dos };
  try {
    localStorage.setItem(CLE, JSON.stringify(collection));
  } catch {}
  table.S.secretBut = 0.2;
  table.airs();
  await attendre(calme ? 100 : 500);
  const n = await demander([{ t: "Un autre biscuit" }, { t: "Mes papiers", cls: "second" }]);
  // Il file s'épingler au paravent
  const c = P.projeter(table.place(rang(M.sort.id)).p);
  montrerFace(0);
  mien.vite = 6;
  touche.hidden = true;
  Object.assign(mien.but, { x: c.x, y: c.y, l: 60 });
  son.papier();
  await attendre(calme ? 50 : 420);
  mien.montre = false;
  epingler(M.sort.id);
  gateau.balayer();
  await attendre(calme ? 50 : 320);
  if (n === 1) await voirPapiers();
}

// --- La collection ---
/** Un battement de paupière : on change de décor dans le noir. */
async function dansLeNoir(f: () => void) {
  const noir = $(".noir");
  noir.classList.add("la");
  await attendre(calme ? 50 : 240);
  f();
  cadrer(true);
  noir.classList.remove("la");
}
async function voirPapiers() {
  rien();
  legende(null);
  const ids = Object.keys(collection);
  // Celui que visait le dernier papier vient voir, avec un curieux
  const dernier = collection[ids[ids.length - 1]]?.cible ?? "ours";
  const autre = auHasard(AMIS.filter((a) => a !== dernier && a !== JOUEUR && a !== "gorille"));
  await dansLeNoir(() => {
    table.S.mur = choisirMural();
    table.S.curieux = [dernier, autre];
    table.S.interet = ids.length - 1;
    table.humeur(dernier, ids.length === NB_CASES ? "victoire" : "malicieux");
    table.humeur(autre, "emerveille");
    table.compte(`${ids.length} sur ${NB_CASES}`);
    aller("collection", "mur");
  });
  classeur.hidden = true;
  toi.hidden = true;
  mien.montre = sien.montre = false;
  table.S.secretBut = 0;
  cases.replaceChildren(
    ...ids.map((id) => {
      const b = document.createElement("button");
      b.dataset.id = id;
      b.setAttribute("aria-label", papierDe(id)?.devant ?? "");
      b.addEventListener("click", () => {
        const g = collection[id];
        const p = papierDe(id)!;
        imprimer(sien, p, { texte: missionDe(g.mission, g.cible), cible: g.cible }, g.devant, g.dos);
        const c = P.projeter(table.place(rang(id)).p);
        Object.assign(sien, { montre: true, x: c.x, y: c.y, l: b.offsetWidth, alpha: 1, roule: 0, tour: 0, coin: 0, penche: 0, vite: 8 });
        Object.assign(sien.but, { alpha: 1, roule: 0, tour: 0, coin: 1, penche: -0.02 });
        son.papier();
        table.S.interet = rang(id);
        table.humeur(table.S.curieux[1], auHasard(["rire", "surpris", "malicieux", "emerveille"] as const));
        cases.hidden = true;
        placer();
      });
      return b;
    }),
  );
  surRetourne = () => (sien.but.coin = 0);
  for (;;) {
    await demander([{ t: "Retour", cls: "second" }]);
    if (!sien.montre) break;
    ranger(sien);
    cases.hidden = false;
  }
  surRetourne = null;
  legende(null);
  await dansLeNoir(() => {
    table.S.mur = null;
    aller("biscuit", "biscuit");
  });
}

// --- Chaque image ---
let dernierTic = 0;
function image(t: number, dt: number) {
  if (attente) {
    attente.reste -= dt;
    attente.mini -= dt;
    if (attente.reste <= 0) {
      const f = attente.fini;
      attente = null;
      f();
    }
  }
  surTemps?.(dt);
  table.avancer(dt);
  if (gateau.avancer(dt) === "pose") {
    son.poser();
    table.convives.forEach((c) => (c.saut = Math.max(c.saut, 0.25)));
  }
  if (bourrasque > 0) souffler(dt);
  miettes.avancer(dt);
  sortie = doux(sortie, [0, 0, 0.13, 0.27][gateau.coups()] ?? 0.3, dt, 9);
  // Le plateau invite : un petit va-et-vient tant qu'on ne l'a pas touché
  if (tournable && !glisse && !calme) table.S.main = Math.sin(t * 2.1) * 0.05 * borne(Math.sin(t * 0.55) * 3);
  if (Math.abs(table.S.elan) > 0.8 && t - dernierTic > 0.09) dernierTic = t;
  for (const r of [mien, sien]) if (r.montre) papeterie.avancer(r, dt);
  if (surRetourne && ecran === "papier") mien.coin = mien.but.coin * (0.8 + (calme ? 0 : Math.sin(t * 2.6) * 0.2));

  const objets = [...table.objets(), ...(table.S.mur ? [] : gateau.objets())];
  if (!table.S.mur && gateau.entier() && sortie > 0.02) objets.push({ maille: languette, M: gateau.fente(sortie) });
  const auBiscuit = cadrage === "biscuit";
  return {
    objets,
    panneaux: table.panneaux(0, 0.4),
    acteurs: table.acteurs(),
    pieces: miettes.toutes(),
    ambiance: table.ambiance(),
    ombre: { centre: (table.S.mur ? [0, 2, -4.6] : auBiscuit ? [0, 0.4, 1.1] : [0, 0.3, -0.6]) as P3, rayon: auBiscuit ? 2.6 : 5.6 },
  };
}
// Le papier se dessine après la scène, et l'interface suit la caméra
const rendre = P.moteur.rendre;
P.moteur.rendre = (s) => {
  if (window.__muet) return;
  rendre(s);
  const o = 1.02;
  papeterie.dessiner([mien, sien], innerWidth, innerHeight, s.t, [o, o * 0.97, o * 0.92]);
  suivre();
};
function suivre() {
  if (parleur) {
    const p = table.tete(parleur);
    const q = P.projeter([p[0], p[1] + 0.68, p[2]]);
    const [l, h] = [bulle.offsetWidth, bulle.offsetHeight];
    const droite = mode() === "pc" ? innerWidth - 500 : mode() === "couche" ? innerWidth - 320 : innerWidth;
    const x = borne(q.x - l / 2, 10, Math.max(10, droite - l - 10));
    const y = Math.max(mode() === "haut" ? 74 : 12, q.y - h - 6);
    bulle.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    bulle.style.setProperty("--pointe", `${borne(q.x - x - l / 2, -l / 2 + 20, l / 2 - 20).toFixed(1)}px`);
  }
  if (!toi.hidden) {
    const p = table.tete(JOUEUR);
    const q = P.projeter([p[0], p[1] + 0.66, p[2]]);
    toi.style.transform = `translate(${(q.x - toi.offsetWidth / 2).toFixed(1)}px,${Math.max(mode() === "haut" ? $(".nom").getBoundingClientRect().bottom + 2 : 8, q.y - toi.offsetHeight - 8).toFixed(1)}px)`;
  }
  if (!tetes.hidden)
    for (const b of tetes.children as HTMLCollectionOf<HTMLElement>) {
      const q = P.projeter(table.tete(b.dataset.qui as Ami));
      b.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
    }
  if (!cases.hidden)
    for (const b of cases.children as HTMLCollectionOf<HTMLElement>) {
      const c = table.place(rang(b.dataset.id!));
      const a = P.projeter([c.p[0] - c.l / 2, c.p[1] + c.h / 2, c.p[2]]);
      const z = P.projeter([c.p[0] + c.l / 2, c.p[1] - c.h / 2, c.p[2]]);
      Object.assign(b.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${z.x - a.x}px`, height: `${z.y - a.y}px` });
    }
}

// --- Le hasard, un peu aidé : jamais deux fois le même papier avant d'avoir tout vu, un biscuit sur quatre sans complice ---
let paquet: Papier[] = [];
let sorts: boolean[] = [];
let premiere = true;
function tirer(): Manche {
  if (!paquet.length) {
    const neufs = PAPIERS.filter((p) => !collection[p.id]);
    paquet = melanger(neufs.length ? neufs : PAPIERS);
  }
  const sort = paquet.pop()!;
  // Le premier biscuit a toujours un complice : il faut avoir vu quelqu'un se lever pour avoir peur qu'il n'y ait personne
  if (!sorts.length) sorts = premiere ? [...melanger([true, false, false]), false] : melanger([true, false, false, false]);
  premiere = false;
  const destin = force().destin ?? sorts.pop()!;
  const [cible, ...autres] = melanger(AMIS.filter((a) => a !== JOUEUR)).sort((a, b) => Number(b === force().cible) - Number(a === force().cible));
  const [x, y, z, w, ...temoins] = autres;
  const pistes = melanger(FAUSSES_PISTES);
  // Deux suspects collent à la prédiction, deux n'ont rien à voir. Le complice est l'un des deux premiers : son excuse ne tient jamais tout à
  // fait, mais celle de l'autre non plus. Seul un « j'y étais » innocente vraiment, et un des quatre, n'importe lequel, refuse de s'expliquer.
  const [l1, l2] = melanger([[sort.louche, sort.alibi], sort.double] as const);
  const [v1, v2] = melanger(["mou", "doute"] as const);
  const muet = auHasard([x, w, w]);
  const suspects: Suspect[] = melanger([
    { qui: x, louche: citer(l1[0], x), alibi: l1[1], avis: muet === x ? null : v1 },
    { qui: y, louche: citer(l2[0], y), alibi: l2[1], avis: v2 },
    { qui: z, louche: citer(pistes[0][0], z), alibi: pistes[0][1], avis: "ferme" },
    { qui: w, louche: citer(pistes[1][0], w), alibi: pistes[1][1], avis: muet === w ? null : v1 },
  ]);
  return { sort, mission: auHasard(PAPIERS.filter((p) => p !== sort)), cible, complice: destin ? null : x, suspects, temoins, souvenirs: new Map() };
}
let courante: Manche | null = null;
window.__etat = () => ({ ecran, coups: gateau.coups(), complice: courante?.complice, cible: courante?.cible, sort: courante?.sort.id, dos: courante?.dos?.t, boutons: [...zone.querySelectorAll("button")].map((b) => b.textContent), dit: dit.hidden ? null : dit.textContent, bulle: bulle.hidden ? null : bulle.textContent });

async function jouer() {
  for (;;) {
    const M = (courante = tirer());
    await casser();
    await lireLePapier(M);
    await semaine(M);
    const choix = await accuser(M);
    await finir(M, await reveler(M, choix));
  }
}

boutonSon();
son.ambiance(() => table.S.secretBut > 0.5);
classeur.addEventListener("click", async () => {
  const [c, a] = [surCasse, surCoup];
  surCasse = surCoup = choisir = null;
  await voirPapiers();
  surCasse = c;
  surCoup = a;
  boutons([{ t: "Casser" }]);
  choisir = () => frapper();
  compter();
});
P.charger(...AMIS);
table.S.couverts = new Set(AMIS);
P.lancer();
void (async () => {
  await Promise.all([document.fonts.load('400 40px "Rozha One"'), document.fonts.load('800 40px "Big Shoulders"'), document.fonts.load("600 40px Geologica")]).catch(() => {});
  table.ecrireJours();
  await Promise.all(
    AMIS.map(async (a) => {
      const i = new Image();
      i.src = fichier(`/bande/portraits/${a}-256.webp`);
      await i.decode().catch(() => {});
      portraits.set(a, i);
    }),
  );
  for (const id of Object.keys(collection)) epingler(id, true);
  // Une figurine qui n'arrive pas ne doit pas empêcher de casser le biscuit
  for (let n = 0; n < 400 && !P.prete(...AMIS); n++) await new Promise((f) => setTimeout(f, 60));
  window.__pret = true;
  placer();
  cadrer(true);
  toi.hidden = false;
  void jouer();
})();

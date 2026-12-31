"use client";

/**
 * Les touches du clavier, jeu par jeu : celles de départ, et celles que chacun choisit dans les réglages (le PO, 22/12).
 * Gardées sur l'appareil, comme le son et l'apparence. Une touche est notée par ce qui est écrit dessus (« Q », « 1 », « , »),
 * pour rester juste sur un clavier français comme sur un clavier anglais ; les autres par leur nom (« ArrowUp », « Space »).
 */
import { useSyncExternalStore } from "react";

export type JeuClavier = "course" | "lucarne" | "quiz" | "plus" | "neuf" | "poids";
type ActionClavier = { id: string; libelle: string; touches: string[] };
/** Les touches de chaque action, dans l'ordre des cases des réglages. */
export type TableTouches = Record<string, string[]>;

export const ACTIONS: Record<JeuClavier, ActionClavier[]> = {
  course: [
    { id: "gauche", libelle: "Gauche", touches: ["ArrowLeft", "Q"] },
    { id: "droite", libelle: "Droite", touches: ["ArrowRight", "D"] },
    { id: "haut", libelle: "Sauter", touches: ["ArrowUp", "Space"] },
    { id: "bas", libelle: "Glisser", touches: ["ArrowDown", "S"] },
    { id: "pause", libelle: "Pause", touches: ["P"] },
  ],
  lucarne: [
    { id: "g", libelle: "Gauche", touches: ["ArrowLeft", "Q"] },
    { id: "d", libelle: "Droite", touches: ["ArrowRight", "D"] },
    { id: "saut", libelle: "Sauter", touches: ["ArrowUp", "Z"] },
    { id: "frappe", libelle: "Frapper", touches: ["Space", "K"] },
    { id: "pouvoir", libelle: "Pouvoir", touches: ["Enter", "E"] },
    { id: "pause", libelle: "Pause", touches: ["P"] },
  ],
  // Le nain et les 5 questions, Dernier étage : les mêmes quatre réponses.
  quiz: [
    { id: "0", libelle: "Réponse A", touches: ["1", "A"] },
    { id: "1", libelle: "Réponse B", touches: ["2", "B"] },
    { id: "2", libelle: "Réponse C", touches: ["3", "C"] },
    { id: "3", libelle: "Réponse D", touches: ["4", "D"] },
  ],
  poids: [
    { id: "gauche", libelle: "Gauche", touches: ["ArrowLeft", "Q"] },
    { id: "droite", libelle: "Droite", touches: ["ArrowRight", "D"] },
    { id: "haut", libelle: "Haut", touches: ["ArrowUp", "Z"] },
    { id: "bas", libelle: "Bas", touches: ["ArrowDown", "S"] },
    { id: "frappe", libelle: "Charger", touches: ["Space", "K"] },
    { id: "saisir", libelle: "Saisir", touches: ["Enter", "E"] },
    { id: "pause", libelle: "Pause", touches: ["P"] },
  ],
  plus: [
    { id: "gauche", libelle: "Carte de gauche", touches: ["ArrowLeft", "Q"] },
    { id: "droite", libelle: "Carte de droite", touches: ["ArrowRight", "D"] },
  ],
  neuf: [
    { id: "g", libelle: "Gauche", touches: ["ArrowLeft", "Q"] },
    { id: "d", libelle: "Droite", touches: ["ArrowRight", "D"] },
    { id: "saut", libelle: "Sauter", touches: ["Space", "ArrowUp"] },
    { id: "pause", libelle: "Pause", touches: ["P"] },
  ],
};

/** En plus, tant que rien n'est changé : les mêmes gestes sur un clavier anglais (WASD), et quelques habitudes. */
const AUSSI: Record<JeuClavier, Record<string, string>> = {
  course: { A: "gauche", Z: "haut", W: "haut" },
  lucarne: { A: "g", W: "saut", Shift: "pouvoir" },
  quiz: {},
  plus: { A: "gauche" },
  poids: { A: "gauche", W: "haut", Shift: "saisir" },
  neuf: { A: "g", Z: "saut", W: "saut" },
};

const table = (jeu: JeuClavier): TableTouches => Object.fromEntries(ACTIONS[jeu].map((a) => [a.id, a.touches]));
export const TOUCHES_DEPART: Record<JeuClavier, TableTouches> = { course: table("course"), lucarne: table("lucarne"), quiz: table("quiz"), plus: table("plus"), neuf: table("neuf"), poids: table("poids") };

/* ---------- Lire une touche ---------- */
/** Touches gardées par le navigateur, l'ordinateur ou le jeu (Échap : toujours la pause ou fermer). */
const RESERVEES = /^(Escape|Tab|Meta|OS|Control|Alt|AltGraph|CapsLock|NumLock|ScrollLock|ContextMenu|Dead|Process|Unidentified|F\d+)$/;

/** Le nom gardé pour une touche ; null si elle ne peut pas servir à jouer. */
export function lireTouche({ key, code }: { key: string; code: string }): string | null {
  if (key.startsWith("Arrow")) return key;
  // Les chiffres du haut d'un clavier français donnent « & », « é »… : c'est le chiffre écrit dessus qui compte.
  const chiffre = code.match(/^(?:Digit|Numpad)(\d)$/);
  if (chiffre) return chiffre[1];
  if (key === " ") return "Space";
  if ([...key].length === 1) {
    // Un alphabet non latin : la lettre du clavier anglais à la même place.
    const lettre = code.match(/^Key([A-Z])$/);
    return lettre && /[^\u0000-\u024f]/.test(key) ? lettre[1] : key.toUpperCase();
  }
  return !key || RESERVEES.test(key) ? null : key;
}

const ECRITS: Record<string, string> = { ArrowLeft: "\u2190", ArrowRight: "\u2192", ArrowUp: "\u2191", ArrowDown: "\u2193", Space: "Espace", Enter: "Entrée", Shift: "Maj", Backspace: "Retour", Delete: "Suppr", Insert: "Inser", Home: "Début", End: "Fin", PageUp: "Page haut", PageDown: "Page bas" };
/** Ce qu'on écrit sur la touche dessinée. */
export const ecrireTouche = (t: string) => ECRITS[t] ?? t;
const DITS: Record<string, string> = { ArrowLeft: "flèche gauche", ArrowRight: "flèche droite", ArrowUp: "flèche haut", ArrowDown: "flèche bas" };
/** La même, pour un lecteur d'écran. */
export const direTouche = (t: string) => DITS[t] ?? ecrireTouche(t);

/* ---------- Changer une touche ---------- */
/** Donne `touche` à la case `place` de `action`. Si une autre case l'avait, les deux échangent : aucune action ne reste sans touche. */
export function donnerTouche(t: TableTouches, action: string, place: number, touche: string): TableTouches {
  const avant = t[action][place];
  return Object.fromEntries(Object.entries(t).map(([id, l]) => [id, l.map((x, i) => (id === action && i === place ? touche : x === touche ? avant : x))]));
}

/** L'action d'une touche dans ce jeu, ou null. */
export function actionDe(jeu: JeuClavier, t: TableTouches, touche: string | null): string | null {
  if (!touche) return null;
  for (const [id, l] of Object.entries(t)) if (l.includes(touche)) return id;
  return t === TOUCHES_DEPART[jeu] ? (AUSSI[jeu][touche] ?? null) : null;
}

/** Relit ce qui est gardé ; un jeu abîmé (case absente, touche en double) reprend ses touches de départ. */
export function lireTables(brut: string | null): Record<JeuClavier, TableTouches> {
  let garde: Record<string, unknown> = {};
  try {
    garde = (JSON.parse(brut ?? "null") as Record<string, unknown> | null) ?? {};
  } catch {
    /* illisible : touches de départ */
  }
  const lire = (jeu: JeuClavier): TableTouches => {
    const depart = TOUCHES_DEPART[jeu];
    const g = garde[jeu] as Record<string, unknown> | null | undefined;
    if (!g || typeof g !== "object") return depart;
    const lue: TableTouches = {};
    for (const [id, l] of Object.entries(depart)) {
      const x = g[id];
      if (!Array.isArray(x) || x.length !== l.length || !x.every((v) => typeof v === "string" && v.length > 0 && v.length <= 20 && !RESERVEES.test(v))) return depart;
      lue[id] = x as string[];
    }
    const toutes = Object.values(lue).flat();
    if (new Set(toutes).size !== toutes.length) return depart;
    return toutes.join("|") === Object.values(depart).flat().join("|") ? depart : lue;
  };
  return { course: lire("course"), lucarne: lire("lucarne"), quiz: lire("quiz"), plus: lire("plus"), neuf: lire("neuf"), poids: lire("poids") };
}

/* ---------- Gardé sur l'appareil ---------- */
const CLE = "minax:touches";
let cache: Record<JeuClavier, TableTouches> | null = null;

function tables() {
  if (cache) return cache;
  try {
    cache = lireTables(localStorage.getItem(CLE));
  } catch {
    cache = lireTables(null);
  }
  return cache;
}
/** Les touches du moment ; relues à chaque appui, un changement compte donc tout de suite. */
export const touchesDe = (jeu: JeuClavier) => tables()[jeu];

/** Garde de nouvelles touches ; null remet celles de départ. */
export function changerTouches(jeu: JeuClavier, t: TableTouches | null) {
  // Repasse par la lecture : une table redevenue celle de départ est reconnue comme telle.
  cache = lireTables(JSON.stringify({ ...tables(), [jeu]: t }));
  try {
    const changees = (Object.keys(cache) as JeuClavier[]).filter((j) => cache![j] !== TOUCHES_DEPART[j]);
    if (changees.length) localStorage.setItem(CLE, JSON.stringify(Object.fromEntries(changees.map((j) => [j, cache![j]]))));
    else localStorage.removeItem(CLE);
  } catch {
    /* navigation privée : le choix vaut pour cette page seulement */
  }
  window.dispatchEvent(new Event(CLE));
}

function suivre(rappel: () => void) {
  const autreOnglet = (e: StorageEvent) => {
    if (e.key !== CLE) return;
    cache = null;
    rappel();
  };
  window.addEventListener(CLE, rappel);
  window.addEventListener("storage", autreOnglet);
  return () => {
    window.removeEventListener(CLE, rappel);
    window.removeEventListener("storage", autreOnglet);
  };
}
/** Les touches du jeu, à jour dès qu'elles changent. */
export const useTouches = (jeu: JeuClavier) => useSyncExternalStore(suivre, () => touchesDe(jeu), () => TOUCHES_DEPART[jeu]);

/** L'action demandée par un appui ; null si la touche ne sert pas, ou si une feuille ouverte (réglages, aide) garde le clavier. */
export function actionAppuyee(jeu: JeuClavier, e: KeyboardEvent): string | null {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return null;
  if (e.target instanceof Element && e.target.closest("input, textarea")) return null;
  return actionDe(jeu, touchesDe(jeu), lireTouche(e));
}

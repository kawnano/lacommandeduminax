/**
 * La figurine rapide : une tête faite en quelques touches pour quelqu'un d'une Tierlist (le PO, 22/12 : « ultra simplifié »).
 * Peau, coupe, couleur, et ce qu'on ajoute ; les formes et les couleurs sont celles de l'atelier (src/lib/atelier.ts).
 *
 * Tout tient dans son id, `rapide.<cinq chiffres>` : rien à enregistrer, rien à envoyer. Le serveur la dessine lui-même
 * (src/server/figurine-rapide.ts), et l'ardoise en volume l'assemble (figurine-rapide-modele.ts).
 * Les listes ne font que s'allonger, par la fin : un chiffre déjà enregistré garde son sens.
 */
import { PEAUX, POILS, type Pot } from "./pots";

export const COUPES = [
  { id: "aucun", nom: "Aucun" },
  { id: "courts", nom: "Courts" },
  { id: "boucles", nom: "Bouclés" },
  { id: "longs", nom: "Longs" },
  { id: "carre", nom: "Carré" },
  { id: "queue", nom: "Queue de cheval" },
  { id: "couettes", nom: "Couettes" },
  { id: "frange", nom: "Frange" },
] as const;

/** Les couleurs qui repèrent chaque matière dans les morceaux (docs/design/atelier/tetes-rapides.mjs les lit ici). */
export const REPERES = {
  peau: [0.5, 0.27, 0.15],
  cheveux: [0.1, 0.055, 0.03],
  barbe: [0.1, 0.055, 0.045],
  lunettes: [0.008, 0.008, 0.008],
} as const;

/** Des rangs dans les listes ; `poil` : 0 rien, 1 moustache, 2 barbe. */
export type Rapide = { peau: number; coupe: number; couleur: number; poil: 0 | 1 | 2; lunettes: boolean; cils: boolean };

export const RAPIDE_DEPART: Rapide = { peau: 2, coupe: 1, couleur: 1, poil: 0, lunettes: false, cils: false };

const FORME = /^rapide\.([0-9])([0-9])([0-9])([0-2])([0-3])$/;

export function idRapide(r: Rapide): string {
  return `rapide.${r.peau}${r.coupe}${r.couleur}${r.poil}${(r.lunettes ? 1 : 0) + (r.cils ? 2 : 0)}`;
}

/** Lit l'id d'une figurine rapide ; `null` si ce n'en est pas une, ou si un chiffre sort des listes. */
export function lireRapide(id: string | null | undefined): Rapide | null {
  const m = id ? FORME.exec(id) : null;
  if (!m) return null;
  const [peau, coupe, couleur, poil, plus] = m.slice(1).map(Number);
  if (peau >= PEAUX.length || coupe >= COUPES.length || couleur >= POILS.length) return null;
  return { peau, coupe, couleur, poil: poil as Rapide["poil"], lunettes: (plus & 1) > 0, cils: (plus & 2) > 0 };
}

export const peauDe = (r: Rapide): Pot => PEAUX[r.peau];
export const poilsDe = (r: Rapide): Pot => POILS[r.couleur];

const tirer = (n: number) => Math.floor(Math.random() * n);

/** Une tête au hasard, plausible : pas de cheveux roses ni bleus, une fois sur deux plutôt féminine (comme dans l'atelier). */
export function rapideAuHasard(): Rapide {
  const f = Math.random() < 0.5;
  return {
    peau: tirer(PEAUX.length),
    coupe: f ? 2 + tirer(COUPES.length - 2) : tirer(4),
    couleur: tirer(7),
    poil: f ? 0 : ([0, 0, 1, 2] as const)[tirer(4)],
    lunettes: Math.random() < 0.3,
    cils: f,
  };
}

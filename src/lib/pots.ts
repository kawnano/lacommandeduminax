/**
 * Les pots de peinture des figurines : ceux de l'atelier (atelier.ts) et de la figurine rapide des Tierlists (figurine-rapide.ts).
 * À part, sans la vérification du serveur : les écrans qui ne montrent que des couleurs restent légers.
 */

/** Une couleur de pot : son nom affiché et sa valeur pour le moteur (lumière linéaire, comme les fichiers .glsl). */
export type Pot = { id: string; nom: string; c: readonly [number, number, number] };
const pot = (id: string, nom: string, c: [number, number, number]): Pot => ({ id, nom, c });

export const PEAUX: readonly Pot[] = [
  pot("tres-claire", "Très claire", [0.8, 0.55, 0.41]),
  pot("claire", "Claire", [0.72, 0.43, 0.28]),
  pot("mate", "Mate", [0.64, 0.36, 0.21]),
  pot("halee", "Hâlée", [0.54, 0.27, 0.135]),
  pot("brune", "Brune", [0.4, 0.19, 0.095]),
  pot("foncee", "Foncée", [0.26, 0.11, 0.055]),
  pot("tres-foncee", "Très foncée", [0.155, 0.062, 0.032]),
  pot("ebene", "Ébène", [0.085, 0.035, 0.02]),
];
export const POILS: readonly Pot[] = [
  pot("noir", "Noir", [0.012, 0.01, 0.01]),
  pot("brun", "Brun", [0.035, 0.018, 0.011]),
  pot("chatain", "Châtain", [0.12, 0.055, 0.028]),
  pot("blond", "Blond", [0.52, 0.34, 0.14]),
  pot("roux", "Roux", [0.45, 0.12, 0.03]),
  pot("gris", "Gris", [0.34, 0.34, 0.35]),
  pot("blanc", "Blanc", [0.78, 0.77, 0.74]),
  pot("rose", "Rose", [0.7, 0.18, 0.34]),
  pot("bleu", "Bleu", [0.05, 0.14, 0.48]),
];
export const TISSUS: readonly Pot[] = [
  pot("rouge", "Rouge", [0.68, 0.05, 0.035]),
  pot("orange", "Orange", [0.8, 0.25, 0.03]),
  pot("jaune", "Jaune", [0.85, 0.6, 0.06]),
  pot("vert-sapin", "Vert sapin", [0.04, 0.16, 0.07]),
  pot("vert-pomme", "Vert pomme", [0.2, 0.48, 0.1]),
  pot("bleu", "Bleu", [0.06, 0.2, 0.55]),
  pot("marine", "Marine", [0.02, 0.035, 0.085]),
  pot("violet", "Violet", [0.18, 0.06, 0.34]),
  pot("rose", "Rose", [0.8, 0.3, 0.42]),
  pot("beige", "Beige", [0.55, 0.42, 0.27]),
  pot("marron", "Marron", [0.13, 0.05, 0.025]),
  pot("blanc", "Blanc", [0.82, 0.8, 0.76]),
  pot("gris", "Gris", [0.3, 0.31, 0.32]),
  pot("noir", "Noir", [0.02, 0.022, 0.025]),
];

/** La couleur d'un pot telle qu'elle sort sur la figurine (même lumière, même rendu que le moteur). */
export function couleurAffichee(c: readonly [number, number, number]): string {
  const ton = (v: number) => {
    v *= 0.56 * 1.5;
    v = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14);
    v = Math.min(1, Math.max(0, v));
    return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  };
  return `rgb(${c.map(ton).join(" ")})`;
}

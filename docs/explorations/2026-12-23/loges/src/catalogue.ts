/** Tous les objets d'une loge, rangés par identifiant. */
import type { Meuble } from "./format";
import { MAISON } from "./meubles/maison";
import { SALON } from "./meubles/salon";
import { TROPHEES } from "./meubles/trophees";
import { UNIVERS_A } from "./meubles/univers-a";
import { UNIVERS_B } from "./meubles/univers-b";

export const CATALOGUE: readonly Meuble[] = [...MAISON, ...SALON, ...UNIVERS_A, ...UNIVERS_B, ...TROPHEES];
export const parId = new Map(CATALOGUE.map((m) => [m.id, m]));

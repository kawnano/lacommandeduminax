import type { IdBal } from "@/lib/bal-masque/regles";
import type { PartieBalVue } from "@/lib/bal-masque/salon";
import { sansArticle, surnomDansPhrase, SURNOMS } from "@/lib/bande";

/** Comment on appelle quelqu'un au bal : le pseudo d'un ami, sinon le surnom de la figurine. */
const ami = (p: PartieBalVue, id: IdBal) => p.gens.find((g) => g.id === id)?.nom ?? null;
export const nomDe = (p: PartieBalVue, id: IdBal) => ami(p, id) ?? SURNOMS[id];
/** Au milieu d'une phrase : « le Chat ». */
export const nomDansPhrase = (p: PartieBalVue, id: IdBal) => ami(p, id) ?? surnomDansPhrase(id);
/** Dans une ligne serrée : « Roi du mercato ». */
export const nomCourt = (p: PartieBalVue, id: IdBal) => ami(p, id) ?? sansArticle(SURNOMS[id]);

/** Les petits mots du journal : noms dans une phrase, nombres, jours. Aucun accord au masculin ou au féminin : une figurine ne dit pas tout. */
import { surnomDansPhrase } from "../../../../../src/lib/bande";
import type { IdJeu, Joueur } from "./types";

export const JEUX: Record<IdJeu, { nom: string; a: string; de: string; unite: string }> = {
  course: { nom: "La course du rat", a: "à La course du rat", de: "de La course du rat", unite: "€" },
  lucarne: { nom: "La lucarne", a: "à La lucarne", de: "de La lucarne", unite: "points" },
  plus: { nom: "Plus ou moins", a: "à Plus ou moins", de: "de Plus ou moins", unite: "kg" },
  neuf: { nom: "Les neuf vies", a: "aux Neuf vies", de: "des Neuf vies", unite: "m" },
  nain: { nom: "Le nain et les 5 questions", a: "au Nain et les 5 questions", de: "du Nain et les 5 questions", unite: "" },
  balance: { nom: "La balance", a: "à La balance", de: "de La balance", unite: "" },
  poids: { nom: "Le poids lourd", a: "au Poids lourd", de: "du Poids lourd", unite: "" },
  bal: { nom: "Le bal masqué", a: "au Bal masqué", de: "du Bal masqué", unite: "" },
  etage: { nom: "Dernier étage", a: "à Dernier étage", de: "de Dernier étage", unite: "" },
  file: { nom: "La file", a: "à La file", de: "de La file", unite: "" },
};

const INSECABLE = "\u00a0";
export const nombre = (n: number) => Math.round(n).toLocaleString("fr-FR").replace(/\s/g, INSECABLE);
export const mesure = (jeu: IdJeu, v: number) => `${nombre(v)}${INSECABLE}${JEUX[jeu].unite}`.trim();
const LETTRES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
/** « sept », puis 17. Pour un nom féminin, « une ». */
export const lettres = (n: number, feminin = false) => (n === 1 && feminin ? "une" : (LETTRES[n] ?? String(n)));
export const jours = (n: number) => (n <= 0 ? "quelques heures" : n === 1 ? "un jour" : `${lettres(n)} jours`);

export const JOUR = 86_400_000;
/** Le jour à Paris, AAAA-MM-JJ. */
export const jourDe = (ms: number) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
export const jourSemaine = (ms: number) => new Date(ms).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", weekday: "long" });
export const dateLongue = (jour: string) => new Date(`${jour}T12:00:00Z`).toLocaleDateString("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** « 2 », « 13 »… toujours le même pour le même texte : deux lecteurs ouvrent le même journal. */
export function hasard(texte: string): number {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

export type Nom = { le: string; Le: string; du: string; au: string };
/** Les quatre formes d'un nom : « le Nain », « Le Nain », « du Nain », « au Nain ». Un pseudo reste tel quel. */
export function nomDe(j: Joueur): Nom {
  if (j.nom) {
    const voyelle = /^[aeiouyàâéèêëîïôöùûü]/i.test(j.nom);
    return { le: j.nom, Le: j.nom, du: voyelle ? `d'${j.nom}` : `de ${j.nom}`, au: `à ${j.nom}` };
  }
  const le = surnomDansPhrase(j.figurine);
  return { le, Le: surnomDansPhrase(j.figurine, { debut: true }), du: surnomDansPhrase(j.figurine, { de: "de " }), au: le.startsWith("le ") ? `au ${le.slice(3)}` : `à ${le}` };
}

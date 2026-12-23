/**
 * Mes statistiques (docs/design/statistiques/README.md) : parties, victoires, records et temps passé, visibles par soi seul.
 * Formes et textes partagés par le serveur (qui compte) et le profil (qui montre). Un sujet à la fois, un chiffre à la fois.
 */
import type { Zone } from "./activite";

/** Les jeux comptés. La Tierlist n'a pas de parties : elle n'est que dans le temps passé. */
export const JEUX_COMPTES = ["course", "lucarne", "poids", "bal", "plus", "neuf", "tour", "etage", "balance", "nain", "contrat", "file"] as const;
export type JeuCompte = (typeof JEUX_COMPTES)[number];
/** Ceux que l'on peut gagner : La course du rat, Plus ou moins, Les neuf vies et La tour du Roi gobelin n'ont pas de fin heureuse. */
export const JEUX_GAGNABLES: readonly JeuCompte[] = ["lucarne", "poids", "bal", "etage", "balance", "nain", "contrat", "file"];
/** Ceux qui ont un record comparable : à La balance et à La file, le score dépend des réglages ; au Poids lourd et au Bal masqué, on gagne ou on perd. */
export const JEUX_A_RECORD = ["course", "lucarne", "plus", "neuf", "tour", "etage", "nain"] as const satisfies readonly JeuCompte[];
export type JeuARecord = (typeof JEUX_A_RECORD)[number];

/** Les parties du site, regroupées pour l'écran. */
export type Lieu = "jeux" | "jungles" | "tierlist" | "contrat" | "accueil" | "bazar" | "profil" | "reste";
export const LIEUX: Record<Zone, Lieu> = {
  accueil: "accueil",
  jungles: "jungles",
  recap: "jungles",
  ceremonie: "jungles",
  historique: "jungles",
  tierlist: "tierlist",
  contrat: "contrat",
  jeux: "jeux",
  bazar: "bazar",
  profil: "profil",
  admin: "reste",
  compte: "reste",
  autre: "reste",
};

export type StatistiquesDTO = {
  /** Par jeu, du plus joué au moins joué ; un jeu jamais joué est à 0. */
  parties: { jeu: JeuCompte; n: number }[];
  /** Par jeu gagnable. `joue` : au moins une partie finie. */
  victoires: { jeu: JeuCompte; n: number; joue: boolean }[];
  /** Les parties que l'on pouvait gagner. */
  gagnables: number;
  /** Le dernier battu d'abord, puis les jeux sans record. */
  records: { jeu: JeuARecord; valeur: number | null; le: string | null }[];
  temps: { lieu: Lieu; secondes: number }[];
  /** Le premier jour compté (AAAA-MM-JJ), pour les parties et pour le temps. */
  depuis: { parties: string | null; temps: string | null };
};

/** Un nombre et son unité, écrite plus petit. */
export type Chiffre = { n: string; unite: string };

/** « 3 240 », avec une espace insécable de largeur normale : l'espace fine disparaît en Bungee. */
export const enNombre = (n: number) => Math.floor(n).toLocaleString("fr-FR").replace(/\s/g, "\u00a0");

/** « 42 min », « 3 h 20 », puis des heures rondes à partir de 10. Une minute au moins dès qu'il y a quelque chose. */
export function chiffreTemps(secondes: number): Chiffre {
  if (secondes <= 0) return { n: "0", unite: "min" };
  const minutes = Math.max(1, Math.floor(secondes / 60));
  if (minutes < 60) return { n: String(minutes), unite: "min" };
  const heures = Math.floor(minutes / 60);
  const reste = minutes % 60;
  return { n: enNombre(heures), unite: heures < 10 && reste ? `h ${String(reste).padStart(2, "0")}` : "h" };
}

const UNITES = { course: "€", lucarne: "pts", plus: "kg", neuf: "m", tour: "couronnes", etage: "e" } as const;
export function chiffreRecord(jeu: JeuARecord, valeur: number): Chiffre {
  if (jeu === "nain") return { n: `${valeur}/5`, unite: "" };
  return { n: enNombre(valeur), unite: jeu === "etage" && valeur === 1 ? "er" : jeu === "tour" && valeur === 1 ? "couronne" : UNITES[jeu] };
}

/** « 18 déc. », avec l'année si ce n'est pas celle-ci. */
export function jourCourt(jour: string, aujourdhui = new Date()): string {
  const d = new Date(`${jour}T12:00:00Z`);
  return d.toLocaleDateString("fr-FR", { timeZone: "UTC", day: "numeric", month: "short", ...(d.getUTCFullYear() === aujourdhui.getFullYear() ? {} : { year: "numeric" }) });
}

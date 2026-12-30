/**
 * Plus ou moins (docs/design/plus-ou-moins/) : les règles, ce qu'on compare, et ce que la page et le serveur s'échangent.
 * La partie se joue sur le serveur (src/server/plus-ou-moins/) : la valeur de la seconde carte ne part qu'une fois la réponse donnée.
 */

export const REGLES = {
  /** Secondes par comparaison. */
  temps: 10,
  /** La barre olympique, sans disque, en kilos. */
  barreVide: 20,
  /** Au début, une valeur vaut plus du double de l'autre ; puis l'écart se resserre à chaque bonne réponse. */
  ecartDebut: 2.4,
  ecartPas: 0.13,
  /** Jamais deux valeurs trop proches pour être sûres. */
  ecartMin: 1.05,
  /** Quand un sujet a plusieurs paquets, on en change après tant de réponses ; la question, elle, change à chaque carte. */
  parPaquet: 3,
} as const;

/** Le poids gagné selon l'écart : [écart à partir de, kilos en tout]. Un disque de chaque côté. */
const POIDS = [
  [1.8, 10],
  [1.35, 20],
  [1.15, 30],
  [0, 40],
] as const;
export type Poids = (typeof POIDS)[number][1];
export const poidsDe = (ecart: number): Poids => POIDS.find(([m]) => ecart >= m)![1];

// ——— Ce qu'on compare ———

const nombre = (n: number, d = 0) => n.toLocaleString("fr-FR", { maximumFractionDigits: d });
/** Assez de chiffres pour distinguer deux petites valeurs, pas plus. */
const arrondi = (v: number) => nombre(v, v < 100 ? 1 : 0);
const personnes = (millions: number): [string, string] =>
  millions >= 1000
    ? [nombre(millions / 1000, 2), millions >= 2000 ? "milliards" : "milliard"]
    : millions < 1
      ? [nombre(Math.round(millions * 1000)), "mille"]
      : [nombre(millions, millions < 20 ? 1 : 0), millions >= 2 ? "millions" : "million"];

/* À quel point deux valeurs se départagent : 1 = égales, 2 = évident. Le rapport par défaut ; pour une note ou une année, c'est la différence qui compte. */
const rapport = (a: number, b: number) => Math.max(a, b) / Math.min(a, b);
const difference = (pas: number) => (a: number, b: number) => 1 + Math.abs(a - b) / pas;

type Mesure = {
  /** La question, au-dessus des cartes. */
  titre: string;
  /** Les deux réponses. */
  plus: string;
  moins: string;
  icone: "pieces" | "temps" | "note" | "date" | "pile" | "gens" | "vite" | "haut";
  ecart: (a: number, b: number) => number;
  /** Le nombre et son unité. */
  ecrire: (v: number) => [string, string];
};
const annee = (titre: string): Mesure => ({ titre, plus: "Plus récent", moins: "Plus ancien", icone: "date", ecart: difference(25), ecrire: (v) => [String(Math.round(v)), ""] });
const noteDuPublic: Mesure = { titre: "Note du public", plus: "Meilleure", moins: "Moins bonne", icone: "note", ecart: difference(1.7), ecrire: (v) => [nombre(v, 1), "sur 10"] };

export const MESURES = {
  prix: { titre: "Prix du transfert", plus: "Plus cher", moins: "Moins cher", icone: "pieces", ecart: rapport, ecrire: (v) => [arrondi(v), "M€"] },
  transfert: annee("Année du transfert"),
  habitants: { titre: "Habitants", plus: "Plus peuplé", moins: "Moins peuplé", icone: "gens", ecart: rapport, ecrire: personnes },
  superficie: { titre: "Superficie", plus: "Plus grand", moins: "Plus petit", icone: "haut", ecart: rapport, ecrire: (v) => (v >= 1_000_000 ? [nombre(v / 1_000_000, 2), "M km²"] : [arrondi(v), "km²"]) },
  densite: { titre: "Habitants par km²", plus: "Plus serrés", moins: "Moins serrés", icone: "gens", ecart: rapport, ecrire: (v) => [nombre(v, v < 10 ? 1 : 0), "par km²"] },
  richesse: { titre: "Richesse par habitant", plus: "Plus riche", moins: "Moins riche", icone: "pieces", ecart: rapport, ecrire: (v) => [nombre(v), "$ par an"] },
  sommet: { titre: "Point le plus haut", plus: "Plus haut", moins: "Moins haut", icone: "haut", ecart: rapport, ecrire: (v) => [nombre(v), "m"] },
  esperance: { titre: "Espérance de vie", plus: "Plus longue", moins: "Moins longue", icone: "temps", ecart: difference(14), ecrire: (v) => [nombre(v, 1), "ans"] },
  ageMedian: { titre: "Âge médian", plus: "Plus âgés", moins: "Plus jeunes", icone: "date", ecart: difference(14), ecrire: (v) => [nombre(v, 1), "ans"] },
  hauteur: { titre: "Hauteur", plus: "Plus haut", moins: "Moins haut", icone: "haut", ecart: rapport, ecrire: (v) => [nombre(v), "m"] },
  recettes: { titre: "Recettes au cinéma", plus: "Plus de recettes", moins: "Moins de recettes", icone: "pieces", ecart: rapport, ecrire: (v) => [arrondi(v), "M$"] },
  budget: { titre: "Budget du film", plus: "Plus cher", moins: "Moins cher", icone: "pieces", ecart: rapport, ecrire: (v) => [arrondi(v), "M$"] },
  rentabilite: { titre: "Rentabilité du film", plus: "Plus rentable", moins: "Moins rentable", icone: "pieces", ecart: rapport, ecrire: (v) => [nombre(v, v < 20 ? 1 : 0), "x la mise"] },
  duree: {
    titre: "Durée du film",
    plus: "Plus long",
    moins: "Moins long",
    icone: "temps",
    ecart: difference(75),
    ecrire: (v) => [`${Math.floor(Math.round(v) / 60)} h ${String(Math.round(v) % 60).padStart(2, "0")}`, ""],
  },
  note: noteDuPublic,
  sortie: annee("Année de sortie"),
  episodes: { titre: "Nombre d'épisodes", plus: "Plus d'épisodes", moins: "Moins d'épisodes", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v), Math.round(v) > 1 ? "épisodes" : "épisode"] },
  saisons: { titre: "Nombre de saisons", plus: "Plus de saisons", moins: "Moins de saisons", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v), Math.round(v) > 1 ? "saisons" : "saison"] },
  debut: annee("Année de début"),
  finSerie: annee("Année de fin"),
  auditeurs: { titre: "Auditeurs par mois", plus: "Plus écouté", moins: "Moins écouté", icone: "gens", ecart: rapport, ecrire: personnes },
  fans: { titre: "Fans sur Deezer", plus: "Plus de fans", moins: "Moins de fans", icone: "gens", ecart: rapport, ecrire: personnes },
  dureeTitre: {
    titre: "Durée du morceau",
    plus: "Plus long",
    moins: "Moins long",
    icone: "temps",
    ecart: difference(140),
    ecrire: (v) => [`${Math.floor(Math.round(v) / 60)}:${String(Math.round(v) % 60).padStart(2, "0")}`, "min"],
  },
  popularite: { titre: "Popularité en ce moment", plus: "Plus populaire", moins: "Moins populaire", icone: "note", ecart: difference(22), ecrire: (v) => [nombre(v), "sur 100"] },
  dureeAlbum: {
    titre: "Durée de l'album",
    plus: "Plus long",
    moins: "Moins long",
    icone: "temps",
    ecart: difference(35),
    ecrire: (v) => (v < 60 ? [nombre(v), "min"] : [`${Math.floor(Math.round(v) / 60)} h ${String(Math.round(v) % 60).padStart(2, "0")}`, ""]),
  },
  morceaux: { titre: "Morceaux sur l'album", plus: "Plus de morceaux", moins: "Moins de morceaux", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v), Math.round(v) > 1 ? "morceaux" : "morceau"] },
  tempo: { titre: "Vitesse du morceau", plus: "Plus rapide", moins: "Moins rapide", icone: "vite", ecart: difference(45), ecrire: (v) => [nombre(v), "BPM"] },
} satisfies Record<string, Mesure>;
export type IdMesure = keyof typeof MESURES;
export const mesure = (id: IdMesure): Mesure => MESURES[id];

// ——— Les sujets ———

export const SUJETS = [
  { id: "tout", nom: "Tout" },
  { id: "mercato", nom: "Mercato" },
  { id: "pays", nom: "Pays" },
  { id: "monuments", nom: "Monuments" },
  { id: "films", nom: "Films" },
  { id: "series", nom: "Séries" },
  { id: "musique", nom: "Musique" },
] as const;
export type IdSujet = (typeof SUJETS)[number]["id"];

// ——— Ce que la page reçoit ———

/** Le dessin d'une carte sans image : le genre, puis ses réglages (src/components/plus-ou-moins/dessins.ts). */
export type Dessin = readonly [genre: "maillot" | "drapeau" | "monument" | "film" | "serie" | "vinyle", ...reglages: string[]];

export type CarteDTO = {
  id: string;
  nom: string;
  /** Une précision sous le nom : le club et l'année, l'artiste. */
  sous: string | null;
  /** L'affiche, la photo ou la pochette, servie par notre serveur ; sinon le dessin. */
  image: string | null;
  dessin: Dessin | null;
};

/** Une comparaison : la carte de gauche avec sa valeur, celle de droite sans la sienne. */
export type TourDTO = { n: number; mesure: IdMesure; a: CarteDTO; valeur: number; b: CarteDTO; poids: Poids };
/** Une comparaison de la démo, réponse comprise. */
export type TourDemo = TourDTO & { reponse: number };
export type DebutDTO = { partie: string; tour: TourDTO };

export type LignePlus = { rang: number; nom: string; figurine: string | null; kilos: number; toi: boolean };
export type ClassementPlus = {
  /** Les meilleures barres, de la plus lourde à la dernière gardée. */
  lignes: LignePlus[];
  /** Ma ligne, même hors du haut du classement ; null sans compte ou sans partie. */
  moi: LignePlus | null;
  connecte: boolean;
};
export const TAILLE_CLASSEMENT = 30;

export type ReponseDTO = {
  juste: boolean;
  /** La valeur de la seconde carte, maintenant qu'on a répondu. */
  valeur: number;
  kilos: number;
  /** La comparaison d'après ; null quand la barre est tombée. */
  suite: TourDTO | null;
  /** À la fin seulement. `record` : null sans compte (le record reste sur l'appareil). */
  fin: { record: boolean | null; classement: ClassementPlus } | null;
};

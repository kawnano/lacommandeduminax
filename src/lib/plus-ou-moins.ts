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
/** Zéro se compare aussi : un défenseur sans but n'est pas infiniment loin d'un défenseur qui en a mis un. */
const rapportDesZero = (de: number) => (a: number, b: number) => rapport(a + de, b + de);
const grammes = (titre: string, plus: string, moins: string): Mesure => ({ titre, plus, moins, icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v, v < 10 ? 1 : 0), "g"] });
const pluriel = (n: number, un: string, plusieurs = `${un}s`) => (Math.round(n) > 1 ? plusieurs : un);
const noteDuPublic: Mesure = { titre: "Note du public", plus: "Meilleure", moins: "Moins bonne", icone: "note", ecart: difference(1.7), ecrire: (v) => [nombre(v, 1), "sur 10"] };

export const MESURES = {
  prix: { titre: "Prix du transfert", plus: "Plus cher", moins: "Moins cher", icone: "pieces", ecart: rapport, ecrire: (v) => [arrondi(v), "M€"] },
  transfert: annee("Année du transfert"),
  taille: { titre: "Taille", plus: "Plus grand", moins: "Plus petit", icone: "haut", ecart: difference(25), ecrire: (v) => [(v / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), "m"] },
  naissance: { ...annee("Année de naissance"), plus: "Plus jeune", moins: "Plus vieux" },
  selections: { titre: "Matchs en sélection", plus: "Plus de matchs", moins: "Moins de matchs", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v), pluriel(v, "match")] },
  buts: { titre: "Buts en sélection", plus: "Plus de buts", moins: "Moins de buts", icone: "note", ecart: rapportDesZero(4), ecrire: (v) => [nombre(v), pluriel(v, "but")] },
  habitants: { titre: "Habitants", plus: "Plus peuplé", moins: "Moins peuplé", icone: "gens", ecart: rapport, ecrire: personnes },
  superficie: { titre: "Superficie", plus: "Plus grand", moins: "Plus petit", icone: "haut", ecart: rapport, ecrire: (v) => (v >= 1_000_000 ? [nombre(v / 1_000_000, 2), "M km²"] : [arrondi(v), "km²"]) },
  densite: { titre: "Habitants par km²", plus: "Plus serrés", moins: "Moins serrés", icone: "gens", ecart: rapport, ecrire: (v) => [nombre(v, v < 10 ? 1 : 0), "par km²"] },
  richesse: { titre: "Richesse par tête", plus: "Plus riche", moins: "Moins riche", icone: "pieces", ecart: rapport, ecrire: (v) => [nombre(v), "$ par an"] },
  sommet: { titre: "Point le plus haut", plus: "Plus haut", moins: "Moins haut", icone: "haut", ecart: rapport, ecrire: (v) => [nombre(v), "m"] },
  esperance: { titre: "Espérance de vie", plus: "Plus longue", moins: "Moins longue", icone: "temps", ecart: difference(14), ecrire: (v) => [nombre(v, 1), "ans"] },
  ageMedian: { titre: "Âge médian", plus: "Plus âgés", moins: "Plus jeunes", icone: "date", ecart: difference(14), ecrire: (v) => [nombre(v, 1), "ans"] },
  hauteur: { titre: "Hauteur", plus: "Plus haut", moins: "Moins haut", icone: "haut", ecart: rapport, ecrire: (v) => [nombre(v), "m"] },
  etages: { titre: "Nombre d'étages", plus: "Plus d'étages", moins: "Moins d'étages", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v), "étages"] },
  ouverture: annee("Année d'ouverture"),
  distance: { titre: "Distance de Paris", plus: "Plus loin", moins: "Plus près", icone: "vite", ecart: rapport, ecrire: (v) => [nombre(v), "km"] },
  latitude: { titre: "Nord ou sud", plus: "Plus au nord", moins: "Plus au sud", icone: "haut", ecart: difference(20), ecrire: (v) => [nombre(Math.abs(v)), v < 0 ? "° sud" : "° nord"] },
  altitude: { titre: "Altitude", plus: "Plus haut", moins: "Moins haut", icone: "haut", ecart: rapport, ecrire: (v) => [nombre(v), "m"] },
  vitesse: { titre: "Vitesse de pointe", plus: "Plus rapide", moins: "Moins rapide", icone: "vite", ecart: rapport, ecrire: (v) => [nombre(v, v < 10 ? 1 : 0), "km/h"] },
  poids: {
    titre: "Poids adulte",
    plus: "Plus lourd",
    moins: "Plus léger",
    icone: "pile",
    ecart: rapport,
    ecrire: (v) => (v < 1 ? [nombre(v * 1000), "g"] : v < 1000 ? [nombre(v, v < 10 ? 1 : 0), "kg"] : [nombre(v / 1000, 1), pluriel(Math.floor(v / 1000), "tonne")]),
  },
  longevite: { titre: "Record de longévité", plus: "Plus vieux", moins: "Moins vieux", icone: "temps", ecart: rapport, ecrire: (v) => [nombre(v), "ans"] },
  gestation: { titre: "Durée de gestation", plus: "Plus longue", moins: "Moins longue", icone: "temps", ecart: rapport, ecrire: (v) => [nombre(v), "jours"] },
  diametre: { titre: "Diamètre", plus: "Plus gros", moins: "Plus petit", icone: "haut", ecart: rapport, ecrire: (v) => [nombre(v), "km"] },
  decouverte: annee("Année de découverte"),
  tour: { titre: "Durée d'une orbite", plus: "Plus longue", moins: "Moins longue", icone: "temps", ecart: rapport, ecrire: (v) => (v < 1000 ? [nombre(v, v < 100 ? 1 : 0), pluriel(Math.floor(v), "jour")] : [nombre(v / 365.25, v < 36_525 ? 1 : 0), "ans"]) },
  gravite: { titre: "Gravité", plus: "Plus forte", moins: "Moins forte", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v, 1), "m/s²"] },
  puissance: { titre: "Puissance", plus: "Plus puissante", moins: "Moins puissante", icone: "vite", ecart: rapport, ecrire: (v) => [nombre(v), "ch"] },
  vitesseMax: { titre: "Vitesse maximale", plus: "Plus rapide", moins: "Moins rapide", icone: "vite", ecart: rapport, ecrire: (v) => [nombre(v), "km/h"] },
  lancement: { ...annee("Année de lancement"), plus: "Plus récente", moins: "Plus ancienne" },
  creation: { ...annee("Année de création"), plus: "Plus récente", moins: "Plus ancienne" },
  calories: { titre: "Calories pour 100 g", plus: "Plus riche", moins: "Moins riche", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v), "kcal"] },
  sucre: grammes("Sucre pour 100 g", "Plus sucré", "Moins sucré"),
  proteines: grammes("Protéines pour 100 g", "Plus de protéines", "Moins de protéines"),
  gras: grammes("Gras pour 100 g", "Plus gras", "Moins gras"),
  exemplaires: { titre: "Exemplaires vendus", plus: "Plus vendu", moins: "Moins vendu", icone: "pieces", ecart: rapport, ecrire: personnes },
  abonnes: { titre: "Abonnés sur YouTube", plus: "Plus d'abonnés", moins: "Moins d'abonnés", icone: "gens", ecart: rapport, ecrire: personnes },
  vuesYoutube: { titre: "Vues sur YouTube", plus: "Plus de vues", moins: "Moins de vues", icone: "gens", ecart: rapport, ecrire: personnes },
  videos: { titre: "Vidéos publiées", plus: "Plus de vidéos", moins: "Moins de vidéos", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v), pluriel(v, "vidéo")] },
  chaine: { ...annee("Création de la chaîne"), plus: "Plus récente", moins: "Plus ancienne" },
  filmsTournes: { titre: "Films tournés", plus: "Plus de films", moins: "Moins de films", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v), pluriel(v, "film")] },
  premierFilm: annee("Année du premier film"),
  noteFilms: { ...noteDuPublic, titre: "Note de ses films", ecart: difference(1.2) },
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
  popularite: { titre: "Popularité du moment", plus: "Plus populaire", moins: "Moins populaire", icone: "note", ecart: difference(22), ecrire: (v) => [nombre(v), "sur 100"] },
  dureeAlbum: {
    titre: "Durée de l'album",
    plus: "Plus long",
    moins: "Moins long",
    icone: "temps",
    ecart: difference(35),
    ecrire: (v) => (v < 60 ? [nombre(v), "min"] : [`${Math.floor(Math.round(v) / 60)} h ${String(Math.round(v) % 60).padStart(2, "0")}`, ""]),
  },
  morceaux: { titre: "Morceaux de l'album", plus: "Plus de morceaux", moins: "Moins de morceaux", icone: "pile", ecart: rapport, ecrire: (v) => [nombre(v), Math.round(v) > 1 ? "morceaux" : "morceau"] },
  tempo: { titre: "Vitesse du morceau", plus: "Plus rapide", moins: "Moins rapide", icone: "vite", ecart: difference(45), ecrire: (v) => [nombre(v), "BPM"] },
} satisfies Record<string, Mesure>;
export type IdMesure = keyof typeof MESURES;
export const mesure = (id: IdMesure): Mesure => MESURES[id];

// ——— Les sujets ———

export const SUJETS = [
  /** La partie classique : tous les thèmes mélangés. */
  { id: "tout", nom: "Classique", dedans: "Tous les thèmes" },
  { id: "football", nom: "Football", dedans: "Joueurs, mercato" },
  { id: "cinema", nom: "Cinéma", dedans: "Films, acteurs" },
  { id: "series", nom: "Séries", dedans: "Séries, animés" },
  { id: "musique", nom: "Musique", dedans: "Sons, albums" },
  { id: "geographie", nom: "Géographie", dedans: "Pays, villes, lieux" },
  { id: "geek", nom: "Geek", dedans: "Jeux, YouTubeurs" },
  { id: "nature", nom: "Nature", dedans: "Animaux, espace" },
  { id: "quotidien", nom: "Quotidien", dedans: "Autos, marques, plats" },
] as const;
export type IdSujet = (typeof SUJETS)[number]["id"];
export const THEMES = SUJETS.slice(1);

// ——— Ce que la page reçoit ———

/** Le dessin d'une carte, montré quand elle n'a pas d'image : le genre, puis ses réglages (src/components/plus-ou-moins/dessins.ts). */
export type Dessin = readonly [genre: "maillot" | "selection" | "drapeau" | "monument" | "tour" | "icone" | "astre" | "voiture" | "enseigne" | "film" | "serie" | "vinyle", ...reglages: string[]];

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

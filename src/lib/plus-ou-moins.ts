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
  /** La question, au-dessus des cartes : on touche la carte à la plus grande valeur. Une ligne au téléphone, 30 signes au plus. */
  question: string;
  ecart: (a: number, b: number) => number;
  /** Le nombre et son unité. */
  ecrire: (v: number) => [string, string];
};
const annee = (question: string): Mesure => ({ question, ecart: difference(25), ecrire: (v) => [String(Math.round(v)), ""] });
/** Zéro se compare aussi : un défenseur sans but n'est pas infiniment loin d'un défenseur qui en a mis un. */
const rapportDesZero = (de: number) => (a: number, b: number) => rapport(a + de, b + de);
/** Un débit change d'une source et d'une année à l'autre : deux fleuves ne se comparent qu'à plus de 13 % d'écart. */
const rapportLarge = (a: number, b: number) => rapport(a, b) ** 0.4;
const grammes = (question: string): Mesure => ({ question, ecart: rapport, ecrire: (v) => [nombre(v, v < 10 ? 1 : 0), "g/100 g"] });
const pluriel = (n: number, un: string, plusieurs = `${un}s`) => (Math.round(n) > 1 ? plusieurs : un);
const noteDuPublic: Mesure = { question: "La meilleure note\u00a0?", ecart: difference(1.7), ecrire: (v) => [nombre(v, 1), "sur 10"] };

export const MESURES = {
  prix: { question: "Qui a coûté le plus cher\u00a0?", ecart: rapport, ecrire: (v) => [arrondi(v), "M€"] },
  transfert: annee("Qui a signé en dernier\u00a0?"),
  taille: { question: "Qui est le plus grand\u00a0?", ecart: difference(25), ecrire: (v) => [(v / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), "m"] },
  naissance: annee("Qui est né en dernier\u00a0?"),
  selections: { question: "Qui a le plus de sélections\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), pluriel(v, "match")] },
  buts: { question: "Le plus de buts en sélection\u00a0?", ecart: rapportDesZero(4), ecrire: (v) => [nombre(v), pluriel(v, "but")] },
  habitants: { question: "Où vit le plus de monde\u00a0?", ecart: rapport, ecrire: (v) => (v < 0.01 ? [nombre(Math.round(v * 1_000_000)), "habitants"] : personnes(v)) },
  superficie: { question: "La plus grande surface\u00a0?", ecart: rapport, ecrire: (v) => (v >= 1_000_000 ? [nombre(v / 1_000_000, 2), "M km²"] : [arrondi(v), "km²"]) },
  densite: { question: "Où est-on le plus serré\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v, v < 10 ? 1 : 0), "par km²"] },
  richesse: { question: "Où est-on le plus riche\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "$ par an"] },
  sommet: { question: "Le plus haut sommet\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "m"] },
  esperance: { question: "Où vit-on le plus vieux\u00a0?", ecart: difference(14), ecrire: (v) => [nombre(v, 1), "ans"] },
  ageMedian: { question: "Où est-on le plus âgé\u00a0?", ecart: difference(14), ecrire: (v) => [nombre(v, 1), "ans"] },
  hauteur: { question: "Qui monte le plus haut\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "m"] },
  etages: { question: "Le plus d'étages\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "étages"] },
  ouverture: annee("Ouvert en dernier\u00a0?"),
  distance: { question: "Le plus loin de Paris\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "km"] },
  latitude: { question: "Le plus au nord\u00a0?", ecart: difference(20), ecrire: (v) => [nombre(Math.abs(v)), v < 0 ? "° sud" : "° nord"] },
  altitude: { question: "La plus haute altitude\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "m"] },
  vitesse: { question: "Qui va le plus vite\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v, v < 10 ? 1 : 0), "km/h"] },
  poids: {
    question: "Qui pèse le plus lourd\u00a0?",
   
    ecart: rapport,
    ecrire: (v) => (v < 1 ? [nombre(v * 1000), "g"] : v < 1000 ? [nombre(v, v < 10 ? 1 : 0), "kg"] : [nombre(v / 1000, 1), pluriel(Math.floor(v / 1000), "tonne")]),
  },
  longevite: { question: "Qui a vécu le plus vieux\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "ans"] },
  gestation: { question: "La plus longue gestation\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "jours"] },
  longueurCorps: { question: "Qui est le plus long\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v, 1), "m"] },
  epoque: { question: "Qui a vécu en premier\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v, v < 10 ? 1 : 0), "M d'années"] },
  garrot: { question: "Le plus haut au garrot\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v, 1), "cm"] },
  ascension: annee("Le dernier sommet gravi\u00a0?"),
  longueur: { question: "Le cours le plus long\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "km"] },
  debit: { question: "Où coule le plus d'eau\u00a0?", ecart: rapportLarge, ecrire: (v) => [nombre(v), "m³/s"] },
  profondeur: { question: "Où est-ce le plus profond\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "m"] },
  diametre: { question: "Qui est le plus gros\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "km"] },
  decouverte: annee("Découvert en dernier\u00a0?"),
  tour: { question: "La plus longue orbite\u00a0?", ecart: rapport, ecrire: (v) => (v < 1000 ? [nombre(v, v < 100 ? 1 : 0), pluriel(Math.floor(v), "jour")] : [nombre(v / 365.25, v < 36_525 ? 1 : 0), "ans"]) },
  gravite: { question: "Où est-on le plus lourd\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v, 1), "m/s²"] },
  puissance: { question: "Qui a le plus de chevaux\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "ch"] },
  vitesseMax: { question: "Qui roule le plus vite\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "km/h"] },
  lancement: annee("Lancée en dernier\u00a0?"),
  creation: annee("La marque la plus jeune\u00a0?"),
  calories: { question: "Le plus calorique\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), "kcal/100 g"] },
  sucre: grammes("Le plus sucré\u00a0?"),
  proteines: grammes("Le plus de protéines\u00a0?"),
  gras: grammes("Le plus gras\u00a0?"),
  exemplaires: { question: "Le jeu le plus vendu\u00a0?", ecart: rapport, ecrire: personnes },
  presse: { question: "Le mieux noté par la presse\u00a0?", ecart: difference(40), ecrire: (v) => [nombre(v), "sur 100"] },
  filmsTournes: { question: "Qui a tourné le plus\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), pluriel(v, "film")] },
  premierFilm: annee("Qui a débuté en dernier\u00a0?"),
  noteFilms: { ...noteDuPublic, question: "Qui a les meilleurs films\u00a0?", ecart: difference(1.2) },
  recettes: { question: "Le plus de recettes\u00a0?", ecart: rapport, ecrire: (v) => [arrondi(v), "M$"] },
  budget: { question: "Le plus gros budget\u00a0?", ecart: rapport, ecrire: (v) => [arrondi(v), "M$"] },
  rentabilite: { question: "Le plus rentable\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v, v < 20 ? 1 : 0), "x la mise"] },
  duree: {
    question: "Le film le plus long\u00a0?",
   
    ecart: difference(75),
    ecrire: (v) => [`${Math.floor(Math.round(v) / 60)} h ${String(Math.round(v) % 60).padStart(2, "0")}`, ""],
  },
  note: noteDuPublic,
  sortie: annee("Sorti en dernier\u00a0?"),
  episodes: { question: "Le plus d'épisodes\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), Math.round(v) > 1 ? "épisodes" : "épisode"] },
  saisons: { question: "Le plus de saisons\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), Math.round(v) > 1 ? "saisons" : "saison"] },
  debut: annee("Le début le plus récent\u00a0?"),
  finSerie: annee("La fin la plus récente\u00a0?"),
  auditeurs: { question: "Le plus écouté par mois\u00a0?", ecart: rapport, ecrire: personnes },
  fans: { question: "Le plus de fans sur Deezer\u00a0?", ecart: rapport, ecrire: personnes },
  dureeTitre: {
    question: "Le morceau le plus long\u00a0?",
   
    ecart: difference(140),
    ecrire: (v) => [`${Math.floor(Math.round(v) / 60)}:${String(Math.round(v) % 60).padStart(2, "0")}`, "min"],
  },
  popularite: { question: "Le plus populaire\u00a0?", ecart: difference(22), ecrire: (v) => [nombre(v), "sur 100"] },
  dureeAlbum: {
    question: "L'album le plus long\u00a0?",
   
    ecart: difference(35),
    ecrire: (v) => (v < 60 ? [nombre(v), "min"] : [`${Math.floor(Math.round(v) / 60)} h ${String(Math.round(v) % 60).padStart(2, "0")}`, ""]),
  },
  morceaux: { question: "Le plus de morceaux\u00a0?", ecart: rapport, ecrire: (v) => [nombre(v), Math.round(v) > 1 ? "morceaux" : "morceau"] },
  tempo: { question: "Le morceau le plus rapide\u00a0?", ecart: difference(45), ecrire: (v) => [nombre(v), "BPM"] },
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
  { id: "jeux", nom: "Jeux vidéo", dedans: "Ventes, notes, sorties" },
  { id: "nature", nom: "Nature", dedans: "Animaux, dinos, îles" },
  { id: "quotidien", nom: "Quotidien", dedans: "Marques, aliments" },
] as const;
export type IdSujet = (typeof SUJETS)[number]["id"];
export const THEMES = SUJETS.slice(1);

// ——— Ce que la page reçoit ———

/** Le dessin d'une carte, montré quand elle n'a pas d'image : le genre, puis ses réglages (src/components/plus-ou-moins/dessins.ts). */
export type Dessin = readonly [genre: "maillot" | "selection" | "drapeau" | "monument" | "tour" | "icone" | "paysage" | "astre" | "voiture" | "enseigne" | "film" | "serie" | "vinyle", ...reglages: string[]];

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

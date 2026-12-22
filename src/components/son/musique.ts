/**
 * La musique d'ambiance, jouée en direct par le navigateur (aucun fichier, 0 Ko à télécharger) :
 * une petite boucle lo-fi, piano électrique, basse ronde, batterie aux balais et craquements de vinyle.
 * Jamais tout à fait la même : chaque passage tire ses variations au hasard.
 *
 * Une ambiance pour le site (le comptoir), une pour les awards (les Jungles, jazz de salon avec la cloche)
 * et une par jeu (le PO, 18/12) : polar pour le contrat, jeu télévisé pour la balance, hip-hop à la craie
 * pour la Tierlist, salle d'attente pour la file, petite console pour la course du rat, taverne pour le nain, thé dansant d'hôtel pour Dernier étage.
 * Règle du PO (18/12) : chaque nouveau jeu a sa petite musique dans son thème. Fondu de l'une à l'autre.
 * Le site selon la période (src/components/site/periode.ts) : à Noël, le comptoir joue sa version de Noël.
 */
import { auDemarrage, voiesAudio } from "./moteur";
import { reglages, suivreReglages } from "./reglages";

export type Ambiance = "comptoir" | "jungles" | "contrat" | "balance" | "tierlist" | "file" | "course" | "nain" | "etage" | "noel" | "lucarne" | "neuf-vies" | "poids-lourd";

type Mesure = {
  accord: number[];
  /** 4 notes (une par temps) ou 8 (une par croche) ; 0 = silence. */
  basse: number[];
  /** Une mélodie écrite, une note par croche ; 0 = la note d'avant continue. */
  chant?: number[];
  /** Un riff de guitare écrit, une note par croche ; 0 = silence. Il se tait quatre mesures sur seize. */
  riff?: number[];
  /** Des notes de célesta écrites, une par croche ; 0 = silence. */
  perles?: number[];
};
type Partition = {
  tempo: number;
  /** Part du croche-pointé (0 droit, 0,33 ternaire). */
  swing: number;
  mesures: Mesure[];
  /** piano : piano électrique ; marimba : bois ; puce : petit carré façon console ; vibra : vibraphone ; cuivre : accords de cuivres brefs ; feutrine : accords mats, tout courts. */
  clavier: "piano" | "marimba" | "puce" | "vibra" | "cuivre" | "feutrine";
  /** Le clavier rejoue l'accord sur ces croches (hors la première), avec cette chance. */
  relances: [number, number][];
  /** Le clavier ne joue que ses relances : rien sur le premier temps. */
  contretemps?: boolean;
  /** Le clavier égrène l'accord, une note par croche (au lieu de le plaquer). */
  arpege?: boolean;
  /** Petite mélodie au-dessus, avec cette chance par croche. */
  melodie: number;
  /** slap : basse slappée (la corde ronde et le claquement du pouce). */
  basse: "ronde" | "pizz" | "puce" | "slap";
  grosseCaisse: number[];
  caisseClaire: number[];
  /** Le charleston : sur chaque croche, sur les temps, ou pas du tout. */
  charleston: "croches" | "temps" | "aucun";
  /** Un petit coup de baguette sur le bord de la caisse (bossa). */
  bord?: number[];
  cloche: boolean;
  /** Filtre lo-fi : plus bas, plus feutré. */
  feutre: number;
  /** Les craquements du vinyle (0 : aucun). */
  vinyle: number;
  /** Volume de la partition (1 par défaut) : le PO trouve toujours le son trop fort, une nouvelle part plus bas. */
  niveau?: number;
  /** La mélodie jouée au célesta (boîte à musique) au lieu du clavier. */
  celesta?: boolean;
  /** Les grelots du traîneau, secoués sur chaque croche (volume ; 0 ou absent : aucun). */
  grelots?: number;
  /** Des mains qui claquent ensemble, sur ces croches. */
  claps?: number[];
  /** Le grand tambour des supporters, sur ces croches, une mesure sur deux. */
  tambour?: number[];
  /** Des claquements de doigts, sur ces croches. */
  doigts?: number[];
};

// Hauteurs en notes MIDI (60 = do central).
const PARTITIONS: Record<Ambiance, Partition> = {
  // Le site : lo-fi feutré.
  comptoir: {
    tempo: 74,
    swing: 0.2,
    mesures: [
      { accord: [53, 57, 60, 64], basse: [38, 0, 0, 45] }, // Rém9
      { accord: [53, 57, 59, 64], basse: [43, 0, 0, 0] }, // Sol13
      { accord: [52, 55, 59, 62], basse: [36, 0, 43, 0] }, // Do maj9
      { accord: [55, 59, 60, 64], basse: [45, 0, 0, 40] }, // Lam9
      { accord: [57, 60, 64, 67], basse: [41, 0, 0, 48] }, // Fa maj9
      { accord: [52, 55, 59, 62], basse: [40, 0, 0, 0] }, // Mim7
      { accord: [53, 57, 60, 64], basse: [38, 0, 45, 0] }, // Rém9
      { accord: [55, 60, 62, 65], basse: [43, 0, 0, 42] }, // Sol7sus
    ],
    clavier: "piano",
    relances: [[3, 0.45], [6, 0.2]],
    melodie: 0.06,
    basse: "ronde",
    grosseCaisse: [0, 3, 4],
    caisseClaire: [2, 6],
    charleston: "croches",
    cloche: false,
    feutre: 1900,
    vinyle: 0.5,
  },
  // Les awards : jazz de salon, basse qui marche, la cloche.
  jungles: {
    tempo: 86,
    swing: 0.28,
    mesures: [
      { accord: [52, 55, 59, 62], basse: [36, 40, 43, 44] }, // Do maj9
      { accord: [55, 58, 61, 64], basse: [45, 49, 52, 51] }, // La7(♭9)
      { accord: [53, 57, 60, 64], basse: [50, 53, 57, 42] }, // Rém9
      { accord: [53, 57, 59, 64], basse: [43, 47, 50, 49] }, // Sol13
    ],
    clavier: "piano",
    relances: [[3, 0.35], [7, 0.2]],
    melodie: 0.14,
    basse: "ronde",
    grosseCaisse: [0, 4],
    caisseClaire: [2, 6],
    charleston: "croches",
    cloche: true,
    feutre: 2400,
    vinyle: 0.5,
  },
  // Le contrat : polar, mineur, contrebasse pincée qui rôde, vibraphone qui glisse un secret.
  contrat: {
    tempo: 92,
    swing: 0.26,
    mesures: [
      { accord: [57, 60, 64, 67], basse: [33, 36, 40, 39] }, // Lam7
      { accord: [57, 60, 64, 66], basse: [33, 40, 42, 44] }, // Lam6
      { accord: [53, 57, 60, 64], basse: [38, 41, 45, 46] }, // Rém9
      { accord: [56, 59, 62, 65], basse: [40, 44, 47, 32] }, // Mi7(♭9)
    ],
    clavier: "vibra",
    relances: [[3, 0.4], [5, 0.25]],
    melodie: 0.12,
    basse: "pizz",
    grosseCaisse: [0],
    caisseClaire: [6],
    charleston: "temps",
    cloche: false,
    feutre: 2200,
    vinyle: 0.6,
  },
  // La balance : jeu télévisé détendu, marimba qui sautille.
  balance: {
    tempo: 98,
    swing: 0.12,
    mesures: [
      { accord: [53, 57, 60, 64], basse: [41, 53, 41, 48] }, // Fa maj7
      { accord: [58, 62, 65, 69], basse: [46, 58, 46, 53] }, // Si♭ maj7
      { accord: [55, 58, 62, 65], basse: [43, 55, 43, 50] }, // Solm7
      { accord: [52, 58, 60, 64], basse: [48, 60, 48, 43] }, // Do7
    ],
    clavier: "marimba",
    relances: [[2, 0.5], [5, 0.35]],
    melodie: 0.42,
    basse: "ronde",
    grosseCaisse: [0, 4, 5],
    caisseClaire: [2, 6],
    charleston: "croches",
    cloche: false,
    feutre: 3200,
    vinyle: 0.3,
  },
  // La Tierlist : hip-hop tranquille à la craie, grosse caisse qui cogne, piano électrique.
  tierlist: {
    tempo: 86,
    swing: 0.32,
    mesures: [
      { accord: [55, 58, 62, 65], basse: [39, 0, 0, 39] }, // Mi♭ maj7
      { accord: [55, 58, 60, 63], basse: [36, 0, 43, 0] }, // Dom7
      { accord: [56, 60, 63, 67], basse: [41, 0, 0, 41] }, // Fam9
      { accord: [56, 58, 62, 65], basse: [46, 0, 46, 45] }, // Si♭7
    ],
    clavier: "piano",
    relances: [[3, 0.55], [7, 0.25]],
    melodie: 0.08,
    basse: "ronde",
    grosseCaisse: [0, 3, 5],
    caisseClaire: [2, 6],
    charleston: "croches",
    cloche: false,
    feutre: 1700,
    vinyle: 0.8,
  },
  // La file : musique de salle d'attente, bossa qui ne s'énerve jamais.
  file: {
    tempo: 118,
    swing: 0,
    mesures: [
      { accord: [54, 57, 61, 64], basse: [38, 0, 0, 45, 45, 0, 0, 38] }, // Ré maj7
      { accord: [54, 57, 59, 62], basse: [35, 0, 0, 42, 42, 0, 0, 35] }, // Sim7
      { accord: [55, 59, 62, 64], basse: [40, 0, 0, 47, 47, 0, 0, 40] }, // Mim7
      { accord: [55, 59, 61, 64], basse: [45, 0, 0, 40, 40, 0, 0, 44] }, // La7
    ],
    clavier: "piano",
    relances: [[3, 0.85], [6, 0.5]],
    melodie: 0.05,
    basse: "ronde",
    grosseCaisse: [],
    caisseClaire: [],
    charleston: "croches",
    bord: [0, 3, 6],
    cloche: false,
    feutre: 2600,
    vinyle: 0.25,
  },
  // Le nain et les 5 questions : taverne de nains, gigue en mineur, bois qui claque, un duel qui sourit.
  nain: {
    tempo: 108,
    swing: 0.33,
    mesures: [
      { accord: [50, 57, 62, 65], basse: [38, 0, 45, 0, 38, 0, 45, 0] }, // Rém
      { accord: [48, 55, 60, 64], basse: [36, 0, 43, 0, 36, 0, 43, 0] }, // Do
      { accord: [46, 53, 58, 62], basse: [34, 0, 41, 0, 34, 0, 41, 0] }, // Si♭
      { accord: [45, 52, 57, 61], basse: [33, 0, 40, 0, 33, 0, 45, 44] }, // La
    ],
    clavier: "marimba",
    relances: [],
    arpege: true,
    melodie: 0.3,
    basse: "pizz",
    grosseCaisse: [0, 4],
    caisseClaire: [],
    charleston: "aucun",
    bord: [2, 3, 6, 7],
    cloche: false,
    feutre: 2800,
    vinyle: 0.2,
  },
  // Dernier étage : thé dansant dans le hall d'un grand hôtel des années 30, vibraphone qui scintille, contrebasse qui monte les étages.
  etage: {
    tempo: 104,
    swing: 0.3,
    mesures: [
      { accord: [53, 55, 58, 62], basse: [46, 50, 53, 50] }, // Si♭6
      { accord: [55, 59, 62, 65], basse: [43, 47, 50, 47] }, // Sol7
      { accord: [55, 58, 60, 63], basse: [48, 51, 55, 51] }, // Dom7
      { accord: [57, 60, 63, 65], basse: [41, 45, 48, 45] }, // Fa7
      { accord: [53, 57, 60, 62], basse: [38, 41, 45, 41] }, // Rém7
      { accord: [55, 59, 62, 65], basse: [43, 47, 50, 53] }, // Sol7
      { accord: [55, 58, 60, 63], basse: [48, 46, 45, 44] }, // Dom7
      { accord: [57, 60, 63, 65], basse: [41, 43, 45, 46] }, // Fa7, la basse remonte vers Si♭
    ],
    clavier: "vibra",
    relances: [[3, 0.3], [6, 0.2]],
    arpege: true,
    melodie: 0.12,
    basse: "pizz",
    grosseCaisse: [0, 4],
    caisseClaire: [2, 6],
    charleston: "temps",
    cloche: false,
    feutre: 2400,
    vinyle: 0.7,
  },
  // La course du rat : ça file, petite console, arpèges et basse qui pousse.
  course: {
    tempo: 140,
    swing: 0,
    mesures: [
      { accord: [57, 60, 64, 69], basse: [33, 45, 33, 45, 33, 45, 33, 45] }, // Lam
      { accord: [53, 57, 60, 65], basse: [29, 41, 29, 41, 29, 41, 29, 41] }, // Fa
      { accord: [55, 60, 64, 67], basse: [36, 48, 36, 48, 36, 48, 36, 48] }, // Do
      { accord: [55, 59, 62, 67], basse: [31, 43, 31, 43, 31, 43, 43, 45] }, // Sol
    ],
    clavier: "puce",
    relances: [],
    arpege: true,
    melodie: 0.1,
    basse: "puce",
    grosseCaisse: [0, 2, 4, 6],
    caisseClaire: [2, 6],
    charleston: "croches",
    cloche: false,
    feutre: 4200,
    vinyle: 0,
  },
  // Noël (la période, pas un jeu) : le comptoir en habit de fête. Même lo-fi feutré, grille de chanson de Noël
  // (I, vi, ii, V), célesta qui égrène, grelots du traîneau tout doux, clochette toutes les quatre mesures.
  noel: {
    tempo: 80,
    swing: 0.3,
    mesures: [
      { accord: [57, 60, 64, 67], basse: [41, 0, 0, 48] }, // Fa maj9
      { accord: [53, 57, 60, 64], basse: [38, 0, 0, 45] }, // Rém9
      { accord: [53, 57, 58, 62], basse: [43, 0, 0, 50] }, // Solm9
      { accord: [52, 57, 58, 64], basse: [36, 0, 43, 0] }, // Do13
      { accord: [55, 60, 64, 67], basse: [45, 0, 0, 40] }, // Lam7
      { accord: [54, 57, 60, 63], basse: [38, 0, 0, 45] }, // Ré7(♭9)
      { accord: [53, 58, 62, 65], basse: [43, 0, 46, 0] }, // Solm7
      { accord: [53, 58, 60, 64], basse: [36, 0, 0, 40] }, // Do7sus
    ],
    clavier: "piano",
    relances: [[3, 0.4], [6, 0.2]],
    melodie: 0.2,
    celesta: true,
    basse: "ronde",
    grosseCaisse: [0, 4],
    caisseClaire: [2, 6],
    charleston: "aucun",
    grelots: 1,
    niveau: 0.8,
    cloche: true,
    feutre: 2300,
    vinyle: 0.4,
  },
  // La lucarne (foot à grosses têtes) : funk de tribune, cuivres qui claquent, basse slappée, claps et grand tambour de supporters.
  // Validée par le PO sur la planche le 19/12 (« j'aime bien la music »).
  lucarne: {
    tempo: 112,
    swing: 0.08,
    mesures: [
      { accord: [55, 59, 62, 64], basse: [40, 0, 40, 0, 52, 0, 50, 47] }, // Mim7
      { accord: [55, 57, 61, 64], basse: [45, 0, 45, 0, 57, 0, 55, 52] }, // La7
      { accord: [55, 59, 62, 64], basse: [40, 0, 40, 0, 52, 0, 50, 47] }, // Mim7
      { accord: [55, 57, 61, 64], basse: [45, 0, 45, 0, 57, 0, 43, 44] }, // La7
      { accord: [55, 59, 60, 64], basse: [48, 0, 48, 0, 55, 0, 52, 48] }, // Do maj7
      { accord: [54, 57, 59, 63], basse: [47, 0, 47, 0, 54, 0, 51, 47] }, // Si7
      { accord: [55, 59, 62, 64], basse: [40, 0, 40, 0, 52, 0, 50, 47] }, // Mim7
      { accord: [54, 57, 59, 63], basse: [47, 0, 47, 0, 54, 0, 47, 46] }, // Si7, la basse retombe vers Mi
    ],
    clavier: "cuivre",
    relances: [[3, 0.75], [6, 0.45]],
    melodie: 0.1,
    basse: "slap",
    grosseCaisse: [0, 3, 5],
    caisseClaire: [2, 6],
    claps: [2, 6],
    tambour: [0, 4],
    charleston: "croches",
    cloche: false,
    feutre: 3600,
    vinyle: 0.1,
  },
  // Les neuf vies : « À pas de chat », ré mineur sur la pointe des pattes. Contrebasse pincée, claquements de doigts ;
  // la clarinette chante huit mesures, le célesta lui répond pendant les huit suivantes. Entendue par le PO dans la maquette (22/12).
  "neuf-vies": {
    tempo: 104,
    swing: 0.2,
    mesures: [
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 41, 0], chant: [74, 0, 77, 76, 0, 73, 74, 0] }, // Rém
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 40, 41], chant: [69, 0, 0, 0, 0, 0, 0, 0] },
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 41, 0], chant: [74, 0, 77, 76, 0, 79, 77, 0] },
      { accord: [64, 67], basse: [45, 0, 0, 40, 0, 0, 37, 0], chant: [81, 0, 0, 0, 80, 0, 81, 0] }, // La7
      { accord: [67, 70], basse: [43, 0, 0, 38, 0, 0, 46, 0], chant: [82, 0, 81, 79, 0, 77, 76, 0] }, // Solm
      { accord: [64, 67], basse: [45, 0, 0, 40, 0, 0, 37, 0], chant: [79, 0, 77, 76, 0, 74, 73, 0] }, // La7
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 41, 0], chant: [74, 0, 0, 69, 0, 0, 74, 0] }, // Rém
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 40, 41] },
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 41, 0], perles: [0, 0, 86, 0, 0, 89, 0, 0] },
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 40, 41], perles: [0, 0, 0, 0, 93, 0, 0, 0] },
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 41, 0], perles: [0, 0, 86, 0, 0, 89, 0, 0] },
      { accord: [64, 67], basse: [45, 0, 0, 40, 0, 0, 37, 0], perles: [0, 0, 0, 0, 91, 0, 88, 0] },
      { accord: [67, 70], basse: [43, 0, 0, 38, 0, 0, 46, 0], perles: [0, 0, 91, 0, 0, 94, 0, 0] },
      { accord: [64, 67], basse: [45, 0, 0, 40, 0, 0, 37, 0], perles: [0, 0, 0, 0, 91, 0, 88, 0] },
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 41, 0], perles: [0, 0, 86, 0, 0, 81, 0, 0] },
      { accord: [65, 69], basse: [38, 0, 0, 45, 0, 0, 40, 41] },
    ],
    clavier: "feutrine",
    relances: [[3, 1], [6, 1]],
    contretemps: true,
    melodie: 0,
    basse: "pizz",
    grosseCaisse: [],
    caisseClaire: [],
    charleston: "aucun",
    doigts: [2, 6],
    cloche: false,
    feutre: 5000,
    vinyle: 0,
  },
  // Le poids lourd : rock de gala de catch, la guitare qui tremble, la basse qui court, les cuivres qui répondent et le tambour des tribunes.
  // Celle de la maquette, voulue par le PO sur le site (22/12), un peu plus bas.
  "poids-lourd": {
    tempo: 146,
    swing: 0.05,
    mesures: [
      { accord: [55, 59, 64], basse: [40, 40, 47, 40, 43, 40, 47, 45], riff: [64, 0, 67, 64, 0, 71, 69, 67] }, // Mim
      { accord: [55, 59, 64], basse: [40, 40, 47, 40, 43, 40, 47, 45], riff: [64, 0, 67, 64, 0, 62, 64, 0] }, // Mim
      { accord: [55, 59, 62], basse: [43, 43, 50, 43, 47, 43, 50, 47], riff: [67, 0, 71, 67, 0, 74, 71, 69] }, // Sol
      { accord: [57, 61, 64], basse: [45, 45, 52, 45, 49, 45, 52, 49], riff: [69, 0, 73, 69, 0, 71, 69, 67] }, // La
      { accord: [55, 59, 64], basse: [40, 40, 47, 40, 43, 40, 47, 45], riff: [64, 0, 67, 64, 0, 71, 69, 67] }, // Mim
      { accord: [55, 60, 64], basse: [48, 48, 43, 48, 52, 48, 43, 47], riff: [72, 0, 71, 67, 0, 64, 67, 0] }, // Do
      { accord: [54, 57, 59, 63], basse: [47, 47, 42, 47, 51, 47, 42, 45], riff: [71, 0, 69, 66, 0, 63, 66, 69] }, // Si7
      { accord: [54, 57, 59, 63], basse: [47, 0, 47, 0, 47, 46, 43, 42], riff: [71, 71, 0, 71, 71, 0, 75, 0] }, // Si7, l'appel
    ],
    clavier: "cuivre",
    relances: [[3, 0.7], [6, 0.35]],
    melodie: 0,
    basse: "slap",
    grosseCaisse: [0, 3, 4],
    caisseClaire: [2, 6],
    claps: [2, 6],
    tambour: [0, 5],
    charleston: "croches",
    cloche: false,
    niveau: 0.6,
    feutre: 3400,
    vinyle: 0.08,
  },
};

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
const hasard = (a: number, b: number) => a + Math.random() * (b - a);

type Voies = NonNullable<ReturnType<typeof voiesAudio>>;

/** Une lecture en cours : sa partition, son mélange (pour les fondus), sa position. */
type Lecture = {
  ambiance: Ambiance;
  p: Partition;
  mix: GainNode;
  ondulation: AudioNode;
  vinyle: AudioBufferSourceNode;
  mesure: number;
  croche: number;
  prochaine: number;
};

/** L'ambiance de l'adresse, et celle qu'une page impose (un salon : La balance ou La file sous la même adresse). */
let parAdresse: Ambiance | null = null;
const imposees: (Ambiance | null)[] = [];
const voulue = () => (imposees.length ? imposees[imposees.length - 1] : parAdresse);
let lecture: Lecture | null = null;
let minuterie: ReturnType<typeof setInterval> | null = null;
let installe = false;
let bruit: AudioBuffer | null = null;

function tamponBruit(c: AudioContext) {
  if (bruit && bruit.sampleRate === c.sampleRate) return bruit;
  bruit = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = bruit.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return bruit;
}

/** Deux secondes de vinyle : un souffle à peine audible et quelques craquements. */
function vinyle(c: AudioContext) {
  const n = c.sampleRate * 2;
  const b = c.createBuffer(1, n, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.012;
  for (let k = 0; k < 14; k++) {
    const i = Math.floor(Math.random() * (n - 40));
    const fort = hasard(0.15, 0.6) * (Math.random() < 0.2 ? 1.6 : 1);
    for (let j = 0; j < 30; j++) d[i + j] += fort * (Math.random() * 2 - 1) * Math.exp(-j / 6);
  }
  const src = c.createBufferSource();
  src.buffer = b;
  src.loop = true;
  return src;
}

function demarrer(v: Voies, ambiance: Ambiance): Lecture {
  const c = v.c;
  const p = PARTITIONS[ambiance];
  const mix = c.createGain();
  mix.gain.setValueAtTime(0, c.currentTime);
  mix.gain.linearRampToValueAtTime(p.niveau ?? 1, c.currentTime + 2.5);
  const feutre = c.createBiquadFilter();
  feutre.type = "lowpass";
  feutre.frequency.value = p.feutre;
  feutre.Q.value = 0.5;
  mix.connect(feutre);
  feutre.connect(v.musique);
  const envoi = c.createGain();
  envoi.gain.value = 0.32;
  feutre.connect(envoi).connect(v.echoMusique);

  // Le « pleurage » des vieilles bandes : la hauteur des claviers ondule de quelques centièmes.
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.35;
  const ampleur = c.createGain();
  ampleur.gain.value = 7;
  lfo.connect(ampleur);
  lfo.start();

  const craque = vinyle(c);
  const gv = c.createGain();
  gv.gain.value = p.vinyle;
  const passeHaut = c.createBiquadFilter();
  passeHaut.type = "highpass";
  passeHaut.frequency.value = 900;
  craque.connect(passeHaut).connect(gv).connect(mix);
  craque.start();
  craque.addEventListener("ended", () => lfo.stop());

  return { ambiance, p, mix, ondulation: ampleur, vinyle: craque, mesure: 0, croche: 0, prochaine: c.currentTime + 0.1 };
}

function arreterLecture(l: Lecture, fondu: number) {
  const c = l.mix.context as AudioContext;
  const t = c.currentTime;
  l.mix.gain.cancelScheduledValues(t);
  l.mix.gain.setValueAtTime(l.mix.gain.value, t);
  l.mix.gain.linearRampToValueAtTime(0, t + fondu);
  l.vinyle.stop(t + fondu + 0.1);
}

// --- Les instruments -------------------------------------------------------------------------

function partiel(l: Lecture, f: number, t: number, volume: number, tenue: number, forme: OscillatorType = "sine", onduler = true) {
  const c = l.mix.context as AudioContext;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = forme;
  o.frequency.value = f;
  if (onduler) l.ondulation.connect(o.detune);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.006);
  g.gain.setTargetAtTime(0, t + 0.006, tenue / 4);
  o.connect(g).connect(l.mix);
  o.start(t);
  o.stop(t + tenue + 0.1);
  o.addEventListener("ended", () => {
    if (onduler) l.ondulation.disconnect(o.detune);
  });
}

/** Piano électrique : la fondamentale qui tient, l'octave qui s'éteint vite, une petite lame métallique. */
function piano(l: Lecture, midi: number, t: number, force: number, tenue: number) {
  const f = hz(midi);
  partiel(l, f, t, 0.11 * force, tenue);
  partiel(l, f * 2.002, t, 0.035 * force, 0.5);
  partiel(l, f * 7.01, t, 0.006 * force, 0.09, "sine", false);
}

/** Marimba : une frappe de bois, courte et ronde. */
function marimba(l: Lecture, midi: number, t: number, force: number) {
  const f = hz(midi);
  partiel(l, f, t, 0.13 * force, 0.45, "sine", false);
  partiel(l, f * 3.98, t, 0.03 * force, 0.07, "sine", false);
}

/** Vibraphone : une lame ronde qui tient, avec son léger tremblement. */
function vibra(l: Lecture, midi: number, t: number, force: number, tenue: number) {
  const f = hz(midi);
  partiel(l, f, t, 0.09 * force, tenue);
  partiel(l, f * 4, t, 0.012 * force, 0.25, "sine", false);
}

/** Petite console : un carré bref, adouci par le filtre. */
function puce(l: Lecture, midi: number, t: number, force: number, tenue: number) {
  partiel(l, hz(midi), t, 0.035 * force, tenue, "square", false);
}

/** Cuivres : deux scies un peu désaccordées, un filtre qui s'ouvre d'un coup puis se referme. Toujours bref. */
function cuivre(l: Lecture, midi: number, t: number, force: number, tenue: number) {
  const c = l.mix.context as AudioContext;
  const f = hz(midi);
  const d = Math.min(tenue, 0.24);
  const filtre = c.createBiquadFilter();
  filtre.type = "lowpass";
  filtre.Q.value = 1.1;
  filtre.frequency.setValueAtTime(450, t);
  filtre.frequency.linearRampToValueAtTime(900 + 2300 * force, t + 0.025);
  filtre.frequency.setTargetAtTime(800, t + 0.04, d / 3);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.055 * force, t + 0.014);
  g.gain.setTargetAtTime(0, t + d * 0.55, d / 4);
  for (const ecart of [-8, 8]) {
    const o = c.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = f;
    o.detune.value = ecart;
    l.ondulation.connect(o.detune);
    o.connect(filtre);
    o.start(t);
    o.stop(t + d + 0.35);
    o.addEventListener("ended", () => l.ondulation.disconnect(o.detune));
  }
  filtre.connect(g).connect(l.mix);
}

function basse(l: Lecture, midi: number, t: number, duree: number) {
  const f = hz(midi);
  if (l.p.basse === "slap") {
    partiel(l, f, t, 0.2, duree * 0.8, "triangle", false);
    partiel(l, f * 2, t, 0.05, 0.05, "square", false);
    return;
  }
  if (l.p.basse === "puce") {
    partiel(l, f, t, 0.09, duree, "triangle", false);
    partiel(l, f * 2, t, 0.025, duree * 0.5, "square", false);
    return;
  }
  if (l.p.basse === "pizz") {
    // Contrebasse pincée : une attaque, puis la corde qui s'éteint vite.
    partiel(l, f, t, 0.3, duree * 0.7, "sine", false);
    partiel(l, f * 2, t, 0.07, 0.12, "triangle", false);
    return;
  }
  partiel(l, f, t, 0.26, duree, "sine", false);
  partiel(l, f * 2, t, 0.05, duree * 0.4, "triangle", false);
}

function grosseCaisse(l: Lecture, t: number, force: number) {
  const c = l.mix.context as AudioContext;
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.42 * force, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  o.connect(g).connect(l.mix);
  o.start(t);
  o.stop(t + 0.35);
}

function frotte(l: Lecture, t: number, volume: number, duree: number, filtre: BiquadFilterType, f: number) {
  const c = l.mix.context as AudioContext;
  const s = c.createBufferSource();
  s.buffer = tamponBruit(c);
  const bq = c.createBiquadFilter();
  bq.type = filtre;
  bq.frequency.value = f;
  bq.Q.value = 0.9;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(bq).connect(g).connect(l.mix);
  s.start(t, Math.random() * 0.8);
  s.stop(t + duree + 0.05);
}

/** Célesta : une petite lame frappée, claire et ronde, comme une boîte à musique. */
function celesta(l: Lecture, midi: number, t: number, force: number) {
  const f = hz(midi);
  partiel(l, f, t, 0.045 * force, 1.1, "sine", false);
  partiel(l, f * 2, t, 0.016 * force, 0.35, "sine", false);
  partiel(l, f * 3.01, t, 0.006 * force, 0.12, "sine", false);
}

/** Grelots du traîneau : trois petits chocs de métal très aigus, l'un sur l'autre. */
function grelots(l: Lecture, t: number, volume: number) {
  for (let k = 0; k < 3; k++) frotte(l, t + k * hasard(0.012, 0.02), volume * (1 - k * 0.25), 0.05, "bandpass", hasard(7800, 9800));
}

/** Le grand tambour des supporters : une peau grave qui résonne. */
function tambour(l: Lecture, t: number, force: number) {
  const c = l.mix.context as AudioContext;
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(92, t);
  o.frequency.exponentialRampToValueAtTime(58, t + 0.3);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.2 * force, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  o.connect(g).connect(l.mix);
  o.start(t);
  o.stop(t + 0.6);
  frotte(l, t, 0.05 * force, 0.09, "lowpass", 500);
}

/** Clarinette : la fondamentale et ses harmoniques impaires, soufflées, tenues puis lâchées. */
function clarinette(l: Lecture, midi: number, t: number, tenue: number) {
  const c = l.mix.context as AudioContext;
  for (const [h, volume] of [[1, 0.075], [3, 0.022], [5, 0.008]]) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = hz(midi) * h;
    l.ondulation.connect(o.detune);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.03);
    g.gain.setValueAtTime(volume, t + tenue * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + tenue + 0.08);
    o.connect(g).connect(l.mix);
    o.start(t);
    o.stop(t + tenue + 0.13);
    o.addEventListener("ended", () => l.ondulation.disconnect(o.detune));
  }
}

/** Guitare de surf : une corde pincée, très filtrée, avec le tremblement de l'ampli. */
function guitare(l: Lecture, midi: number, t: number, force: number, tenue: number) {
  const c = l.mix.context as AudioContext;
  const o = c.createOscillator();
  const filtre = c.createBiquadFilter();
  const g = c.createGain();
  const tremblement = c.createGain();
  const lfo = c.createOscillator();
  const ampleur = c.createGain();
  o.type = "sawtooth";
  o.frequency.value = hz(midi);
  l.ondulation.connect(o.detune);
  filtre.type = "lowpass";
  filtre.Q.value = 2;
  filtre.frequency.setValueAtTime(2600, t);
  filtre.frequency.exponentialRampToValueAtTime(700, t + tenue);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.085 * force, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + tenue);
  lfo.frequency.value = 9;
  ampleur.gain.value = 0.35;
  tremblement.gain.value = 0.65;
  lfo.connect(ampleur).connect(tremblement.gain);
  o.connect(filtre).connect(g).connect(tremblement).connect(l.mix);
  for (const x of [o, lfo]) {
    x.start(t);
    x.stop(t + tenue + 0.05);
  }
  o.addEventListener("ended", () => l.ondulation.disconnect(o.detune));
}

/** Un claquement de doigts : un éclat sec et un petit choc de bois. */
function doigts(l: Lecture, t: number) {
  frotte(l, t, 0.13, 0.05, "bandpass", 2300);
  partiel(l, 1500, t, 0.02, 0.03, "triangle", false);
}

/** Des mains qui claquent ensemble : trois éclats rapprochés, puis la queue. */
function claps(l: Lecture, t: number) {
  for (let k = 0; k < 3; k++) frotte(l, t + k * 0.011, 0.07, 0.02, "bandpass", 1250);
  frotte(l, t + 0.033, 0.06, 0.12, "bandpass", 1150);
}

function clochette(l: Lecture, t: number) {
  partiel(l, 2093, t, 0.03, 2.2, "sine", false);
  partiel(l, 2637 * 1.004, t, 0.012, 1.4, "sine", false);
  partiel(l, 4186, t, 0.006, 0.6, "sine", false);
}

// --- Le chef d'orchestre ---------------------------------------------------------------------

/** Une note du clavier de la partition. */
function touche(l: Lecture, midi: number, t: number, force: number, tenue: number) {
  const c = l.p.clavier;
  if (c === "cuivre") cuivre(l, midi, t, force, tenue);
  else if (c === "piano") piano(l, midi, t, force, tenue);
  else if (c === "vibra") vibra(l, midi, t, force, tenue);
  else if (c === "puce") puce(l, midi, t, force, Math.min(tenue, 0.18));
  else if (c === "feutrine") partiel(l, hz(midi), t, 0.055 * force, 0.16, "triangle", false);
  else marimba(l, midi + 12, t, force);
}

/** Joue une croche (8 par mesure) au temps `t`. */
function jouerCroche(l: Lecture, t: number) {
  const { p, croche } = l;
  const m = p.mesures[l.mesure % p.mesures.length];
  const noire = 60 / p.tempo;

  if (p.arpege) {
    // L'accord égrené, une note par croche, en montant puis en redescendant.
    const ordre = [0, 1, 2, 3, 2, 1, 2, 3];
    touche(l, m.accord[ordre[croche] % m.accord.length] + (p.clavier === "marimba" ? 0 : 12), t, croche % 2 === 0 ? 1 : 0.7, noire * 0.45);
  } else {
    // L'accord en début de mesure, égrené comme une main, parfois relancé plus doucement.
    const relance = p.relances.find(([k]) => k === croche);
    if ((croche === 0 && !p.contretemps) || (relance && Math.random() < relance[1])) {
      const force = croche === 0 ? hasard(0.85, 1) : hasard(0.45, 0.65);
      const tenue = croche === 0 ? noire * 3.6 : noire * 1.6;
      m.accord.forEach((n, i) => {
        const quand = t + i * hasard(0.008, 0.022);
        touche(l, n, quand + (p.clavier === "marimba" && croche !== 0 ? i * 0.05 : 0), force * hasard(0.85, 1.05), tenue);
      });
    }
  }

  // Mélodie : une note de l'accord, plus haut, de temps en temps.
  if (croche > 0 && Math.random() < p.melodie) {
    const n = m.accord[Math.floor(Math.random() * m.accord.length)] + (Math.random() < 0.5 ? 12 : 24);
    if (p.celesta) celesta(l, n, t, hasard(0.6, 1));
    else touche(l, n, t, hasard(0.35, 0.6), noire * 1.5);
  }

  // La mélodie écrite : chaque note tient jusqu'à la suivante (trois croches au plus).
  const chantee = m.chant?.[croche];
  if (m.chant && chantee) {
    let n = 1;
    while (n < 3 && croche + n < 8 && !m.chant[croche + n]) n++;
    clarinette(l, chantee - 12, t, (n * noire * 0.9) / 2);
  }
  const perle = m.perles?.[croche];
  if (perle) celesta(l, perle, t, 1);
  const corde = m.riff?.[croche];
  if (corde && l.mesure % 16 >= 4) guitare(l, corde, t, croche === 0 ? 1 : 0.8, noire * 0.75);

  // Basse : une note par temps, ou par croche.
  const parCroche = m.basse.length === 8;
  if (parCroche || croche % 2 === 0) {
    const n = m.basse[parCroche ? croche : croche / 2];
    const duree = p.basse === "ronde" && p.clavier !== "marimba" ? noire * (parCroche ? 0.5 : 0.95) : noire * 0.45;
    if (n) basse(l, n, t, duree);
  }

  // Batterie : grosse caisse feutrée, caisse claire frottée, charleston, bord de caisse.
  if (p.grosseCaisse.includes(croche)) grosseCaisse(l, t, croche === 0 ? 1 : 0.65);
  if (p.caisseClaire.includes(croche)) frotte(l, t, 0.07, 0.16, "bandpass", 1900);
  if (p.charleston === "croches" || (p.charleston === "temps" && croche % 2 === 0)) frotte(l, t, croche % 2 === 0 ? 0.035 : 0.022, 0.035, "highpass", 7500);
  if (p.bord?.includes(croche)) frotte(l, t, 0.05, 0.03, "bandpass", 3200);
  if (p.claps?.includes(croche)) claps(l, t);
  if (p.doigts?.includes(croche)) doigts(l, t);
  if (p.tambour?.includes(croche) && l.mesure % 2 === 0) tambour(l, t, croche === 0 ? 1 : 0.7);
  // Noël : les grelots, plus marqués sur les temps 2 et 4.
  if (p.grelots) grelots(l, t, p.grelots * (croche === 2 || croche === 6 ? 0.026 : croche % 2 ? 0.012 : 0.016));

  // Les Jungles : la cloche du comptoir, toutes les quatre mesures.
  if (p.cloche && croche === 0 && l.mesure % 4 === 0) clochette(l, t + noire * 2);
}

function planifier() {
  const v = voiesAudio();
  if (!v || !lecture) return;
  const c = v.c;
  if (lecture.prochaine < c.currentTime - 0.2) lecture.prochaine = c.currentTime + 0.05; // retour d'une pause
  while (lecture.prochaine < c.currentTime + 0.3) {
    jouerCroche(lecture, lecture.prochaine);
    const noire = 60 / lecture.p.tempo;
    const longue = lecture.croche % 2 === 0;
    lecture.prochaine += (noire / 2) * (longue ? 1 + lecture.p.swing : 1 - lecture.p.swing);
    lecture.croche = (lecture.croche + 1) % 8;
    if (lecture.croche === 0) lecture.mesure++;
  }
}

/** Met la lecture d'accord avec l'ambiance voulue et le réglage (musique allumée ou non). */
function accorder() {
  const v = voiesAudio();
  const r = reglages();
  const cible = r.musique && r.volumeMusique > 0 ? voulue() : null;
  if (!v) return;
  if (lecture && lecture.ambiance !== cible) {
    arreterLecture(lecture, cible ? 1.2 : 0.8);
    lecture = null;
  }
  if (cible && !lecture) lecture = demarrer(v, cible);
  if (lecture && !minuterie) minuterie = setInterval(planifier, 90);
  if (!lecture && minuterie) {
    clearInterval(minuterie);
    minuterie = null;
  }
  planifier();
}

function installer() {
  if (installe || typeof window === "undefined") return;
  installe = true;
  auDemarrage(accorder);
  suivreReglages(accorder);
}

/** L'ambiance de l'adresse (null : silence, la page a sa propre musique ou ses propres sons). */
export function choisirAmbiance(ambiance: Ambiance | null) {
  parAdresse = ambiance;
  installer();
  accorder();
}

/** Une page impose son ambiance (null : le silence) tant qu'elle est affichée ; la fonction rendue la retire. */
export function imposerAmbiance(ambiance: Ambiance | null): () => void {
  imposees.push(ambiance);
  installer();
  accorder();
  return () => {
    const i = imposees.lastIndexOf(ambiance);
    if (i >= 0) imposees.splice(i, 1);
    accorder();
  };
}

export const ambianceVoulue = () => voulue();

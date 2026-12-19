/**
 * La lucarne (docs/design/lucarne/) : les règles du match, sans écran ni réseau.
 * Le même code tourne dans le navigateur (le solo contre l'ordinateur) et sur le serveur (le duel en direct, qui arbitre).
 * Coordonnées du monde : x de gauche à droite (0 à TERRAIN.L, les cages au-delà), y vers le haut (0 = la pelouse).
 * Les effets de décor (poussière, confettis, textes) ne sont pas ici : chaque événement (`Evenement`) dit où ils naissent.
 */

export const TERRAIN = { L: 18, PROF: 1.35, BUT: 3.3, PLAFOND: 9.6 } as const;

export const R = {
  duree: 60,
  gravite: -32,
  graviteBallon: -17,
  /** Le toit des cages penche vers le terrain : un ballon posé dessus roule et retombe en jeu. */
  toitPente: 9,
  vitesse: 6.3,
  saut: 11.6,
  frappe: 15.5,
  rayonBallon: 0.34,
  vitesseMaxBallon: 27,
  rebondSol: 0.7,
  rebondTete: 0.78,
  rebondCorps: 0.45,
  jaugeParSeconde: 1 / 30,
  jaugeParFrappe: 0.08,
  jaugeParTete: 0.04,
  dureeFrappe: 0.28,
  arme: 6,
  pauseBut: 2.2,
} as const;

/** Un pas de simulation : 1/120 s, partout (navigateur et serveur). */
export const PAS = 1 / 120;

/** Les neuf figurines de départ, puis celles qu'on gagne avec un objectif (src/lib/lucarne/objectifs.ts). */
export const IDS_DE_BASE = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"] as const;
export const IDS_A_GAGNER = ["rat", "controleur", "fee", "troll", "livreur", "arbitre", "dore", "pere-noel"] as const;
export const IDS_FIGURINES = [...IDS_DE_BASE, ...IDS_A_GAGNER] as const;
export type IdFigurine = (typeof IDS_FIGURINES)[number];
export const estIdFigurine = (x: unknown): x is IdFigurine => typeof x === "string" && (IDS_FIGURINES as readonly string[]).includes(x);

/**
 * Les proportions de chaque figurine 3D dans le jeu : tête agrandie autour du cou (`tete`, rayon `hr`), corps réduit (`corps`),
 * jambes qui pivotent à la hanche (`hanche`, `larg`, `zmin`/`zmax` gardent la cape ou le chat hors des jambes), pied du modèle (`bas`).
 * Mesurées sur les fichiers de public/bande/corps.
 */
export type Proportions = { hr: number; cou: number; hanche: number; larg: number; zmin?: number; zmax?: number; tete: number; corps: number; bas: number };

export type Figurine = {
  id: IdFigurine;
  /** Le surnom affiché (jamais de prénom). */
  nom: string;
  /** Hauteur visible, en unités du terrain. */
  gabarit: number;
  /** Vitesse, saut, frappe (1 = moyen). */
  v: number;
  s: number;
  f: number;
  pouvoir: string;
  /** Le pouvoir est un tir : il part tout de suite si le ballon est proche, sinon il s'arme pour la prochaine frappe. */
  tir?: boolean;
  texte: string;
  phrase?: string;
  proportions: Proportions;
};

export const FIGURINES: readonly Figurine[] = [
  { id: "nain", nom: "Le Nain", gabarit: 2.05, v: 1.12, s: 1.14, f: 0.9, pouvoir: "La galerie", tir: true, texte: "Le ballon file sous terre et ressort devant le but.", proportions: { hr: 0.45, cou: -0.66, hanche: -1.2, larg: 0.34, tete: 1.25, corps: 0.95, bas: -1.43 } },
  { id: "gobelin", nom: "Le Roi gobelin", gabarit: 2.55, v: 1, s: 1, f: 1, pouvoir: "La tour", texte: "Une tour de pierre garde ton but pendant 6 secondes.", phrase: "Est-ce que tu as une tour ?", proportions: { hr: 0.52, cou: -0.36, hanche: -1.12, larg: 0.38, zmin: -0.25, tete: 1.4, corps: 0.8, bas: -1.45 } },
  { id: "chat", nom: "Le Chat", gabarit: 2.5, v: 1.05, s: 1.02, f: 0.96, pouvoir: "Le chat bondit", texte: "Le chat saute sur la tête de l'adversaire : sonné 3 secondes.", phrase: "Habiboo !", proportions: { hr: 0.55, cou: -0.27, hanche: -1.0, larg: 0.4, zmax: 0.22, tete: 1.45, corps: 0.8, bas: -1.44 } },
  { id: "parrain", nom: "Le Parrain", gabarit: 2.55, v: 0.92, s: 0.92, f: 1.14, pouvoir: "La valise", texte: "Une valise de billets attire l'adversaire loin de son but.", proportions: { hr: 0.6, cou: -0.18, hanche: -1.28, larg: 0.42, tete: 1.5, corps: 0.8, bas: -1.45 } },
  { id: "randonneur", nom: "Le Randonneur", gabarit: 2.5, v: 1, s: 1.06, f: 1, pouvoir: "La fée", tir: true, texte: "La fée frappe à ta place, en pleine lucarne.", proportions: { hr: 0.55, cou: -0.26, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.45 } },
  { id: "coureur", nom: "Le Roi du mercato", gabarit: 2.5, v: 1.2, s: 1, f: 0.92, pouvoir: "Le transfert", texte: "Tu prends la place de l'adversaire, et tu files.", proportions: { hr: 0.55, cou: -0.04, hanche: -1.0, larg: 0.42, tete: 1.5, corps: 0.8, bas: -1.44 } },
  { id: "gorille", nom: "Le Gorille", gabarit: 2.5, v: 0.96, s: 1.05, f: 1.2, pouvoir: "Le séisme", texte: "Un coup au sol : l'adversaire et le ballon s'envolent.", proportions: { hr: 0.42, cou: 0.0, hanche: -1.1, larg: 0.48, tete: 1.85, corps: 0.78, bas: -1.44 } },
  { id: "ours", nom: "L'Ours", gabarit: 2.65, v: 0.9, s: 0.93, f: 1.1, pouvoir: "Le grizzli", texte: "L'Ours devient géant pendant 6 secondes.", proportions: { hr: 0.62, cou: -0.25, hanche: -1.0, larg: 0.42, tete: 1.45, corps: 0.8, bas: -1.44 } },
  { id: "durag", nom: "Le Dealer", gabarit: 2.5, v: 1.05, s: 1, f: 1, pouvoir: "Le bonneteau", tir: true, texte: "Trois ballons partent, un seul est le vrai.", proportions: { hr: 0.55, cou: -0.15, hanche: -1.25, larg: 0.4, tete: 1.5, corps: 0.8, bas: -1.44 } },
  // Les personnages à gagner (le PO, 19/12) : ce ne sont pas des membres, ils portent leur rôle.
  { id: "rat", nom: "Le Rat", gabarit: 2.35, v: 1.15, s: 1.08, f: 0.9, pouvoir: "Le sprint", texte: "Deux fois plus vite pendant 3 secondes, le ballon collé au pied.", proportions: { hr: 0.52, cou: -0.31, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.44 } },
  { id: "controleur", nom: "Le Contrôleur", gabarit: 2.5, v: 0.95, s: 0.95, f: 1.05, pouvoir: "L'amende", texte: "L'adversaire reste figé 2 secondes et perd sa jauge.", proportions: { hr: 0.55, cou: -0.26, hanche: -1.12, larg: 0.38, tete: 1.45, corps: 0.8, bas: -1.47 } },
  { id: "fee", nom: "La Fée", gabarit: 2.4, v: 1.08, s: 1.1, f: 0.92, pouvoir: "Le bug", texte: "L'écran bugue : l'adversaire a les commandes à l'envers 4 secondes.", proportions: { hr: 0.5, cou: -0.67, hanche: -1.12, larg: 0.29, tete: 1.12, corps: 0.9, bas: -1.44 } },
  { id: "troll", nom: "Le Troll", gabarit: 2.75, v: 0.88, s: 0.9, f: 1.22, pouvoir: "Les gros bras", texte: "Un bras de troll sort du sol et bouche ton but 4 secondes.", proportions: { hr: 0.55, cou: -0.34, hanche: -1.1, larg: 0.42, tete: 1.4, corps: 0.82, bas: -1.43 } },
  { id: "livreur", nom: "La Livreuse", gabarit: 2.5, v: 1.1, s: 1, f: 1, pouvoir: "La commande", texte: "Un colis tombe du ciel sur l'adversaire : sonné 2 secondes.", proportions: { hr: 0.55, cou: -0.27, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.44 } },
  { id: "arbitre", nom: "L'Arbitre", gabarit: 2.5, v: 1, s: 1, f: 1.05, pouvoir: "Carton rouge", texte: "L'adversaire sort du terrain pendant 3 secondes.", proportions: { hr: 0.55, cou: -0.27, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.44 } },
  { id: "dore", nom: "La Figurine d'or", gabarit: 2.5, v: 1.05, s: 1.05, f: 1.05, pouvoir: "Le trophée", texte: "Elle copie le pouvoir de l'adversaire.", proportions: { hr: 0.55, cou: -0.27, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.44 } },
  { id: "pere-noel", nom: "Le Père Noël", gabarit: 2.55, v: 0.94, s: 0.96, f: 1.1, pouvoir: "La neige", texte: "Il neige : l'adversaire glisse sur la glace 5 secondes.", proportions: { hr: 0.55, cou: -0.28, hanche: -1.1, larg: 0.44, tete: 1.45, corps: 0.8, bas: -1.44 } },
];

export const PAR_ID = Object.fromEntries(FIGURINES.map((f) => [f.id, f])) as Record<IdFigurine, Figurine>;

export type Cote = 1 | -1;
export type Entree = { g: boolean; d: boolean; saut: boolean; frappe: boolean; pouvoir: boolean };
export const ENTREE_VIDE: Entree = { g: false, d: false, saut: false, frappe: false, pouvoir: false };

/** Ce qui rend l'ordinateur plus ou moins fort (multiplie vitesse et frappe) et le fait jouer. */
export type Cerveau = { vitesse: number; frappe: number; penser: (m: Match, p: Joueur, dt: number) => void };

export type Joueur = {
  id: IdFigurine;
  f: Figurine;
  cote: Cote;
  /** Échelle du modèle 3D, hauteur du cou et rayon de la tête, en unités du terrain. */
  taille0: number;
  cou: number;
  rt: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  sol: boolean;
  entree: Entree;
  avant: Entree;
  frappeT: number;
  frappeTouche: boolean;
  jauge: number;
  arme: number;
  sonne: number;
  chatSurTete: number;
  attire: number;
  cibleAttire: number;
  vitesseT: number;
  /** Le sprint du Rat : deux fois plus vite, le ballon collé au pied. */
  sprintT: number;
  /** L'amende du Contrôleur (le ticket sur la tête), le carton rouge de l'Arbitre (hors du terrain), la glace du Père Noël. */
  amende: number;
  exclu: number;
  glaceT: number;
  /** Le bug de la Fée : gauche et droite inversées. */
  bugT: number;
  /** Le tir armé : celui de la figurine, ou celui que la Figurine d'or a copié. */
  armeId: IdFigurine | null;
  grandT: number;
  echelle: number;
  recul: number;
  seisme: boolean;
  flash: number;
  ecraseT: number;
  marche: number;
  joie: number;
  tristesse: number;
  bulle: { mot: string; t: number; vie: number } | null;
  dernierGain: number;
  ia: Cerveau | null;
  buts: number;
  /** Ses buts de la tête (objectif du Rat). */
  tetes: number;
};

export type ModeBallon = null | "galerie" | "fee";
type Point = { x: number; y: number };
export type Ballon = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  mode: ModeBallon;
  leurre: boolean;
  vie: number;
  /** Le dernier qui l'a touché, et comment (pour « contre son camp »). */
  dernier: 0 | 1 | null;
  dernierType: "tete" | "corps" | "frappe" | null;
  /** La galerie : où il ressort ; la fée : sa courbe. */
  cible: number;
  t: number;
  duree: number;
  p0: Point;
  p1: Point;
  p2: Point;
  auteur: 0 | 1;
  /** Depuis combien de temps il est coincé entre les deux joueurs (il saute au-delà de BLOCAGE). */
  coince: number;
  /** Juste après avoir sauté, il passe à travers les joueurs un court instant. */
  libre: number;
};

/** La tour du Roi gobelin, ou le bras du Troll (`troll`) : un mur devant le but. */
export type Tour = { cote: Cote; x: number; t: number; duree: number; l: number; h: number; troll?: boolean };
/** Le colis de la Livreuse : il suit l'adversaire en l'air, puis tombe droit. */
export type Colis = { x: number; y: number; vy: number; pour: 0 | 1; t: number; pose: number };
export type Valise = { x: number; y: number; x0: number; y0: number; cible: number; t: number; duree: number; posee: boolean; pour: 0 | 1; ramasse: boolean };
export type ChatVol = { de: 0 | 1; vers: 0 | 1; t: number; duree: number };
export type Fee = { x: number; y: number; t: number; cote: Cote };
export type EtatMatch = "depart" | "jeu" | "but" | "fin";

export type TypeEvenement =
  | "sifflet"
  | "finMatch"
  | "butEnOr"
  | "but"
  | "pouvoir"
  | "tour"
  | "pierre"
  | "chat"
  | "miaou"
  | "valise"
  | "pose"
  | "billets"
  | "transfert"
  | "seisme"
  | "grizzli"
  | "galerie"
  | "surgit"
  | "fee"
  | "bonneteau"
  | "pschitt"
  | "frappe"
  | "tete"
  | "corps"
  | "rebond"
  | "barre"
  | "elan"
  | "saut"
  | "atterrit"
  | "sprint"
  | "amende"
  | "bug"
  | "grosbras"
  | "colis"
  | "livre"
  | "carton"
  | "retour"
  | "neige"
  | "copie";

/** Un événement du pas : pour le son et les effets à l'écran. `x`, `y` : où il a lieu ; `x2` : la seconde place du transfert ; `tete` : un but de la tête. */
export type Evenement = { type: TypeEvenement; x?: number; y?: number; x2?: number; cote?: Cote; csc?: string | null; force?: number; id?: IdFigurine; tete?: boolean };

export type Match = {
  t: number;
  temps: number;
  etat: EtatMatch;
  etatT: number;
  butEnOr: boolean;
  fini: boolean;
  joueurs: [Joueur, Joueur];
  ballons: Ballon[];
  tour: Tour | null;
  valise: Valise | null;
  chatVol: ChatVol | null;
  fee: Fee | null;
  colis: Colis | null;
  /** Il neige encore tant de secondes (le Père Noël). */
  neige: number;
  /** Les ondes du séisme. */
  anneaux: { x: number; t: number }[];
  secousse: number;
  evenements: Evenement[];
  dernierBut: 0 | 1 | null;
};

const signe = (x: number) => (x > 0 ? 1 : x < 0 ? -1 : 0);
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const hasard = (a: number, b: number) => a + Math.random() * (b - a);

/** Les mesures de jeu d'une figurine : échelle du modèle, cou et tête. */
export function mesures(id: IdFigurine) {
  const f = PAR_ID[id];
  const p = f.proportions;
  const hautCorps = (p.cou - p.bas) * p.corps;
  const taille = f.gabarit / (hautCorps + 2 * p.hr * p.tete);
  return { taille0: taille, cou: hautCorps * taille, rt: p.hr * p.tete * taille * 0.95 };
}

const departX = (cote: Cote) => (cote > 0 ? 4.6 : TERRAIN.L - 4.6);

function creerJoueur(id: IdFigurine, cote: Cote): Joueur {
  return {
    id,
    f: PAR_ID[id],
    cote,
    ...mesures(id),
    x: departX(cote),
    y: 0,
    vx: 0,
    vy: 0,
    sol: true,
    entree: { ...ENTREE_VIDE },
    avant: { ...ENTREE_VIDE },
    frappeT: 0,
    frappeTouche: false,
    jauge: 0,
    arme: 0,
    sonne: 0,
    chatSurTete: 0,
    attire: 0,
    cibleAttire: 0,
    vitesseT: 0,
    sprintT: 0,
    amende: 0,
    exclu: 0,
    glaceT: 0,
    bugT: 0,
    armeId: null,
    grandT: 0,
    echelle: 1,
    recul: 0,
    seisme: false,
    flash: 0,
    ecraseT: 0,
    marche: 0,
    joie: 0,
    tristesse: 0,
    bulle: null,
    dernierGain: -1,
    ia: null,
    buts: 0,
    tetes: 0,
  };
}

/** Les cercles du corps : la grosse tête et le buste. */
export function cercles(p: Joueur) {
  const e = p.echelle;
  return [
    { x: p.x, y: p.y + (p.cou + p.rt) * e, r: p.rt * e, tete: true },
    { x: p.x, y: p.y + p.cou * 0.5 * e, r: Math.max(0.3, p.cou * 0.5) * e, tete: false },
  ];
}

/** Le pied qui frappe, pendant le geste ; null le reste du temps. */
export function pied(p: Joueur) {
  const ph = 1 - p.frappeT / R.dureeFrappe;
  if (p.frappeT <= 0 || ph < 0.08 || ph > 0.75) return null;
  const a = Math.sin(Math.min(1, ph / 0.55) * Math.PI * 0.5);
  const e = p.echelle;
  return { x: p.x + p.cote * (0.2 + 0.6 * a) * e, y: p.y + (0.25 + 0.55 * a) * e, r: 0.42 * e };
}

const ORIGINE: Point = { x: 0, y: 0 };
export function nouveauBallon(x: number, y: number, vx: number, vy: number): Ballon {
  return { x, y, vx, vy, r: R.rayonBallon, rot: 0, mode: null, leurre: false, vie: 0, dernier: null, dernierType: null, cible: 0, t: 0, duree: 1, p0: ORIGINE, p1: ORIGINE, p2: ORIGINE, auteur: 0, coince: 0, libre: 0 };
}

/** Un match : le premier joueur défend le but de gauche, le second celui de droite. */
export function creerMatch(idA: IdFigurine, idB: IdFigurine, options: { duree?: number } = {}): Match {
  return {
    t: 0,
    temps: options.duree ?? R.duree,
    etat: "depart",
    etatT: 1.6,
    butEnOr: false,
    fini: false,
    joueurs: [creerJoueur(idA, 1), creerJoueur(idB, -1)],
    ballons: [nouveauBallon(TERRAIN.L / 2, 5.5, 0, 0)],
    tour: null,
    valise: null,
    chatVol: null,
    fee: null,
    colis: null,
    neige: 0,
    anneaux: [],
    secousse: 0,
    evenements: [],
    dernierBut: null,
  };
}

/** Remet tout le monde en place après un but ; le ballon part un peu vers celui qui l'a encaissé. */
export function engagement(m: Match, vers: number) {
  for (const p of m.joueurs) {
    p.x = departX(p.cote);
    p.y = 0;
    p.vx = p.vy = 0;
    p.sol = true;
    p.frappeT = 0;
    p.sonne = 0;
    p.amende = 0;
    p.sprintT = 0;
    p.glaceT = 0;
    p.bugT = 0;
    p.exclu = 0;
    p.chatSurTete = 0;
    p.attire = 0;
    p.arme = 0;
    p.recul = 0;
    p.seisme = false;
    p.joie = p.tristesse = 0;
  }
  m.ballons = [nouveauBallon(TERRAIN.L / 2, 5.2, vers * 0.8, 0)];
  m.tour = null;
  m.valise = null;
  m.chatVol = null;
  m.fee = null;
  m.colis = null;
  m.neige = 0;
}

const evt = (m: Match, e: Evenement) => m.evenements.push(e);
const indice = (m: Match, p: Joueur): 0 | 1 => (m.joueurs[0] === p ? 0 : 1);
export const adversaire = (m: Match, p: Joueur) => (m.joueurs[0] === p ? m.joueurs[1] : m.joueurs[0]);
/** Le but que p défend, et celui qu'il vise. */
export const butDe = (p: Joueur) => (p.cote > 0 ? 0 : TERRAIN.L);
const butVise = (p: Joueur) => (p.cote > 0 ? TERRAIN.L : 0);
const vrai = (m: Match) => m.ballons.find((b) => !b.leurre)!;

// --- Les pouvoirs ------------------------------------------------------------------------------

function pouvoir(m: Match, p: Joueur): boolean {
  if (p.jauge < 1 || p.sonne > 0 || m.etat !== "jeu") return false;
  p.jauge = 0;
  p.flash = 1;
  const o = adversaire(m, p);
  const b = vrai(m);
  evt(m, { type: "pouvoir", id: p.id, x: p.x });
  if (p.f.phrase) p.bulle = { mot: p.f.phrase, t: 0, vie: 2.2 };
  let id = p.id;
  // La Figurine d'or copie le pouvoir de l'adversaire (contre une autre Figurine d'or : un pouvoir de départ au hasard).
  if (id === "dore") {
    id = o.id === "dore" ? IDS_DE_BASE[Math.floor(Math.random() * IDS_DE_BASE.length)] : o.id;
    evt(m, { type: "copie", x: p.x, y: p.cou * 2 + 1.8, id });
  }
  if (PAR_ID[id].tir) {
    const tete = cercles(p)[0];
    const d = Math.min(Math.hypot(b.x - p.x, b.y - 0.6), Math.hypot(b.x - tete.x, b.y - tete.y));
    p.armeId = id;
    if (d < 2.9) tirSpecial(m, p, b);
    else p.arme = R.arme;
    return true;
  }
  switch (id) {
    case "gobelin":
      m.tour = { cote: p.cote, x: p.cote > 0 ? 0.62 : TERRAIN.L - 0.62, t: 0, duree: 6, l: 1.05, h: 4.1 };
      evt(m, { type: "tour" });
      break;
    case "chat":
      m.chatVol = { de: indice(m, p), vers: indice(m, o), t: 0, duree: 0.65 };
      evt(m, { type: "chat" });
      break;
    case "parrain": {
      const cible = borne(butDe(o) + o.cote * 9, 2, TERRAIN.L - 2);
      const y = p.y + p.cou * 2;
      m.valise = { x: p.x, y, x0: p.x, y0: y, cible, t: 0, duree: 0.75, posee: false, pour: indice(m, o), ramasse: false };
      evt(m, { type: "valise" });
      break;
    }
    case "coureur": {
      const x = p.x;
      p.x = o.x;
      o.x = x;
      p.vx = o.vx = 0;
      o.flash = 1;
      p.vitesseT = 3.2;
      evt(m, { type: "transfert", x: p.x, x2: o.x, y: p.cou * 2 + 1.8 });
      break;
    }
    case "gorille":
      if (p.sol) {
        p.vy = 13.5;
        p.sol = false;
      } else p.vy = -22;
      p.seisme = true;
      evt(m, { type: "saut" });
      break;
    case "ours":
      p.grandT = 6;
      evt(m, { type: "grizzli" });
      break;
    case "rat":
      p.sprintT = 3;
      p.vitesseT = 3;
      evt(m, { type: "sprint", x: p.x });
      break;
    case "controleur":
      o.sonne = 2;
      o.amende = 2;
      o.jauge = 0;
      o.flash = 1;
      evt(m, { type: "amende", x: o.x, y: o.cou * 2 + 1.8 });
      break;
    case "troll":
      m.tour = { cote: p.cote, x: p.cote > 0 ? 0.55 : TERRAIN.L - 0.55, t: 0, duree: 4, l: 1.2, h: TERRAIN.BUT + 0.35, troll: true };
      evt(m, { type: "grosbras" });
      break;
    case "livreur":
      m.colis = { x: o.x, y: 11, vy: 0, pour: indice(m, o), t: 0, pose: 0 };
      evt(m, { type: "colis" });
      break;
    case "arbitre":
      if (o.exclu <= 0) evt(m, { type: "carton", x: o.x, y: o.cou * 2 + 1.8 });
      o.exclu = 3;
      o.y = -40;
      o.vx = o.vy = 0;
      o.frappeT = 0;
      o.arme = 0;
      break;
    case "fee":
      o.bugT = 4;
      o.flash = 1;
      evt(m, { type: "bug", x: o.x, y: o.cou * 2 + 1.8 });
      break;
    case "pere-noel":
      o.glaceT = 5;
      m.neige = 5;
      evt(m, { type: "neige" });
      break;
  }
  return true;
}

function tirSpecial(m: Match, p: Joueur, b: Ballon) {
  p.arme = 0;
  const vise = butVise(p);
  const id = p.armeId ?? p.id;
  if (id === "nain") {
    evt(m, { type: "galerie", x: b.x });
    b.mode = "galerie";
    b.vx = p.cote * 13;
    b.vy = 0;
    b.y = -0.6;
    b.cible = vise - p.cote * 1.8;
    b.auteur = indice(m, p);
  } else if (id === "randonneur") {
    const p2 = { x: vise + p.cote * 0.15, y: TERRAIN.BUT - 0.55 };
    const p0 = { x: b.x, y: Math.max(b.y, 0.4) };
    const d = Math.abs(p2.x - p0.x);
    b.mode = "fee";
    b.t = 0;
    b.p0 = p0;
    b.p2 = p2;
    b.p1 = { x: (p0.x + p2.x) / 2, y: Math.max(p0.y, p2.y) + 1.6 + d * 0.18 };
    b.duree = borne(d / 17, 0.45, 1.05);
    b.auteur = indice(m, p);
    m.fee = { x: b.x - p.cote * 0.5, y: b.y + 0.7, t: 0, cote: p.cote };
    evt(m, { type: "fee" });
  } else if (id === "durag") {
    const v = [
      [17.5, 5.5],
      [13, 11.5],
      [20, 2.4],
    ].sort(() => Math.random() - 0.5);
    b.vx = p.cote * v[0][0];
    b.vy = v[0][1];
    b.mode = null;
    for (let i = 1; i < 3; i++) {
      const l = nouveauBallon(b.x, b.y, p.cote * v[i][0], v[i][1]);
      l.leurre = true;
      l.vie = 2.4;
      m.ballons.push(l);
    }
    evt(m, { type: "bonneteau", x: b.x, y: b.y });
  }
}

// --- Le ballon touche un joueur ------------------------------------------------------------

function toucher(m: Match, p: Joueur, b: Ballon, comment: "tete" | "corps" | "frappe") {
  if (b.leurre) {
    b.vie = 0;
    return;
  }
  b.dernier = indice(m, p);
  b.dernierType = comment;
  if (p.arme > 0) tirSpecial(m, p, b);
}

type Cercle = { x: number; y: number; r: number; tete: boolean };

function rebondCercle(m: Match, p: Joueur, b: Ballon, c: Cercle, e: number) {
  const dx = b.x - c.x;
  const dy = b.y - c.y;
  const d = Math.hypot(dx, dy);
  const min = b.r + c.r;
  if (d >= min || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  b.x = c.x + nx * min;
  b.y = c.y + ny * min;
  // Un joueur qui recule vers son but ne pousse presque pas le ballon (sinon trop de buts contre son camp).
  const recule = !c.tete && p.vx * p.cote < 0;
  const vpx = recule ? p.vx * (p.sol ? 0.3 : 0) : p.vx;
  const vpy = p.vy;
  const rx = b.vx - vpx;
  const ry = b.vy - vpy;
  const vn = rx * nx + ry * ny;
  if (vn < 0) {
    b.vx = vpx + rx - (1 + e) * vn * nx;
    b.vy = vpy + ry - (1 + e) * vn * ny;
    if (c.tete && ny > 0.3) b.vy = Math.max(b.vy, 4.5); // une tête relance toujours un peu vers le haut
    if (-vn > 2 && m.t - p.dernierGain > 0.4) {
      p.dernierGain = m.t;
      p.jauge = Math.min(1, p.jauge + (c.tete ? R.jaugeParTete : 0.01));
      evt(m, { type: c.tete ? "tete" : "corps", force: -vn });
    }
    toucher(m, p, b, c.tete ? "tete" : "corps");
  }
  return true;
}

function frapper(m: Match, p: Joueur, b: Ballon) {
  const fort = R.frappe * p.f.f * (p.grandT > 0 ? 1.15 : 1) * (p.ia ? p.ia.frappe : 1);
  const bas = b.y - p.y < 1.0;
  b.vx = p.cote * fort * hasard(0.92, 1.04) + p.vx * 0.3;
  b.vy = bas ? hasard(6.5, 8.5) : hasard(2.5, 4.5);
  if (!p.sol) b.vy -= 1.5;
  p.frappeTouche = true;
  p.sprintT = 0;
  if (m.t - p.dernierGain > 0.3) {
    p.dernierGain = m.t;
    p.jauge = Math.min(1, p.jauge + R.jaugeParFrappe);
  }
  evt(m, { type: "frappe", x: b.x, y: b.y });
  toucher(m, p, b, "frappe");
}

// --- Un pas de simulation --------------------------------------------------------------------

function pasJoueur(m: Match, p: Joueur, dt: number) {
  const e = p.entree;
  const av = p.avant;
  p.flash = Math.max(0, p.flash - dt * 3);
  p.ecraseT = Math.max(0, p.ecraseT - dt);
  p.vitesseT = Math.max(0, p.vitesseT - dt);
  p.arme = Math.max(0, p.arme - dt);
  p.chatSurTete = Math.max(0, p.chatSurTete - dt);
  p.sprintT = Math.max(0, p.sprintT - dt);
  p.amende = Math.max(0, p.amende - dt);
  p.glaceT = Math.max(0, p.glaceT - dt);
  p.bugT = Math.max(0, p.bugT - dt);
  // Carton rouge : hors du terrain, puis retour devant son but.
  if (p.exclu > 0) {
    p.exclu -= dt;
    p.avant = { ...e };
    if (p.exclu <= 0) {
      p.exclu = 0;
      p.x = p.cote > 0 ? 3 : TERRAIN.L - 3;
      p.y = 0;
      p.vy = 0;
      p.sol = true;
      evt(m, { type: "retour", x: p.x });
    }
    return;
  }
  if (p.bulle) {
    p.bulle.t += dt;
    if (p.bulle.t > p.bulle.vie) p.bulle = null;
  }
  if (p.grandT > 0) p.grandT -= dt;
  p.echelle += ((p.grandT > 0 ? 1.6 : 1) - p.echelle) * Math.min(1, dt * 8);
  if (m.etat === "jeu") p.jauge = Math.min(1, p.jauge + dt * R.jaugeParSeconde);

  let dir = (e.d ? 1 : 0) - (e.g ? 1 : 0);
  if (p.bugT > 0) dir = -dir;
  let peutAgir = m.etat === "jeu";
  if (p.sonne > 0) {
    p.sonne -= dt;
    dir = 0;
    peutAgir = false;
  }
  if (p.attire > 0) {
    p.attire -= dt;
    peutAgir = false;
    const v = m.valise;
    dir = Math.abs(p.cibleAttire - p.x) > 0.3 ? signe(p.cibleAttire - p.x) : 0;
    if (v && v.posee && dir === 0) {
      v.ramasse = true;
      p.attire = Math.min(p.attire, 0.6);
    }
    if (p.attire <= 0 && m.valise) {
      evt(m, { type: "billets", x: m.valise.x });
      m.valise = null;
    }
  }
  if (m.etat !== "jeu") dir = 0;

  const vit = R.vitesse * p.f.v * (p.sprintT > 0 ? 2 : p.vitesseT > 0 ? 1.5 : 1) * (p.glaceT > 0 ? 0.9 : 1) * (p.grandT > 0 ? 0.85 : 1) * (p.ia ? p.ia.vitesse : 1);
  const cible = dir * vit + p.recul;
  p.recul *= Math.pow(0.02, dt);
  // Sur la glace du Père Noël, on glisse : on accélère et on freine à peine.
  p.vx += (cible - p.vx) * Math.min(1, dt * (p.glaceT > 0 && p.sol ? 1.4 : p.sol ? 22 : 9));
  if (peutAgir && e.saut && !av.saut && p.sol) {
    p.vy = R.saut * p.f.s * (p.grandT > 0 ? 0.92 : 1);
    p.sol = false;
    evt(m, { type: "saut" });
  }
  if (peutAgir && e.frappe && !av.frappe && p.frappeT <= 0) {
    p.frappeT = R.dureeFrappe;
    p.frappeTouche = false;
    evt(m, { type: "elan" });
  }
  if (peutAgir && e.pouvoir && !av.pouvoir) pouvoir(m, p);
  p.avant = { ...e };
  p.frappeT = Math.max(0, p.frappeT - dt);

  p.vy += R.gravite * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (p.y <= 0) {
    if (!p.sol && p.vy < -6) {
      p.ecraseT = 0.16;
      evt(m, { type: "atterrit" });
    }
    p.y = 0;
    p.vy = 0;
    p.sol = true;
    if (p.seisme) seisme(m, p);
  } else if (p.y > 0.02) p.sol = false;
  const marge = 0.5 * p.echelle;
  p.x = borne(p.x, marge, TERRAIN.L - marge);
  if (p.sol && Math.abs(p.vx) > 0.4) p.marche += Math.abs(p.vx) * dt * 2.3;
}

function seisme(m: Match, p: Joueur) {
  p.seisme = false;
  m.secousse = 0.5;
  m.anneaux.push({ x: p.x, t: 0 });
  evt(m, { type: "seisme", x: p.x });
  const o = adversaire(m, p);
  if (Math.abs(o.x - p.x) < 10 && o.y < 1) {
    o.vy = 9;
    o.sol = false;
    o.recul = (signe(o.x - p.x) || -o.cote) * 9;
    o.sonne = 1.5;
  }
  for (const b of m.ballons)
    if (b.y < 3 && Math.abs(b.x - p.x) < 10 && !b.mode) {
      b.vy = 10.5;
      b.vx += p.cote * 4.5;
    }
}

function separer(m: Match) {
  const [a, b] = m.joueurs;
  if (a.exclu > 0 || b.exclu > 0) return;
  for (const ca of cercles(a))
    for (const cb of cercles(b)) {
      const dx = cb.x - ca.x;
      const dy = cb.y - ca.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const min = ca.r + cb.r;
      if (d >= min) continue;
      const nx = dx / d;
      const ny = dy / d;
      const k = (min - d) / 2;
      a.x -= nx * k;
      b.x += nx * k;
      if (ny > 0.55 && b.vy <= 0) {
        // b tient sur la tête de a
        b.y += ny * k * 2;
        b.vy = 0;
        b.sol = true;
      } else if (ny < -0.55 && a.vy <= 0) {
        a.y -= ny * k * 2;
        a.vy = 0;
        a.sol = true;
      }
    }
}

/** Avance un ballon ; false : il disparaît (un leurre éteint, ou un leurre entré dans le but). */
/** Au-delà de ce temps coincé entre les deux joueurs (en secondes), le ballon saute. */
export const BLOCAGE = 0.15;

function pasBallon(m: Match, b: Ballon, dt: number): boolean {
  if (b.leurre) {
    b.vie -= dt;
    if (b.vie <= 0) return false;
  }
  if (b.mode === "galerie") {
    b.x += b.vx * dt;
    if ((b.cible - b.x) * signe(b.vx) <= 0) {
      b.mode = null;
      b.y = 0.45;
      b.vx = signe(b.vx) * 7.5;
      b.vy = 7;
      evt(m, { type: "surgit", x: b.x });
    }
    return true;
  }
  if (b.mode === "fee") {
    b.t += dt / b.duree;
    const t = Math.min(1, b.t);
    const u = 1 - t;
    const nx = u * u * b.p0.x + 2 * u * t * b.p1.x + t * t * b.p2.x;
    const ny = u * u * b.p0.y + 2 * u * t * b.p1.y + t * t * b.p2.y;
    b.vx = (nx - b.x) / dt;
    b.vy = (ny - b.y) / dt;
    b.x = nx;
    b.y = ny;
    b.rot += 0.5;
    const o = m.joueurs[1 - b.auteur];
    const tete = cercles(o)[0];
    if (o.exclu <= 0 && Math.hypot(b.x - tete.x, b.y - tete.y) < b.r + tete.r) {
      b.mode = null;
      rebondCercle(m, o, b, tete, R.rebondTete);
      return true;
    }
    if (t >= 1) {
      b.mode = null;
      b.vx = signe(b.p2.x - b.p0.x) * 11;
      b.vy = -2;
    }
    return true;
  }
  b.vy += R.graviteBallon * dt;
  b.vx *= Math.pow(0.985, dt * 60 * 0.1);
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.rot += (b.vx * dt) / b.r;
  // Sol, plafond, murs du fond des cages.
  if (b.y < b.r) {
    b.y = b.r;
    if (b.vy < 0) {
      if (b.vy < -3) evt(m, { type: "rebond", force: -b.vy });
      b.vy = -b.vy * R.rebondSol;
      if (b.vy < 1.4) b.vy = 0;
      b.vx *= 0.93;
    }
    if (b.vy === 0) b.vx *= Math.pow(0.35, dt);
  }
  if (b.y > TERRAIN.PLAFOND - b.r) {
    b.y = TERRAIN.PLAFOND - b.r;
    b.vy = -Math.abs(b.vy) * 0.8;
  }
  if (b.x < -TERRAIN.PROF + b.r) {
    b.x = -TERRAIN.PROF + b.r;
    b.vx = Math.abs(b.vx) * 0.5;
  }
  if (b.x > TERRAIN.L + TERRAIN.PROF - b.r) {
    b.x = TERRAIN.L + TERRAIN.PROF - b.r;
    b.vx = -Math.abs(b.vx) * 0.5;
  }
  // Le toit des cages et la barre.
  for (const [a, c] of [
    [-TERRAIN.PROF, 0],
    [TERRAIN.L, TERRAIN.L + TERRAIN.PROF],
  ]) {
    const px = borne(b.x, a, c);
    const py = TERRAIN.BUT;
    const dx = b.x - px;
    const dy = b.y - py;
    const d = Math.hypot(dx, dy);
    const min = b.r + 0.07;
    if (d < min && d > 0) {
      const nx = dx / d;
      const ny = dy / d;
      b.x = px + nx * min;
      b.y = py + ny * min;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        b.vx -= 1.6 * vn * nx;
        b.vy -= 1.6 * vn * ny;
        if (-vn > 3) evt(m, { type: "barre" });
      }
      // Posé sur le toit d'une cage, il roule vers le terrain : il n'y reste jamais (sinon personne ne peut l'atteindre).
      if (ny > 0.6) b.vx += (a < 0 ? 1 : -1) * R.toitPente * dt;
    }
  }
  // La tour du Roi gobelin.
  const tr = m.tour;
  if (tr && tr.t > 0.3) {
    const h = tr.h * Math.min(1, tr.t / 0.4);
    const px = borne(b.x, tr.x - tr.l / 2, tr.x + tr.l / 2);
    const py = borne(b.y, 0, h);
    const dx = b.x - px;
    const dy = b.y - py;
    const d = Math.hypot(dx, dy);
    if (d < b.r) {
      const nx = d ? dx / d : signe(b.x - tr.x) || 1;
      const ny = d ? dy / d : 0;
      b.x = px + nx * b.r;
      b.y = py + ny * b.r;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        b.vx -= 1.7 * vn * nx;
        b.vy -= 1.7 * vn * ny;
        evt(m, { type: "pierre", x: b.x, y: b.y });
      }
    }
  }
  // Le sprint du Rat : le ballon reste collé à son pied tant qu'il en est plus près que l'adversaire.
  for (const p of m.joueurs)
    if (p.sprintT > 0 && !b.leurre && m.etat === "jeu") {
      const o = adversaire(m, p);
      const x = p.x + p.cote * 0.75 * p.echelle;
      if (Math.abs(b.x - x) < 1.3 && b.y < 1.4 && Math.abs(b.x - p.x) < Math.abs(b.x - o.x)) {
        const k = Math.min(1, dt * 16);
        b.x += (x - b.x) * k;
        b.y += (b.r - b.y) * k;
        b.vx = p.vx;
        b.vy = 0;
      }
    }
  // Les joueurs : tête, buste, pied.
  let touches = 0;
  b.libre = Math.max(0, b.libre - dt);
  for (const p of m.joueurs) {
    if (b.libre > 0) break;
    if (p.exclu > 0) continue;
    const pd = pied(p);
    if (pd && !p.frappeTouche && Math.hypot(b.x - pd.x, b.y - pd.y) < b.r + pd.r) {
      if (b.leurre) b.vie = 0;
      else frapper(m, p, b);
      continue;
    }
    let touche = false;
    for (const c of cercles(p)) if (rebondCercle(m, p, b, c, c.tete ? R.rebondTete : R.rebondCorps)) touche = true;
    if (touche) touches++;
  }
  // Coincé entre les deux joueurs : il ne reste jamais là, il saute par-dessus les têtes.
  const [ja, jb] = m.joueurs;
  if (touches === 2 && !b.leurre && (b.x - ja.x) * (b.x - jb.x) <= 0) b.coince += dt;
  else b.coince = Math.max(0, b.coince - dt * 2);
  if (b.coince > BLOCAGE) {
    // Les deux joueurs reculent d'un pas, le ballon file en l'air entre eux.
    b.coince = 0;
    b.libre = 0.3;
    b.y += 0.15;
    b.vy = hasard(10.5, 11.5);
    b.vx = hasard(-1.5, 1.5);
    b.dernier = null;
    for (const p of m.joueurs) p.recul = (signe(p.x - b.x) || -p.cote) * 6;
    evt(m, { type: "rebond", force: 6, x: b.x, y: b.y });
  }
  const v = Math.hypot(b.vx, b.vy);
  if (v > R.vitesseMaxBallon) {
    b.vx *= R.vitesseMaxBallon / v;
    b.vy *= R.vitesseMaxBallon / v;
  }
  // But ?
  if (b.y < TERRAIN.BUT - 0.05) {
    if (b.x + b.r < 0) return but(m, b, m.joueurs[1]);
    if (b.x - b.r > TERRAIN.L) return but(m, b, m.joueurs[0]);
  }
  return true;
}

function but(m: Match, b: Ballon, buteur: Joueur): boolean {
  if (b.leurre) {
    evt(m, { type: "pschitt", x: b.x, y: b.y });
    return false;
  }
  if (m.etat !== "jeu") return true;
  buteur.buts++;
  m.etat = "but";
  m.etatT = R.pauseBut;
  m.dernierBut = indice(m, buteur);
  buteur.joie = 1;
  adversaire(m, buteur).tristesse = 1;
  const contre = b.dernier !== null && m.joueurs[b.dernier] !== buteur;
  const tete = b.dernier !== null && !contre && b.dernierType === "tete";
  if (tete) buteur.tetes++;
  evt(m, { type: "but", cote: buteur.cote, csc: contre ? b.dernierType : null, tete, x: b.x, y: b.y });
  m.ballons = m.ballons.filter((x) => !x.leurre);
  return true;
}

/** Avance le match de `dt` secondes (un pas : `PAS`). Les événements s'ajoutent à `m.evenements`, que l'appelant vide. */
export function pas(m: Match, dt: number) {
  m.t += dt;
  m.secousse = Math.max(0, m.secousse - dt);
  if (m.etat === "depart") {
    m.etatT -= dt;
    if (m.etatT <= 0) {
      m.etat = "jeu";
      evt(m, { type: "sifflet" });
    }
  } else if (m.etat === "jeu") {
    m.temps -= dt;
    if (m.temps <= 0 && !m.butEnOr) {
      m.temps = 0;
      const [a, b] = m.joueurs;
      if (a.buts === b.buts) {
        m.butEnOr = true;
        evt(m, { type: "butEnOr" });
      } else {
        m.etat = "fin";
        m.fini = true;
        evt(m, { type: "finMatch" });
      }
    }
  } else if (m.etat === "but") {
    m.etatT -= dt;
    if (m.etatT <= 0) {
      if (m.butEnOr) {
        m.etat = "fin";
        m.fini = true;
        evt(m, { type: "finMatch" });
      } else {
        engagement(m, -m.joueurs[m.dernierBut ?? 0].cote);
        m.etat = "depart";
        m.etatT = 1.1;
      }
    }
  }
  for (const p of m.joueurs) {
    if (p.ia && m.etat !== "fin") p.ia.penser(m, p, dt);
    pasJoueur(m, p, dt);
  }
  separer(m);
  if (m.etat === "jeu" || m.etat === "but") m.ballons = m.ballons.filter((b) => pasBallon(m, b, dt));
  if (!m.ballons.some((b) => !b.leurre)) m.ballons.push(nouveauBallon(TERRAIN.L / 2, 5.2, 0, 0));
  // Effets des pouvoirs.
  if (m.tour) {
    m.tour.t += dt;
    if (m.tour.t > m.tour.duree) m.tour = null;
  }
  if (m.chatVol) {
    const c = m.chatVol;
    c.t += dt;
    if (c.t >= c.duree) {
      const vers = m.joueurs[c.vers];
      vers.sonne = 3;
      vers.chatSurTete = 3;
      m.chatVol = null;
      evt(m, { type: "miaou" });
    }
  }
  if (m.valise && !m.valise.posee) {
    const v = m.valise;
    v.t += dt;
    const t = Math.min(1, v.t / v.duree);
    v.x = v.x0 + (v.cible - v.x0) * t;
    v.y = v.y0 * (1 - t) + 0.35 * t + Math.sin(t * Math.PI) * 3;
    if (t >= 1) {
      v.posee = true;
      const pour = m.joueurs[v.pour];
      pour.attire = 3.4;
      pour.cibleAttire = v.cible;
      evt(m, { type: "pose", x: v.x });
    }
  }
  if (m.fee) {
    m.fee.t += dt;
    if (m.fee.t > 0.6) m.fee = null;
  }
  m.neige = Math.max(0, m.neige - dt);
  if (m.colis) pasColis(m, m.colis, dt);
  for (const a of m.anneaux) a.t += dt;
  m.anneaux = m.anneaux.filter((a) => a.t < 0.8);
  for (const p of m.joueurs) {
    p.joie = Math.max(0, p.joie - dt * 0.3);
    p.tristesse = Math.max(0, p.tristesse - dt * 0.3);
  }
}

/** Le colis de la Livreuse : il suit l'adversaire tant qu'il est haut, puis tombe droit ; sur la tête, sonné 2 secondes. */
function pasColis(m: Match, c: Colis, dt: number) {
  c.t += dt;
  if (c.pose > 0) {
    c.pose -= dt;
    if (c.pose <= 0) m.colis = null;
    return;
  }
  const o = m.joueurs[c.pour];
  const h = cercles(o)[0];
  if (o.exclu <= 0 && c.y > h.y + h.r + 1.6) c.x += (o.x - c.x) * Math.min(1, dt * 10);
  c.vy -= 30 * dt;
  c.y += c.vy * dt;
  if (o.exclu <= 0 && c.vy < 0 && Math.abs(c.x - o.x) < 0.9 && c.y - 0.4 < h.y + h.r && c.y > h.y - h.r) {
    o.sonne = 2;
    o.ecraseT = 0.16;
    o.flash = 1;
    m.secousse = 0.25;
    evt(m, { type: "livre", x: c.x, y: h.y + h.r });
    c.y = h.y + h.r + 0.4;
    c.vy = 6;
    c.x += o.cote * 0.6;
  }
  if (c.y < 0.4) {
    c.y = 0.4;
    c.vy = 0;
    c.pose = 0.8;
  }
}

// --- L'ordinateur ------------------------------------------------------------------------------

/** L'ordinateur, de 0 (débutant) à 1 (redoutable) : temps de réaction, précision, envie de sauter, de frapper et de lancer son pouvoir. */
export function creerIA(niveau: number): Cerveau {
  let attente = 0;
  let pouvoirDans = hasard(0.8, 2.5);
  let choix: Ballon | null = null;
  return {
    vitesse: 0.72 + 0.3 * niveau,
    frappe: 0.82 + 0.22 * niveau,
    penser(m, p, dt) {
      const e = p.entree;
      attente -= dt;
      if (attente > 0) return;
      attente = 0.3 - 0.2 * niveau + hasard(0, 0.05);
      e.saut = e.frappe = e.pouvoir = false;
      if (m.etat !== "jeu") {
        e.g = e.d = false;
        return;
      }
      // Un débutant a des absences : il reste planté un instant.
      if (Math.random() < (1 - niveau) * 0.22) {
        e.g = e.d = false;
        attente = 0.35;
        return;
      }
      const s = p.cote;
      const mien = butDe(p);
      const o = adversaire(m, p);
      // Avec le bonneteau, il devine un des trois ballons.
      if (!choix || !m.ballons.includes(choix)) choix = m.ballons[Math.floor(Math.random() * m.ballons.length)];
      const b = choix.mode === "galerie" ? { x: choix.cible, y: 0.5, vx: 0, vy: 0 } : choix;
      const erreur = (1 - niveau) * 0.9;
      const px = b.x + b.vx * (0.18 + 0.1 * niveau) + hasard(-erreur, erreur);
      const derriere = (b.x - p.x) * s < -0.3;
      let cible: number;
      let attendre = false;
      if (derriere) {
        cible = b.x - s * 1.3;
        // Pour revenir derrière le ballon sans le pousser dans son propre but, il saute par-dessus ; au sol, il attend.
        if (b.y < 1.8 && Math.abs(b.x - p.x) < 2.6 && p.sol) {
          attendre = true;
          if (Math.random() < 0.35 + 0.6 * niveau) e.saut = true;
        }
      } else if ((b.x - mien) * s < TERRAIN.L * 0.58 || Math.abs(b.x - p.x) < 4) cible = px - s * (0.55 + (1 - niveau) * 0.3);
      else cible = mien + s * (3 + 2 * niveau) * 0.7 + (px - s * 3) * 0.3;
      // Sur un tir qui arrive, il recule entre le ballon et son but.
      if (b.vx * s < -6 && (b.x - mien) * s < 8 && (p.x - mien) * s > 2.6) cible = mien + s * 2.4;
      cible = borne(cible, 0.6, TERRAIN.L - 0.6);
      // L'adversaire lui barre le chemin : il saute par-dessus au lieu de pousser sans fin.
      const versO = o.x - p.x;
      if (p.sol && !attendre && Math.abs(versO) < 1.8 && signe(versO) === signe(cible - p.x) && Math.abs(cible - p.x) > Math.abs(versO) && Math.random() < 0.5 + 0.4 * niveau) e.saut = true;
      e.d = !attendre && cible - p.x > 0.25;
      e.g = !attendre && cible - p.x < -0.25;
      const dx = (b.x - p.x) * s;
      if (dx > -0.2 && dx < 1.8 && b.y < 1.7 && Math.random() < 0.45 + 0.5 * niveau) e.frappe = true;
      const haut = b.y > (p.cou + p.rt) * p.echelle + 0.4 && b.y < 5;
      if (haut && Math.abs(b.x - p.x) < 1.8 && Math.random() < 0.25 + 0.4 * niveau) e.saut = true;
      if (b.vx * s < -5 && b.y > 2 && b.y < 4.2 && Math.abs(b.x - p.x) < 2.6 && Math.random() < 0.3 + 0.5 * niveau) e.saut = true;
      // Les pouvoirs, quand la jauge est pleine et le moment bon.
      if (p.jauge >= 1) {
        pouvoirDans -= 0.2;
        const proche = Math.hypot(b.x - p.x, b.y - 1) < 2.6 && dx > -0.3;
        const danger = b.vx * s < -3 && (b.x - mien) * s < 9;
        // La Figurine d'or joue le pouvoir qu'elle va copier.
        const id = p.id === "dore" && o.id !== "dore" ? o.id : p.id;
        const ok = PAR_ID[id].tir
          ? proche
          : id === "gobelin" || id === "troll"
            ? danger
            : id === "ours"
              ? (b.x - mien) * s < 9
              : id === "coureur"
                ? (o.x - butDe(o)) * o.cote > 4
                : id === "rat"
                  ? proche
                  : true;
        if (pouvoirDans <= 0 && ok) {
          e.pouvoir = true;
          pouvoirDans = hasard(0.8, 2.5) * (1.4 - niveau);
        }
      }
    },
  };
}

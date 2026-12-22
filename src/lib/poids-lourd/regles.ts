/**
 * Les règles du Poids lourd (docs/design/poids-lourd/README.md), sans dessin ni navigateur : la physique du ring, la charge,
 * la prise, les cordes, le ring qui rétrécit, les objets du public et l'ordinateur. Le solo les fait tourner dans la page,
 * un combat à distance sur notre serveur (src/server/salons/poids-lourd/).
 * Repère : x vers la droite, z vers la caméra, y vers le haut ; le tapis est à y = 0, le sol de la salle à y = SOL.
 */

export type IdLutteur = "nain" | "gobelin" | "chat" | "parrain" | "randonneur" | "coureur" | "gorille" | "ours" | "durag";
export type TypeObjet = "chaise" | "banane" | "poulet";
/** Ce que fait un lutteur : libre, il arme sa charge, il fonce, il se reprend, il est sonné, il glisse, il porte, il est porté, il tombe, il est sorti. */
export type EtatLutteur = "libre" | "arme" | "ruee" | "recup" | "sonne" | "glisse" | "porte" | "leve" | "chute" | "dehors";
export type Fiche = { nom: string; kg: number; r: number; prise: number; taille: number };
/** Les commandes d'un lutteur : une direction (longueur 0 à 1), charger (tenir puis lâcher), saisir. */
export type Entree = { x: number; z: number; frappe: boolean; saisir: boolean };
export type Tuile = { i: number; j: number; x: number; z: number; anneau: number; alerte: number; tombe: number; retard: number };
export type Objet = {
  n: number;
  type: TypeObjet;
  de: Lutteur | null;
  vol: number;
  t: number;
  x: number;
  y: number;
  z: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  pose: boolean;
  fin: boolean;
  r: number;
};
type Cerveau = {
  t: number;
  cible: Lutteur | null;
  tc: number;
  voulu: number;
  agressif: number;
  prise: number;
  pause: number;
  esquive: number;
  ex: number;
  ez: number;
  vu: Lutteur | null;
  finVu: number;
  err: number | null;
};
export type Lutteur = {
  id: IdLutteur;
  k: number;
  F: Fiche;
  kg: number;
  r: number;
  gros: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  angle: number;
  etat: EtatLutteur;
  /** Temps qui reste dans l'état (ou, une fois dehors, temps écoulé). */
  te: number;
  /** La charge, de 0 à 1. */
  c: number;
  /** Le chemin parcouru, pour les pas. */
  pas: number;
  corde: number;
  tend: [number, number, number, number];
  jete: boolean;
  chaise: boolean;
  portee: number;
  cible: Lutteur | null;
  par: Lutteur | null;
  lutte: number;
  immunite: number;
  dernier: Lutteur | null;
  dernierT: number;
  sortis: number;
  place: number;
  /** Une fois sorti : sa place au premier rang du public, et le temps avant de pouvoir lancer. */
  place0: { x: number; z: number };
  lance: number;
  ent: Entree;
  av: { frappe: boolean; saisir: boolean };
  /** Le cerveau de l'ordinateur ; null pour un joueur. */
  ia: Cerveau | null;
};
export type Evenement =
  | { type: "choc"; x: number; y: number; z: number; force: number; a: Lutteur; b: Lutteur; chaise: boolean }
  | { type: "rate" | "ruee" | "prise" | "jet" | "tapis" | "chute" | "rebond" | "lutte" | "libere" | "chaise" | "poulet" | "fini"; f: Lutteur; a?: Lutteur; c?: number }
  | { type: "glisse"; f: Lutteur; x: number; z: number }
  | { type: "dehors"; f: Lutteur; par: Lutteur | null; gain: number; x: number; z: number }
  | { type: "lance" | "pose"; x: number; z: number }
  | { type: "alerte"; k: number }
  | { type: "tuile"; t: Tuile }
  /** Une corde casse d'un côté / des cordes neuves montent autour du ring plus petit. */
  | { type: "corde"; c: number; reste: number; x: number; z: number }
  | { type: "cordes"; etape: number; n: number }
  | { type: "cordesTouche"; c: number; f: Lutteur; v: number }
  | { type: "boule"; x: number; z: number; force: number; a: Lutteur; b: Lutteur }
  | { type: "duel"; x: number; z: number };
export type Melee = {
  t: number;
  hasard: () => number;
  niveau: number;
  evts: Evenement[];
  fini: boolean;
  vainqueur: Lutteur | null;
  /** Les sortis, du dernier au premier. */
  ordre: Lutteur[];
  tuiles: Tuile[];
  cotes: { cordes: number }[];
  objets: Objet[];
  prochainObjet: number;
  anneaux: number;
  etape: number;
  /** La demi-largeur des cordes du moment. */
  L: number;
  nObjet: number;
  lutteurs: Lutteur[];
};

/** Un pas de calcul : 60 par seconde, chez tout le monde. */
export const PAS = 1 / 60;

export const DEMI = 5;
export const TUILE = 1.25;
const N = 8;
export const SOL = -1.3;
export const CORDES = 4.72;
const G = 16;
/** La vitesse à partir de laquelle un corps projeté casse une corde. */
const CASSE = 5.1;
// Quand chaque bord du ring commence à trembler (secondes) ; il tombe ALERTE plus tard. Ensuite, les derniers panneaux un par un.
export const CHUTES = [34, 62, 88];
const ALERTE = 4;
// Le rythme (le PO, 22/12 : un combat dure entre 1 min 30 et 2 min). À chaque bord tombé, des cordes neuves remontent autour du ring
// plus petit (`cordes` par côté). `chocs` : la force des chocs à chaque étape. `haut` : la hauteur que les cordes arrêtent selon ce qu'il en reste.
// `derniers`, `pas` : quand les quatre derniers panneaux tombent, un par un.
const RYTHME = { cordes: [3, 3, 3, 1], chocs: [0.88, 0.78, 0.68, 0.7], haut: [0, 0.75, 1.05, 2], derniers: 96, pas: 4 };

export const FICHES: Record<IdLutteur, Fiche> = {
  nain: { nom: "Le Nain", kg: 58, r: 0.4, prise: 0.45, taille: 0.66 },
  gobelin: { nom: "Le Roi gobelin", kg: 78, r: 0.45, prise: 0.4, taille: 0.56 },
  chat: { nom: "Le Chat", kg: 74, r: 0.44, prise: 0.3, taille: 0.57 },
  parrain: { nom: "Le Parrain", kg: 116, r: 0.52, prise: 0.5, taille: 0.6 },
  randonneur: { nom: "Le Randonneur", kg: 82, r: 0.45, prise: 0.35, taille: 0.58 },
  coureur: { nom: "Le Roi du mercato", kg: 68, r: 0.43, prise: 0.3, taille: 0.58 },
  gorille: { nom: "Le Gorille", kg: 124, r: 0.56, prise: 0.45, taille: 0.72 },
  ours: { nom: "L'Ours", kg: 128, r: 0.55, prise: 0.55, taille: 0.61 },
  durag: { nom: "Le Dealer", kg: 86, r: 0.46, prise: 0.4, taille: 0.59 },
};
export const IDS = Object.keys(FICHES) as IdLutteur[];
export const estLutteur = (x: unknown): x is IdLutteur => typeof x === "string" && Object.hasOwn(FICHES, x);
export const COTES = [
  { x: 0, z: -1 },
  { x: 1, z: 0 },
  { x: 0, z: 1 },
  { x: -1, z: 0 },
];
export const OBJETS: TypeObjet[] = ["chaise", "banane", "poulet"];

const borne = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const ecartAngle = (a: number, b: number) => {
  let d = (b - a) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return d;
};

/** Un nouveau combat : les lutteurs en rond sur le ring. Ceux de `joueurs` (leur numéro dans `ids`) attendent leurs commandes, les autres sont joués par l'ordinateur. La même figurine peut être là deux fois : un lutteur se reconnaît à son numéro `k`. */
export function creer({ ids, joueurs = [], niveau = 0.6, hasard = Math.random }: { ids: IdLutteur[]; joueurs?: number[]; niveau?: number; hasard?: () => number }): Melee {
  const m: Melee = {
    t: 0,
    hasard,
    niveau,
    evts: [],
    fini: false,
    vainqueur: null,
    ordre: [],
    tuiles: [],
    cotes: COTES.map(() => ({ cordes: 3 })),
    objets: [],
    prochainObjet: 5,
    anneaux: 0,
    etape: 0,
    L: CORDES,
    nObjet: 0,
    lutteurs: [],
  };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5) * TUILE - DEMI,
        z = (j + 0.5) * TUILE - DEMI;
      m.tuiles.push({ i, j, x, z, anneau: Math.min(i, j, N - 1 - i, N - 1 - j), alerte: 0, tombe: 0, retard: ((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * 2 });
    }
  ids.forEach((id, k) => {
    const a = (k / ids.length) * 2 * Math.PI + Math.PI / 2,
      R = ids.length > 5 ? 3.3 : 2.6,
      F = FICHES[id];
    m.lutteurs.push({
      id,
      k,
      F,
      kg: F.kg,
      r: F.r,
      gros: 1,
      x: Math.cos(a) * R,
      z: Math.sin(a) * R,
      y: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      angle: Math.atan2(-Math.cos(a), -Math.sin(a)),
      etat: "libre",
      te: 0,
      c: 0,
      pas: 0,
      corde: -1,
      tend: [0, 0, 0, 0],
      chaise: false,
      cible: null,
      par: null,
      lutte: 0,
      immunite: 0,
      dernier: null,
      dernierT: 0,
      sortis: 0,
      place: 0,
      place0: { x: 0, z: -7.35 },
      lance: 0,
      jete: false,
      portee: 0,
      ent: { x: 0, z: 0, frappe: false, saisir: false },
      av: { frappe: false, saisir: false },
      ia: joueurs.includes(k) ? null : cerveau(F, hasard),
    });
  });
  return m;
}

function cerveau(F: Fiche, hasard: () => number): Cerveau {
  return {
    t: hasard() * 0.3,
    cible: null,
    tc: 0,
    voulu: 0.5,
    agressif: 0.6 + hasard() * 0.8,
    prise: F.prise,
    pause: 0.4 + hasard(),
    esquive: 0,
    ex: 0,
    ez: 0,
    vu: null,
    finVu: 0,
    err: null,
  };
}
/** Un joueur parti : l'ordinateur prend sa place ; revenu, il la reprend. */
export function piloter(m: Melee, f: Lutteur, ordinateur: boolean) {
  if (ordinateur === !!f.ia) return;
  f.ia = ordinateur ? cerveau(f.F, m.hasard) : null;
  f.ent = { x: 0, z: 0, frappe: false, saisir: false };
}

const masse = (f: { kg: number }) => f.kg / 85;
export const vitesseMax = (f: { kg: number }) => borne(4.35 - 0.95 * masse(f), 2.3, 3.9);
export const enJeu = (f: Lutteur) => f.etat !== "dehors" && f.etat !== "chute";

function tuileA(m: Melee, x: number, z: number) {
  const i = Math.floor((x + DEMI) / TUILE),
    j = Math.floor((z + DEMI) / TUILE);
  return i < 0 || j < 0 || i >= N || j >= N ? null : m.tuiles[j * N + i];
}
const solide = (m: Melee, x: number, z: number) => {
  const t = tuileA(m, x, z);
  return !!t && !t.tombe;
};
const sur = (m: Melee, x: number, z: number) => {
  const t = tuileA(m, x, z);
  return !!t && !t.tombe && !t.alerte;
};
function porteParLeRing(m: Melee, f: Lutteur) {
  const d = f.r * 0.45;
  return solide(m, f.x, f.z) || solide(m, f.x + d, f.z) || solide(m, f.x - d, f.z) || solide(m, f.x, f.z + d) || solide(m, f.x, f.z - d);
}

/** L'échelle et la largeur d'une figurine à ce poids. */
export function grosseur(F: Fiche, kg: number) {
  const gros = Math.min(1.5, Math.pow(kg / F.kg, 0.5));
  return { gros, r: F.r * gros };
}
function grossir(f: Lutteur, kg: number) {
  f.kg = Math.min(260, f.kg + kg);
  Object.assign(f, grosseur(f.F, f.kg));
}

function lacher(m: Melee, a: Lutteur) {
  const b = a.cible;
  a.cible = null;
  if (!b) return;
  b.par = null;
  b.etat = "sonne";
  b.te = 0.25;
  b.immunite = 1;
  b.x += Math.sin(a.angle) * 0.3;
  b.z += Math.cos(a.angle) * 0.3;
}

function assommer(m: Melee, f: Lutteur, t: number) {
  if (f.etat === "porte") lacher(m, f);
  if (f.etat === "sonne" && f.te > t) return;
  f.etat = "sonne";
  f.te = t;
  f.c = 0;
}

/** Le choc d'une charge : a percute b. */
function choc(m: Melee, a: Lutteur, b: Lutteur, c: number, nx: number, nz: number) {
  const dx = Math.sin(a.angle) * 0.6 + nx * 0.4,
    dz = Math.cos(a.angle) * 0.6 + nz * 0.4,
    l = Math.hypot(dx, dz) || 1;
  const k = RYTHME.chocs[Math.min(3, m.etape)] * (2.7 + 4.1 * c) * Math.pow(masse(a) / masse(b), 0.36) * (a.chaise ? 1.55 : 1);
  assommer(m, b, 0.32 + 0.45 * c + (a.chaise ? 0.3 : 0));
  b.vx = (dx / l) * k;
  b.vz = (dz / l) * k;
  b.vy = 0.9 + 1.3 * c;
  b.y = Math.max(b.y, 0.02);
  b.dernier = a;
  b.dernierT = 4;
  b.angle = Math.atan2(-dx, -dz);
  m.evts.push({ type: "choc", x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: 0.8, force: k, a, b, chaise: a.chaise });
  a.chaise = false;
}

function saisir(m: Melee, a: Lutteur) {
  let mieux = null,
    dm = 1e9;
  for (const b of m.lutteurs) {
    if (b === a || !enJeu(b) || b.par || b.immunite > 0 || b.y > 0.35) continue;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      d = Math.hypot(dx, dz) - a.r - b.r;
    if (d > 0.6 || Math.abs(ecartAngle(a.angle, Math.atan2(dx, dz))) > 1.25) continue;
    if (d < dm) {
      dm = d;
      mieux = b;
    }
  }
  if (!mieux || mieux.etat === "ruee") {
    a.etat = "recup";
    a.te = 0.32;
    a.c = 0;
    a.vx += Math.sin(a.angle) * 2;
    a.vz += Math.cos(a.angle) * 2;
    m.evts.push({ type: "rate", f: a });
    return;
  }
  if (mieux.etat === "porte") lacher(m, mieux);
  a.etat = "porte";
  a.te = 0;
  a.c = 0;
  a.cible = mieux;
  mieux.etat = "leve";
  mieux.par = a;
  mieux.lutte = 0;
  mieux.c = 0;
  mieux.vx = mieux.vz = mieux.vy = 0;
  mieux.corde = -1;
  mieux.tend.fill(0);
  mieux.dernier = a;
  mieux.dernierT = 5;
  m.evts.push({ type: "prise", f: mieux, a });
}

function jeter(m: Melee, a: Lutteur) {
  const b = a.cible;
  a.cible = null;
  a.etat = "recup";
  a.te = 0.3;
  if (!b) return;
  const v = borne(6 * Math.pow(masse(a) / masse(b), 0.25), 4.6, 7.4);
  b.par = null;
  b.etat = "sonne";
  b.te = 0.95;
  b.immunite = 1.2;
  b.x = a.x + Math.sin(a.angle) * 0.2;
  b.z = a.z + Math.cos(a.angle) * 0.2;
  b.y = 1.45 * a.gros;
  b.vx = Math.sin(a.angle) * v + a.vx * 0.3;
  b.vz = Math.cos(a.angle) * v + a.vz * 0.3;
  b.vy = 3.6;
  b.jete = true;
  b.dernier = a;
  b.dernierT = 4.5;
  m.evts.push({ type: "jet", f: b, a });
}

function sortir(m: Melee, f: Lutteur) {
  f.etat = "dehors";
  f.y = SOL;
  f.te = 0;
  f.vx = f.vz = f.vy = 0;
  f.chaise = false;
  f.lance = 2.5 + m.hasard() * 3;
  f.place = m.lutteurs.filter((x) => x.etat !== "dehors").length + 1;
  const n = m.ordre.length,
    cran = Math.ceil(n / 2) * (n % 2 ? 1 : -1);
  f.place0 = { x: cran * 1.22, z: -7.35 }; // sa place au premier rang du public, d'où il lance
  m.ordre.unshift(f);
  const a = f.dernierT > 0 && f.dernier !== f ? f.dernier : null;
  let gain = 0;
  if (a && a.etat !== "dehors") {
    gain = Math.round(f.kg * 0.22);
    grossir(a, gain);
  }
  if (a) a.sortis++;
  m.evts.push({ type: "dehors", f, par: a, gain, x: f.x, z: f.z });
}

/** Quelqu'un du public lance un objet vers (x, z) ; `de` : le lutteur sorti qui le lance. */
export function lancerObjet(m: Melee, type: TypeObjet, x: number, z: number, de: Lutteur | null = null) {
  const o: Objet = {
    n: m.nObjet++,
    type,
    de,
    vol: 1.05,
    t: 0,
    x: 0,
    y: 0,
    z: 0,
    x0: 0,
    z0: 0,
    fin: false,
    x1: borne(x, -4.4, 4.4),
    z1: borne(z, -4.4, 4.4),
    pose: false,
    r: m.hasard() * 6.28,
  };
  if (de) {
    o.x0 = de.place0.x;
    o.z0 = de.place0.z;
  } else {
    const c = Math.floor(m.hasard() * 3),
      s = (m.hasard() - 0.5) * 9;
    o.x0 = c === 0 ? s : c === 1 ? 9 : -9;
    o.z0 = c === 0 ? -9 : s;
  }
  o.x = o.x0;
  o.z = o.z0;
  o.y = 0.5;
  m.objets.push(o);
  m.evts.push({ type: "lance", x, z });
  return o;
}

function objets(m: Melee, dt: number) {
  m.prochainObjet -= dt;
  if (m.prochainObjet <= 0 && m.t < 115) {
    m.prochainObjet = 5.5 + m.hasard() * 3.5;
    const libres = m.tuiles.filter((t) => !t.tombe && !t.alerte && (t.anneau > 0 || m.anneaux > 0));
    const t = libres[Math.floor(m.hasard() * libres.length)];
    if (t) lancerObjet(m, OBJETS[Math.floor(m.hasard() * 3)], t.x, t.z);
  }
  for (const o of m.objets) {
    o.t += dt;
    if (!o.pose) {
      const u = Math.min(1, o.t / o.vol);
      o.x = o.x0 + (o.x1 - o.x0) * u;
      o.z = o.z0 + (o.z1 - o.z0) * u;
      o.y = 0.5 * (1 - u) + 4.2 * u * (1 - u) * 1.6;
      if (u >= 1) {
        if (solide(m, o.x, o.z)) {
          o.pose = true;
          o.y = 0;
          o.t = 0;
          m.evts.push({ type: "pose", x: o.x, z: o.z });
        } else o.fin = true;
      }
      continue;
    }
    if (o.t > 10 || !solide(m, o.x, o.z)) {
      o.fin = true;
      continue;
    }
    for (const f of m.lutteurs) {
      if (!enJeu(f) || f.y > 0.3 || f.par || o.fin) continue;
      if (Math.hypot(f.x - o.x, f.z - o.z) > f.r + 0.32) continue;
      if (o.type === "banane") {
        const v = Math.hypot(f.vx, f.vz);
        if (v < 0.8 || (o.t < 0.25 && f === o.de)) continue;
        if (f.etat === "porte") lacher(m, f);
        const k = Math.max(5.6, v) / v;
        f.vx *= k;
        f.vz *= k;
        f.etat = "glisse";
        f.te = 0.75;
        f.c = 0;
        f.vy = 1.2;
        f.y = 0.02;
        if (o.de && o.de !== f) {
          f.dernier = o.de;
          f.dernierT = 3;
        }
        o.fin = true;
        m.evts.push({ type: "glisse", f, x: o.x, z: o.z });
      } else if (o.type === "chaise") {
        if (f.chaise || f.etat === "sonne") continue;
        f.chaise = true;
        o.fin = true;
        m.evts.push({ type: "chaise", f });
      } else {
        grossir(f, 14);
        o.fin = true;
        m.evts.push({ type: "poulet", f });
      }
    }
  }
  m.objets = m.objets.filter((o) => !o.fin);
}

function ring(m: Melee, dt: number) {
  CHUTES.forEach((t0, k) => {
    if (m.t >= t0 && m.anneaux === k) {
      m.anneaux = k + 1;
      for (const t of m.tuiles) if (t.anneau === k) t.alerte = 0.0001;
      m.evts.push({ type: "alerte", k });
    }
  });
  const restantes = m.tuiles.filter((t) => t.anneau === 3 && !t.alerte && !t.tombe);
  if (m.t >= RYTHME.derniers + (4 - restantes.length) * RYTHME.pas && restantes.length) {
    restantes[Math.floor(m.hasard() * restantes.length)].alerte = 0.0001;
    m.evts.push({ type: "alerte", k: 3 });
  }
  // Le bord s'en va : les cordes tombent avec lui et d'autres remontent autour de ce qui reste.
  if (m.etape < m.anneaux && m.t >= CHUTES[m.etape] + ALERTE) {
    m.etape++;
    m.L = CORDES - TUILE * m.etape;
    for (const c of m.cotes) c.cordes = RYTHME.cordes[m.etape];
    for (const f of m.lutteurs) {
      f.tend.fill(0);
      f.corde = -1;
    }
    m.evts.push({ type: "cordes", etape: m.etape, n: RYTHME.cordes[m.etape] });
  }
  for (const t of m.tuiles) {
    if (t.tombe) {
      t.tombe += dt;
      continue;
    }
    if (!t.alerte) continue;
    t.alerte += dt;
    if (t.alerte > ALERTE + (t.anneau < 3 ? t.retard : 0)) {
      t.tombe = 0.0001;
      m.evts.push({ type: "tuile", t });
      if (t.anneau === 3 && m.etape < 4) {
        // le dernier carré se défait : plus rien ne retient personne
        m.etape = 4;
        for (const c of m.cotes) c.cordes = 0;
        m.evts.push({ type: "cordes", etape: 4, n: 0 });
      }
    }
  }
}

/** Les cordes retiennent et renvoient. Un corps projeté fort en casse une ; à zéro, le côté est ouvert. */
function cordes(m: Melee, f: Lutteur, dt: number) {
  let tendues = 0;
  for (let c = 0; c < 4; c++) {
    const n = COTES[c],
      cote = m.cotes[c],
      pen = f.x * n.x + f.z * n.z - (m.L - f.r * 0.5),
      vn = f.vx * n.x + f.vz * n.z;
    if (f.tend[c]) {
      if (cote.cordes <= 0) {
        f.tend[c] = 0;
        continue;
      }
      if (pen <= 0) {
        const fort = f.tend[c] > 4.6 && (f.etat === "libre" || f.etat === "recup" || f.etat === "ruee");
        f.tend[c] = 0;
        if (fort) {
          // on s'est jeté dans les cordes exprès : elles renvoient comme une charge
          f.etat = "ruee";
          f.te = 0.34;
          f.c = 0.45;
          f.angle = Math.atan2(f.vx, f.vz);
          const v = Math.hypot(f.vx, f.vz),
            k = Math.max(8.2, v) / v;
          f.vx *= k;
          f.vz *= k;
          m.evts.push({ type: "rebond", f });
        }
        continue;
      }
      const a = -(62 * pen + (vn > 0 ? 1.5 : f.etat === "sonne" ? 5 : 0) * vn) * dt;
      f.vx += n.x * a;
      f.vz += n.z * a;
      tendues++;
      continue;
    }
    if (cote.cordes <= 0 || f.y > RYTHME.haut[cote.cordes] || f.y < -0.05 || pen < 0 || pen > 0.8 || vn <= 0) continue;
    f.tend[c] = Math.max(0.01, vn);
    if (vn > CASSE && f.etat === "sonne") {
      cote.cordes--;
      m.evts.push({ type: "corde", c, reste: cote.cordes, x: f.x, z: f.z });
      if (!cote.cordes) {
        f.tend[c] = 0;
        f.vx *= 0.75;
        f.vz *= 0.75;
        continue;
      }
    }
    tendues++;
    m.evts.push({ type: "cordesTouche", c, f, v: vn });
  }
  f.corde = tendues ? 0 : -1;
}

/** L'adversaire le plus proche devant soi (pour aider la visée du joueur). */
function devant(m: Melee, f: Lutteur, ouverture: number, loin: number) {
  let mieux = null,
    dm = loin;
  for (const o of m.lutteurs) {
    if (o === f || !enJeu(o) || o.par) continue;
    const dx = o.x - f.x,
      dz = o.z - f.z,
      d = Math.hypot(dx, dz);
    if (d < dm && Math.abs(ecartAngle(f.angle, Math.atan2(dx, dz))) < ouverture) {
      dm = d;
      mieux = o;
    }
  }
  return mieux;
}

function bouger(m: Melee, f: Lutteur, dt: number) {
  const e = f.ent,
    frappe = e.frappe && !f.av.frappe,
    lacheF = !e.frappe && f.av.frappe,
    prend = e.saisir && !f.av.saisir;
  f.av.frappe = e.frappe;
  f.av.saisir = e.saisir;
  f.te -= dt;
  f.immunite = Math.max(0, f.immunite - dt);
  f.dernierT = Math.max(0, f.dernierT - dt);
  let l = Math.hypot(e.x, e.z),
    ux = 0,
    uz = 0;
  if (l > 0.12) {
    ux = e.x / l;
    uz = e.z / l;
    l = Math.min(1, l);
  } else l = 0;

  if (f.etat === "leve") {
    const a = f.par!;
    if (frappe || prend) {
      f.lutte += 0.15;
      m.evts.push({ type: "lutte", f });
    }
    f.lutte += dt * 0.28 * Math.pow(masse(f) / masse(a), 0.7);
    f.x = a.x;
    f.z = a.z;
    f.y = 1.45 * a.gros;
    f.angle = a.angle;
    if (f.lutte >= 1) {
      m.evts.push({ type: "libere", f, a });
      a.cible = null;
      a.etat = "sonne";
      a.te = 0.55;
      f.par = null;
      f.etat = "libre";
      f.te = 0;
      f.immunite = 1;
      f.vy = 1;
      f.x += Math.sin(a.angle) * 0.5;
      f.z += Math.cos(a.angle) * 0.5;
    }
    return;
  }

  const vm = vitesseMax(f);
  let v = 0,
    acc = 0,
    tourne = 13;
  switch (f.etat) {
    case "libre":
      v = vm;
      acc = 11;
      if (prend) saisir(m, f);
      else if (frappe) {
        f.etat = "arme";
        f.c = 0;
      }
      break;
    case "arme":
      v = vm * 0.42;
      acc = 11;
      tourne = 8;
      f.c = Math.min(1, f.c + dt / (0.6 + 0.2 * masse(f)));
      if (prend) {
        saisir(m, f);
        break;
      }
      if (lacheF || !e.frappe) {
        const k = 6.8 + 5 * f.c - 0.4 * masse(f);
        if (!f.ia) {
          const o = devant(m, f, 0.55, 3.9);
          if (o) f.angle += ecartAngle(f.angle, Math.atan2(o.x - f.x, o.z - f.z)) * 0.75;
        } // un petit coup de pouce au doigt
        f.etat = "ruee";
        f.te = 0.2 + 0.11 * f.c;
        f.vx = Math.sin(f.angle) * k;
        f.vz = Math.cos(f.angle) * k;
        m.evts.push({ type: "ruee", f, c: f.c });
      }
      break;
    case "ruee":
      if (f.te <= 0 && f.corde < 0) {
        f.etat = "recup";
        f.te = 0.24;
      }
      break;
    case "recup":
      v = vm * 0.3;
      acc = 7;
      if (f.te <= 0) f.etat = "libre";
      break;
    case "sonne":
      acc = f.y > 0.01 ? 0 : 3.6;
      if (f.te <= 0 && f.y <= 0) {
        f.etat = "libre";
        f.jete = false;
      }
      break;
    case "glisse":
      acc = 0.35;
      if (f.te <= 0) f.etat = "libre";
      break;
    case "porte":
      v = vm * 0.62 * borne(masse(f) / masse(f.cible!), 0.7, 1.15);
      acc = 9;
      tourne = 7;
      f.portee += dt;
      if ((prend || frappe) && f.portee > 0.3) jeter(m, f);
      else if (f.portee > 2.8) jeter(m, f);
      break;
  }
  if (f.etat !== "porte") f.portee = 0;
  if (acc && f.corde < 0) {
    const k = 1 - Math.exp(-acc * dt);
    f.vx += (ux * l * v - f.vx) * k;
    f.vz += (uz * l * v - f.vz) * k;
  } else if (f.corde >= 0 && (f.etat === "libre" || f.etat === "porte" || f.etat === "arme")) {
    f.vx += ux * l * 10 * dt;
    f.vz += uz * l * 10 * dt;
  }
  if (!l && !f.ia && f.etat === "arme") {
    const o = devant(m, f, 3.2, 5);
    if (o) {
      const d = ecartAngle(f.angle, Math.atan2(o.x - f.x, o.z - f.z));
      f.angle += borne(d, -6 * dt, 6 * dt);
    }
  }
  if (l && v && f.etat !== "recup") {
    const d = ecartAngle(f.angle, Math.atan2(ux, uz));
    f.angle += borne(d, -tourne * dt, tourne * dt);
  }
  if (f.etat === "glisse") f.angle += dt * 11;
  f.pas += Math.hypot(f.vx, f.vz) * dt;
  f.x += f.vx * dt;
  f.z += f.vz * dt;
  cordes(m, f, dt);

  // La hauteur : on retombe sur le tapis, ou à côté.
  if (f.y > 0 || f.vy > 0) {
    f.vy -= G * dt;
    f.y += f.vy * dt;
    if (f.y <= 0 && porteParLeRing(m, f)) {
      if (f.vy < -3) m.evts.push({ type: "tapis", f });
      f.y = 0;
      f.vy = 0;
    }
  }
  if (f.y <= 0 && f.corde < 0 && !porteParLeRing(m, f)) {
    if (f.etat === "porte") {
      const b = f.cible!;
      lacher(m, f);
      b.y = 1;
      b.dernier = f;
      b.dernierT = 3;
    }
    f.etat = "chute";
    f.te = 0;
    f.vy = Math.min(f.vy, 0.5);
    m.evts.push({ type: "chute", f });
  }
}

function chute(m: Melee, f: Lutteur, dt: number) {
  f.vy -= G * dt;
  f.y += f.vy * dt;
  f.x += f.vx * dt;
  f.z += f.vz * dt;
  // Il ne rentre pas dans le ring en tombant : on l'écarte du bord.
  if (f.y < -0.25 && solide(m, f.x, f.z)) {
    f.x -= f.vx * dt;
    f.z -= f.vz * dt;
    f.vx *= -0.3;
    f.vz *= -0.3;
  }
  if (f.y <= SOL) sortir(m, f);
}

function contacts(m: Melee) {
  const L = m.lutteurs;
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      const a = L[i],
        b = L[j];
      if (!enJeu(a) || !enJeu(b) || a.par || b.par || Math.abs(a.y - b.y) > 1) continue;
      let dx = b.x - a.x,
        dz = b.z - a.z;
      const d = Math.hypot(dx, dz) || 0.001,
        R = a.r + b.r;
      if (d >= R) continue;
      dx /= d;
      dz /= d;
      const ma = masse(a),
        mb = masse(b),
        e = R - d;
      a.x -= dx * e * (mb / (ma + mb));
      a.z -= dz * e * (mb / (ma + mb));
      b.x += dx * e * (ma / (ma + mb));
      b.z += dz * e * (ma / (ma + mb));
      const va = a.vx * dx + a.vz * dz,
        vb = b.vx * dx + b.vz * dz,
        rapproche = va - vb;
      if (rapproche <= 0) continue;
      const ra = a.etat === "ruee" && va > 2,
        rb = b.etat === "ruee" && -vb > 2;
      if (ra && rb) {
        const ca = a.c,
          cb = b.c;
        choc(m, a, b, ca * 0.6, dx, dz);
        b.angle = Math.atan2(-dx, -dz);
        choc(m, b, a, cb * 0.6, -dx, -dz);
        m.evts.push({ type: "duel", x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
      } else if (ra) {
        choc(m, a, b, a.c, dx, dz);
        a.vx *= 0.12;
        a.vz *= 0.12;
        a.etat = "recup";
        a.te = 0.16;
      } else if (rb) {
        choc(m, b, a, b.c, -dx, -dz);
        b.vx *= 0.12;
        b.vz *= 0.12;
        b.etat = "recup";
        b.te = 0.16;
      } else {
        const boule = rapproche > 3.4 && (a.etat === "sonne" || b.etat === "sonne" || a.etat === "glisse" || b.etat === "glisse");
        const q = ((boule ? 1.25 : 0.7) * rapproche) / (1 / ma + 1 / mb);
        a.vx -= (dx * q) / ma;
        a.vz -= (dz * q) / ma;
        b.vx += (dx * q) / mb;
        b.vz += (dz * q) / mb;
        if (boule) {
          // un corps lancé fait tomber les autres
          const [x, y] = Math.abs(va) > Math.abs(vb) ? [a, b] : [b, a];
          if (y.etat !== "sonne") {
            assommer(m, y, 0.42);
            y.vy = 1.8;
            y.y = Math.max(y.y, 0.02);
            y.dernier = x.dernier && x.dernier !== y ? x.dernier : x;
            y.dernierT = 3.5;
          }
          m.evts.push({ type: "boule", x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, force: rapproche, a: x, b: y });
        }
      }
    }
}

// --- L'ordinateur -------------------------------------------------------------------------------------

const DIRS = Array.from({ length: 12 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 6), z: Math.sin((i * Math.PI) / 6) }));
/** Par où s'éloigner du vide : la somme des directions dangereuses, à l'envers. */
function fuite(m: Melee, x: number, z: number, loin: number) {
  let fx = 0,
    fz = 0,
    n = 0;
  for (const d of DIRS)
    for (const r of [loin * 0.55, loin]) {
      const px = x + d.x * r,
        pz = z + d.z * r;
      if (sur(m, px, pz)) continue;
      let garde = false;
      for (let c = 0; c < 4; c++) if (m.cotes[c].cordes > 0 && px * COTES[c].x + pz * COTES[c].z > m.L + 0.2) garde = true;
      if (garde) continue;
      fx -= d.x;
      fz -= d.z;
      n++;
    }
  return { x: fx / 6, z: fz / 6, n };
}
const vide = (m: Melee, x: number, z: number) => !solide(m, x, z);

function penser(m: Melee, f: Lutteur, dt: number) {
  const ia = f.ia!,
    e = f.ent,
    h = m.hasard,
    niv = m.niveau;
  ia.t -= dt;
  ia.tc -= dt;
  ia.pause -= dt;
  ia.esquive -= dt;
  if (f.etat === "leve") {
    e.frappe = h() < dt * (2 + 2.2 * niv) ? !e.frappe : false;
    e.saisir = false;
    return;
  }
  if (ia.t > 0) return;
  ia.t = 0.07 + (1 - niv) * 0.12 * h();
  e.saisir = false;
  const autres = m.lutteurs.filter((o) => o !== f && enJeu(o) && !o.par);
  if (!autres.length) {
    const s = fuite(m, f.x, f.z, 1.2);
    e.x = s.x;
    e.z = s.z;
    e.frappe = false;
    return;
  }
  const peur = fuite(m, f.x, f.z, 1.15 + 0.2 * niv);

  if (f.etat === "porte") {
    // il porte quelqu'un : vers le vide ou les cordes les plus proches, puis il jette
    let md = null,
      best = 1e9;
    for (const d of DIRS)
      for (let r = 1; r < 8; r += 0.5)
        if (vide(m, f.x + d.x * r, f.z + d.z * r)) {
          if (r < best) {
            best = r;
            md = d;
          }
          break;
        }
    if (md) {
      e.x = md.x;
      e.z = md.z;
      e.frappe = false;
      const droit = Math.abs(ecartAngle(f.angle, Math.atan2(md.x, md.z))) < 0.3;
      if (droit && best < 3.3 && f.portee > 0.4) e.saisir = !f.av.saisir;
      if (best < 1.3) {
        e.x = e.z = 0;
      }
    }
    return;
  }

  // Une charge arrive : il s'écarte (ou pas, selon son niveau).
  for (const o of autres) {
    if (o.etat !== "ruee" && !(o.etat === "arme" && o.c > 0.35)) continue;
    const dx = f.x - o.x,
      dz = f.z - o.z,
      d = Math.hypot(dx, dz);
    if (d > 3.2 || Math.abs(ecartAngle(o.angle, Math.atan2(dx, dz))) > 0.4 || ia.vu === o) continue;
    ia.vu = o;
    ia.finVu = m.t + 1;
    if (h() < 0.25 + 0.5 * niv) {
      let s = h() < 0.5 ? 1 : -1;
      if (!sur(m, f.x + (dz / d) * s * 1.2, f.z - (dx / d) * s * 1.2)) s = -s;
      ia.esquive = 0.35;
      ia.ex = (dz / d) * s;
      ia.ez = (-dx / d) * s;
    }
  }
  if (ia.vu && m.t > ia.finVu) ia.vu = null;

  if (!ia.cible || ia.tc <= 0 || !autres.includes(ia.cible)) {
    let mieux = 1e9;
    for (const o of autres) {
      const d = Math.hypot(o.x - f.x, o.z - f.z),
        b = fuite(m, o.x, o.z, 1.4).n;
      const vise = autres.filter((q) => q.ia && q.ia.cible === o).length;
      const s = d + h() * 2.2 - b * 0.14 - (f.dernier === o && f.dernierT > 0 ? 1.2 : 0) + vise * 0.9 + (o.etat === "sonne" ? 0.6 : 0);
      if (s < mieux) {
        mieux = s;
        ia.cible = o;
      }
    }
    ia.tc = 0.8 + h() * 1.4;
  }
  const o = ia.cible!,
    avance = 0.18 * niv,
    dx = o.x + o.vx * avance - f.x,
    dz = o.z + o.vz * avance - f.z,
    d = Math.hypot(dx, dz) || 0.01;
  ia.err = ia.err === null || h() < 0.06 ? (h() - 0.5) * 0.9 * (1 - niv) : ia.err;
  const vers = Math.atan2(dx, dz) + ia.err,
    droit = Math.abs(ecartAngle(f.angle, vers)),
    entre = d - f.r - o.r;
  let gx = Math.sin(vers),
    gz = Math.cos(vers);

  if (f.etat === "arme") {
    e.x = gx * 0.9;
    e.z = gz * 0.9;
    e.frappe = true;
    const portee = 1.1 + 2.2 * f.c;
    const devant = !vide(m, f.x + Math.sin(f.angle) * Math.min(portee, d), f.z + Math.cos(f.angle) * Math.min(portee, d));
    if ((f.c >= ia.voulu && droit < 0.24 + 0.2 * (1 - niv) && entre < portee && devant) || (f.c >= 1 && ia.tc < 0.4 && devant)) {
      e.frappe = false;
      ia.pause = (1.3 + h() * 2.4) / ia.agressif;
    }
    if (peur.n > 7) {
      e.x = peur.x;
      e.z = peur.z;
    }
    return;
  }
  e.frappe = false;
  if (ia.esquive > 0) {
    e.x = ia.ex + peur.x;
    e.z = ia.ez + peur.z;
    return;
  }

  // Le bord tremble sous ses pieds : il rentre d'abord (les moins vifs attendent un peu).
  const dessous = tuileA(m, f.x, f.z);
  if (dessous && dessous.alerte > 0.4 + (1 - niv) * (0.3 + (f.k % 3) * 0.4)) {
    const l = Math.hypot(f.x, f.z) || 1;
    e.x = -f.x / l;
    e.z = -f.z / l;
    return;
  }

  // Ce que le public a lancé.
  for (const q of m.objets) {
    if (!q.pose) continue;
    const qx = q.x - f.x,
      qz = q.z - f.z,
      qd = Math.hypot(qx, qz);
    if (q.type === "banane") {
      if (qd < 1.3 && qx * gx + qz * gz > 0 && h() < 0.4 + 0.5 * niv) {
        gx -= (qx / qd) * 0.9;
        gz -= (qz / qd) * 0.9;
      }
    } else if (qd < 2.6 && qd < d + 0.6 && !f.chaise && sur(m, q.x, q.z)) {
      gx = qx / qd;
      gz = qz / qd;
    }
  }
  if (ia.pause <= 0 && entre < 0.5 && droit < 1 && !o.immunite && h() < ia.prise * 0.5) {
    e.saisir = true;
    ia.pause = 0.5;
  } else if (ia.pause <= 0 && entre < 2.7 && entre > 0.1 && droit < 0.7 && f.etat === "libre") {
    ia.voulu = borne((entre / 2.4) * 0.8 + h() * 0.45 - 0.1, 0.12, 0.95);
    e.frappe = true;
  } else if (ia.pause > 0 && entre < 1.4) {
    const s = f.k % 2 ? 1 : -1;
    const tx = gz * s * 0.8 - gx * 0.35,
      tz = -gx * s * 0.8 - gz * 0.35;
    gx = tx;
    gz = tz;
  }
  let x = gx * 0.95 + peur.x * 1.6,
    z = gz * 0.95 + peur.z * 1.6;
  if (peur.n > 9) {
    x = peur.x * 3;
    z = peur.z * 3;
  }
  const l = Math.hypot(x, z);
  if (l > 1) {
    x /= l;
    z /= l;
  }
  e.x = x;
  e.z = z;
}

/** Les éliminés, dans le public, lancent aussi (le joueur, lui, choisit où). */
function gradins(m: Melee, dt: number) {
  for (const f of m.lutteurs) {
    if (f.etat !== "dehors") continue;
    f.te += dt;
    f.lance = Math.max(0, f.lance - dt);
    if (f.lance > 0 || !f.ia || m.fini) continue;
    f.lance = 6 + m.hasard() * 6;
    const v = m.lutteurs.filter(enJeu),
      c = v[Math.floor(m.hasard() * v.length)];
    if (c) lancerObjet(m, OBJETS[Math.floor(m.hasard() * 3)], c.x + (m.hasard() - 0.5) * 2, c.z + (m.hasard() - 0.5) * 2, f);
  }
}

/** Avance le combat d'un pas. Les événements s'ajoutent à `m.evts`. */
export function avancer(m: Melee, dt: number) {
  if (m.fini) {
    for (const f of m.lutteurs) if (f.etat === "chute") chute(m, f, dt);
    for (const t of m.tuiles) if (t.tombe) t.tombe += dt;
    return;
  }
  m.t += dt;
  for (const f of m.lutteurs) if (f.ia && f.etat !== "dehors" && f.etat !== "chute") penser(m, f, dt);
  for (const f of m.lutteurs) if (enJeu(f)) bouger(m, f, dt);
  for (const f of m.lutteurs)
    if (f.etat === "leve" && f.par) {
      f.x = f.par.x;
      f.z = f.par.z;
    }
  contacts(m);
  for (const f of m.lutteurs) if (f.etat === "chute") chute(m, f, dt);
  ring(m, dt);
  objets(m, dt);
  gradins(m, dt);
  const reste = m.lutteurs.filter(enJeu);
  if (reste.length <= 1) {
    let g = reste[0];
    if (!g) {
      g = m.lutteurs.filter((f) => f.etat === "chute").sort((a, b) => b.y - a.y)[0] || m.ordre[0];
      m.ordre = m.ordre.filter((f) => f !== g);
      g.etat = "libre";
      g.y = 0;
      g.vy = 0;
      const t = m.tuiles.find((q) => !q.tombe) || m.tuiles[27];
      t.tombe = 0;
      t.alerte = 0;
      g.x = t.x;
      g.z = t.z;
    }
    // Ceux qui tombent encore sont comptés tout de suite.
    for (const f of m.lutteurs)
      if (f.etat === "chute" && f !== g) {
        sortir(m, f);
      }
    m.fini = true;
    m.vainqueur = g;
    g.place = 1;
    g.vx = g.vz = 0;
    g.etat = "libre";
    g.chaise = false;
    g.corde = -1;
    g.tend.fill(0);
    for (const t of m.tuiles) if (!t.tombe) t.alerte = 0;
    m.objets = [];
    m.evts.push({ type: "fini", f: g });
  }
}

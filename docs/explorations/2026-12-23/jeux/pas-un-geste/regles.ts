/**
 * Pas un geste, côté voleur : les règles seules (sans navigateur, une graine pour tout rejouer). 60 pas par seconde.
 * Une seule jauge, le doute : elle monte vite quand on bouge dans la lumière, lentement quand on s'y fige au milieu du passage, jamais
 * sur un socle. Pleine, le gardien siffle et court. Une direction : 0 vers l'entrée (+z), et le vecteur (sin, cos).
 */
import { DX, DZ, PLANS, type Etape, type IdOeuvre, type Plan, type Point } from "./plans";

export const DT = 1 / 60;
export const R = {
  voleur: { vitesse: 2.4, rayon: 0.34, elan: 14 },
  gardien: { marche: 1.35, course: 2.72, attrape: 0.75, siffle: 0.75, tour: 3.4 },
  lampe: { portee: 5.8, demi: 0.42 },
  /** Le doute, par seconde : bouger dans la lumière, s'y figer (loin puis tout près), et l'oubli dans le noir. */
  doute: { bouge: 1.75, loin: 0.05, pres: 0.17, oubli: 0.22, bruit: 0.7, dejaVu: 0.12 },
  /** Il entend marcher tout près de lui, même dans son dos. */
  ouie: 1.35,
  prise: 1.35,
  /** Chaque œuvre dans le sac ralentit un peu. */
  poids: 0.07,
  sortie: 0.8,
  /** Le jour se lève après ce temps, salle par salle (la galerie est plus longue à traverser). */
  durees: [60, 85, 70],
  /** Après la deuxième œuvre : il presse le pas, sa lampe s'ouvre, il doute plus vite. `recul` : à quelle distance de la corde et de l'œuvre il s'arrête. */
  alerte: { marche: 0.1, demi: 0.06, sensible: 0.2, recul: 2.2 },
  points: { vase: 200, gemme: 300, tableau: 500 } as Record<IdOeuvre, number>,
  parSeconde: 3,
  discret: 300,
  razzia: 300,
};
export const OEUVRES: IdOeuvre[] = ["vase", "gemme", "tableau"];

export type ModeGardien = "ronde" | "arret" | "volteface" | "approche" | "inspecte" | "poursuite" | "cherche" | "retour";
export type Gardien = Point & {
  dir: number;
  /** Où pointe la lampe, par rapport au corps. */
  lampe: number;
  mode: ModeGardien;
  t: number;
  etape: number;
  but: Point;
  chemin: Point[];
  prochaine: number;
  marche: number;
  /** La « statue » qu'il vient de regarder de près : tant qu'elle n'a pas bougé, il n'y revient pas. */
  confiance: Point | null;
  /** Il éclaire le voleur en ce moment. */
  eclaire: boolean;
};
export type Evenement =
  | { quoi: "doute" | "inspecte" | "rassure" | "dejaVu" | "sifflet" | "perdu" | "cherche" | "volteface" | "attrape" | "corde" | "alerte" | "socle" | "sorti" | "jour"; g?: number }
  | { quoi: "prise" | "disparu"; oeuvre: IdOeuvre; g?: number };
export type Partie = {
  nuit: number;
  plan: Plan;
  t: number;
  /** Le jour se lève à cette heure. */
  duree: number;
  fin: null | "sorti" | "attrape" | "jour";
  voleur: Point & { vx: number; vz: number; dir: number; bouge: boolean; socle: number; fige: number };
  doute: number;
  douteMax: number;
  eclaire: boolean;
  poursuivi: boolean;
  prises: Record<IdOeuvre, { u: number; prise: boolean; vue: boolean }>;
  sortie: number;
  gardiens: Gardien[];
  nerfs: number;
  /** Deux œuvres parties : un gardien quitte le tapis pour aller et venir entre la corde et la dernière œuvre. */
  alerte: { g: number; ronde: Etape[] } | null;
  /** Où une « statue » a déjà été regardée de près. */
  vues: Point[];
  evenements: Evenement[];
  graine: number;
};

export function hasard(p: { graine: number }) {
  p.graine = (p.graine + 0x6d2b79f5) | 0;
  let t = Math.imul(p.graine ^ (p.graine >>> 15), 1 | p.graine);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const ecartAngle = (a: number, b: number) => {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
const vers = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);

/** Ce qui change d'une nuit à l'autre. */
export function reglagesNuit(nuit: number) {
  const n = nuit - 1;
  return {
    marche: R.gardien.marche * (1 + Math.min(0.6, n * 0.09)),
    portee: R.lampe.portee + Math.min(1.4, n * 0.25),
    demi: R.lampe.demi + Math.min(0.12, n * 0.025),
    /** Les demi-tours par surprise, en secondes entre deux. */
    volteface: Math.max(4.5, 11 - n * 1.6),
  };
}

export function creerPartie(nuit: number, graine: number): Partie {
  const plan = PLANS[(nuit - 1) % PLANS.length];
  const reg = reglagesNuit(nuit);
  const p: Partie = {
    nuit,
    plan,
    t: 0,
    duree: R.durees[(nuit - 1) % PLANS.length],
    fin: null,
    voleur: { ...plan.depart, vx: 0, vz: 0, dir: Math.PI, bouge: false, socle: -1, fige: 0 },
    doute: 0,
    douteMax: 0,
    eclaire: false,
    poursuivi: false,
    prises: { vase: { u: 0, prise: false, vue: false }, gemme: { u: 0, prise: false, vue: false }, tableau: { u: 0, prise: false, vue: false } },
    sortie: 0,
    gardiens: [],
    nerfs: 0,
    alerte: null,
    vues: [],
    evenements: [],
    graine,
  };
  // Dès la quatrième nuit, deux gardiens ; dans les couloirs de la galerie, un seul, pressé et méfiant : à deux, plus rien ne passe.
  const rondes = nuit > PLANS.length && plan.rondes.length === 1 && plan !== PLANS[1] ? [plan.rondes[0], [...plan.rondes[0]].reverse()] : plan.rondes;
  for (const [i, ronde] of rondes.entries()) {
    // Il commence quelque part loin de l'entrée ; un second gardien sur la même ronde, à l'opposé.
    const loin = ronde.map((_, k) => k).filter((k) => distance(ronde[k], plan.depart) > 5.5 && distance(ronde[(k + 1) % ronde.length], plan.depart) > 3.5);
    let debut = loin.length ? loin[Math.floor(hasard(p) * loin.length)] : 0;
    if (i && plan.rondes.length === 1) debut = (p.gardiens[0].etape + Math.floor(ronde.length / 2)) % ronde.length;
    const a = ronde[debut];
    const b = ronde[(debut + 1) % ronde.length];
    p.gardiens.push({ x: a.x, z: a.z, dir: vers(a, b), lampe: 0, mode: "ronde", t: 0, etape: (debut + 1) % ronde.length, but: b, chemin: [], prochaine: reg.volteface * (0.7 + hasard(p) * 0.6), marche: 0, confiance: null, eclaire: false });
  }
  return p;
}
const rondeDe = (p: Partie, g: number): Etape[] => {
  if (p.alerte?.g === g) return p.alerte.ronde;
  const r = p.plan.rondes;
  return r[g] ?? [...r[0]].reverse();
};

/** Un segment coupe-t-il un mur ou une colonne ? */
export function cache(plan: Plan, a: Point, b: Point, gonfle = 0): boolean {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  for (const m of plan.murs) {
    let t0 = 0;
    let t1 = 1;
    let dehors = false;
    for (const [o, d, c, h] of [
      [a.x, dx, m.x, m.l + gonfle],
      [a.z, dz, m.z, m.p + gonfle],
    ]) {
      if (Math.abs(d) < 1e-9) {
        if (Math.abs(o - c) > h) dehors = true;
        continue;
      }
      const u = (c - h - o) / d;
      const v = (c + h - o) / d;
      t0 = Math.max(t0, Math.min(u, v));
      t1 = Math.min(t1, Math.max(u, v));
    }
    if (!dehors && t0 < t1) return true;
  }
  const l2 = dx * dx + dz * dz || 1e-9;
  for (const c of plan.colonnes) {
    const t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / l2));
    if (Math.hypot(a.x + dx * t - c.x, a.z + dz * t - c.z) < c.r + gonfle) return true;
  }
  return false;
}

/** Les ronds solides : colonnes, vraies statues sur leur socle, présentoirs. */
const solides = (plan: Plan) => [...plan.colonnes, ...plan.statues.map((s) => ({ ...s, r: 0.44 })), ...OEUVRES.map((o) => ({ ...plan.oeuvres[o], r: 0.36 }))];
const cacheSolides = new Map<Plan, ReturnType<typeof solides>>();
const solidesDe = (plan: Plan) => {
  let s = cacheSolides.get(plan);
  if (!s) cacheSolides.set(plan, (s = solides(plan)));
  return s;
};

/** Pousse un corps rond hors de tout ce qui est solide. */
export function pousser(plan: Plan, q: Point, r: number) {
  for (const s of solidesDe(plan)) {
    const d = distance(q, s);
    const m = s.r + r;
    if (d < m && d > 1e-6) {
      q.x = s.x + ((q.x - s.x) / d) * m;
      q.z = s.z + ((q.z - s.z) / d) * m;
    }
  }
  for (const m of [...plan.murs, ...plan.bancs]) {
    const x = Math.max(m.x - m.l, Math.min(m.x + m.l, q.x));
    const z = Math.max(m.z - m.p, Math.min(m.z + m.p, q.z));
    const d = Math.hypot(q.x - x, q.z - z);
    if (d >= r) continue;
    if (d > 1e-6) {
      q.x = x + ((q.x - x) / d) * r;
      q.z = z + ((q.z - z) / d) * r;
    } else if (m.l < m.p) q.x = m.x + Math.sign(q.x - m.x || 1) * (m.l + r);
    else q.z = m.z + Math.sign(q.z - m.z || 1) * (m.p + r);
  }
  q.x = Math.max(-DX + r, Math.min(DX - r, q.x));
  q.z = Math.max(-DZ + r, Math.min(DZ - r, q.z));
}

// Les chemins : une grille d'un demi-mètre, la même pour les gardiens et le voleur automatique.
const PAS = 0.45;
const NX = Math.floor((DX * 2) / PAS);
const NZ = Math.floor((DZ * 2) / PAS);
const grilles = new Map<Plan, Uint8Array>();
const centre = (i: number): Point => ({ x: -DX + ((i % NX) + 0.5) * PAS, z: -DZ + (Math.floor(i / NX) + 0.5) * PAS });
const caseDe = (q: Point) => Math.max(0, Math.min(NX - 1, Math.floor((q.x + DX) / PAS))) + NX * Math.max(0, Math.min(NZ - 1, Math.floor((q.z + DZ) / PAS)));
function grille(plan: Plan) {
  let g = grilles.get(plan);
  if (g) return g;
  g = new Uint8Array(NX * NZ);
  for (let i = 0; i < g.length; i++) {
    const c = centre(i);
    const q = { ...c };
    pousser(plan, q, 0.36);
    g[i] = distance(c, q) > 0.02 ? 0 : 1;
  }
  grilles.set(plan, g);
  return g;
}
/** Le chemin de a à b, en contournant ; `cout` ajoute un prix à une case. */
export function chemin(plan: Plan, a: Point, b: Point, cout?: (q: Point) => number): Point[] {
  const g = grille(plan);
  const libre = (q: Point) => {
    let mieux = caseDe(q);
    if (g[mieux]) return mieux;
    let d = 1e9;
    for (let i = 0; i < g.length; i++) {
      if (!g[i]) continue;
      const e = distance(centre(i), q);
      if (e < d) {
        d = e;
        mieux = i;
      }
    }
    return mieux;
  };
  const de = libre(a);
  const but = libre(b);
  const prix = new Float32Array(g.length).fill(1e9);
  const venu = new Int32Array(g.length).fill(-1);
  const fait = new Uint8Array(g.length);
  const file: [number, number][] = [[0, de]];
  prix[de] = 0;
  while (file.length) {
    let k = 0;
    for (let i = 1; i < file.length; i++) if (file[i][0] < file[k][0]) k = i;
    const [, c] = file[k];
    file[k] = file[file.length - 1];
    file.pop();
    if (fait[c]) continue;
    fait[c] = 1;
    if (c === but) break;
    const cx = c % NX;
    const cz = Math.floor(c / NX);
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx;
        const z = cz + dz;
        if ((!dx && !dz) || x < 0 || z < 0 || x >= NX || z >= NZ) continue;
        const v = x + z * NX;
        if (!g[v] || fait[v] || (dx && dz && (!g[cx + dx + cz * NX] || !g[cx + (cz + dz) * NX]))) continue;
        const q = prix[c] + Math.hypot(dx, dz) * PAS * (1 + (cout?.(centre(v)) ?? 0));
        if (q >= prix[v]) continue;
        prix[v] = q;
        venu[v] = c;
        file.push([q + distance(centre(v), centre(but)), v]);
      }
  }
  if (venu[but] < 0) return [b];
  const r: Point[] = [];
  for (let c = but; c !== de; c = venu[c]) r.push(centre(c));
  return r.reverse();
}

/** À deux gardiens, l'alerte est moitié moins forte : l'autre fait toujours sa ronde. */
const zele = (p: Partie) => (p.gardiens.length > 1 ? 0.4 : 1);
/** L'ouverture de sa lampe en ce moment : ce que la scène doit montrer. */
export const ouverture = (p: Partie, g: number) => reglagesNuit(p.nuit).demi + (p.alerte?.g === g ? R.alerte.demi * zele(p) : 0);

/** Le va-et-vient d'alerte : la corde, puis la dernière œuvre, et retour. Le plus proche de la corde s'en charge. */
function alerter(p: Partie) {
  const derniere = OEUVRES.find((o) => !p.prises[o].prise);
  if (!derniere) return;
  const corde = p.plan.corde;
  const but = p.plan.oeuvres[derniere];
  const direct = (l: Point[]): Point[] => {
    const r: Point[] = [];
    for (let i = 0; i < l.length; ) {
      let j = l.length - 1;
      while (j > i + 1 && cache(p.plan, l[i], l[j], 0.36)) j--;
      if (j >= l.length || j <= i) break;
      r.push(l[j]);
      i = j;
    }
    return r;
  };
  // Il s'arrête à deux pas de chacune : juste assez loin pour qu'on se glisse derrière lui.
  const tout = chemin(p.plan, corde, but);
  const a = tout.find((q) => distance(q, corde) > R.alerte.recul) ?? tout[0];
  const fin = tout.findLast((q) => distance(q, but) > R.alerte.recul) ?? tout[tout.length - 1];
  const aller = chemin(p.plan, a, fin);
  const retour = chemin(p.plan, fin, a);
  const ronde: Etape[] = [...direct([a, ...aller]), ...direct([fin, ...retour])];
  ronde[direct([a, ...aller]).length - 1].arret = true;
  ronde[ronde.length - 1].arret = true;
  let g = 0;
  p.gardiens.forEach((q, i) => distance(q, corde) < distance(p.gardiens[g], corde) && (g = i));
  p.alerte = { g, ronde };
  const q = p.gardiens[g];
  q.etape = 0;
  if (q.mode === "ronde" || q.mode === "arret" || q.mode === "volteface" || q.mode === "retour") Object.assign(q, { mode: "retour", t: 0, chemin: [] });
  p.evenements.push({ quoi: "alerte", g });
}

/** Ce que voit une lampe : le point est dans le faisceau, et rien ne le cache. */
export function voit(p: Partie, g: Gardien, q: Point, large = 0): boolean {
  const reg = reglagesNuit(p.nuit);
  if (p.alerte && p.gardiens[p.alerte.g] === g) large += R.alerte.demi * zele(p);
  const d = distance(g, q);
  if (d > reg.portee) return false;
  if (d > 0.5 && Math.abs(ecartAngle(vers(g, q), g.dir + g.lampe)) > reg.demi + large + 0.12 / d) return false;
  return !cache(p.plan, g, q);
}

function marcher(p: Partie, g: Gardien, but: Point, vitesse: number) {
  const d = distance(g, but);
  const a = vers(g, but);
  const e = ecartAngle(a, g.dir);
  g.dir += Math.max(-R.gardien.tour * DT, Math.min(R.gardien.tour * DT, e)) * (vitesse > 2 ? 2.2 : 1);
  const v = vitesse * Math.max(0, Math.cos(e)) * DT;
  const k = Math.min(1, v / (d || 1));
  g.x += (but.x - g.x) * k;
  g.z += (but.z - g.z) * k;
  g.marche += v;
  return d - v < 0.12;
}
/** Suit son chemin (recalculé de temps en temps) ; vrai quand il est arrivé. */
function rejoindre(p: Partie, g: Gardien, but: Point, vitesse: number, arrivee = 0.3) {
  if (distance(g, but) < arrivee) return true;
  if (!cache(p.plan, g, but, 0.34) && distance(g, but) < 3) {
    const avant = { x: g.x, z: g.z };
    marcher(p, g, but, vitesse);
    pousser(p.plan, g, 0.3);
    // Coincé contre un présentoir : il repasse par la grille.
    if (distance(avant, g) > vitesse * DT * 0.3 || Math.abs(ecartAngle(vers(g, but), g.dir)) > 1) return false;
  }
  if (!g.chemin.length || distance(g.but, but) > 0.6) {
    g.but = { ...but };
    g.chemin = chemin(p.plan, g, but);
  }
  while (g.chemin.length > 1 && distance(g, g.chemin[0]) < 0.25) g.chemin.shift();
  if (g.chemin.length && marcher(p, g, g.chemin[0], vitesse)) g.chemin.shift();
  pousser(p.plan, g, 0.3);
  return false;
}

function avancerGardien(p: Partie, i: number) {
  const g = p.gardiens[i];
  const v = p.voleur;
  const reg = reglagesNuit(p.nuit);
  const ronde = rondeDe(p, i);
  const enAlerte = p.alerte?.g === i;
  const vif = (1 + p.nerfs * 0.1) * (enAlerte ? 1 + R.alerte.marche * zele(p) : 1);
  const aller = (mode: ModeGardien) => {
    g.mode = mode;
    g.t = 0;
    g.chemin = [];
  };
  g.t += DT;
  const recentrer = (vite = 4) => (g.lampe += (0 - g.lampe) * Math.min(1, vite * DT));
  switch (g.mode) {
    case "ronde": {
      g.lampe += (Math.sin(p.t * (1.5 + p.nerfs * 0.3) + i * 2) * (0.22 + p.nerfs * 0.08) - g.lampe) * Math.min(1, 5 * DT);
      g.prochaine -= DT;
      if (marcher(p, g, ronde[g.etape], reg.marche * vif)) {
        const e = ronde[g.etape];
        g.etape = (g.etape + 1) % ronde.length;
        if (e.arret) aller("arret");
      } else if (g.prochaine < 0) {
        g.prochaine = reg.volteface * (0.7 + hasard(p) * 0.7);
        aller("volteface");
        p.evenements.push({ quoi: "volteface", g: i });
      }
      break;
    }
    case "arret":
      g.lampe = Math.sin(g.t * 2.2) * 0.95;
      if (g.t > 2.9) aller("ronde");
      break;
    case "volteface": {
      // Il s'arrête, il dresse l'oreille (le temps de se figer), puis il se retourne d'un coup.
      const pres = 0.55;
      if (g.t < pres) recentrer(9);
      else if (g.t < 2.3) g.lampe += (Math.PI - g.lampe) * Math.min(1, 9 * DT);
      else if (g.t < 2.8) recentrer(9);
      else aller("ronde");
      break;
    }
    case "approche":
      recentrer();
      if (rejoindre(p, g, v, reg.marche * 1.35 * vif, 1.45)) {
        aller("inspecte");
        p.evenements.push({ quoi: "inspecte", g: i });
      } else if (g.t > 7) aller("retour");
      g.lampe = Math.max(-1, Math.min(1, ecartAngle(vers(g, v), g.dir)));
      break;
    case "inspecte": {
      const e = ecartAngle(vers(g, v), g.dir);
      g.dir += Math.max(-4 * DT, Math.min(4 * DT, e));
      g.lampe = Math.sin(g.t * 3.4) * 0.12;
      if (g.t > 1.9) {
        const deja = p.vues.some((q) => distance(q, v) > 1.1);
        p.vues.push({ x: v.x, z: v.z });
        p.evenements.push({ quoi: deja ? "dejaVu" : "rassure", g: i });
        if (deja) p.doute += R.doute.dejaVu;
        else p.doute *= 0.5;
        g.prochaine = reg.volteface;
        g.confiance = { x: v.x, z: v.z };
        aller("retour");
      }
      break;
    }
    case "poursuite": {
      recentrer(8);
      // Le temps de siffler : c'est l'avance qu'il laisse.
      if (g.t < R.gardien.siffle) {
        g.dir += ecartAngle(vers(g, v), g.dir) * Math.min(1, 10 * DT);
        g.but = { x: v.x, z: v.z };
        break;
      }
      const vu = distance(g, v) < 7 && !cache(p.plan, g, v);
      if (vu) {
        g.but = { x: v.x, z: v.z };
        g.chemin = [];
        g.prochaine = 0;
      } else g.prochaine += DT;
      if (rejoindre(p, g, vu ? v : g.but, R.gardien.course * (1 + Math.min(0.12, (p.nuit - 1) * 0.03)), 0.35) || g.prochaine > 2.6) {
        aller("cherche");
        p.evenements.push({ quoi: "cherche", g: i });
      }
      break;
    }
    case "cherche":
      g.dir += Math.sin(g.t * 1.3) * 2.6 * DT;
      g.lampe = Math.sin(g.t * 3) * 0.6;
      if (g.t > 3.4) {
        p.evenements.push({ quoi: "perdu", g: i });
        g.prochaine = reg.volteface;
        aller("retour");
      }
      break;
    case "retour": {
      recentrer();
      let mieux = 0;
      for (let k = 1; k < ronde.length; k++) if (distance(ronde[k], g) < distance(ronde[mieux], g)) mieux = k;
      if (g.t < DT * 1.5) g.etape = mieux;
      if (rejoindre(p, g, ronde[g.etape], reg.marche * vif, 0.4)) aller("ronde");
      break;
    }
  }
  // Une œuvre a disparu : ses nerfs lâchent un peu plus.
  for (const o of OEUVRES) {
    const s = p.prises[o];
    if (!s.prise || s.vue || !voit(p, g, p.plan.oeuvres[o])) continue;
    s.vue = true;
    p.nerfs++;
    p.evenements.push({ quoi: "disparu", oeuvre: o, g: i });
  }
}

function regarder(p: Partie, i: number) {
  const g = p.gardiens[i];
  const v = p.voleur;
  const d = distance(g, v);
  g.eclaire = voit(p, g, v, 0.03);
  if (g.confiance && distance(g.confiance, v) > 0.3) g.confiance = null;
  if (g.mode === "poursuite") {
    if (d < R.gardien.attrape && g.t > R.gardien.siffle) {
      p.fin = "attrape";
      p.evenements.push({ quoi: "attrape", g: i });
    }
    return 0;
  }
  const portee = reglagesNuit(p.nuit).portee;
  const sensible = 1 + p.nerfs * 0.12 + (p.alerte ? R.alerte.sensible * zele(p) : 0);
  let monte = 0;
  if (g.eclaire) {
    p.eclaire = true;
    if (v.bouge) monte = R.doute.bouge * (1.5 - 0.8 * (d / portee)) * sensible;
    else if (v.socle < 0 && !g.confiance) monte = R.doute.loin + (R.doute.pres - R.doute.loin) * (1 - d / portee) * sensible;
    if (v.socle < 0 && !g.confiance && !v.bouge && v.fige > 0.25 && (g.mode === "ronde" || g.mode === "arret" || g.mode === "cherche" || (g.mode === "volteface" && g.t > 1.2))) {
      g.mode = "approche";
      g.t = 0;
      g.chemin = [];
      p.evenements.push({ quoi: "doute", g: i });
    }
  } else if (v.bouge && d < R.ouie && !cache(p.plan, g, v)) monte = R.doute.bruit * sensible;
  return monte;
}

/** Un pas : `x` et `z` disent où l'on pousse la manette (longueur 0 à 1). */
export function avancer(p: Partie, manette: Point) {
  if (p.fin) return;
  p.t += DT;
  const v = p.voleur;
  const force = Math.min(1, Math.hypot(manette.x, manette.z));
  const veut = force > 0.18;
  const k = Math.min(1, R.voleur.elan * DT);
  const sac = OEUVRES.filter((o) => p.prises[o].prise).length;
  const vitesse = R.voleur.vitesse * (p.poursuivi ? 1.08 : 1) * (1 - sac * R.poids);
  v.vx += ((veut ? (manette.x / Math.max(force, Math.hypot(manette.x, manette.z))) * vitesse * force : 0) - v.vx) * k;
  v.vz += ((veut ? (manette.z / Math.max(force, Math.hypot(manette.x, manette.z))) * vitesse * force : 0) - v.vz) * k;
  v.x += v.vx * DT;
  v.z += v.vz * DT;
  pousser(p.plan, v, R.voleur.rayon);
  v.bouge = Math.hypot(v.vx, v.vz) > 0.45;
  v.fige = v.bouge ? 0 : v.fige + DT;
  if (veut) v.dir += ecartAngle(Math.atan2(v.vx, v.vz), v.dir) * Math.min(1, 14 * DT);
  // Un socle vide tout près : on y monte, et on se cale au milieu en s'arrêtant.
  const s = p.plan.socles.findIndex((q) => distance(q, v) < (v.socle >= 0 ? 0.62 : 0.5));
  if (s >= 0 && s !== v.socle) p.evenements.push({ quoi: "socle" });
  v.socle = s;
  if (s >= 0 && !veut) {
    const q = p.plan.socles[s];
    v.x += (q.x - v.x) * Math.min(1, 9 * DT);
    v.z += (q.z - v.z) * Math.min(1, 9 * DT);
  }

  p.eclaire = false;
  let monte = 0;
  for (let i = 0; i < p.gardiens.length; i++) {
    avancerGardien(p, i);
    monte = Math.max(monte, regarder(p, i));
    if (p.fin) return;
  }
  if (monte > 0) p.doute += monte * DT;
  else if (!p.eclaire) p.doute = Math.max(0, p.doute - R.doute.oubli * DT);
  p.douteMax = Math.max(p.douteMax, p.doute);
  if (p.doute >= 1) {
    p.doute = 0.5;
    for (const [i, g] of p.gardiens.entries()) {
      if (!g.eclaire && distance(g, v) > R.ouie + 0.4) continue;
      g.mode = "poursuite";
      g.t = 0;
      g.prochaine = 0;
      g.but = { x: v.x, z: v.z };
      g.chemin = [];
      p.evenements.push({ quoi: "sifflet", g: i });
    }
  }
  p.poursuivi = p.gardiens.some((g) => g.mode === "poursuite");

  // Prendre : rester à côté.
  for (const o of OEUVRES) {
    const q = p.prises[o];
    if (q.prise) continue;
    q.u = distance(v, p.plan.oeuvres[o]) < 0.98 ? q.u + DT / R.prise : Math.max(0, q.u - DT * 2);
    if (q.u < 1) continue;
    const premiere = !OEUVRES.some((a) => p.prises[a].prise);
    q.prise = true;
    p.evenements.push({ quoi: "prise", oeuvre: o });
    if (premiere) p.evenements.push({ quoi: "corde" });
    else if (!p.alerte) alerter(p);
  }
  const nb = OEUVRES.filter((o) => p.prises[o].prise).length;
  p.sortie = nb && distance(v, p.plan.corde) < 0.55 ? p.sortie + DT / R.sortie : 0;
  if (p.sortie >= 1) {
    p.fin = "sorti";
    p.evenements.push({ quoi: "sorti" });
  } else if (p.t >= p.duree) {
    p.fin = "jour";
    p.evenements.push({ quoi: "jour" });
  }
}

export type Score = { oeuvres: number; temps: number; discret: number; razzia: number; total: number; nb: number };
export function score(p: Partie): Score {
  const prises = OEUVRES.filter((o) => p.prises[o].prise);
  if (p.fin !== "sorti") return { oeuvres: 0, temps: 0, discret: 0, razzia: 0, total: 0, nb: prises.length };
  const oeuvres = prises.reduce((s, o) => s + R.points[o], 0);
  // Le temps ne rapporte que si on emporte : partir vite avec une seule œuvre ne vaut pas les trois.
  const temps = Math.round(((p.duree - p.t) * R.parSeconde * prises.length) / 3);
  const discret = p.douteMax < 0.5 ? R.discret : 0;
  const razzia = prises.length === OEUVRES.length ? R.razzia : 0;
  return { oeuvres, temps, discret, razzia, total: oeuvres + temps + discret + razzia, nb: prises.length };
}

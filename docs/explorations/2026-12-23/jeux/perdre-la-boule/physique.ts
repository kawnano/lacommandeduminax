/**
 * Perdre la boule : une tête qui roule, saute et rebondit sur un gâteau. Sans navigateur : le téléphone et le serveur peuvent jouer
 * le même coup et trouver le même résultat (pas de temps fixe, aucun hasard).
 */
export type V2 = [x: number, z: number];

/** Ce que fait le sol. */
export type Sol = "biscuit" | "glacage" | "caramel" | "chantilly";
/** Une part de gâteau : un polygone convexe ; `y` au point `ref`, puis la pente (montée par unité vers x et vers z). */
export type Part = { pts: V2[]; y: number; pente?: V2; ref?: V2; sol: Sol; bouge?: Va };
/** Une part ou un obstacle qui va et vient. */
export type Va = { x?: number; z?: number; periode: number; phase?: number };
/** Un mur droit, arrondi aux bouts (ou un plot rond quand a = b). La gelée renvoie plus fort qu'elle ne reçoit. */
export type Mur = { a: V2; b: V2; r: number; bas: number; haut: number; gelee?: boolean; genre?: "sucre" | "gaufrette" | "gelee" | "meringue" | "bougie" };
/** Un fouet qui tourne : deux branches autour d'un axe. */
export type Fouet = { x: number; z: number; long: number; r: number; bas: number; haut: number; vitesse: number; phase?: number };
export type Gateau = {
  nom: string;
  par: number;
  parts: Part[];
  murs: Mur[];
  fouets: Fouet[];
  depart: V2;
  trou: { x: number; z: number; y: number };
  /** Le chemin normal, du départ au trou : il oriente la caméra et mesure ce qui reste à faire. */
  chemin: V2[];
};

export const RAYON = 0.5;
export const TROU = 0.8;
export const CHOCOLAT = -1.7;
export const PAS = 1 / 120;
export const VITESSE_MAX = 16;
const G = 20;
export const SAUT = 7.4;
/** Ce que chaque sol enlève à la vitesse, par seconde. */
const FREIN: Record<Sol, number> = { biscuit: 4.4, glacage: 1.1, caramel: 21, chantilly: 12 };
const MARCHE = 0.3;

export type Tete = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Posée sur un sol, et lequel. */
  sol: Sol | null;
  arret: number;
  roule: boolean;
  saute: boolean;
  etat: "jeu" | "trou" | "noyee";
  /** Depuis quand elle roule. */
  duree: number;
};
/** Ce qui vient de se passer pendant ce pas : pour le son, les visages, les miettes. */
export type Fait = { quoi: "mur" | "gelee" | "fouet" | "tete" | "tombe" | "trou" | "chocolat" | "saut" | "arret"; force: number; x: number; y: number; z: number; qui: number };

export const poserTete = (x: number, z: number, y: number): Tete => ({ x, y: y + RAYON, z, vx: 0, vy: 0, vz: 0, sol: "biscuit", arret: 0, roule: false, saute: false, etat: "jeu", duree: 0 });

export const decalage = (v: Va | undefined, t: number): V2 => {
  if (!v) return [0, 0];
  const s = Math.sin((t / v.periode + (v.phase ?? 0)) * Math.PI * 2);
  return [(v.x ?? 0) * s, (v.z ?? 0) * s];
};
export const hauteur = (p: Part, x: number, z: number) => p.y + (p.pente ? p.pente[0] * (x - (p.ref?.[0] ?? 0)) + p.pente[1] * (z - (p.ref?.[1] ?? 0)) : 0);

function dedans(pts: readonly V2[], x: number, z: number) {
  let signe = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[(i + 1) % pts.length];
    const c = (bx - ax) * (z - az) - (bz - az) * (x - ax);
    if (Math.abs(c) < 1e-9) continue;
    if (signe && Math.sign(c) !== signe) return false;
    signe = Math.sign(c);
  }
  return true;
}

/** Le sol sous un point, au plus à une petite marche au-dessus de `y`. */
export function solSous(g: Gateau, x: number, z: number, y: number, t: number): { h: number; part: Part } | null {
  let r: { h: number; part: Part } | null = null;
  for (const part of g.parts) {
    const [dx, dz] = decalage(part.bouge, t);
    if (!dedans(part.pts, x - dx, z - dz)) continue;
    const h = hauteur(part, x - dx, z - dz);
    if (h <= y + MARCHE && (!r || h > r.h)) r = { h, part };
  }
  return r;
}

export const angleFouet = (f: Fouet, t: number) => (f.phase ?? 0) + f.vitesse * t;

/** Écarte la tête d'un obstacle et la fait rebondir. `vo` : la vitesse de l'obstacle là où il touche. */
function heurter(b: Tete, m: Mur, vo: V2 = [0, 0]): number {
  const ux = m.b[0] - m.a[0];
  const uz = m.b[1] - m.a[1];
  const l2 = ux * ux + uz * uz;
  const k = l2 ? Math.max(0, Math.min(1, ((b.x - m.a[0]) * ux + (b.z - m.a[1]) * uz) / l2)) : 0;
  const dx = b.x - (m.a[0] + ux * k);
  const dz = b.z - (m.a[1] + uz * k);
  const loin = Math.hypot(dx, dz);
  const dh = Math.max(loin - m.r, 0);
  if (dh >= RAYON) return 0;
  const dy = b.y - Math.max(m.bas, Math.min(m.haut, b.y));
  const d = Math.hypot(dh, dy);
  if (d >= RAYON) return 0;
  let n: [number, number, number];
  if (d > 1e-5) n = [((dx / (loin || 1)) * dh) / d, dy / d, ((dz / (loin || 1)) * dh) / d];
  else n = loin > 1e-5 ? [dx / loin, 0, dz / loin] : [0, 1, 0];
  const enfonce = RAYON - d;
  b.x += n[0] * enfonce;
  b.y += n[1] * enfonce;
  b.z += n[2] * enfonce;
  const vn = (b.vx - vo[0]) * n[0] + b.vy * n[1] + (b.vz - vo[1]) * n[2];
  if (vn >= 0) return 0;
  // Un mur de gelée lance ; une boule de gomme renvoie, sans ramener au départ.
  const sortie = m.gelee ? (l2 ? Math.max(-vn * 1.05, 7) : Math.max(-vn * 0.72, 3.4)) : -vn * (m.genre === "meringue" ? 0.3 : 0.62);
  b.vx += n[0] * (sortie - vn);
  b.vy += n[1] * (n[1] > 0.7 && !m.gelee ? Math.min(sortie, 2) - vn : sortie - vn);
  b.vz += n[2] * (sortie - vn);
  const h = Math.hypot(b.vx, b.vz);
  if (h > VITESSE_MAX * 1.1) {
    b.vx *= (VITESSE_MAX * 1.1) / h;
    b.vz *= (VITESSE_MAX * 1.1) / h;
  }
  return -vn;
}

/** Un pas pour toutes les têtes. Rend ce qui s'est passé. */
export function avancer(g: Gateau, tetes: Tete[], t: number, faits: Fait[] = []): Fait[] {
  const dt = PAS;
  tetes.forEach((b, qui) => {
    if (b.etat !== "jeu") return;
    const dire = (quoi: Fait["quoi"], force: number) => faits.push({ quoi, force, x: b.x, y: b.y, z: b.z, qui });
    if (!b.roule) {
      // Posée sur un plateau qui bouge : elle voyage avec lui.
      const s = solSous(g, b.x, b.z, b.y - RAYON, t);
      if (s?.part.bouge) {
        const a = decalage(s.part.bouge, t);
        const c = decalage(s.part.bouge, t + dt);
        b.x += c[0] - a[0];
        b.z += c[1] - a[1];
      } else if (!s) b.roule = true;
      for (const f of g.fouets) if (toucherFouet(b, f, t)) reveiller(b);
      if (b.roule) dire("fouet", 4);
      return;
    }
    b.duree += dt;
    b.vy -= G * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;

    const s = solSous(g, b.x, b.z, b.y - RAYON, t);
    const enAir = !b.sol;
    b.sol = null;
    if (s) {
      const [px, pz] = s.part.pente ?? [0, 0];
      const vSol = px * b.vx + pz * b.vz;
      const ecart = b.y - RAYON - s.h;
      // Elle colle au sol tant qu'il ne se dérobe pas : une bosse la lance, un raccord non.
      if (ecart <= 0 || (!enAir && ecart < 0.05 && b.vy - vSol < 0.6)) {
        const choc = vSol - b.vy;
        b.y = s.h + RAYON;
        if (enAir && choc > 2.4) {
          b.vy = vSol + choc * 0.36;
          dire("tombe", choc);
        } else {
          b.vy = vSol;
          b.sol = s.part.sol;
          const [ox, oz] = decalage(s.part.bouge, t);
          const [qx, qz] = decalage(s.part.bouge, t + dt);
          const wx = (qx - ox) / dt;
          const wz = (qz - oz) / dt;
          b.vx -= G * px * dt * 0.7;
          b.vz -= G * pz * dt * 0.7;
          const rx = b.vx - wx;
          const rz = b.vz - wz;
          const v = Math.hypot(rx, rz);
          const f = Math.max(0, v - (FREIN[s.part.sol] + v * 0.12) * dt) / (v || 1);
          b.vx = wx + rx * f;
          b.vz = wz + rz * f;
          const penche = Math.hypot(px, pz) * G * 0.7;
          b.arret = v < 0.22 && penche < FREIN[s.part.sol] ? b.arret + dt : 0;
          if (b.arret > 0.2) {
            arreter(b);
            dire("arret", 0);
          }
        }
      }
    }
    for (const m of g.murs) {
      const f = heurter(b, m);
      if (f > 0.4) dire(m.gelee ? "gelee" : "mur", f);
    }
    for (const f of g.fouets) {
      const force = toucherFouet(b, f, t);
      if (force > 0.4) dire("fouet", force);
    }
    // Le trou : il aspire un peu, et refuse une tête trop rapide.
    const dx = g.trou.x - b.x;
    const dz = g.trou.z - b.z;
    const d = Math.hypot(dx, dz);
    const bas = b.y - RAYON - g.trou.y;
    if (d < TROU * 1.5 && bas < 0.25 && bas > -0.3) {
      const v = Math.hypot(b.vx, b.vz);
      if (d < TROU * 0.78 && v < 8) {
        b.etat = "trou";
        b.roule = false;
        dire("trou", v);
        return;
      }
      if (v < 6) {
        b.vx += (dx / d) * 16 * dt;
        b.vz += (dz / d) * 16 * dt;
      }
    }
    if (b.y < CHOCOLAT) {
      b.etat = "noyee";
      b.roule = false;
      dire("chocolat", -b.vy);
      return;
    }
    if (b.duree > 14 && b.sol) arreter(b);
  });
  // Les têtes se bousculent.
  for (let i = 0; i < tetes.length; i++)
    for (let j = i + 1; j < tetes.length; j++) {
      const a = tetes[i];
      const b = tetes[j];
      if (a.etat !== "jeu" || b.etat !== "jeu") continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dy, dz);
      if (d >= RAYON * 2 || d < 1e-6) continue;
      const n = [dx / d, dy / d, dz / d];
      const e = (RAYON * 2 - d) / 2;
      a.x -= n[0] * e;
      a.z -= n[2] * e;
      b.x += n[0] * e;
      b.z += n[2] * e;
      const v = (b.vx - a.vx) * n[0] + (b.vy - a.vy) * n[1] + (b.vz - a.vz) * n[2];
      if (v >= 0) continue;
      const k = -v * 0.92;
      a.vx -= n[0] * k;
      a.vz -= n[2] * k;
      b.vx += n[0] * k;
      b.vz += n[2] * k;
      reveiller(a);
      reveiller(b);
      if (-v > 0.5) faits.push({ quoi: "tete", force: -v, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, qui: i });
    }
  return faits;
}

function toucherFouet(b: Tete, f: Fouet, t: number) {
  const a = angleFouet(f, t);
  const c = Math.cos(a) * f.long;
  const s = Math.sin(a) * f.long;
  if (Math.hypot(b.x - f.x, b.z - f.z) > f.long + f.r + RAYON) return 0;
  // La vitesse de la branche là où elle touche : ω tourné d'un quart de tour.
  return heurter(b, { a: [f.x - c, f.z - s], b: [f.x + c, f.z + s], r: f.r, bas: f.bas, haut: f.haut }, [-(b.z - f.z) * f.vitesse, (b.x - f.x) * f.vitesse]);
}

const reveiller = (b: Tete) => {
  if (!b.roule) b.duree = 0;
  b.roule = true;
  b.arret = 0;
};
function arreter(b: Tete) {
  b.vx = b.vy = b.vz = 0;
  b.roule = false;
  b.arret = 0;
}

/** Un coup : une direction (longueur 1) et une force de 0 à 1. */
export function tirer(b: Tete, dir: V2, force: number) {
  const v = 1.6 + (VITESSE_MAX - 1.6) * Math.max(0, Math.min(1, force));
  b.vx = dir[0] * v;
  b.vz = dir[1] * v;
  b.vy = 0;
  b.saute = false;
  reveiller(b);
}
/** Le saut, une fois par coup, depuis le sol. */
export function sauter(b: Tete): boolean {
  if (!b.roule || b.saute || !b.sol || b.etat !== "jeu") return false;
  b.vy += SAUT;
  b.y += 0.06;
  b.sol = null;
  b.saute = true;
  return true;
}

/** Ce qui reste à parcourir jusqu'au trou, en suivant le chemin. */
export function reste(g: Gateau, x: number, z: number): number {
  const c = g.chemin;
  let mieux = Infinity;
  let apres = 0;
  for (let i = c.length - 2; i >= 0; i--) {
    const [ax, az] = c[i];
    const [bx, bz] = c[i + 1];
    const l = Math.hypot(bx - ax, bz - az);
    const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l)));
    const d = Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k);
    const total = apres + l * (1 - k) + d * 1.3;
    if (total < mieux) mieux = total;
    apres += l;
  }
  return mieux;
}
/** Le point du chemin où aller ensuite, à `loin` devant. */
export function devant(g: Gateau, x: number, z: number, loin = 7): V2 {
  const c = g.chemin;
  let mieux = Infinity;
  let ou = { i: 0, k: 0 };
  for (let i = 0; i < c.length - 1; i++) {
    const [ax, az] = c[i];
    const [bx, bz] = c[i + 1];
    const l2 = (bx - ax) ** 2 + (bz - az) ** 2;
    const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2));
    const d = Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k);
    if (d < mieux - 1e-6) {
      mieux = d;
      ou = { i, k };
    }
  }
  let { i, k } = ou;
  for (; i < c.length - 1; i++, k = 0) {
    const l = Math.hypot(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]);
    if (loin <= l * (1 - k)) {
      const q = k + loin / l;
      return [c[i][0] + (c[i + 1][0] - c[i][0]) * q, c[i][1] + (c[i + 1][1] - c[i][1]) * q];
    }
    loin -= l * (1 - k);
  }
  return c[c.length - 1];
}

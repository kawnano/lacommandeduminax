/**
 * Le biscuit de la chance : une coque creuse, pliée, découpée d'avance en éclats. Chaque appui les disjoint un peu plus près du doigt ;
 * au dernier, ils sautent, retombent sur la nappe et y restent.
 */
import { Maille, melange, nuance, type P3 } from "@/components/jeux/ville3d/briques";
import type { Envoi, Objet, PleinJour } from "@/components/jeux/plein-jour/moteur";
import { croix, norme, suite, tourY, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { borne, calme, lisse } from "../commun/kit";
import { ASSIETTE } from "./decor";

const NT = 128;
const NS = 80;
const ECLATS = 17;
/** L'ouverture de l'arche, d'une pointe à l'autre. */
const PHI = 1.86;
const EPAISSEUR = 0.022;

/** Un hasard qui ne change jamais : le même biscuit chez tout le monde. */
const h1 = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const bruit = (x: number, y: number, z: number) => {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = (u: number) => u * u * (3 - 2 * u);
  const [a, b, c] = [f(x - i), f(y - j), f(z - k)];
  const v = (p: number, q: number, r: number) => h1(p * 1.7 + q * 57.3 + r * 113.9);
  const m = (p: number, q: number, t: number) => p + (q - p) * t;
  return m(m(m(v(i, j, k), v(i + 1, j, k), a), m(v(i, j + 1, k), v(i + 1, j + 1, k), a), b), m(m(v(i, j, k + 1), v(i + 1, j, k + 1), a), m(v(i, j + 1, k + 1), v(i + 1, j + 1, k + 1), a), b), c);
};

/**
 * La forme lisse : un rond plié en deux, puis cassé en son milieu sur le bord d'un bol. t : d'une pointe à l'autre ; q : d'une lèvre à l'autre,
 * en passant par le pli.
 */
function forme(t: number, q: number): P3 {
  const a = Math.abs(t);
  const phi = t * PHI;
  const dedans = 0.05 + 0.13 * lisse(a * 1.5);
  const haut = 0.5 * Math.max(0, 1 - a ** 2.1) ** 0.7 * (1 - 0.1 * Math.exp(-((t / 0.13) ** 2)));
  const u = (1 - Math.cos(q)) / 2;
  // Deux joues gonflées près du pli, pincées au milieu ; les bords du rond se rejoignent en une lèvre mince
  const gros = 0.3 * Math.max(0, 1 - a ** 2.2) ** 0.6 * (1 - 0.5 * Math.exp(-((t / 0.17) ** 2)) * (1 - u * 0.5));
  const ventre = 1.72 * Math.max(0, u) ** 0.5 * Math.max(0, 1 - u) ** 0.72;
  const dessusDe = lisse((u - 0.8) / 0.2);
  const z = Math.sign(q) * (ventre * gros + dessusDe * 0.012) + dessusDe * 0.02 * Math.sin(t * 9);
  const R = dedans + haut * u + (q > 0 ? 0.03 + 0.012 * Math.sin(t * 13) : 0) * dessusDe;
  return [Math.sin(phi) * R, Math.cos(phi) * R, z];
}
const dessus = (t: number, q: number): P3 => {
  const p = forme(t, q);
  const n = normale(t, q);
  const g = (bruit(p[0] * 5, p[1] * 5, p[2] * 5) - 0.5) * 0.022 + (bruit(p[0] * 17, p[1] * 17, p[2] * 17) - 0.5) * 0.008;
  return [p[0] + n[0] * g, p[1] + n[1] * g, p[2] + n[2] * g];
};
function normale(t: number, q: number, f = forme): P3 {
  const e = 0.012;
  const [a, b, c, d] = [f(Math.max(-0.999, t - e), q), f(Math.min(0.999, t + e), q), f(t, Math.max(-Math.PI, q - e)), f(t, Math.min(Math.PI, q + e))];
  const n = norme(croix([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]));
  return n;
}

type Eclat = {
  maille: Envoi;
  /** Son milieu dans le biscuit entier, et vers où il s'écarte. */
  c: P3;
  n: P3;
  /** Son écart (0 : en place), puis sa vie de miette. */
  jeu: number;
  but: number;
  p: P3;
  v: P3;
  axe: P3;
  angle: number;
  tourne: number;
  pose: boolean;
};

/** Tourné de `angle` autour de `axe`, posé en `p`, à la taille `e`. */
function matrice(p: P3, [x, y, z]: P3, angle: number, e: number): Matrice {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const d = 1 - c;
  return new Float32Array([(x * x * d + c) * e, (y * x * d + z * s) * e, (z * x * d - y * s) * e, 0, (x * y * d - z * s) * e, (y * y * d + c) * e, (z * y * d + x * s) * e, 0, (x * z * d + y * s) * e, (y * z * d - x * s) * e, (z * z * d + c) * e, 0, ...p, 1]);
}

function modeler(moteur: PleinJour): Eclat[] {
  const P: P3[][] = [];
  const N: P3[][] = [];
  for (let i = 0; i <= NT; i++) {
    const t = -0.998 + (i / NT) * 1.996;
    P.push([]);
    N.push([]);
    for (let j = 0; j <= NS; j++) {
      const q = -Math.PI + (j / NS) * Math.PI * 2;
      P[i].push(dessus(t, q));
      N[i].push(normale(t, q, dessus));
    }
  }
  // Les éclats : à chacun son germe, et un peu de désordre sur les bords.
  const germes: P3[] = [];
  for (let k = 0; germes.length < ECLATS && k < 4000; k++) {
    const p = P[4 + Math.floor(h1(k * 3.1) * (NT - 8))][Math.floor(h1(k * 7.7 + 2) * NS)];
    if (germes.every((g) => Math.hypot(g[0] - p[0], g[1] - p[1], g[2] - p[2]) > 0.27 - k * 0.00004)) germes.push(p);
  }
  /** Le germe le plus proche d'un point de la croûte, et de combien il l'emporte sur le suivant. */
  const de = (p: P3) => {
    const x = (bruit(p[0] * 9, p[1] * 9, p[2] * 9 + 4) - 0.5) * 0.16;
    const y = (bruit(p[0] * 9 + 8, p[1] * 9, p[2] * 9) - 0.5) * 0.16;
    let mieux = 0;
    let second = 0;
    let d = 9;
    let d2 = 9;
    germes.forEach((g, n) => {
      // Les deux joues ne tiennent que par le pli : on y coupe volontiers.
      const e = Math.hypot(g[0] - p[0] + x, g[1] - p[1] + y, (g[2] - p[2]) * 1.25);
      if (e < d) [d2, second, d, mieux] = [d, mieux, e, n];
      else if (e < d2) [d2, second] = [e, n];
    });
    return { mieux, second, ecart: d2 - d };
  };
  const A: number[][] = [];
  for (let i = 0; i < NT; i++) A.push(Array.from({ length: NS }, (_, j) => de(P[i][j]).mieux));
  // Les sommets au bord d'un éclat glissent jusqu'à la vraie cassure : une ligne, pas un escalier
  for (let i = 1; i < NT; i++)
    for (let j = 1; j < NS; j++) {
      const autour = new Set([A[i - 1][j - 1], A[i - 1][j], A[i][j - 1], A[i][j]]);
      if (autour.size !== 2) continue;
      const [n1, n2] = [...autour];
      const signe = (p: P3) => {
        const r = de(p);
        return r.mieux === n1 ? r.ecart : r.mieux === n2 ? -r.ecart : 0;
      };
      const t0 = -0.998 + (i / NT) * 1.996;
      const q0 = -Math.PI + (j / NS) * Math.PI * 2;
      const [dt, dq] = [1.996 / NT, (Math.PI * 2) / NS];
      const f = signe(P[i][j]);
      const ft = signe(dessus(t0 + dt * 0.5, q0)) - f;
      const fq = signe(dessus(t0, q0 + dq * 0.5)) - f;
      const g = ft * ft + fq * fq;
      if (g < 1e-9) continue;
      const pas = -f / g / 2;
      const [t, q] = [t0 + dt * borne(ft * pas, -0.62, 0.62), q0 + dq * borne(fq * pas, -0.62, 0.62)];
      P[i][j] = dessus(t, q);
      N[i][j] = normale(t, q, dessus);
    }

  return germes.map((_, n) => {
    const m = new Maille();
    const mien = (i: number, j: number) => i >= 0 && j >= 0 && i < NT && j < NS && A[i][j] === n;
    const c: P3 = [0, 0, 0];
    const sens: P3 = [0, 0, 0];
    let nb = 0;
    for (let i = 0; i < NT; i++) for (let j = 0; j < NS; j++) if (mien(i, j)) {
      for (const k of [0, 1, 2]) {
        c[k] += P[i][j][k];
        sens[k] += N[i][j][k];
      }
      nb++;
    }
    for (const k of [0, 1, 2]) c[k] /= Math.max(1, nb);
    const faits = new Map<number, [number, number]>();
    const sommet = (i: number, j: number): [number, number] => {
      const cle = i * 1000 + j;
      const deja = faits.get(cle);
      if (deja) return deja;
      const p = P[i][j];
      const q = N[i][j];
      const t = Math.abs(i / NT - 0.5) * 2;
      const bord = Math.abs(j / NS - 0.5) * 2;
      const tache = bruit(p[0] * 7 + 3, p[1] * 7, p[2] * 7);
      const grain = h1(i * 13.7 + j * 91.3);
      // Doré, plus cuit aux pointes, aux lèvres et dans le pli
      let couleur = melange("#dd9a3f", "#b9681f", lisse(tache * 1.6 - 0.3));
      couleur = melange(couleur, "#6f3410", borne(lisse((bord - 0.74) / 0.26) * 0.8 + lisse((t - 0.66) / 0.34) * 0.6 + lisse((0.2 - bord) / 0.2) * 0.45));
      couleur = nuance(couleur, 0.95 + grain * 0.09);
      if (grain > 0.975) couleur = melange(couleur, "#f7d79a", 0.5);
      const dehors = m.peindre(couleur, { brille: 0.42 }).som(p[0] - c[0], p[1] - c[1], p[2] - c[2], q[0], q[1], q[2]);
      const e = EPAISSEUR * Math.min(1, (1 - t) * 6 + 0.25);
      const dedans = m.peindre(melange("#e3b469", "#c98d45", grain * 0.6), { brille: 0.05, ao: 0.75 }).som(p[0] - q[0] * e - c[0], p[1] - q[1] * e - c[1], p[2] - q[2] * e - c[2], -q[0], -q[1], -q[2]);
      faits.set(cle, [dehors, dedans]);
      return [dehors, dedans];
    };
    const mur = (i0: number, j0: number, i1: number, j1: number) => {
      const [a, b] = [P[i0][j0], P[i1][j1]];
      const [na, nb2] = [N[i0][j0], N[i1][j1]];
      const d = norme(croix([b[0] - a[0], b[1] - a[1], b[2] - a[2]], na));
      m.peindre("#f0cd8c", { brille: 0.05 });
      const s = (p: P3, q: P3, e: number) => m.som(p[0] - q[0] * e - c[0], p[1] - q[1] * e - c[1], p[2] - q[2] * e - c[2], d[0], d[1], d[2]);
      m.quad(s(a, na, 0), s(b, nb2, 0), s(b, nb2, EPAISSEUR), s(a, na, EPAISSEUR));
    };
    for (let i = 0; i < NT; i++) for (let j = 0; j < NS; j++) if (mien(i, j)) {
      const [a, b, e, f] = [sommet(i, j), sommet(i + 1, j), sommet(i + 1, j + 1), sommet(i, j + 1)];
      m.quad(a[0], b[0], e[0], f[0]);
      m.quad(a[1], f[1], e[1], b[1]);
      if (!mien(i - 1, j)) mur(i, j, i, j + 1);
      if (!mien(i + 1, j)) mur(i + 1, j + 1, i + 1, j);
      if (!mien(i, j - 1)) mur(i + 1, j, i, j);
      if (!mien(i, j + 1)) mur(i, j + 1, i + 1, j + 1);
      // Le sucre : de gros grains, par poignées, sur le dessus
      const g = h1(i * 57.1 + j * 3.3 + 9);
      const p = P[i][j];
      if (g > 0.972 && p[1] > 0.12 && Math.abs(j / NS - 0.5) > 0.2 && bruit(p[0] * 4, p[1] * 4, p[2] * 4 + 9) > 0.45) {
        const q = N[i][j];
        const t = 0.0045 + h1(g * 991) * 0.0045;
        m.poser(p[0] - c[0] + q[0] * t * 0.7, p[1] - c[1] + q[1] * t * 0.7, p[2] - c[2] + q[2] * t * 0.7, { rx: g * 60, ry: g * 90 }, () => void m.peindre("#fffaf0", { brille: 1, braise: 0.12 }).boite(0, 0, 0, t, t, t, 0, ""));
      }
    }
    return { maille: moteur.mailler(m), c, n: norme(sens), jeu: 0, but: 0, p: [0, 0, 0], v: [0, 0, 0], axe: norme([h1(n * 3) - 0.5, h1(n * 5) - 0.5, h1(n * 9) - 0.5]), angle: 0, tourne: 0, pose: false };
  });
}

export const COUPS = 4;
export function creerGateau(moteur: PleinJour) {
  const eclats = modeler(moteur);
  let coups = 0;
  let entier = false;
  let chute = 0;
  let vitesse = 0;
  let secoue = 0;
  let penche = 0;
  let t = 0;
  let taille = 1;
  let balaye = false;
  let remue = 3;
  const HAUT = 0.11;
  /** Le repère du biscuit entier : posé sur ses pointes, de trois quarts. */
  const repere = () =>
    suite(
      translation(ASSIETTE[0], ASSIETTE[1] + HAUT + chute + Math.abs(Math.sin(secoue * 17)) * secoue * 0.12, ASSIETTE[2]),
      tourY(0.42 + penche * 0.4 + Math.sin(t * 38) * secoue * 0.09),
      matrice([0, 0, 0], [1, 0, 0], -0.2 + Math.cos(t * 31) * secoue * 0.06, 1),
      matrice([0, 0, 0], [0, 0, 1], penche * 0.2 + Math.sin(t * 43) * secoue * 0.1, 1),
    );
  const place = (M: Matrice, [x, y, z]: P3): P3 => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];

  return {
    /** Un biscuit neuf tombe dans l'assiette. `surPose` : quand il touche. */
    servir(sec = false) {
      coups = 0;
      entier = true;
      taille = 1;
      balaye = false;
      chute = sec ? 0 : 2.6;
      vitesse = 0;
      for (const e of eclats) Object.assign(e, { jeu: 0, but: 0, pose: false, angle: 0, tourne: 0 });
    },
    entier: () => entier,
    coups: () => coups,
    ouverture: () => (entier ? coups / COUPS : 1),
    /** Un appui à cet endroit (coordonnées du biscuit, de -1 à 1). Vrai s'il vient d'éclater. */
    taper(x: number, y: number) {
      if (!entier || chute > 0.02) return false;
      coups++;
      secoue = 0.6 + coups * 0.13;
      penche = -x * 0.5;
      const force = [0, 0.011, 0.026, 0.05, 0][coups] ?? 0;
      for (const e of eclats) {
        const d = Math.hypot(e.c[0] - x * 0.5, e.c[1] - y * 0.4, e.c[2] - 0.2);
        e.but = Math.max(e.but, force * borne(1.35 - d * (1.5 - coups * 0.28), 0.12, 1.2));
      }
      if (coups < COUPS) return false;
      const M = repere();
      entier = false;
      for (const e of eclats) {
        e.p = place(M, [e.c[0] + e.n[0] * e.jeu, e.c[1] + e.n[1] * e.jeu, e.c[2] + e.n[2] * e.jeu]);
        const a = Math.atan2(e.p[0] - ASSIETTE[0], e.p[2] - ASSIETTE[2]) + (Math.random() - 0.5) * 0.9;
        const f = 0.7 + Math.random() * 1.25;
        e.v = [Math.sin(a) * f, 2.1 + Math.random() * 2.4, Math.cos(a) * f * 0.75 - 0.35];
        e.tourne = (Math.random() - 0.5) * 22;
        e.pose = false;
      }
      return true;
    },
    /** Les vieux éclats s'en vont. */
    balayer: () => void (balaye = true),
    /** Rend ce qui vient de se passer : "pose" quand le biscuit touche l'assiette. */
    avancer(dt: number): "pose" | null {
      t += dt;
      secoue = Math.max(0, secoue - dt * 2.4);
      penche *= Math.exp(-dt * 7);
      // Il gigote de temps en temps, comme s'il y avait quelqu'un dedans
      if (entier && !coups && !chute && t > remue) {
        remue = t + 2.6;
        if (!calme) secoue = 0.3;
      }
      let fait: "pose" | null = null;
      if (entier && (chute > 0 || vitesse)) {
        vitesse -= 14 * dt;
        chute += vitesse * dt;
        if (chute <= 0) {
          chute = 0;
          if (vitesse < -1.2) {
            if (vitesse < -4) {
              secoue = 0.35;
              fait = "pose";
            }
            vitesse *= -0.32;
          } else vitesse = 0;
        }
      }
      if (balaye) taille = Math.max(0, taille - dt * 3.2);
      for (const e of eclats) {
        e.jeu += (e.but - e.jeu) * (1 - Math.exp(-dt * 26));
        if (entier || e.pose) continue;
        e.v[1] -= 9.5 * dt;
        for (const k of [0, 1, 2]) e.p[k] += e.v[k] * dt;
        e.angle += e.tourne * dt;
        const bord = Math.hypot(e.p[0], e.p[2]);
        const sol = bord > 2.55 ? -9 : Math.hypot(e.p[0] - ASSIETTE[0], e.p[2] - ASSIETTE[2]) < 0.5 ? 0.1 : 0.065;
        if (e.p[1] < sol && e.v[1] < 0) {
          e.p[1] = sol;
          if (e.v[1] > -0.8) e.pose = true;
          e.v = [e.v[0] * 0.45, -e.v[1] * 0.3, e.v[2] * 0.45];
          e.tourne *= 0.35;
        }
        if (e.p[1] < -4) e.pose = true;
      }
      return fait;
    },
    objets(): Objet[] {
      if (taille <= 0) return [];
      const M = entier ? repere() : null;
      return eclats.map((e) => {
        if (M) {
          const q: P3 = [e.c[0] + e.n[0] * e.jeu, e.c[1] + e.n[1] * e.jeu, e.c[2] + e.n[2] * e.jeu];
          return { maille: e.maille, M: suite(M, matrice(q, e.axe, e.jeu * 2.2, 1)) };
        }
        return { maille: e.maille, M: suite(matrice(e.p, e.axe, e.angle, taille), tourY(0.5)) };
      });
    },
    /** Le milieu du biscuit, dans la scène. */
    milieu: (): P3 => [ASSIETTE[0], ASSIETTE[1] + HAUT + chute, ASSIETTE[2]],
    /** Un point au hasard sur la croûte, pour les miettes. */
    miette: (): P3 => place(repere(), eclats[Math.floor(Math.random() * eclats.length)].c),
    /** La fente du haut, d'où dépasse le papier. */
    fente: (hauteur: number): Matrice => suite(repere(), translation(0.05, 0.5 + hauteur, 0.02), matrice([0, 0, 0], [0, 0, 1], -0.12, 1)),
  };
}

/** Les trophées, un par jeu, en bronze, argent et or, et les meubles pour les montrer. */
import type { Meuble } from "../format";
import { hasard, melange, nuance, type Couleur, type P3, type Volume } from "../volume";

type Teintes = readonly string[];
const TAU = Math.PI * 2;

/** Bronze, argent, or : métal, métal clair, bois laqué du socle, puis la touche de couleur du jeu. */
const rangs = (accent: string): Teintes[] => [
  ["#c06a3c", "#f0b48a", "#4b2a1d", accent],
  ["#b4bfca", "#f3f7fb", "#2a2d3a", accent],
  ["#fbb93c", "#ffe08c", "#5c1d1b", accent],
];

/** Le dessus du socle : l'objet commence là. */
const S = 0.12;

/** Un fût plein, dessus compris : le profil va jusqu'à l'axe. */
function tambour(m: Volume, x: number, y: number, z: number, r: number, h: number, bord = 0.01, seg = 20, rHaut = r) {
  const q = bord * 0.3;
  return m.tour(x, y, z, [[0, 0], [r - bord, 0], [r - bord, 0], [r - q, q], [r, bord], [rHaut, h - bord], [rHaut - q, h - q], [rHaut - bord, h], [rHaut - bord, h], [0, h]], seg);
}
/** Un tube courbe dessiné de face, qui ne vrille pas quand il monte. */
const queue = (m: Volume, pts: P3[], r: number | ((u: number) => number), seg = 8, pas = 5) =>
  m.poser(0, 0, 0, { rx: -Math.PI / 2 }, () => void m.lien(pts.map(([x, y, z]) => [x, -z, y]), r, seg, pas));

/** Le socle de tous les trophées : une base ronde laquée, deux cerclages de métal, une petite plaque vissée. */
function socle(m: Volume, [metal, clair, bois]: Teintes) {
  m.laque(bois).tour(0, 0, 0, [[0.176, 0], [0.18, 0.006], [0.18, 0.024], [0.176, 0.034], [0.164, 0.041], [0.164, 0.041], [0.154, 0.112], [0.154, 0.112]], 28);
  m.or(metal).anneau(0, 0.04, 0, 0.167, 0.008, { seg: 28, coupe: 5 }).anneau(0, 0.112, 0, 0.152, 0.008, { seg: 28, coupe: 5 });
  m.laque(nuance(bois, 1.25)).tour(0, 0, 0, [[0.15, 0.117], [0.15, S], [0, S]], 28);
  m.or(clair).bloc(0, 0.078, 0.157, 0.056, 0.02, 0.01, 0.007, { seg: 1 });
  m.or(nuance(metal, 0.7));
  for (const s of [-1, 1]) m.boule(s * 0.043, 0.078, 0.167, 0.006, 0.006, 0.004, 4);
}

/** Une pierre taillée, à facettes nettes : profil [rayon, hauteur] de bas en haut. `teinte` : la couleur de chaque côté. */
function cristal(m: Volume, x: number, y: number, z: number, cotes: number, profil: [number, number][], tour = 0, teinte?: (k: number) => void) {
  for (let j = 0; j < profil.length - 1; j++)
    for (let i = 0; i < cotes; i++) {
      teinte?.(i + j);
      const [[r0, h0], [r1, h1]] = [profil[j], profil[j + 1]];
      const [a, b] = [tour + (i / cotes) * TAU, tour + ((i + 1) / cotes) * TAU];
      const c = (a + b) / 2;
      const k = Math.cos(Math.PI / cotes);
      const l = Math.hypot(h1 - h0, (r0 - r1) * k) || 1;
      const n: P3 = [(Math.cos(c) * (h1 - h0)) / l, ((r0 - r1) * k) / l, (Math.sin(c) * (h1 - h0)) / l];
      const p = (r: number, h: number, t: number) => m.som(x + Math.cos(t) * r, y + h, z + Math.sin(t) * r, ...n);
      m.quad(p(r0, h0, a), p(r1, h1, a), p(r1, h1, b), p(r0, h0, b));
    }
}
/** Une pierre sertie dans une paroi verticale, tournée vers l'angle `a`. */
const cristalDebout = (m: Volume, x: number, y: number, z: number, a: number, r: number) =>
  void m.poser(x, y, z, { ry: a }, () => void m.poser(0, 0, 0, { rx: Math.PI / 2 }, () => cristal(m, 0, 0, 0, 6, [[r, 0], [r * 0.95, r * 0.35], [r * 0.5, r * 0.7], [0, r * 0.7]])));

/** Un trophée : le socle commun, et l'objet qui raconte le jeu. */
function trophee(id: string, nom: string, t: NonNullable<Meuble["trophee"]>, accent: string, [l, p, h]: P3, objet: (m: Volume, c: Teintes) => void, plus: Partial<Meuble> = {}): Meuble {
  return { id, nom, rayon: "trophees", pose: "objet", l, p, h, geste: "admirer", couleurs: rangs(accent), trophee: t, corps: (m, c) => (socle(m, c), objet(m, c)), ...plus };
}

/** Une goutte aplatie, posée debout et penchée : une plume d'aile, un pétale. */
const plume = (m: Volume, x: number, y: number, z: number, long: number, large: number, ep: number, rz: number, ry = 0, seg = 10) =>
  m.poser(x, y, z, { rz, ry }, () => void m.boule(long * 0.8, 0, 0, long, large, ep, seg));

/** Un ballon de foot : les douze pentagones d'un icosaèdre tronqué, et ses coutures. */
function ballon(m: Volume, R: number, fond: Couleur, tache: Couleur, couture: Couleur) {
  const f = (1 + Math.sqrt(5)) / 2;
  const norme = (p: number[]): P3 => {
    const l = Math.hypot(...p);
    return [p[0] / l, p[1] / l, p[2] / l];
  };
  const V: P3[] = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) V.push(norme([0, a, b]), norme([a, b, 0]), norme([b, 0, a]));
  m.or(fond).boule(0, 0, 0, R, R, R, 24);
  const entre = (a: P3, b: P3, t: number) => norme(a.map((v, i) => v + (b[i] - v) * t));
  for (const [i, a] of V.entries()) {
    const voisins = V.map((_, j) => j).filter((j) => j !== i && Math.hypot(...V[j].map((v, k) => v - a[k])) < 1.2);
    // les voisins, rangés en tournant autour de a
    const u = norme(V[voisins[0]].map((v, k) => v - a[k] * V[voisins[0]].reduce((s, q, n) => s + q * a[n], 0)));
    const w: P3 = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
    const angle = (j: number) => Math.atan2(...([w, u].map((d) => V[j].reduce((s, q, n) => s + q * d[n], 0)) as [number, number]));
    voisins.sort((j, k) => angle(j) - angle(k));
    const P = voisins.map((j) => entre(a, V[j], 0.36));
    m.laque(tache);
    const c = m.som(...(a.map((v) => v * R * 1.018) as P3), ...a);
    const bord: number[] = [];
    for (const r of [0.55, 0.9, 1])
      for (let k = 0; k < 10; k++) {
        const q = k % 2 ? entre(P[k >> 1], P[((k >> 1) + 1) % 5], 0.5) : P[k >> 1];
        const d = entre(a, q, r);
        bord.push(m.som(...(d.map((v) => v * R * (r === 1 ? 0.99 : 1.018)) as P3), ...d));
      }
    for (let k = 0; k < 10; k++) {
      const n = (k + 1) % 10;
      m.tri(c, bord[k], bord[n]);
      for (const g of [0, 10]) m.quad(bord[g + k], bord[g + 10 + k], bord[g + 10 + n], bord[g + n]);
    }
    m.or(couture);
    for (const j of voisins) if (j > i) m.tube([0.34, 0.5, 0.66].map((t) => entre(a, V[j], t).map((v) => v * R * 1.002)), R * 0.028, 4);
  }
}

export const TROPHEES: readonly Meuble[] = [
  trophee("tr-lucarne", "Ballon d'or", { jeu: "lucarne", quoi: "100 buts à La lucarne", but: 100, unite: "buts" }, "#12a05a", [0.38, 0.38, 0.53], (m, [metal, clair, , accent]) => {
    // le but, court et trapu, et son filet tendu par le ballon
    const [L, H] = [0.137, S + 0.34];
    m.or(metal);
    for (const x of [-L, L]) m.baton([x, S - 0.005, 0.035], [x, H, 0.035], 0.02, 10);
    m.baton([-L, H, 0.035], [L, H, 0.035], 0.02, 10);
    m.or(clair);
    const filet = (x: number, v: number): P3 => {
      const y = S + 0.005 + (H - S) * v;
      const creux = 0.055 * Math.exp(-((x - 0.05) ** 2 + (y - H + 0.09) ** 2) / 0.012);
      return [x * (1 - 0.3 * (1 - v)), y, 0.03 - 0.145 * Math.sqrt(1 - v * 0.98) - creux];
    };
    for (let i = 0; i <= 5; i++) queue(m, Array.from({ length: 5 }, (_, k) => filet(-L + (i / 5) * 2 * L, k / 4)), 0.006, 4, 2);
    for (let j = 0; j < 5; j++) m.tube(Array.from({ length: 9 }, (_, k) => filet(-L + (k / 8) * 2 * L, 0.02 + j * 0.2)), 0.006, 4);
    m.poser(0.035, H - 0.055, 0.06, { rx: 0.5, ry: 0.3 }, () => ballon(m, 0.125, clair, accent, nuance(metal, 0.75)));
  }),
  trophee("tr-course", "La basket ailée", { jeu: "course", quoi: "1 000 € en une course", but: 1000, unite: "€" }, "#e2352b", [0.38, 0.38, 0.56], (m, [metal, clair, , accent]) => {
    // la plaque d'égout
    tambour(m.or(nuance(metal, 0.62)), 0, S - 0.005, 0, 0.143, 0.025, 0.007, 26);
    m.or(nuance(metal, 0.8)).anneau(0, S + 0.02, 0, 0.115, 0.006, { seg: 26, coupe: 5 });
    for (let i = 0; i < 12; i++) m.poser(0, S + 0.02, 0, { ry: (i / 12) * TAU }, () => void m.bloc(0.085, 0, 0, 0.018, 0.006, 0.008, 0));
    // la poussière du départ, qui tient la basket en l'air
    m.or(clair);
    for (const [x, y, z, r] of [[-0.09, 0.05, 0.02, 0.045], [-0.045, 0.04, 0.05, 0.034], [-0.05, 0.045, -0.035, 0.038], [-0.125, 0.04, -0.03, 0.028], [-0.1, 0.09, -0.005, 0.034]]) m.boule(x, S + y, z, r, r * 0.92, r, 12);
    m.poser(0.0, S + 0.085, 0, { rz: -0.32 }, () => {
      const large = (s: number) => 0.066 * Math.pow(Math.max(0, 1 - Math.abs(2 * s - 1) ** 3.4), 0.5) * (0.8 + 0.26 * s - 0.14 * Math.exp(-((s - 0.42) ** 2) / 0.03));
      const semelle = (e: number): [number, number][] => Array.from({ length: 32 }, (_, i) => {
        const a = (i / 32) * TAU;
        const s = 0.5 - 0.5 * Math.cos(a);
        return [(s - 0.5) * (0.35 + e), Math.sign(Math.sin(a)) * (large(s) + e)];
      });
      const couche = (y: number, e: number, ep: number) => m.poser(0, y, 0, { rx: -Math.PI / 2 }, () => void m.plaque(semelle(e), 0, 0, 0, ep, 0.012));
      m.or(clair);
      couche(0.02, 0.012, 0.042);
      m.laque(accent);
      couche(0.043, 0.016, 0.012);
      // la tige, haute au talon, ronde au bout
      const haut = (s: number) => (0.082 + 0.085 * (1 - Math.min(1, Math.max(0, (s - 0.24) / 0.5)) ** 0.8)) * Math.pow(Math.min(1, s / 0.05, (1 - s) / 0.17), 0.4);
      m.or(metal).nappe((u, v) => {
        const s = 0.012 + v * 0.976;
        const a = u * Math.PI;
        const c = Math.cos(a);
        return [(s - 0.5) * 0.345, 0.04 + haut(s) * Math.pow(Math.sin(a), 0.62), -Math.sign(c) * Math.pow(Math.abs(c), 0.72) * large(s) * 1.02];
      }, 14, 20);
      // le col, le creux, la languette, les lacets
      const col: P3[] = Array.from({ length: 21 }, (_, i) => [-0.095 + Math.cos((i / 20) * TAU) * 0.062, 0.2 - 0.004 * Math.cos((i / 20) * TAU), Math.sin((i / 20) * TAU) * 0.036]);
      m.or(clair).tube(col, 0.014, 8);
      m.tissu("#2a1a18").poser(-0.095, 0.202, 0, {}, () => void m.boule(0, 0, 0, 0.058, 0.006, 0.034, 14));
      m.or(clair).poser(-0.03, 0.2, 0, { rz: -0.25 }, () => void m.bloc(0, 0, 0, 0.014, 0.036, 0.03, 0.013, { seg: 2 }));
      m.laque(accent);
      for (let i = 0; i < 3; i++) m.poser(-0.004 + i * 0.03, 0.187 - i * 0.022, 0, { rz: -0.6 }, () => void m.bloc(0, 0, 0, 0.0085, 0.008, 0.029 - i * 0.002, 0.007, { seg: 1 }));
      // les ailes au talon
      for (const s of [-1, 1]) {
        m.or(clair);
        const n = 4;
        for (let i = 0; i < n; i++) plume(m, -0.085, 0.1 + i * 0.01, s * (0.066 + i * 0.005), 0.062 + i * 0.019, 0.027, 0.014, 3.0 - i * 0.36, 0, 10);
        m.laque(accent).boule(-0.085, 0.11, s * 0.075, 0.022, 0.022, 0.014, 10);
      }
    });
  }),
  trophee("tr-neuf", "Le chat de gouttière", { jeu: "neuf", quoi: "150 mètres aux Neuf vies", but: 150, unite: "m" }, "#d2492f", [0.38, 0.38, 0.57], (m, [metal, clair, , accent]) => {
    // la cheminée de briques et son chapeau
    m.or(nuance(metal, 0.6)).bloc(0, S + 0.075, 0, 0.082, 0.08, 0.072, 0.005, { seg: 1 });
    for (let j = 0; j < 3; j++)
      for (const s of [-1, 1]) {
        const c = (j % 2 ? 0.03 : -0.03);
        const a = s < 0 ? -0.09 : c + 0.003;
        const b = s < 0 ? c - 0.003 : 0.09;
        m.laque(nuance(accent, j === 1 ? 0.9 : s > 0 ? 1.06 : 0.98)).bloc((a + b) / 2, S + 0.026 + j * 0.048, 0, (b - a) / 2, 0.0215, 0.08, 0.009, { seg: 1 });
      }
    const T = S + 0.17;
    m.or(metal).bloc(0, T - 0.012, 0, 0.115, 0.017, 0.1, 0.012, { seg: 2 });
    // le chat : une poire, une grosse tête, deux pattes sages
    m.poser(-0.03, T, 0, { ry: 0.12 }, () => {
      m.or(metal).tour(0, 0, -0.008, [[0.04, 0], [0.066, 0.008], [0.074, 0.035], [0.066, 0.075], [0.05, 0.11], [0.036, 0.14]], 20);
      for (const s of [-1, 1]) {
        m.boule(s * 0.052, 0.024, 0.018, 0.03, 0.03, 0.045, 12);
        queue(m, [[s * 0.022, 0.085, 0.038], [s * 0.024, 0.045, 0.058], [s * 0.022, 0.015, 0.064]], 0.017, 8, 3).boule(s * 0.022, 0.014, 0.074, 0.019, 0.014, 0.022, 10);
      }
      m.or(clair).boule(0, 0.07, 0.03, 0.033, 0.045, 0.028, 12);
      m.or(metal).boule(0, 0.175, 0.006, 0.072, 0.06, 0.06, 20);
      for (const s of [-1, 1]) {
        m.or(metal).poser(s * 0.043, 0.212, 0.0, { rz: -s * 0.35 }, () => void m.tour(0, 0, 0, [[0.03, -0.01], [0.026, 0.012], [0.012, 0.042], [0.004, 0.05], [0, 0.05]], 10));
        m.laque(accent).poser(s * 0.044, 0.214, 0.012, { rz: -s * 0.35 }, () => void m.tour(0, 0, 0, [[0.017, 0], [0.014, 0.012], [0.004, 0.034], [0, 0.035]], 8));
        m.or(clair).boule(s * 0.016, 0.157, 0.058, 0.02, 0.015, 0.014, 10);
        m.laque("#241a1c").boule(s * 0.031, 0.184, 0.056, 0.011, 0.014, 0.007, 10);
      }
      m.laque(accent).boule(0, 0.169, 0.071, 0.008, 0.006, 0.006, 8);
      m.laque(accent).poser(0, 0.126, 0.002, { rx: 0.12 }, () => void m.anneau(0, 0, 0, 0.043, 0.0095, { seg: 20, coupe: 7 }));
      m.or(clair).boule(0, 0.112, 0.05, 0.013, 0.013, 0.013, 10);
    });
    // la queue en point d'interrogation, et son point
    queue(m.or(metal), [[-0.02, T + 0.03, -0.06], [0.04, T + 0.025, -0.078], [0.088, T + 0.06, -0.06], [0.1, T + 0.115, -0.045], [0.138, T + 0.165, -0.04], [0.146, T + 0.22, -0.04], [0.105, T + 0.262, -0.04], [0.058, T + 0.245, -0.04]], (u) => 0.0195 - 0.003 * u, 9, 5);
    m.or(clair).boule(0.058, T + 0.245, -0.04, 0.02, 0.02, 0.02, 10);
    m.laque(accent).boule(0.082, T + 0.026, 0.0, 0.022, 0.022, 0.022, 12);
  }),
  trophee("tr-poids", "Le gant du champion", { jeu: "poids", quoi: "50 victoires au Poids lourd", but: 50, unite: "victoires" }, "#d3222a", [0.38, 0.38, 0.54], (m, [metal, clair, , accent]) => {
    m.poser(0.005, S, 0, { rz: 0.05, ry: 0.3 }, () => {
      // la manchette et son étoile
      tambour(m.laque(accent), 0, -0.005, 0, 0.078, 0.13, 0.014, 24, 0.074);
      m.or(clair).anneau(0, 0.018, 0, 0.082, 0.013, { seg: 24, coupe: 7 }).anneau(0, 0.122, 0, 0.077, 0.013, { seg: 24, coupe: 7 });
      m.or(clair).etoile(0, 0.07, 0.081, 0.042, 0.024);
      // le poing : une paume, le gros rouleau des doigts repliés, le pouce par-dessus
      m.or(metal);
      m.nappe((u, v) => {
        const a = u * TAU;
        const y = v * Math.PI;
        const l = Math.sin(y) ** 0.72 * (1 - 0.24 * (1 - Math.cos(y)) * 0.5);
        const c = Math.cos(a);
        const s = Math.sin(a);
        return [Math.sign(c) * Math.abs(c) ** 0.8 * 0.13 * l, 0.265 + 0.155 * Math.cos(y), (Math.sign(s) * Math.abs(s) ** 0.8 * 0.105 - 0.014) * l];
      }, 28, 16);
      m.poser(0.02, 0.312, 0.058, { rz: -0.1 }, () => void m.boule(0, 0, 0, 0.115, 0.082, 0.064, 20));
      m.lien([[-0.088, 0.165, 0.02], [-0.104, 0.215, 0.05], [-0.07, 0.246, 0.082], [0.005, 0.24, 0.09]], (u) => 0.038 + 0.01 * Math.sin(u * 3), 12, 4);
      m.boule(-0.088, 0.165, 0.02, 0.039, 0.039, 0.039, 12).boule(0.005, 0.24, 0.09, 0.039, 0.039, 0.039, 12);
      // la couture du dos
      queue(m.or(clair), Array.from({ length: 9 }, (_, i) => {
        const y = 0.35 + (i / 8) * 2.2;
        const l = Math.sin(y) ** 0.72 * (1 - 0.12 * (1 - Math.cos(y)));
        return [0.0, 0.265 + 0.156 * Math.cos(y), -0.12 * l] as P3;
      }), 0.006, 5, 2);
    });
  }),
  trophee("tr-plus", "La barre pliée", { jeu: "plus", quoi: "500 kg à Plus ou moins", but: 500, unite: "kg" }, "#0f9f8e", [0.43, 0.38, 0.52], (m, [metal, clair, , accent]) => {
    const Y = 0.43;
    // un avant-bras de gorille sort du socle
    queue(m.or(metal), [[0.015, S - 0.01, 0], [0.03, S + 0.07, 0], [0.018, S + 0.16, 0], [0, Y - 0.06, 0], [0, Y - 0.02, 0]], (u) => 0.05 + 0.017 * Math.sin(Math.min(1, u * 1.5) * Math.PI) - 0.008 * u, 16, 4);
    m.or(nuance(metal, 0.7)).anneau(0.015, S + 0.004, 0, 0.056, 0.012, { seg: 20, coupe: 6 });
    m.laque(accent).poser(0.003, Y - 0.095, 0, { rz: 0.1 }, () => void m.tour(0, 0, 0, [[0.05, -0.02], [0.056, -0.014], [0.056, 0.014], [0.05, 0.02]], 18));
    // le poing autour de la barre
    m.or(metal).bloc(0, Y, -0.008, 0.066, 0.044, 0.04, 0.032, { seg: 3 });
    for (let i = 0; i < 4; i++) m.poser(-0.046 + i * 0.031, Y, 0.032, {}, () => void m.boule(0, 0, 0, 0.0185, 0.043, 0.026, 10));
    m.poser(0.012, Y - 0.032, 0.05, { rz: 0.15 }, () => void m.boule(0, 0, 0, 0.05, 0.017, 0.018, 10));
    // la barre, pliée par le poids
    m.or(clair).lien([[-0.21, Y - 0.028, 0], [-0.12, Y - 0.004, 0], [0, Y + 0.004, 0], [0.12, Y - 0.004, 0], [0.21, Y - 0.028, 0]], 0.0125, 8, 3);
    for (const s of [-1, 1])
      m.poser(s * 0.125, Y - 0.006, 0, { rz: -s * (Math.PI / 2 + 0.24) }, () => {
        tambour(m.or(clair), 0, -0.022, 0, 0.026, 0.02, 0.004, 12);
        tambour(m.or(metal), 0, 0, 0, 0.083, 0.024, 0.008, 24);
        tambour(m.laque(accent), 0, 0.026, 0, 0.108, 0.036, 0.012, 28);
        m.or(clair).anneau(0, 0.061, 0, 0.083, 0.006, { seg: 24, coupe: 5 });
        // plus à droite, moins à gauche
        m.or(clair).bloc(0, 0.064, 0, 0.012, 0.009, 0.05, 0.006, { seg: 1 });
        if (s > 0) m.bloc(0, 0.064, 0, 0.05, 0.009, 0.012, 0.006, { seg: 1 });
      });
  }),
  trophee("tr-tour", "La couronne du Roi", { jeu: "tour", quoi: "100 couronnes à La tour du Roi gobelin", but: 100, unite: "couronnes" }, "#7d35c4", [0.38, 0.38, 0.47], (m, [metal, clair, , accent]) => {
    // le tas d'or, ses pièces et ses pierres
    m.or(nuance(metal, 0.72)).tour(0, S - 0.002, 0, [[0.146, 0], [0.138, 0.02], [0.112, 0.055], [0.075, 0.085], [0.03, 0.1], [0, 0.102]], 24);
    const sort = hasard(7);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996;
      const d = 0.062 + 0.076 * Math.sqrt(i / 24);
      const y = S + 0.104 * (1 - (d / 0.15) ** 2) + 0.004;
      m.or(i % 3 ? metal : clair).poser(Math.cos(a) * d, y, Math.sin(a) * d, { rx: Math.sin(a) * 0.75 + sort() * 0.5 - 0.25, rz: -Math.cos(a) * 0.75 + sort() * 0.5 - 0.25 }, () => void m.tour(0, 0, 0, [[0.021, -0.004], [0.026, -0.002], [0.026, 0.004], [0.022, 0.006], [0.0, 0.006]], 10));
    }
    for (const a of [0.9, 2.5, 4.6]) cristal(m.laque(accent), Math.cos(a) * 0.105, S + 0.05, Math.sin(a) * 0.105, 6, [[0, 0], [0.022, 0.018], [0.013, 0.032], [0, 0.032]]);
    // la couronne, posée de travers comme sur le Roi
    m.poser(-0.005, S + 0.094, 0.005, { rz: 0.17, rx: 0.1, e: 1.17 }, () => {
      const pointe = (u: number) => 1 - Math.abs(((u * 5) % 1) - 0.5) * 2;
      const bord = (u: number): P3 => {
        const h = 0.075 + 0.075 * pointe(u) ** 1.15;
        const R = 0.092 + h * 0.2;
        return [Math.sin(u * TAU) * R, h, Math.cos(u * TAU) * R];
      };
      m.laque(accent).boule(0, 0.055, 0, 0.09, 0.052, 0.09, 22);
      m.or(metal).nappe((u, v) => {
        const [x, h, z] = bord(u);
        const k = (0.092 + h * v * 0.2) / (0.092 + h * 0.2);
        return [x * k, h * v, z * k];
      }, 50, 4);
      m.or(clair).tube(Array.from({ length: 51 }, (_, i) => bord(i / 50)), 0.0065, 5);
      m.anneau(0, 0.008, 0, 0.095, 0.014, { seg: 28, coupe: 7 }).anneau(0, 0.05, 0, 0.102, 0.006, { seg: 28, coupe: 5 });
      for (let i = 0; i < 5; i++) {
        const [x, h, z] = bord((i + 0.5) / 5);
        m.or(clair).boule(x, h + 0.012, z, 0.0195, 0.0195, 0.0195, 12);
        const a = ((i + 0.5) / 5) * TAU;
        cristalDebout(m.laque(accent), Math.sin(a) * 0.1085, 0.079, Math.cos(a) * 0.1085, a, 0.017);
        m.or(clair).boule(Math.sin(a + 0.628) * 0.099, 0.029, Math.cos(a + 0.628) * 0.099, 0.0085, 0.0085, 0.0085, 6);
      }
    });
  }),
  trophee("tr-etage", "Tout en haut", { jeu: "etage", quoi: "15e étage à Dernier étage", but: 15, unite: "étages" }, "#c01f33", [0.38, 0.38, 0.56], (m, [metal, clair, , accent]) => {
    // la cage en marches, comme un immeuble des années trente
    m.or(metal).bloc(0, S + 0.014, 0, 0.132, 0.018, 0.075, 0.008, { seg: 1 });
    m.bloc(0, S + 0.14, -0.045, 0.106, 0.13, 0.022, 0.008, { seg: 1 });
    for (const s of [-1, 1]) {
      m.or(metal).bloc(s * 0.094, S + 0.146, 0.0, 0.0175, 0.13, 0.06, 0.008, { seg: 1 });
      m.or(clair).bloc(s * 0.12, S + 0.118, 0.0, 0.011, 0.1, 0.048, 0.007, { seg: 1 });
      m.or(metal).bloc(s * 0.138, S + 0.09, 0.0, 0.01, 0.072, 0.036, 0.007, { seg: 1 });
      m.or(clair).bloc(s * 0.094, S + 0.146, 0.061, 0.006, 0.112, 0.006, 0.004, { seg: 1 });
    }
    m.or(metal).bloc(0, S + 0.263, 0, 0.112, 0.021, 0.066, 0.008, { seg: 1 });
    m.or(clair).bloc(0, S + 0.291, 0, 0.09, 0.012, 0.055, 0.006, { seg: 1 });
    // derrière, la cage est nervurée jusqu'au soleil
    for (let i = -2; i <= 2; i++) m.or(i ? metal : clair).bloc(i * 0.036, S + 0.125 - Math.abs(i) * 0.018, -0.07, 0.011, 0.11 - Math.abs(i) * 0.018, 0.009, 0.007, { seg: 1 });
    // dedans, la lumière ; devant, deux portes laquées qui s'ouvrent
    m.lueur("#ffd27a", 0.55).bloc(0, S + 0.135, -0.018, 0.075, 0.108, 0.006, 0);
    for (const s of [-1, 1]) {
      m.laque(accent).bloc(s * 0.054, S + 0.137, 0.03, 0.028, 0.106, 0.01, 0.005, { seg: 1 });
      m.or(clair);
      for (let i = 0; i < 4; i++) m.baton([s * 0.029, S + 0.075 + i * 0.044, 0.041], [s * 0.074, S + 0.05 + i * 0.044, 0.041], 0.0048, 5);
      m.bloc(s * 0.0275, S + 0.137, 0.032, 0.004, 0.106, 0.012, 0.002, { seg: 1 });
    }
    // le cadran, ses rayons, et la flèche au dernier étage
    const Y = S + 0.305;
    const demi = (R: number): [number, number][] => Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * Math.PI) * R, Math.sin((i / 16) * Math.PI) * R]);
    m.or(metal);
    for (let i = 0; i < 9; i++) {
      const a = 0.12 + (i / 8) * (Math.PI - 0.24);
      const R = i % 2 ? 0.112 : 0.132;
      m.baton([Math.cos(a) * 0.06, Y + Math.sin(a) * 0.06, 0.004], [Math.cos(a) * R, Y + Math.sin(a) * R, 0.004], 0.0075, 6);
    }
    m.plaque(demi(0.092), 0, Y, 0.01, 0.05, 0.008);
    m.laque("#fff3da").plaque(demi(0.074), 0, Y + 0.004, 0.034, 0.012, 0.003);
    m.or(clair).tube(demi(0.081).map(([x, y]) => [x, Y + y, 0.036]), 0.007, 6);
    m.laque("#2a1d1f");
    for (let i = 1; i < 8; i++) m.poser(0, Y + 0.004, 0.0415, { rz: (i / 8) * Math.PI }, () => void m.bloc(0.06, 0, 0, 0.008, 0.0028, 0.002, 0));
    m.laque(accent).poser(0, Y + 0.008, 0.047, { rz: 0.62 }, () => void m.plaque([[-0.012, -0.007], [0.04, -0.006], [0.04, -0.016], [0.069, 0], [0.04, 0.016], [0.04, 0.006], [-0.012, 0.007]], 0, 0, 0, 0.009, 0.002));
    m.or(clair).boule(0, Y + 0.008, 0.048, 0.014, 0.014, 0.012, 10);
  }),
  trophee("tr-nain", "La pioche plantée", { jeu: "nain", quoi: "Un sans-faute", but: 5, unite: "bonnes réponses" }, "#19b8d8", [0.43, 0.38, 0.59], (m, [metal, clair, , accent]) => {
    // la roche
    const sort = hasard(23);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3;
      m.or(nuance(metal, 0.5 + sort() * 0.2));
      cristal(m, Math.cos(a) * 0.092, S - 0.01, Math.sin(a) * 0.092, 6, [[0.045, 0], [0.047, 0.018 + sort() * 0.012], [0.028, 0.04 + sort() * 0.02], [0, 0.046 + sort() * 0.02]], a);
    }
    // la gemme et ses éclats
    const gemme = (x: number, z: number, r: number, h: number, rx: number, rz: number) =>
      m.poser(x, S + 0.005, z, { rx, rz }, () => cristal(m, 0, 0, 0, 6, [[r * 0.8, 0], [r, h * 0.55], [r * 0.45, h * 0.9], [0, h]], 0.4, (k) => m.peindre(nuance(accent, [1.25, 0.8, 1.05, 0.7, 1.15, 0.9][k % 6]), { brille: 0.95, braise: 0.3 })));
    gemme(-0.035, 0, 0.078, 0.27, 0, 0.04);
    gemme(-0.095, 0.045, 0.036, 0.14, 0.2, 0.42);
    gemme(0.05, 0.055, 0.04, 0.135, 0.35, -0.35);
    gemme(0.055, -0.05, 0.036, 0.17, -0.25, -0.3);
    // la pioche, la pointe dans la gemme
    m.poser(0.0, S + 0.375, 0.0, { rz: 0.98, ry: 0.0 }, () => {
      m.bois("#8a5531").baton([0, 0.02, 0], [0, -0.235, 0], 0.0155, 10, 0.018);
      m.or(metal).lien([[-0.155, -0.075, 0], [-0.1, -0.022, 0], [-0.04, 0.002, 0], [0.04, 0.002, 0], [0.1, -0.022, 0], [0.15, -0.07, 0]], (u) => 0.027 * Math.pow(Math.max(0.02, 1 - Math.abs(2 * u - 1) ** 2.2), 0.75) + 0.003, 8, 4);
      m.or(clair).bloc(0, 0.002, 0, 0.029, 0.03, 0.029, 0.009, { seg: 1 });
      tambour(m.or(clair), 0, -0.232, 0, 0.023, 0.026, 0.007, 12);
    });
  }),
  trophee("tr-balance", "En plein dans le mille", { jeu: "balance", quoi: "50 manches gagnées à La balance", but: 50, unite: "manches" }, "#1f6fe0", [0.38, 0.38, 0.48], (m, [metal, clair, , accent]) => {
    m.poser(0, S, 0, { rx: -0.08 }, () => {
      // le pied, puis le boîtier et ses deux bouts : le froid, le chaud
      m.or(metal).tour(0, 0, 0, [[0.075, -0.005], [0.072, 0.014], [0.034, 0.03], [0.026, 0.05], [0.034, 0.075]], 18);
      m.or(clair).anneau(0, 0.046, 0, 0.028, 0.009, { seg: 16, coupe: 6 });
      m.or(metal).bloc(0, 0.108, 0, 0.185, 0.04, 0.052, 0.02, { seg: 2 });
      m.laque("#fff3da").bloc(0, 0.108, 0.046, 0.164, 0.024, 0.01, 0.008, { seg: 1 });
      const Y = 0.142;
      const arc = (R: number, a = 0, b = Math.PI, n = 24): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [Math.cos(a + (i / n) * (b - a)) * R, Math.sin(a + (i / n) * (b - a)) * R]);
      m.or(metal).plaque(arc(0.182), 0, Y, 0, 0.08, 0.018);
      m.laque("#fff3da").plaque(arc(0.156), 0, Y, 0.038, 0.016, 0.004);
      queue(m.or(clair), arc(0.164, 0, Math.PI, 20).map(([x, y]) => [x, Y + y, 0.043] as P3), 0.0105, 6, 1);
      // la cible : une part vive, deux plus pâles
      const vise = 0.98;
      for (const [d, l, t] of [[-0.27, 0.15, 0.45], [0.27, 0.15, 0.45], [0, 0.13, 1]] as const) {
        m.laque(melange("#fff3da", accent, t)).plaque([[0, 0], ...arc(t === 1 ? 0.153 : 0.146, vise + d - l, vise + d + l, 6)], 0, Y, 0.047 + t * 0.002, 0.008, 0.002);
      }
      m.laque("#2b2224");
      for (let i = 1; i < 12; i++) {
        const a = (i / 12) * Math.PI;
        if (Math.abs(a - vise) > 0.45) m.poser(0, Y, 0.047, { rz: a }, () => void m.bloc(0.136, 0, 0, i % 3 ? 0.008 : 0.014, 0.0035, 0.002, 0));
      }
      // l'aiguille en plein dedans, et l'étoile qu'elle décroche
      m.laque("#2b2224").poser(0, Y + 0.004, 0.06, { rz: vise }, () => void m.plaque([[-0.03, -0.011], [0.07, -0.007], [0.138, 0], [0.07, 0.007], [-0.03, 0.011]], 0, 0, 0, 0.012, 0.003));
      m.poser(0, Y + 0.004, 0.05, { rx: Math.PI / 2 }, () => void tambour(m.laque(accent), 0, 0, 0, 0.032, 0.024, 0.008, 18));
      m.or(clair).boule(0, Y + 0.004, 0.074, 0.014, 0.014, 0.007, 10);
      m.or(clair).poser(Math.cos(vise) * 0.205, Y + Math.sin(vise) * 0.205, 0.01, { rz: vise - Math.PI / 2 }, () => void m.etoile(0, 0, 0, 0.056, 0.036));
      m.laque(accent).etoile(-0.115, 0.108, 0.057, 0.02, 0.008, { branches: 6, creux: 0.35 });
      m.laque("#ff5a24").plaque([[0.002, 0.026], [0.007, 0.012], [0.013, 0.014], [0.018, -0.002], [0.013, -0.016], [0, -0.02], [-0.013, -0.016], [-0.018, -0.002], [-0.013, 0.01], [-0.006, 0.006]], 0.115, 0.108, 0.057, 0.008, 0.002);
      // au dos : une trappe et ses vis
      m.or(clair).plaque(arc(0.11), 0, Y + 0.012, -0.041, 0.012, 0.004);
      m.or(nuance(metal, 0.65)).boule(-0.08, Y + 0.03, -0.047, 0.009, 0.009, 0.005, 6).boule(0.08, Y + 0.03, -0.047, 0.009, 0.009, 0.005, 6).boule(0, Y + 0.1, -0.047, 0.009, 0.009, 0.005, 6);
    });
  }),
  trophee("tr-bal", "Le masque à plumes", { jeu: "bal", quoi: "25 intrus démasqués au Bal masqué", but: 25, unite: "intrus" }, "#d4267f", [0.45, 0.38, 0.59], (m, [metal, clair, , accent]) => {
    // la tige tournée
    m.or(clair).tour(0, S - 0.004, -0.02, [[0.05, 0], [0.046, 0.012], [0.018, 0.026], [0.0125, 0.05], [0.0125, 0.2]], 14);
    m.or(metal).boule(0, S + 0.06, -0.02, 0.022, 0.018, 0.022, 12);
    const Y = S + 0.205;
    const bombe = (x: number) => 0.045 - 2.6 * x * x;
    // les plumes, en éventail, la pointe qui retombe
    const plumeau = (x: number, z: number, angle: number, long: number, k: number) => {
      const corps = (v: number): P3 => {
        const t = angle + (Math.sign(angle || 1) * v * v * 0.75);
        return [x + Math.sin(angle * 0.6 + t * 0.4) * long * v, Y + 0.05 + Math.cos(angle * 0.6 + t * 0.4) * long * v - Math.max(0, v - 0.8) * long * 0.5, z - 0.02 * v + 0.05 * Math.max(0, v - 0.6)];
      };
      const large = (v: number) => long * 0.23 * Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.93)) ** 0.7 * (0.85 + 0.3 * v) * (0.92 + 0.08 * Math.cos(v * 25));
      m.peindre(nuance(accent, k), { brille: 0.5 });
      for (const f of [1, -1])
        m.nappe((u, v) => {
          const [a, b] = [corps(v), corps(v + 0.01)];
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const w = (u - 0.5) * 2 * f;
          const q = large(v) * w;
          return [a[0] + ((b[1] - a[1]) / l) * q, a[1] - ((b[0] - a[0]) / l) * q, a[2] + f * 0.016 * (1 - w * w)];
        }, 4, 18);
      queue(m.or(clair), [0, 0.25, 0.5, 0.75, 0.92].map((v) => {
        const [a, b, c] = corps(v);
        return [a, b, c + 0.015] as P3;
      }), (u) => 0.0065 - 0.003 * u, 5, 3);
    };
    plumeau(-0.075, -0.004, -0.72, 0.172, 0.82);
    plumeau(0.075, -0.004, 0.72, 0.172, 0.82);
    plumeau(-0.04, 0.004, -0.34, 0.235, 0.95);
    plumeau(0.04, 0.004, 0.34, 0.235, 0.95);
    plumeau(0, 0.016, 0.001, 0.235, 1.1);
    // le loup : deux moitiés, chacune enroulée autour de son oeil
    for (const s of [-1, 1]) {
      const oeil = 0.074;
      const bord = (u: number): P3 => {
        const a = u * TAU;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        const ex = c < 0 ? oeil + 0.004 : 0.098;
        const ey = d > 0 ? 0.074 : 0.066;
        const k = 1 / (Math.abs(c / ex) ** 2.6 + Math.abs(d / ey) ** 2.6) ** (1 / 2.6);
        const pointe = 0.036 * Math.exp(-((a - 0.62) ** 2) / 0.05);
        const x = oeil + c * (k + pointe);
        return [s * x, Y + d * (k + pointe) + 0.012 * x, bombe(x)];
      };
      const trou = (u: number): P3 => {
        const a = u * TAU;
        const x = oeil + Math.cos(a) * 0.043;
        return [s * x, Y + 0.006 + Math.sin(a) * 0.025 + (x - oeil) * 0.35, bombe(x)];
      };
      for (const f of [1, -1])
        m.or(f > 0 ? metal : nuance(metal, 0.6)).nappe((u, v) => {
          const t = f * s > 0 ? u : 1 - u;
          const [a, b] = [trou(t), bord(t)];
          return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v + f * (0.004 + 0.014 * Math.sin(v * Math.PI))];
        }, 28, 4);
      const file = (g: (u: number) => P3) => Array.from({ length: 29 }, (_, i) => g(i / 28));
      queue(m.or(clair), file(bord), 0.0085, 6, 1);
      queue(m.or(clair), file(trou), 0.007, 6, 1);
      m.laque(accent).boule(s * 0.128, Y + 0.052, bombe(0.128) + 0.014, 0.011, 0.011, 0.008, 8);
      m.or(clair).boule(s * 0.055, Y - 0.042, 0.052, 0.006, 0.006, 0.005, 6).boule(s * 0.08, Y - 0.046, 0.045, 0.006, 0.006, 0.005, 6).boule(s * 0.105, Y - 0.04, 0.033, 0.006, 0.006, 0.005, 6);
    }
    m.poser(0, Y + 0.036, 0.052, { rx: Math.PI / 2, ry: 0 }, () => cristal(m.or(clair), 0, 0, 0, 6, [[0.03, 0], [0.027, 0.008], [0, 0.008]]));
    m.poser(0, Y + 0.036, 0.058, { rx: Math.PI / 2 }, () => cristal(m.laque(accent), 0, 0, 0, 6, [[0.022, 0], [0.02, 0.008], [0.011, 0.018], [0, 0.018]]));
  }),
  trophee("tr-contrat", "Le grand patron", { jeu: "contrat", quoi: "10 contrats remplis", but: 10, unite: "contrats" }, "#c5161f", [0.42, 0.38, 0.57], (m, [metal, clair, , accent]) => {
    // le parchemin, roulé en haut et en bas
    m.poser(-0.035, S, -0.02, { rx: -0.1, ry: 0.12 }, () => {
      const L = 0.105;
      const spire = (y: number, sens: 1 | -1): P3[] => Array.from({ length: 15 }, (_, i) => {
        const a = (i / 14) * 4.9;
        const R = 0.031 - 0.0011 * i;
        return [0, y + sens * Math.sin(a) * R * 1.0, 0.031 - Math.cos(a) * R];
      });
      const profil = [...spire(0.05, -1).reverse(), ...Array.from({ length: 4 }, (_, i): P3 => [0, 0.09 + i * 0.055, 0.0]), ...spire(0.31, 1)];
      m.or(clair).nappe((u, v) => {
        const q = Math.min(0.9999, Math.max(0, v)) * (profil.length - 1);
        const i = Math.floor(q);
        const [a, b] = [profil[i], profil[i + 1]];
        return [(u - 0.5) * 2 * L, a[1] + (b[1] - a[1]) * (q - i), a[2] + (b[2] - a[2]) * (q - i)];
      }, 4, profil.length - 1);
      for (const [y] of [[0.05], [0.31]]) {
        m.or(metal).baton([-L - 0.006, y, 0.03], [L + 0.006, y, 0.03], 0.017, 10);
        for (const s of [-1, 1]) m.boule(s * (L + 0.014), y, 0.03, 0.02, 0.022, 0.022, 10);
      }
      // les clauses, en relief
      m.or(nuance(metal, 0.72));
      for (const [i, l] of [0.072, 0.08, 0.066].entries()) m.bloc(l - 0.084, 0.247 - i * 0.026, 0.007, l, 0.0052, 0.004, 0);
      m.bloc(-0.052, 0.169, 0.007, 0.03, 0.0052, 0.004, 0);
      // le cachet : une galette de cire, ses bavures, une étoile, deux rubans
      m.laque(nuance(accent, 0.8));
      for (const s of [-1, 1]) m.poser(0.042 + s * 0.016, 0.082, 0.012, { rz: s * 0.24 }, () => void m.plaque([[-0.015, 0.05], [-0.015, -0.052], [0, -0.036], [0.015, -0.052], [0.015, 0.05]], 0, 0, 0, 0.01, 0.003));
      m.laque(accent).plaque(Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * TAU;
        const R = 0.051 + 0.0045 * Math.sin(a * 5 + 1) + 0.003 * Math.sin(a * 3);
        return [Math.cos(a) * R, Math.sin(a) * R] as [number, number];
      }), 0.042, 0.135, 0.017, 0.026, 0.009);
      m.laque(nuance(accent, 1.15)).tube(Array.from({ length: 21 }, (_, i) => [0.042 + Math.cos((i / 20) * TAU) * 0.034, 0.135 + Math.sin((i / 20) * TAU) * 0.034, 0.03]), 0.0045, 5);
      m.or(clair).etoile(0.042, 0.135, 0.032, 0.026, 0.012);
    });
    // l'encrier et sa grande plume
    m.or(metal).tour(0.092, S - 0.004, 0.056, [[0.04, 0], [0.044, 0.008], [0.044, 0.03], [0.036, 0.042], [0.02, 0.048], [0.02, 0.06], [0.026, 0.064], [0.026, 0.072], [0.018, 0.074], [0.016, 0.062], [0, 0.062]], 18);
    m.poser(0.092, S + 0.03, 0.056, { rz: -0.13, rx: -0.12 }, () => {
      const os = (v: number): P3 => [0.055 * v * v, 0.05 + v * 0.375, 0];
      queue(m.or(clair), [[0, 0, 0], [0, 0.05, 0], os(0.35), os(0.7), os(0.97)], (u) => 0.0075 - 0.004 * u, 6, 3);
      for (const f of [1, -1])
        m.or(metal).nappe((u, v) => {
          const [x, y] = os(0.12 + v * 0.88);
          const w = (u - 0.5) * 2 * f;
          const l = 0.052 * Math.sin(Math.PI * Math.min(1, 0.05 + v * 0.94)) ** 0.62 * (w < 0 ? 1.1 : 0.75) * (1 - 0.35 * Math.max(0, Math.sin(v * 17 + 1.2)) ** 12);
          return [x + w * l, y - Math.abs(w) * 0.022, f * 0.009 * (1 - w * w)];
        }, 6, 36);
    });
  }),
  trophee("tr-file", "Le tour parfait", { jeu: "file", quoi: "25 tours parfaits à La file", but: 25, unite: "tours" }, "#6a32d0", [0.38, 0.38, 0.57], (m, [metal, clair, , accent]) => {
    // la boucle : une entrée, un tour complet, une sortie, à côté l'une de l'autre
    const R = 0.142;
    const C = S + 0.032 + R;
    const voie = (u: number, dz: number, dr = 0): P3 => {
      const L = 0.1;
      const long = TAU * R + 2 * L;
      const d = u * long;
      const z = 0.046 - 0.092 * u + dz;
      if (d < L) return [d - L, C - R - dr, z];
      if (d > long - L) return [d - long + L, C - R - dr, z];
      const a = (d - L) / R;
      return [Math.sin(a) * (R + dr), C - Math.cos(a) * (R + dr), z];
    };
    const rail = (dz: number, dr: number) => Array.from({ length: 41 }, (_, i) => voie(i / 40, dz, dr));
    for (const s of [-1, 1]) queue(m.or(clair), rail(s * 0.032, 0), 0.0085, 6, 1);
    queue(m.or(metal), rail(0, 0.017), 0.0125, 7, 1);
    m.or(metal);
    for (let i = 0; i < 21; i++) {
      const u = (i + 0.5) / 21;
      m.tube([voie(u, -0.034), voie(u, 0, 0.012), voie(u, 0.034)], 0.0055, 5);
    }
    // les poteaux qui la tiennent
    for (const s of [-1, 1]) {
      m.or(metal).baton([s * 0.13, S, -s * 0.0], [s * 0.153, C + 0.0, -s * 0.0], 0.0095, 8).or(clair);
      tambour(m, s * 0.13, S - 0.002, 0, 0.022, 0.012, 0.004, 12);
    }
    // le wagon, tout en haut, qui bascule vers la descente
    m.poser(-0.012, C + R + 0.004, 0, { rz: 0.1 }, () => {
      m.or(metal).bloc(0, 0.016, 0, 0.058, 0.007, 0.034, 0.005, { seg: 1 });
      for (const x of [-0.04, 0.04]) for (const z of [-0.036, 0.036]) m.or(clair).boule(x, 0.011, z, 0.0125, 0.0125, 0.007, 10);
      const coque = (u: number, v: number, k: number): P3 => {
        const a = u * TAU;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        const g = (0.74 + 0.26 * Math.sin(v * 1.57)) * k;
        // le dossier, à droite, monte plus haut
        const h = 0.066 + 0.03 * Math.max(0, c) ** 2 + 0.012 * Math.max(0, -c) ** 2;
        return [Math.sign(c) * Math.abs(c) ** 0.6 * 0.079 * g, 0.022 + h * v, -Math.sign(d) * Math.abs(d) ** 0.6 * 0.055 * g];
      };
      m.laque(accent).nappe((u, v) => coque(u, v, 1), 32, 5);
      m.laque(nuance(accent, 0.6)).nappe((u, v) => coque(1 - u, v, 0.9), 32, 2);
      m.disque(0, 0.03, 0, 0.045, -1, 12);
      m.laque(nuance(accent, 0.75)).bloc(0.022, 0.056, 0, 0.034, 0.016, 0.04, 0.012, { seg: 1 });
      queue(m.or(clair), Array.from({ length: 33 }, (_, i) => coque(i / 32, 1, 0.96)), 0.0085, 6, 1);
      // le rond du numéro, une étoile à la place, et le phare
      for (const s of [-1, 1])
        m.poser(0, 0.056, s * 0.053, { ry: s > 0 ? 0 : Math.PI }, () => {
          m.poser(0, 0, 0, { rx: Math.PI / 2 }, () => void tambour(m.or(clair), 0, -0.004, 0, 0.032, 0.012, 0.004, 18));
          m.laque(accent).etoile(0, 0, 0.009, 0.022, 0.008);
        });
      m.or(clair).boule(-0.078, 0.055, 0, 0.013, 0.015, 0.015, 10);
      m.baton([-0.04, 0.092, -0.038], [-0.04, 0.092, 0.038], 0.0075, 6);
    });
  }),
  trophee("tr-tierlist", "La craie du maître", { jeu: "tierlist", quoi: "25 tierlists classées", but: 25, unite: "tierlists" }, "#ff5a4e", [0.43, 0.38, 0.47], (m, [metal, clair, , accent]) => {
    // l'ardoise, et la boucle que la craie vient d'y tracer
    tambour(m.peindre("#23463d", { brille: 0.3 }), 0, S - 0.004, 0, 0.14, 0.016, 0.004, 26);
    const trait = nuance(accent, 1.12);
    m.peindre(trait, { brille: 0.05 }).lien([[0.02, S + 0.012, 0.088], [0.075, S + 0.012, 0.075], [0.112, S + 0.012, 0.02], [0.095, S + 0.012, -0.05], [0.045, S + 0.012, -0.095], [-0.03, S + 0.012, -0.105], [-0.09, S + 0.012, -0.06]], 0.0085, 6, 4);
    // la craie géante, trapue, plus fine en bas, la mine usée
    m.poser(-0.02, S + 0.022, 0.072, { rz: 0.38, rx: -0.1 }, () => {
      m.peindre(accent, { brille: 0.1 }).tour(0, 0, 0, [[0, -0.008], [0.026, -0.004], [0.041, 0.012], [0.047, 0.036], [0.052, 0.33], [0.052, 0.33], [0.049, 0.34], [0.043, 0.343], [0.043, 0.343], [0, 0.341]], 22);
    });
    m.peindre(trait, { brille: 0.05 });
    for (const [x, z, k] of [[-0.012, 0.08, 0.03], [-0.045, 0.092, 0.018]]) m.boule(x, S + 0.012, z, k, k * 0.35, k, 10);
    // l'étoile du rang S
    m.poser(0.042, S + 0.168, -0.035, { rx: -0.08, rz: -0.08, e: 1.06 }, () => {
      m.or(metal).etoile(0, 0, 0, 0.165, 0.05, { creux: 0.54 });
      m.or(clair).etoile(0, 0, 0.026, 0.118, 0.02, { creux: 0.54 });
      m.or(metal).etoile(0, 0, 0.037, 0.07, 0.018, { creux: 0.54 });
      m.or(clair).etoile(0, 0, -0.026, 0.1, 0.02, { creux: 0.54 });
    });
    // un bout cassé
    m.peindre(accent, { brille: 0.1 }).poser(-0.095, S + 0.036, -0.03, { rz: Math.PI / 2, rx: 0.7 }, () => void tambour(m, 0, -0.022, 0, 0.024, 0.045, 0.005, 12));
  }),
  trophee(
    "tr-jungles",
    "La cloche des Jungles",
    { jeu: "jungles", quoi: "Un award remporté aux Jungles", but: 1, unite: "award" },
    "#17935a",
    [0.48, 0.38, 0.57],
    (m, [metal, clair, , accent, bouton]) => {
      // le tronc, en anneaux, sort d'un tapis de feuilles
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + 0.2;
        m.laque(nuance(accent, i % 2 ? 0.8 : 1)).poser(Math.cos(a) * 0.075, S + 0.012, Math.sin(a) * 0.075, { ry: -a }, () => void m.boule(0, 0, 0, 0.07, 0.014, 0.03, 10));
      }
      for (let i = 0; i < 6; i++) m.or(i % 2 ? clair : metal).tour(0, S + i * 0.027, 0, [[0.03 - i * 0.0012, 0], [0.041 - i * 0.002, 0.02], [0.033 - i * 0.0014, 0.03]], 14);
      // deux grandes palmes portent le plateau
      for (const s of [-1, 1]) {
        const os = (v: number): P3 => [s * (0.02 + 0.142 * Math.sin(v * 1.7) ** 0.62), S + 0.05 + 0.41 * v - 0.13 * v ** 4, 0.035 - 0.07 * v];
        queue(m.or(metal), [0, 0.2, 0.4, 0.6, 0.8, 1].map(os), (u) => 0.0125 - 0.006 * u, 7, 3);
        for (let i = 0; i < 9; i++) {
          const v = 0.24 + (i / 8) * 0.74;
          const [p, q] = [os(v), os(v + 0.02)];
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const [tx, ty] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
          const k = 0.034 + 0.024 * Math.sin(Math.PI * (0.2 + 0.7 * (i / 8)));
          // d'un côté elles se dressent vers l'arrière, de l'autre elles retombent vers l'avant
          for (const f of i === 8 ? [0] : [-1, 1]) {
            const d = [tx * 0.62 + f * -s * ty * 0.72, ty * 0.62 + f * s * tx * 0.72, -f * 0.3];
            const n = Math.hypot(...d);
            m.laque(nuance(accent, f > 0 ? 0.86 : 1.12));
            m.poser(p[0], p[1], p[2], { rx: 1.05, ry: -Math.asin(d[2] / n), rz: Math.atan2(d[1], d[0]) }, () => void m.boule(k * 0.9, 0, 0, k, 0.0085, 0.021, 8));
          }
        }
      }
      // le plateau
      const Y = S + 0.166;
      m.or(clair).tour(0, Y, 0, [[0, 0], [0.08, 0.002], [0.128, 0.012], [0.146, 0.02], [0.149, 0.026], [0.142, 0.03], [0.12, 0.022], [0, 0.02]], 32);
      m.or(metal).anneau(0, Y + 0.026, 0, 0.146, 0.0075, { seg: 32, coupe: 6 });
      // la cloche se soulève : dessous, une étoile qui brille
      m.lueur("#ffe28a", 0.9).poser(0.025, Y + 0.05, 0.066, { ry: 0.3, rx: -0.2 }, () => void m.etoile(0, 0, 0, 0.042, 0.022));
      m.poser(-0.012, Y + 0.052, -0.02, { rz: 0.1, rx: -0.26 }, () => {
        const R = 0.126;
        m.or(metal).tour(0, 0, 0, [[R + 0.004, 0.0], [R, 0.022], ...Array.from({ length: 10 }, (_, i): [number, number] => [Math.cos((i / 10) * 1.5708) * R * 0.985, 0.03 + Math.sin((i / 10) * 1.5708) * R * 0.98]), [0, 0.03 + R * 0.98]], 34);
        m.or(clair).anneau(0, 0.002, 0, R + 0.005, 0.0105, { seg: 34, coupe: 7 }).anneau(0, 0.028, 0, R - 0.002, 0.005, { seg: 34, coupe: 5 });
        m.or(clair).tour(0, 0.03 + R * 0.96, 0, [[0.034, 0], [0.032, 0.008], [0.013, 0.013], [0.012, 0.03]], 18);
        m.laque(bouton).boule(0, 0.03 + R + 0.044, 0, 0.031, 0.031, 0.031, 18);
        // une étoile gravée devant
        m.or(clair).poser(0, 0.03 + Math.sin(0.55) * R, Math.cos(0.55) * R, { rx: -0.55 }, () => void m.etoile(0, 0, 0, 0.046, 0.014));
      });
    },
    {
      couleurs: [
        ["#fbb93c", "#ffe08c", "#4d1a1c", "#17935a", "#e2352b"],
        ["#fbb93c", "#ffe08c", "#1d2b3f", "#e2453a", "#2f7fe0"],
        ["#fbb93c", "#ffe08c", "#3a1f4a", "#8a3fd0", "#19b98a"],
      ],
      lampe: { x: 0.03, y: 0.36, z: 0.12, c: [1.0, 0.78, 0.36], portee: 1.5, force: 0.55 },
      allume: true,
    },
  ),
  {
    id: "vitrine",
    nom: "Vitrine à trophées",
    rayon: "trophees",
    pose: "sol",
    l: 1.5,
    p: 0.54,
    h: 2.1,
    geste: "admirer",
    places: [{ x: 0, y: 0, z: 0.8, ry: Math.PI }],
    allume: true,
    lampe: { x: 0, y: 1.35, z: 0.42, c: [1.0, 0.78, 0.45], portee: 2.8, force: 0.8 },
    dessus: [0.13, 0.77, 1.41, 2.05].map((y) => ({ y, l: 1.32, p: 0.38 })),
    couleurs: [["#b3282d", "#f0b63a", "#1d5a5e"], ["#23606b", "#f0b63a", "#a8323a"], ["#efe2c8", "#f0b63a", "#8f2a3a"], ["#3a2b52", "#e9b7c4", "#1f1730"]],
    corps(m, [a, or, velours]) {
      m.laque(nuance(a, 0.7)).bloc(0, 0.03, 0, 0.7, 0.03, 0.21, 0.015);
      m.laque(a).bloc(0, 0.09, 0, 0.75, 0.04, 0.25, 0.03, { seg: 3 });
      // le fond de velours, à grosses côtes
      m.laque(a).bloc(0, 1.07, -0.232, 0.72, 0.96, 0.016, 0.01, { seg: 1 });
      m.tissu(velours);
      for (let i = 0; i < 11; i++) m.bloc((i - 5) * 0.126, 1.07, -0.205, 0.064, 0.95, 0.022, 0.02, { seg: 1, sans: "z-" });
      // le dos : trois panneaux bordés d'or
      for (const y of [0.45, 1.07, 1.69]) {
        m.or(or).bloc(0, y, -0.249, 0.63, 0.265, 0.006, 0.005, { seg: 1 });
        m.laque(nuance(a, 0.86)).bloc(0, y, -0.252, 0.615, 0.25, 0.008, 0.006, { seg: 1 });
      }
      // les étagères de verre, cerclées d'or, et leurs petites ampoules
      for (const y of [0.77, 1.41]) {
        for (const z of [-0.18, 0.226]) m.or(or).bloc(0, y - 0.016, z, 0.71, 0.013, 0.009, 0.006, { seg: 1 });
        for (const s of [-1, 1]) m.bloc(s * 0.712, y - 0.016, 0.02, 0.009, 0.013, 0.21, 0.006, { seg: 1 });
      }
      for (const y of [0.734, 1.374, 2.0])
        for (let i = 0; i < 6; i++) {
          m.or(or).boule((i - 2.5) * 0.23, y, 0.19, 0.022, 0.012, 0.022, 8);
          m.lueur("#fff0c4", 1).boule((i - 2.5) * 0.23, y - 0.018, 0.19, 0.018, 0.02, 0.018, 8);
        }
      // les montants, le toit
      m.or(or);
      for (const x of [-0.72, 0.72]) for (const z of [-0.222, 0.222]) {
        m.fut(x, 0.12, z, 0.02, 1.9, 0.006, 12);
        for (const y of [0.145, 0.755, 1.395, 1.99]) m.boule(x, y, z, 0.03, 0.02, 0.03, 8);
      }
      m.laque(a).bloc(0, 2.025, 0, 0.75, 0.025, 0.25, 0.02, { seg: 3 });
      m.or(or).bloc(0, 2.0, 0.24, 0.735, 0.009, 0.012, 0.006, { seg: 1 });
      // le fronton : un petit arc et son étoile
      m.laque(a).plaque(Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * Math.PI) * 0.26, Math.sin((i / 16) * Math.PI) * 0.1 - 0.02] as [number, number]), 0, 2.02, 0.243, 0.03, 0.01);
      m.or(or).etoile(0, 2.045, 0.266, 0.05, 0.022);
      // la porte : deux battants, leurs cadres et leurs boutons
      for (const s of [-1, 1]) {
        m.or(or).bloc(s * 0.012, 1.065, 0.238, 0.0085, 0.92, 0.008, 0.005, { seg: 1 });
        m.boule(s * 0.045, 1.09, 0.25, 0.018, 0.018, 0.018, 12);
      }
      for (const x of [-0.6, 0.6]) for (const z of [-0.14, 0.14]) m.or(or).boule(x, 0.018, z, 0.045, 0.02, 0.045, 12);
    },
    verre(m) {
      m.peindre("#bfe0e6", { brille: 1, ao: 0.3 });
      for (const s of [-1, 1]) {
        m.nappe((u, v) => [s * (0.022 + u * 0.68), 0.14 + v * 1.85, 0.238], 1, 1);
        m.nappe((u, v) => [s * 0.724, 0.14 + v * 1.85, (u - 0.5) * 0.41 * -s], 1, 1);
      }
      // les deux étagères : on voit au travers les trophées du dessous
      m.peindre("#d6f0f2", { brille: 1, ao: 0.75 });
      for (const y of [0.77, 1.41]) m.nappe((u, v) => [(u - 0.5) * 1.41, y - 0.002, 0.226 - v * 0.4], 1, 1);
      // deux reflets en biais
      m.peindre("#ffffff", { brille: 1, ao: 0.6 });
      for (const [x, w] of [[-0.5, 0.07], [-0.38, 0.025], [0.24, 0.07], [0.36, 0.025]]) m.nappe((u, v) => [x + u * w + v * 0.2, 1.45 + v * 0.42, 0.241], 1, 1);
    },
  },
  {
    id: "podium",
    nom: "Podium",
    rayon: "trophees",
    pose: "sol",
    l: 1.62,
    p: 0.62,
    h: 0.56,
    dessus: [{ y: 0.56, l: 0.46, p: 0.46 }, { y: 0.4, l: 0.46, p: 0.46, x: -0.535 }, { y: 0.27, l: 0.46, p: 0.46, x: 0.535 }],
    couleurs: [["#c8302f", "#f0b63a", "#fff1d8"], ["#2260c4", "#f0b63a", "#fff1d8"], ["#1d8a63", "#f0b63a", "#fff1d8"], ["#2d2838", "#f0b63a", "#e9546b"]],
    corps(m, [a, or, tapis]) {
      const marches: [number, number, number, string][] = [[0, 0.56, 1, "#fbb93c"], [-0.535, 0.4, 2, "#c3cdd7"], [0.535, 0.27, 3, "#c06a3c"]];
      for (const [x, h, n, metal] of marches) {
        const f = n === 1 ? 0.29 : 0.262;
        m.laque(nuance(a, 0.62)).bloc(x, 0.03, 0, f - 0.012, 0.03, f - 0.012, 0.015);
        m.laque(nuance(a, n === 1 ? 1.08 : 0.94)).bloc(x, h / 2 + 0.012, 0, f - 0.006, h / 2 - 0.036, f - 0.006, 0.03, { seg: 3 });
        // le plateau, son filet, son tapis rond
        m.or(metal).bloc(x, h - 0.03, 0, f, 0.022, f, 0.018, { seg: 3 });
        m.tissu(tapis).bloc(x, h - 0.007, 0, f - 0.035, 0.007, f - 0.035, 0.006, { seg: 1 });
        m.or(or).bloc(x, 0.062, 0, f + 0.002, 0.011, f + 0.002, 0.009, { seg: 1 });
        // une, deux ou trois étoiles, devant et derrière
        const R = n === 1 ? 0.125 : n === 2 ? 0.088 : 0.066;
        const y = (h - 0.05 + 0.07) / 2;
        for (const s of [1, -1])
          m.poser(x, y, s * (f - 0.004), { ry: s > 0 ? 0 : Math.PI }, () => {
            for (let i = 0; i < n; i++) m.or(metal).etoile((i - (n - 1) / 2) * R * 2.15, 0, 0, R, 0.05);
          });
      }
      // l'étincelle : deux petits clous sur les côtés
      m.or(or);
      for (const s of [-1, 1]) for (const z of [-0.14, 0, 0.14]) m.boule(s * 0.794, s < 0 ? 0.22 : 0.16, z, 0.014, 0.024, 0.024, 10);
    },
  },
  {
    id: "colonne",
    nom: "Colonne de marbre",
    rayon: "trophees",
    pose: "sol",
    l: 0.54,
    p: 0.54,
    h: 1.0,
    dessus: [{ y: 1.0, l: 0.46, p: 0.46 }],
    couleurs: [["#f4efe8", "#f0b63a", "#b9aeb0"], ["#2f6d5c", "#f0b63a", "#a9d8bf"], ["#33303c", "#f0b63a", "#d9b98a"], ["#e7a6a0", "#f0b63a", "#fff0ea"]],
    corps(m, [marbre, or, veine]) {
      m.laque(marbre).bloc(0, 0.045, 0, 0.26, 0.045, 0.26, 0.022, { seg: 2 });
      m.or(or).anneau(0, 0.115, 0, 0.185, 0.026, { seg: 28, coupe: 8 });
      m.laque(marbre).anneau(0, 0.155, 0, 0.168, 0.022, { seg: 28, coupe: 8 });
      // le fût cannelé, veiné, un peu renflé
      m.nappe((u, v) => {
        const a = u * TAU;
        const R = (0.158 - 0.024 * v + 0.012 * Math.sin(v * Math.PI)) * (1 - 0.075 * Math.abs(Math.sin(a * 6)) ** 0.7);
        return [Math.sin(a) * R, 0.15 + v * 0.63, Math.cos(a) * R];
      }, 96, 18, (u, v) => {
        const a = u * TAU;
        const f = Math.sin(a - v * 2.2 + 0.5 * Math.sin(a * 2 - v * 3));
        return melange(marbre, veine, Math.exp(-((f / 0.24) ** 2)) * 0.75);
      });
      m.peindre("#ffffff");
      // le chapiteau : une corbeille d'or, quatre volutes, la tablette
      m.or(or).anneau(0, 0.775, 0, 0.142, 0.017, { seg: 32, coupe: 8 });
      m.or(or).tour(0, 0.78, 0, [[0.13, 0], [0.135, 0.04], [0.16, 0.085], [0.205, 0.115]], 32);
      for (let i = 0; i < 8; i++) m.poser(0, 0.835, 0, { ry: (i / 8) * TAU }, () => void m.poser(0, 0, 0.148, { rx: 0.35 }, () => void m.boule(0, 0, 0, 0.034, 0.055, 0.016, 8)));
      for (let i = 0; i < 4; i++)
        m.poser(0, 0.872, 0, { ry: Math.PI / 4 + (i / 4) * TAU }, () => {
          m.poser(-0.028, 0, 0.215, { rz: Math.PI / 2 }, () => void tambour(m.or(or), 0, -0.056, 0, 0.042, 0.056, 0.01, 14));
          for (const s of [-1, 1]) m.or(nuance(or, 1.12)).boule(s * 0.028, 0, 0.215, 0.012, 0.018, 0.018, 10);
        });
      m.laque(marbre).bloc(0, 0.955, 0, 0.26, 0.045, 0.26, 0.022, { seg: 2 });
      m.or(or).bloc(0, 0.955, 0, 0.2635, 0.009, 0.2635, 0.006, { seg: 1 });
    },
  },
  {
    id: "etagere-trophees",
    nom: "Étagère à trophées",
    rayon: "trophees",
    pose: "mur",
    l: 1.72,
    p: 0.44,
    h: 0.5,
    dessus: [{ y: 0.09, l: 1.6, p: 0.38, z: 0.225 }],
    couleurs: [["#c22a2c", "#f0b63a", "#7d1a20"], ["#1f6f64", "#f0b63a", "#124640"], ["#f2e6cd", "#f0b63a", "#c9b48c"], ["#3b3350", "#e9b7c4", "#251f36"]],
    corps(m, [a, or, sombre]) {
      // la planche et son nez d'or
      m.peindre(a, { brille: 0.55 }).bloc(0, 0.055, 0.215, 0.83, 0.035, 0.205, 0.028, { seg: 3 });
      m.or(or).bloc(0, 0.055, 0.418, 0.8, 0.012, 0.014, 0.01, { seg: 2 });
      for (const s of [-1, 1]) m.or(or).boule(s * 0.835, 0.055, 0.215, 0.022, 0.03, 0.03, 12).bloc(s * 0.836, 0.055, 0.2, 0.006, 0.01, 0.17, 0.005, { seg: 1 });
      // la crédence, contre le mur, en vague, avec son étoile
      const crete = (x: number) => 0.13 + 0.115 * Math.exp(-((x / 0.2) ** 2)) + 0.035 * Math.exp(-(((Math.abs(x) - 0.72) / 0.08) ** 2));
      const pied = (x: number) => -0.02 - 0.09 * Math.exp(-(((Math.abs(x) - 0.56) / 0.1) ** 2)) - 0.075 * Math.exp(-((x / 0.24) ** 2));
      m.laque(sombre).nappe((u, v) => [(u - 0.5) * 1.6, pied((u - 0.5) * 1.6) * (1 - v) + crete((u - 0.5) * 1.6) * v, 0.026], 40, 2);
      const lisere = (f: (x: number) => number) => Array.from({ length: 41 }, (_, i): P3 => [(i / 40 - 0.5) * 1.6, f((i / 40 - 0.5) * 1.6), 0.018]);
      m.or(or).tube(lisere(crete), 0.015, 7).tube(lisere(pied), 0.012, 6);
      for (const s of [-1, 1]) m.baton([s * 0.8, -0.02, 0.018], [s * 0.8, 0.151, 0.018], 0.015, 8);
      m.or(or).etoile(0, 0.178, 0.036, 0.046, 0.022);
      // les consoles, en volute
      for (const x of [-0.56, 0.56]) {
        m.or(or).lien([[x, 0.02, 0.36], [x, -0.03, 0.375], [x, -0.075, 0.33], [x, -0.06, 0.27], [x, -0.03, 0.29]], 0.017, 8, 4);
        m.lien([[x, -0.07, 0.31], [x, -0.1, 0.22], [x, -0.16, 0.12], [x, -0.19, 0.05]], (u) => 0.02 + 0.008 * u, 9, 5);
        m.boule(x, -0.03, 0.29, 0.024, 0.024, 0.024, 10).boule(x, -0.19, 0.052, 0.034, 0.034, 0.028, 12);
      }
      // une petite frise de clous sous la planche
      for (let i = 0; i < 9; i++) m.or(or).boule((i - 4) * 0.045, -0.035 - 0.009 * (4 - Math.abs(i - 4)), 0.028, 0.011, 0.011, 0.009, 6);
    },
  },
  {
    id: "cadre-medailles",
    nom: "Cadre à médailles",
    rayon: "trophees",
    pose: "mur",
    l: 1.6,
    p: 0.12,
    h: 0.86,
    geste: "admirer",
    couleurs: [["#7d1f2b", "#f0b63a", "#5a3320"], ["#1f4a58", "#f0b63a", "#3d2a22"], ["#2e5a3c", "#f0b63a", "#4b2a1d"], ["#4a3568", "#f0b63a", "#2a2230"]],
    corps(m, [velours, or, bois]) {
      m.bois(bois).bloc(0, 0, 0.025, 0.79, 0.42, 0.025, 0.02, { seg: 2 });
      // le velours capitonné
      m.tissu(velours).nappe((u, v) => {
        const p = Math.abs(Math.sin((u * 5 + v * 2.5) * Math.PI) * Math.sin((u * 5 - v * 2.5) * Math.PI)) ** 0.55;
        return [(u - 0.5) * 1.42, (v - 0.5) * 0.68, 0.054 + 0.02 * p];
      }, 40, 20);
      // le cadre : quatre moulures de bois, un filet d'or
      for (const s of [-1, 1]) {
        m.bois(bois).bloc(0, s * 0.38, 0.055, 0.8, 0.05, 0.045, 0.03, { seg: 2 }).bloc(s * 0.75, 0, 0.055, 0.05, 0.43, 0.045, 0.03, { seg: 2 });
        m.or(or).baton([-0.7, s * 0.332, 0.075], [0.7, s * 0.332, 0.075], 0.014, 8).baton([s * 0.702, -0.33, 0.075], [s * 0.702, 0.33, 0.075], 0.014, 8);
        for (const t of [-1, 1]) m.or(or).poser(s * 0.75, t * 0.38, 0.1, { rz: Math.PI / 4 }, () => void m.etoile(0, 0, 0, 0.045, 0.024, { branches: 4, creux: 0.42 }));
      }
      // cinq médailles : la plus grande au milieu
      const M: [number, string, string, [string, string]][] = [[-0.52, "#c06a3c", "#f0b48a", ["#1f8a5c", "#fff1d8"]], [-0.27, "#b4bfca", "#f3f7fb", ["#2260c4", "#fff1d8"]], [0, "#fbb93c", "#ffe08c", ["#d9302c", "#fff1d8"]], [0.27, "#b4bfca", "#f3f7fb", ["#7a3cc4", "#ffd76a"]], [0.52, "#c06a3c", "#f0b48a", ["#e07a1f", "#fff1d8"]]];
      for (const [i, [x, metal, clair, [r1, r2]]] of M.entries()) {
        const g = i === 2 ? 1.5 : 1.2;
        const y = i === 2 ? -0.13 : i % 2 ? -0.1 : -0.06;
        const haut = 0.27;
        // le ruban en V, trois bandes, et sa barrette
        for (const s of [-1, 1])
          m.poser(x + s * 0.027 * g, (haut + y + 0.07 * g) / 2, 0.082 + (s > 0 ? 0.004 : 0), { rz: -s * 0.12 }, () => {
            const h = (haut - y - 0.07 * g) / 2 + 0.01;
            m.tissu(r1).bloc(0, 0, 0, 0.031 * g, h, 0.006, 0);
            m.tissu(r2).bloc(0, 0, 0.005, 0.011 * g, h - 0.002, 0.004, 0);
          });
        m.or(clair).bloc(x, haut, 0.09, 0.072 * g, 0.018, 0.014, 0.01, { seg: 1 });
        // la médaille
        m.or(clair).poser(x, y + 0.072 * g, 0.094, {}, () => void m.anneau(0, 0, 0, 0.017, 0.0055, { debout: true, seg: 12, coupe: 5 }));
        m.poser(x, y, 0.08, { rx: Math.PI / 2, e: g }, () => {
          tambour(m.or(metal), 0, -0.005, 0, 0.073, 0.022, 0.006, 22);
          m.or(clair).anneau(0, 0.017, 0, 0.063, 0.007, { seg: 22, coupe: 5 });
        });
        m.or(clair).poser(x, y, 0.08, { e: g }, () => void m.etoile(0, 0, 0.018, 0.04, 0.02, i % 2 ? { branches: 5 } : i === 2 ? {} : { branches: 6, creux: 0.6 }));
      }
    },
  },
];

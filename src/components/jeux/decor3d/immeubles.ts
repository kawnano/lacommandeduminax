/**
 * Les immeubles de ville en jouet, construits par le code : un tirage au hasard donne un immeuble différent à chaque fois
 * (largeur, étages, couleurs, toit, fenêtres, volets, balcons, fleurs, boutique, store, enseigne).
 * Même esprit que les figurines : plastique lisse, bords arrondis, couleurs franches (docs/design/modeles/LISEZMOI.md).
 *
 * Repère de l'immeuble : x le long de la façade (sens de lecture de l'enseigne), y vers le haut, z vers l'intérieur.
 * La façade est en z = 0, ce qui dépasse sur le trottoir (stores, balcons, corniches) est en z < 0. Unités du jeu.
 */
import { hex, Maillage, melange, type Couleur, type Vec3 } from "./maillage";

export type Hasard = () => number;
export function hasard(graine: number): Hasard {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Les couleurs, prises aux figurines : murs pastel, détails francs. */
export const MURS = ["#f6c3bb", "#f1e8d6", "#f7d978", "#cde8c4", "#bfe1f2", "#e4d3f2", "#fff0b0", "#e7f1cc", "#f4dcc4", "#d9e4ea", "#d4603f", "#e9823f", "#7f97b8"];
export const FRANCHES = ["#c62a1b", "#f2c230", "#2b3f7a", "#2f9e6e", "#3b6fb6", "#7b5cff", "#e08a1e", "#1d2733"];
export const ENSEIGNES = ["CAFÉ", "BANQUE", "TABAC", "IMPÔTS", "BOULANGERIE", "PHARMACIE", "MERCATO", "PRESSING", "SNACK", "LOTO", "HUISSIER", "FROMAGES", "BARBIER", "PRIMEUR", "FLEURS", "OPTIQUE", "LIBRAIRIE", "BIJOUX"];

export type Immeuble = { maillage: Maillage; largeur: number; haut: number; enseigne: number };

const BLANC = hex("#f7f4ec"),
  VERRE = hex("#3a6184"),
  VITRINE = hex("#efe4cc"),
  ZINC = hex("#5f7a96"),
  TUILE = hex("#c4502e"),
  POT = hex("#d0703c"),
  SOMBRE = hex("#263038");

/**
 * Un immeuble au hasard. `enseigne(i, rapport)` donne la zone de la texture des enseignes où est écrit le nom n° i,
 * pour un bandeau de ce rapport largeur / hauteur. `simple` : le même immeuble, sans arrondis, pour le voir de loin.
 */
export function immeuble(h: Hasard, enseigne: (i: number, rapport: number) => readonly [number, number, number, number], simple = false): Immeuble {
  const m = new Maillage(simple);
  const choix = <T>(l: readonly T[]) => l[Math.floor(h() * l.length)];
  const L = choix([3.2, 3.6, 4, 4.4, 4.8, 5.2]);
  const NE = 1 + Math.floor(h() * (L > 4 ? 4 : 3));
  const NF = Math.max(1, Math.round((L - 0.7) / 1.3));
  const brique = h() < 0.18;
  const mur = hex(brique ? choix(["#c8553a", "#b9583f", "#a9503a"]) : choix(MURS));
  const accent = hex(choix(FRANCHES));
  const bois = hex(choix(FRANCHES));
  const cadre = h() < 0.75 ? BLANC : accent;
  const porte = hex(choix(FRANCHES));
  const toile = hex(choix(FRANCHES.slice(0, 7)));
  const toit = choix([0, 0, 1, 1, 2, 3]); // zinc et lucarnes, tuiles, terrasse, pignon sur rue
  const volets = h() < 0.6;
  const fleurs = h() < 0.45;
  const balcon = choix([0, 0, 1, 2]); // sans, balconnets, balcon filant au 1er
  const pierre = !brique && h() < 0.3;
  const store = h() < 0.75;
  const nom = Math.floor(h() * ENSEIGNES.length);
  const hx = L / 2;
  const HM = 2.1 + NE * 1.05 + 0.25; // haut de la corniche
  const P = 6; // profondeur de l'immeuble : les pignons se voient
  const B = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Couleur, r = 0.03, o = {}) =>
    m.boite([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], c, r, o);

  // Le corps de l'immeuble, derrière la façade
  B(-hx, hx, 0, HM, 0.15, P, melange(mur, [0, 0, 0], 0.04), 0.05);

  /* ---------- Les étages ---------- */
  const pas = (L - 0.5) / NF,
    wx = Math.min(0.3, pas * 0.25),
    wy = 0.36;
  const cx = (i: number) => -hx + 0.25 + pas * (i + 0.5);
  const fond = 0.1; // profondeur de l'embrasure : assez peu pour voir les vitres de biais, depuis la rue
  for (let j = 0; j < NE; j++) {
    const y0 = 2.1 + j * 1.05,
      y1 = y0 + 1.05,
      cy = y0 + 0.5;
    // le mur autour des fenêtres : bandeau dessous, dessus, et trumeaux entre elles
    B(-hx, hx, y0, cy - wy, 0, 0.15, mur, 0.02);
    B(-hx, hx, cy + wy, y1, 0, 0.15, mur, 0.02);
    for (let i = 0; i <= NF; i++) {
      const a = i === 0 ? -hx : cx(i - 1) + wx,
        b = i === NF ? hx : cx(i) - wx;
      if (b > a) B(a, b, cy - wy, cy + wy, 0, 0.15, mur, 0.02);
    }
    for (let i = 0; i < NF; i++) {
      const x = cx(i);
      const allume = h() < 0.55 ? 1 : 0;
      // le verre au fond de l'embrasure, et ses croisillons
      B(x - wx, x + wx, cy - wy, cy + wy, fond, fond + 0.02, VERRE, 0, { g: 0.95, lum: allume });
      B(x - 0.022, x + 0.022, cy - wy, cy + wy, fond - 0.04, fond, cadre, 0);
      B(x - wx, x + wx, cy + 0.08, cy + 0.12, fond - 0.04, fond, cadre, 0);
      // l'encadrement et l'appui, qui dépassent du mur
      const e = 0.07;
      B(x - wx - e, x - wx, cy - wy, cy + wy + e, -0.05, 0.05, cadre, 0.025);
      B(x + wx, x + wx + e, cy - wy, cy + wy + e, -0.05, 0.05, cadre, 0.025);
      B(x - wx - e, x + wx + e, cy + wy, cy + wy + e + (pierre ? 0.06 : 0), -0.06, 0.05, cadre, 0.03);
      B(x - wx - 0.11, x + wx + 0.11, cy - wy - 0.07, cy - wy, -0.12, 0.05, cadre, 0.03);
      if (volets) {
        const vc = cadre === BLANC ? accent : hex(choix(FRANCHES));
        for (const s of [-1, 1]) {
          const a = x + s * (wx + e + 0.02);
          const sw = Math.min(0.28, (pas - 2 * wx - 2 * e) / 2 - 0.04);
          B(Math.min(a, a + s * sw), Math.max(a, a + s * sw), cy - wy, cy + wy + 0.03, -0.06, -0.01, vc, 0.03);
          for (let k = 1; k < 5; k++) B(Math.min(a, a + s * sw) + 0.03, Math.max(a, a + s * sw) - 0.03, cy - wy + k * 0.15 - 0.01, cy - wy + k * 0.15 + 0.01, -0.075, -0.06, melange(vc, [0, 0, 0], 0.18), 0);
        }
      }
      if (balcon === 1) {
        B(x - wx - 0.12, x + wx + 0.12, cy - wy - 0.08, cy - wy - 0.02, -0.3, 0, cadre, 0.02);
        B(x - wx - 0.12, x + wx + 0.12, cy - 0.02, cy + 0.02, -0.3, -0.26, SOMBRE, 0, { g: 0.6 });
        for (let k = 0; k <= 6; k++) {
          const bx = x - wx - 0.1 + ((2 * wx + 0.2) * k) / 6;
          B(bx - 0.012, bx + 0.012, cy - wy - 0.02, cy, -0.29, -0.27, SOMBRE, 0, { g: 0.6 });
        }
      } else if (fleurs) {
        B(x - wx - 0.02, x + wx + 0.02, cy - wy - 0.02, cy - wy + 0.12, -0.24, -0.1, POT, 0.04);
        const nb = Math.max(3, Math.round((wx * 2) / 0.13));
        for (let k = 0; k < nb; k++) {
          const bx = x - wx + 0.05 + ((2 * wx - 0.1) * k) / (nb - 1);
          m.boule([bx, cy - wy + 0.17, -0.17], 0.075, h() < 0.5 ? hex("#d62f22") : h() < 0.5 ? hex("#f2c230") : hex("#4f9a3c"), { g: 0.4 }, 2);
        }
      }
    }
    // balcon filant au premier étage
    if (balcon === 2 && j === 0) {
      B(-hx + 0.05, hx - 0.05, cy - wy - 0.1, cy - wy - 0.02, -0.38, 0, cadre, 0.03);
      B(-hx + 0.05, hx - 0.05, cy + 0.0, cy + 0.04, -0.37, -0.33, SOMBRE, 0.015, { g: 0.6 });
      const nb = Math.round((L - 0.1) / 0.16);
      for (let k = 0; k <= nb; k++) {
        const bx = -hx + 0.06 + ((L - 0.12) * k) / nb;
        B(bx - 0.012, bx + 0.012, cy - wy - 0.02, cy, -0.36, -0.34, SOMBRE, 0, { g: 0.6 });
      }
    }
  }
  // chaînages d'angle en pierre
  if (pierre)
    for (let y = 2.1, k = 0; y < HM - 0.3; y += 0.42, k++)
      for (const s of [-1, 1]) {
        const lg = k % 2 ? 0.28 : 0.42;
        B(s < 0 ? -hx : hx - lg, s < 0 ? -hx + lg : hx, y + 0.02, y + 0.38, -0.04, 0.05, melange(mur, [1, 1, 1], 0.45), 0.04);
      }

  /* ---------- Le rez-de-chaussée : la boutique ---------- */
  const vx0 = -hx + 0.3,
    vx1 = hx - 1.25,
    px = hx - 0.72;
  B(-hx, hx, 0, 0.22, -0.06, 0.15, melange(bois, [0.15, 0.15, 0.15], 0.5), 0.04); // soubassement
  B(-hx, hx, 1.55, 2.1, -0.04, 0.15, bois, 0.04); // le haut de la devanture
  B(-hx, vx0, 0.22, 1.55, -0.04, 0.15, bois, 0.04);
  B(vx1, px - 0.38, 0.22, 1.55, -0.04, 0.15, bois, 0.04);
  B(px + 0.38, hx, 0.22, 1.55, -0.04, 0.15, bois, 0.04);
  B(vx0, vx1, 0.22, 0.4, -0.04, 0.15, bois, 0.03);
  B(vx0, vx1, 0.4, 1.55, 0.12, 0.14, VITRINE, 0, { g: 0.5, lum: 1 });
  // l'étalage derrière la vitrine : des produits de couleur
  for (let x = vx0 + 0.15; x < vx1 - 0.12; x += 0.26) if (h() < 0.85) B(x - 0.09, x + 0.09, 0.62, 0.8 + h() * 0.25, 0.02, 0.11, hex(choix(["#d62f22", "#f2c230", "#3b6fb6", "#f7f4ec", "#2f9e6e", "#e08a1e"])), 0.035, { g: 0.45 });
  B(vx0, vx1, 0.58, 0.62, -0.01, 0.12, melange(bois, [1, 1, 1], 0.4), 0);
  // la porte
  B(px - 0.38, px + 0.38, 0.22, 1.55, 0.06, 0.15, porte, 0.03);
  B(px - 0.2, px + 0.2, 0.75, 1.4, 0.04, 0.06, VERRE, 0.04, { g: 0.95, lum: 0.8 });
  m.boule([px + 0.27, 0.8, 0.02], 0.045, hex("#f2c230"), { g: 0.8 });
  // l'enseigne : le nom écrit sur le bandeau
  B(-hx + 0.2, hx - 0.2, 1.62, 1.9, -0.11, -0.02, melange(bois, [0.08, 0.1, 0.12], 0.55), 0.04, { uv: enseigne(nom, (L - 0.4) / 0.28), g: 0.4 });
  // le store : une toile rayée qui avance au-dessus de la vitrine, et son bord en festons
  if (store) {
    const ang = Math.atan2(0.3, 0.5),
      ca = Math.cos(ang),
      sa = Math.sin(ang);
    const axes: readonly [Vec3, Vec3, Vec3] = [
      [1, 0, 0],
      [0, ca, -sa],
      [0, sa, ca],
    ];
    const nb = Math.max(4, Math.round((vx1 - vx0 + 0.2) / 0.22));
    const w = (vx1 - vx0 + 0.2) / nb;
    for (let k = 0; k < nb; k++) {
      const c = k % 2 ? BLANC : toile;
      const x = vx0 - 0.1 + w * (k + 0.5);
      m.boite([x, 1.41, -0.25], [w / 2, 0.02, 0.29], c, 0.015, { axes, g: 0.3 });
      m.boite([x, 1.21, -0.52], [w / 2, 0.08, 0.02], c, 0.02, { g: 0.3 });
      m.boule([x, 1.13, -0.52], w / 2.05, c, { g: 0.3 });
    }
  }

  /* ---------- Bandeau, corniche et toit ---------- */
  B(-hx - 0.02, hx + 0.02, 2.02, 2.14, -0.1, 0.15, cadre === BLANC ? BLANC : melange(mur, [1, 1, 1], 0.5), 0.04);
  B(-hx - 0.06, hx + 0.06, HM - 0.18, HM, -0.18, 0.3, cadre, 0.06);
  B(-hx, hx, HM - 0.3, HM - 0.18, -0.08, 0.3, cadre, 0.03);
  let haut = HM;
  if (toit === 0) {
    // brisis en zinc, presque droit, avec des lucarnes ; terrasson par-dessus
    m.prisme(
      [
        [0.2, HM],
        [P, HM],
        [P, HM + 0.95],
        [0.75, HM + 0.95],
      ],
      -hx + 0.08,
      hx - 0.08,
      ZINC,
      melange(mur, [0, 0, 0], 0.1),
      { g: 0.5 },
      "x",
    );
    for (let i = 0; i < NF; i++) {
      const x = cx(i);
      B(x - 0.24, x + 0.24, HM, HM + 0.6, 0.1, 0.9, cadre, 0.05);
      m.boite([x, HM + 0.6, 0.5], [0.24, 0.24, 0.4], cadre, 0.24);
      B(x - 0.13, x + 0.13, HM + 0.14, HM + 0.52, 0.08, 0.1, VERRE, 0.04, { g: 0.95, lum: h() < 0.3 ? 1 : 0 });
    }
    haut = HM + 0.95;
  } else if (toit === 1) {
    m.prisme(
      [
        [-0.25, HM - 0.05],
        [P + 0.25, HM - 0.05],
        [P / 2, HM + 1.6],
      ],
      -hx - 0.1,
      hx + 0.1,
      TUILE,
      mur,
      { g: 0.35 },
      "x",
    );
    for (let k = 1; k < 5; k++) {
      const t = k / 5;
      B(-hx - 0.1, hx + 0.1, HM - 0.05 + 1.65 * t - 0.03, HM - 0.05 + 1.65 * t, -0.25 + (P / 2 + 0.25) * t - 0.03, -0.25 + (P / 2 + 0.25) * t + 0.03, melange(TUILE, [0, 0, 0], 0.15), 0.01);
    }
    haut = HM + 1.6;
  } else if (toit === 2) {
    B(-hx, hx, HM, HM + 0.32, 0, P, mur, 0.04);
    B(-hx - 0.03, hx + 0.03, HM + 0.32, HM + 0.4, -0.05, P, cadre, 0.03);
    haut = HM + 0.4;
  } else {
    // pignon sur rue : un triangle au-dessus de la corniche, avec son œil-de-bœuf
    const g = L * 0.32;
    m.prisme(
      [
        [-hx, HM],
        [hx, HM],
        [0, HM + g],
      ],
      0,
      P,
      mur,
      mur,
      {},
    );
    for (const s of [-1, 1]) {
      const ang = Math.atan2(g, hx),
        ca = Math.cos(ang),
        sa = Math.sin(ang);
      const axes: readonly [Vec3, Vec3, Vec3] = [
        [ca * -s, sa, 0],
        [sa * s, ca, 0],
        [0, 0, 1],
      ];
      m.boite([(s * hx) / 2, HM + g / 2 + 0.06, P / 2 - 0.15], [Math.hypot(hx, g) / 2 + 0.15, 0.08, P / 2 + 0.2], TUILE, 0.05, { axes, g: 0.35 });
    }
    m.boite([0, HM + g * 0.42, -0.02], [0.27, 0.27, 0.05], cadre, 0.27);
    m.boite([0, HM + g * 0.42, -0.06], [0.2, 0.2, 0.02], VERRE, 0.2, { g: 0.95, lum: h() < 0.4 ? 1 : 0 });
    haut = HM + g + 0.1;
  }
  // cheminées
  if (toit < 2)
    for (const s of [-1, 1]) {
      if (h() < 0.3) continue;
      const x = s * (hx - 0.6),
        y = toit === 0 ? HM + 0.95 : HM + 1.35;
      B(x - 0.22, x + 0.22, y - 0.4, y + 0.55, 2.2, 2.6, toit === 1 ? mur : cadre, 0.06);
      B(x - 0.26, x + 0.26, y + 0.5, y + 0.6, 2.15, 2.65, BLANC, 0.04);
      for (const d of [-0.09, 0.09]) B(x + d - 0.055, x + d + 0.055, y + 0.6, y + 0.78, 2.35, 2.45, POT, 0.05);
      haut = Math.max(haut, y + 0.78);
    }
  return { maillage: m, largeur: L, haut, enseigne: nom };
}

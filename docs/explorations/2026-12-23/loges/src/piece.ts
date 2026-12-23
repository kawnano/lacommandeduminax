/**
 * Les murs et les sols d'une loge, en vrai volume : chaque latte, chaque brique, chaque moulure est modelée.
 * Un mur est dans le plan z = 0, tourné vers +z, x de -L/2 à L/2, y de 0 à H ; il a 0,22 d'épaisseur derrière.
 */
import { hasard, melange, nuance, type P3, type Volume } from "./volume";

export type Revetement = {
  id: string;
  nom: string;
  /** Trois pastilles pour le choisir, et les couleurs du dessin. */
  couleurs: readonly (readonly string[])[];
  faire: (m: Volume, l: number, h: number, c: readonly string[]) => void;
  prix?: number;
};
export const EP = 0.22;

/** Le mur nu derrière le motif, et son chant arrondi en haut. */
function fond(m: Volume, l: number, h: number, c: string, tranche: string) {
  m.peindre(c, { brille: 0.12 }).quad(m.som(-l / 2, 0, 0, 0, 0, 1), m.som(l / 2, 0, 0, 0, 0, 1), m.som(l / 2, h, 0, 0, 0, 1), m.som(-l / 2, h, 0, 0, 0, 1));
  m.peindre(tranche, { brille: 0.35 }).bloc(0, h / 2, -EP / 2 - 0.005, l / 2 + 0.001, h / 2, EP / 2 - 0.004, 0.02, { sans: "z+" });
  m.bloc(0, h + 0.02, -EP / 2 + 0.02, l / 2 + 0.001, 0.06, EP / 2 + 0.05, 0.05);
}
function plinthe(m: Volume, l: number, c: string, h = 0.2) {
  m.peindre(c, { brille: 0.4 }).bloc(0, h / 2, 0.03, l / 2, h / 2, 0.045, 0.03, { sans: "z-" });
}
const cadre = (m: Volume, x: number, y: number, hx: number, hy: number, r: number) => {
  const p: P3[] = [[x - hx, y - hy, 0.01], [x + hx, y - hy, 0.01], [x + hx, y + hy, 0.01], [x - hx, y + hy, 0.01]];
  for (let i = 0; i < 4; i++) m.baton(p[i], p[(i + 1) % 4], r, 6);
};

export const MURS: readonly Revetement[] = [
  {
    id: "rayures",
    nom: "Papier rayé",
    couleurs: [
      ["#f2c14e", "#f7d47d", "#7a3b2e", "#fff4d6"],
      ["#e58a8a", "#efa5a2", "#8f2f35", "#fff0ea"],
      ["#7fb5a8", "#97c8bb", "#22564f", "#f4f1e2"],
      ["#5b6cab", "#7080bd", "#2a315f", "#f3ecd8"],
    ],
    faire(m, l, h, [a, b, bois, clair]) {
      fond(m, l, h, a, bois);
      const n = Math.round(l / 0.42);
      m.peindre(b, { brille: 0.1 });
      for (let i = 0; i < n; i += 2) m.bloc(-l / 2 + ((i + 0.5) * l) / n, (h + 1.05) / 2, 0.004, l / n / 2, (h - 1.05) / 2, 0.012, 0.006, { seg: 1, sans: "z-" });
      // le soubassement : des panneaux de bois et leur cimaise
      m.peindre(bois, { brille: 0.42 }).bloc(0, 0.52, 0.01, l / 2, 0.52, 0.02, 0.01, { sans: "z-" });
      const k = Math.round(l / 0.95);
      for (let i = 0; i < k; i++) {
        const x = -l / 2 + ((i + 0.5) * l) / k;
        m.peindre(nuance(bois, 1.14), { brille: 0.45 }).bloc(x, 0.58, 0.03, l / k / 2 - 0.1, 0.3, 0.025, 0.02, { sans: "z-" });
      }
      m.peindre(clair, { brille: 0.4 }).bloc(0, 1.07, 0.04, l / 2, 0.045, 0.05, 0.03, { sans: "z-" });
      plinthe(m, l, nuance(bois, 0.8) as unknown as string);
      m.peindre(clair, { brille: 0.4 }).bloc(0, h - 0.07, 0.04, l / 2, 0.07, 0.06, 0.04, { sans: "z-" });
    },
  },
  {
    id: "capiton",
    nom: "Velours capitonné",
    couleurs: [
      ["#a3202c", "#f0b63a", "#5e1119"],
      ["#1f6a5a", "#f0b63a", "#113f36"],
      ["#4c2f7d", "#e9c26a", "#2b1a4b"],
      ["#d6819a", "#fff0d8", "#96415c"],
    ],
    faire(m, l, h, [a, or, sombre]) {
      fond(m, l, h, sombre, sombre);
      const nx = Math.round(l / 0.62);
      const ny = 5;
      const dx = l / nx;
      const dy = (h - 0.5) / ny;
      const bosse = (u: number, v: number) => {
        // losanges : la somme et la différence des deux sens
        const p = Math.abs(Math.sin(((u + v) * Math.PI) / 1)) * Math.abs(Math.sin(((u - v) * Math.PI) / 1));
        return Math.pow(p, 0.42) * 0.1;
      };
      m.peindre(a, { brille: 0.16 });
      m.nappe((u, v) => [(u - 0.5) * l, 0.25 + v * (h - 0.5), bosse(u * nx, v * ny) * Math.min(1, Math.min(u, 1 - u) * nx * 4) + 0.004], nx * 8, ny * 8);
      m.or(or);
      for (let j = 0; j <= ny * 2; j++) for (let i = 0; i <= nx * 2; i++) if ((i + j) % 2 === 0 && j > 0 && j < ny * 2) m.boule(-l / 2 + (i * dx) / 2, 0.25 + (j * dy) / 2, 0.02, 0.032, 0.032, 0.022, 8);
      m.bloc(0, 0.25, 0.07, l / 2, 0.045, 0.075, 0.04, { sans: "z-" }).bloc(0, h - 0.25, 0.07, l / 2, 0.045, 0.075, 0.04, { sans: "z-" });
      plinthe(m, l, sombre, 0.23);
      m.peindre(sombre, { brille: 0.4 }).bloc(0, h - 0.11, 0.03, l / 2, 0.11, 0.04, 0.03, { sans: "z-" });
    },
  },
  {
    id: "briques",
    nom: "Briques",
    couleurs: [
      ["#b5533c", "#e8d9c4", "#4a2a24"],
      ["#e9e2d4", "#c9c0b0", "#6d6459"],
      ["#4a5a78", "#2b3650", "#202940"],
    ],
    faire(m, l, h, [a, joint, bois]) {
      fond(m, l, h, joint, bois);
      const R = hasard(7);
      const nh = 0.24;
      const nl = 0.56;
      for (let j = 0; j * nh < h - 0.02; j++) {
        const y = j * nh + nh / 2;
        const deca = j % 2 ? nl / 2 : 0;
        for (let i = -1; i * nl < l; i++) {
          const x0 = Math.max(-l / 2, -l / 2 + i * nl + deca);
          const x1 = Math.min(l / 2, -l / 2 + (i + 1) * nl + deca);
          if (x1 - x0 < 0.08) continue;
          const t = R();
          m.peindre(nuance(a, 0.86 + t * 0.26), { brille: 0.16 }).bloc((x0 + x1) / 2, y, 0.012 + R() * 0.012, (x1 - x0) / 2 - 0.018, nh / 2 - 0.018, 0.035, 0.02, { seg: 1, sans: "z-" });
        }
      }
      plinthe(m, l, bois, 0.16);
    },
  },
  {
    id: "boiseries",
    nom: "Moulures dorées",
    couleurs: [
      ["#1f6a5a", "#f0b63a", "#184f44", "#f3e6cd"],
      ["#33406f", "#f0b63a", "#232c52", "#f3e6cd"],
      ["#efe4d2", "#e2ab3a", "#cdbfa8", "#ffffff"],
      ["#7a2c46", "#f0b63a", "#551b30", "#f8e3d2"],
    ],
    faire(m, l, h, [a, or, sombre, clair]) {
      fond(m, l, h, a, sombre);
      const k = Math.max(3, Math.round(l / 1.35));
      for (let i = 0; i < k; i++) {
        const x = -l / 2 + ((i + 0.5) * l) / k;
        const d = l / k / 2 - 0.13;
        m.peindre(nuance(a, 1.1), { brille: 0.3 }).bloc(x, 2.18, 0.006, d - 0.05, 0.92, 0.02, 0.015, { sans: "z-" }).bloc(x, 0.66, 0.006, d - 0.05, 0.28, 0.02, 0.015, { sans: "z-" });
        m.or(or);
        cadre(m, x, 2.18, d, 0.97, 0.022);
        cadre(m, x, 0.66, d, 0.33, 0.022);
        m.boule(x, 3.15, 0.03, 0.055, 0.055, 0.04, 10);
      }
      m.peindre(clair, { brille: 0.4 }).bloc(0, 1.12, 0.03, l / 2, 0.05, 0.05, 0.03, { sans: "z-" });
      m.bloc(0, h - 0.1, 0.05, l / 2, 0.1, 0.09, 0.05, { sans: "z-" });
      m.or(or).bloc(0, h - 0.23, 0.03, l / 2, 0.02, 0.05, 0.02, { sans: "z-" });
      plinthe(m, l, clair, 0.24);
    },
  },
  {
    id: "planches",
    nom: "Cabane en bois",
    couleurs: [
      ["#c58a50", "#8a5a33", "#6d4427"],
      ["#8c6a55", "#5f4637", "#49352a"],
      ["#e4c79b", "#b48f63", "#8d6b45"],
    ],
    faire(m, l, h, [a, b, bois]) {
      fond(m, l, h, b, bois);
      const R = hasard(3);
      const n = 11;
      const d = h / n;
      for (let j = 0; j < n; j++) {
        const coupe = -l / 2 + l * (0.25 + 0.5 * R());
        for (const [x0, x1] of [[-l / 2, coupe], [coupe, l / 2]]) {
          m.peindre(nuance(a, 0.88 + R() * 0.24), { brille: 0.24 }).bloc((x0 + x1) / 2, (j + 0.5) * d, 0.02, (x1 - x0) / 2 - 0.006, d / 2 - 0.008, 0.045, 0.035, { sans: "z-" });
          m.peindre(bois, { brille: 0.6, metal: 0.6 });
          for (const x of [x0 + 0.1, x1 - 0.1]) m.boule(x, (j + 0.5) * d, 0.062, 0.022, 0.022, 0.014, 6);
        }
      }
      for (const x of [-l / 2 + 0.11, l / 2 - 0.11]) m.peindre(nuance(b, 1.08), { brille: 0.24 }).bloc(x, h / 2, 0.07, 0.1, h / 2, 0.07, 0.04, { sans: "z-" });
      plinthe(m, l, bois, 0.18);
    },
  },
  {
    id: "roche",
    nom: "Roche de la mine",
    couleurs: [
      ["#6f5a8c", "#8b74ab", "#7a4c2b", "#ffd267"],
      ["#7c6a5a", "#988472", "#6b4326", "#7fe3ff"],
      ["#4e6470", "#688190", "#6b4326", "#ff9d6b"],
    ],
    faire(m, l, h, [a, b, bois, gemme]) {
      fond(m, l, h, a, nuance(a, 0.72) as unknown as string);
      const R = hasard(12);
      // De gros blocs taillés qui se chevauchent
      const nx = Math.round(l / 0.8);
      const ny = 5;
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const x = -l / 2 + ((i + 0.5 + (j % 2 ? 0.18 : -0.18)) * l) / nx;
          const y = ((j + 0.5) * h) / ny;
          const hx = l / nx / 2 + 0.03 + R() * 0.06;
          const hy = h / ny / 2 + 0.02 + R() * 0.05;
          const px = Math.max(-l / 2 + hx, Math.min(l / 2 - hx, x));
          m.peindre(melange(a, b, R()), { brille: 0.22 }).poser(px, Math.min(h - hy, Math.max(hy, y)), 0, { rz: (R() - 0.5) * 0.14, ry: (R() - 0.5) * 0.24 }, () => void m.bloc(0, 0, 0, hx - 0.03, hy - 0.03, 0.09 + R() * 0.09, 0.075, { seg: 1, sans: "z-" }));
        }
      // Des pierres qui brillent
      for (let i = 0; i < Math.round(l * 1.1); i++) {
        const x = (R() - 0.5) * (l - 0.8);
        const y = 0.7 + R() * (h - 1.2);
        m.peindre(gemme, { brille: 0.9, braise: 0.06 });
        for (let k = 0; k < 3; k++) m.poser(x + (R() - 0.5) * 0.16, y + (R() - 0.5) * 0.12, 0.16, { rz: R() * 3, rx: 1.1 + R() * 0.6 }, () => void m.tour(0, 0, 0, [[0.045, 0], [0.055, 0.07], [0, 0.15]], 5));
      }
      // Les étais
      for (const x of [-l / 2 + 0.16, l / 2 - 0.16]) m.peindre(bois, { brille: 0.24 }).bloc(x, h / 2 - 0.1, 0.16, 0.12, h / 2 - 0.1, 0.12, 0.04);
      m.peindre(nuance(bois, 1.12), { brille: 0.24 }).bloc(0, h - 0.17, 0.18, l / 2 - 0.02, 0.14, 0.14, 0.05);
      m.acier("#8d8a90");
      for (const x of [-l / 2 + 0.16, l / 2 - 0.16]) for (const q of [-0.06, 0.06]) m.boule(x + q, h - 0.17 + q, 0.325, 0.03, 0.03, 0.02, 6);
    },
  },
  {
    id: "nuit",
    nom: "Ciel étoilé",
    couleurs: [
      ["#27336b", "#ffe08a", "#1a2350", "#3a4a8c"],
      ["#3b2a63", "#ffc6e0", "#281b47", "#523c84"],
      ["#17454d", "#fff2b0", "#0f3037", "#235f68"],
    ],
    faire(m, l, h, [a, etoile, bois, colline]) {
      fond(m, l, h, a, bois);
      const R = hasard(5);
      for (let i = 0; i < l * 4.2; i++) {
        const x = -l / 2 + 0.25 + ((i * 0.618034) % 1) * (l - 0.5);
        const y = 1.25 + R() * (h - 1.55);
        const r = 0.05 + R() * R() * 0.11;
        m.lueur(etoile, 0.32 + R() * 0.4).etoile(x, y, 0.03, r, 0.05, { tour: R(), creux: 0.52 });
      }
      // Des collines au bas du mur, en deux épaisseurs
      for (const [k, haut, z, amp] of [[1, 0.95, 0.02, 0.28], [0.72, 0.6, 0.05, 0.2]] as const) {
        const contour: [number, number][] = [[-l / 2, 0]];
        contour.push([l / 2, 0]);
        for (let i = 40; i >= 0; i--) contour.push([-l / 2 + (i / 40) * l, haut + Math.sin((i / 40) * l * 1.4 + haut * 9) * amp * 0.6 + Math.sin((i / 40) * l * 0.6 + 2) * amp * 0.5]);
        const c = nuance(colline, k);
        m.peindre(c, { brille: 0.12 });
        for (let i = 2; i < contour.length - 1; i++) {
          const [x1, y1] = contour[i];
          const [x0, y0] = contour[i + 1];
          m.quad(m.som(x0, 0, z, 0, 0, 1), m.som(x1, 0, z, 0, 0, 1), m.som(x1, y1, z, 0, 0, 1), m.som(x0, y0, z, 0, 0, 1));
          m.quad(m.som(x0, y0, z, 0, 0.8, 0.6), m.som(x1, y1, z, 0, 0.8, 0.6), m.som(x1, y1, 0, 0, 1, 0), m.som(x0, y0, 0, 0, 1, 0));
        }
      }
      plinthe(m, l, bois, 0.16);
    },
  },
  {
    id: "carreaux",
    nom: "Carrelage",
    couleurs: [
      ["#e9efe9", "#3f8f86", "#c9d5cf", "#276059"],
      ["#fbf0e2", "#d8583f", "#e3d3bf", "#8c3222"],
      ["#e7ecf6", "#3b62b8", "#c4cfe2", "#263f7c"],
    ],
    faire(m, l, h, [a, b, joint, sombre]) {
      fond(m, l, h, joint, sombre);
      const n = Math.round(l / 0.36);
      const d = l / n;
      const R = hasard(9);
      for (let j = 0; j * d < h - 0.05; j++)
        for (let i = 0; i < n; i++) {
          const y = (j + 0.5) * d;
          const dy = Math.min(d, h - j * d);
          const frise = j === 5;
          m.peindre(frise ? ((i + j) % 2 ? b : a) : j < 5 ? nuance(b, 0.94 + R() * 0.1) : nuance(a, 0.96 + R() * 0.05), { brille: 0.72 }).bloc(-l / 2 + (i + 0.5) * d, frise ? y : y - (d - dy) / 2, 0.012, d / 2 - 0.012, dy / 2 - 0.012, 0.026, 0.014, { seg: 1, sans: "z-" });
        }
      m.peindre(sombre, { brille: 0.7 }).bloc(0, 5 * d - 0.01, 0.03, l / 2, 0.025, 0.035, 0.02, { sans: "z-" }).bloc(0, 6 * d + 0.01, 0.03, l / 2, 0.025, 0.035, 0.02, { sans: "z-" });
      plinthe(m, l, sombre, 0.14);
    },
  },
  {
    id: "deco",
    nom: "Art déco",
    couleurs: [
      ["#173f4a", "#e8b84a", "#0f2b33"],
      ["#5c1f33", "#e8b84a", "#3c1220"],
      ["#23242e", "#d9b25a", "#14151c"],
    ],
    faire(m, l, h, [a, or, sombre]) {
      fond(m, l, h, a, sombre);
      const n = Math.round(l / 0.8);
      const d = l / n;
      const rang = Math.floor((h - 0.7) / (d * 0.5));
      for (let j = 0; j < rang; j++)
        for (let i = 0; i <= n; i++) {
          const x = -l / 2 + (i + (j % 2 ? 0.5 : 0)) * d;
          const y = 0.55 + j * d * 0.5;
          if (x < -l / 2 + 0.01 || x > l / 2 - 0.01) continue;
          for (const [r, e] of [[0.48, 0.011], [0.34, 0.009], [0.2, 0.009]]) {
            const pts: P3[] = [];
            for (let k = 0; k <= 12; k++) {
              const t = Math.PI * (k / 12);
              const px = Math.max(-l / 2, Math.min(l / 2, x + Math.cos(t) * r * d));
              pts.push([px, y + Math.sin(t) * r * d, 0.012]);
            }
            m.or(or).tube(pts, e, 5);
          }
        }
      m.peindre(sombre, { brille: 0.8 }).bloc(0, 0.27, 0.02, l / 2, 0.27, 0.035, 0.02, { sans: "z-" }).bloc(0, h - 0.13, 0.04, l / 2, 0.13, 0.06, 0.03, { sans: "z-" });
      m.or(or).bloc(0, 0.55, 0.04, l / 2, 0.02, 0.045, 0.015, { sans: "z-" }).bloc(0, h - 0.27, 0.04, l / 2, 0.02, 0.06, 0.015, { sans: "z-" }).bloc(0, 0.07, 0.05, l / 2, 0.016, 0.03, 0.01, { sans: "z-" });
    },
  },
  {
    id: "tole",
    nom: "Poste de police",
    couleurs: [
      ["#dfe5e8", "#2f5fb3", "#8a979f"],
      ["#e8e2cf", "#3d7a5a", "#968f7c"],
    ],
    faire(m, l, h, [a, b, gris]) {
      fond(m, l, h, a, gris);
      m.peindre(b, { brille: 0.55 }).bloc(0, 0.62, 0.008, l / 2, 0.62, 0.012, 0.008, { sans: "z-" });
      m.peindre("#ffffff", { brille: 0.5 }).bloc(0, 1.31, 0.01, l / 2, 0.05, 0.016, 0.01, { sans: "z-" });
      m.peindre(b, { brille: 0.5 }).bloc(0, 1.42, 0.01, l / 2, 0.022, 0.016, 0.01, { sans: "z-" });
      // La toise, pour les photos de profil
      const n = Math.round(l / 1.6);
      m.peindre(nuance(a, 0.9), { brille: 0.3 });
      for (let i = 1; i < n; i++) m.bloc(-l / 2 + (i * l) / n, h / 2 + 0.7, 0.006, 0.012, h / 2 - 0.72, 0.01, 0.004, { seg: 1, sans: "z-" });
      m.acier("#a9b4bb").bloc(0, h - 0.34, 0.09, l / 2, 0.045, 0.045, 0.04);
      for (let i = 0; i < n * 2; i++) m.bloc(-l / 2 + ((i + 0.5) * l) / (n * 2), h - 0.34, 0.06, 0.03, 0.07, 0.07, 0.015, { seg: 1 });
      plinthe(m, l, gris, 0.17);
    },
  },
];

/** Un sol : x de -L/2 à L/2, z de -P/2 à P/2, sa surface à y = 0. `h` est ici la profondeur. */
const dalle = (m: Volume, x0: number, x1: number, z0: number, z1: number, j = 0.006, bord = 0.012, dy = 0) => {
  if (x1 - x0 < j * 2 + 0.01 || z1 - z0 < j * 2 + 0.01) return;
  m.bloc((x0 + x1) / 2, -0.05 + dy, (z0 + z1) / 2, (x1 - x0) / 2 - j, 0.05, (z1 - z0) / 2 - j, bord, { seg: 1, sans: "y-" });
};
const sousSol = (m: Volume, l: number, p: number, c: string) => {
  m.peindre(c, { brille: 0.1 }).quad(m.som(-l / 2, -0.03, p / 2, 0, 1, 0), m.som(l / 2, -0.03, p / 2, 0, 1, 0), m.som(l / 2, -0.03, -p / 2, 0, 1, 0), m.som(-l / 2, -0.03, -p / 2, 0, 1, 0));
};

export const SOLS: readonly Revetement[] = [
  {
    id: "parquet",
    nom: "Parquet",
    couleurs: [
      ["#c98d55", "#7a4c2b"],
      ["#8a5a3c", "#4d2f1f"],
      ["#e6c79a", "#a9875d"],
      ["#5a4a48", "#352a29"],
    ],
    faire(m, l, p, [a, joint]) {
      sousSol(m, l, p, joint);
      const R = hasard(4);
      const d = 0.36;
      const n = Math.round(p / d);
      for (let j = 0; j < n; j++) {
        const z0 = -p / 2 + (j * p) / n;
        let x = -l / 2 - R() * 1.2;
        while (x < l / 2) {
          const L = 1.3 + R() * 0.9;
          m.peindre(nuance(a, 0.86 + R() * 0.26), { brille: 0.5 });
          dalle(m, Math.max(-l / 2, x), Math.min(l / 2, x + L), z0, z0 + p / n);
          x += L;
        }
      }
    },
  },
  {
    id: "hongrie",
    nom: "Point de Hongrie",
    couleurs: [
      ["#d39a5f", "#7a4c2b"],
      ["#94603f", "#4d2f1f"],
      ["#efd9b4", "#b7986c"],
    ],
    faire(m, l, p, [a, joint]) {
      sousSol(m, l, p, joint);
      const R = hasard(8);
      const n = Math.round(l / 0.8);
      const d = l / n;
      const e = 0.21;
      const pente = d * 0.62;
      const e0 = 0.006;
      for (let i = 0; i < n; i++) {
        const x0 = -l / 2 + i * d;
        const s = i % 2 ? 1 : -1;
        for (let j = -4; j * e < p + pente; j++) {
          const zz = (x: number, k: number) => Math.max(-p / 2, Math.min(p / 2, -p / 2 + (j + k) * e + (s > 0 ? x : d - x) * (pente / d)));
          const [q0, q1, q2, q3] = [zz(0, 0), zz(d, 0), zz(d, 1), zz(0, 1)];
          if (q3 - q0 < 0.004 && q2 - q1 < 0.004) continue;
          m.peindre(nuance(a, 0.84 + R() * 0.28), { brille: 0.55 });
          const o = (x: number, z: number) => m.som(x, 0, z, 0, 1, 0);
          m.quad(o(x0 + e0, Math.min(p / 2, q3 - e0)), o(x0 + d - e0, Math.min(p / 2, q2 - e0)), o(x0 + d - e0, Math.min(p / 2, q1 + e0)), o(x0 + e0, Math.min(p / 2, q0 + e0)));
        }
      }
    },
  },
  {
    id: "damier",
    nom: "Damier",
    couleurs: [
      ["#f3e6cd", "#1f6a5a", "#d8c7a6"],
      ["#f4f0e8", "#23242e", "#c9c3b7"],
      ["#fbe3d3", "#c74637", "#e0bfa9"],
      ["#e9effa", "#3b62b8", "#bfcbe2"],
    ],
    faire(m, l, p, [a, b, joint]) {
      sousSol(m, l, p, joint);
      const n = Math.round(l / 0.62);
      const k = Math.round(p / 0.62);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < k; j++) {
          m.peindre((i + j) % 2 ? a : b, { brille: 0.82 });
          dalle(m, -l / 2 + (i * l) / n, -l / 2 + ((i + 1) * l) / n, -p / 2 + (j * p) / k, -p / 2 + ((j + 1) * p) / k, 0.004, 0.01);
        }
    },
  },
  {
    id: "moquette",
    nom: "Moquette",
    couleurs: [["#a3202c"], ["#33406f"], ["#5b8f63"], ["#d9a24a"], ["#7b5aa0"]],
    faire(m, l, p, [a]) {
      const R = hasard(2);
      const n = Math.round(l / 0.16);
      const k = Math.round(p / 0.16);
      const t = Array.from({ length: (n + 2) * (k + 2) }, () => R());
      m.peindre(a, { brille: 0.02 });
      m.nappe((u, v) => {
        const i = Math.round(u * n);
        const j = Math.round(v * k);
        return [(u - 0.5) * l, -0.012 + t[Math.min(t.length - 1, i + j * (n + 1))] * 0.014, (0.5 - v) * p];
      }, n, k, (u, v) => nuance(a, 0.9 + t[Math.min(t.length - 1, Math.round(u * n) + Math.round(v * k) * (n + 1))] * 0.16));
    },
  },
  {
    id: "pierre",
    nom: "Dalles de pierre",
    couleurs: [
      ["#8d8078", "#5a4e49"],
      ["#6b6382", "#443d58"],
      ["#b9a88c", "#7c6c54"],
    ],
    faire(m, l, p, [a, joint]) {
      sousSol(m, l, p, joint);
      const R = hasard(21);
      const k = Math.round(p / 0.72);
      for (let j = 0; j < k; j++) {
        let x = -l / 2;
        while (x < l / 2 - 0.02) {
          const L = 0.55 + R() * 0.75;
          const x1 = l / 2 - (x + L) < 0.35 ? l / 2 : x + L;
          m.peindre(nuance(a, 0.82 + R() * 0.34), { brille: 0.26 });
          dalle(m, x, x1, -p / 2 + (j * p) / k, -p / 2 + ((j + 1) * p) / k, 0.016, 0.03, -R() * 0.012);
          x = x1;
        }
      }
    },
  },
  {
    id: "pelouse",
    nom: "Pelouse",
    couleurs: [
      ["#4f9d47", "#5fb054", "#fbfff2"],
      ["#3c8f6b", "#4aa57d", "#fbfff2"],
    ],
    faire(m, l, p, [a, b, blanc]) {
      sousSol(m, l, p, a);
      const n = 8;
      const R = hasard(6);
      for (let i = 0; i < n; i++) {
        m.peindre(i % 2 ? a : b, { brille: 0.08 });
        dalle(m, -l / 2 + (i * l) / n, -l / 2 + ((i + 1) * l) / n, -p / 2, p / 2, 0, 0);
      }
      // Des touffes, et les lignes blanches du terrain
      for (let i = 0; i < 230; i++) {
        const x = (R() - 0.5) * (l - 0.2);
        const z = (R() - 0.5) * (p - 0.2);
        m.peindre(nuance(b, 0.9 + R() * 0.3), { brille: 0.1 });
        for (let q = 0; q < 3; q++) m.poser(x + q * 0.025, -0.005, z, { rx: (R() - 0.5) * 0.9, rz: (R() - 0.5) * 0.9 }, () => void m.tour(0, 0, 0, [[0.013, 0], [0.01, 0.035], [0, 0.075]], 4));
      }
      m.peindre(blanc, { brille: 0.15 });
      const pts: P3[] = [];
      for (let i = 0; i <= 40; i++) pts.push([Math.cos((i / 40) * Math.PI * 2) * 1.35, -0.018, Math.sin((i / 40) * Math.PI * 2) * 1.35]);
      m.tube(pts, 0.028, 6);
      m.baton([0, -0.018, -p / 2 + 0.05], [0, -0.018, p / 2 - 0.05], 0.028, 6);
      m.fut(0, -0.03, 0, 0.09, 0.035, 0.01, 16);
    },
  },
  {
    id: "carrelage",
    nom: "Petits carreaux",
    couleurs: [
      ["#dfe9e6", "#3f8f86", "#a9bdb8"],
      ["#f6e6d6", "#d8583f", "#cdb8a4"],
      ["#e8e2f2", "#7a5cb0", "#bdb2d0"],
    ],
    faire(m, l, p, [a, b, joint]) {
      sousSol(m, l, p, joint);
      const n = Math.round(l / 0.4);
      const k = Math.round(p / 0.4);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < k; j++) {
          const cx = -l / 2 + ((i + 0.5) * l) / n;
          const cz = -p / 2 + ((j + 0.5) * p) / k;
          m.peindre(a, { brille: 0.7 });
          dalle(m, cx - l / n / 2, cx + l / n / 2, cz - p / k / 2, cz + p / k / 2, 0.006, 0.01);
          if ((i + j) % 2) {
            const r = 0.085;
            m.peindre(b, { brille: 0.7 });
            const o = (x: number, z: number) => m.som(cx + x, 0.002, cz + z, 0, 1, 0);
            m.quad(o(-r, 0), o(0, r), o(r, 0), o(0, -r));
          }
        }
    },
  },
];

/** Le socle de la maison : une base épaisse, ronde aux coins, qui porte la pièce. */
export function socle(m: Volume, l: number, p: number, c: string, or: string) {
  m.peindre(c, { brille: 0.5 }).bloc(0, -0.27, EP / 2 - EP / 2, l / 2 + EP, 0.23, p / 2 + EP, 0.12, { seg: 3 });
  m.or(or).bloc(0, -0.075, 0, l / 2 + EP + 0.02, 0.03, p / 2 + EP + 0.02, 0.028, { sans: "y+" });
}

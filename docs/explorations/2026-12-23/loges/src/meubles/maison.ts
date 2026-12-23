/** La loge de tout le monde : de quoi s'asseoir, dormir, ranger, se regarder. */
import type { Meuble } from "../format";
import { hasard, nuance, type P3, type Volume } from "../volume";

/** Quatre pieds tournés, écartés vers le bas. */
export function pieds(m: Volume, hx: number, hz: number, h: number, r = 0.045, ecart = 0.03) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.baton([x * (hx + ecart), r * 0.7, z * (hz + ecart)], [x * hx, h, z * hz], r * 0.7, 10, r);
}

export const MAISON: readonly Meuble[] = [
  {
    id: "canape",
    nom: "Canapé",
    rayon: "assises",
    pose: "sol",
    l: 2.3,
    p: 1.05,
    h: 1.05,
    geste: "asseoir",
    places: [{ x: -0.48, y: 0.5, z: 0.12 }, { x: 0.48, y: 0.5, z: 0.12 }],
    couleurs: [["#c8443a", "#f4d9a6", "#6b3f28"], ["#2f8078", "#f6c55e", "#5a3a26"], ["#5a62a8", "#f0a7b5", "#4a3022"], ["#d99a3c", "#8a3a4a", "#5a3a26"], ["#8fa3ad", "#e96a4a", "#3d3532"]],
    corps(m, [a, b, bois]) {
      m.bois(bois);
      pieds(m, 0.95, 0.36, 0.2, 0.06);
      m.tissu(nuance(a, 0.86)).bloc(0, 0.27, 0, 1.08, 0.1, 0.47, 0.08, { seg: 3 });
      m.tissu(a);
      // le dossier, en deux gros boudins, puis les accoudoirs ronds
      for (const s of [-1, 1]) m.poser(s * 0.5, 0.74, -0.33, { rx: -0.16 }, () => void m.coussin(0, 0, 0, 0.485, 0.33, 0.17, 0.05));
      for (const s of [-1, 1]) {
        m.bloc(s * 1.04, 0.45, 0.02, 0.13, 0.24, 0.47, 0.12, { seg: 3 });
        m.poser(s * 1.04, 0.66, 0.02, { rx: Math.PI / 2 }, () => void m.fut(0, -0.49, 0, 0.165, 0.98, 0.05, 22));
        m.peindre(b, { brille: 0.3 }).boule(s * 1.04, 0.66, 0.512, 0.05, 0.05, 0.025, 12);
        m.tissu(a);
      }
      for (const s of [-1, 1]) m.coussin(s * 0.46, 0.44, 0.1, 0.445, 0.11, 0.42, 0.045);
      // deux coussins jetés
      m.tissu(b);
      m.poser(-0.72, 0.7, 0.03, { rx: -0.35, ry: 0.5, rz: 0.2 }, () => void m.coussin(0, 0, 0, 0.2, 0.2, 0.075, 0.05));
      m.tissu(nuance(b, 0.88));
      m.poser(0.76, 0.7, 0.02, { rx: -0.3, ry: -0.45, rz: -0.12 }, () => void m.coussin(0, 0, 0, 0.19, 0.19, 0.07, 0.05));
    },
  },
  {
    id: "fauteuil",
    nom: "Fauteuil",
    rayon: "assises",
    pose: "sol",
    l: 1.2,
    p: 1.1,
    h: 1.25,
    geste: "asseoir",
    places: [{ x: 0, y: 0.5, z: 0.12 }],
    couleurs: [["#2f8078", "#f0b63a", "#5a3a26"], ["#c8443a", "#f0b63a", "#5a3a26"], ["#6d4a9a", "#f3c6d2", "#4a3022"], ["#e0b04a", "#7a3b2e", "#5a3a26"]],
    corps(m, [a, or, bois]) {
      m.bois(bois);
      pieds(m, 0.38, 0.36, 0.22, 0.06, 0.05);
      m.tissu(nuance(a, 0.86)).bloc(0, 0.29, 0.02, 0.5, 0.1, 0.46, 0.09, { seg: 3 });
      m.tissu(a).coussin(0, 0.45, 0.1, 0.38, 0.12, 0.42, 0.05);
      // un dossier en coquille, capitonné
      const R = 0.52;
      m.nappe((u, v) => {
        const t = (u - 0.5) * 3.5;
        const y = 0.3 + v * (0.94 - 0.42 * Math.pow(Math.abs(u - 0.5) * 2, 2.2));
        const r = R + v * 0.07;
        const c = Math.pow(Math.abs(Math.sin((u * 3.5 + v * 1.5) * Math.PI) * Math.sin((u * 3.5 - v * 1.5) * Math.PI)), 0.55) * 0.07;
        return [Math.sin(t) * (r - c), y, 0.06 - Math.cos(t) * (r - c)];
      }, 70, 24);
      m.nappe((u, v) => {
        const t = (0.5 - u) * 3.5;
        const y = 0.3 + v * (0.94 - 0.42 * Math.pow(Math.abs(u - 0.5) * 2, 2.2));
        const r = R + 0.13 + v * 0.07;
        return [Math.sin(t) * r, y, 0.06 - Math.cos(t) * r];
      }, 32, 5);
      const bord: P3[] = [];
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const t = (u - 0.5) * 3.5;
        bord.push([Math.sin(t) * (R + 0.13), 0.3 + 0.94 - 0.42 * Math.pow(Math.abs(u - 0.5) * 2, 2.2), 0.06 - Math.cos(t) * (R + 0.13)]);
      }
      m.tube(bord, 0.075, 12);
      for (const i of [0, 32]) m.tube([[bord[i][0], 0.3, bord[i][2]], bord[i]], 0.075, 12).boule(...bord[i], 0.076, 0.076, 0.076, 12);
      m.or(or);
      for (let i = 1; i < 7; i++) {
        const t = (i / 7 - 0.5) * 3.5;
        m.boule(Math.sin(t) * 0.55, 0.91, 0.06 - Math.cos(t) * 0.55, 0.028, 0.028, 0.028, 8);
      }
    },
  },
  {
    id: "lit",
    nom: "Lit",
    rayon: "assises",
    pose: "sol",
    l: 1.6,
    p: 2.35,
    h: 1.25,
    geste: "dormir",
    places: [{ x: 0, y: 0.62, z: -0.62 }],
    couleurs: [["#3f6fb5", "#f6efe0", "#a5683a", "#f0b63a"], ["#c8443a", "#fff3e2", "#7a4c2b", "#f0b63a"], ["#4f8f6b", "#f8f0da", "#c08a52", "#f3d37a"], ["#8a63b8", "#fdeef4", "#6b4630", "#ffd0dd"]],
    corps(m, [a, drap, bois, motif]) {
      m.bois(bois).bloc(0, 0.24, 0, 0.76, 0.1, 1.1, 0.06, { seg: 3 });
      for (const [x, z] of [[-0.7, 1.06], [0.7, 1.06], [-0.7, -1.06], [0.7, -1.06]]) m.fut(x, 0, z, 0.06, 0.24, 0.02, 14, 0.075);
      // tête de lit arrondie, avec ses deux boules, et le petit pied de lit
      const arc: [number, number][] = [[-0.78, 0.2], [0.78, 0.2]];
      for (let i = 0; i <= 20; i++) {
        const t = (i / 20) * Math.PI;
        arc.push([Math.cos(t) * 0.78, 0.82 + Math.sin(t) * 0.36]);
      }
      m.plaque(arc, 0, 0, -1.09, 0.13, 0.04);
      m.peindre(nuance(bois, 1.18), { brille: 0.4 }).poser(0, 0.84, -1.015, {}, () => void m.etoile(0, 0, 0, 0.17, 0.05));
      m.bois(bois).bloc(0, 0.4, 1.1, 0.76, 0.18, 0.06, 0.06, { seg: 3 });
      m.tissu(drap).coussin(0, 0.42, -0.02, 0.7, 0.14, 1.03, 0.03);
      // la couette, gonflée, rabattue
      m.tissu(a);
      m.nappe((u, v) => {
        const x = (u - 0.5) * 1.56;
        const z = -0.42 + v * 1.5;
        const b = Math.max(0, Math.abs(u - 0.5) * 2 - 0.82) / 0.18;
        const f = Math.max(0, v - 0.93) / 0.07;
        const plis = Math.abs(Math.sin(u * Math.PI * 4) * Math.sin(v * Math.PI * 4));
        return [x * (1 - 0.03 * b), 0.64 + 0.055 * Math.pow(plis, 0.55) - 0.2 * b * b - 0.18 * f * f, z];
      }, 40, 36);
      m.tissu(drap).coussin(0, 0.665, -0.45, 0.77, 0.045, 0.13, 0.02);
      m.tissu(motif);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) m.poser((i - 1.5) * 0.39, 0.7, -0.23 + j * 0.375, { rx: -Math.PI / 2, rz: i + j }, () => void m.etoile(0, 0, 0, 0.075, 0.03));
      m.tissu(drap);
      m.poser(0, 0.68, -0.8, { rx: -0.3 }, () => void m.coussin(0, 0, 0, 0.52, 0.1, 0.2, 0.06));
    },
  },
  {
    id: "coiffeuse",
    nom: "Coiffeuse à ampoules",
    rayon: "lumieres",
    pose: "sol",
    l: 1.5,
    p: 0.95,
    h: 2.0,
    geste: "miroir",
    places: [{ x: 0, y: 0, z: 0.9, ry: Math.PI }],
    allume: true,
    lampe: { x: 0, y: 1.45, z: 0.35, c: [1.0, 0.72, 0.38], portee: 3.4, force: 1.1 },
    dessus: [{ y: 0.78, l: 1.3, p: 0.4, z: 0.08 }],
    couleurs: [["#c8443a", "#f0b63a", "#8f2a24", "#fff1cc"], ["#efe4d2", "#f0b63a", "#cbb897", "#fff1cc"], ["#2f8078", "#f0b63a", "#1f5a54", "#fff1cc"], ["#e08aa4", "#f8e0b0", "#b25f7c", "#fff1cc"]],
    corps(m, [a, or, sombre, ampoule]) {
      m.laque(a).bloc(0, 0.72, 0, 0.74, 0.055, 0.32, 0.05, { seg: 3 });
      for (const s of [-1, 1]) {
        m.laque(a).bloc(s * 0.5, 0.42, -0.02, 0.22, 0.26, 0.27, 0.04);
        for (const y of [0.54, 0.31]) {
          m.laque(nuance(a, 1.12)).bloc(s * 0.5, y, 0.255, 0.185, 0.095, 0.025, 0.02);
          m.or(or).boule(s * 0.5, y, 0.3, 0.034, 0.034, 0.03, 10);
        }
        for (const x of [-0.17, 0.17]) for (const z of [-0.21, 0.19]) m.or(or).baton([s * 0.5 + x * 1.05, 0.02, z * 1.05], [s * 0.5 + x, 0.18, z], 0.022, 8, 0.035);
      }
      // le miroir : un cadre rond en haut, les ampoules tout autour
      const forme = (r: number): [number, number][] => {
        const c: [number, number][] = [[-0.56 - r, 0.84 - r], [0.56 + r, 0.84 - r]];
        for (let i = 0; i <= 24; i++) c.push([Math.cos((i / 24) * Math.PI) * (0.56 + r), 1.36 + Math.sin((i / 24) * Math.PI) * (0.5 + r)]);
        return c;
      };
      m.laque(a).plaque(forme(0.1), 0, 0, -0.24, 0.1, 0.03);
      m.or(or).plaque(forme(0.01), 0, 0, -0.2, 0.06, 0.02);
      m.acier("#dfeaf0").plaque(forme(-0.03), 0, 0, -0.19, 0.06, 0.008);
      const tour = forme(0.055);
      const pts: [number, number][] = [];
      for (const y of [0.98, 1.17]) pts.push([-0.615, y], [0.615, y]);
      for (let i = 1; i < 24; i += 2.75) pts.push(tour[Math.round(i) + 2]);
      for (const [x, y] of pts) {
        m.or(or).poser(x, y, -0.19, { rx: Math.PI / 2 }, () => void m.tour(0, 0, 0, [[0.045, 0], [0.045, 0.02], [0.028, 0.035]], 10));
        m.lueur(ampoule).boule(x, y, -0.105, 0.05, 0.05, 0.05, 12);
      }
      // sur le plateau : une houppette, un flacon, un rouge à lèvres
      m.laque("#fff0f3").fut(0.46, 0.775, 0.08, 0.085, 0.05, 0.02, 18);
      m.tissu("#f5a9bd").boule(0.46, 0.86, 0.08, 0.075, 0.055, 0.075, 12);
      m.or(or).fut(-0.42, 0.775, 0.12, 0.026, 0.07, 0.006, 12);
      m.laque("#d1203c").fut(-0.42, 0.845, 0.12, 0.018, 0.05, 0.012, 10);
      m.laque(sombre).fut(-0.55, 0.775, 0.02, 0.05, 0.1, 0.02, 14);
      m.or(or).fut(-0.55, 0.875, 0.02, 0.022, 0.05, 0.008, 10);
    },
  },
  {
    id: "lampadaire",
    nom: "Lampadaire",
    rayon: "lumieres",
    pose: "sol",
    l: 0.6,
    p: 0.6,
    h: 1.95,
    allume: true,
    lampe: { x: 0, y: 1.6, z: 0, c: [1.0, 0.66, 0.32], portee: 4.6, force: 1.5 },
    couleurs: [["#f6dfae", "#c89a3a"], ["#e9705a", "#d9b25a"], ["#86c0b2", "#c89a3a"], ["#c9a4dc", "#d9b25a"]],
    corps(m, [a, or]) {
      m.or(or).tour(0, 0, 0, [[0.24, 0], [0.245, 0.02], [0.22, 0.05], [0.06, 0.075], [0.03, 0.12]], 24);
      m.fut(0, 0.08, 0, 0.024, 1.3, 0.004, 10);
      m.boule(0, 0.45, 0, 0.055, 0.045, 0.055, 14).boule(0, 1.36, 0, 0.05, 0.04, 0.05, 14);
      m.lueur("#fff2cf").boule(0, 1.58, 0, 0.085, 0.1, 0.085, 12);
      // l'abat-jour, plissé, éclairé de l'intérieur
      const pli = (r: number) => (u: number, v: number): P3 => {
        const t = u * Math.PI * 2;
        const q = (r + (0.13 - 0.0) * (1 - v)) * (1 + 0.025 * Math.cos(t * 26));
        return [Math.cos(t) * q, 1.4 + v * 0.42, -Math.sin(t) * q];
      };
      m.peindre(a, { brille: 0.08, braise: 0.42 }).nappe(pli(0.19), 104, 3);
      m.or(or).anneau(0, 1.4, 0, 0.32, 0.014, { seg: 30, coupe: 6 }).anneau(0, 1.82, 0, 0.19, 0.012, { seg: 24, coupe: 6 });
      m.baton([0.13, 1.42, 0.13], [0.13, 1.22, 0.13], 0.005, 5).boule(0.13, 1.2, 0.13, 0.022, 0.03, 0.022, 8);
    },
  },
  {
    id: "monstera",
    nom: "Grande plante",
    rayon: "deco",
    pose: "sol",
    l: 0.9,
    p: 0.9,
    h: 1.5,
    geste: "arroser",
    places: [{ x: 0, y: 0, z: 0.75, ry: Math.PI }],
    couleurs: [["#d8784a", "#3f8f4c"], ["#f2ead8", "#2f7f5c"], ["#3b62b8", "#4f9d47"]],
    corps(m, [pot, vert]) {
      m.peindre(pot, { brille: 0.4 }).tour(0, 0, 0, [[0.18, 0], [0.2, 0.01], [0.27, 0.36], [0.31, 0.37], [0.315, 0.45], [0.29, 0.465], [0.265, 0.45], [0.25, 0.4]], 28);
      m.tissu("#4a3226").disque(0, 0.41, 0, 0.26, 1, 24);
      const R = hasard(14);
      for (let i = 0; i < 11; i++) {
        const t = i * 2.4;
        const haut = 0.72 + 0.66 * (1 - i / 14) + R() * 0.08;
        const loin = 0.16 + (i / 11) * 0.34;
        const bout: P3 = [Math.cos(t) * loin, haut, Math.sin(t) * loin];
        m.peindre(nuance(vert, 0.72), { brille: 0.3 }).lien([[Math.cos(t) * 0.04, 0.38, Math.sin(t) * 0.04], [Math.cos(t) * loin * 0.35, 0.38 + (haut - 0.38) * 0.6, Math.sin(t) * loin * 0.35], bout], 0.015, 6);
        // la feuille : un cœur découpé, creusé au milieu
        const T = 0.24 + R() * 0.09;
        m.peindre(nuance(vert, 0.86 + R() * 0.34), { brille: 0.55 });
        m.poser(...bout, { rx: 0.55 + R() * 0.45, ry: Math.PI / 2 - t }, () => {
          for (const s of [-1, 1])
            m.nappe((u, v) => {
              // v : le long de la nervure ; u : vers le bord, avec trois entailles
              const l = Math.sin(Math.pow(v, 0.7) * Math.PI) * T * 0.98;
              const entaille = 1 - 0.42 * Math.pow(Math.abs(Math.sin(v * Math.PI * 3.6)), 9) * (v > 0.15 && v < 0.9 ? 1 : 0);
              const x = s * u * l * entaille;
              return [x, 0.028 * u + 0.07 * u * u - v * v * 0.13, v * T * 1.95 - 0.08 * u * (1 - v) * 2 * T];
            }, 5, 22);
        });
      }
    },
  },
];

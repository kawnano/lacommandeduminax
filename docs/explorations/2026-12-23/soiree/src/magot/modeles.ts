/**
 * Copie des volumes du jeu « Le magot » (docs/explorations/2026-12-23/jeux/le-magot/modeles.ts, branche claude/explo-jeux) : à remettre en commun si les
 * deux sont retenus.
 */
/** Les volumes du bateau, en matière de jouet comme les figurines : pont, gréement, coffre, or, perroquet, chapeau. Sans navigateur. */
import { Maille, nuance, type Couleur, type P3 } from "@/components/jeux/ville3d/briques";
/** Un hasard qu'on peut rejouer. */
const hasardDe = (graine: number) => {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const BOIS = "#b8713c";
const BOIS_SOMBRE = "#7d4526";
const BOIS_CLAIR = "#d8925a";
const CORDE = "#f0cf94";
const ROUGE = "#e23b36";
const CREME = "#fff0d2";
const LAITON = "#f5a62c";
export const OR = "#ffa21a";

/** Le pont : la coque s'arrête au bastingage du fond, ouvert là où part la planche. */
export const PONT = { gauche: -15, droite: 15, fond: -5.2, devant: 19 };
/** La planche part vers la lune. */
/** L'estrade, au fond du pont. */
export const ESTRADE = { haut: 0.42, bord: -1.15 };
export const PLANCHE = { x: 3.4, z: -5.2, longueur: 5.4, y: 0.62 };

const barrique = (m: Maille, x: number, y: number, z: number, e = 1) =>
  m.poser(x, y, z, { e }, () => {
    m.peindre("#c47a3e", { brille: 0.35 }).tour(0, 0, 0, [[0, 0], [0.5, 0], [0.6, 0.3], [0.64, 0.62], [0.6, 0.94], [0.5, 1.24], [0, 1.24]], 18);
    m.peindre("#4a3f63", { brille: 0.7 });
    for (const [h, r] of [[0.2, 0.585], [0.98, 0.595]]) m.tour(0, h, 0, [[r, 0], [r + 0.035, 0.02], [r + 0.035, 0.12], [r, 0.14]], 18);
  });

function caisse(m: Maille, x: number, y: number, z: number, c: number, ry: number) {
  m.poser(x, y, z, { ry }, () => {
    m.peindre(BOIS_CLAIR, { brille: 0.2 }).boite(0, c, 0, c * 0.94, c * 0.94, c * 0.94, 0.05, "");
    m.peindre(BOIS_SOMBRE, { brille: 0.25 });
    for (const s of [-1, 1]) {
      for (const h of [0.14, 1.86]) m.boite(0, c * h, s * c * 0.93, c, c * 0.14, 0.07, 0.03, "").boite(s * c * 0.93, c * h, 0, 0.07, c * 0.14, c, 0.03, "");
      for (const k of [-1, 1]) m.boite(k * c * 0.88, c, s * c * 0.94, c * 0.13, c, 0.075, 0.03, "");
    }
  });
}

export function plancher() {
  const m = new Maille();
  const h = hasardDe(5);
  const { gauche, droite, fond, devant } = PONT;
  m.peindre("#4a2415", { brille: 0.05 }).boite(0, -0.3, 6.9, 15, 0.1, 12.1, 0, "y-");
  // Les planches du pont, longues et un peu bombées, chacune sa teinte.
  for (let z = fond + 0.3, i = 0; z < devant; z += 0.72, i++) {
    let x = gauche - h() * 3;
    while (x < droite) {
      const l = 4 + h() * 4;
      m.peindre(nuance(BOIS, 0.9 + h() * 0.24), { brille: 0.28 }).boite(x + l / 2, -0.14, z, l / 2 - 0.018, 0.14, 0.345, 0.05, "y-");
      m.peindre(BOIS_SOMBRE, { brille: 0.4 });
      for (const q of [x + 0.22, x + l - 0.22]) m.boule(q, 0.0, z, 0.05, 0.02, 0.05, 8);
      x += l;
    }
  }
  // L'estrade du fond : ceux de derrière se tiennent plus haut, on voit leur visage au-dessus du coffre.
  const { haut, bord } = ESTRADE;
  for (let z = bord - 0.3, i = 0; z > fond - 0.1; z -= 0.72, i++) {
    let x = gauche - h() * 3;
    while (x < droite) {
      const l = 4 + h() * 4;
      m.peindre(nuance(BOIS, 1 + h() * 0.22), { brille: 0.28 }).boite(x + l / 2, haut - 0.09, z, l / 2 - 0.018, 0.09, 0.345, 0.05, "y-");
      m.peindre(BOIS_SOMBRE, { brille: 0.4 });
      for (const q of [x + 0.22, x + l - 0.22]) m.boule(q, haut, z, 0.05, 0.02, 0.05, 8);
      x += l;
    }
  }
  m.peindre("#8f2f3a", { brille: 0.35 }).boite(0, haut / 2 - 0.05, bord - 0.08, droite, haut / 2, 0.06, 0.03, "");
  m.peindre("#f0b04a", { brille: 0.6 }).boite(0, haut - 0.02, bord, droite, 0.06, 0.09, 0.05, "");
  for (let x = -13.5; x < droite; x += 1.5) m.boule(x, haut / 2 - 0.04, bord - 0.01, 0.07, 0.07, 0.05, 10);
  return m;
}
/** La coque sous le bastingage, vue quand on suit la planche. */
export function coque() {
  const m = new Maille();
  const { droite, fond } = PONT;
  m.peindre(ROUGE, { brille: 0.35 }).boite(0, -0.5, fond - 0.1, droite, 0.3, 0.2, 0.1, "");
  m.peindre(BOIS_SOMBRE, { brille: 0.2 }).boite(0, -2.6, fond + 0.1, droite, 2, 0.2, 0.1, "");
  return m;
}
/** Tout ce qui est debout au fond et sur les côtés du pont. */
export function bastingage() {
  const m = new Maille();
  const { gauche, droite, fond } = PONT;
  // Le bastingage du fond, en deux morceaux.
  const bords: [number, number][] = [
    [gauche, PLANCHE.x - 0.75],
    [PLANCHE.x + 0.75, droite],
  ];
  for (const [a, b] of bords) {
    const c = (a + b) / 2;
    const d = (b - a) / 2;
    m.peindre("#2f6f86", { brille: 0.4 }).boite(c, 0.28, fond, d, 0.3, 0.16, 0.08, "");
    m.peindre(BOIS_SOMBRE, { brille: 0.4 }).boite(c, 1.18, fond, d + 0.08, 0.1, 0.26, 0.08, "");
    m.peindre(CREME, { brille: 0.4 });
    for (let x = a + 0.35; x < b; x += 0.72) m.tour(x, 0.52, fond, [[0.1, 0], [0.14, 0.12], [0.07, 0.26], [0.12, 0.42], [0.08, 0.6]], 10);
  }
  // Ce qui traîne sur le pont, loin du coffre.
  barrique(m, -7.3, 0.42, -3.7);
  barrique(m, -8.6, 0.42, -3.2, 1.1);
  barrique(m, -7.9, 1.72, -3.7, 0.85);
  barrique(m, 7.6, 0.42, -2.6, 1.05);
  caisse(m, 9.2, 0.42, -3.6, 0.8, 0.3);
  caisse(m, 9.4, 2.02, -3.5, 0.5, -0.3);
  caisse(m, -10.6, 0.42, -2.4, 0.75, 0.5);
  // Une corde lovée.
  m.peindre(CORDE, { brille: 0.15 });
  for (let k = 0; k < 4; k++) m.tube(cercle(6.3, 0.09 + k * 0.15, 1.6, 0.5 - k * 0.035), 0.085, 7);
  // Deux canons qui regardent la mer.
  for (const [x, ry] of [[-11.2, 0], [11.8, 0]]) canon(m, x, -3.6, ry);
  return m;
}
const cercle = (x: number, y: number, z: number, r: number): P3[] => Array.from({ length: 21 }, (_, i) => [x + Math.cos((i / 20) * 6.2832) * r, y, z + Math.sin((i / 20) * 6.2832) * r]);

function canon(m: Maille, x: number, z: number, ry: number) {
  m.poser(x, 0.42, z, { ry }, () => {
    m.peindre(ROUGE, { brille: 0.4 }).boite(0, 0.42, 0.1, 0.42, 0.16, 0.75, 0.08, "");
    m.peindre(BOIS_SOMBRE, { brille: 0.4 });
    for (const c of [-1, 1]) for (const d of [-0.4, 0.6]) m.poser(c * 0.46, 0.26, d, { rz: Math.PI / 2 }, () => m.tour(0, -0.08, 0, [[0, 0], [0.26, 0], [0.26, 0.16], [0, 0.16]], 14));
    m.peindre("#3b3552", { brille: 0.85 }).poser(0, 0.86, 0.6, { rx: -Math.PI / 2 + 0.06 }, () => m.tour(0, 0, 0, [[0, -0.16], [0.16, -0.1], [0.34, 0], [0.36, 0.3], [0.3, 0.36], [0.26, 1.2], [0.3, 1.3], [0.36, 1.36], [0.34, 1.56], [0.2, 1.56], [0.18, 1.2]], 18));
  });
}

/** Les mâts, les voiles repliées sur les côtés, les échelles de corde et les cordages : ils encadrent la lune. */
export function greement() {
  const m = new Maille();
  for (const [x, z] of [[-6.1, -4], [8.4, -4]] as const) {
    m.peindre("#a9642f", { brille: 0.35 }).tour(x, 0, z, [[0.42, 0], [0.42, 0.3], [0.34, 0.36], [0.3, 6], [0.24, 14]], 16);
    m.peindre(CORDE, { brille: 0.15 });
    for (const y of [1.5, 1.66, 1.82, 5.2, 5.36]) m.tube(cercle(x, y, z, 0.35), 0.075, 6);
    // La vergue.
    const v = x < 0 ? -1 : 1;
    m.peindre("#a9642f", { brille: 0.35 }).tube([[x - v * 2.6, 7.5, z + 0.35], [x + v * 6, 9, z + 0.35]], (u) => 0.17 - Math.abs(u - 0.45) * 0.12, 9);
    // La voile, gonflée, à rayures, attachée à la vergue.
    m.peindre(CREME, { brille: 0.12 }).nappe(
      (a, b) => {
        const haut: P3 = [x + v * (-2.4 + a * 8.2), 7.42 + a * 1.48, z + 0.36];
        const bas: P3 = [x + v * (0.5 + a * 5.6), 3.1 + a * 0.5, z + 0.5];
        const g = Math.sin(b * Math.PI) * Math.sin(Math.min(1, a * 1.1) * Math.PI) * 1.15;
        return [haut[0] + (bas[0] - haut[0]) * b, haut[1] + (bas[1] - haut[1]) * b, haut[2] + (bas[2] - haut[2]) * b + g];
      },
      36,
      14,
      (a) => (Math.floor(a * 9) % 2 ? "#e6473f" : "#fff0d2"),
    );
    // Les anneaux qui la tiennent.
    m.peindre(CORDE, { brille: 0.15 });
    for (let k = 0; k < 7; k++) {
      const a = k / 6;
      m.boule(x + v * (-2.4 + a * 8.2), 7.46 + a * 1.48, z + 0.36, 0.13, 0.19, 0.24, 9);
    }
  }
  // Les échelles de corde, du bastingage vers le haut des mâts.
  for (const [x0, x1] of [[-3.2, -5.9], [5.9, 8.2]] as const) {
    const y1 = 10.5;
    const a = (c: number, u: number): P3 => [x0 + c * 0.62 * (1 - u * 0.75) + (x1 - x0) * u, 1.2 + (y1 - 1.2) * u, -5.2 + 1.1 * u];
    m.peindre(CORDE, { brille: 0.15 });
    for (const c of [-1, 0, 1]) m.tube([a(c, 0), a(c, 0.5), a(c, 1)], 0.05, 6);
    for (let k = 1; k < 13; k++) m.tube([a(-1, k / 14), a(1, k / 14)], 0.04, 5);
    m.peindre("#3b3552", { brille: 0.6 });
    for (const c of [-1, 0, 1]) m.boule(...a(c, 0), 0.12, 0.14, 0.12, 9);
  }
  // Une guirlande de fanions entre les deux mâts, tout en haut.
  const fil = (u: number): P3 => [-6 + 14.4 * u, 7.1 - Math.sin(u * Math.PI) * 1.1, -4];
  m.peindre(CORDE, { brille: 0.1 }).tube(Array.from({ length: 17 }, (_, i) => fil(i / 16)), 0.03, 5);
  return m;
}

/** La planche : posée sur le bord, elle plie sous le poids (la scène la penche). Son origine est au bastingage. */
export function planche() {
  const m = new Maille();
  m.peindre(BOIS_CLAIR, { brille: 0.3 }).boite(0, 0, -PLANCHE.longueur / 2 + 0.5, 0.5, 0.075, PLANCHE.longueur / 2 + 0.3, 0.05, "");
  m.peindre(BOIS_SOMBRE, { brille: 0.3 });
  for (const z of [0.5, 0, -2.2, -4.4]) m.boite(0, 0.02, z, 0.53, 0.08, 0.07, 0.03, "");
  m.peindre(CORDE, { brille: 0.15 });
  for (const z of [0.05, 0.2]) m.tube([[-0.56, -0.12, z], [-0.56, 0.12, z], [0.56, 0.12, z], [0.56, -0.12, z]], 0.06, 6);
  // La marche pour y monter.
  return m;
}
export const marche = () => {
  const m = new Maille();
  caisse(m, PLANCHE.x, 0, PLANCHE.z + 0.85, 0.24, 0);
  return m;
};

/** Le coffre, sans son couvercle : planches rouges, ferrures de laiton. Large de 2, profond de 1,3. */
export function coffre() {
  const m = new Maille();
  m.peindre("#9c4f28", { brille: 0.4 }).boite(0, 0.42, 0, 0.96, 0.42, 0.62, 0.08, "y+");
  m.peindre("#8a4323", { brille: 0.3 });
  for (const y of [0.29, 0.56]) m.boite(0, y, 0.6, 0.93, 0.012, 0.035, 0, "").boite(0, y, -0.6, 0.93, 0.012, 0.035, 0, "");
  m.peindre("#4a2415", { brille: 0.1 }).boite(0, 0.62, 0, 0.86, 0.02, 0.53, 0, "");
  m.peindre(LAITON, { brille: 0.95 });
  for (const x of [-0.93, 0.93]) for (const z of [-0.6, 0.6]) m.boite(x, 0.42, z, 0.09, 0.45, 0.09, 0.05, "");
  for (const x of [-0.42, 0.42]) m.boite(x, 0.42, 0.63, 0.075, 0.43, 0.035, 0.03, "");
  for (const z of [-0.62, 0.62]) m.boite(0, 0.82, z, 0.99, 0.055, 0.06, 0.04, "");
  for (const x of [-0.95, 0.95]) m.boite(x, 0.82, 0, 0.06, 0.055, 0.64, 0.04, "").tube([[x * 1.05, 0.5, -0.2], [x * 1.16, 0.4, -0.14], [x * 1.16, 0.4, 0.14], [x * 1.05, 0.5, 0.2]], 0.045, 7);
  return m;
}
/** Le couvercle ; son origine est la charnière, derrière. */
export function couvercle() {
  const m = new Maille();
  const arc = (r: number, x0: number, x1: number, couleur: Couleur, brille: number) =>
    m.peindre(couleur, { brille }).nappe((u, v) => [x0 + (x1 - x0) * u, 0.02 + Math.sin(v * Math.PI) * r * 0.78, 0.62 - Math.cos(v * Math.PI) * r], 1, 18);
  arc(0.62, -0.96, 0.96, "#9c4f28", 0.45);
  for (const x of [-0.96, 0.96]) {
    m.peindre("#9c4f28", { brille: 0.4 }).nappe((u, v) => [x, 0.02 + Math.sin(v * Math.PI) * 0.62 * 0.78 * u, 0.62 - Math.cos(v * Math.PI) * 0.62 * u], 6, 18);
  }
  for (const x of [-0.93, -0.42, 0.42, 0.93]) arc(0.655, x - 0.08, x + 0.08, LAITON, 0.95);
  m.peindre(LAITON, { brille: 0.95 });
  for (const x of [-0.93, -0.42, 0.42, 0.93])
    for (const s of [-1, 1])
      m.tube(
        Array.from({ length: 15 }, (_, i) => {
          const a = (i / 14) * Math.PI;
          return [x + s * 0.08, 0.02 + Math.sin(a) * 0.65 * 0.78, 0.62 - Math.cos(a) * 0.65];
        }),
        0.022,
        5,
      );
  for (const z of [0.02, 1.24]) m.boite(0, 0.03, z, 0.99, 0.05, 0.045, 0.03, "");
  // La serrure : une tête de mort toute ronde.
  m.boite(0, -0.02, 1.29, 0.2, 0.22, 0.05, 0.05, "");
  m.peindre(CREME, { brille: 0.4 }).boule(0, 0.04, 1.35, 0.13, 0.115, 0.05, 14).boite(0, -0.08, 1.35, 0.07, 0.05, 0.045, 0.03, "");
  m.peindre("#2b1a2e", { brille: 0.4 });
  for (const x of [-0.05, 0.05]) m.boule(x, 0.03, 1.395, 0.032, 0.036, 0.015, 9);
  return m;
}

/** Une pièce, à plat, son milieu à l'origine. */
export function piece(m = new Maille()) {
  return m.peindre(OR, { brille: 1, braise: 0.04 }).tour(0, -0.03, 0, [[0, 0], [0.17, 0], [0.185, 0.015], [0.185, 0.045], [0.17, 0.06], [0.135, 0.06], [0.125, 0.048], [0, 0.048]], 14);
}

/** Un tas de `n` pièces, au sol : quelques piles au début, puis une vraie montagne. */
export function tas(n: number, graine = 3) {
  const m = new Maille();
  const h = hasardDe(graine + n);
  if (n <= 0) return m;
  if (n < 10) {
    // Des petites piles.
    const piles: P3[] = [[0, 0, 0], [0.36, 0, 0.12], [-0.3, 0, 0.2]];
    for (let i = 0; i < n; i++) {
      const [x, , z] = piles[i % 3];
      m.poser(x + (h() - 0.5) * 0.06, 0.03 + Math.floor(i / 3) * 0.062, z + (h() - 0.5) * 0.06, { ry: h() * 6 }, () => piece(m));
    }
    return m;
  }
  const r = 0.21 * Math.cbrt(n);
  const haut = r * 0.72;
  m.peindre("#f08c0c", { brille: 0.85, braise: 0.02 }).tour(0, 0, 0, [[r * 0.98, 0], [r * 0.8, haut * 0.22], [r * 0.5, haut * 0.55], [r * 0.22, haut * 0.84], [0, haut * 0.93]], 16);
  const dessus = Math.min(130, Math.round(n * 1.25) + 8);
  for (let i = 0; i < dessus; i++) {
    const u = Math.sqrt((i + 0.5) / dessus);
    const a = i * 2.39996 + h() * 0.5;
    const d = u * r * 1.05;
    const y = haut * (1 - u) * (1 - 0.25 * u) + 0.02;
    const pente = u < 0.12 ? 0.1 : 0.5 + h() * 0.35 - (u > 0.93 ? 0.45 : 0);
    // Couchée le long de la pente : on la penche vers l'extérieur, puis on la tourne autour du tas.
    m.poser(0, 0, 0, { ry: -a }, () => m.poser(d, y + h() * 0.03, 0, { rz: -pente + (h() - 0.5) * 0.4 }, () => m.poser(0, 0, 0, { rx: (h() - 0.5) * 0.5 }, () => piece(m))));
  }
  // Quelques pierres dans les gros tas.
  if (n >= 40)
    for (let i = 0; i < Math.min(5, n / 25); i++) {
      const a = 0.6 + i * 2.1;
      const d = r * (0.35 + 0.12 * (i % 3));
      m.peindre(["#e8304a", "#28c08a", "#3f8bff", "#b765ff", "#ff8a2b"][i % 5], { brille: 1, braise: 0.18 }).poser(Math.cos(a) * d, haut * (1 - d / r) + 0.09, Math.sin(a) * d, { rx: 0.4, ry: a }, () => m.tour(0, -0.08, 0, [[0, 0], [0.12, 0.09], [0.09, 0.15], [0, 0.16]], 6));
    }
  return m;
}

/** L'or dans le coffre : une bosse pleine de pièces, qui monte ou descend. */
export function dansLeCoffre() {
  const m = new Maille();
  const h = hasardDe(21);
  m.peindre("#f08c0c", { brille: 0.85, braise: 0.02 }).nappe((u, v) => [(u - 0.5) * 1.72, 0.18 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI), (0.5 - v) * 1.06], 10, 8);
  for (let i = 0; i < 74; i++) {
    const u = h();
    const v = h();
    m.poser((u - 0.5) * 1.6, 0.2 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) + 0.03, (0.5 - v) * 0.94, { rx: (h() - 0.5) * 1.1, ry: h() * 6, rz: (h() - 0.5) * 1.1 }, () => piece(m));
  }
  for (const [x, z, c] of [[-0.5, 0.15, "#e8304a"], [0.42, 0.24, "#28c08a"], [0.05, -0.2, "#3f8bff"]] as const) m.peindre(c, { brille: 1, braise: 0.2 }).poser(x, 0.2, z, { rx: 0.3 }, () => m.tour(0, -0.02, 0, [[0, 0], [0.15, 0.11], [0.11, 0.19], [0, 0.2]], 6));
  return m;
}

/** Une lanterne de bateau, pendue par son anneau (l'origine). */
export function lanterne() {
  const m = new Maille();
  m.peindre(LAITON, { brille: 0.9 }).tube(cercleDebout(0, -0.1, 0.1), 0.025, 6);
  m.tour(0, -0.42, 0, [[0.24, 0], [0.25, 0.04], [0.1, 0.18], [0.05, 0.24], [0, 0.24]], 14).tour(0, -1.0, 0, [[0, 0], [0.22, 0], [0.24, 0.05], [0.2, 0.12], [0, 0.12]], 14);
  for (let i = 0; i < 4; i++) {
    const a = 0.785 + i * 1.5708;
    m.tube([[Math.cos(a) * 0.21, -0.9, Math.sin(a) * 0.21], [Math.cos(a) * 0.23, -0.4, Math.sin(a) * 0.23]], 0.022, 5);
  }
  m.peindre("#ffdf7a", { braise: 1 }).tour(0, -0.89, 0, [[0, 0], [0.14, 0.02], [0.17, 0.2], [0.13, 0.42], [0, 0.47]], 14);
  return m;
}
const cercleDebout = (x: number, y: number, r: number): P3[] => Array.from({ length: 15 }, (_, i) => [x + Math.cos((i / 14) * 6.2832) * r, y + Math.sin((i / 14) * 6.2832) * r, 0]);
/** Le bras de bois qui tient une lanterne au bastingage. */
export function potence() {
  const m = new Maille().peindre("#a9642f", { brille: 0.35 }).tour(0, 0, 0, [[0.13, 0], [0.13, 0.1], [0.09, 0.16], [0.08, 2.5], [0, 2.56]], 12);
  m.peindre("#3b3552", { brille: 0.8 }).tube([[0, 2.4, 0], [0.16, 2.55, 0.12], [0.42, 2.55, 0.3], [0.5, 2.42, 0.36]], 0.04, 7);
  return m;
}

/** Le perroquet : posé, ou en vol (les ailes à part, pour battre). Son origine est sous ses pattes. */
export function perroquet() {
  const m = new Maille();
  m.peindre("#e8343c", { brille: 0.4 }).poser(0, 0.3, 0, { rx: 0.2 }, () => m.boule(0, 0, 0, 0.2, 0.28, 0.19, 16));
  m.boule(0, 0.6, 0.07, 0.19, 0.18, 0.18, 16);
  m.peindre("#ffd34a", { brille: 0.4 }).poser(0, 0.3, 0.1, { rx: 0.2 }, () => m.boule(0, 0, 0.04, 0.14, 0.2, 0.11, 14));
  m.peindre("#ffffff", { brille: 0.4 });
  for (const c of [-1, 1]) m.boule(c * 0.095, 0.63, 0.17, 0.075, 0.08, 0.06, 12);
  m.peindre("#1c1626", { brille: 0.9 });
  for (const c of [-1, 1]) m.boule(c * 0.1, 0.635, 0.222, 0.034, 0.038, 0.02, 10);
  m.peindre("#ffb02e", { brille: 0.7 }).poser(0, 0.565, 0.24, { rx: 0.5 }, () => m.boule(0, 0, 0, 0.07, 0.085, 0.1, 12));
  m.peindre("#2f86e8", { brille: 0.4 }).poser(0, 0.1, -0.2, { rx: 0.7 }, () => m.boule(0, -0.1, 0, 0.09, 0.28, 0.04, 12));
  m.peindre("#ffd34a", { brille: 0.4 }).poser(0, 0.78, 0, { rx: -0.6 }, () => m.boule(0, 0.03, 0, 0.035, 0.12, 0.03, 8)).poser(0.05, 0.77, -0.04, { rx: -0.9 }, () => m.boule(0, 0.03, 0, 0.03, 0.1, 0.03, 8));
  m.peindre("#ff9a2e", { brille: 0.4 });
  for (const c of [-1, 1]) m.boule(c * 0.08, 0.03, 0.05, 0.05, 0.03, 0.08, 8);
  return m;
}
/** Une aile, son épaule à l'origine, vers +x. */
export function aile() {
  const m = new Maille();
  m.peindre("#2f86e8", { brille: 0.4 }).boule(0.22, -0.02, -0.02, 0.26, 0.045, 0.15, 14);
  m.peindre("#ffd34a", { brille: 0.4 }).boule(0.13, 0.0, 0.03, 0.16, 0.05, 0.11, 12);
  return m;
}

/** Le chapeau du capitaine : un tricorne bordé d'or, une plume. Il se pose sur une tête de rayon 1 (son bord à l'origine). */
export function chapeau() {
  const m = new Maille();
  const noir = "#2a2148";
  m.peindre(noir, { brille: 0.35 }).boule(0, 0.16, 0, 0.6, 0.52, 0.56, 22);
  const bord = (a: number, r: number): P3 => {
    // Trois pointes, les bords relevés entre elles.
    const p = Math.cos(3 * (a - Math.PI / 2));
    const R = 0.62 + (0.36 + 0.2 * p) * r;
    return [Math.cos(a) * R, 0.02 + r * r * (0.42 - 0.3 * p), Math.sin(a) * R * 0.95];
  };
  m.nappe((u, v) => bord(-u * 6.2832, v), 48, 6);
  m.peindre(LAITON, { brille: 0.9 }).tube(Array.from({ length: 49 }, (_, i) => bord((i / 48) * 6.2832, 1)), 0.045, 7);
  m.tour(0, 0.03, 0, [[0.6, 0], [0.65, 0.03], [0.65, 0.12], [0.59, 0.16]], 24);
  m.peindre(CREME, { brille: 0.4 }).boule(0, 0.42, 0.66, 0.17, 0.15, 0.06, 14).boite(0, 0.27, 0.68, 0.09, 0.06, 0.05, 0.03, "");
  m.peindre("#1c1626", { brille: 0.4 });
  for (const c of [-0.065, 0.065]) m.boule(c, 0.42, 0.72, 0.042, 0.046, 0.02, 9);
  m.peindre("#f2475a", { brille: 0.3 }).tube([[0.5, 0.3, 0], [0.75, 0.75, -0.1], [0.72, 1.1, -0.3], [0.5, 1.22, -0.55]], (u) => 0.05 + Math.sin(u * 3.0) * 0.12, 9);
  return m;
}

/** Un baluchon plein d'or, pour celui qui s'enfuit avec. */
export function sac() {
  const m = new Maille();
  m.peindre("#e9d3a4", { brille: 0.15 }).tour(0, 0, 0, [[0, 0], [0.3, 0.02], [0.42, 0.22], [0.38, 0.46], [0.16, 0.62], [0.12, 0.68], [0.22, 0.8], [0, 0.76]], 16);
  m.peindre(ROUGE, { brille: 0.3 }).tour(0, 0.6, 0, [[0.13, 0], [0.18, 0.03], [0.18, 0.08], [0.12, 0.1]], 14);
  return m.peindre(OR, { brille: 0.9 }).poser(0, 0.3, 0.39, { rx: Math.PI / 2 - 0.1, e: 0.95 }, () => piece(m));
}

/** Les étoiles, posées loin, et les nuages : de grosses boules violettes que la lune borde. */
export function etoiles() {
  const m = new Maille();
  const h = hasardDe(77);
  for (let i = 0; i < 130; i++) {
    const r = 0.12 + h() ** 3 * 0.34;
    m.peindre(i % 7 ? "#dfe4ff" : "#ffe6a8", { braise: 0.9 }).boule(-130 + h() * 260, 4 + h() * 92, -135, r, r, r, 6);
  }
  return m;
}
export function nuage(graine: number) {
  const m = new Maille().peindre("#4b4a9c", { brille: 0.05 });
  const h = hasardDe(graine);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) - 0.5;
    const r = 2.6 * (1 - Math.abs(u) * 1.1) + 1 + h() * 0.8;
    m.boule(u * 17, r * 0.45 + h() * 0.6, h() * 2, r * 1.15, r, r, 16);
  }
  return m.boite(0, -0.4, 0.6, 8, 0.9, 2, 0.8, "");
}
/** La mer, sous le bateau et jusqu'à l'horizon. */
export const mer = () => new Maille().peindre("#1d3f8f", { brille: 0.85 }).nappe((u, v) => [(u - 0.5) * (150 + 260 * v), 0, 10 - v * v * 210 - v * 20], 100, 110);
/** Une île noire au loin, avec un palmier. */
export function ile() {
  const m = new Maille().peindre("#2b2b6b", { brille: 0.02 }).boule(0, -1, 0, 12, 4.4, 4, 24).boule(7, -1, 0, 7, 3, 3, 20);
  m.peindre("#26265f", { brille: 0.02 });
  for (const [x, y, p] of [[-3, 2.6, 1], [2, 3, -1]]) {
    const haut: P3 = [x + p * 1.6, y + 6, 0];
    m.tube([[x, y - 1, 0], [x + p * 0.5, y + 3, 0], haut], (u) => 0.42 - u * 0.2, 8);
    for (let k = 0; k < 7; k++) {
      const a = (k / 6) * Math.PI * 1.25 - 0.4;
      m.tube([haut, [haut[0] + Math.cos(a) * 1.7, haut[1] + Math.sin(a) * 1.4 + 0.5, 0], [haut[0] + Math.cos(a) * 3, haut[1] + Math.sin(a) * 1.4 - 0.9, 0]], (u) => 0.4 * (1 - u) + 0.04, 7);
    }
  }
  return m;
}
/** Une goutte d'eau, pour les gerbes. */
export const goutte = (couleur: Couleur) => new Maille().peindre(couleur, { brille: 0.9, braise: 0.12 }).boule(0, 0, 0, 1, 1.25, 1, 10);

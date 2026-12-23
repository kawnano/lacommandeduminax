/** Les volumes de la grande soirée, en matière de jouet comme les figurines : le plateau télé, les colonnes, le coffre, le quai du contrôleur. Sans navigateur. */
import { Maille, type P3 } from "@/components/jeux/ville3d/briques";

export const BLEU = "#2447b8";
export const NUIT = "#142a72";
export const SOLEIL = "#ffc526";
export const CREME = "#fff1d0";
export const ROUGE = "#d8372a";

/** L'écran géant : son centre et sa demi-taille, la même mesure pour le décor et pour ce qu'on écrit dessus. */
export const ECRAN = { x: 0, y: 6.05, z: -3.1, l: 6.3, h: 2.95 };
/** Une colonne : son rayon, sa hauteur au repos, et la plus haute possible. */
export const COLONNE = { r: 0.66, bas: 0.42, haut: 4.7 };
/** Le plus long fût qu'une colonne puisse sortir du sol. */
const FUT = 6;

/** Le fond : des rayons qui partent de derrière l'écran, comme un soleil. */
export function rayons() {
  const m = new Maille();
  const n = 36;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const z = i % 2 ? -5.6 : -5.1;
    m.peindre(i % 2 ? "#1c3a9c" : "#2f58d0", { brille: 0.12 }).nappe(
      (u, v) => {
        const a = a0 + (a1 - a0) * u;
        const r = 2 + v * 24;
        return [Math.cos(a) * r, 4.6 + Math.sin(a) * r, z];
      },
      1,
      6,
    );
    // Le chant de chaque rayon en relief : c'est lui qui prend la lumière.
    if (i % 2 === 0)
      for (const a of [a0, a1]) m.peindre("#5d84ee", { brille: 0.3 }).nappe((u, v) => [Math.cos(a) * (2 + v * 24), 4.6 + Math.sin(a) * (2 + v * 24), -5.1 - u * 0.5], 1, 1);
  }
  return m;
}

/** Le sol : un grand disque verni, cerclé, avec une marche devant. */
export function sol() {
  const m = new Maille();
  m.peindre("#16297a", { brille: 0.5 }).tour(0, -0.7, 0.3, [[30, 0], [30, 0.3], [0, 0.3]], 48);
  m.peindre(SOLEIL, { brille: 0.8 }).tour(0, -0.42, 0.3, [[10.9, 0], [10.9, 0.24], [10.7, 0.34], [10.2, 0.34]], 72);
  m.peindre("#f2d9a4", { brille: 0.7 }).tour(0, -0.42, 0.3, [[10.25, 0.345], [10.2, 0.4], [0, 0.4]], 72);
  for (const [r, c] of [[9.4, "#e9b850"], [7.4, "#e9b850"]] as const) m.peindre(c, { brille: 0.7 }).tour(0, -0.42, 0.3, [[r, 0.402], [r - 0.22, 0.404]], 72);
  return m;
}

/** Le cadre de l'écran géant, et sa dalle sombre. */
export function ecranGeant() {
  const m = new Maille();
  const { x, y, z, l, h } = ECRAN;
  m.peindre(ROUGE, { brille: 0.6 }).boite(x, y, z - 0.32, l + 0.62, h + 0.62, 0.3, 0.28, "");
  m.peindre(SOLEIL, { brille: 0.8 }).boite(x, y, z - 0.12, l + 0.2, h + 0.2, 0.2, 0.16, "");
  m.peindre("#0b1743", { brille: 0.35 }).boite(x, y, z + 0.02, l, h, 0.09, 0.09, "");
  // Les deux mâts qui le portent.
  for (const s of [-1, 1]) m.peindre("#e9b21c", { brille: 0.7 }).tube([[s * (l - 1), -0.2, z - 0.5], [s * (l - 1), 3.4, z - 0.5]], 0.17, 12);
  return m;
}
/** Les ampoules autour de l'écran, en trois séries qui se suivent. */
export function ampoules(serie: number, allumees: boolean) {
  const m = new Maille();
  const { x, y, z, l, h } = ECRAN;
  const [L, H] = [l + 0.41, h + 0.41];
  const pas = 0.72;
  const points: [number, number][] = [];
  const nx = Math.round((2 * L) / pas);
  const ny = Math.round((2 * H) / pas);
  for (let i = 0; i < nx; i++) points.push([-L + (i * 2 * L) / nx, H]);
  for (let i = 0; i < ny; i++) points.push([L, H - (i * 2 * H) / ny]);
  for (let i = 0; i < nx; i++) points.push([L - (i * 2 * L) / nx, -H]);
  for (let i = 0; i < ny; i++) points.push([-L, -H + (i * 2 * H) / ny]);
  m.peindre(allumees ? "#ffe9a6" : "#c98a2a", { brille: 0.8, braise: allumees ? 0.85 : 0.05 });
  points.forEach(([a, b], i) => i % 3 === serie && m.boule(x + a, y + b, z + 0.03, 0.125, 0.125, 0.125, 10));
  return m;
}

/** Une colonne à la couleur du joueur ; son dessus est à y = 0, le reste traverse le sol. Un cran tous les 100 points se lit de loin. */
export function colonne(couleur: string) {
  const m = new Maille();
  const { r } = COLONNE;
  m.peindre(couleur, { brille: 0.55 }).tour(0, -FUT, 0, [[r, 0], [r, FUT - 0.2]], 40);
  m.peindre(CREME, { brille: 0.7 }).tour(0, -0.2, 0, [[r + 0.05, 0], [r + 0.09, 0.05], [r + 0.09, 0.13], [r + 0.02, 0.2], [0, 0.2]], 40);
  for (let k = 1; k < 6; k++) m.peindre(CREME, { brille: 0.5 }).tour(0, -0.2 - k * 0.94, 0, [[r, 0], [r + 0.03, 0.03], [r + 0.03, 0.07], [r, 0.1]], 40);
  return m;
}
/** L'anneau dans le sol, d'où sort une colonne ; allumé quand le joueur a répondu. */
export function anneau(couleur: string, allume: boolean) {
  const m = new Maille();
  m.peindre(couleur, { brille: 0.8, braise: allume ? 0.8 : 0 }).tour(0, 0, 0, [[0.98, -0.02], [0.96, 0.07], [0.8, 0.07], [0.76, -0.02]], 40);
  return m;
}
/** La plaque où s'écrit le score, sur le devant d'une colonne. */
export function plaque() {
  const m = new Maille();
  return m.peindre("#12205c", { brille: 0.5 }).boite(0, 0, 0, 0.56, 0.34, 0.09, 0.09, "");
}
/** Le petit plateau rond de l'animatrice. */
export function pupitre() {
  const m = new Maille();
  m.peindre(ROUGE, { brille: 0.6 }).tour(0, 0, 0, [[1.12, 0], [1.12, 0.4], [1.04, 0.5], [0, 0.5]], 40);
  return m.peindre(SOLEIL, { brille: 0.8 }).tour(0, 0, 0, [[1.15, 0.12], [1.18, 0.16], [1.18, 0.24], [1.15, 0.28]], 40);
}
/** Les projecteurs, au plafond. */
export function rampe() {
  const m = new Maille();
  m.peindre("#0e1c55", { brille: 0.5 }).tube([[-14, 9.95, -1.4], [14, 9.95, -1.4]], 0.12, 10);
  for (let i = -4; i <= 4; i++)
    m.poser(i * 2.6, 9.6, -1.3, { rx: 0.5, rz: i * 0.07 }, () => {
      m.peindre("#1a2f86", { brille: 0.6 }).tour(0, -0.5, 0, [[0.34, 0], [0.34, 0.5], [0.2, 0.68], [0, 0.7]], 18);
      m.peindre("#fff0bd", { brille: 0.4, braise: 0.8 }).tour(0, -0.51, 0, [[0.29, 0], [0, 0.03]], 18);
    });
  return m;
}
/** La couronne qui tourne au-dessus du gagnant. */
export function couronne() {
  const m = new Maille();
  m.peindre("#ffc21a", { brille: 1, braise: 0.12 }).tour(0, 0, 0, [[0.46, 0], [0.5, 0.05], [0.47, 0.22], [0.43, 0.22], [0.42, 0]], 32);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const p = (r: number, y: number, d = 0): P3 => [Math.cos(a + d) * r, y, Math.sin(a + d) * r];
    m.peindre("#ffc21a", { brille: 1, braise: 0.12 }).nappe((u, v) => {
      const w = (1 - v) * 0.4 * (u - 0.5) * 2;
      return p(0.455 + v * 0.06, 0.2 + v * 0.34, w);
    }, 4, 3);
    m.peindre(i % 2 ? "#e2342b" : "#3f7ae0", { brille: 1, braise: 0.1 }).boule(...p(0.52, 0.58), 0.075, 0.075, 0.075, 10);
  }
  return m;
}

// --- Le coffre -----------------------------------------------------------------------------------
export const COFFRE = { x: 0, y: 5.3, z: -1.9, l: 1.75, h: 1.6, p: 0.95 };
export function coffreCorps() {
  const m = new Maille();
  const { l, h, p } = COFFRE;
  const ACIER = "#2b9a97";
  // Un cadre : quatre côtés et un fond, l'intérieur doré se voit quand la porte tourne.
  m.peindre(ACIER, { brille: 0.7 });
  m.boite(-l + 0.18, 0, 0, 0.18, h, p, 0.12, "").boite(l - 0.18, 0, 0, 0.18, h, p, 0.12, "");
  m.boite(0, h - 0.18, 0, l, 0.18, p, 0.12, "").boite(0, -h + 0.18, 0, l, 0.18, p, 0.12, "");
  m.peindre("#0f3f4c", { brille: 0.4 }).boite(0, 0, -p + 0.1, l - 0.2, h - 0.2, 0.1, 0, "");
  m.peindre("#e9b21c", { brille: 0.8 });
  for (const s of [-1, 1]) for (const q of [-1, 1]) m.boite(s * (l - 0.45), -h - 0.12, q * (p - 0.35), 0.26, 0.16, 0.24, 0.08, "");
  return m;
}
/** Le tas d'or. */
export function butin() {
  const m = new Maille();
  let g = 7;
  const h = () => ((g = (g * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const a = h() * 6.28;
    const r = Math.sqrt(h()) * 1.15;
    const y = Math.max(0, 1.05 - r * 0.85) * h();
    m.peindre(i % 5 ? "#ffc21a" : "#ffe27a", { brille: 1, braise: 0.25 }).poser(Math.cos(a) * r, y - 1.2, Math.sin(a) * r * 0.4 - 0.1, { rx: h() * 1.4, rz: h() * 1.4 }, () => m.tour(0, 0, 0, [[0.2, 0], [0.22, 0.03], [0.2, 0.06], [0, 0.06]], 12));
  }
  return m;
}
/** La porte, tournée autour de sa charnière (x = 0). */
export function coffrePorte() {
  const m = new Maille();
  const { l, h } = COFFRE;
  const w = l - 0.36;
  const v = h - 0.36;
  m.peindre("#37bdb8", { brille: 0.8 }).boite(w, 0, 0, w, v, 0.16, 0.1, "");
  m.peindre("#238581", { brille: 0.6 }).boite(w, 0, 0.12, w - 0.22, v - 0.22, 0.08, 0.06, "");
  m.poser(w, 0, 0.2, { rx: Math.PI / 2 }, () => {
    m.peindre("#ffc526", { brille: 1 }).tour(0, 0, 0, [[0.5, 0], [0.52, 0.08], [0.42, 0.14], [0.36, 0.14], [0.34, 0.06], [0, 0.06]], 32);
    m.peindre("#fff1d0", { brille: 0.8 }).tour(0, 0.05, 0, [[0.16, 0], [0.16, 0.2], [0, 0.22]], 18);
  });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    m.peindre("#ffc526", { brille: 1 }).tube([[w, 0, 0.36], [w + Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.36]], 0.055, 8);
    m.boule(w + Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.36, 0.1, 0.1, 0.1, 10);
  }
  return m;
}
/** La tablette qui porte le coffre, tenue par deux câbles. */
export function tablette() {
  const m = new Maille();
  const { l, h, p } = COFFRE;
  m.peindre(ROUGE, { brille: 0.6 }).boite(0, -h - 0.42, 0, l + 0.5, 0.14, p + 0.25, 0.1, "");
  for (const s of [-1, 1]) m.peindre("#e9b21c", { brille: 0.8 }).tube([[s * (l + 0.36), -h - 0.4, 0], [s * (l + 0.36), 6, 0]], 0.045, 8);
  return m;
}

// --- Ce qu'on se lance ---
export function tomate() {
  const m = new Maille();
  m.peindre("#e02a1c", { brille: 0.95, braise: 0.08 }).boule(0, 0, 0, 0.27, 0.235, 0.27, 20);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    m.peindre("#3f9a3a", { brille: 0.5 }).tube([[0, 0.22, 0], [Math.cos(a) * 0.12, 0.235, Math.sin(a) * 0.12], [Math.cos(a) * 0.2, 0.19, Math.sin(a) * 0.2]], 0.028, 6);
  }
  return m.peindre("#2f7a2c", { brille: 0.4 }).tube([[0, 0.2, 0], [0.02, 0.33, 0.01]], 0.032, 6);
}
/** La tomate écrasée : une flaque et ses coulures, tournées vers la salle. */
export function flaque() {
  const m = new Maille();
  m.peindre("#d8231a", { brille: 1, braise: 0.1 }).boule(0, 0, 0, 0.36, 0.32, 0.1, 18);
  for (const [x, y, r] of [[-0.36, 0.14, 0.12], [0.35, 0.2, 0.1], [0.3, -0.22, 0.13], [-0.27, -0.27, 0.1], [0.02, 0.37, 0.09]] as const) m.boule(x, y, 0, r, r, 0.07, 12);
  m.boule(-0.1, -0.42, 0, 0.07, 0.2, 0.06, 10).boule(0.13, -0.36, 0, 0.06, 0.15, 0.06, 10);
  m.peindre("#ffc56b", { brille: 0.8 });
  for (const [x, y] of [[-0.1, 0.1], [0.12, 0.04], [0, -0.13], [-0.2, -0.05]] as const) m.boule(x, y, 0.09, 0.035, 0.05, 0.02, 8);
  return m;
}
export function fleur() {
  const m = new Maille();
  m.peindre("#3f9a3a", { brille: 0.4 }).tube([[0, 0, 0], [0.03, -0.3, 0], [-0.02, -0.55, 0]], 0.035, 8);
  m.boule(0.12, -0.32, 0, 0.12, 0.05, 0.07, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    m.peindre(i % 2 ? "#ff8fc0" : "#ff6fae", { brille: 0.7, braise: 0.12 }).boule(Math.cos(a) * 0.19, 0.06 + Math.sin(a) * 0.19, 0, 0.13, 0.13, 0.07, 12);
  }
  return m.peindre("#ffc526", { brille: 0.8, braise: 0.2 }).boule(0, 0.06, 0.05, 0.11, 0.11, 0.08, 12);
}

// --- Le quai du contrôleur -----------------------------------------------------------------------
export const PISTE = { x0: -6.6, x1: 5.9, large: 1.14 };
export function quai(n: number) {
  const m = new Maille();
  const demi = (n * PISTE.large) / 2;
  const fond = -demi - 1.3;
  m.peindre("#3a4a63", { brille: 0.2 }).boite(0, -0.6, 0, 40, 0.5, 30, 0, "");
  m.peindre("#97a6b8", { brille: 0.35 }).boite(0, -0.16, 0, 16, 0.12, demi + 0.45, 0.06, "");
  m.peindre(SOLEIL, { brille: 0.5 }).boite(0, -0.15, demi + 0.62, 16, 0.14, 0.17, 0.05, "");
  // Le mur de carreaux blancs, et sa frise bleue.
  for (let j = 0; j < 7; j++)
    for (let i = -13; i <= 13; i++) {
      const decale = j % 2 ? 0.6 : 0;
      m.peindre(j === 4 ? "#1f5fb4" : (i * 7 + j * 3) % 11 === 0 ? "#d9d3c0" : "#efe8d6", { brille: 0.75 }).boite(i * 1.2 + decale, 0.35 + j * 0.66, fond, 0.57, 0.3, 0.12, 0.05);
    }
  m.peindre("#8d8a80", { brille: 0.1 }).boite(0, 2.4, fond - 0.1, 17, 2.8, 0.1, 0, "");
  // Les portiques, à l'arrivée.
  for (let k = 0; k <= n; k++) {
    const z = -demi + k * PISTE.large;
    m.peindre("#1f5fb4", { brille: 0.6 }).boite(PISTE.x1 + 0.15, 0.4, z, 0.5, 0.42, 0.1, 0.09, "");
    m.peindre("#8fe06a", { brille: 0.6, braise: 0.5 }).boite(PISTE.x1 - 0.2, 0.84, z, 0.1, 0.03, 0.06, 0, "");
  }
  return m;
}
export function ligneDepart(n: number) {
  const m = new Maille();
  const demi = (n * PISTE.large) / 2;
  return m.peindre("#ffffff", { brille: 0.4 }).boite(PISTE.x0 + 0.5, -0.035, 0, 0.07, 0.02, demi, 0, "");
}
/** La trace de couleur derrière un coureur : longue de 1, étirée par la scène. */
export function trace(couleur: string) {
  const m = new Maille();
  return m.peindre(couleur, { brille: 0.4 }).boite(0.5, -0.03, 0, 0.5, 0.022, PISTE.large * 0.42, 0, "");
}
/** Le panneau du contrôleur, pendu au-dessus de la piste. */
export function signal() {
  const m = new Maille();
  m.peindre("#1d2b45", { brille: 0.6 }).boite(0, 0, 0, 3.1, 0.62, 0.16, 0.14, "");
  for (const s of [-1, 1]) m.peindre("#8b98a8", { brille: 0.6 }).tube([[s * 2.4, 0.5, 0], [s * 2.4, 4, 0]], 0.05, 8);
  return m;
}
/** L'estrade du contrôleur. */
export function guerite() {
  const m = new Maille();
  m.peindre("#1f5fb4", { brille: 0.6 }).tour(0, -0.05, 0, [[1.25, 0], [1.25, 0.55], [1.15, 0.65], [0, 0.65]], 36);
  return m.peindre(SOLEIL, { brille: 0.8 }).tour(0, -0.05, 0, [[1.28, 0.36], [1.3, 0.4], [1.3, 0.47], [1.28, 0.5]], 36);
}

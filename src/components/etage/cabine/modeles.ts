/** Les volumes de la cabine de Dernier étage, en matière de jouet comme les figurines : la façade et son arche, la cabine, les étages qui défilent derrière, le cadran, les lettres. Sans navigateur. */
import { Maille, type P3 } from "@/components/jeux/ville3d/briques";

const LAITON = "#b98c42";
const LAITON_FONCE = "#7d5a26";
// Le moteur éclaire fort : ces bordeaux sont plus sombres que ceux de etage.css pour en avoir la couleur à l'écran.
const MUR = "#2d0c19";
const FILET = "#33111c";
const PAROI = "#481523";
const TAPIS = "#3f0f1c";
const PALIER = "#d1b284";
const PALIER_CREUX = "#bd9a68";
const NUIT = "#260710";

/** L'ouverture de la cabine : sa demi-largeur, sa hauteur au milieu, et la hauteur du cintre. */
export type Ouverture = { l: number; h: number; cintre: number };
export const PROFONDEUR = 4.2;
/** D'un étage au suivant. */
export const ETAGE = 9.5;
/** Le cadran, aux mesures du dessin du jeu (112 x 62, centre en 56 ; 54). */
export const CADRAN = { l: 3, unite: 3 / 112 };
export const LETTRE = 0.56;

/** Un cordon rond de rayon `r` le long d'un tracé de face. */
function cordon(m: Maille, trace: (u: number) => P3, r: number, n: number) {
  const e = 1e-3;
  return m.nappe(
    (u, v) => {
      const p = trace(u);
      const a = trace(Math.max(0, u - e));
      const b = trace(Math.min(1, u + e));
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const c = Math.cos(v * Math.PI * 2) * r;
      return [p[0] - ((b[1] - a[1]) / l) * c, p[1] + ((b[0] - a[0]) / l) * c, p[2] + Math.sin(v * Math.PI * 2) * r];
    },
    n,
    8,
  );
}

/** Le bord de l'arche, de gauche à droite. */
const arche =
  ({ l, h, cintre }: Ouverture) =>
  (u: number): P3 => {
    const a = Math.PI * u;
    const c = Math.cos(a);
    return [-Math.sign(c) * Math.abs(c) ** 0.7 * l, h - cintre + Math.max(0, Math.sin(a)) ** 0.7 * cintre, 0];
  };

/** Le mur du palier, uni, percé par l'arche cerclée de laiton. */
export function facade(o: Ouverture) {
  const m = new Maille();
  const { l, h, cintre } = o;
  const bord = arche(o);
  m.peindre(MUR, { brille: 0.01 });
  for (const s of [-1, 1]) m.boite(s * (l + 30), 0, -0.3, 30, 40, 0.3, 0, "");
  m.boite(0, h + 30, -0.3, l + 0.05, 30, 0.3, 0, "").boite(0, -20.05, -0.3, l + 0.05, 20, 0.3, 0, "");
  m.nappe((u, v) => [bord(u)[0], bord(u)[1] + (h - bord(u)[1]) * v, 0], 48, 1);
  m.peindre(LAITON_FONCE, { brille: 0.4 }).nappe((u, v) => [bord(u)[0], bord(u)[1], -0.6 * v], 48, 1);
  m.peindre(FILET, { brille: 0 });
  for (let x = l + 1.1; x < 40; x += 1.6) for (const s of [-1, 1]) m.boite(s * x, 0, 0, 0.025, 40, 0.004, 0, "");
  cordon(m.peindre(LAITON, { brille: 0.85 }), bord, 0.13, 64);
  for (const s of [-1, 1]) m.tube([[s * l, 0, 0], [s * l, h - cintre + 0.05, 0]], 0.13, 10).boite(s * l, h - cintre, 0.02, 0.2, 0.1, 0.2, 0.05, "");
  m.boite(0, -0.09, 0.1, l + 0.5, 0.11, 0.32, 0.06, "");
  return m;
}

/** La cabine : ses parois, son tapis, sa main courante ; le fond est ouvert sur les étages. */
export function cabine({ l, h }: Ouverture) {
  const m = new Maille();
  // Elle commence derrière l'épaisseur du mur.
  const z = -PROFONDEUR / 2 - 0.3;
  const p = PROFONDEUR / 2 - 0.3;
  m.peindre(TAPIS, { brille: 0.06 }).boite(0, -0.12, -PROFONDEUR / 2 - 0.02, l, 0.12, PROFONDEUR / 2, 0, "");
  m.peindre(PAROI, { brille: 0.12 });
  for (const s of [-1, 1]) m.boite(s * (l + 0.2), h / 2, z, 0.2, h / 2 + 0.3, p, 0, "");
  m.boite(0, h + 0.35, z, l + 0.4, 0.1, p, 0, "");
  m.peindre(LAITON, { brille: 0.8 });
  for (const s of [-1, 1]) m.boite(s * (l - 0.06), h / 2, -PROFONDEUR, 0.09, h / 2 + 0.3, 0.09, 0.04, "");
  m.boite(0, 0.03, -PROFONDEUR, l, 0.08, 0.1, 0.04, "").boite(0, 1.5, -PROFONDEUR, l, 0.06, 0.06, 0.03, "");
  return m;
}

/** Un étage vu par le fond de la cabine : son palier éclairé, et le plancher sombre qui passe quand on monte. */
export function etage() {
  const m = new Maille();
  const haut = ETAGE - 1.7;
  m.peindre(PALIER, { brille: 0.05, braise: 0.12 }).boite(0, haut / 2 - 0.4, -6.4, 14, haut / 2, 0.1, 0, "");
  m.peindre(PALIER_CREUX, { brille: 0.05, braise: 0.1 });
  for (let i = -6; i <= 6; i++) m.boite(i * 1.7, haut / 2 - 0.4, -6.3, 0.03, haut / 2, 0.02, 0, "");
  m.peindre(NUIT, { brille: 0.1 }).boite(0, haut + 0.45, -6.1, 14, 0.85, 0.3, 0, "");
  m.peindre(LAITON, { brille: 0.8 }).boite(0, haut - 0.4, -5.78, 14, 0.09, 0.06, 0, "").boite(0, haut + 1.3, -5.78, 14, 0.09, 0.06, 0, "");
  return m;
}

/** Le cercle en laiton du cadran ; son dessin est posé dedans. */
export function cadran() {
  const m = new Maille();
  const r = 52 * CADRAN.unite;
  const arc = (u: number, k: number, z: number): P3 => [-Math.cos(Math.PI * u) * k, Math.sin(Math.PI * u) * k, z];
  m.peindre(NUIT, { brille: 0.2 }).nappe((u, v) => arc(u, r * v, 0.1), 40, 1);
  cordon(m.peindre(LAITON, { brille: 0.85 }), (u) => arc(u, r, 0.1), 0.075, 48);
  return m.boite(0, -0.05, 0.08, r + 0.075, 0.07, 0.12, 0.04, "");
}

/** L'aiguille, dressée ; on la tourne d'un cran par étage. */
export function aiguille() {
  const m = new Maille();
  const l = 42 * CADRAN.unite;
  m.peindre("#f2d690", { brille: 0.7 }).boite(0, l / 2, 0, 0.032, l / 2, 0.03, 0, "");
  return m.peindre(LAITON, { brille: 0.9 }).boule(0, 0, 0, 0.14, 0.14, 0.09, 14);
}

/** La lettre qu'on lève : un disque de velours cerclé de laiton, sur un manche. `juste` : le vert de la bonne réponse. */
export function raquette(juste: boolean) {
  const m = new Maille();
  const r = LETTRE;
  m.peindre(LAITON, { brille: 0.8 }).boite(0, -r - 0.8, -0.02, 0.055, 0.85, 0.05, 0.02, "");
  m.poser(0, 0, 0, { rx: Math.PI / 2 }, () => m.tour(0, -0.08, 0, [[0, 0], [r - 0.03, 0], [r, 0.04], [r, 0.13], [r - 0.09, 0.17], [r - 0.09, 0.12]], 32));
  return m.peindre(juste ? "#36905c" : NUIT, { brille: 0.15 }).poser(0, 0, 0, { rx: Math.PI / 2 }, () => m.tour(0, 0, 0, [[r - 0.09, 0.045], [0, 0.045]], 32));
}

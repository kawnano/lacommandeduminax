/** Les volumes de la démo du contrat, en matière de jouet comme les figurines : la pièce, le bureau, la lampe, le papier, le tampon. Sans navigateur. */
import { Maille, melange } from "@/components/jeux/ville3d/briques";

const BOIS = "#6b4129";
const BOIS_SOMBRE = "#4a2c1d";
const LAITON = "#d9a441";
const PAPIER = "#ece2c6";

/** Le plateau du bureau : sa hauteur, et ses bords devant et derrière. */
export const BUREAU = { y: 1.5, avant: 4.3, arriere: 2.05, demi: 4.4 };
/** Le contrat. */
export const PAPIER_T = { l: 2.7, h: 2.88 };
/** Où est posée la lampe. */
export const LAMPE = { x: -2.75, z: 2.9 };

/** Un mur et un sol unis ; une lumière douce sur le mur, derrière chacun de ceux qui se tiennent en `lumieres`. */
export function piece(lumieres: readonly number[]) {
  const m = new Maille();
  const eclat = (x: number, y: number) => Math.max(...lumieres.map((l) => Math.exp(-((x - l) ** 2 + (y - 3.6) ** 2) / 16)));
  const [large, haut] = [120, 34];
  const sur = (u: number, v: number) => [(u - 0.45) * large, v * haut - 1] as const;
  m.peindre("#ffffff", { brille: 0 }).nappe((u, v) => [...sur(u, v), -3.1], 160, 44, (u, v) => melange("#373d42", "#635f5b", eclat(...sur(u, v))));
  m.peindre("#31363a", { brille: 0.03 }).boite(8, 0.28, -3.05, 70, 0.28, 0.08, 0, "");
  m.peindre("#383d41", { brille: 0.06 }).boite(8, -0.3, 20, 70, 0.3, 24, 0, "");
  return m;
}

export function bureau() {
  const m = new Maille();
  const { y, avant, arriere, demi } = BUREAU;
  const z = (avant + arriere) / 2;
  const p = (avant - arriere) / 2;
  m.peindre(BOIS, { brille: 0.4 }).boite(0, y - 0.13, z, demi, 0.13, p, 0.08, "");
  m.peindre(BOIS_SOMBRE, { brille: 0.25 }).boite(0, (y - 0.26) / 2, z, demi - 0.25, (y - 0.26) / 2, p - 0.2, 0.06, "");
  return m;
}

/** La lampe de bureau : un pied en laiton, un abat-jour vert, sa lumière dessous. */
export function lampe() {
  const m = new Maille();
  m.peindre(LAITON, { brille: 0.8 })
    .tour(0, 0, 0, [[0, 0], [0.5, 0], [0.5, 0.08], [0.3, 0.17], [0.08, 0.22], [0.07, 1.5], [0, 1.52]], 24)
    .boule(0, 1.95, 0, 0.09);
  m.peindre("#1f7a55", { brille: 0.5, braise: 0.1 }).tour(0, 1.25, 0, Array.from({ length: 11 }, (_, i) => [0.86 * Math.cos((i / 20) * Math.PI), 0.66 * Math.sin((i / 20) * Math.PI)]), 40);
  m.peindre("#ffe2a0", { brille: 0, braise: 1 }).tour(0, 1.27, 0, [[0, 0], [0.82, 0]], 32);
  return m;
}

/** Le contrat, debout, sa face vers nous. */
export const papier = () => new Maille().peindre(PAPIER, { brille: 0.05 }).boite(0, 0, 0, PAPIER_T.l / 2, PAPIER_T.h / 2, 0.02, 0, "");

/** Le tampon, couché : son caoutchouc vers le fond, son manche vers nous. */
export function tampon() {
  const m = new Maille();
  m.peindre("#8f1d14", { brille: 0.1 }).boite(0, 0, 0.05, 0.92, 0.36, 0.06, 0, "");
  m.peindre(BOIS, { brille: 0.5 }).boite(0, 0, 0.26, 0.98, 0.42, 0.16, 0.08, "");
  m.poser(0, 0, 0.4, { rx: Math.PI / 2 }, () => m.peindre(BOIS_SOMBRE, { brille: 0.7 }).tour(0, 0, 0, [[0.2, 0], [0.13, 0.25], [0.15, 0.5], [0.3, 0.75], [0.3, 0.95], [0.18, 1.12], [0, 1.16]], 24));
  return m;
}

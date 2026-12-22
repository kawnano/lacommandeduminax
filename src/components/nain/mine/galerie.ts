/**
 * Une galerie de la mine, vue en coupe : le tunnel où marchent les joueurs et le Nain, et dessous la roche avec la mèche et les quatre
 * dalles. Ses mesures viennent de la page (les vrais boutons) : la roche se construit autour. Une seule galerie par question.
 */
import type { Volume } from "@/components/jeux/de-face/moteur";
import { Maille, nuance, type P3 } from "@/components/jeux/ville3d/briques";
import { BLANC, BOIS, borner, bruit, dalle, GALERIES, gemme, hasard, mix, PIERRE, surface } from "./roche";

/** Un rectangle de la page, en pixels. */
export type Cadre = { left: number; top: number; width: number; height: number };
/** Où tout se pose. `places` : le milieu de chaque joueur. `mur` : la galerie s'arrête à gauche, contre la roche où l'accueil écrit son titre. */
export type Plan = { galerie: Cadre; places: { toi: number; adv: number }; meche: Cadre | null; dalles: Cadre[]; mur?: boolean };

/** L'écran en unités de la scène, et la largeur d'une galerie. */
export type Vue = { L: number; H: number; demiL: number; demiH: number; W: number; tel: boolean };

/** La face des dalles : là, un pixel de la page est un pixel de la scène. */
export const FACE = 0.5;
/** La paroi du fond, et le bout du couloir derrière le Nain. */
const FOND = -2.6;
const BOUT = -7.6;
/** Le nombre de morceaux de la mèche. */
export const BRINS = 60;

export type Dalle = { x: number; y: number; l: number; h: number; trou: Volume; pierre: Volume; gemme: Volume };
export type Galerie = {
  k: number;
  X: number;
  sol: number;
  toit: number;
  h: number;
  ecart: { toi: number; adv: number };
  /** À quelle distance du milieu sont les étais, et le haut du couloir. */
  cadre: number;
  couloir: number;
  roche: Volume;
  fond: Volume;
  bois: Volume;
  /** La roche à gauche de la galerie ; elle suit la caméra. */
  mur: Volume | null;
  gemmes: Volume;
  /** Les gemmes qui scintillent : x, y, z, et leur moment. */
  eclats: [number, number, number, number][];
  meche: { x0: number; x1: number; y: number; corde: Volume } | null;
  dalles: Dalle[];
  liberer: () => void;
};

/** `petit` garde les volumes qui servent à plusieurs galeries (deux dalles de même taille). */
export function batirGalerie(k: number, plan: Plan, { L, H, demiL, demiH, W, tel }: Vue, mailler: (m: Maille) => Volume, petit: (nom: string, f: (m: Maille) => void) => Volume): Galerie {
  const C = GALERIES[k];
  const X = k * W;
  const demi = W / 2;
  const libres: Volume[] = [];
  const faire = (f: (m: Maille) => void) => {
    const m = new Maille();
    f(m);
    const v = mailler(m);
    libres.push(v);
    return v;
  };
  const U = L / (demiL * 2);
  const enX = (px: number) => ((px / L) * 2 - 1) * demiL;
  const monde = (r: Cadre) => ({ x: enX(r.left + r.width / 2) + X, y: (1 - ((r.top + r.height / 2) / H) * 2) * demiH, l: r.width / U, h: r.height / U });

  const g = monde(plan.galerie);
  const sol = g.y - g.h / 2;
  const toit = g.y + g.h / 2;
  const loin = demiH * 1.3 + 1;
  const ecart = { toi: enX(plan.places.toi), adv: enX(plan.places.adv) };
  const cadre = Math.min(demiL * 0.93, plan.mur ? Math.max(ecart.adv + 1.2, g.l / 2 + 0.35) : Math.max(ecart.adv + 1.9, 6.6));
  const cotes = [-1, 1];
  const etais = tel ? cotes : [-1.6, -1, 1, 1.6];

  // La roche, en blanc : sa couleur vient de la galerie où l'on est, elle change en marchant. Des veines à peine marquées la traversent,
  // jamais assez pour gêner la lecture ; ses bords, au plafond et au sol, sont irréguliers.
  const veine = (x: number, y: number) => 0.93 + 0.13 * bruit(x * 0.12, y * 1.5 + x * 0.16 + bruit(x * 0.5, y * 0.5, 3) * 2.2, 7) + 0.05 * bruit(x * 3.1, y * 3.1, 1);
  const pan = (m: Maille, y0: number, y1: number, bas: boolean, haut: boolean) => {
    const nu = Math.round(W / 0.3);
    const nv = Math.max(4, Math.round((y1 - y0) / 0.3));
    surface(
      m,
      nu,
      nv,
      { brille: 0.04 },
      (i, j) => {
        const x = X - demi + (i / nu) * W;
        const y = mix(y0, y1, j / nv);
        if (j === 0 && bas) return [x, y + (bruit(x * 1.3, 2, 5) - 0.35) * 0.2, 0.13];
        if (j === nv && haut) return [x, y + (bruit(x * 1.7, 9, 5) - 0.6) * 0.07, 0.15];
        return [x, y, 0.25];
      },
      (_i, _j, p) => [nuance(BLANC, borner(veine(p[0], p[1]), 0, 1)), 1],
    );
  };
  const roche = faire((m) => {
    m.peindre(BLANC, { brille: 0.04 });
    m.boite(X, (sol - loin) / 2, -1.25, demi, (sol + loin) / 2, 1.35, 0, "x+x-");
    m.boite(X, (toit + loin) / 2 + 0.05, -1.25, demi, (loin - toit) / 2, 1.35, 0, "x+x-");
    pan(m, -loin, sol, false, true);
    pan(m, toit, loin, true, false);
  });

  const mur = plan.mur
    ? faire((m) => {
        const bord = X - cadre - 0.6;
        // Elle déborde sur la roche du haut et du bas, là où elle redevient plate : aucun joint ne se voit.
        const [y0, y1] = [sol - 0.9, toit + 0.9];
        const nu = Math.round((bord - X + demi) / 0.3);
        const nv = Math.max(4, Math.round((y1 - y0) / 0.3));
        const taillee = (y: number) => y > sol - 0.1 && y < toit + 0.1;
        const coupe = (y: number) => (bruit(1, (y - sol) * 1.1, 5) - 0.5) * 0.5;
        surface(
          m,
          nu + 2,
          nv,
          { brille: 0.04 },
          (i, j) => {
            const y = mix(y0, y1, j / nv);
            if (i > nu && !taillee(y)) return [bord + coupe(y) + (i - nu) * 0.1, y, 0.24];
            if (i > nu) return [bord + coupe(y) + (i - nu) * 0.05, y, i === nu + 1 ? 0.1 : -1.4];
            return [mix(X - demi, bord + coupe(y) * (i === nu ? 1 : 0), i / nu), y, 0.255];
          },
          (i, _j, p) => [nuance(BLANC, borner(veine(p[0], p[1]), 0, 1)), i > nu + 1 && taillee(p[1]) ? 0.4 : 1],
        );
      })
    : null;

  // Au fond, la paroi taillée à la pioche, et un couloir qui s'enfonce derrière le Nain.
  const relief = (x: number, y: number) => (bruit(x * 0.9, y * 0.9, 4) - 0.4) * 0.75 + (bruit(x * 2.4, y * 2.4, 8) - 0.5) * 0.35;
  const oh = Math.min(g.h * 0.76, 3);
  const ol = Math.min(demiL * 0.3, 1.5);
  const fond = faire((m) => {
    const mur = (x0: number, x1: number, y0: number, y1: number) => {
      const nu = Math.max(3, Math.round((x1 - x0) / 0.3));
      const nv = Math.max(3, Math.round((y1 - y0) / 0.3));
      surface(
        m,
        nu,
        nv,
        { brille: 0.05 },
        (i, j) => {
          const [x, y] = [mix(x0, x1, i / nu), mix(y0, y1, j / nv)];
          return [x, y, FOND + relief(x, y)];
        },
        (_i, _j, p) => [nuance(BLANC, borner(0.78 + 0.25 * bruit(p[0] * 1.4, p[1] * 1.4, 6), 0, 1)), 1],
      );
    };
    mur(X - demi, X - ol, sol - 0.2, toit + 0.6);
    mur(X + ol, X + demi, sol - 0.2, toit + 0.6);
    mur(X - ol, X + ol, sol + oh, toit + 0.6);
    // Les parois du couloir, de plus en plus sombres, puis la pénombre.
    const face = (a: P3, b: P3, c: P3, d: P3, n: P3) => {
      const q = m.n;
      m.som(...a, ...n, 0.9);
      m.som(...b, ...n, 0.9);
      m.som(...c, ...n, 0.12);
      m.som(...d, ...n, 0.12);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] > 0) m.quad(q, q + 1, q + 2, q + 3);
      else m.quad(q, q + 3, q + 2, q + 1);
    };
    m.peindre(nuance(BLANC, 0.9), { brille: 0.04 });
    const [avant, y1] = [FOND + 0.3, sol + oh];
    for (const s of cotes) face([X + s * ol, sol, avant], [X + s * ol, y1, avant], [X + s * ol, y1, BOUT], [X + s * ol, sol, BOUT], [-s, 0, 0]);
    face([X - ol, y1, avant], [X + ol, y1, avant], [X + ol, y1, BOUT], [X - ol, y1, BOUT], [0, -1, 0]);
    face([X - ol, sol, avant + 0.3], [X + ol, sol, avant + 0.3], [X + ol, sol, BOUT], [X - ol, sol, BOUT], [0, 1, 0]);
    m.peindre(nuance(BLANC, 0.62), { brille: 0 }).boite(X, sol + oh / 2, BOUT - 0.1, ol, oh / 2, 0.1, 0, "");
  });

  // Ce qui tient la mine : des étais de bois, une poutre, et les cadres du couloir.
  const bois = faire((m) => {
    for (const s of etais) {
      const x = X + borner(s * cadre, 0.3 - demi, demi - 0.3);
      m.peindre(BOIS, { brille: 0.2 }).boite(x, g.y, -1.5, 0.17, g.h / 2 + 0.1, 0.17, 0.05, "");
      m.poser(x - Math.sign(s) * 0.42, toit - 0.42, -1.5, { rz: Math.sign(s) * 0.8 }, () => m.boite(0, 0, 0, 0.42, 0.09, 0.1, 0.04, ""));
    }
    m.peindre(nuance(BOIS, 0.9), { brille: 0.2 }).boite(X, toit - 0.1, -1.5, tel ? cadre + 0.4 : demi, 0.17, 0.2, 0.06, "");
    for (const [z, e, clair] of [
      [-2.35, 0.13, 0.86],
      [-4.6, 0.12, 0.72],
      [-6.8, 0.12, 0.72],
    ]) {
      m.peindre(nuance(BOIS, clair), { brille: 0.12 });
      for (const s of cotes) m.boite(X + s * (ol - e * 0.6), sol + oh / 2, z, e, oh / 2, 0.13, 0.04, "");
      m.boite(X, sol + oh - e * 0.6, z, ol + 0.12, e, 0.15, 0.04, "");
    }
  });

  // Les gemmes : au sol, dans la paroi, et sur un grand écran dans la roche de chaque côté des réponses.
  const eclats: Galerie["eclats"] = [];
  const h = (q: number) => hasard(k * 3.1 + q, 5, 2);
  const gemmes = faire((m) => {
    for (const s of cotes)
      for (const [x, y, r, a] of [
        [0, 0.16, 0.3, 0.1],
        [-0.36, 0.08, 0.2, 0.5],
        [0.34, 0.06, 0.17, -0.45],
      ])
        m.poser(X + s * ecart.adv * 0.5 + x, sol + y, -2.1, { rz: a, rx: 0.2 }, () => gemme(m, r, C.gemme, 0));
    for (const s of etais) {
      const x = X + s * mix(ol + 0.5, cadre - 0.45, 0.28 + h(s * 5) * 0.28);
      const y = sol + g.h * (0.7 + 0.16 * h(s));
      const t = 0.13 + 0.06 * h(s + 2);
      m.poser(x, y, FOND + relief(x, y) + 0.03, { rx: 1.2, rz: h(1) * 2 }, () => gemme(m, t, C.gemme, 0.15));
      m.poser(x + 0.2, y - 0.13, FOND + relief(x + 0.2, y - 0.13) + 0.02, { rx: 1.1, rz: 1 }, () => gemme(m, t * 0.6, C.gemme, 0.15));
      eclats.push([x, y, FOND + relief(x, y) + 0.3, h(s * 7) * 6]);
    }
    const bord = plan.dalles.length ? Math.max(...plan.dalles.map((d) => Math.abs(monde(d).x - X) + monde(d).l / 2)) : plan.meche ? 0 : demiL * 0.45;
    const libre = demiL - bord;
    if (tel || libre < 2.6 || plan.mur) return;
    const hauteur = sol + demiH;
    for (const s of cotes)
      for (const [u, v, taille] of [
        [0.42, 0.68, 0.3],
        [0.7, 0.4, 0.42],
        [0.36, 0.2, 0.26],
      ]) {
        const x = X + s * (bord + libre * (u + 0.12 * (h(s * 11 + u * 9) - 0.5)));
        const y = -demiH + hauteur * (v + 0.1 * (h(s * 5 + v * 7) - 0.5));
        const grand = taille * (0.85 + 0.35 * h(s + u));
        for (const [dx, dy, e, rz] of [
          [0, 0, 1, 0.2],
          [0.85, -0.35, 0.62, 1.1],
          [-0.7, -0.5, 0.5, -0.7],
          [0.2, 0.75, 0.42, 0.5],
        ])
          m.poser(x + dx * grand, y + dy * grand, 0.24, { rx: 1.25, rz: rz + h(u + dx) * 1.5 }, () => gemme(m, grand * e, C.gemme, 0.05));
        eclats.push([x, y, 0.8, h(s * 3 + v) * 6]);
      }
  });

  // La mèche : une corde droite, qui se consume de droite à gauche jusqu'aux bâtons.
  let meche: Galerie["meche"] = null;
  if (plan.meche) {
    const q = monde(plan.meche);
    const [x0, x1] = [q.x - q.l / 2 + 0.55, q.x + q.l / 2];
    const points = Array.from({ length: BRINS + 1 }, (_, i) => [mix(x0, x1, i / BRINS), q.y + Math.sin(i * 0.5) * 0.02, FACE]);
    meche = { x0, x1, y: q.y, corde: faire((m) => m.peindre("#f3e6c8", { brille: 0.15 }).tube(points, 0.062, 8)) };
  }

  const dalles = plan.dalles.map((r, i): Dalle => {
    const d = monde(r);
    const cle = `${d.l.toFixed(2)}x${d.h.toFixed(2)}`;
    return {
      ...d,
      trou: petit(`trou${cle}`, (m) => m.peindre(BLANC, { brille: 0 }).boite(0, 0, 0, d.l / 2 + 0.05, d.h / 2 + 0.05, 0.03, 0.03, "")),
      pierre: petit(`pierre${cle}${i % 2}`, (m) => dalle(m, d.l, d.h, 0.3, i % 2, PIERRE)),
      gemme: petit(`coeur${cle}${C.gemme}`, (m) => m.peindre(C.gemme, { brille: 0.7 }).boite(0, 0, 0, d.l / 2, d.h / 2, 0.2, 0.16, "")),
    };
  });

  return { k, X, sol, toit, h: g.h, ecart, cadre, couloir: oh, roche, fond, bois, mur, gemmes, eclats, meche, dalles, liberer: () => libres.forEach((v) => v.liberer()) };
}

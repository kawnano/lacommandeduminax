/**
 * Des loges mises en scène pour le photomaton : la même pièce et les mêmes meubles, rangés autour d'une place libre où l'on pose.
 * Rend tous les triangles et toutes les lampes ; la lumière se calcule ensuite, une fois pour toutes (outils/decors.py).
 */
import { appliquer, IDENTITE, mul, suite, tourY, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { situer } from "./adresses";
import { creerDecor } from "./decor";
import type { P3 } from "./format";
import { SALLE, type Loge, type Objet } from "./monde";
import type { Moteur } from "./moteur";
import { MURS, SOLS } from "./piece";
import { nuance, Volume } from "./volume";

type Court = Omit<Objet, "i"> & { dessus?: Omit<Objet, "i" | "sur">[] };
type Plateau = {
  mur: [string, number];
  sol: [string, number];
  /** Le plafond et sa corniche. */
  haut: [string, string];
  /** La grande lumière de face (couleur), ce que renvoie le reste de la salle derrière l'appareil, et la force des lampes. */
  face: P3;
  salle: P3;
  lampes: number;
  brille: number;
  cible: P3;
  objets: Court[];
};
/** La pièce s'allonge vers l'appareil photo, pour qu'on n'en voie jamais le bout. */
const PROFOND = 13;
const DEVANT = PROFOND - SALLE.p / 2;

export const PLATEAUX: Record<string, Plateau> = {
  bal: {
    mur: ["boiseries", 1], sol: ["damier", 1], haut: ["#2b2350", "#e9b84a"], face: [1.0, 0.9, 0.82], salle: [0.1, 0.08, 0.17], lampes: 1, brille: 0.4, cible: [0, 1.6, 0],
    objets: [
      { m: "tapis-rond", x: 0, z: 0.1, c: 1 },
      { m: "lustre", x: 0, z: -1.6 },
      { m: "rideau-velours", x: -1.9, z: 0, mur: "fond", y: 1.75 },
      { m: "rideau-velours", x: 1.9, z: 0, mur: "fond", y: 1.75 },
      { m: "masque-mural", x: 0, z: 0, mur: "fond", y: 2.5 },
      { m: "colonne", x: -1.05, z: -2.7, dessus: [{ m: "gramophone", x: 0, z: 0 }] },
      { m: "colonne", x: 1.05, z: -2.7, dessus: [{ m: "bouquet", x: 0, z: 0, c: 2 }] },
      { m: "chandelier", x: -2.75, z: -2.5 },
      { m: "piano", x: 2.75, z: -1.9, r: 7 },
      { m: "canape", x: -3.3, z: -0.4, r: 2 },
      { m: "chandelier", x: 3.45, z: 0.4 },
      { m: "affiche-jeu", x: 0.6, z: 0, mur: "gauche", y: 2.25, c: 4 },
      { m: "rideau-velours", x: 0.2, z: 0, mur: "droite", y: 1.75 },
    ],
  },
  manege: {
    mur: ["rayures", 1], sol: ["parquet", 2], haut: ["#fff0dc", "#c8443a"], face: [1.0, 0.97, 0.92], salle: [0.34, 0.27, 0.24], lampes: 0.8, brille: 0.2, cible: [0, 1.6, 0],
    objets: [
      { m: "tapis-rond", x: 0, z: 0.1, c: 2 },
      { m: "cheval-bois", x: -1.75, z: -1.9, r: 1 },
      { m: "barbe-a-papa", x: 1.75, z: -2.1 },
      { m: "lettres-etoile", x: 0, z: -2.75, c: 1 },
      { m: "ballons", x: 3.2, z: -2.6 },
      { m: "bonbons", x: -3.3, z: -2.55, r: 1 },
      { m: "wagon", x: -3.1, z: -0.2, r: 2 },
      { m: "ballons", x: -0.95, z: -2.85, r: 3 },
      { m: "podium", x: 3.0, z: -0.3, dessus: [{ m: "tr-file", x: 0, z: 0, k: 0, c: 2 }, { m: "tr-file", x: 0, z: 0, k: 1, c: 1 }, { m: "tr-file", x: 0, z: 0, k: 2, c: 0 }] },
      { m: "guirlande-fanions", x: -2.1, z: 0, mur: "fond", y: 2.95 },
      { m: "guirlande-fanions", x: 0.3, z: 0, mur: "fond", y: 2.95 },
      { m: "guirlande-fanions", x: 2.6, z: 0, mur: "fond", y: 2.95 },
      { m: "guirlande", x: 0.4, z: 0, mur: "gauche", y: 3.0 },
      { m: "guirlande", x: -0.4, z: 0, mur: "droite", y: 3.0 },
      { m: "affiche-jeu", x: 0.4, z: 0, mur: "gauche", y: 2.05, c: 11 },
      { m: "cadre-photo", x: -0.4, z: 0, mur: "droite", y: 2.05, c: 7 },
    ],
  },
  classe: {
    mur: ["carreaux", 0], sol: ["parquet", 0], haut: ["#f6f1e4", "#a8653a"], face: [1.0, 0.99, 0.96], salle: [0.95, 1.0, 1.08], lampes: 0.5, brille: 0.2, cible: [0, 1.55, 0],
    objets: [
      { m: "ardoise", x: 0, z: 0, mur: "fond", y: 2.3 },
      { m: "bureau", x: 1.75, z: -2.1, r: 7, dessus: [{ m: "lampe-table", x: -0.25, z: 0, c: 1 }, { m: "globe", x: 0.25, z: 0 }] },
      { m: "squelette", x: -1.75, z: -2.4 },
      { m: "crayon-geant", x: -2.75, z: -2.65 },
      { m: "bibliotheque", x: 3.2, z: -2.9 },
      { m: "horloge", x: 2.45, z: 0, mur: "fond", y: 2.7 },
      { m: "pupitre", x: -2.55, z: -0.75, r: 1 },
      { m: "pupitre", x: 2.65, z: -0.35, r: 7 },
      { m: "etagere-pots", x: -3.65, z: -1.6, r: 2 },
      { m: "affiche-jeu", x: 0.1, z: 0, mur: "gauche", y: 2.4, c: 12 },
      { m: "fenetre", x: -0.6, z: 0, mur: "droite", y: 2.2, c: 1 },
      { m: "cadre-photo", x: -2.35, z: 0, mur: "fond", y: 2.6, c: 3 },
    ],
  },
  bureau: {
    mur: ["boiseries", 3], sol: ["hongrie", 1], haut: ["#3a2a22", "#c89a3a"], face: [1.0, 0.88, 0.74], salle: [0.14, 0.1, 0.07], lampes: 1, brille: 0.3, cible: [0, 1.55, 0],
    objets: [
      { m: "bureau-parrain", x: 0, z: -1.75, dessus: [{ m: "machine-a-ecrire", x: 0, z: 0 }] },
      { m: "fauteuil-club", x: 0, z: -2.7, c: 1 },
      { m: "tableau-cache", x: 0, z: 0, mur: "fond", y: 2.35 },
      { m: "bibliotheque", x: -2.3, z: -2.9 },
      { m: "bibliotheque", x: -3.5, z: -2.2, r: 1 },
      { m: "lampadaire", x: -1.25, z: -2.75 },
      { m: "bar", x: 2.3, z: -2.55, c: 1, dessus: [{ m: "etui-violon", x: 0, z: 0 }] },
      { m: "horloge", x: 1.45, z: 0, mur: "fond", y: 2.6 },
      { m: "cheminee", x: -3.55, z: -0.1, r: 2, c: 3, dessus: [{ m: "tr-contrat", x: -0.45, z: 0, c: 1 }, { m: "tr-contrat", x: 0, z: 0, c: 2 }, { m: "tr-contrat", x: 0.45, z: 0, c: 0 }] },
      { m: "coffre-fort", x: 3.4, z: -1.0, r: 6, dessus: [{ m: "gramophone", x: 0, z: 0 }] },
      { m: "fauteuil-club", x: 3.0, z: 0.6, r: 6, c: 1 },
      { m: "tapis-rond", x: 0, z: 0.1, c: 3 },
      { m: "affiche-jeu", x: 0.1, z: 0, mur: "gauche", y: 2.6, c: 10 },
      { m: "cadre-photo", x: -0.1, z: 0, mur: "droite", y: 2.3, c: 3 },
    ],
  },
};

/** Les octets d'un volume, comme la carte graphique les recevrait (volume.ts, `emballer`), en texte. */
type Morceau = { sommets: string; indices: string; M: number[]; allume: number; piece: boolean };
const texte = (t: Uint8Array) => {
  let r = "";
  for (let i = 0; i < t.length; i += 8192) r += String.fromCharCode(...t.subarray(i, i + 8192));
  return btoa(r);
};
declare global {
  interface Window {
    plateau: (id: string) => Promise<unknown>;
    plateaux: string[];
  }
}
situer("fichiers");
window.plateaux = Object.keys(PLATEAUX);
window.plateau = async (id) => {
  const p = PLATEAUX[id];
  const objets: Objet[] = [];
  let i = 0;
  for (const { dessus = [], ...o } of p.objets) {
    const n = ++i;
    objets.push({ i: n, ...o });
    for (const d of dessus) objets.push({ i: ++i, sur: n, ...d });
  }
  const loge: Loge = { mur: p.mur[0], cm: p.mur[1], sol: p.sol[0], cs: p.sol[1], heure: "nuit", objets, compagnon: null };
  // Un moteur qui ne dessine rien : il garde les volumes et les images tels quels.
  const faux = { mailler: (v: Volume) => v, texture: (s: TexImageSource) => s, traces: () => {}, charger: () => Promise.reject(new Error("aucun meuble rare ici")) } as unknown as Moteur;
  const decor = creerDecor(faux, true);
  decor.poser(loge, 0);
  for (let k = 1; k < 60 && !(decor.pret() && k > 20); k++) {
    decor.vivre(0.1, 0, 0);
    decor.scene(0);
    await new Promise((r) => setTimeout(r, 60));
  }
  const s = decor.scene(0);
  const morceaux: Morceau[] = [];
  const garder = (v: Volume, M: Matrice, allume = 1, piece = false) => {
    if (!v.n) return;
    const { sommets, indices } = v.emballer();
    morceaux.push({ sommets: texte(sommets), indices: texte(new Uint8Array(indices.buffer)), M: [...M], allume, piece });
  };
  for (const o of s.objets) if (!o.piece) garder(o.maille as unknown as Volume, o.M, o.allume);
  const { l, h } = SALLE;
  const mur = MURS.find((q) => q.id === p.mur[0])!;
  const sol = SOLS.find((q) => q.id === p.sol[0])!;
  const faire = (f: (v: Volume) => void, M: Matrice) => {
    const v = new Volume();
    f(v);
    garder(v, M, 1, true);
  };
  const milieu = DEVANT - PROFOND / 2;
  faire((v) => sol.faire(v, l, PROFOND, sol.couleurs[p.sol[1] % sol.couleurs.length]), translation(0, 0, milieu));
  const cm = mur.couleurs[p.mur[1] % mur.couleurs.length];
  faire((v) => mur.faire(v, l, h, cm), translation(0, 0, -SALLE.p / 2));
  faire((v) => mur.faire(v, PROFOND, h, cm), mul(translation(-l / 2, 0, milieu), tourY(Math.PI / 2)));
  faire((v) => mur.faire(v, PROFOND, h, cm), mul(translation(l / 2, 0, milieu), tourY(-Math.PI / 2)));
  const [plafond, corniche] = p.haut;
  faire((v) => {
    const z = -SALLE.p / 2;
    v.peindre(plafond, { brille: 0.08 }).bloc(0, h + 0.1, milieu, l / 2 + 0.2, 0.1, PROFOND / 2 + 0.2, 0.02);
    // la corniche, en trois rangs, et deux poutres
    for (const [e, y, c] of [[0.2, 0.05, corniche], [0.13, 0.13, nuance(corniche, 0.8)], [0.07, 0.2, corniche]] as const) {
      v.peindre(c, { brille: 0.45 });
      v.bloc(0, h - y, z + e / 2, l / 2, 0.045, e / 2 + 0.02, 0.025);
      for (const k of [-1, 1]) v.bloc(k * (l / 2 - e / 2), h - y, milieu, e / 2 + 0.02, 0.045, PROFOND / 2, 0.025);
    }
    v.peindre(nuance(plafond, 0.88), { brille: 0.15 });
    for (const q of [0.6, 4.2]) v.bloc(0, h - 0.06, q, l / 2, 0.1, 0.16, 0.04);
  }, IDENTITE);
  const images = await Promise.all(
    s.images.map(async (q) => {
      const src = q.texture as unknown as HTMLImageElement | HTMLCanvasElement;
      // Pas de photo dans un décor : l'image devient une grille de points colorés.
      const aspect = Math.hypot(q.M[0], q.M[1], q.M[2]) / Math.hypot(q.M[4], q.M[5], q.M[6]);
      const ny = aspect > 1.4 ? 76 : aspect > 0.9 ? 44 : 84;
      const nx = Math.round(ny * aspect);
      const c = Object.assign(document.createElement("canvas"), { width: nx * 4, height: ny * 4 });
      const g = c.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      g.drawImage(src, 0, 0, nx * 4, ny * 4);
      const petit = Object.assign(document.createElement("canvas"), { width: nx, height: ny });
      const gp = petit.getContext("2d")!;
      gp.imageSmoothingQuality = "high";
      gp.drawImage(c, 0, 0, nx, ny);
      return { M: [...q.M], nx, ny, rgba: [...gp.getImageData(0, 0, nx, ny).data], lueur: q.lueur ?? 0 };
    }),
  );
  const lampes = [...decor.vivants()].flatMap((v) => {
    const a = v.m.lampe;
    if (!a || v.allume < 0.5) return [];
    return [{ p: appliquer(suite(v.M), [a.x, a.y, a.z]), c: a.c.map((k) => k * a.force * p.lampes), portee: a.portee, id: v.m.id }];
  });
  return { id, morceaux, images, lampes, face: p.face, salle: p.salle, brille: p.brille, cible: p.cible, manque: decor.pret() ? 0 : 1 };
};

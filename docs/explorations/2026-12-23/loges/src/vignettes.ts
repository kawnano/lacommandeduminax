/** Les vignettes du panneau : chaque objet, mur, sol, loge et compagnon rendu par le moteur sur fond transparent. Voir outils/vignettes.mjs. */
import { IDENTITE, mul, suite, tourY, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { AMBIANCES } from "./ambiances";
import { CATALOGUE } from "./catalogue";
import { creerDecor } from "./decor";
import type { Meuble } from "./format";
import { matriceBouge } from "./monde";
import { creerMoteur, type Objet, type Scene } from "./moteur";
import { MURS, SOLS } from "./piece";
import { chargerPieces, FICHES, mouvoir, RIGIDE, TAILLE } from "./pieces";
import { NOMS_COMPAGNONS } from "./vie";
import { Volume } from "./volume";

const toile = document.createElement("canvas");
const moteur = creerMoteur(toile)!;
const decor = creerDecor(moteur, true);
const JOUR = { clair: [1.08, 1.02, 0.95] as [number, number, number], sombre: [0.62, 0.64, 0.74] as [number, number, number] };
const base: Omit<Scene, "vue" | "objets"> = { ...JOUR, salle: { l: 20, p: 20, h: 9 }, version: 0, verres: [], figurines: [], images: [], halos: [], lampes: [], grille: 0, empreinte: null, pose: { c: [0, 0, 0], a: 0, y: 0 } };
let version = 0;

/** Cadre une boîte au plus juste et rend l'image. */
async function rendre(s: Partial<Scene> & { objets: Scene["objets"] }, b: { x: number; y0: number; y1: number; z: number }, lacet: number, pente: number, l: number, h: number, marge = 1.04) {
  moteur.taille(l * 2, h * 2, 1);
  const cible: [number, number, number] = [0, (b.y0 + b.y1) / 2, 0];
  const [sl, cl, sp, cp] = [Math.sin(lacet), Math.cos(lacet), Math.sin(pente), Math.cos(pente)];
  const t = Math.tan(0.2);
  let d = 0;
  for (const x of [-b.x, b.x]) for (const y of [b.y0, b.y1]) for (const z of [-b.z, b.z]) {
    const v = [x, y - cible[1], z];
    const p = (v[0] * sl + v[2] * cl) * cp + v[1] * sp;
    d = Math.max(d, p + (Math.abs(v[0] * cl - v[2] * sl) / t / (l / h)), p + Math.abs(v[1] * cp - (v[0] * sl + v[2] * cl) * sp) / t);
  }
  moteur.rendre({ ...base, version: ++version, ...s, vue: { cible, lacet, pente, dist: d * marge, fov: 0.4, marges: [0, 0, 0, 0] } });
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(toile, 0, 0, l, h);
  return c;
}
async function objet(m: Meuble, c: number) {
  if (m.fichier) {
    const modele = await chargerPieces(moteur, m.fichier);
    const taille = TAILLE * (m.echelle ?? 1);
    console.log(m.id, "haut de", ((modele.haut - modele.bas) * taille).toFixed(2));
    return rendre({ objets: [], figurines: [{ modele, proportions: RIGIDE, x: 0, y: 0, z: 0, taille, pieces: mouvoir(modele, "repos", 0.6, false) }] }, { x: m.l / 2, y0: 0, y1: m.h, z: m.p / 2 }, 0.45, 0.3, 192, 192);
  }
  const r = decor.maillage(m, c);
  const etat = { allume: true, depuis: 0, occupe: false, t: 0.6 };
  const objets: Objet[] = [{ maille: r.corps, M: IDENTITE, allume: 0.8 }];
  m.parties?.forEach((p, i) => objets.push({ maille: r.parties[i], M: mul(translation(...p.pivot), matriceBouge(p.bouger(etat))), allume: 0.8 }));
  const images = [];
  for (const e of m.ecrans ?? []) {
    decor.ecrans.texture(e.quoi, c, true);
    decor.ecrans.vivre(3 + Math.random(), false);
    await new Promise((f) => setTimeout(f, 350));
    const texture = decor.ecrans.texture(e.quoi, c, true);
    if (texture) images.push({ texture, M: suite(translation(e.x, e.y, e.z), matriceBouge({ ry: e.ry, rx: e.rx }), new Float32Array([e.l, 0, 0, 0, 0, e.h, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) as Matrice), lueur: e.lueur ?? 0 });
  }
  const [y0, y1] = m.pose === "mur" ? [-m.h / 2, m.h / 2] : m.pose === "plafond" ? [-m.h, 0] : [0, m.h];
  return rendre({ objets, images, verres: r.verre ? [{ maille: r.verre, M: IDENTITE }] : [] }, { x: m.l / 2, y0, y1, z: m.p / 2 }, m.pose === "mur" ? 0.35 : 0.55, m.pose === "mur" ? 0.12 : m.pose === "tapis" ? 0.75 : m.pose === "plafond" ? 0.05 : 0.36, 192, 192);
}
declare global {
  interface Window {
    feuille: (nom: string) => Promise<{ image: string; cles: string[]; colonnes: number; lignes: number } | null>;
    feuilles: () => string[];
  }
}
const FEUILLES: Record<string, () => Promise<[string, HTMLCanvasElement][]>> = {};
for (const r of ["assises", "tables", "lumieres", "deco", "murs", "jeux", "trophees"])
  FEUILLES[r] = async () => {
    const l: [string, HTMLCanvasElement][] = [];
    for (const m of CATALOGUE.filter((q) => q.rayon === r))
      if (m.trophee) for (const k of [0, 1, 2]) l.push([`${m.id}:${k}`, await objet(m, k)]);
      else l.push([m.id, await objet(m, 0)]);
    return l;
  };
FEUILLES.piece = async () => {
  const l: [string, HTMLCanvasElement][] = [];
  for (const m of MURS) {
    const v = new Volume();
    m.faire(v, 4, 3.4, m.couleurs[0]);
    l.push([`mur:${m.id}`, await rendre({ objets: [{ maille: moteur.mailler(v, { ao: false }), M: tourY(0) }] }, { x: 1.5, y0: 0.35, y1: 2.6, z: 0 }, 0.3, 0.05, 224, 168, 0.94)]);
  }
  for (const m of SOLS) {
    const v = new Volume();
    m.faire(v, 6, 6, m.couleurs[0]);
    l.push([`sol:${m.id}`, await rendre({ objets: [{ maille: moteur.mailler(v, { ao: false }), M: IDENTITE }] }, { x: 1.5, y0: 0, y1: 0, z: 1.3 }, 0.6, 0.8, 224, 168, 0.72)]);
  }
  return l;
};
FEUILLES.ambiances = async () => {
  const l: [string, HTMLCanvasElement][] = [];
  for (const a of AMBIANCES) {
    decor.vider();
    decor.changerHeure();
    decor.poser(a.loge, 0);
    for (let i = 0; i < 400 && !decor.pret(); i++) decor.vivre(0.03, 3 + i * 0.1, 0.62);
    decor.scene(3);
    await new Promise((f) => setTimeout(f, 700));
    for (let i = 0; i < 6; i++) (decor.vivre(0.05, 6 + i * 0.1, 0.62), decor.scene(6));
    moteur.taille(448, 336, 1);
    const s = decor.scene(6);
    l.push([`ambiance:${a.id}`, await rendre({ ...s, salle: { l: 8, p: 6.5, h: 3.6 } }, { x: 4, y0: -0.4, y1: 3.5, z: 3.25 }, 0.62, 0.42, 224, 168, 0.93)]);
  }
  return l;
};
FEUILLES.compagnon = async () => {
  const l: [string, HTMLCanvasElement][] = [];
  for (const id of NOMS_COMPAGNONS) {
    if (FICHES.has(id)) {
      const modele = await chargerPieces(moteur, id);
      l.push([`compagnon:${id}`, await rendre({ objets: [], figurines: [{ modele, proportions: RIGIDE, x: 0, y: 0, z: 0, taille: 0.4, lacet: 0.1, pieces: mouvoir(modele, "repos", 0.6, true) }] }, { x: 0.4, y0: 0, y1: (modele.haut - modele.bas) * 0.4, z: 0.2 }, 0.35, 0.12, 192, 192, 1.02)]);
      continue;
    }
    const modele = await moteur.charger(id === "fee" ? "/bande/corps/fee.corps" : `/loges/compagnons/${id}.corps`);
    const f = { modele, proportions: { hr: 0.5, cou: -0.4, hanche: -1.12, larg: 0.4, tete: 1, corps: 1, bas: -1.44 }, x: 0, y: 0, z: 0, taille: 0.4, lacet: 0.1, fantome: id === "fantome" ? 0.2 : 0 };
    l.push([`compagnon:${id}`, await rendre({ objets: [], figurines: [f] }, { x: 0.36, y0: 0, y1: (modele.haut - modele.bas) * 0.4, z: 0.2 }, 0.35, 0.12, 192, 192, 1.02)]);
  }
  return l;
};
window.feuilles = () => Object.keys(FEUILLES);
window.feuille = async (nom) => {
  const l = await FEUILLES[nom]();
  const [w, h] = [l[0][1].width, l[0][1].height];
  const colonnes = 6;
  const lignes = Math.ceil(l.length / colonnes);
  const c = document.createElement("canvas");
  c.width = w * colonnes;
  c.height = h * lignes;
  const g = c.getContext("2d")!;
  l.forEach(([, q], i) => g.drawImage(q, (i % colonnes) * w, Math.floor(i / colonnes) * h));
  return { image: c.toDataURL("image/webp", 0.86), cles: l.map(([k]) => k), colonnes, lignes };
};

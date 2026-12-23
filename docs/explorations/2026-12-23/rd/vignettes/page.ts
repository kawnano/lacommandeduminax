/** L'atelier des vignettes : une petite scène 3D par idée, photographiée pour la page des idées. `window.__scene(nom)` la monte. */
import { $, fichier } from "../commun/kit";
import { creerPlateau, type Image } from "../commun/plateau";
import { Maille } from "@/components/jeux/ville3d/briques";
import { echelle, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { PanneauPose } from "@/components/jeux/plein-jour/moteur";
import { JOUR, SCENES, type Outils } from "./scenes";

const QUI = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee"];
const images = new Map<string, HTMLImageElement>();
let courante: Image = { objets: [], panneaux: [], acteurs: [], ambiance: JOUR, ombre: { centre: [0, 1, 0], rayon: 7 } };
const P = creerPlateau($<HTMLCanvasElement>("#toile"), { hauteur: 2, cadre: { cible: [0, 1.25, 0], lacet: 0, pente: 0.12, demiL: 2.9, demiH: 2.1, fov: 0.42 }, image: () => courante })!;
P.charger(...QUI);
P.lancer();

const tourX = (a: number): Matrice => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);
let statues = false;
function monter(nom: string) {
  const m = new Maille();
  const panneaux: PanneauPose[] = [];
  const o: Outils = {
    m,
    image: (c) => images.get(c)!,
    pan(l, h, [x, y, z], dessin, { rx = 0, ry = 0, rz = 0, lueur = 0.25, k = 220 } = {}) {
      const p = P.moteur.panneau(Math.round(l * k), Math.round(h * k));
      p.g.scale(k, k);
      dessin(p.g, l, h);
      p.maj();
      panneaux.push({ p, M: suite(translation(x, y, z), tourY(ry), tourX(rx), tourZ(rz), echelle(l, h, 1)), lueur });
    },
  };
  const s = SCENES[nom](o);
  statues = !!s.pierre;
  courante = { objets: [{ maille: P.moteur.mailler(m) }], panneaux, acteurs: s.acteurs, ambiance: s.ambiance ?? JOUR, ombre: { centre: [0, 1, 0], rayon: 7 } };
  P.viser({ cible: [0, 1.25, 0], lacet: 0, pente: 0.12, demiL: 2.9, demiH: 2.1, fov: 0.42, ...s.vue }, true);
}
declare global {
  interface Window {
    __scene: (nom: string) => void;
    __noms: string[];
    __photo: () => string;
  }
}
window.__scene = monter;
/** La photo de la scène montée. Les statues : tout ce que les figurines ont changé à l'image perd sa couleur. */
window.__photo = () => {
  const toile = $<HTMLCanvasElement>("#toile");
  const feuille = document.createElement("canvas");
  [feuille.width, feuille.height] = [toile.width, toile.height];
  const g = feuille.getContext("2d", { willReadFrequently: true })!;
  const prendre = () => {
    window.__avance!(0.05);
    g.drawImage(toile, 0, 0);
    return g.getImageData(0, 0, feuille.width, feuille.height);
  };
  const avec = prendre();
  if (statues) {
    const { acteurs } = courante;
    courante = { ...courante, acteurs: [] };
    const sans = prendre();
    courante = { ...courante, acteurs };
    for (let i = 0; i < avec.data.length; i += 4) {
      const [r, v, b] = [avec.data[i], avec.data[i + 1], avec.data[i + 2]];
      const ecart = Math.abs(r - sans.data[i]) + Math.abs(v - sans.data[i + 1]) + Math.abs(b - sans.data[i + 2]);
      if (ecart < 12) continue;
      const k = Math.min(1, ecart / 30);
      const l = 0.3 * r + 0.55 * v + 0.15 * b;
      const p = 62 + l * 0.68;
      [p, p * 0.985, p * 0.95].forEach((c, j) => (avec.data[i + j] += (c - avec.data[i + j]) * k));
    }
    g.putImageData(avec, 0, 0);
  }
  return feuille.toDataURL("image/webp", 0.88);
};
window.__noms = Object.keys(SCENES);
void (async () => {
  await Promise.all(["Bowlby One", "Geologica", "Bungee"].map((f) => document.fonts.load(`600 40px "${f}"`).catch(() => {})));
  for (const c of ["/bande/entiere/chat-2x.webp", "/bande/entiere/gorille-2x.webp", ...QUI.map((q) => `/bande/portraits/${q}-256.webp`)]) {
    const i = new Image();
    i.src = fichier(c);
    await i.decode().catch(() => {});
    images.set(c, i);
  }
  for (let n = 0; n < 900 && !P.prete(...QUI); n++) await new Promise((f) => setTimeout(f, 60));
  window.__pret = true;
})();

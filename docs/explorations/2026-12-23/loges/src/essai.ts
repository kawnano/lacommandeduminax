/** Regarder une loge entière sans l'application : voir outils/loge.mjs. */
import { AMBIANCES, VIDE } from "./ambiances";
import { creerDecor } from "./decor";
import { creerMoteur, type PoseFigurine, type Vue } from "./moteur";
import { adresseVisage, preparerVisage } from "@/components/figurines/visage-jeu";
import { PROPORTIONS } from "@/lib/figurines-animees";
import { libre, meubleDe, type Heure, type Loge } from "./monde";

declare global {
  interface Window {
    loge: (o: { loge?: Loge; id?: string; heure?: Heure; l: number; h: number; vue?: Partial<Vue>; t?: number; figurines?: { id: string; o: Partial<PoseFigurine> }[] }) => Promise<string>;
  }
}
const toile = document.createElement("canvas");
const moteur = creerMoteur(toile)!;
const decor = creerDecor(moteur, false);
window.loge = async ({ loge, id, heure, l, h, vue, t = 3, figurines = [] }) => {
  const base = loge ?? AMBIANCES.find((a) => a.id === id)?.loge ?? VIDE;
  const q: Loge = heure ? { ...base, heure } : base;
  const mal = q.objets.filter((o) => !libre(q, o)).map((o) => `${o.m} (${o.i})`);
  decor.vider();
  decor.changerHeure();
  decor.poser(q, 0);
  const v: Vue = { cible: [0, 1.15, 0.2], lacet: 0.62, pente: 0.42, dist: 17, fov: 0.5, marges: [0, 0, 0, 0], ...vue };
  for (let i = 0; i < 900 && !decor.pret(); i++) decor.vivre(0.03, i * 0.03, v.lacet);
  for (let i = 0; i < 60; i++) decor.vivre(0.03, t + i * 0.03, v.lacet);
  decor.scene(t);
  await new Promise((r) => setTimeout(r, 900));
  for (let i = 0; i < 6; i++) (decor.vivre(0.03, t + 2 + i * 0.1, v.lacet), decor.scene(t));
  const poses: PoseFigurine[] = [];
  for (const f of figurines) {
    const chibi = !(f.id in PROPORTIONS);
    const modele = await moteur.charger(chibi ? `/loges/compagnons/${f.id}.corps` : adresseVisage(f.id), chibi ? undefined : preparerVisage(f.id));
    const p = chibi ? PROPORTIONS.fee : PROPORTIONS[f.id as keyof typeof PROPORTIONS];
    poses.push({ modele, proportions: { ...p, tete: 1, corps: 1 }, x: 0, y: 0, z: 0, taille: 0.62, humeur: { nom: "content", t: 3000, qui: f.id }, ...f.o });
  }
  moteur.taille(l, h, 1);
  const s = decor.scene(t);
  const debut = performance.now();
  moteur.rendre({ vue: v, salle: { l: 8, p: 6.5, h: 3.6 }, grille: 0, empreinte: null, pose: { c: [0.05, 0.07, 0.09], a: 0.35, y: -0.5 }, ...s, figurines: [...s.figurines, ...poses] });
  moteur.gl.finish();
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = q.heure === "nuit" ? "#14181a" : "#e4e8ea";
  g.fillRect(0, 0, l, h);
  g.drawImage(toile, 0, 0);
  console.log(`${q.objets.length} objets, ${Math.round(decor.triangles())} triangles, ${Math.round(performance.now() - debut)} ms${mal.length ? `, SE TOUCHENT : ${mal.join(", ")}` : ""}, erreur GL ${moteur.gl.getError()}`);
  void meubleDe;
  return c.toDataURL("image/png");
};

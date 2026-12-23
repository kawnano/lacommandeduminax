/** L'atelier des modeleurs : une planche d'objets sous la lumière d'une loge, pour les regarder de près. Voir outils/planche.mjs. */
import { CATALOGUE, parId } from "./catalogue";
import type { Meuble } from "./format";
import { creerMoteur, type Halo, type Objet } from "./moteur";
import { IDENTITE, mul, suite, tourY, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { matriceBouge } from "./monde";
import { MURS, SOLS } from "./piece";
import { Volume } from "./volume";

declare global {
  interface Window {
    planche: (o: { ids: string[]; vues?: number[]; nuit?: boolean; couleur?: number; t?: number; pente?: number }) => Promise<string>;
    liste: () => string[];
  }
}
const toile = document.createElement("canvas");
const moteur = creerMoteur(toile)!;
const COTE = 420;
window.liste = () => CATALOGUE.map((m) => m.id);
window.planche = async ({ ids, vues = [0.55, -0.7, 2.6], nuit = false, couleur = 0, t = 0.4, pente = 0.42 }) => {
  const sortie = document.createElement("canvas");
  sortie.width = COTE * vues.length;
  sortie.height = COTE * ids.length;
  const g = sortie.getContext("2d")!;
  moteur.taille(COTE, COTE, 1);
  const sol = moteur.mailler(new Volume().peindre("#c9d1d5", { brille: 0.3 }).bloc(0, -0.05, 0, 5, 0.05, 5, 0.01), { ao: false });
  for (const [j, id] of ids.entries()) {
    const m: Meuble | undefined = parId.get(id);
    if (!m) throw new Error(`Objet inconnu : ${id}`);
    const c = m.couleurs?.[couleur % m.couleurs.length] ?? [];
    const v = new Volume();
    const avant = performance.now();
    m.corps(v, c);
    const auSol = m.pose === "sol" || m.pose === "tapis" || m.pose === "objet";
    const e = moteur.mailler(v, { sol: auSol });
    const ms = Math.round(performance.now() - avant);
    const objets: Objet[] = [{ maille: e, M: IDENTITE, allume: nuit ? 1 : 0.5 }];
    const verres: Objet[] = [];
    let tris = e.nb / 3;
    if (m.verre) {
      const w = new Volume();
      m.verre(w, c);
      verres.push({ maille: moteur.mailler(w, { ao: false }), M: IDENTITE });
    }
    for (const p of m.parties ?? []) {
      const w = new Volume();
      p.faire(w, c);
      const q = moteur.mailler(w, { sol: false });
      tris += q.nb / 3;
      objets.push({ maille: q, M: mul(translation(...p.pivot), matriceBouge(p.bouger({ allume: true, depuis: t, occupe: true, t }))), allume: 1 });
    }
    const milieu = m.pose === "mur" ? 0 : m.pose === "plafond" ? -m.h / 2 : m.h / 2;
    const taille = Math.hypot(m.l, m.h, m.p);
    if (auSol) objets.push({ maille: sol, M: IDENTITE, sansOmbre: true });
    if (m.pose === "mur") objets.push({ maille: sol, M: suite(translation(0, 0, -0.01), new Float32Array([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]) as Matrice), sansOmbre: true });
    const halos: Halo[] = nuit && m.lampe ? [{ x: m.lampe.x, y: m.lampe.y, z: m.lampe.z, e: 0.8, c: m.lampe.c, a: 0.35 }] : [];
    for (const [i, a] of vues.entries()) {
      const lacet = m.pose === "mur" ? Math.max(-0.9, Math.min(0.9, a)) : a;
      moteur.rendre({
        vue: { cible: [0, milieu, 0], lacet, pente: m.pose === "plafond" ? -0.1 : pente, dist: taille * 2.15 + 0.4, fov: 0.5, marges: [0, 0, 0, 0] },
        clair: nuit ? [0.2, 0.23, 0.42] : [1.06, 1.0, 0.93],
        sombre: nuit ? [0.11, 0.13, 0.27] : [0.6, 0.62, 0.72],
        salle: { l: 20, p: 20, h: 9 },
        version: Math.random(),
        objets, verres, figurines: [], images: [], halos,
        lampes: nuit && m.lampe ? [{ x: m.lampe.x, y: m.lampe.y, z: m.lampe.z, portee: m.lampe.portee, c: m.lampe.c.map((k) => k * m.lampe!.force) as [number, number, number] }] : [],
        grille: 0,
        empreinte: i === 0 && auSol ? { x: 0, z: 0, l: m.l, p: m.p, ry: 0, bon: true } : null,
        pose: { c: [0, 0, 0], a: 0, y: 0 },
      });
      g.fillStyle = nuit ? "#1b2130" : "#e4e8ea";
      g.fillRect(i * COTE, j * COTE, COTE, COTE);
      g.drawImage(toile, i * COTE, j * COTE);
    }
    g.fillStyle = nuit ? "#fff" : "#16191b";
    g.font = "600 15px sans-serif";
    g.fillText(`${m.nom} (${id}) · ${tris} triangles · ${ms} ms`, 10, j * COTE + 22);
  }
  return sortie.toDataURL("image/png");
};
/** Les murs et les sols, à la même échelle. */
export const REVETEMENTS = { MURS, SOLS };

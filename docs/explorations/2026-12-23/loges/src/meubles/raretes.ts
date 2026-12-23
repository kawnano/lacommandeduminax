/** Les meubles rares du Bazar : leurs modèles viennent de l'équipe Bazar (outils/raretes.mjs), leur place et leur usage d'ici. */
import type { Meuble } from "../format";
import fiches from "../raretes.json";

/** Une unité de sculpture, dans la pièce : la même échelle que les figurines. */
const UNITE = 0.68 / 0.8889;
type Usage = Pick<Meuble, "id" | "rayon" | "h"> & Partial<Pick<Meuble, "nom" | "univers" | "geste" | "places" | "lampe" | "allume" | "dessus">> & { taille?: number };
function rare({ taille = 1, ...u }: Usage): Meuble {
  const f = fiches.find((q) => q.id === u.id)!;
  const [l, p] = (f as { sol: number[] }).sol.map((v) => Math.round(v * UNITE * taille * 100) / 100);
  return { nom: f.nom, pose: "sol", l, p, corps: () => {}, ...u, id: `bazar-${u.id}`, fichier: u.id, echelle: taille };
}

export const RARETES: Meuble[] = [
  rare({ id: "citrouille", rayon: "assises", taille: 0.82, h: 1.43, geste: "asseoir", places: [{ x: 0, y: 0.5, z: 0.12 }] }),
  rare({ id: "lampe-champignon", rayon: "lumieres", taille: 0.7, h: 1.17, lampe: { x: 0, y: 0.75, z: 0.5, c: [1, 0.72, 0.42], portee: 3.4, force: 0.9 }, allume: true }),
  rare({ id: "cheminee-noel", rayon: "lumieres", h: 1.82, geste: "admirer", places: [{ x: 0, y: 0, z: 1.05, ry: Math.PI }], lampe: { x: 0, y: 0.4, z: 0.6, c: [1, 0.55, 0.22], portee: 3.6, force: 1.1 }, allume: true }),
  rare({ id: "aquarium", rayon: "deco", h: 1.62, geste: "admirer", places: [{ x: 0, y: 0, z: 1, ry: Math.PI }], lampe: { x: 0, y: 1, z: 0.55, c: [0.4, 0.85, 1], portee: 2.2, force: 0.5 }, allume: true }),
  rare({ id: "armoire-secrete", rayon: "deco", h: 1.72, geste: "fouiller", places: [{ x: 0, y: 0, z: 0.95, ry: Math.PI }] }),
  rare({ id: "statue-minax", rayon: "deco", h: 1.84, geste: "admirer", places: [{ x: 0, y: 0, z: 1.1, ry: Math.PI }] }),
  rare({ id: "juke-box", rayon: "jeux", h: 1.68, geste: "danser", places: [{ x: 0, y: 0, z: 1.1, ry: Math.PI }], lampe: { x: 0, y: 1.1, z: 0.6, c: [1, 0.62, 0.3], portee: 2.8, force: 0.8 }, allume: true }),
  rare({ id: "machine-pince", rayon: "jeux", h: 1.85, geste: "jouer", places: [{ x: 0, y: 0, z: 1.15, ry: Math.PI }], lampe: { x: 0, y: 1.2, z: 0.7, c: [0.6, 0.95, 1], portee: 2.4, force: 0.6 }, allume: true }),
];

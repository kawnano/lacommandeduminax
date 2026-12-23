/** Des loges toutes faites, une par univers de jeu : on les prend telles quelles, puis on les change. */
import type { Heure, Loge, Objet } from "./monde";

type Court = Omit<Objet, "i"> & { dessus?: Omit<Objet, "i" | "sur">[] };
export type Ambiance = { id: string; nom: string; loge: Loge };
const composer = (id: string, nom: string, [mur, cm]: [string, number], [sol, cs]: [string, number], heure: Heure, objets: Court[]): Ambiance => {
  let i = 0;
  const liste: Objet[] = [];
  for (const { dessus = [], ...o } of objets) {
    const n = ++i;
    liste.push({ i: n, ...o });
    for (const d of dessus) liste.push({ i: ++i, sur: n, ...d });
  }
  return { id, nom, loge: { mur, cm, sol, cs, heure, objets: liste, compagnon: null } };
};

export const VIDE: Loge = { mur: "rayures", cm: 0, sol: "parquet", cs: 0, heure: "jour", objets: [], compagnon: null };

export const AMBIANCES: readonly Ambiance[] = [
  composer("maison", "La maison", ["rayures", 0], ["parquet", 0], "soir", [
    { m: "tapis-rond", x: 0.4, z: 0.4 },
    { m: "canape", x: -2.6, z: 0.4, r: 2, c: 1 },
    { m: "table-basse", x: -0.6, z: 0.5, dessus: [{ m: "bouquet", x: 0, z: 0 }] },
    { m: "tele", x: 1.6, z: -2.75 },
    { m: "bibliotheque", x: -3.2, z: -2.9 },
    { m: "cheminee", x: -0.9, z: -2.8, dessus: [{ m: "reveil", x: 0, z: 0 }] },
    { m: "lampadaire", x: -3.5, z: 2 },
    { m: "monstera", x: 3.3, z: -2.6 },
    { m: "lit", x: 2.9, z: 1.2, r: 0, c: 2 },
    { m: "fenetre", x: 0.6, z: 0, mur: "gauche", y: 2.1 },
    { m: "affiche-jeu", x: -0.9, z: 0, mur: "fond", y: 2.4, c: 1 },
    { m: "horloge", x: 2.9, z: 0, mur: "fond", y: 2.3 },
  ]),
];

/** Des données inventées pour la maquette : qui habite où, avec quel compagnon, et ce que chacun a vraiment gagné. */
import { AMBIANCES } from "./ambiances";
import { CATALOGUE, parId } from "./catalogue";
import { trouverPlace, type Loge } from "./monde";

/** `ou` : sa loge. `scores` : dans l'ordre des trophées du catalogue. `signe` : l'objet accroché près de sa porte. `ici` : il est là en ce moment. `neuf` : ce qui est nouveau chez lui, et vers où le poser. `passe` : qui est venu pendant son absence. */
export type Profil = { id: string; ou: string; compagnon: string | null; signe: string; ici: boolean; scores: Record<string, number>; neuf?: { m: string; vers?: [number, number, number] }; passe?: string };
export const TROPHEES = CATALOGUE.filter((m) => m.trophee);
const scores = (...n: number[]) => Object.fromEntries(TROPHEES.map((m, i) => [m.id, n[i] ?? 0]));
//                                                                              but   course neuf poids plus tour étage nain bal. bal contrat file tier jungles
export const PROFILS: readonly Profil[] = [
  { id: "nain", ou: "mine", compagnon: "dragon-2", signe: "pioche-murale", ici: true, passe: "ours", scores: scores(62, 740, 48, 12, 505, 31, 11, 5, 27, 6, 3, 26, 14, 1) },
  { id: "gobelin", ou: "tresor", compagnon: "pirate", signe: "tas-or", ici: true, neuf: { m: "tr-tour" }, passe: "parrain", scores: scores(24, 310, 160, 51, 210, 140, 9, 4, 12, 26, 10, 8, 25, 1) },
  { id: "chat", ou: "toits", compagnon: "sorciere", signe: "gouttiere-chat", ici: false, neuf: { m: "bazar-aquarium", vers: [2.2, 0, 1.2] }, passe: "fee", scores: scores(18, 1200, 171, 9, 90, 22, 15, 4, 51, 13, 2, 11, 6, 0) },
  { id: "parrain", ou: "bureau", compagnon: "cowboy", signe: "tableau-cache", ici: true, passe: "gobelin", scores: scores(41, 260, 35, 27, 330, 105, 12, 5, 26, 28, 14, 13, 9, 0) },
  { id: "randonneur", ou: "maison", compagnon: "fee", signe: "horloge", ici: true, passe: "nain", scores: scores(33, 1050, 82, 14, 120, 54, 15, 5, 53, 14, 4, 25, 27, 0) },
  { id: "coureur", ou: "rue", compagnon: "astronaute", signe: "affiche-jeu", ici: true, passe: "durag", scores: scores(104, 1310, 77, 26, 260, 18, 8, 3, 9, 5, 1, 12, 5, 0) },
  { id: "gorille", ou: "ring", compagnon: "ninja", signe: "ceinture-murale", ici: false, neuf: { m: "bazar-juke-box", vers: [-1.2, 0, -1.2] }, passe: "coureur", scores: scores(55, 220, 30, 63, 620, 12, 6, 3, 14, 7, 5, 7, 2, 0) },
  { id: "ours", ou: "manege", compagnon: "sirene", signe: "ballons", ici: true, neuf: { m: "bazar-machine-pince", vers: [2.4, 0, 0] }, passe: "gorille", scores: scores(47, 510, 61, 29, 180, 40, 10, 4, 31, 11, 2, 29, 13, 0) },
  { id: "durag", ou: "etage", compagnon: "fantome", signe: "lampe-evantail", ici: false, passe: "chat", scores: scores(28, 390, 33, 11, 140, 66, 15, 5, 16, 25, 12, 6, 11, 0) },
  { id: "fee", ou: "bal", compagnon: "sorciere", signe: "masque-mural", ici: true, neuf: { m: "bazar-lampe-champignon", vers: [2.6, 0, 1.4] }, passe: "randonneur", scores: scores(20, 210, 88, 10, 100, 28, 13, 5, 29, 27, 2, 14, 26, 1) },
];
export const profilDe = (id: string) => PROFILS.find((p) => p.id === id) ?? PROFILS[0];

export const METAUX = ["bronze", "argent", "or"] as const;
/** Ce qu'il faut pour le bronze, l'argent et l'or. */
export function paliers(m: string): [number, number, number] {
  const but = parId.get(m)?.trophee?.but ?? 1;
  // Les petits nombres se comptent un par un.
  const petits: Record<number, [number, number, number]> = { 1: [1, 1, 1], 5: [3, 4, 5], 10: [2, 5, 10], 15: [5, 10, 15] };
  if (petits[but]) return petits[but];
  return [Math.round(but * 0.2), Math.round(but * 0.5), but];
}
/** Le métal gagné : 0 bronze, 1 argent, 2 or, rien sinon. */
export function metal(p: Profil, m: string): 0 | 1 | 2 | null {
  const [a, b, c] = paliers(m);
  const s = p.scores[m] ?? 0;
  return s >= c ? 2 : s >= b ? 1 : s >= a ? 0 : null;
}
/** Une loge ne montre que des trophées gagnés, dans leur vrai métal, une seule fois chacun. */
export function accorder(l: Loge, p: Profil): Loge {
  const vus = new Set<string>();
  return {
    ...l,
    objets: l.objets.flatMap((o) => {
      if (!parId.get(o.m)?.trophee) return [o];
      const c = metal(p, o.m);
      if (c === null || vus.has(o.m)) return [];
      vus.add(o.m);
      return [{ ...o, c }];
    }),
  };
}
export function logeDe(p: Profil): Loge {
  const l = AMBIANCES.find((a) => a.id === p.ou)!.loge;
  const q = accorder({ ...structuredClone(l), compagnon: p.compagnon }, p);
  const m = p.neuf && !q.objets.some((o) => o.m === p.neuf!.m) ? parId.get(p.neuf.m) : undefined;
  const place = m && trouverPlace(q, m, p.neuf!.vers);
  if (m && place) q.objets.push({ i: Math.max(...q.objets.map((o) => o.i)) + 1, m: m.id, x: 0, z: 0, c: m.trophee ? (metal(p, m.id) ?? 0) : 0, ...place });
  return q;
}

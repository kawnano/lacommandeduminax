/** Des amis inventés qui jouent pendant six semaines, pour la maquette et les tests. Même graine, même histoire. */
import { JOUR } from "./mots";
import type { Archives, IdJeu, Partie } from "./types";

export const FIGURINES = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"] as const;
const TITRES = ["Qui arrive en retard", "Qui survit sur une île", "Meilleur en cuisine", "Qui ment le mieux", "Coéquipier idéal", "Qui paie sa tournée", "Pire conducteur", "Qui garder pour un casse"];

/** Un générateur à graine (mulberry32). */
const des = (graine: number) => () => {
  graine = (graine + 0x6d2b79f5) | 0;
  let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function inventer(graine: number, fin: number, nbJours = 42): Archives {
  const r = des(graine);
  const ent = (n: number) => Math.floor(r() * n);
  const joueurs = FIGURINES.map((f) => ({ id: f, nom: null, figurine: f }));
  // Chacun a ses jeux forts, et une forme qui monte et descend : c'est ce qui fait les séries.
  const force = Object.fromEntries(FIGURINES.map((f) => [f, { base: r(), phase: r() * 6.28, course: r(), lucarne: r(), plus: r(), neuf: r() }]));
  const forme = (f: string, j: number) => force[f].base * 0.4 + Math.sin(j / 4.5 + force[f].phase) * 0.55;
  const parties: Partie[] = [];
  const classements: Archives["classements"] = [];
  const contrats: Archives["contrats"] = [];
  // Des paires qui se cherchent : la moitié des duels.
  const melange = [...FIGURINES].sort(() => r() - 0.5);
  const paires = [[melange[0], melange[1]], [melange[2], melange[3]], [melange[4], melange[0]]];
  const opinion = Object.fromEntries(FIGURINES.map((f) => [f, r() * 4]));
  let n = 0;
  for (let j = nbJours; j >= 0; j--) {
    const progres = 1 + (nbJours - j) / nbJours;
    const soir = () => fin - j * JOUR - Math.floor(r() * 0.45 * JOUR);
    for (let k = 0, m = 3 + ent(4); k < m; k++) {
      const [a, b] = r() < 0.55 ? paires[ent(3)] : [melange[ent(9)], melange[ent(9)]];
      if (a === b) continue;
      const jeu: IdJeu = r() < 0.6 ? "lucarne" : "nain";
      const pa = 1 / (1 + Math.exp(-1.9 * (forme(a, j) - forme(b, j))));
      const gagneA = r() < pa;
      const [g, p] = [gagneA ? a : b, gagneA ? b : a];
      const pour = jeu === "nain" ? 3 + ent(3) : 3 + ent(4);
      const contre = Math.max(0, pour - 1 - ent(pour));
      parties.push({ id: `p${n++}`, jeu, le: soir(), joueurs: [{ qui: g, score: pour, rang: 1, gagnant: true }, { qui: p, score: contre, rang: 2, gagnant: false }], ...(jeu === "lucarne" && contre >= 2 && r() < 0.12 ? { resultat: { remontee: 3 } } : {}) });
    }
    if (r() < 0.5) {
      const l = [...FIGURINES].sort(() => r() - 0.5).slice(0, 4 + ent(4)).sort((x, y) => forme(y, j) - forme(x, j) + (r() - 0.5));
      parties.push({ id: `p${n++}`, jeu: r() < 0.5 ? "poids" : "balance", le: soir(), joueurs: l.map((qui, i) => ({ qui, score: l.length - i, rang: i + 1, gagnant: i === 0 })) });
    }
    for (let k = 0; k < 7; k++) {
      const qui = FIGURINES[ent(9)];
      const jeu = (["course", "plus", "neuf", "lucarne"] as const)[ent(4)];
      const t = (0.35 + 0.65 * r()) * (0.6 + 0.4 * force[qui][jeu]) * progres;
      const v = Math.round(t * { course: 1900, plus: 160, neuf: 58, lucarne: 760 }[jeu] / (jeu === "plus" ? 5 : 1)) * (jeu === "plus" ? 5 : 1);
      parties.push(jeu === "lucarne" ? { id: `p${n++}`, jeu, le: soir(), joueurs: [{ qui, score: 4, rang: 1, gagnant: true }], resultat: { points: v } } : { id: `p${n++}`, jeu, le: soir(), joueurs: [{ qui, score: v, rang: null, gagnant: null }] });
    }
    if (r() < 0.36) {
      const par = FIGURINES[ent(9)];
      const id = `t${n++}`;
      classements.push({ id, titre: TITRES[ent(TITRES.length)], par, le: soir(), places: Object.fromEntries(FIGURINES.map((f) => [f, f === par ? (r() < 0.6 ? 0 : 1 + ent(2)) : r() < 0.14 ? ent(5) : Math.max(0, Math.min(4, Math.round(opinion[f] + (r() - 0.5) * 1.6)))])) });
    }
    if (r() < 0.16) {
      const [t, c] = [FIGURINES[ent(9)], FIGURINES[ent(9)]];
      if (t !== c) contrats.push({ id: `c${n++}`, tueur: t, cible: c, etat: r() < 0.7 ? "rempli" : "rate", le: soir() });
    }
  }
  return { joueurs, parties, classements, contrats };
}

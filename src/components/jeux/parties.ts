import { motFermee, type PartieEnCours, type Presence } from "@/lib/presence";
import type { IdJeu } from "./cartes";

/** Les règles des parties en cours sur l'accueil et dans Jeux (docs/design/parties-en-cours/README.md), sans rien d'affiché : elles se testent seules. */

/** Au plus tant d'affiches de parties à la fois. */
export const MAX_AFFICHES = 3;

/** Une affiche de partie ; `fin` : pourquoi on ne peut plus entrer, alors qu'on la regardait. */
export type Fiche = PartieEnCours & { fin: string | null };

/** Les affiches après une nouvelle lecture : celles qu'on montrait restent (à jour, ou finies), les nouvelles qu'on peut rejoindre s'ajoutent. */
export function suivre(fiches: Fiche[], parties: PartieEnCours[]): Fiche[] {
  const suite = fiches.map((f): Fiche => {
    const p = parties.find((x) => x.code === f.code);
    if (!p) return { ...f, fin: "Terminée" };
    return { ...p, fin: p.peutRejoindre ? null : motFermee(p) };
  });
  for (const p of parties) {
    if (suite.filter((f) => !f.fin).length >= MAX_AFFICHES) break;
    if (p.peutRejoindre && !suite.some((f) => f.code === p.code)) suite.push({ ...p, fin: null });
  }
  return suite;
}

/** L'ordre du carrousel : les nouvelles se posent juste après l'affiche du milieu, les finies partent une fois hors de vue. Rien d'autre ne bouge. */
export function ranger(cles: string[], milieu: number, fiches: Fiche[], horsDeVue: (i: number) => boolean): string[] {
  const finies = new Set(fiches.filter((f) => f.fin).map((f) => f.code));
  const neuves = fiches.filter((f) => !f.fin && !cles.includes(f.code)).map((f) => f.code);
  if (!neuves.length && !finies.size) return cles;
  return cles.flatMap((c, i) => [...(finies.has(c) && i !== milieu && horsDeVue(i) ? [] : [c]), ...(i === milieu ? neuves : [])]);
}

/** Ceux qui jouent à ce jeu sans qu'on puisse les rejoindre : leurs têtes se posent sur l'affiche normale du jeu. */
export function occupants(jeu: IdJeu, { parties, enLigne }: Pick<Presence, "parties" | "enLigne">): { figurines: string[]; noms: string[]; mot: string } | null {
  const p = parties.find((x) => x.jeu === jeu && !x.peutRejoindre);
  const qui = p ? p.joueurs : enLigne.filter((m) => m.jeu === jeu);
  if (!qui.length) return null;
  return { figurines: qui.slice(0, 3).map((q) => q.figurine), noms: qui.map((q) => q.nom), mot: p ? motFermee(p) : qui.length > 1 ? "Y jouent" : "Y joue" };
}

/** « Le Nain », « Le Nain et L'Ours », « Le Nain et 3 autres » ; en duel, « Contre Le Nain ». */
export function nomsPartie({ joueurs, places }: Pick<PartieEnCours, "joueurs" | "places">): string {
  const n = joueurs.map((j) => j.nom);
  if (places === 2) return `Contre ${n[0]}`;
  if (n.length > 3) return `${n[0]} et ${n.length - 1} autres`;
  return n.length > 1 ? `${n.slice(0, -1).join(", ")} et ${n.at(-1)}` : n[0];
}

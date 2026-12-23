/**
 * Le monteur : il lit les répliques et décide de tout le reste. Qui est là au début, qui entre par la porte, qui claque la porte,
 * quel cadre pour chaque phrase, sur qui couper quand le public réagit, et combien de temps tout cela dure. Sans navigateur.
 */
import type { Case, Episode, Jeu, Public } from "./episode";

/**
 * Un cadre : `large` (tout le plateau, le studio et le public), `ensemble` (ceux qui sont là), `duo`, `poitrine`, `serre`, `gros`, `porte`.
 * `cote` : de quel côté se met la caméra. `pousse` : combien elle avance pendant le plan (0,1 : un peu ; 0,35 : un silence gênant).
 */
export type Cadrage = { type: "large" | "ensemble" | "duo" | "poitrine" | "serre" | "gros" | "porte"; qui?: string; avec?: string; cote?: number; pousse?: number };
export type Plan = Cadrage & { t: number; d: number };
export type Evenement = { t: number } & (
  | { quoi: "ouvre" }
  | { quoi: "entre"; qui: string }
  | { quoi: "parle"; i: number; qui: string; vers: string | null; d: number }
  | { quoi: "tait" }
  | { quoi: "public"; public: Public; d: number; fort: boolean }
  | { quoi: "reagit"; a: string; jeu: Reaction; tous: boolean }
  | { quoi: "sort"; qui: string }
  | { quoi: "claque" }
);
export type Reaction = Jeu | "surpris" | "fier" | "inquiet";
export type Montage = { plans: Plan[]; evenements: Evenement[]; duree: number; presents: string[]; entrent: string[]; partis: string[]; cast: string[] };

export const distribution = (cases: readonly Case[]) => [...new Set(cases.map((c) => c.qui))];

/** Les trois premiers à parler sont déjà là ; les suivants arrivent par la porte. Le dernier venu entre toujours, s'il ne parle pas tout de suite. */
export function entrees(cases: readonly Case[]) {
  const cast = distribution(cases);
  const premier = (q: string) => cases.findIndex((c) => c.qui === q);
  const presents = cast.filter((q, i) => i < 3 && !(i === cast.length - 1 && i >= 2 && premier(q) >= 2) && !(i === cast.length - 1 && i === 1 && premier(q) >= 2));
  return { cast, presents, entrent: cast.filter((q) => !presents.includes(q)) };
}
/** À qui parle-t-on : au dernier qui a parlé, sinon au prochain. */
export function destinataire(cases: readonly Case[], i: number, la: readonly string[]): string | null {
  const moi = cases[i].qui;
  for (let k = i - 1; k >= 0; k--) if (cases[k].qui !== moi && la.includes(cases[k].qui)) return cases[k].qui;
  for (let k = i + 1; k < cases.length; k++) if (cases[k].qui !== moi && la.includes(cases[k].qui)) return cases[k].qui;
  return la.find((q) => q !== moi) ?? null;
}
/** La tête que fait celui à qui on vient de dire ça. */
const encaisse: Record<Jeu, Reaction> = { sourire: "sourire", blase: "choque", rire: "blase", malicieux: "inquiet", gene: "blase", choque: "surpris", colere: "inquiet", larmes: "gene" };
const DUREE_PUBLIC: Record<Public, number> = { rires: 1.75, applaudissements: 2.5, oooh: 1.7, silence: 3.1 };

/** `duree` : combien de temps dure une réplique ; `place` : où se tiendra chacun, de gauche à droite (pour choisir le côté de la caméra). */
export function monter(e: Episode, duree: (c: Case) => number, place: (qui: string) => number, debout: boolean): Montage {
  const { cases } = e;
  const { cast, presents, entrent } = entrees(cases);
  const plans: Plan[] = [];
  const evenements: Evenement[] = [];
  const la = [...presents];
  const partis: string[] = [];
  let t = 0;
  let avant: Cadrage | null = null;
  let seuls = 0; // combien de plans d'une seule personne d'affilée
  const plan = (d: number, c: Cadrage) => {
    plans.push({ ...c, t, d });
    avant = c;
    seuls = c.type === "serre" || c.type === "poitrine" || c.type === "gros" ? seuls + 1 : 0;
    t += d;
  };
  const vers = (qui: string, autre: string | null) => (autre ? Math.sign(place(autre) - place(qui)) : 0);

  cases.forEach((c, i) => {
    const dernier = i === cases.length - 1;
    let reaction = c.public;
    if (!la.includes(c.qui)) {
      // Une entrée : la porte, l'ovation si elle est demandée, et tout le monde se retourne
      evenements.push({ t: t + 0.1, quoi: "ouvre" }, { t: t + 0.35, quoi: "entre", qui: c.qui });
      const ovation = reaction === "applaudissements";
      if (ovation) {
        evenements.push({ t: t + 0.55, quoi: "public", public: "applaudissements", d: 3, fort: true });
        reaction = undefined;
      }
      plan(ovation ? 1.9 : 1.25, { type: "porte", qui: c.qui, pousse: 0.12 });
      plan(ovation ? 1.5 : 1, { type: debout ? "ensemble" : "large", pousse: 0.05 });
      la.push(c.qui);
    }
    const autre = destinataire(cases, i, la);
    const d = duree(c);
    const cote = vers(c.qui, autre);
    evenements.push({ t: t + 0.06, quoi: "parle", i, qui: c.qui, vers: autre, d: d - 0.3 }, { t: t + d - 0.2, quoi: "tait" });
    const avantQui = i ? cases[i - 1].qui : null;
    const deux = !!autre && Math.abs(place(autre) - place(c.qui)) < 3.2;
    if (i === 0) plan(d, { type: debout ? "duo" : "ensemble", qui: c.qui, avec: autre ?? undefined, pousse: 0.14 });
    else if (reaction === "rires" || reaction === "silence" || dernier) plan(d, { type: "serre", qui: c.qui, cote, pousse: 0.05 });
    else if (d > 2.7 && autre) {
      // Une longue phrase : on finit sur celui qui l'écoute
      plan(d * 0.62, { type: "poitrine", qui: c.qui, cote, pousse: 0.05 });
      plan(d * 0.38, { type: "serre", qui: autre, cote: -cote });
    } else if (seuls >= 2 && deux) plan(d, { type: "duo", qui: c.qui, avec: autre!, pousse: 0.05 });
    else plan(d, { type: avantQui === c.qui && (avant as Cadrage | null)?.type === "poitrine" ? "serre" : "poitrine", qui: c.qui, cote, pousse: 0.05 });

    if (reaction) {
      const fort = dernier || c.jeu === "blase";
      const D = DUREE_PUBLIC[reaction] + (dernier ? 0.5 : 0);
      evenements.push({ t: t - (reaction === "silence" ? 0 : 0.14), quoi: "public", public: reaction, d: D, fort });
      if (reaction === "rires") {
        if (autre) evenements.push({ t: t + 0.1, quoi: "reagit", a: autre, jeu: encaisse[c.jeu], tous: true });
        plan(0.55, { type: "serre", qui: c.qui, cote });
        plan(D - 0.55, autre ? { type: dernier ? "gros" : "serre", qui: autre, cote: -cote, pousse: 0.12 } : { type: "large" });
      } else if (reaction === "silence") {
        if (autre) evenements.push({ t: t + 0.1, quoi: "reagit", a: autre, jeu: "blase", tous: false });
        plan(1.25, { type: debout ? "duo" : "ensemble", qui: c.qui, avec: autre ?? undefined });
        plan(D - 1.25, { type: "serre", qui: autre ?? c.qui, cote: 0, pousse: 0.3 });
      } else if (reaction === "oooh") {
        if (autre) evenements.push({ t, quoi: "reagit", a: autre, jeu: "choque", tous: true });
        plan(D, { type: "serre", qui: autre ?? c.qui, cote: -cote, pousse: 0.24 });
      } else plan(D, { type: "large", pousse: 0.05 });
    } else if (dernier) {
      if (autre) evenements.push({ t, quoi: "reagit", a: autre, jeu: encaisse[c.jeu], tous: false });
      plan(1.6, { type: "gros", qui: autre ?? c.qui, cote: -cote, pousse: 0.12 });
    }
    // Furieux, et plus rien à dire : il s'en va, et la porte s'en souvient
    const reparle = cases.slice(i + 1).some((x) => x.qui === c.qui);
    if (c.jeu === "colere" && !reparle && !dernier && la.length > 2 && cases.slice(i + 1).some((x) => la.includes(x.qui))) {
      evenements.push({ t, quoi: "sort", qui: c.qui }, { t: t + 1.45, quoi: "claque" });
      plan(2.2, { type: debout ? "porte" : "large", qui: debout ? c.qui : undefined });
      la.splice(la.indexOf(c.qui), 1);
      partis.push(c.qui);
    }
  });
  evenements.sort((a, b) => a.t - b.t);
  return { plans, evenements, duree: t, presents, entrent, partis, cast };
}

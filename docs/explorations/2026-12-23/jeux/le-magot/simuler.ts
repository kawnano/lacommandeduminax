/**
 * L'équilibre du Magot : npx tsx docs/explorations/2026-12-23/jeux/le-magot/simuler.ts [parties]
 * 1. chaque figurine gagne-t-elle une part raisonnable ? 2. une personne qui fait toujours pareil écrase-t-elle les autres ?
 */
import { CARACTERES, decider, intention, menteurDuPerroquet, parler, type Parole } from "./ordinateur";
import { OR_DEPART, appliquer, classement, creerPartie, finie, hasardDe, resoudre, type Acte, type IdPirate, type Partie } from "./regles";

const NB = Number(process.argv[2] ?? 6000);
const TOUS = Object.keys(CARACTERES) as IdPirate[];
type Strategie = (p: Partie, moi: number, paroles: (Parole | null)[], perroquet: number | null) => Acte;
const autre = (p: Partie, moi: number) => (moi + 1 + Math.floor(p.hasard() * (p.pirates.length - 1))) % p.pirates.length;
const richeAutre = (p: Partie, moi: number) => classement(p).find((i) => i !== moi)!;

const STRATEGIES: Record<string, Strategie> = {
  "toujours partager": () => ({ quoi: "partager" }),
  "toujours voler": () => ({ quoi: "voler" }),
  "toujours surveiller (au hasard)": (p, moi) => ({ quoi: "surveiller", qui: autre(p, moi) }),
  "toujours surveiller le plus riche": (p, moi) => ({ quoi: "surveiller", qui: richeAutre(p, moi) }),
  "au hasard": (p, moi) => {
    const h = p.hasard();
    return h < 0.33 ? { quoi: "partager" } : h < 0.66 ? { quoi: "voler" } : { quoi: "surveiller", qui: autre(p, moi) };
  },
  "lire les visages": (p, moi, paroles, perroquet) => {
    if (perroquet !== null) return { quoi: "surveiller", qui: perroquet };
    const louches = paroles.flatMap((d, i) => (d && i !== moi && (d.tic || d.dit.quoi === "voler") ? [i] : []));
    if (louches.length === 1) return { quoi: "surveiller", qui: louches[0] };
    if (louches.length > 1) return { quoi: "surveiller", qui: louches.sort((a, b) => CARACTERES[p.pirates[b].figurine].vol - CARACTERES[p.pirates[a].figurine].vol)[0] };
    return p.hasard() < 0.55 && !paroles.some((d, i) => d && i !== moi && d.dit.quoi === "surveiller" && d.dit.qui === moi) ? { quoi: "voler" } : { quoi: "partager" };
  },
};

function jouer(n: number, graine: number, strategie: Strategie | null, compte: Record<string, number>) {
  const h = hasardDe(graine * 7919 + 13);
  const tires = [...TOUS].sort(() => h() - 0.5).slice(0, n);
  const p = creerPartie(tires, strategie ? [0] : [], graine);
  while (!finie(p)) {
    const { particularite } = p.coffres[p.tour];
    const penses = p.pirates.map((q, i) => (q.ordi ? intention(p, i) : null));
    const paroles = penses.map((a, i) => (particularite === "silence" || !a ? null : parler(p, i, a)));
    const dits: (Acte | null)[] = paroles.map((d) => d?.dit ?? null);
    if (strategie && particularite !== "silence") dits[0] = { quoi: "partager" };
    const perroquet = particularite === "perroquet" ? menteurDuPerroquet(p, penses, dits) : null;
    const choix = penses.map((a, i) => (a ? decider(p, i, a, dits, paroles.map((d) => d?.accuse ?? null)) : strategie!(p, i, paroles, perroquet)));
    const r = resoudre(p, choix, dits);
    compte[r.soude ? "soudé" : r.issue] = (compte[r.soude ? "soudé" : r.issue] ?? 0) + 1;
    if (r.pris.length) compte["un pris"] = (compte["un pris"] ?? 0) + 1;
    compte.total = (compte.total ?? 0) + 1;
    appliquer(p, choix, r);
    if (p.tour === 6) {
      compte.vus = (compte.vus ?? 0) + n;
      compte.colles = (compte.colles ?? 0) + p.pirates.filter((q) => q.or === OR_DEPART).length;
    }
  }
  return p;
}
const pc = (x: number) => `${Math.round(x * 100)} %`.padStart(6);

for (const n of [4, 6, 9]) {
  const compte: Record<string, number> = {};
  const victoires: Record<string, number> = {};
  const presences: Record<string, number> = {};
  const or: number[] = [];
  for (let g = 0; g < NB; g++) {
    const p = jouer(n, g + 1, null, compte);
    const c = classement(p);
    p.pirates.forEach((q) => (presences[q.figurine] = (presences[q.figurine] ?? 0) + 1));
    victoires[p.pirates[c[0]].figurine] = (victoires[p.pirates[c[0]].figurine] ?? 0) + 1;
    or.push(p.pirates[c[0]].or, p.pirates[c[n - 1]].or);
  }
  console.log(`\n${n} pirates, une part juste : ${pc(1 / n)}`);
  console.log("  coffres :", Object.entries(compte).filter(([k]) => !["total", "vus", "colles"].includes(k)).map(([k, v]) => `${k} ${pc(v / compte.total).trim()}`).join(", "));
  console.log("  victoires :", TOUS.map((f) => `${f} ${pc((victoires[f] ?? 0) / presences[f]).trim()}`).join(", "));
  console.log(`  toujours à ${OR_DEPART} pièces après six coffres : ${pc(compte.colles / compte.vus).trim()} des pirates`);
  const moyenne = (d: number) => Math.round(or.filter((_, i) => i % 2 === d).reduce((a, b) => a + b, 0) / NB);
  console.log(`  or du premier ${moyenne(0)}, du dernier ${moyenne(1)}`);
  for (const [nom, s] of Object.entries(STRATEGIES)) {
    let gagne = 0;
    let planche = 0;
    for (let g = 0; g < NB; g++) {
      const c = classement(jouer(n, g + 1, s, {}));
      if (c[0] === 0) gagne++;
      if (c[n - 1] === 0) planche++;
    }
    console.log(`  ${nom.padEnd(34)} gagne ${pc(gagne / NB)}   planche ${pc(planche / NB)}`);
  }
}

/**
 * Pas un geste, côté gardien : dix statues, trois voleurs parmi elles. Noir, lumière, quelque chose a changé. Les règles seules, sans navigateur.
 */
import { DX, DZ, type IdOeuvre, type Point } from "./plans";
import { hasard, OEUVRES } from "./regles";

export const G = { voleurs: 3, sifflets: 3, lumiere: 11, noir: 1.9, ecart: 1.25 };
export const SALLE = {
  oeuvres: { vase: { x: -3.2, z: -5.5 }, gemme: { x: 0, z: -5.8 }, tableau: { x: 3.2, z: -5.5 } } as Record<IdOeuvre, Point>,
  sortie: { x: 0, z: 0.4 },
};
/** Une statue debout sur son petit socle, qui bouge avec elle si c'est un voleur. */
export type Statue = Point & { id: number; figurine: string; dir: number; pose: number; voleur: boolean; pris: boolean; accusee: boolean; parti: boolean; porte: IdOeuvre | null; cible: IdOeuvre; avant: Point | null };
export type Ronde = {
  nuit: number;
  phase: "lumiere" | "noir";
  t: number;
  tour: number;
  sifflets: number;
  statues: Statue[];
  oeuvres: Record<IdOeuvre, "la" | "prise" | "partie">;
  fin: null | "gagne" | "sifflets" | "oeuvres";
  graine: number;
};
export const reglagesRonde = (nuit: number) => ({
  /** La longueur d'un déplacement : de plus en plus petit, mais jamais au point de les ralentir beaucoup. */
  pas: Math.max(1.4, 1.85 - (nuit - 1) * 0.2),
  /** Combien d'œuvres peuvent sortir avant que la nuit soit perdue. */
  perdues: nuit <= 2 ? 2 : 1,
  statues: Math.min(9, 7 + nuit),
  /** La poussière de marbre reste là où ils étaient, les premières nuits. */
  poussiere: nuit <= 2,
  lumiere: Math.max(6.5, G.lumiere - (nuit - 1) * 1.1),
  sifflets: nuit >= 5 ? G.sifflets - 1 : G.sifflets,
});
/** La lumière dure un peu moins à chaque noir, et moins encore quand une œuvre est déjà dans un sac. */
export const dureeLumiere = (r: Ronde) => {
  const l = Math.max(5.5, reglagesRonde(r.nuit).lumiere - r.tour * 0.5);
  return OEUVRES.some((o) => r.oeuvres[o] === "prise") ? Math.min(l, 6) : l;
};
/** À cette distance, un voleur prendra l'œuvre au prochain noir. */
const PORTEE_MAIN = 1.45;
/** Où en est le voleur qui vise cette œuvre : 0 loin, 1 à portée de main ; null quand plus personne ne la vise. */
export function convoitise(r: Ronde, o: IdOeuvre): number | null {
  const s = r.statues.find((q) => q.voleur && !q.pris && !q.parti && !q.porte && q.cible === o);
  if (!s || r.oeuvres[o] !== "la") return null;
  return Math.max(0, Math.min(1, 1 - (Math.hypot(SALLE.oeuvres[o].x - s.x, SALLE.oeuvres[o].z - s.z) - PORTEE_MAIN) / 6.5));
}
/** Les œuvres à un noir d'être volées. */
export const menacees = (r: Ronde): IdOeuvre[] =>
  OEUVRES.filter((o) => r.oeuvres[o] === "la" && r.statues.some((s) => s.voleur && !s.pris && !s.parti && !s.porte && s.cible === o && Math.hypot(SALLE.oeuvres[o].x - s.x, SALLE.oeuvres[o].z - s.z) < PORTEE_MAIN));

const PLACES: Point[] = [];
for (const [z, xs] of [
  [-3.4, [-3.4, -1.15, 1.15, 3.4]],
  [-1.2, [-3.6, -1.9, 1.9, 3.6]],
  [1.5, [-3.4, -1.6, 1.6, 3.4]],
  [3.7, [-2.9, 0, 2.9]],
  [5.7, [-3.6, -2.1, 2.1, 3.6]],
] as const)
  for (const x of xs) PLACES.push({ x, z });

/** Des places tout près des œuvres : une vraie statue y est toujours, sinon « près du portrait » voudrait dire « voleur ». */
const PRES: Point[] = [
  { x: -1.95, z: -5.2 },
  { x: 1.3, z: -5.75 },
  { x: 3.85, z: -4.3 },
  { x: -3.85, z: -4.3 },
];

export function creerRonde(nuit: number, graine: number, figurines: readonly string[]): Ronde {
  const r: Ronde = { nuit, phase: "lumiere", t: 0, tour: 0, sifflets: reglagesRonde(nuit).sifflets, statues: [], oeuvres: { vase: "la", gemme: "la", tableau: "la" }, fin: null, graine };
  const meler = <T>(l: readonly T[]) => {
    const o = [...l];
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(hasard(r) * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  };
  const nb = Math.min(reglagesRonde(nuit).statues, figurines.length);
  const pres = meler(PRES).slice(0, 2);
  const places = [...pres, ...meler(PLACES.filter((q) => pres.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > G.ecart))).slice(0, nb - 2)];
  const qui = meler(figurines);
  // La première nuit, les voleurs partent de loin : il leur faut plusieurs noirs pour arriver. Ensuite, de n'importe où.
  const loin = [...places.keys()].filter((i) => i >= 2).sort((a, b) => places[b].z - places[a].z);
  const voleurs = meler(nuit === 1 ? loin.slice(0, 5) : loin).slice(0, G.voleurs);
  const cibles = meler(OEUVRES);
  r.statues = places.map((q, i) => ({ ...q, id: i, figurine: qui[i], dir: (hasard(r) - 0.5) * 1.5, pose: Math.floor(hasard(r) * 6), voleur: voleurs.includes(i), pris: false, accusee: false, parti: false, porte: null, cible: cibles[Math.max(0, voleurs.indexOf(i)) % 3], avant: null }));
  return r;
}

/** Ce qui se passe dans le noir. */
export function bouger(r: Ronde) {
  const reg = reglagesRonde(r.nuit);
  const libres = r.statues.filter((s) => s.voleur && !s.pris && !s.parti);
  for (const s of r.statues) s.avant = null;
  const ordre = libres.map((s) => ({ s, k: hasard(r) })).sort((a, b) => a.k - b.k).map((o) => o.s);
  for (const s of ordre.slice(0, libres.length)) {
    const but = s.porte ? SALLE.sortie : SALLE.oeuvres[s.cible];
    const d = Math.hypot(but.x - s.x, but.z - s.z);
    if (!s.porte && d < PORTEE_MAIN && r.oeuvres[s.cible] === "la") {
      s.porte = s.cible;
      r.oeuvres[s.cible] = "prise";
      s.dir += 0.8;
      continue;
    }
    if (s.porte && d < 1.2) {
      s.parti = true;
      r.oeuvres[s.porte] = "partie";
      s.avant = { x: s.x, z: s.z };
      continue;
    }
    // Un pas vers le but, en évitant les autres ; il se tourne un peu, il change de pose.
    let mieux: Point | null = null;
    let note = 1e9;
    for (let k = 0; k < 26; k++) {
      const a = Math.atan2(but.x - s.x, but.z - s.z) + (hasard(r) - 0.5) * (k < 13 ? 1.3 : 4);
      const l = Math.min(reg.pas * (0.85 + hasard(r) * 0.3), Math.max(0.6, d - 0.95));
      const q = { x: s.x + Math.sin(a) * l, z: s.z + Math.cos(a) * l };
      if (Math.abs(q.x) > DX - 0.6 || Math.abs(q.z) > DZ - 0.7) continue;
      if (r.statues.some((o) => o !== s && !o.parti && !o.pris && Math.hypot(o.x - q.x, o.z - q.z) < G.ecart)) continue;
      if (OEUVRES.some((o) => Math.hypot(SALLE.oeuvres[o].x - q.x, SALLE.oeuvres[o].z - q.z) < 0.85)) continue;
      const n = Math.hypot(but.x - q.x, but.z - q.z);
      if (n < note) {
        note = n;
        mieux = q;
      }
    }
    if (mieux) {
      s.avant = { x: s.x, z: s.z };
      s.x = mieux.x;
      s.z = mieux.z;
    }
    s.dir = Math.max(-1.2, Math.min(1.2, s.dir + (hasard(r) - 0.5) * 1.4));
    if (hasard(r) < 0.6) s.pose = (s.pose + 1 + Math.floor(hasard(r) * 5)) % 6;
  }
  r.tour++;
  // Trop d'œuvres envolées : la nuit est perdue. Plus un voleur dans la salle : le musée ferme, avec ce qu'il lui reste.
  if (OEUVRES.filter((o) => r.oeuvres[o] === "partie").length >= reg.perdues) r.fin = "oeuvres";
  else if (!r.statues.some((s) => s.voleur && !s.pris && !s.parti)) r.fin = "gagne";
}

export function passer(r: Ronde, dt: number): "noir" | "lumiere" | null {
  if (r.fin) return null;
  r.t += dt;
  if (r.phase === "lumiere" && r.t >= dureeLumiere(r)) {
    r.phase = "noir";
    r.t = 0;
    bouger(r);
    return "noir";
  }
  if (r.phase === "noir" && r.t >= G.noir) {
    r.phase = "lumiere";
    r.t = 0;
    return "lumiere";
  }
  return null;
}

export function accuser(r: Ronde, id: number): "voleur" | "statue" | null {
  const s = r.statues[id];
  if (r.fin || r.phase !== "lumiere" || !s || s.pris || s.parti || s.accusee) return null;
  if (s.voleur) {
    s.pris = true;
    if (s.porte) r.oeuvres[s.porte] = "la";
    if (!r.statues.some((q) => q.voleur && !q.pris && !q.parti)) r.fin = "gagne";
    return "voleur";
  }
  s.accusee = true;
  if (--r.sifflets <= 0) r.fin = "sifflets";
  return "statue";
}
export function scoreRonde(r: Ronde) {
  const pris = r.statues.filter((s) => s.pris).length;
  const sauvees = OEUVRES.filter((o) => r.oeuvres[o] !== "partie").length;
  if (r.fin !== "gagne") return { pris, sauvees, total: 0 };
  return { pris, sauvees, total: pris * 200 + sauvees * 100 + r.sifflets * 100 + Math.max(0, 12 - r.tour) * 25 };
}

/** Des gardiens automatiques plus ou moins attentifs : `oeil` est la chance de remarquer un changement. */
export function simulerGardien(n: number) {
  const noms = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];
  for (const nuit of [1, 2, 3, 4, 5])
    for (const oeil of [0.15, 0.35, 0.6]) {
      let gagne = 0;
      let tours = 0;
      let sifflets = 0;
      let menace = 0;
      for (let i = 0; i < n; i++) {
        const r = creerRonde(nuit, i * 31 + nuit, noms);
        const de = { graine: i };
        while (!r.fin) {
          bouger(r);
          if (r.fin) break;
          const peur = menacees(r);
          if (peur.length) menace++;
          for (const s of r.statues) {
            const change = s.avant ? Math.hypot(s.x - s.avant.x, s.z - s.avant.z) : 0;
            if (!r.fin && hasard(de) < (change > 0 ? oeil * Math.min(1, change / 1.2) * Math.min(1, 0.55 + dureeLumiere(r) / 22) : 0.03) + (peur.some((o) => Math.hypot(SALLE.oeuvres[o].x - s.x, SALLE.oeuvres[o].z - s.z) < 1.7) ? oeil * 0.4 : 0)) accuser(r, s.id);
          }
        }
        if (r.fin === "gagne") gagne++;
        if (r.fin === "sifflets") sifflets++;
        tours += r.tour;
      }
      console.log(`gardien nuit ${nuit}, œil ${oeil} : gagne ${Math.round((gagne / n) * 100)} %, plus de sifflet ${Math.round((sifflets / n) * 100)} %, ${(tours / n).toFixed(1)} noirs, dont ${(menace / n).toFixed(1)} avec une œuvre menacée`);
    }
}

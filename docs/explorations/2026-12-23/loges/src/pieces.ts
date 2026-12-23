/**
 * Les modèles du Bazar : le format des figurines, plus un numéro de pièce par point (bras, tête, yeux, disque…), pour les animer.
 * Le format est décrit dans docs/explorations/2026-12-23/bazar/FORMAT.md. Le moteur les dessine comme les figurines, pièce par pièce.
 */
import { deballer } from "@/components/jeux/figurines3d";
import { IDENTITE, mul, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { lien } from "./adresses";
import { matriceBouge } from "./monde";
import type { ModeleFigurine, Moteur, PoseFigurine } from "./moteur";
import fiches from "./raretes.json";

/** [pièce, canal, amplitude, durée du cycle, départ, valeur de base, forme] */
type Mouvement = (string | number)[];
type P3 = [number, number, number];
export type Fiche = { id: string; nom: string; titre?: string; stade?: number; taille?: number; sol?: number[]; pieces?: Record<string, { nom: string; pivot: number[]; parent?: number }>; anims?: Record<string, Mouvement[]> };
export const FICHES = new Map((fiches as unknown as Fiche[]).map((f) => [f.id, f]));
export type Anim = "repos" | "marche" | "joie" | "special" | "dodo";

/** De la sculpture au modèle : une unité de sculpture vaut 1 / K. */
const K = 0.8889;
const PIED = -1.27778 / K;
/** La taille d'une figurine dans la pièce, et ce que mesure alors une unité de sculpture. */
export const TAILLE = 0.68;
/** Un modèle qui ne se déforme pas : ni jambes, ni grosse tête. */
export const RIGIDE = { hr: 0, cou: 9, hanche: -9, larg: 0.4, tete: 1, corps: 1, bas: PIED };
export const UNITE = TAILLE / K;

export type ModelePieces = ModeleFigurine & { groupes: { piece: number; debut: number; nb: number }[]; fiche: Fiche };

export async function chargerPieces(moteur: Moteur, id: string): Promise<ModelePieces> {
  const fiche = FICHES.get(id)!;
  let groupes: ModelePieces["groupes"] = [];
  const m = await moteur.charger(async (signal) => {
    const brut = await (await fetch(lien(`/loges/bazar/${id}.corps`), { signal })).arrayBuffer();
    const d = await deballer(brut);
    const o = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const de = o.subarray(o.length - d.n);
    // Les triangles rangés pièce par pièce : une pièce, un seul dessin.
    const nb = new Map<number, number>();
    for (let i = 0; i < d.indices.length; i += 3) nb.set(de[d.indices[i]], (nb.get(de[d.indices[i]]) ?? 0) + 3);
    let debut = 0;
    groupes = [...nb].sort((a, b) => a[0] - b[0]).map(([piece, n]) => ({ piece, debut: (debut += n) - n, nb: n }));
    const ou = new Map(groupes.map((g) => [g.piece, g.debut]));
    const indices = new Uint16Array(d.indices.length);
    for (let i = 0; i < d.indices.length; i += 3) {
      const p = de[d.indices[i]];
      const k = ou.get(p)!;
      indices.set(d.indices.subarray(i, i + 3), k);
      ou.set(p, k + 3);
    }
    return { ...d, indices };
  });
  return { ...m, bas: PIED, groupes, fiche };
}

const onde = (forme: string | undefined, q: number) => (forme === "saut" ? Math.abs(Math.sin(Math.PI * q)) : forme === "tour" ? q - Math.floor(q) : forme === "coup" ? Math.max(0, 1 - (q - Math.floor(q)) * 5) * Math.min(1, (q - Math.floor(q)) * 40) : Math.sin(2 * Math.PI * q));
const RAD = Math.PI / 180;

/** Où est chaque pièce à l'instant t : le corps d'abord, puis ce qu'il porte. */
export function mouvoir(m: ModelePieces, anim: Anim, t: number, calme: boolean): NonNullable<PoseFigurine["pieces"]> {
  const { pieces = {}, anims = {} } = m.fiche;
  const bouge = new Map<string, Record<string, number>>();
  const de = (p: string) => bouge.get(p) ?? (bouge.set(p, {}), bouge.get(p)!);
  for (const [p, canal, a, duree, depart = 0, base = 0, forme] of anims[anim] ?? anims.repos ?? []) {
    const b = de(String(p));
    b[canal] = (b[canal] ?? 0) + Number(base) + (calme ? 0 : Number(a) * onde(forme as string | undefined, t / Number(duree) + Number(depart)));
  }
  // Les yeux clignent tout seuls.
  if (!calme && anim !== "dodo")
    for (const [n, p] of Object.entries(pieces)) if (p.nom === "yeux") de(n).sy = (de(n).sy ?? 0) - Math.max(0, 1 - Math.abs((t % 3.7) - 0.1) * 14) * 0.9;
  const place = (n: string, pivot: P3): Matrice => {
    const b = bouge.get(n);
    if (!b) return IDENTITE;
    const [x, y, z] = pivot.map((v) => v / K) as P3;
    const s = b.s ?? 0;
    const e = new Float32Array([1 + s + (b.sx ?? 0), 0, 0, 0, 0, 1 + s + (b.sy ?? 0), 0, 0, 0, 0, 1 + s + (b.sz ?? 0), 0, 0, 0, 0, 1]) as Matrice;
    const tourne = matriceBouge({ rx: (b.rx ?? 0) * RAD, ry: (b.ry ?? 0) * RAD, rz: (b.rz ?? 0) * RAD });
    return mul(translation(x + (b.x ?? 0) / K, y + (b.y ?? 0) / K, z + (b.z ?? 0) / K), mul(tourne, mul(e, translation(-x, -y, -z))));
  };
  const tout = place("tout", [0, 0, 0]);
  const faites = new Map<string, Matrice>();
  const chaine = (n: string): Matrice => {
    let M = faites.get(n);
    if (!M) {
      const p = pieces[n];
      M = p ? mul(p.parent !== undefined ? chaine(String(p.parent)) : tout, place(n, p.pivot as P3)) : tout;
      faites.set(n, M);
    }
    return M;
  };
  return m.groupes.map((g) => ({ debut: g.debut, nb: g.nb, M: chaine(String(g.piece)) }));
}

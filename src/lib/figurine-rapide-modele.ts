/**
 * Assemble une figurine rapide (figurine-rapide.ts) : la tête de sa coupe, plus sa barbe et ses lunettes, à ses couleurs.
 * Les morceaux (public/bande/visages/rapides/, faits par docs/design/atelier/tetes-rapides.mjs) portent des couleurs repères.
 * Sans navigateur ni serveur : l'ardoise en volume et le portrait dessiné par le serveur partent du même modèle.
 */
import type { Maillage } from "@/components/figurines/visage3d";
import { COUPES, peauDe, poilsDe, type Rapide, REPERES } from "./figurine-rapide";
import { VISAGES, type Couleur, type Visage } from "./visages";

/** Les fichiers dont elle a besoin : la tête d'abord. */
export function morceauxDe(r: Rapide): string[] {
  return [COUPES[r.coupe].id, ...(r.poil ? [r.poil === 1 ? "moustache" : "barbe"] : []), ...(r.lunettes ? ["lunettes"] : [])];
}

/** Le trait de la bouche, reconnaissable lui aussi : `repeindre` le remplace. */
const REPERE_TRAIT = [0.3, 0.01, 0.2] as const;

/** Son visage aux couleurs repères, pour un modèle qu'on repeindra : la même forme sert à toutes les couleurs. */
export function visageRepere(r: Rapide): Visage {
  return { ...visageRapide(r), poils: REPERES.cheveux, trait: REPERE_TRAIT };
}

/** Son visage : celui de la figurine de base, à ses couleurs. */
export function visageRapide(r: Rapide): Visage {
  const base = VISAGES.base;
  const [a, b, c] = peauDe(r).c;
  return {
    ...base,
    poils: poilsDe(r).c,
    trait: [a * 0.2, b * 0.1, c * 0.1],
    cils: r.cils,
    sourcil: r.cils ? [0.1, 1.468, 0.27, 1.477, 0.015, 0.008] : base.sourcil,
    moustache: r.poil ? 1.185 : undefined,
    devant: r.lunettes ? [REPERES.lunettes] : undefined,
  };
}

const octets = (c: readonly number[]) => c.map((x) => Math.round(Math.sqrt(x) * 255));

/** Un seul modèle, au format des `.corps` relus. Les morceaux reçus ne changent pas : ils peuvent resservir. `peint` : à ses couleurs, sinon aux couleurs repères. */
export function assembler(r: Rapide, morceaux: readonly Maillage[], peint = true): Maillage {
  const n = morceaux.reduce((s, m) => s + m.n, 0);
  const echelle = Math.max(...morceaux.map((m) => m.echelle));
  const portee = Math.max(...morceaux.map((m) => m.portee));
  const tout: Maillage = {
    n,
    echelle,
    portee,
    indices: new Uint16Array(morceaux.reduce((s, m) => s + m.indices.length, 0)),
    points: new Int16Array(n * 4),
    reste: new Int8Array(n * 12),
    couleurs: new Uint8Array(n * 4),
  };
  let v = 0;
  let t = 0;
  for (const m of morceaux) {
    for (let i = 0; i < m.indices.length; i++) tout.indices[t++] = m.indices[i] + v;
    for (let i = 0; i < m.n; i++) {
      const o = v + i;
      for (let k = 0; k < 3; k++) tout.points[o * 4 + k] = Math.round((m.points[i * 4 + k] * m.echelle) / echelle);
      for (let k = 0; k < 12; k++) tout.reste[o * 12 + k] = k < 2 || k === 11 ? m.reste[i * 12 + k] : Math.round((m.reste[i * 12 + k] * m.portee) / portee);
      tout.couleurs.set(m.couleurs.subarray(i * 4, i * 4 + 4), o * 4);
    }
    v += m.n;
  }
  return peint ? { ...tout, couleurs: repeindre(r, tout) } : tout;
}

/** Les couleurs du modèle, les repères remplacés par celles de la personne. */
export function repeindre(r: Rapide, m: Maillage): Uint8Array {
  const peau = peauDe(r).c;
  const poils = poilsDe(r).c;
  const pots = (
    [
      [REPERES.peau, peau],
      [REPERES.cheveux, poils],
      [REPERES.barbe, poils],
      [REPERE_TRAIT, visageRapide(r).trait],
    ] as [Couleur, Couleur][]
  ).map(([de, a]) => [octets(de), octets(a)]);
  const c = Uint8Array.from(m.couleurs);
  for (let i = 0; i < m.n * 4; i += 4) {
    const pot = pots.find(([de]) => de.every((x, k) => Math.abs(x - c[i + k]) < 3));
    if (pot) c.set(pot[1], i);
  }
  return c;
}

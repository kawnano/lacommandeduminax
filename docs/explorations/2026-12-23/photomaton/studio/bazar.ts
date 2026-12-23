/** Ce que les figurines portent (chapeaux, lunettes…) et les compagnons, repris du Bazar et des Loges (outils/reprendre.mjs). */
import { echelle, ID, suite, tourX, tourY, tourZ, translation, type Mat } from "@/components/jeux/matrices";
import donnees from "./bazar.json";

export type Endroit = "crane" | "yeux" | "cou" | "dos";
export const ENDROITS: Record<Endroit, string> = { crane: "Chapeau", yeux: "Lunettes", cou: "Cou", dos: "Dos" };
type Accessoire = { nom: string; ou: Endroit; /** Assez grand pour cacher des oreilles. */ couvre?: boolean };
type Mouvement = [piece: string, canal: string, ampleur: number, cycle: number, depart?: number, base?: number, forme?: "sin" | "saut" | "tour" | "coup"];
type Compagnon = { nom: string; taille: number; pieces?: Record<string, { nom: string; pivot: number[]; parent?: number }>; anims?: Record<string, Mouvement[]> };
type Oter = { teinte: number[]; ecart: number; bas: number; haut?: number };
type Ajustement = Record<Endroit, number[]> & { nu: boolean | "couvre"; oter: Partial<Record<Endroit, Oter[]>> };
export const ACCESSOIRES = donnees.accessoires as unknown as Record<string, Accessoire>;
export const COMPAGNONS = donnees.compagnons as unknown as Record<string, Compagnon>;
export const AJUSTEMENTS = donnees.ajustements as unknown as Record<string, Ajustement>;

export type Tenue = Partial<Record<Endroit, string>>;
/** Sa tête sans couronne ni oreilles, si le chapeau le demande. */
export const teteNue = (id: string, t?: Tenue) => { const c = t?.crane, nu = AJUSTEMENTS[id]?.nu; return !!c && (nu === true || (nu === "couvre" && !!ACCESSOIRES[c]?.couvre)); };
/** Ses propres lunettes, à cacher sous celles du Bazar : dit si ce point en fait partie. */
export function aCacher(id: string, t?: Tenue) {
  const l = t?.yeux ? AJUSTEMENTS[id]?.oter.yeux : undefined;
  if (!l?.length) return;
  return (_x: number, y: number, _z: number, r: number, v: number, b: number) => l.some((o) => y >= o.bas && y <= (o.haut ?? 9) && Math.hypot(r - Math.sqrt(o.teinte[0]), v - Math.sqrt(o.teinte[1]), b - Math.sqrt(o.teinte[2])) < o.ecart);
}

/** Ce que fait un compagnon, et les instants où il est le mieux (en secondes) : le même geste choisi deux fois donne un autre instant. */
export const GESTES = { repos: { nom: "Sage", quand: [0, 0.6] }, joie: { nom: "Il saute", quand: [0.2, 0.36, 0.86] }, special: { nom: "Son numéro", quand: [0.32, 0.75, 1.1] }, marche: { nom: "En route", quand: [0.12, 0.42] }, dodo: { nom: "Il dort", quand: [0.5] } } as const;
export type Geste = keyof typeof GESTES;
/** Les compagnons du site sont d'un seul tenant : ils bougent tout entiers. */
const SIMPLES: Record<Geste, Mouvement[]> = { repos: [], joie: [["tout", "y", 0.42, 0.55, 0, 0, "saut"], ["tout", "rz", 9, 1.1]], special: [["tout", "ry", 32, 1.6], ["tout", "rz", -13, 1.6, 0.1], ["tout", "y", 0.1, 0.8, 0, 0, "saut"]], marche: [["tout", "rx", 7, 9, 0.25], ["tout", "rz", 6, 0.6], ["tout", "y", 0.06, 0.3, 0, 0, "saut"]], dodo: [["tout", "rz", 0, 1, 0, 16], ["tout", "rx", 0, 1, 0, 7]] };

const onde = (u: number, forme: Mouvement[6]) => {
  const f = u - Math.floor(u);
  if (forme === "saut") return Math.abs(Math.sin(Math.PI * f));
  if (forme === "tour") return f;
  if (forme === "coup") return f < 0.25 ? Math.sin((Math.PI * f) / 0.25) : 0;
  return Math.sin(2 * Math.PI * f);
};
/** La place de chaque pièce d'un compagnon à l'instant `t` (même calcul que bazar/moteur/mouvement.ts). */
export function pieces(c: Compagnon, geste: Geste, t: number, combien: number): Mat[] {
  const v = new Map<string, number>(), rad = Math.PI / 180;
  for (const [p, canal, a, cycle, depart = 0, base = 0, forme] of (c.anims ?? SIMPLES)[geste] ?? []) v.set(`${p}.${canal}`, (v.get(`${p}.${canal}`) ?? 0) + base + a * onde(t / cycle + depart, forme));
  if (geste === "dodo" && c.pieces?.[3]) v.set("3.sy", -0.88);
  const locale = (p: string, [x, y, z]: readonly number[]): Mat => {
    const g = (k: string) => v.get(`${p}.${k}`) ?? 0, s = 1 + g("s");
    return suite(translation(x + g("x"), y + g("y"), z + g("z")), tourY(g("ry") * rad), tourX(g("rx") * rad), tourZ(g("rz") * rad), echelle(s * (1 + g("sx")), s * (1 + g("sy")), s * (1 + g("sz"))), translation(-x, -y, -z));
  };
  const tout = locale("tout", [0, 0, 0]), faites = new Map<number, Mat>([[0, tout]]);
  const place = (n: number): Mat => {
    const deja = faites.get(n), p = c.pieces?.[n];
    if (deja) return deja;
    const m = p ? suite(p.parent !== undefined ? place(p.parent) : tout, locale(String(n), p.pivot)) : tout;
    faites.set(n, m);
    return m;
  };
  return Array.from({ length: combien }, (_, n) => place(n) ?? ID);
}

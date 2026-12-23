/**
 * Fait bouger les pièces d'un objet du Bazar d'après sa fiche (FORMAT.md). Sans navigateur.
 * Une animation = une liste de mouvements [pièce, canal, amplitude, cycle (s), départ, base, forme].
 */
import { echelle, ID, suite, tourX, tourY, tourZ, translation, type Mat } from "@/components/jeux/matrices";

export type Mouvement = [piece: string, canal: string, ampleur: number, cycle: number, depart?: number, base?: number, forme?: "sin" | "saut" | "tour" | "coup"];
export type Fiche = {
  id: string;
  nom: string;
  rayon: string;
  repere: "sol" | "yeux" | "crane" | "cou" | "dos";
  collection?: string;
  obtention: "bazar" | "evolution" | "exploit" | "secret" | "saison";
  teinte: string;
  stade?: number;
  lignee?: string;
  titre?: string;
  taille?: number;
  specialNom?: string;
  action?: string;
  sol?: [number, number];
  dessus?: number;
  /** Un chapeau assez grand pour cacher des oreilles. */
  couvre?: boolean;
  prix?: number;
  comment?: string;
  pieces?: Record<string, { nom: string; pivot: [number, number, number]; parent?: number }>;
  anims?: Record<string, Mouvement[]>;
};

const RAD = Math.PI / 180;
const onde = (u: number, forme: Mouvement[6]) => {
  const f = u - Math.floor(u);
  if (forme === "saut") return Math.abs(Math.sin(Math.PI * f));
  if (forme === "tour") return f;
  if (forme === "coup") return f < 0.25 ? Math.sin((Math.PI * f) / 0.25) : 0;
  return Math.sin(2 * Math.PI * f);
};

type Valeurs = Map<string, number>;
function valeurs(fiche: Fiche, nom: string, t: number): Valeurs {
  const v: Valeurs = new Map();
  for (const [p, c, a, cycle, depart = 0, base = 0, forme] of fiche.anims?.[nom] ?? fiche.anims?.repos ?? []) {
    const cle = `${p}.${c}`;
    v.set(cle, (v.get(cle) ?? 0) + base + a * onde(t / cycle + depart, forme));
  }
  return v;
}

/** Combien il y a de pièces, au plus, dans un objet (la carte graphique en réserve autant). */
export const PIECES = 12;

/**
 * La matrice de chaque pièce au temps `t` (secondes), dans le repère de la sculpture. `avant` et `part` : l'animation que l'on quitte
 * et où l'on en est du passage (0 à 1). `clin` : les yeux fermés, de 0 à 1.
 */
export function poserPieces(fiche: Fiche, nom: string, t: number, avant?: string, part = 1, clin = 0): Mat[] {
  const v = valeurs(fiche, nom, t);
  if (avant && part < 1) {
    const w = valeurs(fiche, avant, t);
    for (const cle of new Set([...v.keys(), ...w.keys()])) v.set(cle, (w.get(cle) ?? 0) * (1 - part) + (v.get(cle) ?? 0) * part);
  }
  if (clin) v.set("3.sy", Math.min(v.get("3.sy") ?? 0, -0.88 * clin));
  const locale = (p: string, [x, y, z]: readonly number[]): Mat => {
    const g = (c: string) => v.get(`${p}.${c}`) ?? 0;
    const s = 1 + g("s");
    return suite(
      translation(x + g("x"), y + g("y"), z + g("z")),
      tourY(g("ry") * RAD),
      tourX(g("rx") * RAD),
      tourZ(g("rz") * RAD),
      echelle(s * (1 + g("sx")), s * (1 + g("sy")), s * (1 + g("sz"))),
      translation(-x, -y, -z),
    );
  };
  const tout = locale("tout", [0, 0, 0]);
  const faites = new Map<number, Mat>([[0, tout]]);
  const poser = (n: number): Mat => {
    const deja = faites.get(n);
    if (deja) return deja;
    const p = fiche.pieces?.[n];
    const m = p ? suite(p.parent !== undefined ? poser(p.parent) : tout, locale(String(n), p.pivot)) : tout;
    faites.set(n, m);
    return m;
  };
  return Array.from({ length: PIECES }, (_, n) => poser(n));
}
export const IMMOBILE: Mat[] = Array.from({ length: PIECES }, () => ID);

/**
 * Tout ce que des doigts ont dessiné dans la nuit, et sa mise en page à l'aube : chaque dessin trouve sa place dans ce que l'écran montre
 * de la vitre, sans en toucher un autre. Ce que j'ai dessiné moi-même devant ma place ne bouge pas.
 */
import { BOUCHE, VISAGE } from "./dessins";
import type { Point } from "./buee";
import type { Trait } from "./rendu";

type Boite = { x0: number; x1: number; y0: number; y1: number };
type Dessin = { qui: string; lignes: Point[][]; r: number };
/** Ce que l'on voit de la vitre, et ce qu'il faut laisser libre devant (ma tête, les poignées, les barres). */
export type Cadre = Boite & { evite: Boite[] };

const boite = (lignes: Point[][], r: number): Boite => {
  const x = lignes.flatMap((l) => l.map((p) => p[0])), y = lignes.flatMap((l) => l.map((p) => p[1]));
  return { x0: Math.min(...x) - r, x1: Math.max(...x) + r, y0: Math.min(...y) - r, y1: Math.max(...y) + r };
};
const touche = (a: Boite, b: Boite, d = 0) => a.x0 < b.x1 + d && a.x1 > b.x0 - d && a.y0 < b.y1 + d && a.y1 > b.y0 - d;

/** Ce que le passager d'avant a laissé dans la buée. Sur cet appareil seulement : c'est une démonstration. */
const CLE = "minax-rd-dernier-bus";
export function laisses(): Point[][] {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(CLE) ?? "[]");
    return Array.isArray(l) ? l.filter((t): t is Point[] => Array.isArray(t) && t.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) : [];
  } catch {
    return [];
  }
}

export function creerSouvenirs() {
  let amis: Dessin[] = [];
  let miens: Point[][] = [];

  /** Mes traits, rassemblés en dessins : deux traits proches vont ensemble. */
  function mesDessins(r: number): Dessin[] {
    const tas: Point[][][] = [];
    for (const l of miens) {
      const b = boite([l], r);
      const pres = tas.filter((t) => t.some((k) => touche(boite([k], r), b, 0.18)));
      const neuf = [...pres.flat(), l];
      for (const p of pres) tas.splice(tas.indexOf(p), 1);
      tas.push(neuf);
    }
    return tas.map((lignes) => ({ qui: "moi", lignes, r }));
  }
  return {
    vider() {
      amis = [];
      miens = [];
    },
    /** Un ami a fini son dessin ; s'il recommence, le dernier compte. */
    ajouter(qui: string, lignes: Point[][], r: number) {
      amis = [...amis.filter((d) => d.qui !== qui), { qui, lignes, r }];
    },
    /** Mon doigt : `neuf` commence un trait. */
    doigt(x: number, y: number, neuf: boolean) {
      if (neuf) miens = [...miens.slice(-60), [[x, y]]];
      const l = miens[miens.length - 1];
      const [a, b] = l[l.length - 1];
      if (Math.hypot(x - a, y - b) > 0.035) l.push([x, y]);
    },
    /** Je lève le doigt : ce que j'ai dessiné attendra le prochain passager. */
    laisser() {
      try {
        if (miens.length) localStorage.setItem(CLE, JSON.stringify(miens.slice(-24).map((l) => l.slice(0, 160).map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]))));
      } catch {
        // Pas de stockage : la buée s'efface, comme une vraie.
      }
    },
    a: (qui: string) => amis.some((d) => d.qui === qui),
    nombre: () => amis.length + miens.length,
    composer(cadre: Cadre, centre: Point, doigt: number): Trait[] {
      const visage: Dessin = { qui: "visage", lignes: VISAGE.map((l) => l.map(([x, y]): Point => [centre[0] + x, centre[1] + y])), r: 0.085 };
      const bouche = BOUCHE.map(([x, y]): Point => [centre[0] + x, centre[1] + y]);
      const zone = boite([bouche], 0);
      // Personne n'a fait la bouche ? Le soleil sourit quand même.
      if (!miens.some((l) => l.filter(([x, y]) => x > zone.x0 - 0.15 && x < zone.x1 + 0.15 && y > zone.y0 - 0.2 && y < zone.y1 + 0.2).length > 3)) visage.lignes.push(bouche);
      const dans = (b: Boite) => b.x0 > cadre.x0 && b.x1 < cadre.x1 && b.y0 > cadre.y0 - 0.2;
      const poses: Dessin[] = [visage];
      const loin: Dessin[] = [];
      for (const d of mesDessins(doigt)) (dans(boite(d.lignes, d.r)) ? poses : loin).push(d);
      // Un gribouillis qui couvre tout n'empêche pas les autres d'exister.
      const prises = [...cadre.evite, ...poses.map((d) => boite(d.lignes, d.r)).filter((b) => (b.x1 - b.x0) * (b.y1 - b.y0) < 5)];
      const attente = [...loin, ...amis].map((d) => ({ d, b: boite(d.lignes, d.r) }));
      let essai: Dessin[] = [];
      for (let e = 1; e > 0.36; e -= 0.07) {
        const la = [...prises];
        essai = [];
        for (const { d, b } of attente) {
          const [cx, cy] = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
          // Un dessin immense rétrécit d'abord à la taille des autres.
          const k = e * Math.min(1, 1.7 / Math.max(b.x1 - b.x0, b.y1 - b.y0));
          const [l, h] = [((b.x1 - b.x0) / 2) * k, ((b.y1 - b.y0) / 2) * k];
          let mieux: { x: number; y: number; n: number } | null = null;
          for (let x = cadre.x0 + l; x <= cadre.x1 - l; x += 0.08)
            for (let y = cadre.y0 + h; y <= cadre.y1 - h; y += 0.08) {
              const n = Math.hypot(x - cx, (y - cy) * 0.6);
              if (mieux && n >= mieux.n) continue;
              if (!la.some((q) => touche(q, { x0: x - l, x1: x + l, y0: y - h, y1: y + h }, 0.07))) mieux = { x, y, n };
            }
          if (!mieux) continue;
          const { x, y } = mieux;
          la.push({ x0: x - l, x1: x + l, y0: y - h, y1: y + h });
          essai.push({ qui: d.qui, r: Math.max(0.05, d.r * (0.35 + 0.65 * k)), lignes: d.lignes.map((t) => t.map(([a, c]): Point => [x + (a - cx) * k, y + (c - cy) * k])) });
        }
        if (essai.length === attente.length) break;
      }
      return [...poses, ...essai].flatMap((d) =>
        d.lignes.flatMap((l) => l.map(([x, y], i): Trait => {
          const [a, b] = l[Math.max(0, i - 1)];
          return { x0: a, y0: b, x1: x, y1: y, r: d.r, force: 0, garde: 1 };
        })),
      );
    },
  };
}
export type Souvenirs = ReturnType<typeof creerSouvenirs>;

/**
 * Les neuf vies : le chantier. Il bâtit les maisons un peu avant qu'elles entrent dans l'image, et démolit celles d'en bas.
 * Règle d'or (le PO, 22/12 : « je peux m'accrocher, grimper et sauter mais je ne vois pas le mur ») : ce qui est solide est
 * toujours dessiné. `trous()` le vérifie, et tests/unitaires/neuf-vies.test.ts grimpe avec.
 * Sans navigateur : `mailler` envoie la maille à la carte graphique (ou nulle part, dans les tests).
 */
import type { Maille } from "@/components/jeux/ville3d/briques";
import type { Lampe, Rond } from "@/components/jeux/ville3d/moteur";
import { donjon, maison, type FaconMaison, type Place } from "@/components/jeux/ville3d/ville";
import type { Partie } from "@/lib/neuf-vies/jeu";
import { alea, quartier, type Bloc, type Maison } from "@/lib/neuf-vies/parcours";

export type Vue = { y: number; demiL: number; demiH: number };
export type Batie<E> = { y0: number; y1: number; maille: E; feux: Rond[]; lampes: Lampe[] };
/** Une rangée de maisons qui montent l'une sur l'autre, à la profondeur z, jusqu'à la hauteur `fin`. */
type Pile<E> = { x0: number; x1: number; z: number; fin: number; y: number; h: () => number; baties: Batie<E>[]; facon: FaconMaison };

/** La profondeur des façades : le fond derrière les prises, et les bâtiments pleins où l'on s'agrippe. */
export const FOND = -1.6;
const PLEIN = 0.75;

export class Chantier<E extends { liberer: () => void }> {
  readonly maisons = new Map<Bloc | Maison, Batie<E>>();
  readonly cotes: Pile<E>[] = [];
  readonly lointains: Pile<E>[] = [];
  /** Le nombre de maisons bâties depuis le début. */
  nb = 0;

  constructor(
    private partie: Partie,
    private mailler: (m: Maille) => E,
  ) {
    const h = alea(partie.p.graine + 5);
    const pile = (x0: number, l: number, z: number, fin: number, y: number, facon: FaconMaison): Pile<E> => ({
      x0,
      x1: x0 + l,
      z,
      fin,
      y,
      h: alea(Math.floor(h() * 1e9)),
      baties: [],
      facon,
    });
    // Les tours de chaque côté du couloir, puis des maisons plus loin, qui s'arrêtent une à une : plus on monte, plus le ciel s'ouvre.
    for (const c of [-1, 1]) {
      let x = 5;
      for (const [z, fin] of [
        [0.9, Infinity],
        [-1.7, Infinity],
        [-3.6, 95 + h() * 60],
        [-5.4, 40 + h() * 40],
      ]) {
        const l = 3.8 + h() * 1.6;
        this.cotes.push(pile(c > 0 ? x : -x - l, l, z, fin, -16, { s: 0.62 }));
        x += l + 0.02 + (z < -3 ? 0.7 : 0);
      }
    }
    for (const [x, l, fin] of [
      [-3.2, 4.4, 58],
      [2.6, 3.8, 34],
      [-9.5, 4.2, 82],
      [8.8, 4.6, 47],
      [-15.5, 5, 30],
      [15, 4.4, 66],
    ])
      this.lointains.push(pile(x + h() * 1.5 - l / 2, l, -8.5 - h() * 2, fin + h() * 12, -20, { brut: true, lanternes: false, s: 0.72 }));
  }

  private batir(b: Place, z: number, plein: Bloc | null, facon?: FaconMaison): Batie<E> {
    const feux: Rond[] = [];
    const lampes: Lampe[] = [];
    const m = plein ? donjon(plein, z, { feux, lampes }) : maison(b, z, { feux, lampes }, facon);
    this.nb++;
    return { y0: b.y0, y1: b.y1, maille: this.mailler(m), feux, lampes };
  }

  /**
   * Tout ce qui va entrer dans l'image se bâtit tout de suite ; la suite prend de l'avance, un morceau par image.
   * Ce qui est solide passe d'abord. `tout` : l'avance d'un coup, au début d'une partie.
   */
  avancer(vue: Vue, tout = false) {
    const p = this.partie.p;
    const haut = vue.y + vue.demiH + 12;
    const bientot = vue.y + vue.demiH * 1.25 + 2;
    const bas = Math.min(vue.y - vue.demiH * 1.4 - 6, this.partie.brume - 14);
    let avance = tout ? Infinity : 1;
    const peut = (y0: number) => y0 < bientot || (y0 < haut && avance > 0);

    // Jamais ce qui est déjà passé sous l'image : le rebâtir à chaque image empêcherait la suite d'apparaître.
    for (const b of p.blocs)
      if (!this.maisons.has(b) && b.y1 >= bas && peut(b.y0)) {
        this.maisons.set(b, this.batir(b, PLEIN, b));
        avance--;
      }
    const monter = (s: Pile<E>) => {
      while (s.y < s.fin && peut(s.y)) {
        const y1 = s.y + 8 + s.h() * 5;
        const b: Place = { x0: s.x0, x1: s.x1, y0: s.y, y1, q: quartier(s.y), graine: Math.floor(s.h() * 1e9), plat: y1 < s.fin };
        s.y = y1;
        if (y1 < bas) continue;
        s.baties.push(this.batir(b, s.z, null, s.facon));
        avance--;
      }
      while (s.baties.length && s.baties[0].y1 < bas - 4) s.baties.shift()!.maille.liberer();
    };
    for (const s of this.cotes) if (Math.min(Math.abs(s.x0), Math.abs(s.x1)) < vue.demiL * 1.35 + 1) monter(s);
    for (const m of p.maisons)
      if (!this.maisons.has(m) && m.y1 >= bas && peut(m.y0)) {
        const eviter = [...p.savates.filter((s) => s.y > m.y0 - 3 && s.y < m.y1 + 1), ...p.relais.map((r) => ({ x: this.porte(r.y), y: r.y + 0.6 }))];
        this.maisons.set(m, this.batir({ ...m, plat: true }, FOND, null, { eviter, sage: true, s: 0.64 }));
        avance--;
      }
    for (const s of this.lointains) if (Math.abs(s.x0 + s.x1) / 2 < vue.demiL * 1.5 + 4) monter(s);
    for (const [k, m] of this.maisons)
      if (m.y1 < bas) {
        m.maille.liberer();
        this.maisons.delete(k);
      }
  }

  /** Où est la porte d'une terrasse : au milieu de la maison qui est derrière. */
  porte(y: number) {
    const m = this.partie.p.maisons.find((q) => y + 0.2 >= q.y0 && y < q.y1);
    const t = this.partie.p.plats.find((q) => q.genre === "terrasse" && Math.abs(q.y - y) < 0.1);
    return m && t ? Math.max(t.x - t.w / 2 + 1.6, Math.min(t.x + t.w / 2 - 1.6, (m.x0 + m.x1) / 2)) : 0;
  }

  /** Combien de murs solides sont dans l'image sans être dessinés : toujours 0. */
  trous(vue: Vue) {
    const bas = vue.y - vue.demiH;
    const haut = vue.y + vue.demiH;
    const blocs = this.partie.p.blocs.filter((b) => b.y1 > bas && b.y0 < haut && !this.maisons.has(b)).length;
    // Les deux murs du couloir : la première rangée de chaque côté, sans jour entre le bas et le haut de l'image.
    const murs = this.cotes.filter((s) => s.z > 0 && !(s.baties.length && s.baties[0].y0 <= Math.max(bas, -16) && s.y >= haut)).length;
    return blocs + murs;
  }

  /** Tout démolir : une nouvelle partie commence. */
  raser() {
    for (const m of this.maisons.values()) m.maille.liberer();
    for (const s of [...this.cotes, ...this.lointains]) for (const m of s.baties) m.maille.liberer();
    this.maisons.clear();
  }
}

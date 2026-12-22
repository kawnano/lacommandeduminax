/**
 * Les neuf vies (docs/design/neuf-vies/) : le parcours. Une montée sans fin, différente à chaque partie, faite de petites
 * figures enchaînées, toujours possibles à monter. Sans navigateur : les tests font monter le pilote dedans.
 * Unité : le mètre. Le couloir va de -DEMI à DEMI ; y monte.
 */

export const R = {
  // Le couloir, et le corps du Chat
  DEMI: 5,
  L: 0.62,
  H: 1.5,
  course: 9,
  accel: 105,
  accelAir: 74,
  frein: 120,
  freinAir: 26,
  g: 56,
  gChute: 74,
  saut: 19.25,
  coupe: 0.45,
  chuteMax: 26,
  // Les murs : tenir, glisser, puis bondir en face tout seul
  griffe: 2.2,
  tient: 0.6,
  insiste: 0.4,
  murX: 10.8,
  murY: 17.75,
  bond: 0.21,
  murCoyote: 0.18,
  murAvance: 0.22,
  // Le store renvoie très haut, la corde à linge un peu
  store: 26.9,
  corde: 20.75,
  // On pardonne : un saut un peu tard ou un peu tôt, un pied un peu trop bas ou un peu à côté
  /** Une dalle fragile tient ce temps-là sous ses pattes. */
  craque: 0.45,
  coyote: 0.1,
  avance: 0.13,
  rattrape: 0.32,
  bord: 0.3,
  // L'élan : resauter presque en touchant une prise plus haute le fait monter d'un cran ; il court et saute alors de mieux en mieux.
  elanMax: 5,
  elanRythme: 0.17,
  elanPerd: 0.5,
  elanCourse: 0.03,
  elanSaut: 0.028,
  // La brume : sa vitesse au départ et par mètre monté, l'avance qu'on peut prendre, et son recul après une vie perdue
  brume0: 0.6,
  brumeMonte: 0.018,
  brumeMax: 3.4,
  brumeEcart: 12,
  recul: 9,
  // Les sardines à attraper sans tomber pour regagner une vie
  sardines: 20,
  vies: 3,
};
export const QUARTIERS = [
  { y: 0, nom: "La ville basse" },
  { y: 60, nom: "Les tuiles" },
  { y: 130, nom: "Les clochers" },
  { y: 210, nom: "Au-dessus des nuages" },
];
/** Le quartier à cette hauteur : 0 à 3. */
export const quartier = (y: number) => {
  let k = 0;
  while (k < QUARTIERS.length - 1 && y >= QUARTIERS[k + 1].y - 0.5) k++;
  return k;
};

/** Un tirage au hasard qui redonne la même suite pour la même graine. */
export const alea = (g: number) => () => {
  g |= 0;
  g = (g + 0x6d2b79f5) | 0;
  let t = Math.imul(g ^ (g >>> 15), 1 | g);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export type Genre = "balcon" | "tuile" | "planche" | "store" | "corde" | "fragile" | "panier" | "cheminee" | "terrasse" | "toit";

/** Une prise : x au milieu, y au-dessus, w de large. */
export type Plat = {
  genre: Genre;
  x: number;
  y: number;
  w: number;
  /** Sa place dans la montée, et celle qui la suit. */
  rang: number;
  vers: number;
  graine: number;
  t: number;
  /** Elle plie sous les pieds : l'enfoncement et sa vitesse, le décalage en hauteur, la vitesse de côté. */
  sag: number;
  vs: number;
  dy: number;
  vx: number;
  /** Une dalle fragile : le temps depuis qu'elle craque (0 : intacte), et sa vitesse de chute. */
  tombe: number;
  vChute: number;
  /** Le panier qui va et vient. */
  ampleur: number;
  phase: number;
  /** La cheminée : où sort la fumée, et jusqu'où elle porte. */
  fx: number;
  fh: number;
  /** Le toit d'un bâtiment plein : de quel côté est le passage entre les deux murs. */
  puits: number;
  /** La terrasse d'un nouveau quartier : son numéro. */
  relais?: number;
};
/** Un bâtiment plein : on grimpe entre lui et le mur du côté c. */
export type Bloc = { x0: number; x1: number; y0: number; y1: number; graine: number; q: number; c: number };
export type Maison = { x0: number; x1: number; y0: number; y1: number; graine: number; q: number };
export type Sardine = { x: number; y: number; prise?: number };
/** Le voisin derrière sa fenêtre : il dort, s'allume, lance sa savate. */
export type Voisin = { x: number; y: number; qui: number; etat: "dort" | "allume" | "lance" | "fini"; t: number; reste: number; braise: number };

type Figure = "escalier" | "store" | "linge" | "fragiles" | "panier" | "fumee" | "puits";
type Options = { w?: number; ecart?: number; poissons?: boolean };

/** Les figures de chaque quartier (en double : plus fréquentes). */
const FIGURES: Figure[][] = [
  ["escalier", "escalier", "store", "linge", "fragiles", "puits"],
  ["escalier", "fumee", "store", "fragiles", "puits", "linge", "fumee"],
  ["escalier", "fumee", "store", "fragiles", "puits", "panier", "panier"],
  ["escalier", "fumee", "store", "fragiles", "puits", "panier", "linge"],
];

export class Parcours {
  plats: Plat[] = [];
  blocs: Bloc[] = [];
  sardines: Sardine[] = [];
  savates: Voisin[] = [];
  /** Les maisons du fond : un décor, on ne s'y pose pas. */
  maisons: Maison[] = [];
  relais: { y: number; n: number }[] = [];
  private h: () => number;
  /** La dernière prise posée : son milieu, sa hauteur, sa largeur, et le côté où l'on va. */
  private x = 0;
  private y = 0;
  private w = 10;
  private sens = 1;
  private rang = 0;
  private yMaison = -14;
  private derniere: Figure | "" = "";
  private ySavate = 18;
  private relaisSuivant = 60;
  private nRelais = 0;
  constructor(readonly graine: number) {
    this.h = alea(graine);
    this.prolongerMaisons(20);
    this.ajouter("terrasse", 0, 0, 10);
    this.prolonger(40);
  }
  private r(a: number, b: number) {
    return a + this.h() * (b - a);
  }
  /** Les maisons du fond : elles se superposent, avec des trous par où l'on voit le ciel. */
  private prolongerMaisons(y: number) {
    while (this.yMaison < y) {
      const h = this.r(8.5, 13),
        large = this.r(5.6, 8.4),
        g = this.h() < 0.5;
      const x0 = g ? -5 : 5 - large,
        x1 = g ? -5 + large : 5;
      this.maisons.push({ y0: this.yMaison, y1: this.yMaison + h, x0, x1, graine: Math.floor(this.h() * 1e9), q: quartier(this.yMaison) });
      this.yMaison += h;
    }
  }
  /** La part de la largeur w qui a une maison derrière elle. */
  private surMur(x: number, y: number, w: number) {
    const m = this.maisons.find((q) => y >= q.y0 && y < q.y1);
    return !m ? 0 : Math.max(0, Math.min(x + w / 2, m.x1) - Math.max(x - w / 2, m.x0)) / w;
  }
  private ajouter(genre: Genre, x: number, y: number, w: number, o: Partial<Plat> = {}) {
    const rang = this.rang++;
    const p: Plat = {
      ...{ genre, x, y, w, rang, vers: rang + 1, graine: Math.floor(this.h() * 1000), t: 0, sag: 0, vs: 0, dy: 0, vx: 0 },
      ...{ tombe: 0, vChute: 0, ampleur: 0, phase: 0, fx: 0, fh: 0, puits: 0 },
      ...o,
    };
    this.plats.push(p);
    return p;
  }
  /** Une marche de plus : à dy au-dessus, décalée, toujours atteignable. */
  private marche(genre: Genre, dy: number, o: Options = {}) {
    const d = Math.min(1, this.y / 170),
      w = o.w ?? this.r(2.7 - d, 3.6 - d * 1.4),
      ecart = o.ecart ?? this.r(0.2, 1.5 + d * 1.3);
    let x = 0;
    for (let k = 0; k < 2; k++) {
      x = this.x + this.sens * (this.w / 2 + ecart + w / 2);
      if (this.w > 6) x = this.sens * this.r(1.2, 3);
      if (Math.abs(x) + w / 2 <= R.DEMI) break;
      this.sens *= -1;
    }
    x = Math.max(-R.DEMI + w / 2, Math.min(R.DEMI - w / 2, x));
    if (this.h() < 0.3) this.sens *= -1;
    this.prolongerMaisons(this.y + dy + 16);
    if (genre === "balcon") genre = this.surMur(x, this.y + dy, w) < 0.55 ? "planche" : this.h() < [0.25, 0.6, 0.4, 0.4][quartier(this.y)] ? "tuile" : "balcon";
    const y = this.y + dy,
      avant = { x: this.x, y: this.y };
    const p = this.ajouter(genre, x, y, w);
    if (o.poissons !== false && this.h() < 0.5) this.sardines.push({ x: (avant.x + x) / 2, y: (avant.y + y) / 2 + 2.1 });
    this.x = x;
    this.y = y;
    this.w = w;
    return p;
  }
  private dy() {
    const d = Math.min(1, this.y / 170);
    return this.r(1.75 + d * 0.3, 2.35 + d * 0.35);
  }
  private figure(nom: Figure) {
    switch (nom) {
      case "escalier":
        for (let i = 0; i < 3; i++) this.marche("balcon", this.dy());
        break;
      case "store": {
        const s = this.marche("store", this.dy(), { w: 2.6 });
        for (let i = 0; i < 3; i++) this.sardines.push({ x: s.x, y: s.y + 2.4 + i * 1.1 });
        this.marche("balcon", 5.0, { ecart: this.r(0.1, 0.7), poissons: false });
        break;
      }
      case "linge":
        for (let i = 0; i < 2; i++) this.marche("corde", this.dy() + 0.15, { w: this.r(3.4, 4.2), ecart: this.r(-0.6, 0.6) });
        this.marche("balcon", this.dy());
        break;
      case "fragiles":
        for (let i = 0; i < 3; i++) this.marche("fragile", this.dy() - 0.1, { w: 1.9 });
        this.marche("balcon", this.dy());
        break;
      case "panier": {
        const y = this.y + this.dy(),
          w = 2,
          a = 2.3;
        this.prolongerMaisons(y + 16);
        this.ajouter("panier", 0, y, w, { ampleur: a, phase: this.h() * 6 });
        this.sardines.push({ x: 0, y: y + 2 });
        this.x = 0;
        this.y = y;
        this.w = 5.2;
        this.sens = this.h() < 0.5 ? 1 : -1;
        this.marche("balcon", this.dy(), { ecart: -0.6 });
        break;
      }
      case "fumee": {
        const p = this.marche("cheminee", this.dy(), { w: 3.4 });
        p.fx = p.x + (p.x > 0 ? -0.9 : 0.9);
        p.fh = 6.6;
        for (let i = 0; i < 4; i++) this.sardines.push({ x: p.fx, y: p.y + 2.6 + i * 1.1 });
        this.x = p.fx;
        this.w = 1.4;
        this.sens = p.x > 0 ? -1 : 1;
        this.marche("balcon", 6.1, { ecart: 0.15, poissons: false });
        break;
      }
      case "puits": {
        const c = this.x > 0 ? 1 : -1,
          y = this.y + this.dy(),
          xb = c * (R.DEMI - 1.25);
        this.prolongerMaisons(y + 22);
        this.ajouter("balcon", xb, y, 2.5);
        const h = this.r(5.2, 7),
          bl = { x0: c > 0 ? -1.4 : 2.5 - R.DEMI, x1: c > 0 ? R.DEMI - 2.5 : 1.4, y0: y + 2.7, y1: y + 2.7 + h, graine: Math.floor(this.h() * 1e6), q: quartier(y), c };
        this.blocs.push(bl);
        for (let i = 0; i < 3; i++) this.sardines.push({ x: xb, y: y + 3.4 + i * 1.7 });
        this.ajouter("toit", (bl.x0 + bl.x1) / 2, bl.y1, bl.x1 - bl.x0, { puits: c });
        this.x = (bl.x0 + bl.x1) / 2;
        this.y = bl.y1;
        this.w = bl.x1 - bl.x0;
        this.sens = -c;
        break;
      }
    }
  }
  /** Construire la suite, jusqu'à cette hauteur. */
  prolonger(jusqua: number) {
    while (this.y < jusqua) {
      if (this.y > this.relaisSuivant - 12) {
        // Un quartier de passé : une grande terrasse, on souffle.
        while (this.relaisSuivant - this.y > 2.6) this.marche("balcon", Math.min(this.dy(), this.relaisSuivant - this.y - 1.6));
        const c = this.x > 0 ? 1 : -1,
          w = 7.4;
        this.y = this.relaisSuivant;
        this.prolongerMaisons(this.y + 18);
        this.ajouter("terrasse", -c * (R.DEMI - w / 2), this.y, w, { relais: this.nRelais });
        this.relais.push({ y: this.y, n: this.nRelais });
        this.nRelais++;
        this.x = -c * (R.DEMI - w / 2);
        this.w = w;
        this.sens = -c;
        this.relaisSuivant += this.nRelais === 1 ? 70 : 80;
        continue;
      }
      const q = quartier(this.y),
        choix = FIGURES[q];
      let nom: Figure = this.y < 4 ? "escalier" : this.y < 11 ? "linge" : this.y < 17 ? "store" : choix[Math.floor(this.h() * choix.length)];
      if (nom === this.derniere && nom !== "escalier") nom = "escalier";
      const y0 = this.y;
      this.figure(nom);
      this.derniere = nom;
      // Quelqu'un dort derrière cette fenêtre : la lumière s'allume, une savate part.
      if (nom === "escalier" && y0 > this.ySavate) {
        const m = this.maisons.find((k) => y0 + 1.6 >= k.y0 + 0.6 && y0 + 1.6 < k.y1 - 2.4);
        if (m) {
          const libre = [-3.6, -2.4, -1, 0.4, 1.6, 2.8, 3.6]
            .filter((x) => x - 1 > m.x0 && x + 1 < m.x1)
            .map((x) => [x, Math.min(...this.plats.filter((p) => p.y > y0 - 0.6 && p.y < y0 + 4).map((p) => Math.max(0, Math.abs(p.x - x) - p.w / 2)))])
            .sort((a, b) => b[1] - a[1])[0];
          if (libre && libre[1] > 0.55) {
            this.savates.push({ x: libre[0], y: y0 + 1.1, qui: Math.floor(this.h() * 4), etat: "dort", t: 0, reste: 2, braise: 0 });
            this.ySavate = y0 + this.r(16, 26) * (1 - 0.35 * Math.min(1, y0 / 170));
          }
        }
      }
    }
  }
  /** Ce qui est passé dessous ne sert plus. */
  oublier(y: number) {
    const dessus = (p: { y: number }) => p.y > y;
    this.plats = this.plats.filter(dessus);
    this.sardines = this.sardines.filter(dessus);
    this.savates = this.savates.filter(dessus);
    this.blocs = this.blocs.filter((b) => b.y1 > y);
    this.maisons = this.maisons.filter((m) => m.y1 > y);
  }
}

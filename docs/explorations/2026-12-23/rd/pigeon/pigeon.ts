/**
 * Le pigeon : un personnage en pièces rigides (corps, cou, tête, paupières, ailes…) modelées avec les briques du site, et son squelette.
 * Il regarde vers +z, les pattes à y = 0, et fait environ 2 unités de haut, casquette comprise : la taille d'une figurine.
 * La même liste de pièces sert dans la scène (moteur du site) et par-dessus la page (calque.ts).
 */
import { Maille, melange, type Couleur, type P3 } from "@/components/jeux/ville3d/briques";
import { echelle, mul, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { borne, doux, lisse } from "../commun/kit";

export const PARTIES = ["corps", "cou", "tete", "bec", "casquette", "paupiere", "sourcil", "aileG", "aileD", "queue", "patteG", "patteD", "rouleau"] as const;
export type Partie = (typeof PARTIES)[number];

const GRIS = "#7686bd";
const CLAIR = "#a9b4dc";
const FONCE = "#55608f";
const NUIT = "#2f3560";
const CORAIL = "#f0694a";
const ORANGE = "#f4a04a";
const MARINE = "#27418c";

export const tourX = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};

/** Un œuf couché le long de z : `arriere` dit comme il s'affine derrière, `peau` le peint point par point. */
function oeuf(m: Maille, [x, y, z]: P3, [rx, ry, rz]: P3, arriere: number, nu: number, nv: number, peau: (nx: number, ny: number, nz: number, p: P3) => Couleur) {
  const forme = (u: number, v: number): P3 => {
    const a = -Math.PI * 2 * u;
    const b = Math.PI * (0.015 + 0.97 * v);
    const k = Math.sin(b) * (1 - arriere * Math.max(0, -Math.cos(b)) ** 1.6);
    return [x + rx * k * Math.cos(a), y + ry * k * Math.sin(a), z + rz * Math.cos(b)];
  };
  m.nappe(forme, nu, nv, (u, v) => {
    const a = -Math.PI * 2 * u;
    const b = Math.PI * v;
    return peau(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b), forme(u, v));
  });
}

/** Une plume : un galet plat, long vers -z, dont le bout est plus sombre. */
function plume(m: Maille, [x, y, z]: P3, [large, haut]: [number, number], corps: Couleur, bout: Couleur, { rx = 0, ry = 0, rz = 0 }) {
  m.poser(x, y, z, { rx, ry, rz }, () => {
    oeuf(m, [0, 0, -haut / 2], [0.028, large / 2, haut / 2], -0.1, 12, 10, (_x, _y, nz) => melange(corps, bout, lisse((-nz - 0.05) * 2.2)));
  });
}

/** La couleur du corps selon l'endroit : ventre clair, dos sombre. La même partout, pour que les volumes se fondent. */
const pelage = (y: number, z: number) => melange(melange(GRIS, FONCE, borne(-z * 0.5 - 0.1 + (y - 0.8) * 0.3)), CLAIR, lisse((0.9 - y) / 0.5));

function corps() {
  const m = new Maille().peindre(GRIS, { brille: 0.22 });
  m.poser(0, 0.8, -0.04, { rx: -0.36 }, () => {
    oeuf(m, [0, 0, 0], [0.6, 0.55, 0.78], 0.42, 40, 30, (_x, _y, _z, [, y, z]) => pelage(0.8 + y * 0.936 + z * 0.352, -0.04 - y * 0.352 + z * 0.936));
  });
  // Le jabot : un poitrail gonflé, de patron, qui prend la couleur du col.
  m.peindre(CLAIR, { brille: 0.4 });
  oeuf(m, [0, 0.8, 0.23], [0.52, 0.47, 0.42], 0, 36, 24, (_x, _y, _z, [, y, z]) => melange(pelage(y, z), "#7d74bd", lisse((y - 0.86) * 3.2)));
  // Les cuisses
  m.peindre("#9aa6d2", { brille: 0.15 });
  for (const c of [-1, 1]) m.boule(c * 0.25, 0.44, 0.02, 0.19, 0.2, 0.22, 16);
  return m;
}

function cou() {
  const m = new Maille().peindre("#4f9a92", { brille: 0.8 });
  // Le col qui change de couleur : vert canard devant, violet derrière, comme une veste de soirée.
  const profil = (v: number) => 0.53 - 0.25 * lisse(v * 1.1) + 0.045 * Math.sin(v * Math.PI);
  m.nappe(
    (u, v) => {
      const a = -Math.PI * 2 * u;
      const r = profil(v) * (1 + 0.03 * Math.sin(u * Math.PI * 2 * 11) * (1 - v) ** 2);
      return [Math.cos(a) * r, 0.92 + v * 0.5 + 0.02 * Math.sin(u * Math.PI * 2 * 11) * (1 - v), 0.17 + v * 0.16 + Math.sin(a) * r * 0.94];
    },
    54,
    14,
    (u, v) => melange(melange("#a06ac8", "#2f9d8b", lisse(v * 1.7 - 0.25 + 0.12 * Math.sin(u * Math.PI * 22))), "#6f78a8", lisse(v * 5 - 4.2)),
  );
  return m;
}

/** La tête, autour de son centre. */
function tete() {
  const m = new Maille().peindre("#7382b8", { brille: 0.3 });
  oeuf(m, [0, 0, 0], [0.36, 0.35, 0.36], 0, 36, 24, (_x, ny, nz) => melange("#7382b8", "#94a0cf", lisse(nz * 0.5 - ny * 0.6)));
  // Le bec du haut, un peu crochu, et sa cire blanche
  m.peindre(ORANGE, { brille: 0.6 });
  m.tube([[0, -0.03, 0.3], [0, -0.035, 0.42], [0, -0.055, 0.52], [0, -0.1, 0.6], [0, -0.155, 0.625]], (u) => 0.105 * (1 - u) ** 0.55 + 0.012, 14);
  m.peindre("#fff3e6", { brille: 0.4 });
  for (const c of [-1, 1]) m.boule(c * 0.05, 0.045, 0.375, 0.062, 0.055, 0.075, 14);
  // Les yeux : ronds, orange, avec une vraie pupille
  for (const c of [-1, 1])
    m.poser(c * 0.225, 0.075, 0.225, { ry: c * 0.62 }, () => {
      m.peindre("#fff8ec", { brille: 0.8 }).boule(0, 0, 0, 0.132, 0.132, 0.1, 20);
      m.peindre("#f58a1f", { brille: 0.8 }).boule(0, 0, 0.035, 0.1, 0.1, 0.075, 18);
      m.peindre("#17131f", { brille: 1 }).boule(0, 0, 0.065, 0.066, 0.066, 0.055, 16);
      m.peindre("#ffffff", { brille: 1, braise: 0.35 }).boule(-0.03, 0.035, 0.115, 0.018, 0.018, 0.01, 8);
    });
  return m;
}

function becBas() {
  return new Maille().peindre("#d97f33", { brille: 0.5 }).tube([[0, 0, 0], [0, -0.012, 0.1], [0, -0.025, 0.2], [0, -0.03, 0.25]], (u) => 0.075 * (1 - u) ** 0.6 + 0.01, 12).peindre("#b8414a").boule(0, 0.025, 0.09, 0.035, 0.016, 0.09, 10);
}

/** La casquette de facteur, posée sur la tête et penchée. */
function casquette() {
  const m = new Maille();
  m.peindre(MARINE, { brille: 0.18 });
  m.tour(0, 0, 0, [[0.29, -0.02], [0.3, 0.1], [0.315, 0.14], [0.4, 0.2], [0.405, 0.235], [0.375, 0.262], [0.2, 0.285], [0.001, 0.29]], 36);
  m.peindre("#d8392b", { brille: 0.35 }).tour(0, 0, 0, [[0.3, 0.015], [0.316, 0.02], [0.318, 0.075], [0.303, 0.08]], 36);
  m.peindre("#f0b93a", { brille: 0.8 }).tour(0, 0, 0, [[0.398, 0.196], [0.412, 0.205], [0.41, 0.217], [0.398, 0.222]], 36);
  // La visière, vernie, qui descend sur les yeux
  m.peindre("#15172b", { brille: 0.5 });
  m.nappe(
    (u, v) => {
      const a = Math.PI * (0.14 + 0.72 * u);
      const r = 0.285 + 0.2 * v * Math.sin(Math.PI * u) ** 0.55;
      return [Math.cos(a) * r, 0.01 - 0.085 * v * Math.sin(Math.PI * u), Math.sin(a) * r];
    },
    28,
    6,
  );
  m.nappe(
    (u, v) => {
      const a = Math.PI * (0.86 - 0.72 * u);
      const r = 0.285 + 0.2 * v * Math.sin(Math.PI * u) ** 0.55;
      return [Math.cos(a) * r, -0.015 - 0.085 * v * Math.sin(Math.PI * u), Math.sin(a) * r];
    },
    28,
    6,
  );
  // L'écusson : une enveloppe dorée
  m.poser(0, 0.125, 0.335, { rx: 0.35 }, () => {
    m.peindre("#ffcf4d", { brille: 0.9 }).boite(0, 0, 0, 0.1, 0.066, 0.02, 0.018, "z-");
    m.peindre("#a86f12", { brille: 0.4 }).tube([[-0.085, 0.052, 0.022], [0, -0.012, 0.03], [0.085, 0.052, 0.022]], 0.009, 6);
  });
  return m;
}

/** Une paupière : une coque qui tourne autour de l'œil. À plat, elle cache la moitié haute. */
function paupiere() {
  const m = new Maille().peindre("#5f6ca3", { brille: 0.25 });
  m.nappe(
    (u, v) => {
      const a = -Math.PI * 2 * u;
      const b = (Math.PI / 2) * (0.02 + 0.98 * v);
      return [0.15 * Math.sin(b) * Math.cos(a), 0.15 * Math.cos(b), 0.15 * Math.sin(b) * Math.sin(a)];
    },
    24,
    8,
  );
  // Le bord de la paupière, plus sombre : c'est lui qui fait l'air las
  m.peindre(NUIT, { brille: 0.3 }).tube(Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * 6.2832) * 0.148, 0, Math.sin((i / 24) * 6.2832) * 0.148]), 0.012, 6);
  return m;
}

const sourcil = () => new Maille().peindre(NUIT, { brille: 0.15 }).tube([[-0.1, -0.012, -0.03], [-0.04, 0.016, 0], [0.04, 0.016, 0], [0.1, -0.012, -0.03]], (u) => 0.018 + 0.022 * Math.sin(Math.PI * u), 8);

/** Une aile repliée, autour de l'épaule ; `c` : le côté (1 : vers +x). */
function aile(c: number) {
  const m = new Maille().peindre(GRIS, { brille: 0.22 });
  m.poser(0, 0, 0, { rx: -0.3 }, () => {
    oeuf(m, [c * 0.02, -0.12, -0.24], [0.11, 0.29, 0.44], 0.25, 28, 20, (_x, ny, nz) => melange("#8f9ccb", GRIS, lisse(0.5 - nz + ny * 0.3)));
    // Les grandes plumes, puis deux rangs plus courts, chacun avec sa barre sombre
    const rang = (n: number, z: number, x: number, long: number, large: number, corps: Couleur, bout: Couleur) => {
      for (let i = 0; i < n; i++) {
        const k = n > 1 ? i / (n - 1) : 0;
        plume(m, [c * (x - 0.02 * k), 0.06 - 0.32 * k, z + 0.05 * Math.sin(k * Math.PI)], [large, long * (1 - 0.18 * k)], corps, bout, { rx: -0.1 + 0.2 * k, ry: c * -0.1, rz: c * -0.06 });
      }
    };
    rang(4, -0.36, 0.06, 0.72, 0.17, FONCE, NUIT);
    rang(4, -0.16, 0.095, 0.44, 0.18, "#7684b6", NUIT);
    rang(4, 0.03, 0.12, 0.36, 0.18, "#8d9bcb", "#3d4678");
  });
  return m;
}

function queue() {
  const m = new Maille().peindre(FONCE, { brille: 0.2 });
  for (const i of [0, -1, 1, -2, 2]) plume(m, [i * 0.05, 0.02 - Math.abs(i) * 0.022, 0.1], [0.24, 0.66 - Math.abs(i) * 0.05], "#6472a6", NUIT, { rx: 0.12, ry: i * -0.15, rz: Math.PI / 2 - i * 0.12 });
  return m;
}

function patte() {
  const m = new Maille().peindre(CORAIL, { brille: 0.45 });
  m.tube([[0, 0, 0], [0, -0.18, -0.02], [0, -0.36, 0.0]], (u) => 0.062 - 0.012 * u, 10);
  m.boule(0, -0.36, 0.01, 0.07, 0.052, 0.075, 12);
  for (const a of [-0.55, 0, 0.55]) {
    const s = Math.sin(a);
    const c = Math.cos(a);
    m.peindre(CORAIL, { brille: 0.45 }).tube([[0, -0.36, 0], [s * 0.13, -0.366, c * 0.13], [s * 0.25, -0.385, c * 0.25]], (u) => 0.05 - 0.012 * u, 9).boule(s * 0.25, -0.385, c * 0.25, 0.039, 0.034, 0.039, 10);
    m.peindre("#4b3040", { brille: 0.7 }).boule(s * 0.29, -0.39, c * 0.29, 0.02, 0.018, 0.028, 8);
  }
  m.peindre(CORAIL, { brille: 0.45 }).tube([[0, -0.36, 0], [0, -0.385, -0.15]], (u) => 0.045 - 0.015 * u, 9).boule(0, -0.385, -0.15, 0.031, 0.03, 0.031, 8);
  return m;
}

/** Le message roulé, avec son ruban, attaché à une patte. */
function rouleau() {
  const m = new Maille().peindre("#fff4d6", { brille: 0.15 });
  m.tour(0, 0, 0, [[0.03, -0.235], [0.1, -0.235], [0.105, -0.22], [0.105, 0.22], [0.1, 0.235], [0.03, 0.235]], 22);
  // La spirale du papier, aux deux bouts
  for (const y of [-0.237, 0.237]) m.peindre("#c9a86a", { brille: 0.1 }).tube(Array.from({ length: 26 }, (_, i) => [Math.cos(i * 0.5) * (0.025 + i * 0.0028), y, Math.sin(i * 0.5) * (0.025 + i * 0.0028)]), 0.007, 5);
  m.peindre("#d8392b", { brille: 0.4 }).tour(0, 0, 0, [[0.104, -0.04], [0.114, -0.034], [0.114, 0.034], [0.104, 0.04]], 22);
  for (const c of [-1, 1]) m.poser(0, 0.01, 0.12, { rz: c * 0.35 }, () => m.boule(c * 0.075, 0, 0.012, 0.075, 0.045, 0.028, 12)).poser(0, -0.01, 0.12, { rz: c * 0.5 }, () => m.boite(c * 0.02, -0.08, 0, 0.022, 0.075, 0.012, 0.01, ""));
  m.boule(0, 0, 0.13, 0.03, 0.032, 0.026, 10);
  return m;
}

export const modelerPigeon = (): Record<Partie, Maille> => ({ corps: corps(), cou: cou(), tete: tete(), bec: becBas(), casquette: casquette(), paupiere: paupiere(), sourcil: sourcil(), aileG: aile(1), aileD: aile(-1), queue: queue(), patteG: patte(), patteD: patte(), rouleau: rouleau() });

/* ------------------------------------------------------------------ Les humeurs */
type Mine = {
  /** Paupières : 0 mi-closes, 1 fermées, -1 grandes ouvertes ; la deuxième pour l'œil d'un clin. */
  paupiere: number;
  paupiere2?: number;
  /** Sourcils : 1 fâchés, -1 étonnés. */
  sourcil: number;
  gonfle: number;
  /** La tête : tournée, baissée, penchée. */
  tourne?: number;
  baisse?: number;
  penche?: number;
  bec?: number;
  /** Ailes : 0 repliées, 1 ouvertes. */
  ailes?: number;
};
export const MINES = {
  blase: { paupiere: 0.05, sourcil: 0.1, gonfle: 0.2 },
  vexe: { paupiere: 0.22, sourcil: 1, gonfle: 0.75, baisse: -0.06 },
  fier: { paupiere: 0.5, sourcil: -0.15, gonfle: 1, baisse: -0.22 },
  moqueur: { paupiere: -0.25, paupiere2: 0.55, sourcil: 0.35, gonfle: 0.4, penche: 0.24, bec: 0.25 },
  curieux: { paupiere: -0.7, sourcil: -0.6, gonfle: 0, penche: -0.3 },
  panique: { paupiere: -1, sourcil: -1, gonfle: 0.1, bec: 0.85, ailes: 0.9 },
  coupable: { paupiere: 0.1, sourcil: -0.8, gonfle: -0.2, tourne: 0.6, baisse: 0.08 },
  dort: { paupiere: 1, sourcil: 0, gonfle: 0.5, baisse: 0.22 },
} satisfies Record<string, Mine>;
export type NomMine = keyof typeof MINES;

/** Le pigeon qui vit : il marche en avançant la tête par à-coups, regarde ailleurs, cligne, se vexe. */
export class Pigeon {
  x = 0;
  y = 0;
  z = 0;
  e = 1;
  lacet = 0;
  butLacet = 0;
  tangage = 0;
  roulis = 0;
  papier = false;
  /** Sa casquette est tombée. */
  nue = false;
  /** Tenu en l'air : les pattes pendent et pédalent, les ailes battent. */
  tenu = false;
  mine: NomMine = "blase";
  /** Où il regarde, en plus de sa mine : lacet, tangage. */
  regard: [number, number] = [0, 0];
  private v = { paupiere: 0, paupiere2: 0, sourcil: 0, gonfle: 0, tourne: 0, baisse: 0, penche: 0, bec: 0, ailes: 0 };
  private phase = 0;
  private allure = 0;
  private t = Math.random() * 9;
  private clin = 2;
  private coup = 0;
  private tic: [number, number] = [0, 0];
  private prochainTic = 1;
  private saut = 0;
  private parole = 0;
  private but: { x: number; vite: number; fini: () => void } | null = null;
  /** Un collègue qui vole : ailes ouvertes, sans casquette. */
  vole = false;
  /** Prévenu à chaque patte posée. */
  auPas: (() => void) | null = null;
  constructor(private calme = false) {}

  /** Marche jusqu'à `x`, à `vite` tailles de pigeon par seconde. */
  aller(x: number, vite = 0.8) {
    this.but?.fini();
    return new Promise<void>((fini) => (this.but = { x, vite, fini }));
  }
  arreter() {
    this.but?.fini();
    this.but = null;
  }
  get marche() {
    return this.but !== null;
  }
  changerAllure(vite: number) {
    if (this.but) this.but.vite = vite;
  }
  /** Le bec bouge pendant `s` secondes. */
  parler(s: number) {
    this.parole = s;
  }
  /** Un petit sursaut : la casquette saute. */
  sursauter() {
    this.saut = 1;
  }
  avancer(dt: number) {
    this.t += dt;
    if (this.but) {
      const reste = this.but.x - this.x;
      const pas = this.but.vite * this.e * dt;
      if (Math.abs(reste) <= pas) {
        this.x = this.but.x;
        const { fini } = this.but;
        this.but = null;
        fini();
      } else {
        this.x += Math.sign(reste) * pas;
        const avant = Math.floor(this.phase * 2);
        this.phase += (this.but.vite * dt) / 0.62;
        if (Math.floor(this.phase * 2) !== avant) this.auPas?.();
      }
    }
    this.allure = doux(this.allure, this.but ? 1 : 0, dt, 9);
    this.lacet = doux(this.lacet, this.butLacet, dt, 7);
    const m: Mine = MINES[this.mine];
    for (const k of ["sourcil", "gonfle", "tourne", "baisse", "penche", "ailes"] as const) this.v[k] = doux(this.v[k], m[k] ?? 0, dt, 9);
    if (this.vole) this.v.ailes = 1;
    if ((this.clin -= dt) < 0) this.clin = 1.6 + Math.random() * 3.4;
    const ferme = this.clin < 0.13 && this.mine !== "panique" ? 1 : null;
    this.v.paupiere = doux(this.v.paupiere, ferme ?? m.paupiere, dt, ferme ? 40 : 14);
    this.v.paupiere2 = doux(this.v.paupiere2, ferme ?? m.paupiere2 ?? m.paupiere, dt, ferme ? 40 : 14);
    this.parole = Math.max(0, this.parole - dt);
    this.v.bec = doux(this.v.bec, this.parole > 0 ? 0.25 + 0.55 * Math.abs(Math.sin(this.t * 17)) : (m.bec ?? 0), dt, 24);
    // À l'arrêt, la tête change d'avis par à-coups, comme un vrai.
    if ((this.prochainTic -= dt) < 0) {
      this.prochainTic = 0.7 + Math.random() * 1.9;
      this.tic = [(Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.16];
      this.coup = 1;
    }
    this.coup = doux(this.coup, 0, dt, 6);
    this.saut = Math.max(0, this.saut - dt * 2.4);
  }
  /** Où est chaque pièce. */
  pose(): { partie: Partie; M: Matrice }[] {
    const { v, t } = this;
    const a = this.allure;
    const c = this.phase * Math.PI * 2;
    const s = Math.sin(c);
    // La tête reste sur place pendant que le corps avance, puis se jette devant.
    const p = (this.phase * 2) % 1;
    const jet = p < 0.68 ? 0.5 - p / 0.68 : -0.5 + lisse((p - 0.68) / 0.32);
    const respire = this.calme ? 0 : Math.sin(t * 2.1) * 0.012;
    const agite = this.tenu && !this.calme ? 1 : 0;
    const vole = this.vole ? 1.05 + 0.55 * Math.sin(t * (this.calme ? 3 : 11)) : v.ailes * (0.75 + 0.45 * Math.sin(t * (this.calme ? 3 : 26)));
    const base = suite(
      translation(this.x, this.y + this.e * (0.035 * Math.abs(Math.cos(c)) * a + Math.sin(this.saut * Math.PI) * 0.12), this.z),
      tourY(this.lacet + s * 0.09 * a),
      tourZ(this.roulis + s * 0.1 * a + agite * Math.sin(t * 19) * 0.09),
      tourX(this.tangage + agite * Math.sin(t * 15) * 0.06),
      echelle(this.e),
    );
    const g = 1 + v.gonfle * 0.05 + respire;
    const buste = mul(base, suite(translation(0, 0.5, 0), echelle(g, 1 + (g - 1) * 0.8, g), translation(0, -0.5, 0)));
    // Le cou se penche avec la tête : un glissement qui grandit avec la hauteur.
    const dz = jet * 0.24 * a - 0.02 + v.baisse * 0.1 - v.gonfle * 0.03;
    const dy = (0.05 * v.gonfle - 0.025 * Math.abs(jet) * a) + respire * 2 + agite * Math.sin(t * 21) * 0.02 + this.saut * 0.05;
    const glisse = translation(0, 0, 0);
    const pied = 0.92;
    const k = 1 / 0.5;
    glisse[6] = dz * k;
    glisse[14] = -dz * k * pied;
    glisse[5] = 1 + dy * k;
    glisse[13] = -dy * k * pied;
    const lacetTete = v.tourne + this.regard[0] + this.tic[0] * (1 - a) * (this.tenu ? 0.3 : 1);
    const tangageTete = v.baisse + this.regard[1] + this.tic[1] * (1 - a) + 0.12 * a * jet;
    const tete = suite(buste, translation(0, 1.42 + dy, 0.33 + dz), tourY(lacetTete - s * 0.09 * a), tourZ(v.penche - s * 0.1 * a), tourX(tangageTete));
    const liste: { partie: Partie; M: Matrice }[] = [
      { partie: "corps", M: buste },
      { partie: "cou", M: mul(buste, glisse) },
      { partie: "tete", M: tete },
      { partie: "bec", M: suite(tete, translation(0, -0.085, 0.29), tourX(v.bec * 0.62)) },
      { partie: "casquette", M: suite(tete, translation(0.02, 0.215 + 0.32 * Math.sin(this.saut * Math.PI) + agite * 0.05 * Math.abs(Math.sin(t * 13)), -0.045), tourZ(-0.13 + agite * 0.16 * Math.sin(t * 13)), tourX(-0.13)) },
      { partie: "queue", M: suite(buste, translation(0, 0.62, -0.66), tourY(-s * 0.2 * a + Math.sin(t * 1.3) * 0.03), tourX(0.12 - 0.2 * v.gonfle + v.ailes * 0.3)) },
    ];
    for (const d of [-1, 1]) {
      const o = d === 1 ? v.paupiere : v.paupiere2;
      const oeil = suite(tete, translation(d * 0.225, 0.075, 0.225), tourY(d * 0.62));
      liste.push({ partie: "paupiere", M: suite(oeil, tourZ(d * 0.1 * v.sourcil), tourX(o > 0 ? o * 1.05 : o * 0.85)) });
      liste.push({ partie: "sourcil", M: suite(oeil, translation(0, 0.165 - 0.03 * Math.max(0, v.sourcil) - 0.045 * Math.min(0, v.sourcil), 0.075), tourZ(d * 0.42 * v.sourcil), tourX(-0.35)) });
      const jambe = (d === 1 ? s : -s) * a;
      const pedale = agite * Math.sin(t * 17 + d) * 0.75;
      const leve = Math.max(0, d === 1 ? Math.cos(c) : -Math.cos(c)) * a * 0.07;
      const patte = suite(base, translation(d * 0.24, 0.42 + leve, 0.02), tourX(-jambe * 0.52 + pedale + (this.tenu ? 0.35 : 0)));
      liste.push({ partie: d === 1 ? "patteG" : "patteD", M: patte });
      if (d === 1 && this.papier) liste.push({ partie: "rouleau", M: suite(patte, translation(0.14, -0.15, 0.05), tourZ(-0.22), tourY(0.7)) });
      const secoue = d * (vole * 1.5 + v.gonfle * 0.05);
      liste.push({ partie: d === 1 ? "aileG" : "aileD", M: suite(buste, translation(d * 0.5, 1.03, 0.1), tourZ(secoue), tourY(d * -1.15 * v.ailes), tourX(0.1 * v.ailes)) });
    }
    return liste.filter((q) => !((this.vole || this.nue) && q.partie === "casquette") && !(this.vole && q.partie.startsWith("patte")));
  }
}

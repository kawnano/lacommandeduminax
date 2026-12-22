/**
 * Les expressions des figurines : une expression est une petite liste de réglages (sourcils, paupières, regard, bouche…),
 * la même pour toutes les figurines. Sans navigateur : le serveur peut envoyer un nom d'expression, un jeu peut en inventer une.
 * Le dessin est dans src/components/figurines/visage3d.ts, la place des yeux et de la bouche dans src/lib/visages.ts.
 *
 * `creerJeu()` joue les expressions : il passe de l'une à l'autre en douceur, cligne des yeux, regarde ailleurs, parle.
 * Mode d'emploi : docs/design/expressions/LISEZMOI.md.
 */
import { MENTON, type Visage } from "./visages";

/** Un réglage par œil ou par sourcil : [à droite de l'image, à gauche de l'image], ou un seul nombre pour les deux. */
type Paire = number | readonly [number, number];

export type Reglages = {
  /** Sourcils : hauteur du bout intérieur, du bout extérieur, bombé, rapprochement. */
  sourcilDedans?: Paire;
  sourcilDehors?: Paire;
  sourcilArc?: Paire;
  sourcilSerre?: Paire;
  /** Yeux : 1 au repos, 0 fermés, 1,4 écarquillés. */
  ouvert?: Paire;
  /** Paupière du haut (0 à 1) et sa pente (positive : fâché, négative : triste) ; paupière du bas. */
  paupiere?: Paire;
  pente?: Paire;
  paupiereBas?: Paire;
  /** L'œil fermé se courbe : positif, il rit ; négatif, il dort. */
  courbeOeil?: Paire;
  tailleOeil?: number;
  regardX?: number;
  regardY?: number;
  /** Le blanc des yeux qu'on voit quand ils s'écarquillent, et la taille de la pupille dedans. */
  blanc?: number;
  pupille?: number;
  /** Les reflets : des yeux qui brillent. */
  eclat?: number;
  forme?: "oeil" | "coeur" | "etoile" | "croix" | "serre";
  /** Bouche : garder (1) ou non (0) le sourire de la figurine, plus ou moins de courbe, largeur, hauteur ouverte. */
  naturelle?: number;
  courbe?: number;
  largeur?: number;
  bouche?: number;
  /** Part de l'ouverture vers le bas (0,5 : un rond ; 0,9 : un sourire ouvert). */
  versLeBas?: number;
  /** 0,5 rond, 0,2 carré. */
  coins?: number;
  boucheX?: number;
  boucheY?: number;
  biais?: number;
  dents?: number;
  dentsBas?: number;
  langue?: number;
  langueTiree?: number;
  /** La bouche qui tremble. */
  onde?: number;
  joues?: number;
  larmes?: number;
  sueur?: number;
  veine?: number;
  /** Le visage qui change de couleur : 1 rouge de colère, -1 vert de dégoût. */
  teint?: number;
  /** La tête qui bouge avec : gigote (rire), tremble (peur, rage), respire (sommeil). */
  secousse?: number;
};

const NEUTRE = {
  si0: 0, si1: 0, se0: 0, se1: 0, sa0: 0, sa1: 0, sx0: 0, sx1: 0,
  o0: 1, o1: 1, ph0: 0, ph1: 0, pi0: 0, pi1: 0, pb0: 0, pb1: 0, oc0: 0, oc1: 0,
  ot: 1, rx: 0, ry: 0, bl: 0, pu: 1, br: 1,
  mn: 1, mc: 0, ml: 1, ma: 0, mp: 0.8, mq: 0.4, mx: 0, my: 0, mi: 0, md: 0, mb: 0, mg: 0, mt: 0, on: 0,
  jo: 0, la: 0, su: 0, ve: 0, te: 0, se: 0,
};
type Cle = keyof typeof NEUTRE;
/** Tous les réglages d'un visage à un instant, en nombres. */
export type Etat = Record<Cle, number> & { forme: number };
const CLES = Object.keys(NEUTRE) as Cle[];
const FORMES = ["oeil", "coeur", "etoile", "croix", "serre"] as const;
const PAIRES: Record<string, string> = { sourcilDedans: "si", sourcilDehors: "se", sourcilArc: "sa", sourcilSerre: "sx", ouvert: "o", paupiere: "ph", pente: "pi", paupiereBas: "pb", courbeOeil: "oc" };
const SEULS: Record<string, Cle> = {
  tailleOeil: "ot", regardX: "rx", regardY: "ry", blanc: "bl", pupille: "pu", eclat: "br",
  naturelle: "mn", courbe: "mc", largeur: "ml", bouche: "ma", versLeBas: "mp", coins: "mq", boucheX: "mx", boucheY: "my", biais: "mi", dents: "md", dentsBas: "mb", langue: "mg", langueTiree: "mt", onde: "on",
  joues: "jo", larmes: "la", sueur: "su", veine: "ve", teint: "te", secousse: "se",
};

export function etatDe(r: Reglages): Etat {
  const e: Etat = { ...NEUTRE, forme: Math.max(0, FORMES.indexOf(r.forme ?? "oeil")) };
  for (const [nom, v] of Object.entries(r)) {
    if (nom in PAIRES) {
      const [a, b] = typeof v === "number" ? [v, v] : (v as readonly [number, number]);
      e[(PAIRES[nom] + "0") as Cle] = a;
      e[(PAIRES[nom] + "1") as Cle] = b;
    } else if (nom in SEULS) e[SEULS[nom]] = v as number;
  }
  return e;
}

export type Expression = { nom: string; famille: "Joie" | "Tendresse" | "Surprise" | "Tristesse" | "Colère" | "Doute" | "Fatigue" | "Jeu"; r: Reglages };

/** Toutes les expressions toutes faites. Un jeu peut aussi passer ses propres réglages. */
export const EXPRESSIONS = {
  neutre: { nom: "Neutre", famille: "Joie", r: {} },
  sourire: { nom: "Sourire", famille: "Joie", r: { sourcilDedans: 0.012, sourcilDehors: 0.012, sourcilArc: 0.012, naturelle: 0, courbe: 0.072, largeur: 1.2, joues: 0.35, eclat: 1.15 } },
  content: { nom: "Content", famille: "Joie", r: { sourcilDedans: 0.022, sourcilDehors: 0.016, sourcilArc: 0.018, ouvert: 0, courbeOeil: 0.05, naturelle: 0, courbe: 0.05, largeur: 1.15, bouche: 0.075, versLeBas: 0.95, dents: 0.6, langue: 0.7, joues: 0.6 } },
  rire: { nom: "Rire", famille: "Joie", r: { sourcilDedans: 0.035, sourcilDehors: 0.02, sourcilArc: 0.02, ouvert: 0, courbeOeil: 0.06, naturelle: 0, courbe: 0.045, largeur: 1.35, bouche: 0.13, versLeBas: 0.95, coins: 0.42, dents: 0.85, langue: 1, joues: 0.6, secousse: 0.6 } },
  fourire: { nom: "Fou rire", famille: "Joie", r: { sourcilDedans: 0.05, sourcilDehors: 0.005, sourcilArc: 0.015, forme: "serre", naturelle: 0, courbe: 0.045, largeur: 1.45, bouche: 0.155, versLeBas: 0.95, coins: 0.4, dents: 0.9, langue: 1, joues: 0.8, larmes: 1, secousse: 1 } },
  fier: { nom: "Fier", famille: "Joie", r: { sourcilDedans: 0.03, sourcilDehors: 0.035, sourcilArc: 0.022, ouvert: 0, courbeOeil: -0.03, naturelle: 0, courbe: 0.055, largeur: 1.25, boucheY: 0.01 } },
  emerveille: { nom: "Émerveillé", famille: "Joie", r: { sourcilDedans: 0.05, sourcilDehors: 0.035, sourcilArc: 0.03, forme: "etoile", naturelle: 0, courbe: 0.03, largeur: 1.1, bouche: 0.1, versLeBas: 0.85, dents: 0.5, langue: 0.8, joues: 0.5 } },
  victoire: { nom: "Victoire", famille: "Joie", r: { sourcilDedans: 0.03, sourcilDehors: 0.035, sourcilArc: 0.01, ouvert: 1.1, eclat: 1.3, naturelle: 0, courbe: 0.02, largeur: 1.45, bouche: 0.15, versLeBas: 0.8, coins: 0.36, dents: 0.8, dentsBas: 0.45, langue: 0.9, joues: 0.3, secousse: 0.35 } },

  clin: { nom: "Clin d'œil", famille: "Tendresse", r: { sourcilDedans: [-0.012, 0.03], sourcilDehors: [-0.012, 0.03], sourcilArc: [0, 0.02], ouvert: [0, 1.05], courbeOeil: [0.045, 0], naturelle: 0, courbe: 0.055, largeur: 1.2, biais: 0.02, bouche: 0.03, versLeBas: 0.9, dents: 0.9, joues: 0.35 } },
  amoureux: { nom: "Amoureux", famille: "Tendresse", r: { sourcilDedans: 0.045, sourcilDehors: 0.015, sourcilArc: 0.02, forme: "coeur", naturelle: 0, courbe: 0.055, largeur: 1.1, bouche: 0.06, versLeBas: 0.95, dents: 0.5, langue: 0.8, joues: 0.9 } },
  bisou: { nom: "Bisou", famille: "Tendresse", r: { sourcilDedans: 0.025, sourcilDehors: 0.015, sourcilArc: 0.02, ouvert: [0, 1], courbeOeil: [0.04, 0], naturelle: 0, courbe: 0, largeur: 0.2, bouche: 0.034, versLeBas: 0.5, boucheY: 0.02, joues: 0.8 } },
  attendri: { nom: "Attendri", famille: "Tendresse", r: { sourcilDedans: 0.055, sourcilDehors: -0.01, ouvert: 1.12, tailleOeil: 1.08, eclat: 1.75, naturelle: 0, courbe: 0.035, largeur: 0.8, joues: 0.6 } },
  gene: { nom: "Gêné", famille: "Tendresse", r: { sourcilDedans: 0.045, sourcilDehors: -0.012, regardX: 0.8, regardY: -0.4, naturelle: 0, courbe: 0.012, largeur: 1.05, onde: 0.35, bouche: 0.03, versLeBas: 0.6, coins: 0.25, dents: 1, joues: 1, sueur: 1 } },
  langue: { nom: "Tire la langue", famille: "Tendresse", r: { sourcilDedans: [0.03, -0.005], sourcilDehors: [0.03, -0.01], sourcilArc: 0.015, ouvert: [1.05, 0], courbeOeil: [0, 0.045], naturelle: 0, courbe: 0.045, largeur: 1.15, bouche: 0.055, versLeBas: 0.95, langueTiree: 1, joues: 0.4 } },

  surpris: { nom: "Surpris", famille: "Surprise", r: { sourcilDedans: 0.055, sourcilDehors: 0.045, sourcilArc: 0.025, ouvert: 1.25, tailleOeil: 1.05, naturelle: 0, courbe: 0, largeur: 0.38, bouche: 0.09, versLeBas: 0.6 } },
  choque: { nom: "Choqué", famille: "Surprise", r: { sourcilDedans: 0.07, sourcilDehors: 0.055, sourcilArc: 0.03, ouvert: 1.2, blanc: 1, pupille: 0.42, naturelle: 0, courbe: -0.01, largeur: 0.62, bouche: 0.17, versLeBas: 0.75, langue: 0.7 } },
  peur: { nom: "Peur", famille: "Surprise", r: { sourcilDedans: 0.075, sourcilDehors: 0.005, sourcilSerre: 0.015, ouvert: 1.12, blanc: 0.95, pupille: 0.32, naturelle: 0, courbe: -0.02, largeur: 1.15, bouche: 0.06, versLeBas: 0.5, coins: 0.22, dents: 0.85, dentsBas: 0.85, onde: 0.8, sueur: 1, teint: -0.25, secousse: -0.5 } },
  waouh: { nom: "Waouh", famille: "Surprise", r: { sourcilDedans: 0.06, sourcilDehors: 0.05, sourcilArc: 0.03, ouvert: 1.18, tailleOeil: 1.15, eclat: 1.7, naturelle: 0, courbe: 0.02, largeur: 0.8, bouche: 0.12, versLeBas: 0.85, dents: 0.5, langue: 0.9, joues: 0.4 } },

  triste: { nom: "Triste", famille: "Tristesse", r: { sourcilDedans: 0.05, sourcilDehors: -0.022, sourcilSerre: 0.01, paupiere: 0.22, pente: -0.45, regardY: -0.5, naturelle: 0, courbe: -0.04, largeur: 0.85, boucheY: 0.02 } },
  larmes: { nom: "En larmes", famille: "Tristesse", r: { sourcilDedans: 0.065, sourcilDehors: -0.03, sourcilSerre: 0.015, ouvert: 0, courbeOeil: 0.03, naturelle: 0, courbe: -0.045, largeur: 1.25, bouche: 0.11, versLeBas: 0.4, dents: 0.45, langue: 0.9, onde: 0.35, larmes: 2, joues: 0.5, secousse: 0.35 } },
  emu: { nom: "Ému", famille: "Tristesse", r: { sourcilDedans: 0.06, sourcilDehors: -0.015, ouvert: 1.12, eclat: 1.9, tailleOeil: 1.06, naturelle: 0, courbe: -0.022, largeur: 0.75, onde: 0.45, larmes: 0.8, joues: 0.35 } },
  decu: { nom: "Déçu", famille: "Tristesse", r: { sourcilDedans: 0.025, sourcilDehors: -0.015, paupiere: 0.42, pente: -0.15, regardX: -0.5, regardY: -0.7, naturelle: 0, courbe: -0.025, largeur: 0.9, biais: -0.012, boucheY: 0.015 } },

  colere: { nom: "En colère", famille: "Colère", r: { sourcilDedans: -0.045, sourcilDehors: 0.03, sourcilSerre: 0.03, paupiere: 0.24, pente: 0.6, naturelle: 0, courbe: -0.035, largeur: 0.95, boucheY: 0.015, teint: 0.3 } },
  rage: { nom: "Rage", famille: "Colère", r: { sourcilDedans: -0.06, sourcilDehors: 0.05, sourcilSerre: 0.035, ouvert: 1.05, paupiere: 0.2, pente: 0.75, blanc: 0.9, pupille: 0.36, naturelle: 0, courbe: -0.02, largeur: 1.35, bouche: 0.1, versLeBas: 0.55, coins: 0.2, dents: 0.95, dentsBas: 0.95, teint: 0.9, veine: 1, secousse: -0.8 } },
  crie: { nom: "Crie", famille: "Colère", r: { sourcilDedans: -0.05, sourcilDehors: 0.04, sourcilSerre: 0.03, forme: "serre", naturelle: 0, courbe: -0.015, largeur: 1.3, bouche: 0.19, versLeBas: 0.7, coins: 0.4, dents: 0.6, dentsBas: 0.35, langue: 1, teint: 0.5, veine: 0.6, secousse: -0.4 } },
  boude: { nom: "Boude", famille: "Colère", r: { sourcilDedans: -0.03, sourcilDehors: 0.01, sourcilSerre: 0.02, paupiere: 0.3, pente: 0.35, regardX: 0.9, naturelle: 0, courbe: -0.028, largeur: 0.55, boucheX: 0.02, boucheY: 0.02, joues: 0.6 } },
  degoute: { nom: "Dégoûté", famille: "Colère", r: { sourcilDedans: [-0.035, -0.02], sourcilDehors: [0.005, 0.03], sourcilSerre: 0.02, ouvert: 0.95, paupiere: [0.38, 0.24], pente: 0.3, paupiereBas: 0.26, naturelle: 0, courbe: -0.035, largeur: 1, bouche: 0.03, versLeBas: 0.9, langueTiree: 0.75, biais: 0.012, teint: -0.8 } },

  malicieux: { nom: "Malicieux", famille: "Doute", r: { sourcilDedans: -0.03, sourcilDehors: 0.035, sourcilSerre: 0.012, paupiere: 0.34, pente: 0.35, paupiereBas: 0.12, regardX: 0.6, naturelle: 0, courbe: 0.045, largeur: 1.3, biais: 0.03, bouche: 0.026, versLeBas: 0.9, dents: 1 } },
  sceptique: { nom: "Sceptique", famille: "Doute", r: { sourcilDedans: [-0.025, 0.05], sourcilDehors: [-0.005, 0.06], sourcilArc: [0, 0.03], paupiere: [0.42, 0.12], pente: [0.12, 0], paupiereBas: [0.15, 0], naturelle: 0, courbe: -0.012, largeur: 0.9, biais: 0.018, boucheX: 0.012 } },
  suspicieux: { nom: "Suspicieux", famille: "Doute", r: { sourcilDedans: -0.032, sourcilDehors: 0.005, sourcilSerre: 0.02, paupiere: 0.42, pente: 0.1, paupiereBas: 0.26, regardX: -0.9, naturelle: 0, courbe: -0.008, largeur: 0.75, boucheY: 0.01 } },
  pensif: { nom: "Pensif", famille: "Doute", r: { sourcilDedans: [0.01, 0.04], sourcilDehors: [0.005, 0.045], sourcilArc: [0, 0.02], paupiere: 0.12, regardX: -0.8, regardY: 0.95, naturelle: 0, courbe: -0.006, largeur: 0.55, boucheX: -0.03, boucheY: 0.012 } },
  blase: { nom: "Blasé", famille: "Doute", r: { sourcilDedans: -0.004, sourcilDehors: -0.006, paupiere: 0.52, regardY: -0.1, naturelle: 0, courbe: 0, largeur: 0.95, boucheY: 0.015 } },
  inquiet: { nom: "Inquiet", famille: "Doute", r: { sourcilDedans: 0.055, sourcilDehors: -0.012, sourcilSerre: 0.012, ouvert: 1.06, regardX: 0.5, naturelle: 0, courbe: -0.022, largeur: 0.9, onde: 0.5, sueur: 0.8 } },

  fatigue: { nom: "Fatigué", famille: "Fatigue", r: { sourcilDedans: 0.012, sourcilDehors: -0.022, paupiere: 0.6, pente: -0.12, paupiereBas: 0.08, regardY: -0.5, naturelle: 0, courbe: -0.012, largeur: 0.8, bouche: 0.012 } },
  baille: { nom: "Bâille", famille: "Fatigue", r: { sourcilDedans: 0.05, sourcilDehors: 0.02, sourcilArc: 0.02, ouvert: 0, courbeOeil: 0.02, naturelle: 0, courbe: 0, largeur: 0.6, bouche: 0.17, versLeBas: 0.7, langue: 0.9, larmes: 0.5 } },
  dort: { nom: "Dort", famille: "Fatigue", r: { sourcilDedans: 0.012, sourcilDehors: -0.008, ouvert: 0, courbeOeil: -0.035, naturelle: 0, courbe: 0.004, largeur: 0.3, bouche: 0.026, versLeBas: 0.6, secousse: 0.12 } },
  ko: { nom: "K.-O.", famille: "Fatigue", r: { sourcilDedans: 0.03, sourcilDehors: -0.02, forme: "croix", naturelle: 0, courbe: -0.012, largeur: 1, onde: 0.7, bouche: 0.022, versLeBas: 0.85, langueTiree: 0.7 } },

  concentre: { nom: "Concentré", famille: "Jeu", r: { sourcilDedans: -0.035, sourcilDehors: 0.015, sourcilSerre: 0.025, paupiere: 0.26, pente: 0.25, paupiereBas: 0.12, naturelle: 0, courbe: 0.004, largeur: 0.7, boucheX: 0.02, langueTiree: 0.32, bouche: 0.012 } },
  effort: { nom: "Effort", famille: "Jeu", r: { sourcilDedans: -0.04, sourcilDehors: 0.01, sourcilSerre: 0.03, forme: "serre", naturelle: 0, courbe: -0.01, largeur: 1.2, bouche: 0.062, versLeBas: 0.5, coins: 0.2, dents: 1, dentsBas: 1, teint: 0.45, sueur: 1, secousse: -0.6 } },
  siffle: { nom: "Siffle", famille: "Jeu", r: { sourcilDedans: 0.035, sourcilDehors: 0.035, sourcilArc: 0.022, regardX: -0.9, regardY: 0.6, naturelle: 0, courbe: 0, largeur: 0.17, bouche: 0.026, versLeBas: 0.5, boucheX: -0.012, boucheY: 0.022, joues: 0.4 } },
  defi: { nom: "Défi", famille: "Jeu", r: { sourcilDedans: [-0.04, -0.012], sourcilDehors: [0.02, 0.055], sourcilArc: [0, 0.015], sourcilSerre: 0.015, paupiere: [0.32, 0.16], pente: 0.4, naturelle: 0, courbe: 0.035, largeur: 1.1, biais: 0.03 } },
} as const satisfies Record<string, Expression>;

export type NomExpression = keyof typeof EXPRESSIONS;
export const NOMS_EXPRESSIONS = Object.keys(EXPRESSIONS) as NomExpression[];

const borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lisse = (x: number) => x * x * (3 - 2 * x);
/** Un nombre au hasard entre 0 et 1, toujours le même pour le même `n` : deux écrans clignent des yeux ensemble. */
const hasard = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Combien de nombres décrivent un visage prêt à dessiner (15 paquets de 4). */
export const TAILLE_TRAITS = 60;

/** Pose un état sur le visage d'une figurine : les nombres que lit le dessin (voir TRAITS dans visage3d.ts). */
export function traits(v: Visage, e: Etat, temps = 0, sortie = new Float32Array(TAILLE_TRAITS)): Float32Array {
  const X = sortie;
  const [x1, y1, x2, y2, r1, r2] = v.sourcil;
  const [ox, oy, oz, ok] = v.oeil;
  const unique = x1 === 0; // un seul sourcil (l'Ours) : ses deux moitiés restent attachées
  const pousse = v.sourcilDiscret ? borne((Math.abs(e.si0) + Math.abs(e.si1) + Math.abs(e.se0) + Math.abs(e.se1)) * 14, 0, 1) : 1;
  const dedans = unique ? (e.si0 + e.si1) / 2 : 0;
  for (const i of [0, 1] as const) {
    const k = i ? "1" : "0";
    X[i * 4] = unique ? 0 : Math.max(0.03, x1 - e[`sx${k}`]);
    X[i * 4 + 1] = y1 + (unique ? dedans : e[`si${k}`]);
    X[i * 4 + 2] = x2 - e[`sx${k}`] * 0.5;
    X[i * 4 + 3] = y2 + e[`se${k}`];
    X[8 + i] = e[`sa${k}`] + (unique ? 0.02 : 0.002);

    // L'œil : un ovale qui s'aplatit en trait quand il se ferme, et grandit en blanc quand il s'écarquille.
    const o = Math.max(0, e[`o${k}`]);
    const ferme = 1 - lisse(borne(o / 0.45, 0, 1));
    const iris = v.iris;
    const blanc = iris ? 1 : e.bl;
    const bx = (iris ? iris[0] : 0.052 * (1 + 0.62 * e.bl)) * ok * e.ot;
    const by = (iris ? iris[1] * (1 + 0.3 * e.bl) : 0.07 * (1 + 0.42 * e.bl)) * ok * e.ot;
    const rx = bx + (Math.max(bx, 0.076 * ok) - bx) * ferme;
    const ry = Math.max(0.0165 * ok, by * Math.min(o, 1.4));
    const cote = i ? -1 : 1;
    const glisse = blanc > 0.02 && !v.ecran ? 0 : 0.02;
    X[12 + i * 4] = cote * ox + e.rx * glisse;
    X[13 + i * 4] = oy + e.ry * glisse * 0.8;
    X[14 + i * 4] = rx;
    X[15 + i * 4] = ry;
    const lourde = (v.paupiere?.[0] ?? 0) * (0.45 + 0.55 * e.mn) * borne(1 - (o - 1) * 8, 0, 1);
    const ph = Math.max(e[`ph${k}`], lourde) * (1 - ferme);
    const pb = e[`pb${k}`] * (1 - ferme);
    X[20 + i * 4] = e[`oc${k}`] * ferme * ok;
    X[21 + i * 4] = ph > 0.004 ? ry * (1 - 2 * ph) : 9;
    X[22 + i * 4] = e[`pi${k}`] + (v.paupiere?.[1] ?? 0) * e.mn;
    X[23 + i * 4] = pb > 0.004 ? -ry * (1 - 2 * pb) : -9;
  }
  X[10] = r1 * pousse;
  X[11] = r2 * pousse;
  X[28] = oz + 0.012 * e.bl;
  X[29] = 0.038 * ok;
  X[30] = e.br * ok;
  X[31] = v.iris ? 1 : e.bl;
  // La pupille, seulement utile quand on voit le blanc.
  const pu = 1 + (e.pu - 1) * borne(e.bl * 1.2, 0, 1);
  X[32] = v.iris ? v.iris[2] * (0.45 + 0.55 * pu) : 0.052 * ok * (e.bl < 0.02 ? 9 : 1 + (e.pu * 1.35 - 1) * e.bl);
  X[33] = v.iris ? v.iris[3] * (0.45 + 0.55 * pu) : 0.07 * ok * (e.bl < 0.02 ? 9 : 1 + (e.pu - 1) * e.bl);
  X[34] = e.rx * 0.034;
  X[35] = e.forme || (v.ecran && e.o0 > 0.9 && e.o1 > 0.9 && e.ot === 1 && e.mn > 0.5 ? 4 : 0);

  const [cx, cy, w, creux] = v.bouche;
  const ampleur = v.ampleur ?? 1;
  const ouvert = borne(e.ma / 0.03, 0, 1);
  const joue = 1 - e.mn;
  const ep = v.bouche[4] + (Math.max(v.bouche[4], 0.0135) - v.bouche[4]) * borne(joue, 0, 1); // un trait trop fin s'épaissit pour jouer
  const cache = v.boucheDiscrete ? borne(joue * 1.4, 0, 1) : 1;
  X[36] = cx + e.mx;
  X[37] = cy + e.my + (joue * (creux > 0 ? 0.35 * creux : v.ecran ? creux : -0.025) - Math.min(0, e.mc) * (v.lapin ? -0.4 : 0.4));
  X[38] = w * (1 + (ampleur - 1) * joue) * e.ml * cache;
  X[39] = creux * e.mn + e.mc;
  X[40] = e.ma + (v.dents ?? 0) * e.mn;
  // Une grande bouche s'arrête au menton : elle s'ouvre un peu moins, puis remonte.
  X[41] = v.dents ? e.mn + e.mp * joue : v.lapin ? Math.max(0.85, e.mp) : e.mp; // avec des dents de lapin, la bouche ne s'ouvre que vers le bas
  const place = X[37] - (v.menton ?? MENTON) - ep;
  const descend = X[40] * X[41];
  if (joue > 0.01 && descend > place) {
    const k = Math.max(0.72, Math.max(0, place) / descend);
    X[40] *= k;
    X[37] += Math.max(0, descend * k - place);
  }
  X[42] = e.mq;
  X[43] = cache < 0.05 ? -1 : ep * (1 - 0.35 * ouvert * joue) * cache;
  X[44] = e.mi;
  X[45] = v.dents ? Math.max(e.md, 2 * e.mn) : e.md;
  X[46] = e.mb;
  X[47] = e.mg;
  X[48] = e.mt;
  X[49] = e.jo;
  X[50] = e.la;
  X[51] = e.su;
  X[52] = e.ve;
  X[53] = temps;
  X[54] = e.on;
  X[55] = e.te * (v.teint ?? 1);
  // Ce que la peau doit suivre : combien on s'éloigne du repos, et combien les joues poussent.
  X[56] = joue;
  X[57] = e.jo;
  return X;
}

export type Jeu = ReturnType<typeof creerJeu>;

/**
 * Fait vivre un visage. `jouer("surpris")` passe à une expression (et y reste, ou revient après `duree` ms) ;
 * `parler(ms)` fait bouger la bouche ; `regarder(x, y)` tourne les yeux, de -1 à 1. À chaque image, `traits(visage, t)`.
 * `calme` (mouvements réduits) : les expressions changent d'un coup, sans clignement ni tremblement.
 */
export function creerJeu({ graine = 1, calme = false }: { graine?: number; calme?: boolean } = {}) {
  let de = etatDe({});
  let vers = etatDe({});
  let fond = vers;
  let depart = 0;
  let duree = 1;
  let retour = 0;
  let parle = 0;
  let regardX = 0;
  let regardY = 0;
  let nom: NomExpression | null = "neutre";
  const courant = etatDe({});
  const sortie = new Float32Array(TAILLE_TRAITS);

  /** L'état mêlé, à l'instant t : il dépasse un peu puis se pose, comme un jouet à ressort. */
  function meler(t: number) {
    const x = calme ? 1 : borne((t - depart) / duree, 0, 1);
    const k = x >= 1 ? 1 : 1 - (1 - x) ** 3 * Math.cos(x * 4.2);
    for (const c of CLES) courant[c] = de[c] + (vers[c] - de[c]) * k;
    courant.forme = x < 0.35 && !calme ? de.forme : vers.forme;
    // Changer de forme (des yeux aux cœurs) : l'œil rapetisse, puis la forme éclot.
    if (de.forme !== vers.forme && x < 1) courant.ot *= x < 0.35 ? 1 - (x / 0.35) * 0.85 : 0.15 + 0.85 * Math.min(1.12, ((x - 0.35) / 0.65) * 1.3);
    return courant;
  }
  function aller(e: Etat, t: number, d: number) {
    de = { ...meler(t) };
    vers = e;
    depart = t;
    duree = Math.max(1, d);
  }

  return {
    get nom() {
      return nom;
    },
    jouer(quoi: NomExpression | Reglages, t: number, { duree: tient = 0, passage = 260 }: { duree?: number; passage?: number } = {}) {
      const e = etatDe(typeof quoi === "string" ? EXPRESSIONS[quoi].r : quoi);
      nom = typeof quoi === "string" ? quoi : null;
      aller(e, t, passage);
      if (tient) retour = t + tient;
      else {
        retour = 0;
        fond = e;
      }
    },
    parler(ms: number, t: number) {
      parle = t + ms;
    },
    regarder(x: number, y: number) {
      regardX = borne(x, -1, 1);
      regardY = borne(y, -1, 1);
    },
    /** La tête bouge avec l'expression : à ajouter à la pose (écrasement, rotation, en radians). */
    secousse(t: number) {
      const s = calme ? 0 : courant.se;
      if (!s) return { ecrase: 0, tourne: 0 };
      return s > 0 ? { ecrase: Math.sin(t * (s < 0.2 ? 0.0021 : 0.021)) * 0.022 * Math.min(1, s * (s < 0.2 ? 5 : 1)), tourne: 0 } : { ecrase: 0, tourne: Math.sin(t * 0.055) * 0.022 * -s };
    },
    traits(v: Visage, t: number): Float32Array {
      if (retour && t > retour) {
        retour = 0;
        aller(fond, t, 420);
      }
      const e = { ...meler(t) };
      e.rx = borne(e.rx + regardX, -1, 1);
      e.ry = borne(e.ry + regardY, -1, 1);
      if (!calme) {
        // Un clignement toutes les 2 à 5 secondes, parfois deux de suite ; de petits coups d'œil entre les deux.
        const pas = 3400;
        const n = Math.floor(t / pas + graine * 0.37);
        const u = (t / pas + graine * 0.37 - n) * pas - 300 - hasard(n + graine) * 2300;
        const cil = (d: number) => (u > d && u < d + 150 ? 1 - Math.abs((u - d - 75) / 75) : 0);
        const c = Math.max(cil(0), hasard(n * 3 + graine) > 0.72 ? cil(240) : 0);
        const f = 1 - lisse(c);
        if (e.o0 > 0.3) e.o0 *= f;
        if (e.o1 > 0.3) e.o1 *= f;
        const m = Math.floor(t / 1300 + graine);
        if (hasard(m * 7 + graine) > 0.62) {
          e.rx += (hasard(m * 5 + graine) - 0.5) * 0.7;
          e.ry += (hasard(m * 11 + graine) - 0.5) * 0.3;
        }
        // Une bouche qui parle : des syllabes, plus ou moins grandes, plus ou moins rondes.
        if (t < parle) {
          const s = t / 150;
          const i = Math.floor(s);
          const a = (0.3 + 0.7 * hasard(i + graine)) * Math.sin(Math.PI * (s - i));
          const fin = borne((parle - t) / 160, 0, 1);
          e.ma = Math.max(e.ma * (0.35 + 0.65 * a), (0.006 + 0.085 * a) * fin);
          e.ml *= 1 - 0.3 * hasard(i * 3 + graine) * fin;
          e.mg = Math.max(e.mg, 0.6 * fin);
          e.md = Math.max(e.md, 0.4 * fin);
        }
        if (e.se > 0.2) e.ma *= 1 + 0.16 * Math.sin(t * 0.021) * Math.min(1, e.se);
      }
      return traits(v, e, calme ? 0.35 : (t / 1000) % 1000, sortie);
    },
  };
}

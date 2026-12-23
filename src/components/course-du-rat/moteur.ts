/**
 * Le moteur de La course du rat : la rue en perspective, les obstacles, le rat et le contrôleur.
 * Avec une carte graphique, tout est en vraie 3D (src/components/jeux/decor3d/ et figurines-articulees.ts) : rue, obstacles,
 * mobilier, et le rat et le contrôleur articulés. Sans carte graphique, tout se dessine sur une toile 2D, les figurines
 * en planches de poses rendues avec le moteur 3D.
 * En 3D seulement (le PO, 22/12) : de temps en temps une plaque ouverte où l'on plonge dans les égouts (obstacles louches,
 * billets qui valent double, un jet d'eau qui te remonte), des bus garés où l'on monte par une rampe, et deux bonus de plus
 * (l'aimant, le pot-de-vin). Les passages se jouent en courant, sans ralentir ; les effets (halos, étincelles, gouttes,
 * passages) se dessinent sur la toile 2D, au-dessus de la 3D. Maquette : docs/design/course-du-rat/egouts/.
 * Règles et réglages : docs/design/course-du-rat/README.md. Le moteur ne connaît ni React ni le serveur :
 * la page lui donne ses éléments et reçoit les changements d'écran et la course finie.
 */
import { actionAppuyee } from "@/components/jeux/touches";
import { jouerEffet, type Effet } from "@/components/son/effets";
import { BRUME, creerRue3D, type Objet3D, type Ombre, type Pose as PoseImmeuble } from "@/components/jeux/decor3d/rue";
import { CONTROLEUR, creerFigurinesArticulees, RAT, type Articulee, type FigurinesArticulees, type Mouvement as MouvementFigurine } from "@/components/jeux/figurines-articulees";
import { hex as hex3d, type Maillage } from "@/components/jeux/decor3d/maillage";
import * as Egout from "@/components/jeux/decor3d/egouts";
import { BUS, LIVREES, RAMPE, TOIT, bus as busMaillage, rampe as rampeMaillage } from "@/components/jeux/decor3d/bus";
import { aimant as aimantMaillage, cote as coteMaillage, potDeVin as potDeVinMaillage } from "@/components/jeux/decor3d/bonus";
import { ECHELLE_PLANCHE, POSES_CONTROLEUR, POSES_RAT, type Poses } from "./poses";
import { imageSite } from "@/lib/images";

/* ---------- Réglages du jeu ---------- */
export const R = {
  vitesseDepart: 10, // couloirs par seconde au départ
  vitesseMax: 24, // atteinte vers 70 s
  rampe: 70, // secondes pour passer de l'une à l'autre
  ecartDepart: 1.2, // secondes entre deux rangées d'obstacles au départ
  ecartMin: 0.62, // à pleine vitesse
  parBillet: 10, // euros par billet
  bonusDuree: 8, // secondes de « Cote x2 »
  aimantDuree: 7, // secondes d'aimant : les billets proches viennent au rat
  egout: 14, // secondes sous terre (la longueur du passage se compte à la vitesse du moment)
  entrePlaques: 32, // secondes de rue au moins entre deux plaques ouvertes
  premierePlaque: 20, // secondes avant la première
  descente: 0.5, // le rat plonge, le trou avale l'écran ; puis il tombe du plafond des égouts
  montee: 0.42, // le jet d'eau l'emporte vers le jour ; puis il jaillit de la plaque
  rattrape: 7, // secondes pendant lesquelles le contrôleur reste sur tes talons après un faux pas
  saut: 0.62, // durée d'un saut (s)
  glisse: 0.62, // durée d'une glissade (s)
  loin: 64, // distance où les objets apparaissent
} as const;

export type Ecran = "menu" | "jeu" | "pause" | "fin";
export type Adversaire = { nom: string; tete: string | null; magot: number };
export type FinDeCourse = { magot: number; billets: number; duree: number; titre: string };
/** Les trois gestes du jeu : sauter les factures, glisser sous le péage, changer de couloir devant un guichet ou un fourgon. */
export type GesteCourse = "saut" | "glisse" | "cote";

export type OptionsMoteur = {
  /** La scène : elle contient la toile `canvas[data-jeu]` et le haut de l'écran de jeu (`[data-r=…]`). */
  scene: HTMLElement;
  images: { rat: string; controleur: string; teteControleur: string };
  surEcran: (e: Ecran) => void;
  surFin: (f: FinDeCourse) => void;
  /** À la première course, chaque geste s'affiche juste avant de servir (`surIndice`), puis plus jamais. */
  dejaVuTuto: boolean;
  surTutoVu: () => void;
  /** L'indice de première course à montrer, ou `null` pour le cacher. */
  surIndice?: (g: GesteCourse | null) => void;
  /** À l'accueil, le rat court tout seul : le geste qu'il va faire, pour la légende, ou `null`. */
  surDemo?: (g: GesteCourse | null) => void;
};

export type Moteur = {
  lancer: () => void;
  pause: () => void;
  reprendre: () => void;
  menu: () => void;
  /** Les autres scores, pour « Prochain » et « Tu passes devant ». */
  adversaires: (l: Adversaire[]) => void;
  /** Redessine les légendes (petites toiles `canvas[data-legende]`) de la page, feuille « Comment jouer » comprise. */
  legendes: () => void;
  arreter: () => void;
};

/* Les sons du jeu, pris dans les effets du site : les gestes répétés (couloir, saut) restent muets. */
const SONS: Partial<Record<string, Effet>> = {
  decompte: "compte",
  depart: "cloche",
  billet: "tic",
  bonus: "valider",
  depasse: "revele",
  "faux-pas": "erreur",
  choc: "tampon",
  attrape: "tampon",
  record: "victoire",
  plaque: "couvercle",
  achete: "caisse",
};
const son = (nom: string) => {
  const e = SONS[nom];
  if (e) jouerEffet(e);
};

/* ---------- Petits outils ---------- */
type RGB = [number, number, number];
const hex = (h: string): RGB => {
  h = h.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgb = (a: RGB) => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
const mixe = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const vibrer = (ms: number) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* pas de vibreur */
  }
};
export const enEurosJeu = (n: number) => `${Math.floor(n).toLocaleString("fr-FR")} €`;

type Style = {
  murs: string[];
  boutique: string[];
  vitre: string;
  fenetre: string;
  allume: string;
  route: string;
  trottoir: string;
  bordure: string;
  ligne: string;
  arbre: string[];
  tronc: string;
  lampe: string;
};
const JOUR: Style = { murs: ["#efe3cf", "#ecd6cc", "#d6e0e4", "#f0e2b0", "#dfe3d2", "#e9dccb"], boutique: ["#2f4a5c", "#6b2c2a", "#355c45", "#2b2f33", "#7a5a2c"], vitre: "#4d5d66", fenetre: "#55646c", allume: "#ffe3a1", route: "#8a959b", trottoir: "#d0d7da", bordure: "#b3bdc2", ligne: "#f4f6f6", arbre: ["#5d8a5a", "#6f9c66", "#4e7a4d"], tronc: "#6a5038", lampe: "#2f3d3a" };
const NUIT: Style = { murs: ["#3a3631", "#3b3230", "#2c353a", "#3d3726", "#33372f", "#3a342d"], boutique: ["#1d2c36", "#3a1a19", "#1f3428", "#171a1d", "#43321a"], vitre: "#f2c871", fenetre: "#1a2024", allume: "#f6c56a", route: "#262c30", trottoir: "#3a4246", bordure: "#4c565b", ligne: "#c9cfd1", arbre: ["#2c4a2e", "#355737", "#243f27"], tronc: "#3b2c1f", lampe: "#1d2624" };

type Pt = { X: number; Y: number; s: number; k: number };
type TypeObstacle = "factures" | "peage" | "guichet" | "fourgon" | "bonneteau" | "crypto" | "vendeur" | "machine";
/** Les bonus : la cote x2 (la « carte »), l'aimant, le pot-de-vin. */
type TypeBonus = "carte" | "aimant" | "potdevin";
type TypeObjet = TypeObstacle | TypeBonus | "billet" | "trou" | "rampe" | "bus" | "geyser" | "bouche" | "couvercle";
/** x : le couloir (-1, 0, 1, ou entre deux quand l'aimant tire un billet) ; v : la variante de l'objet (son modèle 3D) ;
 *  vole : depuis quand l'objet s'envole (obstacle acheté par le pot-de-vin, couvercle qui saute). */
type Objet = { type: TypeObjet; x: number; z: number; y?: number; vy?: number; pris?: boolean; touche?: boolean; v?: number; vole?: number };
type Immeuble = { cote: number; z0: number; z1: number; h: number; mur: number; bout: number; store: number; nom: string; allume: number; etages: number; v: number };
type Meuble = { z: number; d: "lampe" | "arbre"; x: number; n?: number };

const TYPES: Record<TypeObstacle, { haut?: number; bas?: number; mur?: boolean; long?: number; fin: string }> = {
  factures: { haut: 0.55, fin: "Dans les factures" },
  peage: { bas: 0.98, fin: "Bloqué au péage" },
  guichet: { mur: true, fin: "Contre le guichet" },
  fourgon: { mur: true, long: 2.6, fin: "Contre le fourgon" },
  // sous terre
  bonneteau: { haut: 0.66, long: 0.6, fin: "Pris au bonneteau" },
  crypto: { bas: 0.98, fin: "Ruiné par la crypto" },
  vendeur: { mur: true, long: 0.5, fin: "Contre le vendeur" },
  machine: { mur: true, long: 0.7, fin: "Contre la machine à sous" },
};
const GESTE: Record<TypeObstacle, GesteCourse> = { factures: "saut", peage: "glisse", guichet: "cote", fourgon: "cote", bonneteau: "saut", crypto: "glisse", vendeur: "cote", machine: "cote" };
const estObstacle = (o: Objet): o is Objet & { type: TypeObstacle } => o.type in TYPES;
const estBonus = (o: Objet) => o.type === "carte" || o.type === "aimant" || o.type === "potdevin";
const longueur = (o: Objet) => (o.type in TYPES ? (TYPES[o.type as TypeObstacle].long ?? 0) : o.type === "bus" ? BUS : o.type === "rampe" ? RAMPE : o.type === "geyser" ? 3 : 0);
/** Les couleurs des bonus, pour leurs halos et leurs étincelles. */
const TEINTE: Record<TypeBonus, string> = { carte: "255,206,84", aimant: "255,90,70", potdevin: "120,230,150" };
const ENSEIGNES = ["BANQUE", "TABAC", "IMPÔTS", "MERCATO", "PRESSING", "CAFÉ", "BOULANGERIE", "CHANGE", "PHARMACIE", "IMPÔTS"];
const CAM_H = 3.2,
  CAM_D = 5,
  PIEDS = 0.8,
  VOIE = 1.3, // écart entre deux couloirs, en unités du monde (les règles comptent en couloirs)
  ROUTE = 2.05, // demi-largeur de la chaussée
  FACADE = 3.0;
const PRES = -CAM_D + 0.35; // plan le plus proche dessiné
const DEPART_LIBRE = 55; // jusqu'à cette distance (5 s environ), rien ne barre le couloir du milieu au départ
const DERRIERE = -1.85; // où court le contrôleur quand il te colle : dans ton couloir, juste sous le rat à l'écran
/** Une carte graphique perdue : tant de secondes d'attente avant de finir la course en aplats. */
const ATTENTE_RETOUR = 4;
const PX = 155.7; // pixels de rendu par unité de figurine

export function demarrerMoteur(o: OptionsMoteur): Moteur {
  const scene = o.scene;
  const el = <T extends HTMLElement>(nom: string) => scene.querySelector<T>(`[data-r="${nom}"]`)!;
  const cv = scene.querySelector<HTMLCanvasElement>("canvas[data-jeu]")!;
  const ctx0 = cv.getContext("2d")!;
  let ctx: CanvasRenderingContext2D = ctx0;
  const reduit = matchMedia("(prefers-reduced-motion: reduce)");
  let vuTuto = o.dejaVuTuto;
  let actif = true;

  const img = { rat: new Image(), ctrl: new Image(), tete: o.images.teteControleur };
  img.rat.src = o.images.rat;
  img.ctrl.src = o.images.controleur;

  /* ---------- Couleurs ---------- */
  let S = JOUR;
  let nuit = false;
  let fond = "#e4e8ea";
  let brumeRGB: RGB = hex(fond);
  function couleurs() {
    const s = getComputedStyle(document.documentElement);
    nuit = s.colorScheme === "dark" || s.getPropertyValue("color-scheme").trim() === "dark";
    fond = s.getPropertyValue("--fond").trim() || "#e4e8ea";
    S = nuit ? NUIT : JOUR;
    brumeRGB = hex(fond);
    figee = false;
    setTimeout(legendes, 0);
  }
  const theme = new MutationObserver(couleurs);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const schema = matchMedia("(prefers-color-scheme: dark)");
  schema.addEventListener("change", couleurs);

  /* ---------- Toile et projection ---------- */
  /** En pause, une seule image, refaite si quelque chose change : le téléphone ne chauffe pas derrière le menu. */
  let figee = false;
  let W = 0,
    H = 0,
    F = 0,
    HZ = 0,
    CX = 0;
  function taille() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth || innerWidth;
    H = cv.clientHeight || innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx0.setTransform(dpr, 0, 0, dpr, 0, 0);
    F = Math.min(H * 0.8, (W * 0.94 * CAM_D) / 4.1);
    HZ = H * PIEDS - (CAM_H * F) / CAM_D;
    CX = W / 2;
    figee = false;
  }
  const observe = new ResizeObserver(taille);
  observe.observe(cv);
  taille();
  couleurs();

  /** La hauteur de la caméra : elle monte avec le rat sur les toits des bus, plonge et remonte avec lui aux passages. */
  let camY = 0,
    camCible = 0,
    camH = CAM_H;
  function P(x: number, y: number, z: number): Pt {
    const D = Math.max(0.2, z + CAM_D);
    const s = F / D;
    return { X: CX + x * s, Y: HZ + (camH - y) * s, s, k: CAM_H / D };
  }
  function quad(pts: Pt[], fill: string) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.X, p.Y) : ctx.moveTo(p.X, p.Y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  // Un rectangle sur un mur parallèle à la rue (x fixe)
  function murRect(x: number, y0: number, y1: number, z0: number, z1: number, fill: string) {
    if (z1 < PRES) return;
    z0 = Math.max(z0, PRES);
    quad([P(x, y0, z0), P(x, y0, z1), P(x, y1, z1), P(x, y1, z0)], fill);
  }
  // Un rectangle face à la caméra (z fixe)
  function faceRect(x0: number, x1: number, y0: number, y1: number, z: number, fill: string) {
    if (z < PRES) return;
    quad([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], fill);
  }
  function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }
  function ombre(c: CanvasRenderingContext2D, X: number, Y: number, s: number, k: number, w: number, a = 0.22) {
    ellipse(c, X, Y, w * s * 0.5, w * s * 0.5 * k, `rgba(10,20,26,${a})`);
  }
  const brume = (z: number) => Math.max(0, Math.min(1, (z - 22) / 46));
  const teinte = (h: string, z: number, t = 0) => rgb(mixe(t ? mixe(hex(h), [0, 0, 0], t) : hex(h), brumeRGB, brume(z)));

  /* ---------- La rue : immeubles générés au fil de la course ---------- */
  const rue: { g: Immeuble[]; d: Immeuble[]; zg: number; zd: number; n: number } = { g: [], d: [], zg: -10, zd: -10, n: 0 };
  let graine = 7;
  const alea = () => {
    graine = (graine * 16807) % 2147483647;
    return graine / 2147483647;
  };
  /* Les immeubles en vraie 3D (src/components/jeux/decor3d/), sur une toile WebGL derrière le jeu. Sans WebGL 2,
     la rue se dessine en aplats comme avant. */
  const toile3d = scene.querySelector<HTMLCanvasElement>("canvas[data-rue3d]");
  // ?rue3d : la 3D même sans carte graphique (captures). Sinon, si elle rame, on revient aux aplats.
  const forcer3d = new URLSearchParams(location.search).has("rue3d");
  const creerRue = () => (toile3d ? creerRue3D(toile3d, { facade: FACADE, voie: VOIE, route: ROUTE, forcer: forcer3d }) : null);
  let rue3d = creerRue();
  if (toile3d && !rue3d) toile3d.hidden = true;
  // le rat et le contrôleur articulés, dans la même toile que la rue ; en attendant leurs modèles, les planches 2D
  let figs: FigurinesArticulees | null = null;
  const corps3d: { rat: Articulee | null; ctrl: Articulee | null } = { rat: null, ctrl: null };
  const finChargement = new AbortController();
  function chargerFigures() {
    corps3d.rat = corps3d.ctrl = null;
    const f = rue3d ? creerFigurinesArticulees(rue3d.gl) : null;
    figs = f;
    if (!f) return;
    f.charger(imageSite("/jeux/course-du-rat/rat.corps"), RAT, finChargement.signal).then((m) => void (f === figs && ((corps3d.rat = m), (figee = false))), () => {});
    f.charger(imageSite("/jeux/course-du-rat/controleur.corps"), CONTROLEUR, finChargement.signal).then((m) => void (f === figs && ((corps3d.ctrl = m), (figee = false))), () => {});
  }
  chargerFigures();
  let mesure = { t: 0, n: 0 };
  /** Depuis combien de temps la carte graphique est perdue. */
  let perdueT = 0;
  function sansRue3d() {
    rue3d?.detruire();
    rue3d = null;
    figs = null;
    corps3d.rat = corps3d.ctrl = null;
    M2 = null;
    if (toile3d) toile3d.hidden = true;
    // sans 3D, ni égouts ni bus : retour dans la rue, avec ce que la 2D sait dessiner
    const en2D = new Set<TypeObjet>(["billet", "carte", "factures", "peage", "guichet", "fourgon"]);
    objets = objets.filter((ob) => en2D.has(ob.type) && !ob.vole);
    monde = "rue";
    passage = geyser = null;
    rat.y = rat.appui = rat.vy = rat.vrille = 0;
    camY = camCible = 0;
    camH = CAM_H;
    parts.length = 0;
  }
  const derniere = { g: -1, d: -1 };
  function immeuble(cote: number, z0: number): Immeuble {
    // une variante au hasard, jamais deux fois de suite la même du même côté
    const k = cote < 0 ? "g" : "d";
    const nv = rue3d?.largeurs.length ?? 1;
    let v = Math.floor(alea() * nv);
    if (v === derniere[k] && nv > 1) v = (v + 1 + Math.floor(alea() * (nv - 1))) % nv;
    derniere[k] = v;
    const long = rue3d ? rue3d.largeurs[v] : 4 + Math.floor(alea() * 3) * 0.9,
      h = 3.8 + Math.floor(alea() * 3) * 1.05;
    const i = rue.n++;
    return { v, cote, z0, z1: z0 + long, h, mur: Math.floor(alea() * 6), bout: Math.floor(alea() * 5), store: alea() < 0.5 ? 0 : 1, nom: ENSEIGNES[i % ENSEIGNES.length], allume: Math.floor(alea() * 997), etages: Math.round((h - 2) / 1.05) };
  }
  function genererRue(dist: number) {
    for (const [cote, k] of [
      [-1, "g"],
      [1, "d"],
    ] as const) {
      const zk = k === "g" ? "zg" : "zd";
      while (rue[zk] < dist + R.loin + 12) {
        const b = immeuble(cote, rue[zk]);
        rue[k].push(b);
        rue[zk] = b.z1 + (alea() < 0.18 ? 1.1 : 0);
      }
      rue[k] = rue[k].filter((b) => b.z1 - dist > PRES - 6);
    }
  }
  function dessinerImmeuble(b: Immeuble, dist: number) {
    const x = b.cote * FACADE,
      z0 = b.z0 - dist,
      z1 = b.z1 - dist,
      zm = (z0 + z1) / 2;
    if (z0 > R.loin + 10) return;
    const mur = S.murs[b.mur];
    // pignon côté caméra (visible quand l'immeuble d'avant est plus bas)
    if (z0 > 1) quad([P(x, 0, z0), P(x + b.cote * 3, 0, z0), P(x + b.cote * 3, b.h, z0), P(x, b.h, z0)], teinte(mur, z0, 0.14));
    murRect(x, 0, b.h, z0, z1, teinte(mur, zm));
    // corniche
    murRect(x, b.h - 0.22, b.h, z0, z1, teinte(mur, zm, 0.16));
    murRect(x - b.cote * 0.08, b.h - 0.3, b.h - 0.22, z0, z1, teinte(mur, zm, 0.3));
    // rez-de-chaussée : la boutique
    const bout = S.boutique[b.bout];
    murRect(x - b.cote * 0.02, 0, 1.85, z0 + 0.15, z1 - 0.15, teinte(bout, zm));
    const v0 = z0 + 0.45,
      v1 = z1 - 1.35;
    murRect(x - b.cote * 0.03, 0.3, 1.5, v0, v1, teinte(S.vitre, zm));
    if (!nuit) murRect(x - b.cote * 0.035, 0.3, 1.5, v0, v0 + (v1 - v0) * 0.18, teinte("#ffffff", zm, 0.25));
    murRect(x - b.cote * 0.03, 0, 1.55, z1 - 1.1, z1 - 0.4, teinte(bout, zm, 0.35));
    // store rayé
    const n = Math.max(4, Math.round((v1 - v0) / 0.45));
    for (let i = 0; i < n; i++) {
      const za = v0 + ((v1 - v0) * i) / n,
        zb = v0 + ((v1 - v0) * (i + 1)) / n;
      if (zb < PRES) continue;
      const c = i % 2 ? (nuit ? "#3d4347" : "#f3f1ea") : b.store ? (nuit ? "#5e2620" : "#b8473a") : nuit ? "#24423a" : "#3f7a66";
      quad([P(x, 1.95, Math.max(za, PRES)), P(x, 1.95, zb), P(x - b.cote * 0.85, 1.5, zb), P(x - b.cote * 0.85, 1.5, Math.max(za, PRES))], teinte(c, zm));
    }
    // étages : fenêtres, balcons
    const nf = Math.max(2, Math.floor((z1 - z0 - 0.4) / 1.25));
    for (let e = 0; e < b.etages; e++) {
      const y = 2.35 + e * 1.05;
      if (y + 0.75 > b.h - 0.3) break;
      for (let f = 0; f < nf; f++) {
        const za = z0 + 0.45 + (f * (z1 - z0 - 0.5)) / nf,
          zb = za + 0.55;
        if (zb < PRES) continue;
        const allume = nuit && (b.allume + e * 7 + f * 13) % 5 < 2;
        murRect(x - b.cote * 0.01, y, y + 0.72, za, zb, teinte(allume ? S.allume : S.fenetre, zm));
        murRect(x - b.cote * 0.02, y - 0.08, y, za - 0.06, zb + 0.06, teinte(mur, zm, 0.22));
        if (e === 0) murRect(x - b.cote * 0.14, y - 0.04, y + 0.25, za - 0.04, zb + 0.04, nuit ? "rgba(10,12,14,.55)" : "rgba(40,46,50,.5)");
      }
    }
    // enseigne en drapeau, face à la rue
    const ze = z0 + 0.35;
    if (ze > PRES && ze < 40) {
      const a = P(x, 2.65, ze),
        c = P(x - b.cote * 0.95, 2.15, ze);
      const x0 = Math.min(a.X, c.X),
        y0 = a.Y,
        w = Math.abs(c.X - a.X),
        hh = c.Y - a.Y;
      ctx.globalAlpha = 1 - brume(ze);
      ctx.fillStyle = b.nom === "IMPÔTS" ? "#1f3a5f" : nuit ? "#2c3437" : "#22292c";
      ctx.fillRect(x0, y0, w, hh);
      ctx.fillStyle = b.nom === "IMPÔTS" ? "#ffffff" : nuit ? "#f3d27f" : "#f6f8f8";
      // Le nom tient dans son panneau, bords compris : on mesure, les lettres de Bungee n'ont pas toutes la même largeur.
      ctx.font = "400 100px Bungee,Geologica,sans-serif";
      const fs = Math.min(hh * 0.5, (w * 86) / ctx.measureText(b.nom).width);
      if (fs > 3) {
        ctx.font = `400 ${fs}px Bungee,Geologica,sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.nom, x0 + w / 2, y0 + hh / 2 + fs * 0.05);
      }
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- Le décor au sol : route, trottoirs ---------- */
  function sol(dist: number) {
    const g = ctx.createLinearGradient(0, 0, 0, HZ);
    g.addColorStop(0, nuit ? "#0e1214" : "#cfd8dd");
    g.addColorStop(1, fond);
    ctx.fillStyle = g;
    if (rue3d) {
      // en 3D, la rue entière est dans la toile WebGL, derrière
      ctx.clearRect(-50, -50, W + 100, H + 100);
      return;
    }
    ctx.fillRect(0, 0, W, H);
    const zl = R.loin + 60;
    // trottoirs
    for (const c of [-1, 1]) {
      const bord = FACADE + 2;
      quad([P(c * ROUTE, 0.12, PRES), P(c * bord, 0.12, PRES), P(c * bord, 0.12, zl), P(c * ROUTE, 0.12, zl)], teinte(S.trottoir, 20));
      for (let i = 0; i < 46; i++) {
        const z = i * 1.6 - (dist % 1.6);
        if (z < PRES || z > R.loin) continue;
        const a = P(c * ROUTE, 0.12, z),
          b = P(c * FACADE, 0.12, z);
        ctx.strokeStyle = teinte(S.bordure, z);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.X, a.Y);
        ctx.lineTo(b.X, b.Y);
        ctx.stroke();
      }
    }
    // route
    quad([P(-ROUTE, 0, PRES), P(ROUTE, 0, PRES), P(ROUTE, 0, zl), P(-ROUTE, 0, zl)], teinte(S.route, 20));
    // bordures (face visible du trottoir)
    for (const c of [-1, 1]) quad([P(c * ROUTE, 0, PRES), P(c * ROUTE, 0.12, PRES), P(c * ROUTE, 0.12, zl), P(c * ROUTE, 0, zl)], teinte(S.bordure, 20));
    // pointillés des couloirs
    for (const x of [-VOIE / 2, VOIE / 2])
      for (let i = 0; i < 30; i++) {
        const z = i * 3 - (dist % 3);
        if (z + 1.3 < PRES || z > R.loin) continue;
        quad([P(x - 0.04, 0, Math.max(z, PRES)), P(x + 0.04, 0, Math.max(z, PRES)), P(x + 0.04, 0, z + 1.3), P(x - 0.04, 0, z + 1.3)], teinte(S.ligne, z));
      }
    // plaques d'égout : le monde du rat (fixes sur la chaussée, chacune dans son couloir)
    for (const pl of plaques(dist)) {
      const z = pl.z;
      if (z < PRES + 0.5) continue;
      const p = P(pl.x, 0, z);
      ellipse(ctx, p.X, p.Y, 0.32 * p.s, 0.32 * p.s * p.k, teinte(nuit ? "#1a1f22" : "#6f7a80", z));
      ctx.strokeStyle = teinte(nuit ? "#33393c" : "#5c666b", z);
      ctx.lineWidth = Math.max(0.5, p.s * 0.02);
      for (let j = -1; j <= 1; j++) {
        ctx.beginPath();
        ctx.moveTo(p.X - 0.22 * p.s, p.Y + j * 0.1 * p.s * p.k);
        ctx.lineTo(p.X + 0.22 * p.s, p.Y + j * 0.1 * p.s * p.k);
        ctx.stroke();
      }
    }
  }
  /** Les plaques d'égout : une tous les 40 du monde, dans un couloir tiré de son numéro (elle ne change jamais de place). */
  function plaques(dist: number) {
    const l: { x: number; z: number }[] = [];
    for (let k = Math.floor((dist - CAM_D) / 40); k * 40 - dist < R.loin; k++) {
      const z = k * 40 + 6 - dist;
      if (z < -CAM_D + 0.5 || z > R.loin) continue;
      l.push({ x: ((((k * 7919) % 3) + 3) % 3 - 1) * VOIE, z });
    }
    return l;
  }
  // Mobilier des trottoirs, dessiné avec le reste par ordre de profondeur
  function mobilier(dist: number): Meuble[] {
    const l: Meuble[] = [];
    const n0 = Math.floor(dist / 9);
    for (let i = 0; i < 12; i++) {
      const z = i * 9 - (dist % 9);
      // peu de mobilier, en quinconce : les trois couloirs restent au centre de tout (numéro du monde : jamais de saut)
      const n = n0 + i;
      // au bord du trottoir, loin des stores et des balcons des façades
      l.push({ z, d: "lampe", x: n % 2 ? 2.3 : -2.3 });
      if (n % 3 === 1) l.push({ z: z + 4.5, d: "arbre", x: n % 2 ? -2.32 : 2.32, n });
    }
    return l.filter((m) => m.z > PRES + 0.3 && m.z < R.loin);
  }
  // Tout près de la caméra, le mobilier s'efface au lieu de barrer le bord de l'écran.
  const proche = (z: number) => Math.min(1, Math.max(0, (z - PRES - 2) / 3));
  function dLampadaire(m: Meuble) {
    const b = P(m.x, 0.12, m.z),
      t = P(m.x, 3.1, m.z);
    ctx.globalAlpha = (1 - brume(m.z)) * proche(m.z);
    ctx.strokeStyle = S.lampe;
    ctx.lineWidth = Math.max(1, b.s * 0.06);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(b.X, b.Y);
    ctx.lineTo(t.X, t.Y);
    ctx.stroke();
    const bras = P(m.x - Math.sign(m.x) * 0.45, 3.1, m.z);
    ctx.beginPath();
    ctx.moveTo(t.X, t.Y);
    ctx.quadraticCurveTo(t.X, t.Y - 0.25 * t.s, bras.X, bras.Y);
    ctx.stroke();
    const r = 0.17 * bras.s;
    if (nuit) {
      const g = ctx.createRadialGradient(bras.X, bras.Y + r, 0, bras.X, bras.Y + r, 1.5 * bras.s);
      g.addColorStop(0, "rgba(255,214,140,.3)");
      g.addColorStop(1, "rgba(255,214,140,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bras.X, bras.Y + r, 1.5 * bras.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = S.lampe;
    ctx.beginPath();
    ctx.moveTo(bras.X - r, bras.Y + r * 0.9);
    ctx.lineTo(bras.X - r * 0.6, bras.Y - r * 0.3);
    ctx.lineTo(bras.X + r * 0.6, bras.Y - r * 0.3);
    ctx.lineTo(bras.X + r, bras.Y + r * 0.9);
    ctx.fill();
    ellipse(ctx, bras.X, bras.Y + r * 0.95, r * 0.9, r * 0.3, nuit ? "#ffd890" : "#fff3cf");
    ctx.globalAlpha = 1;
  }
  function dArbre(m: Meuble) {
    const b = P(m.x, 0.12, m.z),
      t = P(m.x, 2.2, m.z),
      s = t.s;
    ctx.globalAlpha = (1 - brume(m.z)) * proche(m.z);
    ellipse(ctx, b.X, b.Y, 0.45 * b.s, 0.45 * b.s * b.k, nuit ? "#1e2427" : "#a7b1b5");
    ctx.strokeStyle = S.tronc;
    ctx.lineWidth = Math.max(1, b.s * 0.09);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(b.X, b.Y);
    ctx.lineTo(t.X, t.Y);
    ctx.stroke();
    const A = S.arbre;
    for (const [dx, dy, r, c] of [
      [-0.35, 0.1, 0.55, 2],
      [0.38, 0.15, 0.5, 2],
      [0, -0.35, 0.62, 0],
      [-0.2, 0.35, 0.5, 1],
      [0.25, -0.1, 0.5, 1],
      [0, 0.1, 0.45, 0],
    ])
      ellipse(ctx, t.X + dx * s * 0.75, t.Y - (0.45 + dy * 0.75) * s, r * s * 0.75, r * s * 0.7, A[c]);
    ctx.globalAlpha = 1;
  }

  /* ---------- Obstacles ---------- */
  // Une boîte en perspective : on dessine les faces visibles (dessus, côté vers la caméra, arrière)
  function boite(x: number, z: number, w: number, h: number, d: number, cDos: string, cDessus: string, cCote: string) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      z1 = z + d;
    quad([P(x0, h, z), P(x1, h, z), P(x1, h, z1), P(x0, h, z1)], cDessus);
    if (x1 < 0) quad([P(x1, 0, z), P(x1, 0, z1), P(x1, h, z1), P(x1, h, z)], cCote);
    if (x0 > 0) quad([P(x0, 0, z), P(x0, 0, z1), P(x0, h, z1), P(x0, h, z)], cCote);
    quad([P(x0, 0, z), P(x1, 0, z), P(x1, h, z), P(x0, h, z)], cDos);
  }
  function texte(t: string, x: number, y: number, z: number, taille: number, coul: string, police = "Bungee") {
    const p = P(x, y, z);
    const fs = taille * p.s;
    if (fs < 4) return;
    ctx.font = `400 ${fs}px ${police},Geologica,sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = coul;
    ctx.fillText(t, p.X, p.Y);
  }
  /** Les obstacles de la rue en aplats (sans carte graphique, et pour les légendes) ; ceux des égouts n'existent qu'en 3D. */
  const DESSIN: Partial<Record<TypeObstacle, (ob: Objet) => void>> = {
    factures(ob) {
      // pile basse : sauter
      const p = P(ob.x, 0, ob.z);
      ombre(ctx, p.X, p.Y, p.s, p.k, 1.0, 0.25);
      boite(ob.x, ob.z, 0.82, 0.46, 0.62, "#f4f2ec", "#ffffff", "#dcd8cf");
      for (let i = 1; i < 6; i++) {
        const a = P(ob.x - 0.41, i * 0.075, ob.z),
          b = P(ob.x + 0.41, i * 0.075, ob.z);
        ctx.strokeStyle = "rgba(80,80,80,.35)";
        ctx.lineWidth = Math.max(0.5, p.s * 0.006);
        ctx.beginPath();
        ctx.moveTo(a.X, a.Y);
        ctx.lineTo(b.X, b.Y);
        ctx.stroke();
      }
      faceRect(ob.x - 0.41, ob.x + 0.41, 0.17, 0.31, ob.z - 0.001, "#c62a1b");
      texte("À PAYER", ob.x, 0.24, ob.z - 0.002, 0.095, "#ffffff");
      // une facture qui s'envole
      const f = P(ob.x + 0.18, 0.62 + Math.sin(ob.z * 2) * 0.04, ob.z + 0.1);
      ctx.save();
      ctx.translate(f.X, f.Y);
      ctx.rotate(-0.3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-0.13 * f.s, -0.09 * f.s, 0.26 * f.s, 0.18 * f.s);
      ctx.fillStyle = "#c62a1b";
      ctx.fillRect(-0.09 * f.s, -0.03 * f.s, 0.18 * f.s, 0.03 * f.s);
      ctx.restore();
    },
    peage(ob) {
      // barrière : glisser dessous
      const p = P(ob.x, 0, ob.z);
      ombre(ctx, p.X, p.Y, p.s, p.k, 1.0, 0.14);
      for (const dx of [-0.46, 0.46]) {
        boite(ob.x + dx, ob.z, 0.12, 1.55, 0.12, "#2b2f33", "#3b4146", "#24282b");
        for (let i = 0; i < 4; i++) faceRect(ob.x + dx - 0.06, ob.x + dx + 0.06, 0.25 + i * 0.34, 0.42 + i * 0.34, ob.z - 0.001, "#f1c232");
      }
      const n = 8;
      for (let i = 0; i < n; i++) faceRect(ob.x - 0.46 + (i * 0.92) / n, ob.x - 0.46 + ((i + 1) * 0.92) / n, 1.0, 1.16, ob.z - 0.002, i % 2 ? "#ffffff" : "#c62a1b");
      faceRect(ob.x - 0.3, ob.x + 0.3, 1.2, 1.46, ob.z - 0.002, "#1f3a5f");
      texte("PÉAGE", ob.x, 1.33, ob.z - 0.003, 0.11, "#ffffff");
    },
    guichet(ob) {
      // haut : changer de couloir
      const p = P(ob.x, 0, ob.z);
      ombre(ctx, p.X, p.Y, p.s, p.k, 1.15, 0.28);
      boite(ob.x, ob.z, 0.96, 1.8, 0.9, nuit ? "#b9ad94" : "#e8dcc2", nuit ? "#8f8570" : "#d2c5a8", nuit ? "#9c917a" : "#cdbf9f");
      faceRect(ob.x - 0.48, ob.x + 0.48, 1.48, 1.8, ob.z - 0.001, "#1f3a5f");
      texte("IMPÔTS", ob.x, 1.64, ob.z - 0.002, 0.15, "#ffffff");
      faceRect(ob.x - 0.34, ob.x + 0.34, 0.8, 1.32, ob.z - 0.001, nuit ? "#f2c871" : "#4d5d66");
      for (let i = 1; i < 5; i++) faceRect(ob.x - 0.34 + i * 0.136 - 0.008, ob.x - 0.34 + i * 0.136 + 0.008, 0.8, 1.32, ob.z - 0.002, "#2b2f33");
      faceRect(ob.x - 0.4, ob.x + 0.4, 0.74, 0.8, ob.z - 0.002, "#8f8570");
      texte("FERMÉ", ob.x, 0.5, ob.z - 0.002, 0.09, "#1f3a5f", "Geologica");
    },
    fourgon(ob) {
      // haut et long : changer de couloir
      const p = P(ob.x, 0, ob.z);
      ombre(ctx, p.X, p.Y + 0.2 * p.s * p.k, p.s, p.k, 1.2, 0.3);
      boite(ob.x, ob.z + 0.08, 1.0, 1.5, 2.6, "#3d464c", "#4c565c", "#343c41");
      faceRect(ob.x - 0.5, ob.x + 0.5, 0.12, 0.3, ob.z, "#22282b");
      faceRect(ob.x - 0.42, ob.x - 0.03, 0.85, 1.32, ob.z + 0.079, nuit ? "#2a3237" : "#7d8c94");
      faceRect(ob.x + 0.03, ob.x + 0.42, 0.85, 1.32, ob.z + 0.079, nuit ? "#2a3237" : "#7d8c94");
      faceRect(ob.x - 0.006, ob.x + 0.006, 0.3, 1.45, ob.z + 0.078, "#22282b");
      faceRect(ob.x - 0.48, ob.x - 0.4, 0.45, 0.7, ob.z + 0.078, "#c62a1b");
      faceRect(ob.x + 0.4, ob.x + 0.48, 0.45, 0.7, ob.z + 0.078, "#c62a1b");
      faceRect(ob.x - 0.15, ob.x + 0.15, 0.36, 0.48, ob.z + 0.078, "#f4f6f6");
      texte("FISC", ob.x - 0.22, 0.62, ob.z + 0.077, 0.12, "#f1c232");
    },
  };
  function dBillet(c: CanvasRenderingContext2D, X: number, Y: number, s: number, t: number, plat: boolean) {
    const w = 0.5 * s,
      h = 0.27 * s,
      a = plat ? 1 : Math.cos(t * 4),
      ww = Math.max(1.5, Math.abs(a) * w);
    c.save();
    c.translate(X, Y);
    c.fillStyle = a >= 0 ? "#7fb08a" : "#6a9a75";
    c.fillRect(-ww / 2, -h / 2, ww, h);
    if (Math.abs(a) > 0.35) {
      c.strokeStyle = "rgba(20,60,35,.7)";
      c.lineWidth = Math.max(0.6, s * 0.015);
      c.strokeRect(-ww / 2 + h * 0.12, -h * 0.38, ww - h * 0.24, h * 0.76);
      ellipse(c, 0, 0, Math.min(ww, h) * 0.28, h * 0.28, "rgba(230,245,232,.9)");
      c.fillStyle = "rgba(20,60,35,.85)";
      c.font = `400 ${h * 0.34}px Bungee,sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("10", 0, h * 0.02);
    }
    c.restore();
  }
  /** La cote x2 : un ticket doré, « x2 » dessus (le même que le modèle 3D). */
  function dCarte(c: CanvasRenderingContext2D, X: number, Y: number, s: number, t: number, plat: boolean) {
    const w = 0.34 * s,
      h = 0.44 * s,
      a = plat ? 1 : Math.cos(t * 3),
      ww = Math.max(1.5, Math.abs(a) * w);
    c.save();
    c.translate(X, Y);
    c.fillStyle = "#e8b23a";
    c.beginPath();
    c.roundRect(-ww / 2, -h / 2, ww, h, Math.min(ww, h) * 0.18);
    c.fill();
    c.fillStyle = "#c2442e";
    c.beginPath();
    c.roundRect(-ww * 0.4, -h * 0.42, ww * 0.8, h * 0.84, Math.min(ww, h) * 0.12);
    c.fill();
    if (Math.abs(a) > 0.3) {
      c.fillStyle = "#fff4d6";
      c.font = `400 ${h * 0.34}px Bungee,sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.save();
      c.scale(Math.abs(a), 1);
      c.fillText("x2", 0, h * 0.03);
      c.restore();
    }
    c.restore();
  }
  /** L'aimant et le pot-de-vin, pour les légendes de « Comment jouer ». */
  function dAimant(c: CanvasRenderingContext2D, X: number, Y: number, s: number) {
    c.save();
    c.translate(X, Y);
    c.lineWidth = s * 0.12;
    c.strokeStyle = "#d63a2a";
    c.beginPath();
    c.arc(0, 0, s * 0.16, 0, Math.PI);
    c.moveTo(-s * 0.16, 0);
    c.lineTo(-s * 0.16, -s * 0.14);
    c.moveTo(s * 0.16, 0);
    c.lineTo(s * 0.16, -s * 0.14);
    c.stroke();
    c.strokeStyle = "#dfe4e8";
    c.beginPath();
    c.moveTo(-s * 0.16, -s * 0.14);
    c.lineTo(-s * 0.16, -s * 0.24);
    c.moveTo(s * 0.16, -s * 0.14);
    c.lineTo(s * 0.16, -s * 0.24);
    c.stroke();
    c.restore();
  }
  function dPotDeVin(c: CanvasRenderingContext2D, X: number, Y: number, s: number) {
    c.save();
    c.translate(X, Y);
    c.fillStyle = "#7cc48e";
    c.save();
    c.rotate(-0.15);
    c.fillRect(-s * 0.2, -s * 0.28, s * 0.36, s * 0.16);
    c.restore();
    c.fillStyle = "#e0b36a";
    c.fillRect(-s * 0.3, -s * 0.16, s * 0.6, s * 0.36);
    c.strokeStyle = "#b98a4c";
    c.lineWidth = Math.max(1, s * 0.025);
    c.beginPath();
    c.moveTo(-s * 0.3, -s * 0.16);
    c.lineTo(0, s * 0.05);
    c.lineTo(s * 0.3, -s * 0.16);
    c.stroke();
    c.fillStyle = "#d63a2a";
    c.beginPath();
    c.arc(0, s * 0.05, s * 0.06, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  /* ---------- Les figurines ---------- */
  function figurine(im: HTMLImageElement, poses: Poses, nom: string, x: number, y: number, z: number, rot = 0) {
    const m = poses[nom];
    if (!m || !im.complete || !im.naturalWidth) return;
    const p = P(x, y, z),
      k = (p.s * 0.65) / PX,
      e = ECHELLE_PLANCHE;
    ctx.save();
    ctx.translate(p.X, p.Y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(im, m[0] * e, m[1] * e, m[2] * e, m[3] * e, m[4] * k, m[5] * k, m[2] * k, m[3] * k);
    ctx.restore();
  }
  /** appui : la hauteur de ce qui le porte (le sol, une rampe, un toit de bus) ; vrille : sa pirouette en sortant des égouts. */
  const rat = { couloir: 0, avant: 0, x: 0, y: 0, vy: 0, appui: 0, glisse: 0, penche: 0, pas: 0, tombe: 0, recul: false, vrille: 0 };
  const ctrl = { z: -9, x: 0, y: 0, glisse: 0, pas: 0, proche: 0, attrape: false, arret: 0 };
  // Le chemin du rat, pour que le contrôleur le suive pas à pas : il saute, glisse et esquive là où le rat l'a fait.
  const chemin: { t: number; x: number; y: number; glisse: number }[] = [];
  let horloge = 0;
  function dRat() {
    const p = P(rat.x * VOIE, 0, 0);
    const e = Math.max(0.35, 1 - rat.y / 2.2);
    ombre(ctx, p.X, p.Y, p.s, p.k, 0.62 * e, 0.24 * e);
    let pose: string,
      rot = 0;
    const f = Math.floor(rat.pas) % 8;
    if (rat.tombe > 0) {
      pose = "chute";
      rot = Math.min(0.5, rat.tombe * 2) * (rat.x >= 0 ? 1 : -1);
    } else if (rat.glisse > 0) pose = rat.glisse > R.glisse - 0.08 || rat.glisse < 0.08 ? "glisse-0" : "glisse-1";
    else if (rat.y > 0) pose = rat.vy > 1.5 || rat.vy < -1.5 ? "saut-0" : "saut-1";
    else if (rat.penche < -0.12) pose = "gauche";
    else if (rat.penche > 0.12) pose = "droite";
    else pose = (ctrl.z > -3 ? "regard-" : "course-") + f;
    figurine(img.rat, POSES_RAT, pose, rat.x * VOIE, rat.y, 0, rot);
  }
  function dControleur() {
    if (ctrl.z < -CAM_D + 0.6) return;
    const p = P(ctrl.x * VOIE, 0, ctrl.z);
    ombre(ctx, p.X, p.Y, p.s, p.k, 0.6, 0.22);
    figurine(img.ctrl, POSES_CONTROLEUR, "course-" + (Math.floor(ctrl.pas) % 8), ctrl.x * VOIE, ctrl.y, ctrl.z);
  }

  /* ---------- Partie ---------- */
  let etat: Ecran | "decompte" = "menu";
  let t = 0,
    dist = 0,
    vit = 0,
    pts = 0,
    billets = 0,
    bonus = 0,
    prochaine = 0,
    libre = 0,
    finT = 0,
    decompte = 0,
    secousse = 0;
  let objets: Objet[] = [];
  /* Les deux mondes (en 3D) : la rue et les égouts. Le passage se joue en courant ; t compte depuis son début. */
  let monde: "rue" | "egout" = "rue";
  let passage: { vers: "rue" | "egout"; t: number; l: number; trou?: Objet; puits?: number; gerbe?: boolean } | null = null;
  let geyser: Objet | null = null;
  let tRue = 0, // secondes de rue depuis la dernière plaque
    attentePlaque: number = R.premierePlaque,
    sansBus = 0,
    aimant = 0,
    potDeVin = false,
    flash = 0,
    flashC = "255,255,255";
  let finPar: string | null = null;
  let depasses = new Set<string>();
  let autres: Adversaire[] = [];
  const vitesse = () => R.vitesseDepart + (R.vitesseMax - R.vitesseDepart) * Math.min(1, t / R.rampe);
  const ecart = () => Math.max(R.ecartMin, R.ecartDepart - (R.ecartDepart - R.ecartMin) * Math.min(1, t / 60));

  function nouvellePartie() {
    t = 0;
    pts = 0;
    billets = 0;
    bonus = 0;
    objets = [];
    libre = 0;
    finPar = null;
    finT = 0;
    depasses = new Set();
    Object.assign(rat, { couloir: 0, avant: 0, x: 0, y: 0, vy: 0, appui: 0, glisse: 0, penche: 0, tombe: 0, recul: false, vrille: 0 });
    monde = "rue";
    passage = null;
    geyser = null;
    tRue = 0;
    attentePlaque = R.premierePlaque;
    sansBus = 0;
    aimant = 0;
    potDeVin = false;
    flash = 0;
    camY = camCible = 0;
    parts.length = 0;
    Object.assign(ctrl, { z: DERRIERE, x: 0, y: 0, glisse: 0, proche: 1.1, attrape: false }); // il s'annonce, puis laisse voir le rat
    chemin.length = 0;
    for (let z = 26; z < R.loin; z += R.vitesseDepart * R.ecartDepart) rangee(z, z < DEPART_LIBRE);
    prochaine = 4;
    majHud(true);
  }
  /**
   * Une rangée d'obstacles à la distance z ; rend la longueur qu'elle prend en plus d'une rangée simple (une file de bus).
   * `milieu` : le couloir du départ reste libre, le temps de prendre le jeu en main.
   */
  function rangee(z: number, milieu = false): number {
    if (monde === "egout") return rangeeEgout(z);
    if (rue3d && !milieu && !passage) {
      if (tRue > attentePlaque) return rangeePlaque(z);
      if (++sansBus >= 5 && t > 8 && Math.random() < 0.4 && attentePlaque - tRue > 4) return rangeeBus(z);
    }
    const deux = Math.random() < Math.min(0.72, t / 35);
    const rapide = ecart() < 0.85;
    let choix = [-1, 0, 1];
    if (rapide) choix = choix.filter((c) => Math.abs(c - libre) <= 1);
    const nlibre = milieu ? 0 : choix[Math.floor(Math.random() * choix.length)];
    const autresCouloirs = [-1, 0, 1].filter((c) => c !== nlibre);
    const pris = deux ? autresCouloirs : [autresCouloirs[Math.floor(Math.random() * 2)]];
    for (const c of pris) {
      const r = Math.random();
      const type: TypeObstacle = t < 6 ? (r < 0.5 ? "factures" : "guichet") : r < 0.3 ? "factures" : r < 0.55 ? "peage" : r < 0.8 ? "guichet" : "fourgon";
      objets.push({ type, x: c, z, v: Math.floor(Math.random() * 1000) });
    }
    if (deux && Math.random() < Math.min(0.45, t / 80)) objets.push({ type: Math.random() < 0.5 ? "factures" : "peage", x: nlibre, z, v: Math.floor(Math.random() * 1000) });
    if (Math.random() < 0.8) {
      const n = 3 + Math.floor(Math.random() * 4);
      const cl = Math.random() < 0.6 ? nlibre : pris[0];
      const sur = objets.find((ob) => ob.z === z && ob.x === cl);
      for (let i = 0; i < n; i++) {
        const zz = z - 2 - i * 1.6;
        const enlair = sur && sur.type === "factures" && Math.abs(zz - z) < 2.4;
        if (sur && sur.type !== "factures" && zz > z - 1.4) continue;
        objets.push({ type: "billet", x: cl, z: zz, y: enlair ? 1.25 : 0.45 });
      }
    }
    peutEtreUnBonus(z + 4, nlibre);
    libre = nlibre;
    return 0;
  }
  /** Le prochain couloir libre : à côté du précédent quand ça va vite, pour qu'on puisse toujours l'atteindre. */
  function couloirLibre() {
    let choix = [-1, 0, 1];
    if (ecart() < 0.85) choix = choix.filter((c) => Math.abs(c - libre) <= 1);
    return choix[Math.floor(Math.random() * choix.length)];
  }
  /** Un bonus de temps en temps, s'il n'y en a ni d'actif ni en vue. En 3D, trois sortes ; sans, la cote x2 seule. */
  function peutEtreUnBonus(z: number, l: number) {
    if (t < 8 || bonus > 0 || aimant > 0 || potDeVin || objets.some(estBonus) || Math.random() > (rue3d ? 0.09 : 0.07)) return;
    const sortes: TypeBonus[] = rue3d ? ["carte", "aimant", "potdevin"] : ["carte"];
    objets.push({ type: sortes[Math.floor(Math.random() * sortes.length)], x: l, z, y: rue3d ? 0.62 : 0.55 });
  }
  /** Rarement, une plaque ouverte au bout d'une file de billets : on y plonge en passant dessus. */
  function rangeePlaque(z: number) {
    tRue = 0;
    attentePlaque = R.entrePlaques;
    const l = couloirLibre();
    for (const c of [-1, 0, 1]) if (c !== l && Math.random() < 0.7) objets.push({ type: Math.random() < 0.5 ? "factures" : "guichet", x: c, z, v: Math.floor(Math.random() * 1000) });
    for (let k = 0; k < 3; k++) objets.push({ type: "billet", x: l, z: z - 6 + k * 1.6, y: 0.45 });
    objets.push({ type: "trou", x: l, z: z + 1 });
    libre = l;
    return vit * 0.4;
  }
  /** Une rampe de chantier et deux ou trois bus garés à la file : on court sur les toits. Un autre couloir reste libre en bas. */
  function rangeeBus(z: number) {
    sansBus = 0;
    const L = couloirLibre();
    const nb = Math.random() < 0.5 ? 2 : 3;
    objets.push({ type: "rampe", x: L, z });
    let zz = z + RAMPE;
    for (let i = 0; i < nb; i++) {
      objets.push({ type: "bus", x: L, z: zz, v: Math.floor(Math.random() * LIVREES.length) });
      for (let k = 0; k < 4; k++) objets.push({ type: "billet", x: L, z: zz + 1 + k * 1.6, y: TOIT + 0.5 });
      zz += BUS + (i < nb - 1 ? 3 : 0);
    }
    const autres = [-1, 0, 1].filter((c) => c !== L);
    const passe = autres.filter((c) => Math.abs(c - L) === 1)[Math.random() < 0.5 ? 0 : 1] ?? autres[0];
    for (const c of autres)
      if (c !== passe) {
        if (Math.random() < 0.5) objets.push({ type: "bus", x: c, z: z + 5 + Math.random() * 6, v: Math.floor(Math.random() * LIVREES.length) });
        else objets.push({ type: Math.random() < 0.5 ? "factures" : "peage", x: c, z: z + 6 + Math.random() * 8, v: Math.floor(Math.random() * 1000) });
      }
    for (let k = 0; k < 4; k++) objets.push({ type: "billet", x: passe, z: z + 8 + k * 1.6, y: 0.45 });
    libre = L;
    return zz - z;
  }
  /** Sous terre : les obstacles louches, plus de billets (qui valent double), jusqu'au jet d'eau. */
  function rangeeEgout(z: number) {
    if (geyser && z > geyser.z - 14) return 999;
    const deux = Math.random() < Math.min(0.72, 0.3 + t / 60);
    const nlibre = couloirLibre();
    const autresCouloirs = [-1, 0, 1].filter((c) => c !== nlibre);
    const pris = deux ? autresCouloirs : [autresCouloirs[Math.floor(Math.random() * 2)]];
    const SORTES: TypeObstacle[] = ["bonneteau", "crypto", "vendeur", "machine", "bonneteau", "crypto"];
    for (const c of pris) objets.push({ type: SORTES[Math.floor(Math.random() * SORTES.length)], x: c, z, v: Math.floor(Math.random() * 1000) });
    for (let k = 0; k < 6; k++) objets.push({ type: "billet", x: nlibre, z: z - 3 + k * 1.4, y: 0.45 });
    peutEtreUnBonus(z + 5, nlibre);
    libre = nlibre;
    return 0;
  }
  /** La hauteur de ce qui porte le couloir l à la distance z (0 : le sol ; une rampe ; TOIT sur un bus). */
  function appuiSous(l: number, z: number) {
    let h = 0;
    for (const ob of objets) {
      if (ob.x !== l) continue;
      if (ob.type === "bus" && z >= ob.z - 0.05 && z <= ob.z + BUS) h = Math.max(h, TOIT);
      else if (ob.type === "rampe" && z >= ob.z && z <= ob.z + RAMPE) h = Math.max(h, (TOIT * (z - ob.z)) / RAMPE);
    }
    return h;
  }
  /** Un bus à hauteur du rat dans le couloir l : on ne peut pas y entrer de côté. */
  const busA = (l: number, y: number) => objets.some((ob) => ob.type === "bus" && ob.x === l && ob.z < 0.3 && ob.z + BUS > -0.3 && y < TOIT - 0.3);
  /** Pendant le début d'un passage, le rat est mené : il plonge, ou le jet d'eau l'emporte. */
  const mene = () => !!passage && monde !== passage.vers;
  /** On reprend la main une fois retombé dans l'autre monde. */
  const libreDeBouger = () => !passage || (monde === passage.vers && passage.t > (passage.vers === "egout" ? R.descente + 0.35 : R.montee + 0.5));
  function plonger(ob: Objet) {
    passage = { vers: "egout", t: 0, l: ob.x, trou: ob };
    ctrl.proche = 0; // le contrôleur perd ta trace
    son("plaque");
    if (indice) finIndice();
  }
  function changerDeMonde(vers: "rue" | "egout") {
    monde = vers;
    objets = [];
    parts.length = 0;
    rat.glisse = 0;
    rat.appui = 0;
    rat.couloir = rat.avant = Math.round(rat.x);
    libre = rat.couloir;
    camCible = 0;
    if (vers === "egout") {
      // il tombe du plafond, la caméra encore un peu haute
      rat.y = 2.7;
      rat.vy = 0;
      camY = 0.6;
      geyser = { type: "geyser", x: 0, z: vit * R.egout };
      objets.push(geyser);
      if (passage) passage.puits = 0;
    } else {
      // il jaillit de la plaque, le couvercle saute
      rat.y = -0.3;
      rat.vy = 8.5;
      camY = 0.5;
      geyser = null;
      tRue = 0;
      attentePlaque = R.entrePlaques;
      const l = rat.couloir;
      objets.push({ type: "bouche", x: l, z: 0.05 }, { type: "couvercle", x: l, z: 0.5, y: 0.05, vy: 8, vole: 0 });
      gerbe(l * VOIE, 0.1, 0.1, 34, { c: ["150,235,225", "255,255,255", "95,194,180"], v: 2.2, haut: 9, g: 22, vie: 0.9, r: 0.07 });
      son("plaque");
    }
    for (let z = 22; z < R.loin; z += vit * ecart()) z += rangee(z);
    prochaine = 2;
  }
  /** Un bonus attrapé : flash de sa couleur, anneau, étincelles. */
  function activer(ob: Objet) {
    const b = ob.type as TypeBonus;
    if (b === "carte") bonus = R.bonusDuree;
    else if (b === "aimant") aimant = R.aimantDuree;
    else potDeVin = true;
    son("bonus");
    flash = 0.35;
    flashC = TEINTE[b];
    const x = rat.x * VOIE,
      y = rat.y + 0.6;
    part({ x, y, z: 0.3, r: 0.25, vie: 0.5, forme: "anneau", c: TEINTE[b], monde: false });
    part({ x, y, z: 0.3, r: 0.12, vie: 0.35, forme: "anneau", c: "255,255,255", monde: false });
    gerbe(x, y, 0.3, 22, { c: [TEINTE[b], "255,255,255", "255,240,190"], v: 3.4, haut: 3, g: 2, vie: 0.7, r: 0.07, forme: "etoile", monde: false });
  }
  /** Le pot-de-vin achète l'obstacle : il s'envole, et la course continue. */
  function acheter(ob: Objet) {
    potDeVin = false;
    ob.touche = true;
    ob.vole = 0;
    secousse = reduit.matches ? 0 : 0.14;
    flash = 0.3;
    flashC = TEINTE.potdevin;
    vibrer(30);
    son("achete");
    gerbe(ob.x * VOIE, 0.9, Math.max(0.2, ob.z), 18, { c: ["124,196,142", "160,220,170"], v: 3, haut: 6, g: 9, vie: 1.1, r: 0.09, forme: "billet" });
  }

  /* ---------- Les effets : des particules dans le monde, dessinées sur la toile 2D, au-dessus de la 3D ---------- */
  type Part = { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; t: number; vie: number; c: string; r: number; forme: "rond" | "etoile" | "anneau" | "texte" | "billet"; monde: boolean; txt?: string };
  const parts: Part[] = [];
  function part(p: Partial<Part> & { x: number; y: number; z: number }) {
    if (parts.length > 220 || !rue3d) return;
    parts.push({ vx: 0, vy: 0, vz: 0, g: 0, t: 0, vie: 0.6, c: "255,255,255", r: 0.05, forme: "rond", monde: true, ...p });
  }
  function gerbe(x: number, y: number, z: number, n: number, o: { c: string[]; v: number; haut: number; g: number; vie: number; r: number; forme?: Part["forme"]; monde?: boolean }) {
    if (reduit.matches) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2,
        v = o.v * (0.4 + Math.random() * 0.6);
      part({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.6, vy: o.haut * (0.5 + Math.random() * 0.7), g: o.g, vie: o.vie * (0.7 + Math.random() * 0.5), c: o.c[Math.floor(Math.random() * o.c.length)], r: o.r * (0.6 + Math.random() * 0.7), forme: o.forme ?? "rond", monde: o.monde ?? true });
    }
  }
  function majParts(dt: number, recul: number) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t > p.vie) {
        parts.splice(i, 1);
        continue;
      }
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt - (p.monde ? recul : 0);
    }
  }

  type Mouvement = "gauche" | "droite" | "haut" | "bas";
  function geste(g: Mouvement) {
    if (etat !== "jeu" || !libreDeBouger()) return;
    faire(g, false);
    if (indice && indice.g === (g === "haut" ? "saut" : g === "bas" ? "glisse" : "cote")) finIndice();
  }
  /** Le mouvement du rat, au doigt ou au clavier ; la démo de l'accueil le fait sans bruit. */
  function faire(g: Mouvement, muet: boolean) {
    const bruit = (n: string) => !muet && son(n);
    if ((g === "gauche" || g === "droite") && busA(rat.couloir + (g === "gauche" ? -1 : 1), rat.y)) {
      // contre le flanc d'un bus : il rebondit dans son couloir
      secousse = reduit.matches ? 0 : 0.12;
      rat.penche = g === "gauche" ? -1.5 : 1.5;
      return;
    }
    if (g === "gauche" && rat.couloir > -1) {
      rat.avant = rat.couloir;
      rat.couloir--;
      bruit("couloir");
    }
    if (g === "droite" && rat.couloir < 1) {
      rat.avant = rat.couloir;
      rat.couloir++;
      bruit("couloir");
    }
    if (g === "haut" && rat.y <= rat.appui + 0.02) {
      rat.glisse = 0;
      rat.vy = 4 / R.saut;
      bruit("saut");
    }
    if (g === "bas") {
      if (rat.y > rat.appui + 0.02) rat.vy = -14;
      rat.glisse = R.glisse;
      bruit("glisse");
    }
  }
  /** Le rat suit son couloir, retombe de son saut et finit sa glissade. */
  function bougerRat(dt: number) {
    const avant = rat.x;
    rat.x += (rat.couloir - rat.x) * Math.min(1, dt * 16);
    rat.penche = (rat.x - avant) / Math.max(dt, 0.001) / 10;
    if (rat.glisse > 0) rat.glisse -= dt;
    if (mene()) return;
    // ce qui le porte : le sol, une rampe, le toit d'un bus ; il tombe du bout d'un toit
    const sous = monde === "rue" && rue3d ? appuiSous(Math.round(rat.x), 0) : 0;
    const g = (2 * (4 / R.saut)) / R.saut;
    if (rat.y > sous + 0.001 || rat.vy > 0) {
      const vite = rat.vy;
      rat.vy -= g * dt;
      rat.y += rat.vy * dt;
      if (rat.y <= sous) {
        rat.y = sous;
        rat.vy = 0;
        camCible = sous;
        if (etat === "jeu") son("atterrir");
        if (passage && vite < -6) {
          // l'atterrissage après un passage : une gerbe d'eau
          secousse = reduit.matches ? 0 : 0.1;
          const eau = monde === "egout" ? ["95,194,180", "150,235,225", "255,255,255"] : ["150,235,225", "255,255,255"];
          gerbe(rat.x * VOIE, 0.05, 0.1, 22, { c: eau, v: 3, haut: 3.5, g: 14, vie: 0.55, r: 0.06 });
          part({ x: rat.x * VOIE, y: 0.03, z: 0.1, r: 0.5, vie: 0.45, forme: "anneau", c: eau[0] });
        }
      }
    } else {
      rat.y = sous;
      camCible = sous;
    }
    rat.appui = sous;
  }

  /* ---------- La démo de l'accueil : le rat court tout seul et montre les trois gestes ---------- */
  const SUITE_DEMO: TypeObstacle[] = ["factures", "peage", "fourgon"];
  const demo = { n: 0, prochaine: 0.8, legende: null as GesteCourse | null };
  function majDemo(dt: number) {
    vit = 11;
    const d = vit * dt;
    dist += d;
    rat.pas += dt * (8 + vit * 0.55);
    bougerRat(dt);
    ctrl.proche = 0; // dans la démo, il ne vient pas : il n'apparaît qu'au départ, à un faux pas et à la fin
    majControleur(dt, vit);
    demo.prochaine -= dt;
    if (demo.prochaine <= 0) {
      // Un obstacle dans son couloir, et des billets juste derrière, là où il finira.
      const type = SUITE_DEMO[demo.n++ % SUITE_DEMO.length];
      const z = 40;
      const arrivee = type === "fourgon" ? (rat.couloir === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0) : rat.couloir;
      objets.push({ type, x: rat.couloir, z, v: demo.n });
      for (let i = 0; i < 4; i++) objets.push({ type: "billet", x: arrivee, z: z + longueur({ type, x: 0, z }) + 3 + i * 1.6, y: 0.45 });
      demo.prochaine = 2.7;
    }
    for (const ob of objets) ob.z -= d;
    // La légende : le geste de l'obstacle qui arrive, jusqu'à ce qu'il soit passé.
    const vient = objets.find((ob) => estObstacle(ob) && ob.z < 13 && ob.z + longueur(ob) > -0.6);
    const legende = vient && estObstacle(vient) ? GESTE[vient.type] : null;
    if (legende !== demo.legende) {
      demo.legende = legende;
      o.surDemo?.(legende);
    }
    // Le pilote : le bon geste, au bon moment.
    for (const ob of objets) {
      if (!estObstacle(ob) || ob.touche || ob.x !== rat.couloir) continue;
      const g = GESTE[ob.type];
      if (g === "saut" && ob.z <= 3.4) faire("haut", true);
      else if (g === "glisse" && ob.z <= 3) faire("bas", true);
      else if (g === "cote" && ob.z <= 7) {
        const vers = objets.find((b) => b.type === "billet" && b.z > ob.z)?.x ?? 0;
        faire(vers < rat.couloir ? "gauche" : "droite", true);
      } else continue;
      ob.touche = true;
    }
    for (const ob of objets) if (ob.type === "billet" && Math.abs(ob.x - rat.x) < 0.55 && Math.abs(ob.z) < 0.45) ob.pris = true;
    objets = objets.filter((ob) => ob.z + longueur(ob) > PRES + 0.3 && !ob.pris);
  }

  /* ---------- Les indices de la première course ---------- */
  const indicesVus = new Set<GesteCourse>(vuTuto ? ["saut", "glisse", "cote"] : []);
  let indice: { g: GesteCourse; reste: number } | null = null;
  function majIndice(dt: number) {
    if (indice) {
      indice.reste -= dt;
      if (indice.reste <= 0) finIndice();
      return;
    }
    if (vuTuto || mene()) return;
    for (const ob of objets) {
      if (!estObstacle(ob) || ob.x !== rat.couloir || ob.z <= 0.5 || ob.z > vit * 1.15) continue;
      const g = GESTE[ob.type];
      if (indicesVus.has(g)) continue;
      indicesVus.add(g);
      indice = { g, reste: 1.5 };
      o.surIndice?.(g);
      return;
    }
  }
  function finIndice() {
    if (indice) {
      indice = null;
      o.surIndice?.(null);
    }
    if (!vuTuto && indicesVus.size === 3) {
      vuTuto = true;
      o.surTutoVu();
    }
  }

  function majControleur(dt: number, vitesseRat: number) {
    // Juste derrière le rat, dans ses pas : il apparaît au départ, revient à chaque faux pas et l'attrape à la fin ; le reste du temps, il est distancé.
    ctrl.pas += dt * (8 + vitesseRat * 0.5);
    ctrl.arret = ctrl.attrape && etat === "fin" ? ctrl.arret + dt : 0;
    horloge += dt;
    chemin.push({ t: horloge, x: rat.x, y: rat.y, glisse: rat.glisse > 0 ? Math.min(1, (R.glisse - rat.glisse) / 0.1, rat.glisse / 0.1) : 0 });
    while (chemin.length > 2 && chemin[1].t < horloge - 3) chemin.shift();
    const cible = ctrl.attrape ? -1.1 : ctrl.proche > 0 ? DERRIERE : -7;
    ctrl.z += (cible - ctrl.z) * Math.min(1, dt * (ctrl.proche > 0 || ctrl.attrape ? 4 : 1.2));
    if (ctrl.attrape) {
      // il s'arrête juste derrière, un peu de côté, bras levé : on voit le rat tomber
      ctrl.x += (rat.x + (rat.x > 0.4 ? -0.55 : 0.55) - ctrl.x) * Math.min(1, dt * 6);
      ctrl.y += (0 - ctrl.y) * Math.min(1, dt * 8);
      ctrl.glisse = 0;
    } else {
      // là où était le rat quand il passait à l'endroit où court le contrôleur
      const quand = horloge + Math.min(0, ctrl.z) / Math.max(2, vitesseRat);
      let i = chemin.length - 1;
      while (i > 0 && chemin[i].t > quand) i--;
      const c = chemin[i];
      ctrl.x = c.x;
      ctrl.y = c.y;
      ctrl.glisse = c.glisse;
    }
    if (ctrl.proche > 0 && etat === "jeu") {
      ctrl.proche -= dt;
      if (ctrl.proche <= 0) son("controleur-loin");
    }
  }

  const champ = {
    pts: el("pts"),
    billets: el("billets"),
    bonus: el("bonus"),
    aimant: el("aimant"),
    potdevin: el("potdevin"),
    cible: el("cible"),
    cibleTete: el<HTMLImageElement>("cible-tete"),
    cibleNom: el("cible-nom"),
    cibleMagot: el("cible-magot"),
    bulle: el("bulle"),
    bulleTete: el<HTMLImageElement>("bulle-tete"),
    bulleTexte: el("bulle-texte"),
    decompte: el("decompte"),
  };

  function maj(dt: number) {
    genererRue(dist);
    if (etat === "menu") {
      // Mouvements réduits : la démo est un décor, elle reste sur sa première image.
      if (!reduit.matches) majDemo(dt);
      return;
    }
    if (etat === "decompte") {
      decompte -= dt;
      dist += 3 * dt;
      rat.pas += dt * 7;
      majControleur(dt, 3);
      const n = Math.ceil(decompte);
      if (champ.decompte.textContent !== String(n) && n > 0) {
        champ.decompte.textContent = String(n);
        son("decompte");
      }
      if (decompte <= 0) {
        champ.decompte.textContent = "";
        etat = "jeu";
        son("depart");
      }
      return;
    }
    if (etat === "fin") {
      rat.tombe += dt;
      finT += dt;
      majControleur(dt, 2);
      if (finT > 1.1 && finPar) {
        const titre = finPar === "attrape" ? "Attrapé par le contrôleur" : finPar === "bus" ? "Contre le bus" : TYPES[finPar as TypeObstacle].fin;
        finPar = null;
        o.surFin({ magot: Math.floor(pts), billets, duree: Math.ceil(t), titre });
      }
      return;
    }
    if (etat !== "jeu") return;
    t += dt;
    vit = vitesse();
    const d = vit * dt;
    dist += d;
    pts += d * (bonus > 0 ? 2 : 1);
    rat.pas += dt * (8 + vit * 0.55);
    if (monde === "rue" && !passage) tRue += dt;
    if (aimant > 0) aimant = Math.max(0, aimant - dt);
    majPassage(dt, d);
    bougerRat(dt);
    if (bonus > 0) {
      bonus -= dt;
      if (bonus <= 0) son("bonus-fin");
    }
    if (passage) ctrl.proche = 0; // le contrôleur ne suit pas dans les égouts
    majControleur(dt, vit);
    prochaine -= d;
    if (prochaine <= 0 && !mene()) {
      const plus = rangee(R.loin);
      prochaine = plus + vit * ecart() * (0.9 + Math.random() * 0.25);
    }
    for (const ob of objets) ob.z -= d;
    if (passage?.trou && mene()) passage.trou.z = 0; // la plaque reste sous le rat qui y plonge
    if (passage?.puits !== undefined) passage.puits -= d;
    majParts(dt, d);
    majVols(dt);
    majAimant(dt);
    majIndice(dt);
    // le jet d'eau au bout des égouts : on remonte
    if (geyser && geyser.z < 0.35 && !passage) {
      passage = { vers: "rue", t: 0, l: rat.couloir };
      son("plaque");
    }
    if (mene()) {
      objets = objets.filter((ob) => ob.z + longueur(ob) > PRES + 0.3 && !ob.pris);
      majHud(false);
      return;
    }
    // l'arrière d'un bus qui arrive : trop bas, c'est le choc (le pot-de-vin te pose sur le toit)
    for (const ob of objets) {
      if (ob.type !== "bus" || ob.touche) continue;
      if (ob.z + d > 0.25 && ob.z <= 0.25 && Math.abs(ob.x - rat.x) < 0.5 && rat.y < TOIT - 0.45) {
        ob.touche = true;
        if (potDeVin) {
          potDeVin = false;
          rat.y = TOIT + 0.05;
          rat.vy = 4;
          flash = 0.3;
          flashC = TEINTE.potdevin;
          son("achete");
          continue;
        }
        rat.recul = true;
        perdre("bus");
        majHud(false);
        return;
      }
    }
    const hRat = rat.glisse > 0 ? 0.62 : 1.25;
    for (const ob of objets) {
      if (ob.pris || ob.type === "bus" || ob.type === "rampe" || ob.type === "geyser" || ob.type === "bouche" || ob.type === "couvercle") continue;
      if (ob.z > 0.45 || ob.z + longueur(ob) < -0.45) continue;
      const dx = Math.abs(ob.x - rat.x);
      if (ob.type === "billet") {
        const y = ob.y ?? 0;
        if (dx < 0.55 && y + 0.2 > rat.y && y - 0.2 < rat.y + hRat) {
          ob.pris = true;
          billets++;
          const v = R.parBillet * (bonus > 0 ? 2 : 1) * (monde === "egout" ? 2 : 1);
          pts += v;
          son("billet");
          part({ x: rat.x * VOIE + 0.2 + Math.random() * 0.25, y: rat.y + 1.2, z: 0, vy: 3.2, vie: 0.32, c: v > R.parBillet ? "255,214,92" : "140,230,160", r: 0.2, forme: "texte", txt: `+${v}`, monde: false });
          gerbe(ob.x * VOIE, y, 0, 4, { c: ["200,255,210", "255,255,255"], v: 1.5, haut: 1.5, g: 0, vie: 0.3, r: 0.045, forme: "etoile", monde: false });
        }
        continue;
      }
      if (estBonus(ob)) {
        const y = ob.y ?? 0;
        if (dx < 0.6 && y + 0.3 > rat.y && y - 0.3 < rat.y + hRat) {
          ob.pris = true;
          activer(ob);
        }
        continue;
      }
      if (ob.type === "trou") {
        // on passe dessus en courant (pas en sautant) : on plonge
        if (dx < 0.3 && Math.abs(ob.z) < 0.3 && rat.y < 0.1 && !passage) plonger(ob);
        continue;
      }
      if (!estObstacle(ob) || dx > 0.5 || ob.touche) continue;
      const ty = TYPES[ob.type];
      const heurte = ty.mur || (ty.haut !== undefined && rat.y < ty.haut) || (ty.bas !== undefined && rat.y + hRat > ty.bas);
      if (!heurte) continue;
      if (potDeVin) {
        acheter(ob);
        continue;
      }
      const deFace = Math.abs(ob.x - rat.couloir) < 0.01 && dx < 0.3;
      if (deFace) {
        perdre(ob.type);
        break;
      }
      // faux pas : il heurte le coin en changeant de couloir, revient dans son couloir, le contrôleur colle
      ob.touche = true;
      rat.couloir = rat.avant;
      secousse = reduit.matches ? 0 : 0.18;
      vibrer(40);
      if (ctrl.proche > 0) {
        ctrl.attrape = true;
        perdre("attrape");
        break;
      }
      ctrl.proche = R.rattrape;
      son("faux-pas");
      bulle(null, "Le contrôleur te rattrape");
    }
    objets = objets.filter((ob) => ob.z + longueur(ob) > PRES + 0.3 && !ob.pris && (ob.type === "couvercle" || (ob.vole ?? 0) < 1.2));
    majHud(false);
  }
  const lisse = (x: number) => {
    const u = Math.min(1, Math.max(0, x));
    return u * u * (3 - 2 * u);
  };
  /** Le passage d'un monde à l'autre, joué en courant, sans jamais ralentir. */
  function majPassage(dt: number, d: number) {
    if (!passage) {
      rat.vrille = 0;
      camY += (camCible - camY) * Math.min(1, dt * 3);
      camH = CAM_H + camY * 0.85;
      return;
    }
    const p = passage;
    p.t += dt;
    if (p.vers === "egout" && monde === "rue") {
      // il saute dans la plaque, en boule, disparaît ; la caméra plonge derrière lui
      rat.y = 4 * p.t - 18 * p.t * p.t;
      rat.vy = 0;
      camY = -0.55 * lisse(p.t / R.descente);
      if (p.t > 0.2 && !p.gerbe) {
        p.gerbe = true;
        gerbe(p.l * VOIE, 0.05, 0.05, 20, { c: ["95,194,180", "150,235,225", "255,255,255"], v: 1.6, haut: 5, g: 16, vie: 0.6, r: 0.06 });
      }
      if (p.t >= R.descente) changerDeMonde("egout");
    } else if (p.vers === "rue" && monde === "egout") {
      // le jet d'eau l'emporte en vrille vers le rond de jour
      rat.y = 12 * p.t - 5 * p.t * p.t;
      rat.vy = 0;
      camY = 0.6 * lisse(p.t / R.montee);
      if (!reduit.matches) for (let i = 0; i < 3; i++) part({ x: rat.x * VOIE + (Math.random() - 0.5) * 0.5, y: rat.y + Math.random() * 0.4, z: 0.2 + (Math.random() - 0.5) * 0.4, vx: (Math.random() - 0.5) * 2, vy: -2 - Math.random() * 3, g: 10, vie: 0.5, c: Math.random() < 0.5 ? "150,235,225" : "255,255,255", r: 0.05, monde: false });
      if (p.t >= R.montee) changerDeMonde("rue");
    } else {
      camY += (camCible - camY) * Math.min(1, dt * 2.4);
      if (p.t > (p.vers === "egout" ? R.descente : R.montee) + 1.1) passage = null;
    }
    rat.vrille = passage?.vers === "rue" && !reduit.matches ? Math.PI * 4 * lisse(passage.t / (R.montee + 0.85)) : 0;
    camH = CAM_H + camY * 0.85;
    void d;
  }
  /** Ce qui vole : le couvercle qui saute, les obstacles achetés. */
  function majVols(dt: number) {
    for (const ob of objets) {
      if (ob.vole === undefined) continue;
      ob.vole += dt;
      if (ob.type === "couvercle") {
        ob.vy = (ob.vy ?? 0) - 25 * dt;
        ob.y = (ob.y ?? 0) + ob.vy * dt;
        if (ob.y < 0.03 && ob.vy < 0) {
          ob.y = 0.03;
          ob.vy = Math.abs(ob.vy) > 3 ? -ob.vy * 0.3 : 0;
        }
      }
    }
  }
  /** L'aimant : les billets proches viennent au rat. */
  function majAimant(dt: number) {
    if (aimant <= 0) return;
    for (const ob of objets) {
      if (ob.type !== "billet" || ob.pris || ob.z < -0.6 || ob.z > 11 || Math.abs(ob.x - rat.x) > 2.4) continue;
      const k = Math.min(1, dt * 7);
      ob.x += (rat.x - ob.x) * k;
      ob.y = (ob.y ?? 0.45) + (rat.y + 0.5 - (ob.y ?? 0.45)) * k;
      ob.z -= ob.z * Math.min(1, dt * 4);
      if (!reduit.matches && Math.random() < 0.3) part({ x: ob.x * VOIE, y: ob.y, z: ob.z, vie: 0.25, r: 0.035, c: "255,120,100", forme: "etoile" });
    }
  }
  function perdre(par: string) {
    etat = "fin";
    if (indice) {
      indice = null;
      o.surIndice?.(null);
    }
    finPar = par;
    finT = 0;
    rat.tombe = 0.001;
    // contre un mur ou une barrière, il rebondit en arrière ; dans les factures ou attrapé, il tombe en avant
    const ty = TYPES[par as TypeObstacle];
    rat.recul = par === "bus" || (!!ty && (!!ty.mur || ty.bas !== undefined));
    ctrl.attrape = true;
    ctrl.proche = 9;
    son(par === "attrape" ? "attrape" : "choc");
    vibrer(120);
    secousse = reduit.matches ? 0 : 0.35;
  }

  /* ---------- La scène 3D ---------- */
  const rgb1 = (r: RGB) => [r[0] / 255, r[1] / 255, r[2] / 255] as const;
  const TAILLE_FIGURINE = 0.7; // unités du monde par unité de sculpture
  const PROFONDEUR: Record<TypeObstacle, number> = { factures: 0.62, peage: 0.12, guichet: 0.9, fourgon: 2.6, bonneteau: 0.6, crypto: 0.12, vendeur: 0.5, machine: 0.7 };
  /** Les modèles des égouts, des bus et des bonus, envoyés à la carte graphique une fois, à la première image 3D. */
  type ModelesEgout = ReturnType<typeof poserEgout>;
  let M2: ModelesEgout | null = null;
  function poserEgout(poser: (m: Maillage) => ReturnType<NonNullable<typeof rue3d>["poser"]>) {
    return {
      tunnel: poser(Egout.tunnel()),
      geyser: [poser(Egout.geyser(0)), poser(Egout.geyser(1))],
      bonneteau: poser(Egout.bonneteau()),
      crypto: poser(Egout.crypto()),
      piece: poser(Egout.piece()),
      vendeur: poser(Egout.vendeur()),
      machine: [poser(Egout.machine(0)), poser(Egout.machine(1))],
      trou: poser(Egout.plaqueOuverte()),
      bouche: poser(Egout.bouche()),
      couvercle: Array.from({ length: 8 }, (_, i) => poser(Egout.couvercle((i / 8) * Math.PI))),
      bus: LIVREES.map(([a, b]) => poser(busMaillage(hex3d(a), hex3d(b)))),
      rampe: poser(rampeMaillage()),
      carte: poser(coteMaillage()),
      aimant: poser(aimantMaillage()),
      potdevin: poser(potDeVinMaillage()),
    };
  }
  const scene3d = { immeubles: [] as PoseImmeuble[], objets: [] as Objet3D[], ombres: [] as Ombre[], lampes: [] as [number, number, number][], sansRue: false };
  /** Ce que la rue 3D doit dessiner à cette image : immeubles, obstacles, billets, mobilier, plaques, ombres, lampes. */
  function sceneRue() {
    const M = rue3d!.modeles;
    M2 ??= poserEgout(rue3d!.poser);
    const N = M2;
    const sc = scene3d;
    const { immeubles, objets: o3, ombres, lampes } = sc;
    immeubles.length = o3.length = ombres.length = lampes.length = 0;
    const sous = monde === "egout";
    sc.sansRue = sous;
    const fige = reduit.matches;
    if (sous) {
      // le tunnel voûté, ses lampes ; une lumière juste devant le rat : ce qui arrive sort de l'ombre
      const reste = dist % Egout.TUNNEL;
      const bout = geyser ? geyser.z + 2.5 : R.loin;
      for (let z = -reste - Egout.TUNNEL; z < R.loin + 2 && z < bout; z += Egout.TUNNEL) {
        o3.push({ m: N.tunnel, x: 0, y: 0, z });
        for (const [lx, lz] of [
          [-2.2, 3],
          [2.2, 9],
        ])
          if (z + lz > -3 && lampes.length < 6) lampes.push([lx, 1.86, z + lz]);
      }
      lampes.push([0, 2.3, 3.5]);
      if (geyser && geyser.z < 30) lampes.push([0, 3.2, geyser.z]);
    } else for (const k of ["g", "d"] as const) for (const b of rue[k]) if (b.z1 - dist > PRES - 1 && b.z0 - dist < R.loin + 12) immeubles.push({ cote: b.cote, z0: b.z0, v: b.v });
    for (const ob of objets) {
      if (ob.z > BRUME.fin + 2 || ob.z + longueur(ob) < -2.8) continue;
      // un billet raté ne grossit pas jusqu'à l'écran
      if ((ob.type === "billet" || estBonus(ob)) && ob.z < -0.7) continue;
      const x = ob.x * VOIE;
      const vol = ob.vole ?? 0;
      const dyv = vol ? 7 * vol - 9 * vol * vol : 0,
        dzv = vol * 7;
      if (ob.type === "billet") o3.push({ m: M.billet, x, y: (ob.y ?? 0) + (fige ? 0 : Math.sin(tAff * 5 + ob.z) * 0.05), z: ob.z, a: fige ? 0 : tAff * 3.5 + ob.z * 0.3, e: 1.3 });
      else if (estBonus(ob)) {
        o3.push({ m: N[ob.type as TypeBonus], x, y: (ob.y ?? 0.6) + (fige ? 0 : Math.sin(tAff * 3 + ob.z) * 0.07), z: ob.z, a: fige ? 0 : tAff * 2.6, e: 1 });
        ombres.push({ x, z: ob.z + 0.05, r: 0.25, a: 0.18 });
      } else if (ob.type === "geyser") o3.push({ m: N.geyser[fige ? 0 : Math.floor(tAff * 11) % 2], x: 0, y: 0, z: ob.z });
      else if (ob.type === "trou") o3.push({ m: N.trou, x, y: 0, z: ob.z });
      else if (ob.type === "bouche") o3.push({ m: N.bouche, x, y: 0, z: ob.z });
      else if (ob.type === "couvercle") {
        // il saute, part vers le trottoir et en avant, en tournant sur lui-même
        const k = Math.floor(((ob.y ?? 0) > 0.06 ? tAff * 22 : 0) % 8);
        const cote = ob.x >= 0 ? 1 : -1;
        const xc = x + cote * Math.min(1.5, vol * 2.6),
          zc = ob.z + Math.min(3, vol * 6);
        o3.push({ m: N.couvercle[k], x: xc, y: (ob.y ?? 0) + 0.03, z: zc, a: tAff * 3 });
        ombres.push({ x: xc, z: zc, r: 0.45, a: 0.22 });
      } else if (ob.type === "bus") {
        o3.push({ m: N.bus[(ob.v ?? 0) % N.bus.length], x, y: 0, z: ob.z });
        for (const zz of [1, 3.5, 6]) ombres.push({ x, z: ob.z + zz, r: 0.8, a: 0.24 });
      } else if (ob.type === "rampe") {
        o3.push({ m: N.rampe, x, y: 0, z: ob.z + RAMPE });
        ombres.push({ x, z: ob.z + RAMPE * 0.6, r: 0.6, a: 0.18 });
      } else if (ob.type === "bonneteau" || ob.type === "crypto" || ob.type === "vendeur" || ob.type === "machine") {
        const m = ob.type === "machine" ? N.machine[fige ? 1 : Math.floor(tAff * 3) % 2] : N[ob.type];
        o3.push({ m, x, y: dyv, z: ob.z + dzv, a: ob.type === "vendeur" && !fige ? Math.sin(tAff * 1.5 + (ob.v ?? 0)) * 0.12 : vol * 9 });
        if (ob.type === "crypto") o3.push({ m: N.piece, x, y: 1.86 + dyv + (fige ? 0 : Math.sin(tAff * 2.4) * 0.04), z: ob.z + 0.12 + dzv, a: fige ? 0 : tAff * 3 });
        if (!vol) ombres.push({ x, z: ob.z + 0.3, r: 0.6, a: 0.3 });
      } else if (estObstacle(ob)) {
        const l = M[ob.type as "factures" | "peage" | "guichet" | "fourgon"];
        o3.push({ m: l[(ob.v ?? 0) % l.length], x, y: dyv, z: ob.z + dzv, a: vol * 9 });
        const d = PROFONDEUR[ob.type];
        if (vol) continue;
        if (ob.type === "fourgon") for (const zz of [0.5, 1.4, 2.2]) ombres.push({ x, z: ob.z + zz, r: 0.72, a: 0.26 });
        else ombres.push({ x, z: ob.z + d / 2, r: ob.type === "peage" ? 0.75 : 0.62, a: ob.type === "peage" ? 0.14 : 0.26 });
      }
    }
    if (!sous) {
      for (const m of mobilier(dist)) {
        if (m.z < -CAM_D + 1 || m.z > BRUME.fin + 2) continue;
        if (m.d === "lampe") {
          o3.push({ m: M.lampadaire, x: m.x, y: 0.12, z: m.z, a: m.x > 0 ? 0 : Math.PI });
          ombres.push({ x: m.x, z: m.z, r: 0.22, a: 0.22, y: 0.13 });
          if (m.z > -2 && lampes.length < 8) lampes.push([m.x - Math.sign(m.x) * 0.42, 2.8, m.z]);
        } else {
          o3.push({ m: M.arbres[(m.n ?? 0) % M.arbres.length], x: m.x, y: 0.12, z: m.z, a: m.x > 0 ? 0 : Math.PI });
          ombres.push({ x: m.x - Math.sign(m.x) * 0.12, z: m.z, r: 0.7, a: 0.2, y: 0.13 });
        }
      }
      for (const pl of plaques(dist)) o3.push({ m: M.plaque, x: pl.x, y: 0, z: pl.z });
    }
    if (rat.y > -0.2) {
      const e = Math.max(0.35, 1 - (rat.y - rat.appui) / 2.2);
      ombres.push({ x: rat.x * VOIE, z: 0.05, r: 0.36 * e + 0.08, a: 0.34 * e, y: rat.appui || undefined });
    }
    const ec = Math.max(0.35, 1 - ctrl.y / 2.2);
    if (ctrl.z > -CAM_D + 0.6 && !sous) ombres.push({ x: ctrl.x * VOIE, z: ctrl.z + 0.05, r: 0.42 * ec, a: 0.3 * ec });
    lampes.sort((a, b) => a[2] - b[2]);
    return sc;
  }
  /** Le mouvement du rat articulé : foulée au rythme de la course, saut groupé, glissade, chute, coup d'œil en arrière. */
  let regardRat = 0;
  function poseRat(dt: number) {
    const tour = Math.PI / 4; // 8 pas de planche = une foulée complète
    let glisse = 0;
    if (rat.glisse > 0) glisse = Math.min(1, (R.glisse - rat.glisse) / 0.1, rat.glisse / 0.1);
    const groupe = mene() ? 1 : Math.min(1, Math.max(0, ((rat.y - rat.appui) / 0.45) * (passage ? 1.6 : 1)));
    const proche = ctrl.z > -3 && rat.tombe <= 0 && rat.glisse <= 0 && rat.y <= rat.appui && !passage;
    const cible = proche ? (ctrl.x >= rat.x ? -0.95 : 0.95) * (0.8 + 0.2 * Math.sin(tAff * 2.3)) : 0;
    regardRat += (cible - regardRat) * Math.min(1, dt * 7);
    const chute = rat.tombe > 0 ? Math.min(1.25, rat.tombe * 3.2) * (rat.recul ? -0.9 : 1) : 0.1;
    const recul = rat.tombe > 0 && rat.recul ? Math.min(0.45, rat.tombe * 2.2) : 0;
    const m: MouvementFigurine = { phi: rat.pas * tour, foulee: rat.tombe > 0 ? Math.max(0, 1 - rat.tombe * 3) : 1, groupe, glisse, chute, regard: regardRat };
    const penche = Math.max(-1, Math.min(1, rat.penche));
    // la vrille tourne autour du ventre du rat, pas de ses pieds
    const v = rat.vrille,
      h = 0.55;
    // le poids passe d'un pied sur l'autre
    const appui = reduit.matches ? 0 : 0.035 * Math.sin(m.phi) * m.foulee * (1 - groupe);
    return { x: rat.x * VOIE + h * Math.sin(v), y: rat.y + h * (1 - Math.cos(v)), z: -recul, taille: TAILLE_FIGURINE, roulis: -penche * 0.3 + v + appui, lacet: -penche * 0.2, mouvement: m, flash: 0 };
  }
  function mouvementControleur(): MouvementFigurine {
    // il ralentit en arrivant sur le rat, puis s'arrête, bras levé
    return { phi: ctrl.pas * (Math.PI / 4), foulee: Math.max(0, 1 - Math.max(0, ctrl.arret - 0.5) * 2), groupe: Math.min(1, Math.max(0, ctrl.y / 0.45)), glisse: ctrl.glisse, chute: 0.12, regard: 0, brasLeve: ctrl.attrape ? 1 : 0 };
  }

  /* ---------- Affichage ---------- */
  let tAff = 0;
  type Element = { z: number; ob?: Objet; m?: Meuble; rat?: true; ctrl?: true };
  function rendu(dt: number) {
    tAff += dt;
    ctx.save();
    let dx = 0,
      dy = 0;
    if (secousse > 0) {
      secousse -= dt;
      const a = secousse * 22;
      dx = (Math.random() - 0.5) * a;
      dy = (Math.random() - 0.5) * a;
      ctx.translate(dx, dy);
    }
    const absente = !!rue3d?.perdue();
    // Le téléphone la rend d'habitude en une seconde ; sinon, la course finit en aplats.
    if (absente && (perdueT += dt) > ATTENTE_RETOUR) sansRue3d();
    if (rue3d && !forcer3d && !absente) {
      mesure.t += dt;
      mesure.n++;
      if (mesure.t > 3) {
        if (mesure.t / mesure.n > 1 / 22) sansRue3d();
        mesure = { t: 0, n: 0 };
      }
    }
    if (flash > 0) flash = Math.max(0, flash - dt);
    const sous = monde === "egout" && !!rue3d;
    const noir = [0.06, 0.07, 0.065] as const;
    const ambiance = sous ? { nuit: true, fond: noir, ciel: noir, sol: noir, decalage: [dx, dy] as const } : { nuit, fond: rgb1(brumeRGB), ciel: rgb1(hex(nuit ? "#0e1214" : "#cfd8dd")), sol: rgb1(hex(S.trottoir)), decalage: [dx, dy] as const };
    const cam = { W, H, dpr: Math.min(2, devicePixelRatio || 1), F, HZ, camH, camD: CAM_D };
    if (rue3d && !absente) {
      rue3d.dessiner(cam, dist, sceneRue(), ambiance);
      if (figs && corps3d.ctrl && ctrl.z > -CAM_D + 0.6 && !sous) figs.dessiner(corps3d.ctrl, { x: ctrl.x * VOIE, y: ctrl.y, z: ctrl.z, taille: TAILLE_FIGURINE * 0.92, mouvement: mouvementControleur() }, cam, nuit, ambiance.decalage);
      if (figs && corps3d.rat && rat.y > -1.1) figs.dessiner(corps3d.rat, poseRat(dt), cam, nuit || sous, ambiance.decalage);
    }
    sol(dist);
    if (!rue3d)
      for (const k of ["g", "d"] as const) {
        const l = rue[k];
        for (let i = l.length - 1; i >= 0; i--) dessinerImmeuble(l[i], dist);
      }
    // en 3D, la toile 2D ne garde que les figurines en planches, le temps que leurs modèles arrivent
    const liste: Element[] = rue3d ? [] : objets.map((ob) => ({ z: ob.z, ob }));
    if (!rue3d) for (const m of mobilier(dist)) liste.push({ z: m.z, m });
    if (!rue3d || !corps3d.rat) liste.push({ z: 0.001, rat: true });
    if (!rue3d || !corps3d.ctrl) liste.push({ z: ctrl.z, ctrl: true });
    liste.sort((a, b) => b.z - a.z);
    for (const e of liste) {
      if (e.rat) dRat();
      else if (e.ctrl) dControleur();
      else if (e.m) (e.m.d === "lampe" ? dLampadaire : dArbre)(e.m);
      else if (e.ob) {
        const ob = { ...e.ob, x: e.ob.x * VOIE },
          z = ob.z;
        ctx.globalAlpha = Math.max(0, Math.min(1, (R.loin - z) / 14));
        if (ob.type === "billet" || ob.type === "carte") {
          const p = P(ob.x, (ob.y ?? 0) + (reduit.matches ? 0 : Math.sin(tAff * 5 + z) * 0.05), z),
            s0 = P(ob.x, 0, z);
          ombre(ctx, s0.X, s0.Y, s0.s, s0.k, 0.35, 0.12);
          (ob.type === "billet" ? dBillet : dCarte)(ctx, p.X, p.Y, p.s, reduit.matches ? 0 : tAff + z * 0.3, reduit.matches);
        } else if (estObstacle(ob)) DESSIN[ob.type]?.(ob);
        ctx.globalAlpha = 1;
      }
    }
    if (rue3d) effets();
    ctx.restore();
  }

  /* ---------- Les effets sur la toile 2D, au-dessus de la 3D : halos des bonus, particules, passages ---------- */
  function projeter(x: number, y: number, z: number): [number, number, number] | null {
    if (z + CAM_D < 0.25) return null;
    const p = P(x, y, z);
    return [p.X, p.Y, p.s];
  }
  function effets() {
    const g = ctx;
    const diag = Math.hypot(W, H);
    const calme = reduit.matches;
    g.globalCompositeOperation = "lighter";
    // les bonus brillent : halo, rayons qui tournent, colonne de lumière, étincelles
    for (const ob of objets) {
      if (!estBonus(ob) || ob.pris || ob.z > 40 || ob.z < -1) continue;
      const q = projeter(ob.x * VOIE, (ob.y ?? 0.6) + 0.16 + (calme ? 0 : Math.sin(tAff * 3 + ob.z) * 0.07), ob.z);
      if (!q) continue;
      const [px, py, k] = q;
      const teinte = TEINTE[ob.type as TypeBonus];
      const r = 0.62 * k * (1 + (calme ? 0 : 0.08 * Math.sin(tAff * 6)));
      const halo = g.createRadialGradient(px, py, 0, px, py, r);
      halo.addColorStop(0, `rgba(${teinte},0.75)`);
      halo.addColorStop(0.35, `rgba(${teinte},0.3)`);
      halo.addColorStop(1, `rgba(${teinte},0)`);
      g.fillStyle = halo;
      g.fillRect(px - r, py - r, r * 2, r * 2);
      g.strokeStyle = `rgba(${teinte},0.32)`;
      g.lineWidth = Math.max(1, 0.03 * k);
      g.lineCap = "round";
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (calme ? 0 : tAff * 1.4) + (i / 8) * Math.PI * 2,
          l = (i % 2 ? 0.55 : 0.85) * k;
        g.moveTo(px + Math.cos(a) * 0.18 * k, py + Math.sin(a) * 0.18 * k);
        g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
      }
      g.stroke();
      const col = g.createLinearGradient(px, py - 2.2 * k, px, py);
      col.addColorStop(0, `rgba(${teinte},0)`);
      col.addColorStop(1, `rgba(${teinte},0.22)`);
      g.fillStyle = col;
      g.fillRect(px - 0.09 * k, py - 2.2 * k, 0.18 * k, 2.2 * k);
      if (!calme && Math.random() < 0.35) part({ x: ob.x * VOIE + (Math.random() - 0.5) * 0.6, y: (ob.y ?? 0.6) + Math.random() * 0.5, z: ob.z + (Math.random() - 0.5) * 0.3, vy: 0.6, vie: 0.5, r: 0.05, c: Math.random() < 0.5 ? teinte : "255,255,255", forme: "etoile" });
    }
    // les bonus actifs, autour du rat
    const qr = projeter(rat.x * VOIE, rat.y + 0.5, 0);
    if (qr && etat === "jeu" && !mene()) {
      const [px, py, k] = qr;
      if (potDeVin) {
        const r = 0.78 * k * (1 + (calme ? 0 : 0.04 * Math.sin(tAff * 5)));
        const b = g.createRadialGradient(px, py, r * 0.6, px, py, r);
        b.addColorStop(0, "rgba(120,230,150,0)");
        b.addColorStop(0.85, "rgba(120,230,150,0.28)");
        b.addColorStop(1, "rgba(200,255,215,0)");
        g.fillStyle = b;
        g.beginPath();
        g.arc(px, py, r, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "rgba(220,255,230,0.5)";
        g.lineWidth = Math.max(1, 0.025 * k);
        g.beginPath();
        g.arc(px, py, r * 0.92, tAff * 2, tAff * 2 + 1.2);
        g.stroke();
      }
      if (bonus > 0 && !calme && Math.random() < 0.5) part({ x: rat.x * VOIE + (Math.random() - 0.5) * 0.6, y: rat.y + 0.2 + Math.random() * 0.8, z: (Math.random() - 0.5) * 0.3, vz: -2, vy: 0.4, vie: 0.45, r: 0.05, c: Math.random() < 0.5 ? "255,206,84" : "255,240,190", forme: "etoile", monde: false });
      if (aimant > 0 && !calme) {
        g.strokeStyle = `rgba(255,110,90,${0.25 + 0.15 * Math.sin(tAff * 9)})`;
        g.lineWidth = Math.max(1, 0.02 * k);
        for (let i = 0; i < 3; i++) {
          const r = ((tAff * 1.6 + i / 3) % 1) * 1.1 * k;
          g.globalAlpha = 1 - r / (1.1 * k);
          g.beginPath();
          g.arc(px, py, r, 0, Math.PI * 2);
          g.stroke();
        }
        g.globalAlpha = 1;
      }
    }
    // les particules
    for (const p of parts) {
      const q = projeter(p.x, p.y, p.z);
      if (!q) continue;
      const [px, py, k] = q;
      const a = 1 - p.t / p.vie;
      const r = Math.max(1, p.r * k);
      if (p.forme === "rond") {
        g.fillStyle = `rgba(${p.c},${a})`;
        g.beginPath();
        g.arc(px, py, r, 0, Math.PI * 2);
        g.fill();
      } else if (p.forme === "etoile") {
        g.fillStyle = `rgba(${p.c},${a})`;
        const e = r * (1.4 + 0.6 * Math.sin(p.t * 30));
        g.beginPath();
        g.moveTo(px, py - e);
        g.lineTo(px + e * 0.22, py - e * 0.22);
        g.lineTo(px + e, py);
        g.lineTo(px + e * 0.22, py + e * 0.22);
        g.lineTo(px, py + e);
        g.lineTo(px - e * 0.22, py + e * 0.22);
        g.lineTo(px - e, py);
        g.lineTo(px - e * 0.22, py - e * 0.22);
        g.fill();
      } else if (p.forme === "anneau") {
        g.strokeStyle = `rgba(${p.c},${a * 0.9})`;
        g.lineWidth = Math.max(1, 0.06 * k * a);
        g.beginPath();
        g.ellipse(px, py, r * (1 + p.t * 6), r * (1 + p.t * 6) * (p.y < 0.1 ? 0.35 : 1), 0, 0, Math.PI * 2);
        g.stroke();
      } else if (p.forme === "billet") {
        g.globalCompositeOperation = "source-over";
        g.fillStyle = `rgba(${p.c},${a})`;
        g.save();
        g.translate(px, py);
        g.rotate(p.t * 9 + p.x * 7);
        g.fillRect(-r * 1.6, -r * 0.8, r * 3.2, r * 1.6);
        g.restore();
        g.globalCompositeOperation = "lighter";
      } else {
        g.globalCompositeOperation = "source-over";
        g.font = `400 ${Math.round(Math.max(12, 0.26 * k))}px Bungee,Geologica,sans-serif`;
        g.textAlign = "center";
        g.fillStyle = `rgba(29,39,51,${a * 0.5})`;
        g.fillText(p.txt ?? "", px + 1.5, py + 2);
        g.fillStyle = `rgba(${p.c},${a})`;
        g.fillText(p.txt ?? "", px, py);
        g.globalCompositeOperation = "lighter";
      }
    }
    g.globalCompositeOperation = "source-over";
    // les passages
    if (passage) {
      const p = passage;
      if (p.vers === "egout" && monde === "rue" && p.t > 0.16) {
        // on tombe dans la plaque : elle grandit jusqu'à tout avaler, des traits filent vers le haut
        const q = projeter(p.l * VOIE, 0, 0);
        const [cx, cy, k] = q ?? [W / 2, H * PIEDS, F / CAM_D];
        const u = lisse((p.t - 0.16) / (R.descente - 0.16));
        const r = 0.43 * k + (diag * 1.2 - 0.43 * k) * u * u;
        g.fillStyle = "#0b0f11";
        g.beginPath();
        g.ellipse(cx, cy - r * 0.3 * u, r, r * (0.35 + 0.65 * u), 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = `rgba(95,194,180,${0.7 * (1 - u * 0.6)})`;
        g.lineWidth = 4 + u * 26;
        g.stroke();
        traits(cx, cy, r * 0.8, p.t, 0.22 * u);
      } else if (p.vers === "egout" && monde === "egout") {
        const u = p.t - R.descente;
        // on sort du conduit par le haut : le noir s'ouvre en rond autour du rat qui tombe
        if (u < 0.32) {
          const r = diag * 1.1 * lisse(u / 0.32) ** 0.8;
          g.fillStyle = "#0b0f11";
          g.beginPath();
          g.rect(0, 0, W, H);
          g.arc(CX + rat.x * VOIE * (F / CAM_D), H * 0.42, Math.max(1, r), 0, Math.PI * 2, true);
          g.fill("evenodd");
          traits(CX, H * 0.4, W * 0.4, p.t, 0.2 * (1 - u / 0.32));
        }
        // le puits de lumière d'où il est tombé, qui s'éloigne derrière lui
        if (u < 1.2 && p.puits !== undefined) {
          const h = projeter(p.l * VOIE, 4.05, p.puits),
            b = projeter(p.l * VOIE, 0, p.puits);
          if (h && b) {
            const a = 0.28 * (1 - u / 1.2);
            const gr = g.createLinearGradient(0, h[1], 0, b[1]);
            gr.addColorStop(0, `rgba(255,240,200,${a})`);
            gr.addColorStop(1, "rgba(255,240,200,0)");
            g.globalCompositeOperation = "lighter";
            g.fillStyle = gr;
            g.beginPath();
            g.moveTo(h[0] - 0.4 * h[2], h[1]);
            g.lineTo(h[0] + 0.4 * h[2], h[1]);
            g.lineTo(b[0] + 0.7 * b[2], b[1]);
            g.lineTo(b[0] - 0.7 * b[2], b[1]);
            g.fill();
            g.globalCompositeOperation = "source-over";
          }
        }
      } else if (p.vers === "rue" && monde === "egout" && p.t > 0.12) {
        // le rond de jour, là-haut, grandit jusqu'à éblouir
        const u = lisse((p.t - 0.12) / (R.montee - 0.12));
        const r = Math.max(1, 0.1 * H + diag * 1.3 * u * u);
        const gr = g.createRadialGradient(CX, H * 0.12, 0, CX, H * 0.12, r);
        gr.addColorStop(0, `rgba(255,250,232,${0.4 + 0.6 * u})`);
        gr.addColorStop(0.6, `rgba(255,246,220,${0.9 * u})`);
        gr.addColorStop(1, "rgba(255,246,220,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
      } else if (p.vers === "rue" && monde === "rue") {
        const u = (p.t - R.montee) / 0.38;
        if (u < 1) {
          g.fillStyle = `rgba(255,250,235,${(1 - u) ** 1.6})`;
          g.fillRect(0, 0, W, H);
        }
      }
    }
    if (flash > 0) {
      g.fillStyle = `rgba(${flashC},${flash * 0.55})`;
      g.fillRect(0, 0, W, H);
    }
  }
  /** Des traits qui filent vers le haut : on tombe. */
  function traits(cx: number, cy: number, r: number, tt: number, a: number) {
    if (a <= 0.01 || reduit.matches) return;
    ctx.strokeStyle = `rgba(150,235,225,${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const x = cx + (((i * 0.618) % 1) - 0.5) * 2 * r;
      const y = cy + r - ((tt * 3.2 + i * 0.37) % 1) * 2 * r;
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + r * 0.25);
    }
    ctx.stroke();
  }

  /* ---------- Le haut de l'écran de jeu ---------- */
  let derCible: Adversaire | null | undefined;
  let tBulle: ReturnType<typeof setTimeout> | undefined;
  function majHud(force: boolean) {
    champ.pts.textContent = enEurosJeu(pts);
    champ.billets.textContent = String(billets);
    champ.bonus.classList.toggle("vu", bonus > 0);
    if (bonus > 0) champ.bonus.style.setProperty("--reste", `${(bonus / R.bonusDuree) * 100}%`);
    champ.aimant.classList.toggle("vu", aimant > 0);
    if (aimant > 0) champ.aimant.style.setProperty("--reste", `${(aimant / R.aimantDuree) * 100}%`);
    champ.potdevin.classList.toggle("vu", potDeVin);
    let devant: Adversaire | null = null;
    for (const a of autres) {
      if (a.magot > pts) {
        if (!devant || a.magot < devant.magot) devant = a;
      } else if (!force && !depasses.has(a.nom)) {
        depasses.add(a.nom);
        bulle(a);
        son("depasse");
      }
      if (force && a.magot <= pts) depasses.add(a.nom);
    }
    if (devant !== derCible || force) {
      derCible = devant;
      champ.cible.hidden = !devant;
      if (devant) {
        poserTete(champ.cibleTete, devant);
        champ.cibleNom.textContent = devant.nom;
        champ.cibleMagot.textContent = enEurosJeu(devant.magot);
      }
    }
  }
  function poserTete(im: HTMLImageElement, a: Adversaire | null) {
    const src = a ? a.tete : img.tete;
    im.hidden = !src;
    if (src) im.src = src;
    const initiale = im.nextElementSibling;
    if (initiale instanceof HTMLElement && initiale.dataset.initiale !== undefined) {
      initiale.hidden = Boolean(src);
      initiale.textContent = a ? a.nom.slice(0, 1).toUpperCase() : "";
    }
  }
  function bulle(a: Adversaire | null, txt?: string) {
    poserTete(champ.bulleTete, a);
    champ.bulleTexte.textContent = txt ?? `Tu passes devant ${a?.nom ?? ""}`;
    champ.bulle.classList.toggle("alerte", !a);
    champ.bulle.classList.add("vu");
    clearTimeout(tBulle);
    tBulle = setTimeout(() => champ.bulle.classList.remove("vu"), 1500);
  }

  /* ---------- Les commandes ---------- */
  function lancer() {
    nouvellePartie();
    etat = "decompte";
    decompte = 2.4;
    demo.legende = null;
    o.surDemo?.(null);
    champ.decompte.textContent = "";
    o.surEcran("jeu");
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  function pause() {
    if (etat !== "jeu" && etat !== "decompte") return;
    etat = "pause";
    figee = false;
    o.surEcran("pause");
  }
  function reprendre() {
    if (etat !== "pause") return;
    etat = "decompte";
    decompte = 1.6;
    o.surEcran("jeu");
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  function menu() {
    etat = "menu";
    objets = [];
    Object.assign(demo, { n: 0, prochaine: 0.6, legende: null });
    o.surDemo?.(null);
    if (indice) {
      indice = null;
      o.surIndice?.(null);
    }
    Object.assign(rat, { couloir: 0, x: 0, y: 0, vy: 0, appui: 0, glisse: 0, tombe: 0, vrille: 0 });
    Object.assign(ctrl, { attrape: false, z: -9, proche: 0 });
    monde = "rue";
    passage = geyser = null;
    aimant = flash = 0;
    potDeVin = false;
    camY = camCible = 0;
    camH = CAM_H;
    parts.length = 0;
    champ.decompte.textContent = "";
    o.surEcran("menu");
  }

  /* ---------- Gestes : clavier et doigt ---------- */
  const visibilite = () => {
    if (document.hidden) pause();
  };
  const clavier = (e: KeyboardEvent) => {
    // Une feuille ouverte par-dessus (les réglages) garde le clavier : Échap la ferme sans relancer la course.
    if (document.querySelector("dialog[open]")) return;
    // Les touches choisies dans les réglages ; Échap met toujours en pause.
    const action = actionAppuyee("course", e);
    const arret = action === "pause" || e.key === "Escape";
    if (etat === "jeu" && action && !arret) {
      e.preventDefault();
      geste(action as Mouvement);
      return;
    }
    if (arret && (etat === "jeu" || etat === "decompte")) {
      e.preventDefault();
      pause();
      return;
    }
    if (arret && etat === "pause") {
      e.preventDefault();
      reprendre();
    }
  };
  let doigt: { x: number; y: number; fait: boolean } | null = null;
  const appui = (e: PointerEvent) => {
    if (e.target instanceof Element && e.target.closest("button, a, dialog")) return;
    doigt = { x: e.clientX, y: e.clientY, fait: false };
  };
  const glisse = (e: PointerEvent) => {
    if (!doigt || doigt.fait) return;
    const dx = e.clientX - doigt.x,
      dy = e.clientY - doigt.y;
    if (Math.hypot(dx, dy) < 24) return;
    doigt.fait = true;
    geste(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : dy < 0 ? "haut" : "bas");
  };
  const lache = () => {
    doigt = null;
  };
  // Le téléphone a repris la carte graphique (application quittée longtemps) : la course attend, et la rue se refait quand il la rend.
  const surPerte = (e: Event) => {
    // Trop lente, la 3D vient d'être rendue exprès (sansRue3d) : la course continue en aplats.
    if (!rue3d) return;
    e.preventDefault();
    perdueT = 0;
    pause();
  };
  const surRetour = () => {
    if (!rue3d) return;
    M2 = null;
    figee = false;
    rue3d = creerRue();
    if (rue3d) chargerFigures();
    else sansRue3d();
  };
  toile3d?.addEventListener("webglcontextlost", surPerte);
  toile3d?.addEventListener("webglcontextrestored", surRetour);
  document.addEventListener("visibilitychange", visibilite);
  addEventListener("keydown", clavier);
  scene.addEventListener("pointerdown", appui);
  scene.addEventListener("pointermove", glisse);
  addEventListener("pointerup", lache);
  addEventListener("pointercancel", lache);

  /* ---------- Légendes : les mêmes dessins, sur de petites toiles ---------- */
  function ctxMini(x: CanvasRenderingContext2D, f: () => void, focale: number) {
    const s = { W, H, F, HZ, CX };
    W = 128;
    H = 112;
    F = focale;
    CX = 64;
    HZ = 106 - (CAM_H * F) / (CAM_D + 0.6);
    ctx = x;
    try {
      f();
    } finally {
      ctx = ctx0;
      ({ W, H, F, HZ, CX } = s);
    }
  }
  function legendes() {
    if (!actif) return;
    for (const c of document.querySelectorAll<HTMLCanvasElement>("canvas[data-legende]")) {
      const x = c.getContext("2d");
      if (!x) continue;
      /* Les dessins sont réglés sur 128 x 112 : une toile plus fine les agrandit d'autant. */
      const k = c.width / 128;
      x.setTransform(k, 0, 0, k, 0, 0);
      x.clearRect(0, 0, 128, 112);
      const d = c.dataset.legende;
      if (d === "billet") {
        x.scale(2, 2);
        dBillet(x, 32, 28, 64, 0, true);
      } else if (d === "carte") {
        x.scale(2, 2);
        dCarte(x, 32, 28, 56, 0, true);
      } else if (d === "aimant" || d === "potdevin") {
        x.scale(2, 2);
        (d === "aimant" ? dAimant : dPotDeVin)(x, 32, 28, 56);
      } else if (d && d in DESSIN) {
        const type = d as TypeObstacle;
        ctxMini(x, () => DESSIN[type]?.({ x: 0, z: 0.6, type }), type === "guichet" ? 205 : type === "peage" ? 225 : 300);
      }
    }
  }
  void document.fonts?.load("400 16px Bungee").then(legendes, () => {});
  legendes();

  /* ---------- Boucle ---------- */
  let der = performance.now();
  let image = 0;
  function boucle(now: number) {
    const dt = Math.min(0.05, (now - der) / 1000);
    der = now;
    if (etat !== "pause") maj(dt);
    if (etat !== "pause" || !figee) rendu(dt);
    figee = etat === "pause";
    image = requestAnimationFrame(boucle);
  }
  image = requestAnimationFrame(boucle);

  return {
    lancer,
    pause,
    reprendre,
    menu,
    adversaires(l) {
      autres = l;
      derCible = undefined;
    },
    legendes,
    arreter() {
      actif = false;
      finChargement.abort();
      rue3d?.detruire();
      cv.width = cv.height = 1;
      cancelAnimationFrame(image);
      clearTimeout(tBulle);
      observe.disconnect();
      theme.disconnect();
      schema.removeEventListener("change", couleurs);
      toile3d?.removeEventListener("webglcontextlost", surPerte);
      toile3d?.removeEventListener("webglcontextrestored", surRetour);
      document.removeEventListener("visibilitychange", visibilite);
      removeEventListener("keydown", clavier);
      scene.removeEventListener("pointerdown", appui);
      scene.removeEventListener("pointermove", glisse);
      removeEventListener("pointerup", lache);
      removeEventListener("pointercancel", lache);
    },
  };
}

/**
 * Le moteur de La course du rat : la rue en perspective, les obstacles, le rat et le contrôleur.
 * Avec une carte graphique, tout est en vraie 3D (src/components/jeux/decor3d/ et figurines-articulees.ts) : rue, obstacles,
 * mobilier, et le rat et le contrôleur articulés. Sans carte graphique, tout se dessine sur une toile 2D, les figurines
 * en planches de poses rendues avec le moteur 3D.
 * Règles et réglages : docs/design/course-du-rat/README.md. Le moteur ne connaît ni React ni le serveur :
 * la page lui donne ses éléments et reçoit les changements d'écran et la course finie.
 */
import { actionAppuyee } from "@/components/jeux/touches";
import { jouerEffet, type Effet } from "@/components/son/effets";
import { BRUME, creerRue3D, type Objet3D, type Ombre, type Pose as PoseImmeuble } from "@/components/jeux/decor3d/rue";
import { CONTROLEUR, creerFigurinesArticulees, RAT, type Articulee, type FigurinesArticulees, type Mouvement as MouvementFigurine } from "@/components/jeux/figurines-articulees";
import { ECHELLE_PLANCHE, POSES_CONTROLEUR, POSES_RAT, type Poses } from "./poses";

/* ---------- Réglages du jeu ---------- */
export const R = {
  vitesseDepart: 10, // couloirs par seconde au départ
  vitesseMax: 24, // atteinte vers 70 s
  rampe: 70, // secondes pour passer de l'une à l'autre
  ecartDepart: 1.2, // secondes entre deux rangées d'obstacles au départ
  ecartMin: 0.62, // à pleine vitesse
  parBillet: 10, // euros par billet
  bonusDuree: 8, // secondes de « Cote x2 »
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
type TypeObstacle = "factures" | "peage" | "guichet" | "fourgon";
type TypeObjet = TypeObstacle | "billet" | "carte";
/** x : le couloir (-1, 0, 1) ; v : la variante de l'objet (son modèle 3D). */
type Objet = { type: TypeObjet; x: number; z: number; y?: number; pris?: boolean; touche?: boolean; v?: number };
type Immeuble = { cote: number; z0: number; z1: number; h: number; mur: number; bout: number; store: number; nom: string; allume: number; etages: number; v: number };
type Meuble = { z: number; d: "lampe" | "arbre"; x: number; n?: number };

const TYPES: Record<TypeObstacle, { haut?: number; bas?: number; mur?: boolean; long?: number; fin: string }> = {
  factures: { haut: 0.55, fin: "Dans les factures" },
  peage: { bas: 0.98, fin: "Bloqué au péage" },
  guichet: { mur: true, fin: "Contre le guichet" },
  fourgon: { mur: true, long: 2.6, fin: "Contre le fourgon" },
};
const GESTE: Record<TypeObstacle, GesteCourse> = { factures: "saut", peage: "glisse", guichet: "cote", fourgon: "cote" };
const estObstacle = (o: Objet): o is Objet & { type: TypeObstacle } => o.type in TYPES;
const longueur = (o: Objet) => (o.type in TYPES ? (TYPES[o.type as TypeObstacle].long ?? 0) : 0);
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
    setTimeout(legendes, 0);
  }
  const theme = new MutationObserver(couleurs);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const schema = matchMedia("(prefers-color-scheme: dark)");
  schema.addEventListener("change", couleurs);

  /* ---------- Toile et projection ---------- */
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
  }
  const observe = new ResizeObserver(taille);
  observe.observe(cv);
  taille();
  couleurs();

  function P(x: number, y: number, z: number): Pt {
    const D = Math.max(0.2, z + CAM_D);
    const s = F / D;
    return { X: CX + x * s, Y: HZ + (CAM_H - y) * s, s, k: CAM_H / D };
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
  let rue3d = toile3d ? creerRue3D(toile3d, { facade: FACADE, voie: VOIE, route: ROUTE, forcer: forcer3d }) : null;
  if (toile3d && !rue3d) toile3d.hidden = true;
  // le rat et le contrôleur articulés, dans la même toile que la rue ; en attendant leurs modèles, les planches 2D
  let figs: FigurinesArticulees | null = rue3d ? creerFigurinesArticulees(rue3d.gl) : null;
  const corps3d: { rat: Articulee | null; ctrl: Articulee | null } = { rat: null, ctrl: null };
  const finChargement = new AbortController();
  if (figs) {
    figs.charger("/jeux/course-du-rat/rat.corps", RAT, finChargement.signal).then((m) => (corps3d.rat = m), () => {});
    figs.charger("/jeux/course-du-rat/controleur.corps", CONTROLEUR, finChargement.signal).then((m) => (corps3d.ctrl = m), () => {});
  }
  let mesure = { t: 0, n: 0 };
  function sansRue3d() {
    rue3d?.detruire();
    rue3d = null;
    figs = null;
    corps3d.rat = corps3d.ctrl = null;
    if (toile3d) toile3d.hidden = true;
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
  const DESSIN: Record<TypeObstacle, (ob: Objet) => void> = {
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
  function dCarte(c: CanvasRenderingContext2D, X: number, Y: number, s: number, t: number, plat: boolean) {
    const w = 0.5 * s,
      h = 0.4 * s,
      a = plat ? 1 : Math.cos(t * 3),
      ww = Math.max(1.5, Math.abs(a) * w);
    c.save();
    c.translate(X, Y);
    c.fillStyle = "#ffffff";
    c.shadowColor = "rgba(0,0,0,.25)";
    c.shadowBlur = s * 0.08;
    c.shadowOffsetY = s * 0.03;
    c.fillRect(-ww / 2, -h / 2, ww, h);
    c.shadowColor = "transparent";
    if (Math.abs(a) > 0.3) {
      c.strokeStyle = "#c62a1b";
      c.lineWidth = Math.max(1, s * 0.045);
      c.lineJoin = "round";
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-ww * 0.34, h * 0.22);
      c.lineTo(-ww * 0.08, -h * 0.02);
      c.lineTo(ww * 0.06, h * 0.1);
      c.lineTo(ww * 0.32, -h * 0.22);
      c.stroke();
      c.beginPath();
      c.moveTo(ww * 0.14, -h * 0.24);
      c.lineTo(ww * 0.33, -h * 0.23);
      c.lineTo(ww * 0.3, -h * 0.05);
      c.stroke();
    }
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
  const rat = { couloir: 0, avant: 0, x: 0, y: 0, vy: 0, glisse: 0, penche: 0, pas: 0, tombe: 0, recul: false };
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
    Object.assign(rat, { couloir: 0, avant: 0, x: 0, y: 0, vy: 0, glisse: 0, penche: 0, tombe: 0, recul: false });
    Object.assign(ctrl, { z: DERRIERE, x: 0, y: 0, glisse: 0, proche: 1.1, attrape: false }); // il s'annonce, puis laisse voir le rat
    chemin.length = 0;
    for (let z = 26; z < R.loin; z += R.vitesseDepart * R.ecartDepart) rangee(z, z < DEPART_LIBRE);
    prochaine = 4;
    majHud(true);
  }
  /** `milieu` : le couloir du départ reste libre, le temps de prendre le jeu en main. */
  function rangee(z: number, milieu = false) {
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
    if (t > 8 && Math.random() < 0.07) objets.push({ type: "carte", x: nlibre, z: z + 4, y: 0.55 });
    libre = nlibre;
  }

  type Mouvement = "gauche" | "droite" | "haut" | "bas";
  function geste(g: Mouvement) {
    if (etat !== "jeu") return;
    faire(g, false);
    if (indice && indice.g === (g === "haut" ? "saut" : g === "bas" ? "glisse" : "cote")) finIndice();
  }
  /** Le mouvement du rat, au doigt ou au clavier ; la démo de l'accueil le fait sans bruit. */
  function faire(g: Mouvement, muet: boolean) {
    const bruit = (n: string) => !muet && son(n);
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
    if (g === "haut" && rat.y <= 0) {
      rat.glisse = 0;
      rat.vy = 4 / R.saut;
      bruit("saut");
    }
    if (g === "bas") {
      if (rat.y > 0) rat.vy = -14;
      rat.glisse = R.glisse;
      bruit("glisse");
    }
  }
  /** Le rat suit son couloir, retombe de son saut et finit sa glissade. */
  function bougerRat(dt: number) {
    const avant = rat.x;
    rat.x += (rat.couloir - rat.x) * Math.min(1, dt * 16);
    rat.penche = (rat.x - avant) / Math.max(dt, 0.001) / 10;
    const g = (2 * (4 / R.saut)) / R.saut;
    if (rat.y > 0 || rat.vy > 0) {
      rat.vy -= g * dt;
      rat.y += rat.vy * dt;
      if (rat.y <= 0) {
        rat.y = 0;
        rat.vy = 0;
        if (etat === "jeu") son("atterrir");
      }
    }
    if (rat.glisse > 0) rat.glisse -= dt;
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
    if (vuTuto) return;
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
      majDemo(dt);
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
        const titre = finPar === "attrape" ? "Attrapé par le contrôleur" : TYPES[finPar as TypeObstacle].fin;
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
    bougerRat(dt);
    if (bonus > 0) {
      bonus -= dt;
      if (bonus <= 0) son("bonus-fin");
    }
    majControleur(dt, vit);
    prochaine -= d;
    if (prochaine <= 0) {
      rangee(R.loin);
      prochaine = vit * ecart() * (0.9 + Math.random() * 0.25);
    }
    for (const ob of objets) ob.z -= d;
    majIndice(dt);
    const hRat = rat.glisse > 0 ? 0.62 : 1.25;
    for (const ob of objets) {
      if (ob.pris) continue;
      if (ob.z > 0.45 || ob.z + longueur(ob) < -0.45) continue;
      const dx = Math.abs(ob.x - rat.x);
      if (ob.type === "billet" || ob.type === "carte") {
        const y = ob.y ?? 0;
        if (dx < 0.55 && y + 0.2 > rat.y && y - 0.2 < rat.y + hRat) {
          ob.pris = true;
          if (ob.type === "billet") {
            billets++;
            pts += R.parBillet * (bonus > 0 ? 2 : 1);
            son("billet");
          } else {
            bonus = R.bonusDuree;
            son("bonus");
          }
        }
        continue;
      }
      if (dx > 0.5 || ob.touche) continue;
      const ty = TYPES[ob.type];
      const heurte = ty.mur || (ty.haut !== undefined && rat.y < ty.haut) || (ty.bas !== undefined && rat.y + hRat > ty.bas);
      if (!heurte) continue;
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
    objets = objets.filter((ob) => ob.z + longueur(ob) > PRES + 0.3 && !ob.pris);
    majHud(false);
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
    rat.recul = !!ty && (!!ty.mur || ty.bas !== undefined);
    ctrl.attrape = true;
    ctrl.proche = 9;
    son(par === "attrape" ? "attrape" : "choc");
    vibrer(120);
    secousse = reduit.matches ? 0 : 0.35;
  }

  /* ---------- La scène 3D ---------- */
  const rgb1 = (r: RGB) => [r[0] / 255, r[1] / 255, r[2] / 255] as const;
  const TAILLE_FIGURINE = 0.7; // unités du monde par unité de sculpture
  const PROFONDEUR: Record<TypeObstacle, number> = { factures: 0.62, peage: 0.12, guichet: 0.9, fourgon: 2.6 };
  const scene3d = { immeubles: [] as PoseImmeuble[], objets: [] as Objet3D[], ombres: [] as Ombre[], lampes: [] as [number, number, number][] };
  /** Ce que la rue 3D doit dessiner à cette image : immeubles, obstacles, billets, mobilier, plaques, ombres, lampes. */
  function sceneRue() {
    const M = rue3d!.modeles;
    const { immeubles, objets: o3, ombres, lampes } = scene3d;
    immeubles.length = o3.length = ombres.length = lampes.length = 0;
    for (const k of ["g", "d"] as const) for (const b of rue[k]) if (b.z1 - dist > PRES - 1 && b.z0 - dist < R.loin + 12) immeubles.push({ cote: b.cote, z0: b.z0, v: b.v });
    const fige = reduit.matches;
    for (const ob of objets) {
      if (ob.z > BRUME.fin + 2 || ob.z + longueur(ob) < -2.8) continue;
      // un billet raté ne grossit pas jusqu'à l'écran
      if ((ob.type === "billet" || ob.type === "carte") && ob.z < -0.7) continue;
      const x = ob.x * VOIE;
      if (ob.type === "billet") o3.push({ m: M.billet, x, y: (ob.y ?? 0) + (fige ? 0 : Math.sin(tAff * 5 + ob.z) * 0.05), z: ob.z, a: fige ? 0 : tAff * 3.5 + ob.z * 0.3, e: 1.3 });
      else if (ob.type === "carte") o3.push({ m: M.carte, x, y: (ob.y ?? 0) + (fige ? 0 : Math.sin(tAff * 4 + ob.z) * 0.06), z: ob.z, a: fige ? 0 : tAff * 2.5, e: 1.25 });
      else {
        const l = M[ob.type];
        o3.push({ m: l[(ob.v ?? 0) % l.length], x, y: 0, z: ob.z });
        const d = PROFONDEUR[ob.type];
        if (ob.type === "fourgon") for (const zz of [0.5, 1.4, 2.2]) ombres.push({ x, z: ob.z + zz, r: 0.72, a: 0.26 });
        else ombres.push({ x, z: ob.z + d / 2, r: ob.type === "peage" ? 0.75 : 0.62, a: ob.type === "peage" ? 0.14 : 0.26 });
      }
    }
    for (const m of mobilier(dist)) {
      if (m.z < -CAM_D + 1 || m.z > BRUME.fin + 2) continue;
      if (m.d === "lampe") {
        o3.push({ m: M.lampadaire, x: m.x, y: 0.12, z: m.z, a: m.x > 0 ? 0 : Math.PI });
        ombres.push({ x: m.x, z: m.z, r: 0.22, a: 0.22, y: 0.13 });
        if (m.z > -2) lampes.push([m.x - Math.sign(m.x) * 0.42, 2.8, m.z]);
      } else {
        o3.push({ m: M.arbres[(m.n ?? 0) % M.arbres.length], x: m.x, y: 0.12, z: m.z, a: m.x > 0 ? 0 : Math.PI });
        ombres.push({ x: m.x - Math.sign(m.x) * 0.12, z: m.z, r: 0.7, a: 0.2, y: 0.13 });
      }
    }
    for (const pl of plaques(dist)) o3.push({ m: M.plaque, x: pl.x, y: 0, z: pl.z });
    const e = Math.max(0.35, 1 - rat.y / 2.2);
    ombres.push({ x: rat.x * VOIE, z: 0.05, r: 0.36 * e + 0.08, a: 0.34 * e });
    const ec = Math.max(0.35, 1 - ctrl.y / 2.2);
    if (ctrl.z > -CAM_D + 0.6) ombres.push({ x: ctrl.x * VOIE, z: ctrl.z + 0.05, r: 0.42 * ec, a: 0.3 * ec });
    lampes.sort((a, b) => a[2] - b[2]);
    return scene3d;
  }
  /** Le mouvement du rat articulé : foulée au rythme de la course, saut groupé, glissade, chute, coup d'œil en arrière. */
  let regardRat = 0;
  function poseRat(dt: number) {
    const tour = Math.PI / 4; // 8 pas de planche = une foulée complète
    let glisse = 0;
    if (rat.glisse > 0) glisse = Math.min(1, (R.glisse - rat.glisse) / 0.1, rat.glisse / 0.1);
    const groupe = Math.min(1, Math.max(0, rat.y / 0.45));
    const proche = ctrl.z > -3 && rat.tombe <= 0 && rat.glisse <= 0 && rat.y <= 0;
    const cible = proche ? (ctrl.x >= rat.x ? -0.95 : 0.95) * (0.8 + 0.2 * Math.sin(tAff * 2.3)) : 0;
    regardRat += (cible - regardRat) * Math.min(1, dt * 7);
    const chute = rat.tombe > 0 ? Math.min(1.25, rat.tombe * 3.2) * (rat.recul ? -0.9 : 1) : 0.1;
    const recul = rat.tombe > 0 && rat.recul ? Math.min(0.45, rat.tombe * 2.2) : 0;
    const m: MouvementFigurine = { phi: rat.pas * tour, foulee: rat.tombe > 0 ? Math.max(0, 1 - rat.tombe * 3) : 1, groupe, glisse, chute, regard: regardRat };
    const penche = Math.max(-1, Math.min(1, rat.penche));
    return { x: rat.x * VOIE, y: rat.y, z: -recul, taille: TAILLE_FIGURINE, roulis: -penche * 0.3, lacet: -penche * 0.2, mouvement: m, flash: 0 };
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
    if (rue3d?.perdue()) sansRue3d();
    if (rue3d && !forcer3d) {
      mesure.t += dt;
      mesure.n++;
      if (mesure.t > 3) {
        if (mesure.t / mesure.n > 1 / 22) sansRue3d();
        mesure = { t: 0, n: 0 };
      }
    }
    const ambiance = { nuit, fond: rgb1(brumeRGB), ciel: rgb1(hex(nuit ? "#0e1214" : "#cfd8dd")), sol: rgb1(hex(S.trottoir)), decalage: [dx, dy] as const };
    const cam = { W, H, dpr: Math.min(2, devicePixelRatio || 1), F, HZ, camH: CAM_H, camD: CAM_D };
    if (rue3d) {
      rue3d.dessiner(cam, dist, sceneRue(), ambiance);
      if (figs && corps3d.ctrl && ctrl.z > -CAM_D + 0.6) figs.dessiner(corps3d.ctrl, { x: ctrl.x * VOIE, y: ctrl.y, z: ctrl.z, taille: TAILLE_FIGURINE * 0.92, mouvement: mouvementControleur() }, cam, nuit, ambiance.decalage);
      if (figs && corps3d.rat) figs.dessiner(corps3d.rat, poseRat(dt), cam, nuit, ambiance.decalage);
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
        } else DESSIN[ob.type](ob);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  /* ---------- Le haut de l'écran de jeu ---------- */
  let derCible: Adversaire | null | undefined;
  let tBulle: ReturnType<typeof setTimeout> | undefined;
  function majHud(force: boolean) {
    champ.pts.textContent = enEurosJeu(pts);
    champ.billets.textContent = String(billets);
    champ.bonus.classList.toggle("vu", bonus > 0);
    if (bonus > 0) champ.bonus.style.setProperty("--reste", `${(bonus / R.bonusDuree) * 100}%`);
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
    Object.assign(rat, { couloir: 0, x: 0, y: 0, glisse: 0, tombe: 0 });
    Object.assign(ctrl, { attrape: false, z: -9, proche: 0 });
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
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, 128, 112);
      const d = c.dataset.legende;
      if (d === "billet") {
        x.setTransform(2, 0, 0, 2, 0, 0);
        dBillet(x, 32, 28, 64, 0, true);
      } else if (d === "carte") {
        x.setTransform(2, 0, 0, 2, 0, 0);
        dCarte(x, 32, 28, 56, 0, true);
      } else if (d === "controleur") {
        const m = POSES_CONTROLEUR["course-2"],
          e = ECHELLE_PLANCHE;
        if (img.ctrl.complete && img.ctrl.naturalWidth) {
          const k = 104 / m[3];
          x.drawImage(img.ctrl, m[0] * e, m[1] * e, m[2] * e, m[3] * e, 64 - (m[2] * k) / 2, 4, m[2] * k, m[3] * k);
        }
      } else if (d && d in DESSIN) {
        const type = d as TypeObstacle;
        ctxMini(x, () => DESSIN[type]({ x: 0, z: 0.6, type }), type === "guichet" ? 205 : type === "peage" ? 225 : 300);
      }
    }
  }
  img.ctrl.addEventListener("load", legendes);
  void document.fonts?.load("400 16px Bungee").then(legendes, () => {});
  legendes();

  /* ---------- Boucle ---------- */
  let der = performance.now();
  let image = 0;
  function boucle(now: number) {
    const dt = Math.min(0.05, (now - der) / 1000);
    der = now;
    if (etat !== "pause") maj(dt);
    rendu(dt);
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
      rue3d?.liberer();
      cancelAnimationFrame(image);
      clearTimeout(tBulle);
      observe.disconnect();
      theme.disconnect();
      schema.removeEventListener("change", couleurs);
      document.removeEventListener("visibilitychange", visibilite);
      removeEventListener("keydown", clavier);
      scene.removeEventListener("pointerdown", appui);
      scene.removeEventListener("pointermove", glisse);
      removeEventListener("pointerup", lache);
      removeEventListener("pointercancel", lache);
    },
  };
}

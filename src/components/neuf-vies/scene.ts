/**
 * Les neuf vies : ce qu'on voit. La caméra, le Chat animé, les prises et leurs habitants, les voisins, la fumée et les poussières.
 * Les maisons viennent du chantier (./chantier.ts), la lumière de ./lumieres.ts, le dessin de src/components/jeux/ville3d/.
 */
import { adresseVisage, preparerVisage } from "@/components/figurines/visage-jeu";
import type { NomExpression } from "@/lib/expressions";
import { Maille } from "@/components/jeux/ville3d/briques";
import { creerMoteur3D, placer, type Envoi, type Figurine, type Lampe, type Matrice, type Modele3D, type Objet, type Rond } from "@/components/jeux/ville3d/moteur";
import * as V from "@/components/jeux/ville3d/ville";
import { PROPORTIONS } from "@/lib/figurines-animees";
import type { Chat, Evenement, Partie } from "@/lib/neuf-vies/jeu";
import { alea, R, type Plat } from "@/lib/neuf-vies/parcours";
import { Chantier, FOND, type Batie } from "./chantier";
import { lumiereA } from "./lumieres";

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Les voisins à leur fenêtre (dans l'ordre de `Voisin.qui`), et ceux qui attendent à la porte de chaque terrasse. */
export const VOISINS = ["ours", "parrain", "nain", "gobelin"] as const;
const HOTES = ["nain", "gobelin", "parrain", "ours"] as const;
export type IdFigurine = "chat" | (typeof VOISINS)[number];

/** Ce que le visage du Chat raconte : il souffre, il a peur quand il tombe, il s'éclate quand il file. */
function humeur(c: Chat, salto: boolean): NomExpression {
  if (c.porte) return "attendri";
  if (c.sonne > 0) return "ko";
  if (c.invul > 0) return "inquiet";
  if (salto) return "rire";
  if (!c.sol && !c.mur) return c.vy < -11 ? "peur" : c.vy > 0 ? "content" : "neutre";
  if (c.mur && !c.sol) return "effort";
  return "neutre";
}
/** Le Chat garde sa silhouette de figurine : à cette taille, une trop grosse tête cacherait ses pattes. */
const CHAT = { ...PROPORTIONS.chat, tete: 1.22, corps: 1 };
/** La traînée de l'élan s'efface en ce temps-là, en secondes. */
const TRAINEE = 0.38;
const DEBOUT = { angle: 0.6, jA: 0, jB: 0, ecrase: 0, penche: 0, regard: 0, z: 0.2 };

/** La hauteur du record d'un ami : une guirlande tendue en travers. */
export type Marque = { y: number };
type Pigeon = { x: number; s: number; vole: number };
type Souffle = { z?: number; v?: number; vy?: number; g?: number; d?: number; r?: number; c?: number[]; a?: number; dur?: number; plat?: boolean };
type Poussiere = { x: number; y: number; z: number; vx: number; vy: number; g: number; t: number; d: number; r: number; c: number[]; a: number; dur: number };

export type Scene = {
  /** La taille de l'image, en pixels de la toile. */
  taille: (l: number, h: number) => void;
  nouvelle: (p: Partie, amis?: Marque[]) => void;
  /** Dessiner la suite, dt secondes plus tard. `fixe` : la caméra est tout de suite à sa place, et tout est bâti d'avance. */
  rendre: (dt: number, o?: { fixe?: boolean; econome?: boolean }) => void;
  evenement: (e: Evenement) => void;
  /** Un point de la scène en pixels de l'écran, pour les bulles et les repères des amis. */
  projeter: (x: number, y: number, z: number, l: number, h: number) => [number, number];
  charger: (id: IdFigurine) => Promise<void>;
  trous: () => number;
  perdue: () => boolean;
  logiciel: boolean;
  detruire: () => void;
};

/** La scène sur cette toile ; null si l'appareil ne sait pas dessiner en 3D. */
export function creerScene(toile: HTMLCanvasElement): Scene | null {
  const moteur = creerMoteur3D(toile);
  if (!moteur) return null;
  const m3 = moteur;
  const modeles: Partial<Record<IdFigurine, Modele3D>> = {};
  const prises = new Map<string, Envoi>();
  const petits = new Map<string, Envoi>();
  /** Un petit objet, sculpté une seule fois. */
  const petit = (nom: string, f: (m: Maille) => void) => {
    let o = petits.get(nom);
    if (!o) {
      const m = new Maille();
      f(m);
      petits.set(nom, (o = m3.mailler(m)));
    }
    return o;
  };
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cam = { x: 0, y: 0, D: 20, demiL: 6, demiH: 10, decale: 0.13 };
  const pigeons = new WeakMap<Plat, Pigeon[]>();
  let partie: Partie | null = null;
  let chantier: Chantier<Envoi> | null = null;
  let poussieres: Poussiere[] = [];
  let marques: Marque[] = [];
  let anim = { ...DEBOUT };
  let secousse = 0;
  /** La traînée de l'élan : là où il vient de passer. Le salto : ce qu'il reste à tourner. */
  let trainee: { x: number; y: number; t: number; n: number }[] = [];
  let salto = 0;
  let temps = 0;
  let VP: Matrice | null = null;

  function taille(l: number, h: number) {
    toile.width = l;
    toile.height = h;
    const a = l / h;
    if (a < 0.85) {
      cam.demiL = 5.42;
      cam.demiH = cam.demiL / a;
      cam.D = 21;
      cam.decale = 0.13;
    } else {
      cam.demiH = 8.1;
      cam.demiL = cam.demiH * a;
      if (cam.demiL < 5.6) {
        cam.demiL = 5.6;
        cam.demiH = 5.6 / a;
      }
      cam.D = 19;
      cam.decale = 0.12;
    }
  }
  const prise = (p: Plat) => {
    const w = Math.round(p.w * 4) / 4,
      cle = p.genre + w + ":" + (p.graine % 4);
    let o = prises.get(cle);
    if (!o) {
      const m = new Maille();
      V.PRISES[p.genre](m, w, alea((p.graine % 4) + 11), p.graine % 4);
      prises.set(cle, (o = m3.mailler(m)));
    }
    return o;
  };

  function nouvelle(p: Partie, amis: Marque[] = []) {
    partie = p;
    chantier?.raser();
    chantier = new Chantier(p, m3.mailler);
    poussieres = [];
    trainee = [];
    salto = 0;
    marques = amis;
    cam.y = p.c.y + cam.demiH * cam.decale + 1;
    cam.x = 0;
    anim = { ...DEBOUT };
  }

  const souffler = (n: number, x: number, y: number, o: Souffle = {}) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        v = (o.v || 2) * (0.4 + Math.random());
      poussieres.push({
        x,
        y,
        z: o.z ?? 0.4,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * (o.plat ? 0.35 : 1) + (o.vy || 0),
        g: o.g || 0,
        t: 0,
        d: (o.d || 0.5) * (0.7 + Math.random() * 0.6),
        r: (o.r || 0.16) * (0.6 + Math.random() * 0.8),
        c: o.c || [0.8, 0.78, 0.9],
        a: o.a ?? 0.7,
        dur: o.dur || 0,
      });
    }
  };
  function evenement(e: Evenement) {
    if (e.type === "saut") souffler(5, e.x, e.y + 0.05, { plat: true, v: 1.6, r: 0.17, a: 0.5 });
    if (e.type === "mur") souffler(6, e.x, e.y, { v: 1.8, r: 0.12 });
    if (e.type === "pose" && e.force > 0.35) souffler(8, e.x, e.y + 0.06, { plat: true, v: 2.6, r: 0.2, a: 0.55 });
    if (e.type === "pose") for (const p of pigeons.get(e.plat) ?? []) if (!p.vole) p.vole = 0.001 + Math.random() * 0.12;
    if (e.type === "store") souffler(8, e.x, e.y, { plat: true, v: 3, r: 0.14, c: [1, 0.85, 0.8], a: 0.6 });
    if (e.type === "craque") souffler(9, e.x, e.y - 0.2, { v: 1.5, g: -9, r: 0.08, c: [0.6, 0.54, 0.68], a: 1, dur: 1, d: 0.7 });
    // L'élan : des étincelles qui passent du bleu à l'or, et un salto à partir du troisième cran.
    if (e.type === "elan") {
      souffler(3 + e.n * 2, e.x, e.y + 0.15, { v: 1.6 + e.n * 0.5, r: 0.1 + e.n * 0.012, c: couleurElan(e.n), a: 0, d: 0.35 + e.n * 0.05 });
      if (e.n >= 3 && !calme) salto = 1;
    }
    if (e.type === "sardine") souffler(9, e.x, e.y, { v: 3, r: 0.12, c: [0.65, 0.88, 1], a: 0, d: 0.4 });
    if (e.type === "vie") souffler(20, e.x, e.y, { v: 3.4, r: 0.17, c: [1, 0.85, 0.45], a: 0, d: 0.8 });
    if (e.type === "touche") {
      souffler(12, e.x, e.y, { v: 4, r: 0.13, c: [1, 0.92, 0.7], a: 0, d: 0.35 });
      secousse = 0.35;
    }
    if (e.type === "perdue") {
      souffler(26, e.x, e.y, { v: 4, vy: 3, r: 0.5, c: [0.8, 0.83, 0.97], a: 0.6, d: 0.9 });
      // Ses sardines lui échappent
      if (e.sardines) souffler(e.sardines, e.x, e.y + 0.6, { v: 5, vy: 6, r: 0.13, c: [0.65, 0.88, 1], a: 0, d: 0.9 });
      secousse = 0.3;
    }
    if (e.type === "depose") souffler(12, e.x, e.y + 0.4, { v: 2.4, r: 0.2, c: [1, 0.95, 0.75], a: 0, d: 0.7 });
  }

  const couleurElan = (n: number) => {
    const u = Math.max(0, Math.min(1, (n - 1) / (R.elanMax - 1)));
    return [mix(0.35, 1, u), mix(0.6, 0.72, u), mix(1, 0.25, u)];
  };
  function animer(dt: number, c: Chat) {
    const a = anim,
      k = (v: number) => 1 - Math.exp(-v * dt),
      vit = Math.abs(c.vx) / R.course;
    let angle = c.sens * 0.55,
      jA = 0,
      jB = 0,
      ecrase = Math.sin(temps * 2.4) * 0.012,
      penche = 0,
      regard = Math.sin(temps * 0.7) * 0.18,
      vite = 16;
    if (c.porte) {
      angle = c.sens * 0.5;
      jA = 0.5;
      jB = 0.25;
      penche = Math.sin(temps * 5) * 0.08;
      regard = 0;
    } else if (c.sonne > 0) {
      angle = a.angle + dt * 16;
      penche = 0.25 * Math.sin(temps * 30);
      jA = 0.8;
      jB = -0.8;
      vite = 60;
    } else if (c.mur && !c.sol) {
      angle = c.mur * 1.25;
      penche = -c.mur * 0.12;
      jA = 0.75;
      jB = 0.15;
      ecrase = -0.05;
      regard = -c.mur * 0.55;
      vite = 24;
    } else if (!c.sol) {
      angle = c.sens * 1.0;
      const v = Math.max(-1, Math.min(1, c.vy / 17));
      ecrase = v > 0 ? v * 0.24 : -v * 0.08;
      jA = v > 0 ? 0.95 : 0.45;
      jB = v > 0 ? -0.75 : -0.25;
      penche = -c.sens * vit * 0.12 * (v > 0 ? 1 : -0.4);
      regard = 0;
    } else if (vit > 0.12) {
      angle = c.sens * 1.08;
      const p = c.pas * 2.35;
      jA = Math.sin(p) * 0.95 * Math.min(1, vit * 1.3);
      jB = -jA;
      ecrase = Math.abs(Math.cos(p)) * 0.05 - 0.02;
      penche = -c.sens * 0.13 * vit;
      regard = 0;
      vite = 40;
    }
    if (c.sol && c.reception < 0.3) ecrase -= (0.15 + 0.28 * c.choc) * Math.cos((c.reception / 0.3) * Math.PI * 0.5) * (1 - c.reception / 0.3);
    // En montant, il passe devant les balcons, puis se pose dessus : rien ne le cache jamais.
    const zv = c.porte ? 1.2 : c.mur && !c.sol ? 0.95 : !c.sol && c.vy > -2 ? 1.3 : 0.25;
    a.z += (zv - a.z) * k(zv > a.z ? 26 : 13);
    a.angle += (angle - a.angle) * k(c.sonne > 0 ? 60 : 15);
    a.jA += (jA - a.jA) * k(vite);
    a.jB += (jB - a.jB) * k(vite);
    a.ecrase += (ecrase - a.ecrase) * k(30);
    a.penche += (penche - a.penche) * k(14);
    a.regard += (regard - a.regard) * k(6);
  }

  function rendre(dt: number, { fixe = false, econome = false }: { fixe?: boolean; econome?: boolean } = {}) {
    if (!partie || !chantier) return;
    temps += dt;
    const c = partie.c,
      P = partie.p,
      bati = chantier,
      objets: Objet[] = [],
      figurines: Figurine[] = [],
      ronds: Rond[] = [],
      lampes: Lampe[] = [];
    // La vue le devance un peu quand il file vers le haut.
    const vise = Math.max((c.porte ? c.porte.y1 : c.y) + cam.demiH * cam.decale + (fixe || c.porte ? 0 : Math.max(0, Math.min(1.6, (c.vy - 10) * 0.09))), partie.brume + cam.demiH * 0.62),
      k = 1 - Math.exp(-(vise > cam.y ? 7.5 : 5) * dt);
    cam.y += (vise - cam.y) * (dt > 0 ? k : 0);
    cam.x += (c.x * 0.1 - cam.x) * (1 - Math.exp(-3 * dt));
    if (fixe) cam.y = vise;
    bati.avancer(cam, fixe);
    animer(dt, c);
    secousse = Math.max(0, secousse - dt);
    salto = c.sol || c.mur || c.porte || c.sonne > 0 ? 0 : Math.max(0, salto - dt / 0.36);
    if (dt > 0) {
      trainee = trainee.filter((p) => (p.t += dt) < TRAINEE);
      // Quatre points par image, pour un ruban sans trou même quand il file.
      if (c.elan > 1 && !c.porte && !calme)
        for (let i = 3; i >= 0; i--) trainee.push({ x: c.x - (c.vx * dt * i) / 4, y: c.y + 0.75 - (c.vy * dt * i) / 4, t: (dt * i) / 4, n: c.elan });
    }
    const cy = cam.y,
      vu = (y: number, d = 0) => Math.abs(y - cy) < cam.demiH * 1.2 + 2 + d;
    const ajouterMaison = (m: Batie<Envoi>, coef = 1, sansOmbre = false) => {
      if (m.y1 < cy - cam.demiH * 1.4 - 2 || m.y0 > cy + cam.demiH * 1.4 + 3) return;
      objets.push({ maille: m.maille, sansOmbre });
      for (const f of m.feux) if (vu(f.y)) ronds.push(coef === 1 ? f : { ...f, c: f.c.map((v) => v * coef) });
      for (const l of m.lampes) lampes.push(l);
    };
    for (const m of bati.maisons.values()) ajouterMaison(m);
    for (const s of bati.cotes) for (const m of s.baties) ajouterMaison(m, 0.7, s.z < 0);
    for (const s of bati.lointains) for (const m of s.baties) objets.push({ maille: m.maille, sansOmbre: true });

    for (const p of P.plats) {
      if (!vu(p.y, 2)) continue;
      const dy = p.dy,
        tremble = p.genre === "fragile" && p.tombe && p.tombe < R.craque ? Math.sin(temps * 70) * 0.035 : 0;
      const dep: Objet = {
        maille: prise(p),
        M: placer(
          p.x + tremble,
          p.y + dy * (p.genre === "corde" ? 0 : 1) - (p.genre === "store" || p.genre === "corde" ? 0 : Math.max(0, p.sag) * 0.12),
          0,
          tremble * 0.8 + (p.genre === "panier" ? -p.vx * 0.02 : 0),
        ),
      };
      if (p.genre === "corde") dep.pli = [Math.abs(c.x - p.x) < p.w / 2 + 0.5 && Math.abs(c.y - p.y) < 2.5 ? c.x : p.x, p.sag * 0.55, 1.5];
      if (p.genre === "store") dep.M = placer(p.x, p.y - Math.max(-0.12, p.sag * 0.3), 0, 0, 0, 1, 1 - Math.max(-0.3, Math.min(0.75, p.sag)) * 0.55, 1);
      objets.push(dep);
      if (p.genre === "panier")
        objets.push({
          maille: petit("cable", (m) => {
            m.peindre("#e8d3a0", { brille: 0.2 });
            m.tube(
              [
                [-5, 0.05, 0],
                [0, 0, 0],
                [5, 0.05, 0],
              ],
              0.03,
              5,
            );
          }),
          M: placer(0, p.y + 3.32, -0.75),
        });
      if (p.genre === "cheminee") {
        objets.push({ maille: petit("souche", (m) => V.souche(m, alea(4))), M: placer(p.fx, p.y, 0) });
        lampes.push({ x: p.fx, y: p.y + 1.7, z: -0.4, r: 4, c: [2.2, 0.95, 0.3] });
        ronds.push({ x: p.fx, y: p.y + 1.6, z: -0.7, r: 1.1, c: [0.7, 0.32, 0.1], a: 0 });
        for (let i = 0; i < 20; i++) {
          const u = (temps * 0.42 + i / 20) % 1,
            s = Math.sin(i * 7.3 + temps * 1.4) * (0.15 + u * 0.35),
            f = Math.min(1, u * 5) * (1 - u * u) * 0.8;
          ronds.push({
            x: p.fx + s,
            y: p.y + 1.5 + u * (p.fh - 0.6),
            z: -0.75,
            r: 0.44 + u * 0.7,
            c: [mix(1, 0.72, u * 1.6 > 1 ? 1 : u * 1.6), mix(0.74, 0.72, u), mix(0.6, 0.95, u)].map((v) => v * f),
            a: f,
            dur: 0.6,
          });
        }
      }
      if (p.genre === "balcon" && p.graine % 5 === 0) {
        let deux = pigeons.get(p);
        if (!deux) pigeons.set(p, (deux = [0, 1].map((i) => ({ x: (i - 0.3) * 0.75 + (p.graine % 3) * 0.2, s: i ? 1 : -1, vole: 0 }))));
        for (const g of deux) {
          if (g.vole) g.vole += dt;
          if (g.vole > 2.2) continue;
          const v = Math.max(0, g.vole),
            x = p.x + g.x + g.s * v * 4.5,
            y = p.y + v * 3.4 + v * v * 1.2;
          objets.push({
            maille: g.vole ? petit("pigeonV", (m) => V.pigeon(m, true)) : petit("pigeon", (m) => V.pigeon(m)),
            M: placer(
              x,
              y + (g.vole ? 0 : Math.abs(Math.sin(temps * 3 + g.x * 9)) * 0.012),
              0.15 + v,
              g.vole ? g.s * 0.35 : 0,
              g.s > 0 ? 0 : Math.PI,
              1.15,
              g.vole ? 1.15 * (0.65 + 0.6 * Math.abs(Math.sin(temps * 26))) : 1.15,
              1.15,
            ),
          });
        }
      } else if ((p.genre === "balcon" || p.genre === "toit") && p.graine % 5 === 1)
        objets.push({
          maille: petit("dort" + (p.graine % 2), (m) => V.chat(m, "dort", p.graine % 2 ? "#4a4660" : "#e7e2ee", p.graine % 2 ? "#efeaf5" : "#ffffff")),
          M: placer(p.x + 0.3, p.y, -0.75, 0, 0.2, 1.05, 1.05 + Math.sin(temps * 1.8) * 0.02, 1.05),
        });
      if (p.genre === "terrasse") {
        const x = bati.porte(p.y),
          n = p.relais;
        objets.push({ maille: petit("porte", V.porte), M: placer(x, p.y, FOND) });
        lampes.push({ x, y: p.y + 1.8, z: 0.2, r: 6, c: [2.4, 1.25, 0.42] });
        ronds.push({ x, y: p.y + 1.6, z: -1.2, r: 2.6, c: [0.32, 0.19, 0.06], a: 0 });
        objets.push({ maille: petit("fanions", (m) => V.fanions(m, 9.6)), M: placer(0, p.y + 4.6, -1.1) });
        for (const s of [-1, 1]) {
          const lx = p.x + s * (p.w / 2 - 0.5);
          objets.push({
            maille: petit("lampadaire", (m) => {
              m.peindre("#2c2a3a", { brille: 0.7 });
              m.tour(
                0,
                0,
                0,
                [
                  [0.16, 0],
                  [0.1, 0.12],
                  [0.045, 0.2],
                  [0.045, 1.9],
                  [0.09, 1.95],
                ],
                8,
              );
              m.peindre("#ffcf7a", { braise: 1 });
              m.boule(0, 2.12, 0, 0.19, 0.2, 0.19, 10);
            }),
            M: placer(lx, p.y, -1.0),
          });
          lampes.push({ x: lx, y: p.y + 2.1, z: -0.8, r: 4.5, c: [1.7, 0.9, 0.3] });
          ronds.push({ x: lx, y: p.y + 2.12, z: -0.7, r: 1.2, c: [0.7, 0.4, 0.14], a: 0 });
        }
        objets.push({ maille: petit("assis", (m) => V.chat(m, "assis", "#e88a3a", "#fff6ea")), M: placer(x + 1.75, p.y, -0.85, 0, -0.35, 1.15) });
        if (n !== undefined) {
          const id = HOTES[n % HOTES.length],
            modele = modeles[id];
          if (modele)
            figurines.push({
              modele,
              reglage: PROPORTIONS[id],
              x,
              y: p.y,
              z: -0.95,
              angle: Math.max(-0.7, Math.min(0.7, (c.x - x) * 0.25)),
              ecrase: Math.sin(temps * 2.2) * 0.012,
              taille: 0.62,
              teinte: [1.05, 0.95, 0.85],
              humeur: { nom: "content", t: temps * 1000 },
            });
        }
      }
    }
    for (const s of P.savates)
      if (vu(s.y, 2)) {
        const b = s.braise;
        objets.push({ maille: petit("voisin", V.fenetreVoisin), M: placer(s.x, s.y, FOND), braise: 0.03 + b * 1.0 });
        const id = VOISINS[s.qui],
          modele = modeles[id];
        if (b > 0.05) {
          lampes.push({ x: s.x, y: s.y + 1, z: 0, r: 5, c: [2.8 * b, 1.5 * b, 0.5 * b] });
          ronds.push({ x: s.x, y: s.y + 1, z: -1, r: 2.4, c: [0.4 * b, 0.24 * b, 0.08 * b], a: 0 });
          if (modele) {
            const lance = s.etat === "lance" ? Math.sin(Math.min(1, s.t / 0.25) * Math.PI) : 0;
            figurines.push({
              modele,
              reglage: PROPORTIONS[id],
              x: s.x,
              y: s.y,
              z: -1.1,
              angle: Math.max(-0.9, Math.min(0.9, (c.x - s.x) * 0.3)),
              ecrase: Math.sin(temps * 13) * 0.02,
              penche: Math.sin(temps * 11) * 0.05 - lance * 0.25 * Math.sign(c.x - s.x || 1),
              taille: 0.56 * Math.min(1, 0.3 + b * 0.8),
              teinte: [1.1, 0.95, 0.8],
              humeur: { nom: "crie", t: temps * 1000, qui: 1 },
            });
          }
        }
      }
    for (const s of P.sardines)
      if (vu(s.y)) {
        const u = s.prise ? Math.min(1, s.prise / 0.25) : 0;
        if (u >= 1) continue;
        const y = s.y + Math.sin(temps * 2.6 + s.x * 2) * 0.09 + u * 0.8;
        objets.push({
          maille: petit("sardine", V.sardine),
          M: placer(s.x, y, 0.1, Math.sin(temps * 2.6 + s.x * 2) * 0.16, Math.sin(temps * 1.7 + s.y) * 0.7, 1.15 * (1 - u)),
          sansOmbre: true,
        });
        ronds.push({ x: s.x, y, z: 0, r: 0.62, c: [0.1, 0.17, 0.25].map((v) => v * (1 - u)), a: 0 });
      }
    for (const t of partie.tirs) objets.push({ maille: petit("savate", V.savate), M: placer(t.x, t.y, t.z, -t.t * 14 * Math.sign(t.vx || 1), 0, 1.5) });
    for (const m of marques) if (vu(m.y)) objets.push({ maille: petit("fanions", (q) => V.fanions(q, 9.6)), M: placer(0, m.y + 0.3, -1.25) });

    // Le Chat, et le petit fantôme qui le remonte
    let ch = [1, 1, 1.08]; // les lampes d'à côté l'éclairent
    for (const l of lampes) {
      const d = Math.hypot(l.x - c.x, l.y - c.y - 1, l.z),
        f = Math.max(0, 1 - d / l.r);
      if (f > 0) ch = ch.map((v, i) => v + l.c[i] * f * f * 0.2);
    }
    if (modeles.chat && !partie.fini) {
      const blink = c.invul > 0 && !c.porte && c.sonne <= 0 ? 0.28 * (0.5 + 0.5 * Math.sin(temps * 22)) : 0;
      figurines.push({
        modele: modeles.chat,
        reglage: CHAT,
        x: c.x + c.decX,
        y: c.y + c.decY,
        z: anim.z,
        angle: anim.angle,
        jA: anim.jA,
        jB: anim.jB,
        ecrase: anim.ecrase,
        penche: anim.penche - (salto ? c.sens * TAU * (1 - salto) : 0),
        regard: anim.regard,
        taille: 0.68,
        teinte: ch,
        humeur: { nom: humeur(c, salto > 0), t: temps * 1000 },
        flash: blink,
      });
    }
    if (c.porte) {
      const y = c.y - 0.28;
      objets.push({
        maille: petit("fantome", (m) => V.chat(m, "vole", "#dfe9ff", "#ffffff", 0.42)),
        M: placer(c.x, y, anim.z + 0.1, Math.sin(temps * 6) * 0.1, c.sens > 0 ? 0 : Math.PI, 1.35),
        sansOmbre: true,
      });
      ronds.push({ x: c.x, y: y + 0.3, z: 0.2, r: 2, c: [0.2, 0.25, 0.4], a: 0 });
      if (!calme) souffler(1, c.x - c.sens * 0.5, y, { v: 0.6, r: 0.1, c: [0.9, 0.95, 1], a: 0, d: 0.7 });
    }

    for (const p of trainee) {
      const f = 1 - p.t / TRAINEE,
        fort = (p.n - 1) / (R.elanMax - 1);
      ronds.push({ x: p.x, y: p.y, z: 0.1, r: 0.25 + 0.5 * f, c: couleurElan(p.n).map((v) => v * f * Math.min(1.5, dt * 30) * (0.2 + 0.24 * fort)), a: 0 });
    }
    poussieres = poussieres.filter((p) => (p.t += dt) < p.d);
    for (const p of poussieres) {
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.4 * dt;
      if (!p.g) p.vy *= 1 - 2.4 * dt;
      const f = 1 - p.t / p.d;
      ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r * (p.dur ? 1 : 1.5 - 0.5 * f), c: p.c.map((v) => v * (p.a ? p.a : 1) * f), a: p.a * f, dur: p.dur });
    }
    lampes.sort((a, b) => Math.hypot(a.x, a.y - cy) - Math.hypot(b.x, b.y - cy));
    const s = calme ? 0 : secousse,
      vue = { ...cam, x: cam.x + Math.sin(temps * 61) * s * 0.3, y: cam.y + Math.sin(temps * 47) * s * 0.3 };
    VP = m3.dessiner({
      cam: vue,
      amb: lumiereA(cy),
      objets,
      figurines,
      ronds,
      lampes,
      hBrume: partie.brume,
      t: temps,
      econome: econome && !fixe,
      lune: [cam.demiL * (toile.width > toile.height ? 0.5 : 0.42) - cam.x * 0.6, cam.demiH * 0.6],
    });
  }
  /** Un point de la scène en pixels de l'écran (pour les bulles et les repères des amis). */
  function projeter(x: number, y: number, z: number, l: number, h: number): [number, number] {
    if (!VP) return [0, 0];
    const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
    return [(((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w) * 0.5 + 0.5) * l, (0.5 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) * 0.5) * h];
  }
  const charger = async (id: IdFigurine) => {
    modeles[id] ??= await m3.charger(adresseVisage(id), preparerVisage(id, calme));
  };
  return { taille, nouvelle, rendre, evenement, projeter, charger, trous: () => chantier?.trous(cam) ?? 0, perdue: m3.perdue, logiciel: m3.logiciel, detruire: m3.detruire };
}

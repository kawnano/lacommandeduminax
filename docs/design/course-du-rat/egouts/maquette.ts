/**
 * Maquette jouable : La course du rat descend dans les égouts (proposition au PO, 22/12).
 * Le PO : « est-ce que ce serait pas mieux de descendre plutôt que monter ? ». Une plaque ouverte dans la rue :
 * on passe dessus, on plonge. En bas, le monde du rat : un tunnel voûté en briques, des rigoles d'eau, des lampes,
 * ses propres obstacles (canard en plastique à sauter, tuyau bas à glisser, grille à éviter) et des billets qui valent
 * double. Au bout, l'échelle : on remonte dans la rue.
 * Tout le reste vient du jeu : la rue 3D, ses obstacles, les billets, le rat articulé.
 * Construite par construire.mjs (un seul fichier JS, à côté de rat.corps).
 */
import { creerRue3D, type Objet3D, type Ombre } from "../../../../src/components/jeux/decor3d/rue";
import { Maillage, hex, melange } from "../../../../src/components/jeux/decor3d/maillage";
import { creerFigurinesArticulees, RAT, type Articulee, type Mouvement } from "../../../../src/components/jeux/figurines-articulees";

/* ---------- Réglages ---------- */
const VOIE = 1.3,
  ROUTE = 2.05,
  FACADE = 3.0;
const CAM_H = 3.2,
  CAM_D = 5,
  PIEDS = 0.8;
const R = {
  vitesseDepart: 11,
  vitesseMax: 17,
  rampe: 90,
  gravite: 32,
  saut: 9,
  glisse: 0.62,
  loin: 70,
  egout: 190, // longueur d'un passage sous terre (environ 15 s)
  iris: 0.42, // durée de la fermeture (puis de l'ouverture) du rond noir
};
const TAILLE = 0.7,
  TUNNEL = 12;

/* ---------- Les modèles des égouts ---------- */
const C = {
  blanc: hex("#f7f4ec"),
  creme: hex("#efe4cc"),
  rouge: hex("#d63a2a"),
  jaune: hex("#f2c230"),
  orange: hex("#ec8a2a"),
  noir: hex("#1d2733"),
  brique: hex("#c9744f"),
  brique2: hex("#b8623f"),
  pierre: hex("#a79c8a"),
  eau: hex("#5fc2b4"),
  rouille: hex("#8a4f33"),
  lampe: hex("#ffd98a"),
};
const rond = (r: number, n = 16, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)] as const);
const roulis = (a: number) =>
  [
    [Math.cos(a), Math.sin(a), 0],
    [-Math.sin(a), Math.cos(a), 0],
    [0, 0, 1],
  ] as const;

/** Un morceau de tunnel de 12 : sol de pierre, rigoles, murs et voûte en briques, arcs clairs, tuyaux, lampes. */
function tunnel(): Maillage {
  const m = new Maillage();
  const L = TUNNEL,
    X = 2.45,
    BAS = 1.6,
    RV = X; // voûte en plein cintre posée sur les murs
  // le sol en dalles, deux rigoles d'eau entre les couloirs
  for (let i = 0; i < 8; i++) m.boite([0, -0.05, i * 1.5 + 0.75], [X, 0.05, 0.74], i % 2 ? C.pierre : melange(C.pierre, C.blanc, 0.12), 0.02);
  for (const x of [-0.65, 0.65]) m.boite([x, 0.004, L / 2], [0.11, 0.006, L / 2], C.eau, 0.004, { g: 0.95 });
  // les murs et la voûte, en bandes de briques
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) m.boite([s * (X + 0.1), k * 0.4 + 0.2, L / 2], [0.1, 0.2, L / 2], k % 2 ? C.brique : C.brique2, 0.01);
    m.boite([s * (X - 0.12), 0.12, L / 2], [0.12, 0.12, L / 2], melange(C.pierre, C.noir, 0.15), 0.03);
  }
  const n = 12;
  const arc = (rayon: number, z: number, dz: number, couleur: (i: number) => readonly [number, number, number], r: number) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI,
        a1 = ((i + 1) / n) * Math.PI,
        am = (a0 + a1) / 2;
      const c = 2 * rayon * Math.sin((a1 - a0) / 2);
      m.boite([Math.cos(am) * rayon, BAS + Math.sin(am) * rayon, z], [0.1, c / 2 + 0.015, dz], couleur(i), r, { axes: roulis(am) });
    }
  };
  arc(RV + 0.1, L / 2, L / 2, (i) => (i % 2 ? C.brique : C.brique2), 0.01);
  // les arcs de pierre claire, deux par morceau : ils défilent et donnent la vitesse
  for (const z of [0.2, 6.2]) {
    for (const s of [-1, 1]) m.boite([s * (X - 0.02), BAS / 2, z], [0.1, BAS / 2, 0.18], C.creme, 0.03);
    arc(RV - 0.02, z, 0.18, () => C.creme, 0.03);
  }
  // les tuyaux le long des murs (rouge, jaune) et au plafond (vert d'eau), avec leurs colliers
  for (const [x, y, r, coul] of [
    [X - 0.2, 1.25, 0.13, C.rouge],
    [-X + 0.18, 0.8, 0.1, C.jaune],
    [0.9, BAS + RV - 0.3, 0.12, hex("#5aa9a0")],
  ] as const) {
    m.prisme(rond(r, 14, x, y), 0, L, coul, coul, { g: 0.6 });
    const sombre = melange(coul, C.noir, 0.35);
    for (const z of [3, 9]) m.prisme(rond(r + 0.025, 14, x, y), z - 0.05, z + 0.05, sombre, sombre, { g: 0.4 });
  }
  // les lampes grillagées, une à gauche, une à droite
  for (const [s, z] of [
    [-1, 3],
    [1, 9],
  ] as const) {
    m.boite([s * (X - 0.08), 1.95, z], [0.08, 0.05, 0.08], C.noir, 0.02);
    m.boule([s * (X - 0.22), 1.86, z], 0.12, C.lampe, { g: 0.6, lum: 1 });
    for (const dz of [-0.13, 0.13]) m.boite([s * (X - 0.22), 1.86, z + dz], [0.13, 0.13, 0.008], C.noir, 0.004);
  }
  return m;
}
/** Le fond du passage : un mur, et trois échelles sous la lumière de trois plaques. */
function sortie(): Maillage {
  const m = new Maillage();
  m.boite([0, 2.2, 0.3], [2.6, 2.6, 0.3], C.brique2, 0.02);
  for (const x of [-1.3, 0, 1.3]) {
    m.boite([x, 2.0, -0.06], [0.42, 2.0, 0.05], melange(C.lampe, C.blanc, 0.4), 0.02, { lum: 0.9 });
    for (const s of [-0.24, 0.24]) m.boite([x + s, 1.9, -0.14], [0.035, 1.9, 0.035], C.rouille, 0.02);
    for (let k = 0; k < 9; k++) m.boite([x, 0.25 + k * 0.42, -0.14], [0.24, 0.022, 0.022], C.rouille, 0.01);
  }
  return m;
}
/** Le canard en plastique géant, à sauter. */
function canard(): Maillage {
  const m = new Maillage();
  m.boule([0, 0.3, 0.35], 0.32, C.jaune, { g: 0.8 }, 3);
  m.boule([0, 0.32, 0.62], 0.2, C.jaune, { g: 0.8 }, 3);
  m.boule([0, 0.66, 0.24], 0.2, C.jaune, { g: 0.8 }, 3);
  m.boite([0, 0.63, 0.04], [0.1, 0.04, 0.08], C.orange, 0.04, { g: 0.6 });
  for (const x of [-0.09, 0.09]) m.boule([x, 0.73, 0.08], 0.035, C.noir, { g: 0.9 });
  return m;
}
/** Le tuyau bas qui traverse le couloir, à glisser dessous ; une vanne rouge au milieu. */
function tuyau(): Maillage {
  const m = new Maillage();
  const vert = hex("#5aa9a0");
  m.prisme(rond(0.17, 16, 0.08, 1.2), -0.65, 0.65, vert, vert, { g: 0.6 }, "x");
  for (const x of [-0.58, 0.58]) {
    m.boite([x, 0.6, 0.08], [0.05, 0.6, 0.05], C.rouille, 0.02);
    m.prisme(rond(0.21, 16, 0.08, 1.2), x - 0.04, x + 0.04, C.rouille, C.rouille, { g: 0.4 }, "x");
  }
  m.prisme(rond(0.2, 16, 0, 1.2), -0.15, -0.1, C.rouge, C.rouge, { g: 0.6 }, "z");
  return m;
}
/** La grille rouillée, à éviter. */
function grille(): Maillage {
  const m = new Maillage();
  m.boite([0, 0.04, 0.1], [0.6, 0.04, 0.12], C.rouille, 0.02);
  m.boite([0, 1.78, 0.1], [0.6, 0.05, 0.08], C.rouille, 0.02);
  for (const s of [-1, 1]) m.boite([s * 0.6, 0.9, 0.1], [0.05, 0.9, 0.06], C.rouille, 0.02);
  for (let i = 0; i < 7; i++) m.boite([-0.45 + i * 0.15, 0.9, 0.1], [0.025, 0.86, 0.025], melange(C.rouille, C.noir, 0.2), 0.012);
  m.boite([0, 0.9, 0.1], [0.58, 0.03, 0.03], C.rouille, 0.012);
  return m;
}
/** La plaque d'égout ouverte dans la rue : le trou qui luit, le couvercle poussé de côté, des flèches qui y mènent. */
function plaqueOuverte(): Maillage {
  const m = new Maillage();
  m.prisme(rond(0.52, 24), 0, 0.025, hex("#59636a"), hex("#6d777e"), { g: 0.4 }, "y");
  m.prisme(rond(0.43, 24), 0.025, 0.03, hex("#101315"), hex("#101315"), {}, "y");
  m.prisme(rond(0.3, 24), 0.03, 0.034, hex("#2f8a80"), hex("#3fa596"), { g: 0.8 }, "y");
  // le couvercle relevé, appuyé sur le bord du trou
  m.prisme(rond(0.42, 24, 0, 0.4), 0.56, 0.61, hex("#69737a"), hex("#7c868c"), { g: 0.4 }, "z");
  for (const z of [-0.12, 0, 0.12]) m.boite([z, 0.4, 0.55], [0.035, 0.3, 0.01], hex("#4c555b"), 0.005);
  // trois flèches jaunes au sol qui y mènent
  for (let k = 0; k < 3; k++) {
    const z = -1.0 - k * 0.8;
    const pts = [
      [-0.26, z - 0.28],
      [-0.26, z - 0.42],
      [0, z - 0.14],
      [0.26, z - 0.42],
      [0.26, z - 0.28],
      [0, z],
    ] as const;
    m.prisme(pts, 0.005, 0.014, C.jaune, C.jaune, {}, "y");
  }
  return m;
}
/* ---------- Le monde ---------- */
type Sorte = "factures" | "peage" | "guichet" | "billet" | "trou" | "canard" | "tuyau" | "grille" | "sortie";
type Chose = { s: Sorte; l: number; z: number; y?: number; v?: number; pris?: boolean; touche?: boolean };
const LONG: Partial<Record<Sorte, number>> = { guichet: 0.9, factures: 0.6, peage: 0.15, canard: 0.7, tuyau: 0.2, grille: 0.2 };

const toile = document.querySelector<HTMLCanvasElement>("canvas")!;
const rue3d = creerRue3D(toile, { facade: FACADE, voie: VOIE, route: ROUTE, forcer: true });
const ecran = (id: string) => document.getElementById(id)!;
if (!rue3d) {
  ecran("sans-3d").hidden = false;
  throw new Error("WebGL2 indisponible");
}
const M = rue3d.modeles;
const P = {
  tunnel: rue3d.poser(tunnel()),
  sortie: rue3d.poser(sortie()),
  canard: rue3d.poser(canard()),
  tuyau: rue3d.poser(tuyau()),
  grille: rue3d.poser(grille()),
  trou: rue3d.poser(plaqueOuverte()),
};
const figs = creerFigurinesArticulees(rue3d.gl)!;
let ratM: Articulee | null = null;
void figs.charger("rat.corps", RAT).then((m) => (ratM = m));

let graine = Number(new URLSearchParams(location.search).get("graine") ?? 7) || 7;
const alea = () => {
  graine = (graine * 16807) % 2147483647;
  return graine / 2147483647;
};
const pioche = <T,>(l: readonly T[]) => l[Math.floor(alea() * l.length)];

/* ---------- État ---------- */
let W = 0,
  H = 0,
  F = 0,
  HZ = 0;
function taille() {
  W = innerWidth;
  H = innerHeight;
  const dpr = Math.min(2, devicePixelRatio || 1);
  toile.width = Math.round(W * dpr);
  toile.height = Math.round(H * dpr);
  F = Math.min(H * 0.8, (W * 0.94 * CAM_D) / 4.1);
  HZ = H * PIEDS - (CAM_H * F) / CAM_D;
}
addEventListener("resize", taille);
taille();

let etat: "menu" | "jeu" | "fin" = "menu";
let monde: "rue" | "egout" = "rue";
/** Le passage d'un monde à l'autre : le rond noir se ferme sur le rat, puis s'ouvre ailleurs. */
let passage: { vers: "rue" | "egout"; t: number } | null = null;
let dist = 0,
  t = 0,
  vit = 0,
  pts = 0,
  billets = 0,
  prochain = 0,
  finEgout = 0,
  sansTrou = 0,
  secousse = 0,
  tAff = 0;
let choses: Chose[] = [];
const rat = { couloir: 0, x: 0, y: 0, vy: 0, glisse: 0, pas: 0, tombe: 0, penche: 0, plonge: 0 };
const rue = { g: [] as { z0: number; v: number }[], d: [] as { z0: number; v: number }[], zg: -8, zd: -6.7 };

/* ---------- Ce qui arrive ---------- */
function motifRue(s: number) {
  const couloirs = [-1, 0, 1];
  const libre = pioche(couloirs);
  for (const l of couloirs.filter((c) => c !== libre)) if (alea() < 0.75) choses.push({ s: pioche(["factures", "peage", "guichet", "factures"] as const), l, z: s, v: Math.floor(alea() * 4) });
  // de temps en temps, dans le couloir libre, une plaque ouverte au bout des billets
  if (++sansTrou >= 3 && alea() < 0.6 && s > 40) {
    sansTrou = 0;
    for (let k = 0; k < 3; k++) choses.push({ s: "billet", l: libre, z: s - 6 + k * 1.6, y: 0.45 });
    choses.push({ s: "trou", l: libre, z: s + 1 });
    return s + vit * 1.2;
  }
  for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: libre, z: s - 2 + k * 1.6, y: 0.45 });
  return s + vit * 0.95;
}
function motifEgout(s: number) {
  if (s > finEgout - 14) return finEgout + 999;
  const couloirs = [-1, 0, 1];
  const libre = pioche(couloirs);
  for (const l of couloirs.filter((c) => c !== libre)) if (alea() < 0.7) choses.push({ s: pioche(["canard", "tuyau", "grille", "canard"] as const), l, z: s });
  // sous terre, plus de billets : le magot du rat
  for (let k = 0; k < 6; k++) choses.push({ s: "billet", l: libre, z: s - 3 + k * 1.4, y: 0.45 });
  return s + vit * 0.9;
}

function nouvellePartie() {
  dist = 0;
  t = 0;
  pts = 0;
  billets = 0;
  sansTrou = 1;
  choses = [];
  monde = "rue";
  passage = null;
  Object.assign(rat, { couloir: 0, x: 0, y: 0, vy: 0, glisse: 0, tombe: 0, penche: 0, plonge: 0 });
  vit = R.vitesseDepart;
  prochain = 24;
  if (new URLSearchParams(location.search).has("trou")) choses.push({ s: "trou", l: 0, z: 9 });
  hud();
}
function changerDeMonde(vers: "rue" | "egout") {
  monde = vers;
  choses = [];
  rat.y = vers === "egout" ? 1.6 : 0;
  rat.vy = vers === "egout" ? -2 : 7;
  rat.plonge = 0;
  rat.glisse = 0;
  if (vers === "egout") {
    finEgout = dist + R.egout;
    prochain = dist + 18;
    choses.push({ s: "sortie", l: 0, z: finEgout });
  } else {
    prochain = dist + 22;
    sansTrou = 0; // pas de plaque juste à la sortie
    // la rue a continué sans nous : on la reconstruit devant
    rue.zg = rue.zd = dist - 8;
    rue.g = [];
    rue.d = [];
  }
}

/* ---------- Gestes ---------- */
function geste(g: "gauche" | "droite" | "haut" | "bas") {
  if (etat !== "jeu" || rat.tombe > 0 || passage) return;
  if (g === "gauche" || g === "droite") {
    const n = rat.couloir + (g === "gauche" ? -1 : 1);
    if (n < -1 || n > 1) return;
    rat.couloir = n;
    rat.penche = g === "gauche" ? -1 : 1;
  } else if (g === "haut") {
    if (rat.y <= 0.02) {
      rat.vy = R.saut;
      rat.glisse = 0;
    }
  } else {
    if (rat.y > 0.02) rat.vy = Math.min(rat.vy, -18);
    rat.glisse = R.glisse;
  }
}
addEventListener("keydown", (e) => {
  const k = { ArrowLeft: "gauche", KeyA: "gauche", KeyQ: "gauche", ArrowRight: "droite", KeyD: "droite", ArrowUp: "haut", KeyW: "haut", KeyZ: "haut", Space: "haut", ArrowDown: "bas", KeyS: "bas" }[e.code] as Parameters<typeof geste>[0] | undefined;
  if (k) {
    e.preventDefault();
    geste(k);
  }
});
let doigt: { x: number; y: number } | null = null;
toile.addEventListener("pointerdown", (e) => (doigt = { x: e.clientX, y: e.clientY }));
toile.addEventListener("pointermove", (e) => {
  if (!doigt) return;
  const dx = e.clientX - doigt.x,
    dy = e.clientY - doigt.y;
  if (Math.hypot(dx, dy) < 28) return;
  geste(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : dy < 0 ? "haut" : "bas");
  doigt = null;
});
addEventListener("pointerup", () => (doigt = null));

/* ---------- Le pilote (?auto, pour filmer) : prend les plaques ouvertes, évite le reste ---------- */
const pilote = new URLSearchParams(location.search).has("auto");
function piloter() {
  const devant = (l: number, a: number, b: number) => choses.filter((c) => c.l === l && c.z - dist > a && c.z - dist < b && !c.pris);
  const mur = (l: number) => devant(l, -0.6, 8).some((c) => c.s === "guichet" || c.s === "grille" || ((c.s === "factures" || c.s === "canard" || c.s === "peage" || c.s === "tuyau") && c.z - dist < 2.5));
  for (const c of devant(Math.round(rat.x), -0.3, 3)) {
    if ((c.s === "factures" || c.s === "canard") && rat.y <= 0.02 && c.z - dist < 2.9) return geste("haut");
    if ((c.s === "peage" || c.s === "tuyau") && rat.glisse <= 0 && c.z - dist < 2.4) return geste("bas");
  }
  if (Math.abs(rat.x - rat.couloir) > 0.1) return;
  const trou = choses.find((c) => c.s === "trou" && c.z - dist > 1 && c.z - dist < 22);
  if (trou && trou.l !== rat.couloir) {
    const n = rat.couloir + Math.sign(trou.l - rat.couloir);
    if (!mur(n)) return geste(n < rat.couloir ? "gauche" : "droite");
  }
  if (devant(rat.couloir, -0.6, 8).some((c) => c.s === "guichet" || c.s === "grille")) for (const n of [rat.couloir - 1, rat.couloir + 1]) if (n >= -1 && n <= 1 && !mur(n)) return geste(n < rat.couloir ? "gauche" : "droite");
}

/* ---------- La partie ---------- */
function perdre(raison: string) {
  etat = "fin";
  rat.tombe = 0.001;
  secousse = 0.35;
  ecran("raison").textContent = raison;
  setTimeout(() => {
    ecran("score-fin").textContent = `${Math.floor(pts)} €`;
    ecran("fin").hidden = false;
  }, 900);
}
const RAISONS: Partial<Record<Sorte, string>> = { guichet: "Contre le guichet", factures: "Dans les factures", peage: "Bloqué au péage", canard: "Sur le canard", tuyau: "Contre le tuyau", grille: "Contre la grille" };
function maj(dt: number) {
  if (monde === "rue")
    for (const [k, zk] of [
      ["g", "zg"],
      ["d", "zd"],
    ] as const) {
      while (rue[zk] < dist + R.loin + 12) {
        const v = Math.floor(alea() * rue3d!.largeurs.length);
        rue[k].push({ z0: rue[zk], v });
        rue[zk] += rue3d!.largeurs[v] + (alea() < 0.18 ? 1.1 : 0);
      }
      rue[k] = rue[k].filter((b) => b.z0 + 8 - dist > -CAM_D - 6);
    }
  if (etat === "menu") {
    dist += 6 * dt;
    rat.pas += dt * 10;
    return;
  }
  if (etat === "fin") {
    rat.tombe += dt;
    rat.y = Math.max(0, rat.y + rat.vy * dt);
    rat.vy -= R.gravite * dt;
    return;
  }
  t += dt;
  vit = R.vitesseDepart + (R.vitesseMax - R.vitesseDepart) * Math.min(1, t / R.rampe);
  const d = vit * dt;
  dist += d;
  pts += d;
  rat.pas += dt * (8 + vit * 0.55);

  // le passage : le rond se ferme sur le rat, on change de monde, il se rouvre
  if (passage) {
    passage.t += dt;
    if (passage.vers === "egout" && monde === "rue") rat.plonge = Math.min(1, rat.plonge + dt * 3);
    if (passage.t >= R.iris && monde !== passage.vers) changerDeMonde(passage.vers);
    if (passage.t >= R.iris * 2) passage = null;
  }
  if (!passage) while (prochain < dist + R.loin) prochain = monde === "rue" ? motifRue(prochain) : motifEgout(prochain);
  if (pilote) piloter();

  rat.x += (rat.couloir - rat.x) * Math.min(1, dt * 14);
  rat.penche *= Math.max(0, 1 - dt * 8);
  if (rat.glisse > 0) rat.glisse -= dt;
  if (rat.plonge > 0) rat.y = -rat.plonge * 1.4;
  else {
    rat.vy -= R.gravite * dt;
    rat.y += rat.vy * dt;
    if (rat.y <= 0) {
      rat.y = 0;
      rat.vy = 0;
    }
  }

  if (passage) return hud();
  // la sortie : le mur du fond arrive, on monte à l'échelle
  if (monde === "egout" && finEgout - dist < 1.5) {
    passage = { vers: "rue", t: 0 };
    return hud();
  }
  const hRat = rat.glisse > 0 ? 0.62 : 1.25;
  for (const c of choses) {
    if (c.pris || c.s === "sortie") continue;
    const z = c.z - dist;
    const long = LONG[c.s] ?? 0;
    if (z > 0.45 || z + long < -0.45) continue;
    const dx = Math.abs(c.l - rat.x);
    if (c.s === "billet") {
      if (dx < 0.55 && Math.abs((c.y ?? 0) - (rat.y + 0.5)) < 0.75) {
        c.pris = true;
        billets++;
        pts += 10 * (monde === "egout" ? 2 : 1);
      }
      continue;
    }
    if (c.s === "trou") {
      // on passe dessus en courant (pas en sautant) : on plonge
      if (dx < 0.3 && Math.abs(z) < 0.3 && rat.y < 0.1) {
        c.pris = true;
        passage = { vers: "egout", t: 0 };
      }
      continue;
    }
    if (dx > 0.5 || c.touche) continue;
    const bas = c.s === "peage" || c.s === "tuyau";
    const heurte = c.s === "guichet" || c.s === "grille" ? rat.y < 1.8 : c.s === "factures" ? rat.y < 0.55 : c.s === "canard" ? rat.y < 0.6 : bas && rat.y + hRat > 0.98 && rat.y < 1.6;
    if (heurte) {
      c.touche = true;
      if (pilote) continue; // le pilote filme : il ne perd jamais
      perdre(RAISONS[c.s] ?? "");
      return;
    }
  }
  choses = choses.filter((c) => c.z + (LONG[c.s] ?? 0) - dist > -CAM_D - 1 && !c.pris);
  hud();
}

/* ---------- Affichage ---------- */
let affiche = "";
function hud() {
  const s = `${Math.floor(pts)} €|${billets}`;
  if (s === affiche) return;
  affiche = s;
  ecran("pts").textContent = `${Math.floor(pts)} €`;
  ecran("billets").textContent = String(billets);
}
const voile = ecran("iris");
function iris() {
  // le rond, de tout l'écran à rien (fermeture sur le rat), puis l'inverse (ouverture)
  if (!passage) {
    voile.style.opacity = "0";
    return;
  }
  const k = passage.t < R.iris ? 1 - passage.t / R.iris : (passage.t - R.iris) / R.iris;
  const r = Math.max(0, k * k * Math.hypot(W, H) * 0.75);
  voile.style.opacity = "1";
  voile.style.background = `radial-gradient(circle at 50% ${H * PIEDS - 40}px, transparent ${r}px, #0d0f10 ${r + 1}px)`;
}
const objets: Objet3D[] = [],
  ombres: Ombre[] = [],
  lampes: [number, number, number][] = [];
function rendu(dt: number) {
  tAff += dt;
  const sous = monde === "egout";
  document.body.classList.toggle("sous", sous);
  const cam = { W, H, dpr: Math.min(2, devicePixelRatio || 1), F, HZ, camH: CAM_H, camD: CAM_D };
  objets.length = ombres.length = lampes.length = 0;
  if (sous) {
    // le tunnel, par morceaux de 12 qui se répètent, jusqu'au mur du fond
    const reste = dist % TUNNEL;
    for (let z = -reste - TUNNEL; z < 66 && z + dist < finEgout; z += TUNNEL) {
      objets.push({ m: P.tunnel, x: 0, y: 0, z });
      for (const [lx, lz] of [
        [-2.2, 3],
        [2.2, 9],
      ])
        if (z + lz > -3 && lampes.length < 8) lampes.push([lx, 1.86, z + lz]);
    }
  }
  for (const c of choses) {
    const z = c.z - dist;
    if (z > 64 || z + (LONG[c.s] ?? 0) < -CAM_D) continue;
    const x = c.l * VOIE;
    if (c.s === "billet") {
      if (z < -0.7) continue;
      objets.push({ m: M.billet, x, y: (c.y ?? 0) + Math.sin(tAff * 5 + c.z) * 0.05, z, a: tAff * 3.5 + c.z * 0.3, e: 1.3 });
    } else if (c.s === "sortie") objets.push({ m: P.sortie, x: 0, y: 0, z });
    else if (c.s === "trou") objets.push({ m: P.trou, x, y: 0, z });
    else if (c.s === "canard" || c.s === "tuyau" || c.s === "grille") {
      objets.push({ m: P[c.s], x, y: 0, z, a: c.s === "canard" ? Math.sin(tAff * 2 + c.z) * 0.2 : 0 });
      ombres.push({ x, z: z + 0.3, r: 0.55, a: 0.3 });
    } else {
      const l = M[c.s];
      objets.push({ m: l[(c.v ?? 0) % l.length], x, y: 0, z });
      ombres.push({ x, z: z + 0.3, r: 0.62, a: 0.24 });
    }
  }
  if (rat.plonge <= 0) ombres.push({ x: rat.x * VOIE, z: 0.05, r: 0.42 * Math.max(0.4, 1 - rat.y / 2.2), a: 0.32 });
  const immeubles = sous ? [] : [...rue.g.map((b) => ({ cote: -1, z0: b.z0, v: b.v })), ...rue.d.map((b) => ({ cote: 1, z0: b.z0, v: b.v }))];
  let dx = 0,
    dy = 0;
  if (secousse > 0) {
    secousse -= dt;
    dx = (Math.random() - 0.5) * secousse * 22;
    dy = (Math.random() - 0.5) * secousse * 22;
  }
  const noir = [0.06, 0.07, 0.065] as const;
  const ambiance = sous ? { nuit: true, fond: noir, ciel: noir, sol: noir, decalage: [dx, dy] as const } : { nuit: false, fond: [0.894, 0.91, 0.918] as const, ciel: [0.81, 0.85, 0.87] as const, sol: [0.82, 0.84, 0.86] as const, decalage: [dx, dy] as const };
  rue3d!.dessiner(cam, dist, { immeubles, objets, ombres, lampes, sansRue: sous }, ambiance);
  if (ratM && rat.plonge < 1) {
    let glisse = 0;
    if (rat.glisse > 0) glisse = Math.min(1, (R.glisse - rat.glisse) / 0.1, rat.glisse / 0.1);
    const m: Mouvement = {
      phi: rat.pas * (Math.PI / 4),
      foulee: rat.tombe > 0 ? Math.max(0, 1 - rat.tombe * 3) : 1,
      groupe: Math.min(1, Math.max(rat.plonge, rat.y / 0.45)),
      glisse,
      chute: rat.tombe > 0 ? Math.min(1.25, rat.tombe * 3.2) : 0.1,
      regard: 0,
    };
    figs.dessiner(ratM, { x: rat.x * VOIE, y: rat.y, z: 0, taille: TAILLE, roulis: -rat.penche * 0.3, lacet: -rat.penche * 0.2, mouvement: m }, cam, sous, ambiance.decalage);
  }
  iris();
}

let avant = performance.now();
function boucle(maintenant: number) {
  const dt = Math.min(0.05, (maintenant - avant) / 1000);
  avant = maintenant;
  maj(dt);
  rendu(dt);
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

const egoutTout = new URLSearchParams(location.search).has("egout");
for (const id of ["courir", "rejouer"])
  ecran(id).addEventListener("click", () => {
    ecran("menu").hidden = true;
    ecran("fin").hidden = true;
    nouvellePartie();
    etat = "jeu";
    // ?egout : la partie commence sous terre (pour regarder les égouts tout de suite)
    if (egoutTout) passage = { vers: "egout", t: R.iris };
    toile.focus();
  });

/**
 * Maquette jouable : La course du rat descend dans les égouts (proposition au PO, 22/12).
 * Le PO : « est-ce que ce serait pas mieux de descendre plutôt que monter ? ». Une plaque ouverte dans la rue, rare :
 * on passe dessus, on plonge. En bas, le monde louche du rat : un tunnel voûté en briques, des rigoles d'eau, des lampes,
 * et ses obstacles (bonneteau à sauter, écran de crypto à glisser dessous, vendeur à l'imperméable et machine à sous
 * à éviter), des billets qui valent double. Au bout, un jet d'eau te propulse : la plaque saute, tu ressors dans la rue.
 * Retouches du PO : 18h39 « des trucs shady », « beaucoup moins d'égouts », « quelques bus en haut pour la hauteur » ;
 * 19h11 descente et remontée plus belles « sans impacter la fluidité de la run », des bonus « avec plus d'animation et
 * d'effets visuels, qui ressortent bien ». La course ne s'arrête jamais : les passages se jouent pendant qu'on avance.
 * Les effets (halos, étincelles, gouttes, passages) se dessinent sur une toile 2D posée sur la 3D : peu coûteux.
 * Construite par construire.mjs (un seul fichier JS, à côté de rat.corps).
 */
import { creerRue3D, type Objet3D, type Ombre } from "../../../../src/components/jeux/decor3d/rue";
import { creerFigurinesArticulees, RAT, type Articulee, type Mouvement } from "../../../../src/components/jeux/figurines-articulees";
import { hex } from "../../../../src/components/jeux/decor3d/maillage";
import { C } from "../../../../src/components/jeux/decor3d/formes";
import * as Eg from "../../../../src/components/jeux/decor3d/egouts";
import * as Bu from "../../../../src/components/jeux/decor3d/bus";
import * as Bo from "../../../../src/components/jeux/decor3d/bonus";

const { TUNNEL } = Eg,
  { TOIT, BUS, RAMPE } = Bu;
const Mo = { ...Eg, ...Bu, ...Bo, C, hex };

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
  egout: new URLSearchParams(location.search).has("court") ? 45 : 190, // longueur d'un passage sous terre (environ 15 s ; ?court pour filmer)
  descente: 0.5, // le rat plonge, la caméra tombe avec lui dans le trou noir ; puis il atterrit en bas
  montee: 0.42, // le jet d'eau le propulse vers le rond de jour ; puis il jaillit de la plaque
  aimant: 7,
  x2: 8,
  bonus: 0.14, // chance d'un bonus dans un motif, quand aucun n'est actif
};
const TAILLE = 0.7,
  ENTRE_PLAQUES = 380; // au moins ça de rue entre deux plaques ouvertes (environ 25 s)
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Le monde ---------- */
type Bonus = "aimant" | "cote" | "potdevin";
type Sorte = "factures" | "peage" | "guichet" | "billet" | "trou" | "bonneteau" | "crypto" | "vendeur" | "machine" | "bus" | "rampe" | "geyser" | "bouche" | "couvercle" | Bonus;
type Chose = { s: Sorte; l: number; z: number; y?: number; v?: number; vy?: number; pris?: boolean; touche?: boolean; vole?: number };
const LONG: Partial<Record<Sorte, number>> = { guichet: 0.9, factures: 0.6, peage: 0.15, bonneteau: 0.62, crypto: 0.2, vendeur: 0.5, machine: 0.7, bus: BUS };
/** Ce qui se saute, ce qui se glisse dessous, ce qui s'évite. */
const SAUTER = new Set<Sorte>(["factures", "bonneteau"]),
  GLISSER = new Set<Sorte>(["peage", "crypto"]),
  EVITER = new Set<Sorte>(["guichet", "vendeur", "machine"]),
  BONUS = new Set<Sorte>(["aimant", "cote", "potdevin"]);
const TEINTE: Record<Bonus, string> = { aimant: "255,90,70", cote: "255,206,84", potdevin: "120,230,150" };

const toile = document.querySelector<HTMLCanvasElement>("#jeu")!;
const fx = document.querySelector<HTMLCanvasElement>("#effets")!;
const g2 = fx.getContext("2d")!;
const rue3d = creerRue3D(toile, { facade: FACADE, voie: VOIE, route: ROUTE, forcer: true });
const ecran = (id: string) => document.getElementById(id)!;
if (!rue3d) {
  ecran("sans-3d").hidden = false;
  throw new Error("WebGL2 indisponible");
}
const M = rue3d.modeles;
const poser = rue3d.poser;
const P = {
  tunnel: poser(Mo.tunnel()),
  geyser: [poser(Mo.geyser(0)), poser(Mo.geyser(1))],
  bonneteau: poser(Mo.bonneteau()),
  crypto: poser(Mo.crypto()),
  piece: poser(Mo.piece()),
  vendeur: poser(Mo.vendeur()),
  machine: [poser(Mo.machine(0)), poser(Mo.machine(1))],
  trou: poser(Mo.plaqueOuverte()),
  bouche: poser(Mo.bouche()),
  couvercle: Array.from({ length: 8 }, (_, i) => poser(Mo.couvercle((i / 8) * Math.PI))),
  bus: [Mo.bus(Mo.hex("#7fc4b0"), Mo.C.creme), Mo.bus(Mo.hex("#f2c230"), Mo.C.rouge), Mo.bus(Mo.hex("#f6c3bb"), Mo.hex("#22396b"))].map(poser),
  rampe: poser(Mo.rampe()),
  aimant: poser(Mo.aimant()),
  cote: poser(Mo.cote()),
  potdevin: poser(Mo.potDeVin()),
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
const lisse = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/* ---------- État ---------- */
let W = 0,
  H = 0,
  F = 0,
  HZ = 0,
  DPR = 1;
function taille() {
  W = innerWidth;
  H = innerHeight;
  DPR = Math.min(2, devicePixelRatio || 1);
  for (const t of [toile, fx]) {
    t.width = Math.round(W * DPR);
    t.height = Math.round(H * DPR);
  }
  F = Math.min(H * 0.8, (W * 0.94 * CAM_D) / 4.1);
  HZ = H * PIEDS - (CAM_H * F) / CAM_D;
}
addEventListener("resize", taille);
taille();

let etat: "menu" | "jeu" | "fin" = "menu";
let monde: "rue" | "egout" = "rue";
/** Le passage d'un monde à l'autre, joué en courant : t compte depuis le début. */
let passage: { vers: "rue" | "egout"; t: number; l: number; trou?: Chose; z0?: number; gerbe?: boolean } | null = null;
let dist = 0,
  t = 0,
  vit = 0,
  pts = 0,
  billets = 0,
  prochain = 0,
  finEgout = 0,
  dernierTrou = 0,
  sansBus = 0,
  camY = 0,
  camCible = 0,
  camH = CAM_H,
  secousse = 0,
  flash = 0,
  flashC = "255,255,255",
  tAff = 0;
const actif = { aimant: 0, x2: 0, potdevin: false };
let choses: Chose[] = [];
const rat = { couloir: 0, x: 0, y: 0, vy: 0, appui: 0, glisse: 0, pas: 0, tombe: 0, penche: 0, vrille: 0, groupe: 0 };
const rue = { g: [] as { z0: number; v: number }[], d: [] as { z0: number; v: number }[], zg: -8, zd: -6.7 };

/* ---------- Les effets : des particules dans le monde, dessinées sur la toile 2D ---------- */
type Part = { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; t: number; vie: number; c: string; r: number; forme: "rond" | "etoile" | "anneau" | "texte" | "billet"; monde: boolean; txt?: string };
const parts: Part[] = [];
function part(p: Partial<Part> & { x: number; y: number; z: number }) {
  if (parts.length > 260) return;
  parts.push({ vx: 0, vy: 0, vz: 0, g: 0, t: 0, vie: 0.6, c: "255,255,255", r: 0.05, forme: "rond", monde: true, ...p });
}
/** Une gerbe de gouttes (ou d'étincelles) qui part d'un point. */
function gerbe(x: number, y: number, z: number, n: number, o: { c: string[]; v: number; haut: number; g: number; vie: number; r: number; forme?: Part["forme"]; monde?: boolean }) {
  if (calme) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    const a = alea() * Math.PI * 2,
      v = o.v * (0.4 + alea() * 0.6);
    part({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.6, vy: o.haut * (0.5 + alea() * 0.7), g: o.g, vie: o.vie * (0.7 + alea() * 0.5), c: pioche(o.c), r: o.r * (0.6 + alea() * 0.7), forme: o.forme ?? "rond", monde: o.monde ?? true });
  }
}
function projeter(x: number, y: number, z: number, dx = 0, dy = 0) {
  const D = z + CAM_D;
  if (D < 0.4) return null;
  const k = F / D;
  return [W / 2 + x * k + dx, HZ + dy - (y - camH) * k, k] as const;
}

/* ---------- Ce qui porte le rat : sol, rampe ou toit de bus ---------- */
function appuiSous(l: number, z: number) {
  let h = 0;
  for (const c of choses) {
    if (c.l !== l) continue;
    const z0 = c.z - dist;
    if (c.s === "bus" && z >= z0 - 0.05 && z <= z0 + BUS) h = Math.max(h, TOIT);
    else if (c.s === "rampe" && z >= z0 && z <= z0 + RAMPE) h = Math.max(h, (TOIT * (z - z0)) / RAMPE);
  }
  return h;
}
function busA(l: number, y: number) {
  return choses.some((c) => c.s === "bus" && c.l === l && c.z - dist < 0.3 && c.z - dist + BUS > -0.3 && y < TOIT - 0.3);
}

/* ---------- Ce qui arrive ---------- */
function rangee(s: number, sortes: readonly Sorte[], libre: number, proba: number) {
  for (const l of [-1, 0, 1].filter((c) => c !== libre)) if (alea() < proba) choses.push({ s: pioche(sortes), l, z: s, v: Math.floor(alea() * 4) });
}
/** De temps en temps, un bonus au bout des billets du couloir libre. */
function peutEtreUnBonus(s: number, l: number) {
  const libre = !actif.aimant && !actif.x2 && !actif.potdevin && !choses.some((c) => BONUS.has(c.s));
  if (libre && s > 60 && alea() < R.bonus) choses.push({ s: pioche(["aimant", "cote", "potdevin"] as const), l, z: s + 4.6, y: 0.62 });
}
function motifRue(s: number) {
  const couloirs = [-1, 0, 1];
  // rarement, une plaque ouverte au bout d'une file de billets
  if (s - dernierTrou > ENTRE_PLAQUES) {
    dernierTrou = s;
    const libre = pioche(couloirs);
    rangee(s, ["factures", "peage", "guichet"], libre, 0.75);
    for (let k = 0; k < 3; k++) choses.push({ s: "billet", l: libre, z: s - 6 + k * 1.6, y: 0.45 });
    choses.push({ s: "trou", l: libre, z: s + 1 });
    return s + vit * 1.2;
  }
  // de temps en temps, une rampe et une file de bus garés : on court sur les toits
  if (++sansBus >= 4 && alea() < 0.45 && s > 50 && s - dernierTrou > 40 && dernierTrou + ENTRE_PLAQUES - s > 40) {
    sansBus = 0;
    const L = pioche(couloirs);
    const nb = alea() < 0.5 ? 2 : 3;
    choses.push({ s: "rampe", l: L, z: s });
    let z = s + RAMPE;
    for (let i = 0; i < nb; i++) {
      choses.push({ s: "bus", l: L, z, v: Math.floor(alea() * 3) });
      for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: L, z: z + 1 + k * 1.6, y: TOIT + 0.5 });
      z += BUS + (i < nb - 1 ? 3 : 0);
    }
    const passe = pioche(couloirs.filter((c) => c !== L));
    for (const l of couloirs.filter((c) => c !== L && c !== passe)) {
      if (alea() < 0.5) choses.push({ s: "bus", l, z: s + 5 + alea() * 6, v: Math.floor(alea() * 3) });
      else choses.push({ s: pioche(["factures", "peage", "guichet"] as const), l, z: s + 6 + alea() * 8, v: Math.floor(alea() * 4) });
    }
    for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: passe, z: s + 8 + k * 1.6, y: 0.45 });
    return z + 10;
  }
  const libre = pioche(couloirs);
  rangee(s, ["factures", "peage", "guichet", "factures"], libre, 0.75);
  for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: libre, z: s - 2 + k * 1.6, y: 0.45 });
  peutEtreUnBonus(s, libre);
  return s + vit * 0.95;
}
function motifEgout(s: number) {
  if (s > finEgout - 14) return finEgout + 999;
  const libre = pioche([-1, 0, 1]);
  rangee(s, ["bonneteau", "crypto", "vendeur", "machine", "bonneteau", "crypto"], libre, 0.7);
  for (let k = 0; k < 6; k++) choses.push({ s: "billet", l: libre, z: s - 3 + k * 1.4, y: 0.45 });
  peutEtreUnBonus(s, libre);
  return s + vit * 0.9;
}

function nouvellePartie() {
  dist = 0;
  t = 0;
  pts = 0;
  billets = 0;
  dernierTrou = 150 - ENTRE_PLAQUES; // la première plaque vers 150 m
  sansBus = 2;
  camY = camCible = 0;
  choses = [];
  parts.length = 0;
  monde = "rue";
  passage = null;
  Object.assign(actif, { aimant: 0, x2: 0, potdevin: false });
  Object.assign(rat, { couloir: 0, x: 0, y: 0, vy: 0, appui: 0, glisse: 0, tombe: 0, penche: 0, vrille: 0, groupe: 0 });
  vit = R.vitesseDepart;
  prochain = 24;
  const q = new URLSearchParams(location.search);
  if (q.has("trou")) choses.push({ s: "trou", l: 0, z: 9 });
  const b = q.get("bonus");
  if (b === "aimant" || b === "cote" || b === "potdevin") choses.push({ s: b, l: 0, z: 7, y: 0.62 });
  hud();
}
function changerDeMonde(vers: "rue" | "egout") {
  const l = passage!.l;
  monde = vers;
  choses = [];
  parts.length = 0;
  rat.glisse = 0;
  rat.appui = 0;
  if (vers === "egout") {
    // il tombe du plafond, la caméra encore un peu haute
    rat.y = 2.7;
    rat.vy = 0;
    camY = 0.6;
    camCible = 0;
    finEgout = dist + R.egout;
    prochain = dist + 18;
    passage!.z0 = dist;
    choses.push({ s: "geyser", l: 0, z: finEgout });
  } else {
    // il jaillit de la plaque, le couvercle saute
    rat.y = -0.3;
    rat.vy = 11;
    camY = 0.5;
    camCible = 0;
    prochain = dist + 22;
    dernierTrou = dist;
    choses.push({ s: "bouche", l, z: dist + 0.05 }, { s: "couvercle", l, z: dist + 0.5, y: 0.05, vy: 8, vole: 0 });
    gerbe(l * VOIE, 0.1, 0.1, 34, { c: ["150,235,225", "255,255,255", "95,194,180"], v: 2.2, haut: 9, g: 22, vie: 0.9, r: 0.07 });
    rue.zg = rue.zd = dist - 8;
    rue.g = [];
    rue.d = [];
  }
}

/* ---------- Gestes ---------- */
function libreDeBouger() {
  if (!passage) return true;
  // pendant un passage, on reprend la main dès que le rat est retombé dans l'autre monde
  return monde === passage.vers && passage.t > (passage.vers === "egout" ? R.descente + 0.35 : R.montee + 0.45);
}
function geste(g: "gauche" | "droite" | "haut" | "bas") {
  if (etat !== "jeu" || rat.tombe > 0 || !libreDeBouger()) return;
  if (g === "gauche" || g === "droite") {
    const n = rat.couloir + (g === "gauche" ? -1 : 1);
    if (n < -1 || n > 1) return;
    if (busA(n, rat.y)) {
      secousse = 0.15;
      rat.penche = g === "gauche" ? -1 : 1;
      return;
    }
    rat.couloir = n;
    rat.penche = g === "gauche" ? -1 : 1;
  } else if (g === "haut") {
    if (rat.y <= rat.appui + 0.02) {
      rat.vy = R.saut;
      rat.glisse = 0;
    }
  } else {
    if (rat.y > rat.appui + 0.02) rat.vy = Math.min(rat.vy, -18);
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

/* ---------- Le pilote (?auto, pour filmer) : prend les plaques, les rampes et les bonus, évite le reste ---------- */
const pilote = new URLSearchParams(location.search).has("auto");
function piloter() {
  const devant = (l: number, a: number, b: number) => choses.filter((c) => c.l === l && c.z - dist > a && c.z - dist < b && !c.pris && !c.touche);
  const surRampe = (l: number, c: Chose) => choses.some((r) => r.s === "rampe" && r.l === l && Math.abs(r.z + RAMPE - c.z) < 0.01);
  const mur = (l: number) =>
    busA(l, rat.y) ||
    devant(l, -0.6, 8).some((c) => EVITER.has(c.s) || (c.s === "bus" && rat.y < TOIT - 0.4 && !surRampe(l, c)) || ((SAUTER.has(c.s) || GLISSER.has(c.s)) && c.z - dist < 2.5));
  const sol = rat.y <= rat.appui + 0.02;
  if (rat.y > TOIT - 0.1 && sol && appuiSous(rat.couloir, 1.2) < TOIT - 0.1 && appuiSous(rat.couloir, 3.5) > TOIT - 0.1) return geste("haut");
  for (const c of devant(Math.round(rat.x), -0.3, 3)) {
    if (SAUTER.has(c.s) && sol && c.z - dist < 2.9) return geste("haut");
    if (GLISSER.has(c.s) && rat.glisse <= 0 && c.z - dist < 2.4) return geste("bas");
  }
  if (Math.abs(rat.x - rat.couloir) > 0.1) return;
  const but = choses.find((c) => (c.s === "trou" || c.s === "rampe" || BONUS.has(c.s)) && c.z - dist > 1 && c.z - dist < 22 && rat.y < 0.2 && !c.pris);
  if (but && but.l !== rat.couloir) {
    const n = rat.couloir + Math.sign(but.l - rat.couloir);
    if (!mur(n)) return geste(n < rat.couloir ? "gauche" : "droite");
  }
  if (devant(rat.couloir, -0.6, 8).some((c) => EVITER.has(c.s) || (c.s === "bus" && rat.y < TOIT - 0.4 && !surRampe(rat.couloir, c))))
    for (const n of [rat.couloir - 1, rat.couloir + 1]) if (n >= -1 && n <= 1 && !mur(n)) return geste(n < rat.couloir ? "gauche" : "droite");
}

/* ---------- La partie ---------- */
function perdre(raison: string) {
  etat = "fin";
  rat.tombe = 0.001;
  secousse = calme ? 0 : 0.35;
  ecran("raison").textContent = raison;
  setTimeout(() => {
    ecran("score-fin").textContent = `${Math.floor(pts)} €`;
    ecran("fin").hidden = false;
  }, 900);
}
const RAISONS: Partial<Record<Sorte, string>> = { guichet: "Contre le guichet", factures: "Dans les factures", peage: "Bloqué au péage", bonneteau: "Pris au bonneteau", crypto: "Ruiné par la crypto", vendeur: "Contre le vendeur", machine: "Contre la machine à sous", bus: "Contre le bus" };
/** Un choc : le pot-de-vin l'achète (l'obstacle s'envole), sinon c'est perdu. */
function choc(c: Chose) {
  c.touche = true;
  if (actif.potdevin) {
    actif.potdevin = false;
    c.vole = 0;
    secousse = calme ? 0 : 0.14;
    flash = 0.3;
    flashC = TEINTE.potdevin;
    gerbe(c.l * VOIE, 0.9, c.z - dist, 18, { c: ["124,196,142", "160,220,170"], v: 3, haut: 6, g: 9, vie: 1.1, r: 0.09, forme: "billet" });
    return false;
  }
  if (pilote) return false; // le pilote filme : il ne perd jamais
  perdre(RAISONS[c.s] ?? "");
  return true;
}
function attraper(c: Chose) {
  c.pris = true;
  const b = c.s as Bonus;
  if (b === "aimant") actif.aimant = R.aimant;
  else if (b === "cote") actif.x2 = R.x2;
  else actif.potdevin = true;
  flash = 0.35;
  flashC = TEINTE[b];
  const x = rat.x * VOIE,
    y = rat.y + 0.6;
  part({ x, y, z: 0.3, r: 0.25, vie: 0.5, forme: "anneau", c: TEINTE[b], monde: false });
  part({ x, y, z: 0.3, r: 0.12, vie: 0.35, forme: "anneau", c: "255,255,255", monde: false });
  gerbe(x, y, 0.3, 22, { c: [TEINTE[b], "255,255,255", "255,240,190"], v: 3.4, haut: 3, g: 2, vie: 0.7, r: 0.07, forme: "etoile", monde: false });
}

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
  majParts(dt);
  if (etat === "menu") {
    dist += 6 * dt;
    rat.pas += dt * 10;
    return;
  }
  if (etat === "fin") {
    rat.tombe += dt;
    rat.y = Math.max(rat.appui, rat.y + rat.vy * dt);
    rat.vy -= R.gravite * dt;
    return;
  }
  t += dt;
  vit = R.vitesseDepart + (R.vitesseMax - R.vitesseDepart) * Math.min(1, t / R.rampe);
  const d = vit * dt;
  const avant = dist;
  dist += d;
  pts += d * (actif.x2 > 0 ? 2 : 1);
  rat.pas += dt * (8 + vit * 0.55);
  if (actif.aimant > 0) actif.aimant = Math.max(0, actif.aimant - dt);
  if (actif.x2 > 0) actif.x2 = Math.max(0, actif.x2 - dt);

  // le passage : joué en courant, sans jamais ralentir
  let scenarise = false;
  if (passage) {
    const p = passage;
    p.t += dt;
    if (p.vers === "egout" && monde === "rue") {
      // il saute dans la plaque, se met en boule, disparaît ; la caméra plonge derrière lui
      scenarise = true;
      if (p.trou) p.trou.z = dist;
      rat.y = 4 * p.t - 18 * p.t * p.t;
      rat.groupe = 1;
      camY = -0.55 * lisse(p.t / R.descente);
      if (p.t > 0.2 && !p.gerbe) {
        p.gerbe = true;
        gerbe(p.l * VOIE, 0.05, 0.05, 20, { c: ["95,194,180", "150,235,225", "255,255,255"], v: 1.6, haut: 5, g: 16, vie: 0.6, r: 0.06 });
      }
      if (p.t >= R.descente) changerDeMonde("egout");
    } else if (p.vers === "rue" && monde === "egout") {
      // le jet d'eau l'emporte en vrille vers le rond de jour
      scenarise = true;
      rat.y = 12 * p.t - 5 * p.t * p.t;
      rat.groupe = 1;
      camY = 0.6 * lisse(p.t / R.montee);
      if (!calme) for (let i = 0; i < 3; i++) part({ x: rat.x * VOIE + (alea() - 0.5) * 0.5, y: rat.y + alea() * 0.4, z: 0.2 + (alea() - 0.5) * 0.4, vx: (alea() - 0.5) * 2, vy: -2 - alea() * 3, g: 10, vie: 0.5, c: pioche(["150,235,225", "255,255,255"]), r: 0.05, monde: false });
      if (p.t >= R.montee) changerDeMonde("rue");
    } else if (p.t > (p.vers === "egout" ? R.descente : R.montee) + 1.1) passage = null;
    if (passage?.vers === "rue") rat.vrille = Math.PI * 4 * lisse(passage.t / (R.montee + 0.72));
  }
  if (!passage || monde === passage.vers) while (prochain < dist + R.loin) prochain = monde === "rue" ? motifRue(prochain) : motifEgout(prochain);
  if (pilote) piloter();

  rat.x += (rat.couloir - rat.x) * Math.min(1, dt * 14);
  rat.penche *= Math.max(0, 1 - dt * 8);
  if (rat.glisse > 0) rat.glisse -= dt;

  // le front d'un bus qui arrive : trop bas, c'est le choc (le pot-de-vin te pose sur le toit)
  for (const c of choses) {
    if (c.s !== "bus" || c.touche || passage) continue;
    if (c.z - avant > 0.25 && c.z - dist <= 0.25 && Math.abs(c.l - rat.x) < 0.5 && rat.y < TOIT - 0.45) {
      if (actif.potdevin) {
        actif.potdevin = false;
        c.touche = true;
        rat.y = TOIT + 0.05;
        rat.vy = 4;
        flash = 0.3;
        flashC = TEINTE.potdevin;
        continue;
      }
      if (choc(c)) return;
    }
  }
  if (!scenarise) {
    const sous = monde === "rue" ? appuiSous(Math.round(rat.x), 0) : 0;
    const enLair = rat.y > sous + 0.02 || rat.vy > 0;
    rat.vy -= R.gravite * dt;
    rat.y += rat.vy * dt;
    if (rat.y <= sous) {
      if (enLair && rat.vy < -9 && passage) {
        // l'atterrissage après un passage : plouf ou éclaboussure
        secousse = calme ? 0 : 0.1;
        const eau = monde === "egout" ? ["95,194,180", "150,235,225", "255,255,255"] : ["150,235,225", "255,255,255"];
        gerbe(rat.x * VOIE, 0.05, 0.1, 22, { c: eau, v: 3, haut: 3.5, g: 14, vie: 0.55, r: 0.06 });
        part({ x: rat.x * VOIE, y: 0.03, z: 0.1, r: 0.5, vie: 0.45, forme: "anneau", c: eau[0] });
      }
      rat.y = sous;
      rat.vy = 0;
      camCible = sous;
    }
    rat.appui = sous;
    rat.groupe = Math.min(1, Math.max(0, (rat.y - sous) / 0.45) * (passage ? 1.6 : 1));
  }
  if (!scenarise) camY += (camCible - camY) * Math.min(1, dt * (passage ? 2.4 : 3));
  if (!passage) rat.vrille = 0;

  // ce qui vole : le couvercle, les obstacles achetés
  for (const c of choses) {
    if (c.s === "couvercle") {
      c.vy = (c.vy ?? 0) - R.gravite * 0.8 * dt;
      c.y = (c.y ?? 0) + c.vy * dt;
      if (c.y < 0.03 && c.vy < 0) {
        c.y = 0.03;
        c.vy = Math.abs(c.vy) > 3 ? -c.vy * 0.3 : 0;
      }
    }
    if (c.vole !== undefined) c.vole += dt;
  }
  // l'aimant : les billets proches viennent au rat
  if (actif.aimant > 0)
    for (const c of choses) {
      if (c.s !== "billet" || c.pris) continue;
      const z = c.z - dist;
      if (z < -0.6 || z > 11 || Math.abs(c.l - rat.x) > 2.4) continue;
      const k = Math.min(1, dt * 7);
      c.l += (rat.x - c.l) * k;
      c.y = (c.y ?? 0.45) + (rat.y + 0.5 - (c.y ?? 0.45)) * k;
      c.z -= z * Math.min(1, dt * 4);
      if (!calme && alea() < 0.3) part({ x: c.l * VOIE, y: c.y, z: c.z - dist, vie: 0.25, r: 0.035, c: "255,120,100", forme: "etoile" });
    }

  if (passage && monde !== passage.vers) return hud();
  if (monde === "egout" && finEgout - dist < 0.35 && !passage) {
    passage = { vers: "rue", t: 0, l: rat.couloir };
    flash = 0;
    return hud();
  }
  const hRat = rat.glisse > 0 ? 0.62 : 1.25;
  for (const c of choses) {
    if (c.pris || c.s === "geyser" || c.s === "bouche" || c.s === "couvercle") continue;
    const z = c.z - dist;
    const long = LONG[c.s] ?? 0;
    if (z > 0.45 || z + long < -0.45) continue;
    const dx = Math.abs(c.l - rat.x);
    if (c.s === "billet") {
      if (dx < 0.55 && Math.abs((c.y ?? 0) - (rat.y + 0.5)) < 0.75) {
        c.pris = true;
        billets++;
        const v = 10 * (monde === "egout" ? 2 : 1) * (actif.x2 > 0 ? 2 : 1);
        pts += v;
        part({ x: rat.x * VOIE + 0.2 + alea() * 0.25, y: rat.y + 1.2, z: 0, vy: 3.2, vie: 0.32, c: v > 10 ? "255,214,92" : "140,230,160", r: 0.2, forme: "texte", txt: `+${v}`, monde: false });
        gerbe(c.l * VOIE, c.y ?? 0.45, 0, 4, { c: ["200,255,210", "255,255,255"], v: 1.5, haut: 1.5, g: 0, vie: 0.3, r: 0.045, forme: "etoile", monde: false });
      }
      continue;
    }
    if (BONUS.has(c.s)) {
      if (dx < 0.6 && Math.abs((c.y ?? 0) - (rat.y + 0.5)) < 0.9) attraper(c);
      continue;
    }
    if (c.s === "trou") {
      if (dx < 0.3 && Math.abs(z) < 0.3 && rat.y < 0.1 && !passage) {
        c.pris = true;
        // la plaque reste, le rat s'y jette
        choses.push({ s: "trou", l: c.l, z: c.z });
        passage = { vers: "egout", t: 0, l: c.l, trou: choses[choses.length - 1] };
      }
      continue;
    }
    if (dx > 0.5 || c.touche || c.s === "bus" || c.s === "rampe") continue;
    const heurte = EVITER.has(c.s) ? rat.y < 1.8 : c.s === "factures" ? rat.y < 0.55 : c.s === "bonneteau" ? rat.y < 0.66 : GLISSER.has(c.s) && rat.y + hRat > 0.98 && rat.y < 1.6;
    if (heurte && choc(c)) return;
  }
  choses = choses.filter((c) => c.z + (LONG[c.s] ?? 0) - dist > -CAM_D - 1 && !c.pris && (c.s === "couvercle" || (c.vole ?? 0) < 1.2));
  hud();
}
function majParts(dt: number) {
  const recul = etat === "jeu" ? vit * dt : etat === "menu" ? 6 * dt : 0;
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

/* ---------- Affichage ---------- */
let affiche = "";
function hud() {
  const s = `${Math.floor(pts)}|${billets}|${Math.ceil(actif.aimant * 4)}|${Math.ceil(actif.x2 * 4)}|${actif.potdevin}`;
  if (s === affiche) return;
  affiche = s;
  ecran("pts").textContent = `${Math.floor(pts)} €`;
  ecran("billets").textContent = String(billets);
  for (const [id, reste] of [
    ["b-aimant", actif.aimant / R.aimant],
    ["b-x2", actif.x2 / R.x2],
    ["b-potdevin", actif.potdevin ? 1 : 0],
  ] as const) {
    const e = ecran(id);
    e.hidden = reste <= 0;
    e.style.setProperty("--reste", String(reste));
  }
}

/** Les effets sur la toile 2D : halos des bonus, particules, bonus actifs, passages. */
function effets(dx: number, dy: number) {
  const g = g2;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.clearRect(0, 0, W, H);
  const diag = Math.hypot(W, H);
  g.globalCompositeOperation = "lighter";
  // les bonus brillent : halo, rayons qui tournent, étincelles
  for (const c of choses) {
    if (!BONUS.has(c.s) || c.pris) continue;
    const z = c.z - dist;
    if (z > 40 || z < -1) continue;
    const q = projeter(c.l * VOIE, (c.y ?? 0.6) + 0.16 + Math.sin(tAff * 3 + c.z) * 0.07, z, dx, dy);
    if (!q) continue;
    const [px, py, k] = q;
    const teinte = TEINTE[c.s as Bonus];
    const r = 0.62 * k * (1 + 0.08 * Math.sin(tAff * 6));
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
      const a = tAff * 1.4 + (i / 8) * Math.PI * 2,
        l = (i % 2 ? 0.55 : 0.85) * k;
      g.moveTo(px + Math.cos(a) * 0.18 * k, py + Math.sin(a) * 0.18 * k);
      g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    }
    g.stroke();
    // une colonne de lumière qui le signale de loin
    const col = g.createLinearGradient(px, py - 2.2 * k, px, py);
    col.addColorStop(0, `rgba(${teinte},0)`);
    col.addColorStop(1, `rgba(${teinte},0.22)`);
    g.fillStyle = col;
    g.fillRect(px - 0.09 * k, py - 2.2 * k, 0.18 * k, 2.2 * k);
    if (!calme && alea() < 0.35) part({ x: c.l * VOIE + (alea() - 0.5) * 0.6, y: (c.y ?? 0.6) + alea() * 0.5, z: z + (alea() - 0.5) * 0.3, vy: 0.6, vie: 0.5, r: 0.05, c: pioche([teinte, "255,255,255"]), forme: "etoile" });
  }
  // les bonus actifs, autour du rat
  const qr = projeter(rat.x * VOIE, rat.y + 0.5, 0, dx, dy);
  if (qr && etat === "jeu" && !(passage && monde !== passage.vers)) {
    const [px, py, k] = qr;
    if (actif.potdevin) {
      const r = 0.78 * k * (1 + 0.04 * Math.sin(tAff * 5));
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
    if (actif.x2 > 0 && !calme && alea() < 0.5) part({ x: rat.x * VOIE + (alea() - 0.5) * 0.6, y: rat.y + 0.2 + alea() * 0.8, z: (alea() - 0.5) * 0.3, vz: -2, vy: 0.4, vie: 0.45, r: 0.05, c: pioche(["255,206,84", "255,240,190"]), forme: "etoile", monde: false });
    if (actif.aimant > 0) {
      g.strokeStyle = `rgba(255,110,90,${0.25 + 0.15 * Math.sin(tAff * 9)})`;
      g.lineWidth = Math.max(1, 0.02 * k);
      for (let i = 0; i < 3; i++) {
        const r = ((tAff * 1.6 + i / 3) % 1) * 1.1 * k;
        g.beginPath();
        g.arc(px, py, r, 0, Math.PI * 2);
        g.globalAlpha = 1 - r / (1.1 * k);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }
  // les particules
  for (const p of parts) {
    const q = projeter(p.x, p.y, p.z, dx, dy);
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
      const s = r * (1.4 + 0.6 * Math.sin(p.t * 30));
      g.beginPath();
      g.moveTo(px, py - s);
      g.lineTo(px + s * 0.22, py - s * 0.22);
      g.lineTo(px + s, py);
      g.lineTo(px + s * 0.22, py + s * 0.22);
      g.lineTo(px, py + s);
      g.lineTo(px - s * 0.22, py + s * 0.22);
      g.lineTo(px - s, py);
      g.lineTo(px - s * 0.22, py - s * 0.22);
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
      g.font = `400 ${Math.round(Math.max(12, 0.26 * k))}px Bungee, sans-serif`;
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
      // on tombe dans le trou : il grandit jusqu'à tout avaler, des traits filent vers le haut
      const q = projeter(p.l * VOIE, 0, 0, dx, dy);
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
        g.arc(W / 2 + rat.x * VOIE * (F / CAM_D), H * 0.42, Math.max(1, r), 0, Math.PI * 2, true);
        g.fill("evenodd");
        traits(W / 2, H * 0.4, W * 0.4, p.t, 0.2 * (1 - u / 0.32));
      }
      // le puits de lumière d'où il est tombé, qui s'éloigne derrière lui
      if (u < 1.2 && p.z0 !== undefined) {
        const z = p.z0 - dist;
        const h = projeter(p.l * VOIE, 4.05, z, dx, dy),
          b = projeter(p.l * VOIE, 0, z, dx, dy);
        if (h && b) {
          const a = 0.28 * (1 - u / 1.2);
          const gr = g.createLinearGradient(0, h[1], 0, b[1]);
          gr.addColorStop(0, `rgba(255,240,200,${a})`);
          gr.addColorStop(1, `rgba(255,240,200,0)`);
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
      const gr = g.createRadialGradient(W / 2, H * 0.12, 0, W / 2, H * 0.12, r);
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
  if (a <= 0.01 || calme) return;
  const g = g2;
  g.strokeStyle = `rgba(150,235,225,${a})`;
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const x = cx + (((i * 0.618) % 1) - 0.5) * 2 * r;
    const y = cy + r - (((tt * 3.2 + i * 0.37) % 1) * 2 * r);
    g.moveTo(x, y);
    g.lineTo(x, y + r * 0.25);
  }
  g.stroke();
}

const objets: Objet3D[] = [],
  ombres: Ombre[] = [],
  lampes: [number, number, number][] = [];
function rendu(dt: number) {
  tAff += dt;
  if (flash > 0) flash = Math.max(0, flash - dt);
  const sous = monde === "egout";
  document.body.classList.toggle("sous", sous);
  camH = CAM_H + camY * 0.85;
  const cam = { W, H, dpr: DPR, F, HZ, camH, camD: CAM_D };
  objets.length = ombres.length = lampes.length = 0;
  if (sous) {
    const reste = dist % TUNNEL;
    for (let z = -reste - TUNNEL; z < 66 && z + dist < finEgout + 2.5; z += TUNNEL) {
      objets.push({ m: P.tunnel, x: 0, y: 0, z });
      for (const [lx, lz] of [
        [-2.2, 3],
        [2.2, 9],
      ])
        if (z + lz > -3 && lampes.length < 6) lampes.push([lx, 1.86, z + lz]);
    }
    // une lumière juste devant le rat : ce qui arrive sort de l'ombre
    lampes.push([0, 2.3, 3.5]);
    if (finEgout - dist < 30) lampes.push([0, 3.2, finEgout - dist]);
  }
  for (const c of choses) {
    const z = c.z - dist;
    if (z > 64 || z + (LONG[c.s] ?? 0) < -CAM_D) continue;
    const x = c.l * VOIE;
    const vol = c.vole ?? 0;
    const dyv = vol ? 7 * vol - 9 * vol * vol : 0,
      dzv = vol * 7;
    if (c.s === "billet") {
      if (z < -0.7) continue;
      objets.push({ m: M.billet, x, y: (c.y ?? 0) + Math.sin(tAff * 5 + c.z) * 0.05, z, a: tAff * 3.5 + c.z * 0.3, e: 1.0 });
    } else if (BONUS.has(c.s)) {
      objets.push({ m: P[c.s as Bonus], x, y: (c.y ?? 0.6) + Math.sin(tAff * 3 + c.z) * 0.07, z, a: tAff * 2.6, e: 1 });
      ombres.push({ x, z: z + 0.05, r: 0.25, a: 0.18 });
    } else if (c.s === "geyser") objets.push({ m: P.geyser[Math.floor(tAff * 11) % 2], x: 0, y: 0, z });
    else if (c.s === "trou") objets.push({ m: P.trou, x, y: 0, z });
    else if (c.s === "bouche") objets.push({ m: P.bouche, x, y: 0, z });
    else if (c.s === "couvercle") {
      // il saute, part sur le côté (vers le trottoir) et en avant, en tournant sur lui-même
      const k = Math.floor(((c.y ?? 0) > 0.06 ? tAff * 22 : 0) % 8);
      const cote = c.l >= 0 ? 1 : -1,
        tv = c.vole ?? 0;
      const xc = x + cote * Math.min(1.5, tv * 2.6),
        zc = z + Math.min(3, tv * 6);
      objets.push({ m: P.couvercle[k], x: xc, y: (c.y ?? 0) + 0.03, z: zc, a: tAff * 3 });
      ombres.push({ x: xc, z: zc, r: 0.45, a: 0.22 });
    } else if (c.s === "bus") {
      objets.push({ m: P.bus[c.v ?? 0], x, y: 0, z });
      for (const zz of [1, 3.5, 6]) ombres.push({ x, z: z + zz, r: 0.8, a: 0.24 });
    } else if (c.s === "rampe") {
      objets.push({ m: P.rampe, x, y: 0, z: z + RAMPE });
      ombres.push({ x, z: z + RAMPE * 0.6, r: 0.6, a: 0.18 });
    } else if (c.s === "bonneteau" || c.s === "crypto" || c.s === "vendeur" || c.s === "machine") {
      const m = c.s === "machine" ? P.machine[Math.floor(tAff * 3) % 2] : P[c.s];
      objets.push({ m, x, y: dyv, z: z + dzv, a: c.s === "vendeur" ? Math.sin(tAff * 1.5 + c.z) * 0.12 : vol * 9 });
      if (c.s === "crypto") objets.push({ m: P.piece, x, y: 1.86 + dyv + Math.sin(tAff * 2.4) * 0.04, z: z + 0.12 + dzv, a: tAff * 3 });
      if (!vol) ombres.push({ x, z: z + 0.3, r: 0.6, a: 0.3 });
    } else {
      const l = M[c.s as "factures" | "peage" | "guichet"];
      objets.push({ m: l[(c.v ?? 0) % l.length], x, y: dyv, z: z + dzv, a: vol * 9 });
      if (!vol) ombres.push({ x, z: z + 0.3, r: 0.62, a: 0.24 });
    }
  }
  if (rat.y > -0.2) ombres.push({ x: rat.x * VOIE, z: 0.05, r: 0.42 * Math.max(0.4, 1 - (rat.y - rat.appui) / 2.2), a: 0.32, y: rat.appui });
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
  if (ratM && rat.y > -1.1) {
    let glisse = 0;
    if (rat.glisse > 0) glisse = Math.min(1, (R.glisse - rat.glisse) / 0.1, rat.glisse / 0.1);
    const m: Mouvement = {
      phi: rat.pas * (Math.PI / 4),
      foulee: rat.tombe > 0 ? Math.max(0, 1 - rat.tombe * 3) : 1,
      groupe: rat.groupe,
      glisse,
      chute: rat.tombe > 0 ? Math.min(1.25, rat.tombe * 3.2) : 0.1,
      regard: 0,
    };
    // la vrille tourne autour du ventre du rat, pas de ses pieds
    const v = rat.vrille,
      h = 0.55;
    figs.dessiner(ratM, { x: rat.x * VOIE + h * Math.sin(v), y: rat.y + h * (1 - Math.cos(v)), z: 0, taille: TAILLE, roulis: -rat.penche * 0.3 + v, lacet: -rat.penche * 0.2, mouvement: m }, cam, sous, ambiance.decalage);
  }
  effets(dx, dy);
}

let avant = performance.now();
function boucle(maintenant: number) {
  const dt = Math.min(0.05, (maintenant - avant) / 1000);
  avant = maintenant;
  maj(dt);
  rendu(dt);
  requestAnimationFrame(boucle);
}
// ?film : pas de boucle, le film avance image par image (window.avancer), au vrai rythme du jeu
if (new URLSearchParams(location.search).has("film"))
  (window as unknown as { avancer: (s: number) => void }).avancer = (s: number) => {
    for (let i = 0; i < 3; i++) maj(s / 3);
    rendu(s);
  };
else requestAnimationFrame(boucle);

const egoutTout = new URLSearchParams(location.search).has("egout");
for (const id of ["courir", "rejouer"])
  ecran(id).addEventListener("click", () => {
    ecran("menu").hidden = true;
    ecran("fin").hidden = true;
    nouvellePartie();
    etat = "jeu";
    // ?egout : la partie commence sous terre (pour regarder les égouts tout de suite)
    if (egoutTout) {
      passage = { vers: "egout", t: R.descente, l: 0 };
      changerDeMonde("egout");
    }
    toile.focus();
  });

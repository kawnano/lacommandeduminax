/**
 * Maquette jouable : La course du rat avec de la hauteur (proposition au PO, 22/12).
 * Des bus garés en file, une rampe devant le premier : on monte, on court sur les toits, on saute d'un bus à l'autre,
 * on retombe dans la rue. Les ressorts (bonus) font sauter assez haut pour monter sur un bus sans rampe.
 * Tout le reste vient du jeu : la rue 3D, les obstacles, les billets, le rat articulé.
 * Construite par construire.mjs (un seul fichier JS, à côté de rat.corps).
 */
import { creerRue3D, type Objet3D, type Ombre } from "../../../../src/components/jeux/decor3d/rue";
import { Maillage, hex, melange, type Couleur } from "../../../../src/components/jeux/decor3d/maillage";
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
  rampe: 90, // secondes pour atteindre la vitesse max
  gravite: 32,
  saut: 9, // monte de 1,27 : pas assez pour un toit (1,8)
  sautRessorts: 13.5, // monte de 2,85 : assez pour monter sur un bus sans rampe
  ressorts: 10, // durée du bonus (s)
  glisse: 0.62,
  loin: 70, // tout naît dans la brume
};
const TOIT = 1.8,
  BUS = 7,
  RAMPE = 4,
  TAILLE = 0.7;

/* ---------- Les modèles propres à la maquette : bus, rampe, ressorts ---------- */
const C = {
  blanc: hex("#f7f4ec"),
  creme: hex("#efe4cc"),
  rouge: hex("#d63a2a"),
  jaune: hex("#f2c230"),
  noir: hex("#1d2733"),
  verre: hex("#3a6184"),
  gris: hex("#8d98a0"),
};
function roue(m: Maillage, x: number, y: number, z: number, r: number) {
  const n = 16;
  const pts = Array.from({ length: n }, (_, i) => [z + r * Math.cos((i / n) * Math.PI * 2), y + r * Math.sin((i / n) * Math.PI * 2)] as const);
  m.prisme(pts, x - 0.07, x + 0.07, C.noir, C.noir, { g: 0.2 }, "x");
  const moyeu = Array.from({ length: 10 }, (_, i) => [z + r * 0.45 * Math.cos((i / 10) * Math.PI * 2), y + r * 0.45 * Math.sin((i / 10) * Math.PI * 2)] as const);
  const s = Math.sign(x);
  m.prisme(moyeu, x + s * 0.07 - 0.005, x + s * 0.07 + s * 0.012, C.gris, hex("#d9dee2"), { g: 0.6 }, "x");
}
/** Le bus garé, vu de l'arrière ; toit plat à 1,8 où l'on court. */
function bus(corps: Couleur, bande: Couleur): Maillage {
  const m = new Maillage();
  const L = BUS;
  m.boite([0, 1.02, L / 2], [0.56, 0.7, L / 2], corps, 0.12);
  m.boite([0, TOIT - 0.04, L / 2], [0.53, 0.05, L / 2 - 0.08], melange(corps, C.blanc, 0.55), 0.05);
  // le toit : deux trappes, une rambarde basse à l'avant
  for (const z of [2, 4.8]) m.boite([0, TOIT + 0.03, z], [0.22, 0.03, 0.3], melange(corps, C.noir, 0.15), 0.02);
  // la bande et les vitres sur les flancs
  for (const s of [-1, 1]) {
    m.boite([s * 0.565, 0.72, L / 2], [0.01, 0.07, L / 2 - 0.15], bande, 0.01);
    for (let i = 0; i < 6; i++) m.boite([s * 0.565, 1.28, 0.55 + i * 1.08], [0.012, 0.22, 0.42], C.verre, 0.04, { g: 0.9, lum: 0.5 });
  }
  // l'arrière, face au joueur : grande vitre, feux, pare-chocs, moteur
  m.boite([0, 1.33, -0.005], [0.42, 0.2, 0.012], C.verre, 0.05, { g: 0.9, lum: 0.5 });
  m.boite([0, 0.72, -0.005], [0.5, 0.07, 0.012], bande, 0.02);
  for (const x of [-0.44, 0.44]) m.boite([x, 0.95, -0.005], [0.06, 0.1, 0.014], C.rouge, 0.03, { g: 0.8, lum: 0.7 });
  m.boite([0, 0.36, -0.03], [0.58, 0.07, 0.05], C.noir, 0.03);
  for (let i = 0; i < 4; i++) m.boite([0, 0.52 + i * 0.045, -0.01], [0.26, 0.012, 0.012], melange(corps, C.noir, 0.4), 0.004);
  for (const z of [1.1, 5.6]) for (const x of [-0.5, 0.5]) roue(m, x, 0.3, z, 0.28);
  return m;
}
/** La rampe : une planche de chantier posée sur des caisses, rayée jaune et noir, de 0 à 1,8 sur 4. */
function rampe(): Maillage {
  const m = new Maillage();
  const a = Math.atan2(TOIT, RAMPE),
    l = Math.hypot(TOIT, RAMPE);
  const axes = [
    [1, 0, 0],
    [0, Math.cos(a), -Math.sin(a)],
    [0, Math.sin(a), Math.cos(a)],
  ] as const;
  // la planche (repère : z de -4 à 0 devant le bus)
  m.boite([0, TOIT / 2 - 0.05, -RAMPE / 2], [0.52, 0.05, l / 2], hex("#c99a5b"), 0.03, { axes });
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    m.boite([0, t * TOIT + 0.005, -RAMPE + t * RAMPE], [0.5, 0.012, 0.09], i % 2 ? C.noir : C.jaune, 0.008, { axes });
  }
  // les caisses dessous
  for (const [z, h] of [
    [-1, 1.2],
    [-2.3, 0.7],
  ] as const)
    m.boite([0, h / 2, z], [0.42, h / 2, 0.4], hex("#b98a4c"), 0.03);
  return m;
}
/** Les ressorts : un ressort doré coiffé d'une pièce rouge. */
function ressorts(): Maillage {
  const m = new Maillage();
  const cercle = (r: number, cx = 0, cz = 0) => Array.from({ length: 16 }, (_, i) => [cx + r * Math.cos((i / 16) * Math.PI * 2), cz + r * Math.sin((i / 16) * Math.PI * 2)] as const);
  for (let i = 0; i < 6; i++) m.prisme(cercle(0.16, i % 2 ? 0.02 : -0.02), -0.25 + i * 0.075, -0.25 + i * 0.075 + 0.04, C.jaune, hex("#ffd95c"), { g: 0.8 }, "y");
  m.prisme(cercle(0.19), 0.2, 0.26, C.rouge, C.rouge, { g: 0.8, lum: 0.6 }, "y");
  m.boule([0, 0.31, 0], 0.07, C.blanc, { g: 0.6 });
  return m;
}

/* ---------- Le monde ---------- */
type Sorte = "bus" | "rampe" | "factures" | "peage" | "guichet" | "billet" | "ressorts";
type Chose = { s: Sorte; l: number; z: number; y?: number; v?: number; pris?: boolean; touche?: boolean };
const LONG: Partial<Record<Sorte, number>> = { bus: BUS, rampe: RAMPE, guichet: 0.9, factures: 0.6, peage: 0.15 };

const toile = document.querySelector<HTMLCanvasElement>("canvas")!;
const rue3d = creerRue3D(toile, { facade: FACADE, voie: VOIE, route: ROUTE, forcer: true });
const ecran = (id: string) => document.getElementById(id)!;
if (!rue3d) {
  ecran("sans-3d").hidden = false;
  throw new Error("WebGL2 indisponible");
}
const M = rue3d.modeles;
const BUS_M = [bus(hex("#7fc4b0"), C.creme), bus(hex("#f2c230"), C.rouge), bus(hex("#f6c3bb"), hex("#22396b"))].map(rue3d.poser);
const RAMPE_M = rue3d.poser(rampe());
const RESSORTS_M = rue3d.poser(ressorts());
const figs = creerFigurinesArticulees(rue3d.gl)!;
let ratM: Articulee | null = null;
void figs.charger("rat.corps", RAT).then((m) => (ratM = m));

let hasardN = 7;
const alea = () => {
  hasardN = (hasardN * 16807) % 2147483647;
  return hasardN / 2147483647;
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
let dist = 0,
  t = 0,
  vit = 0,
  pts = 0,
  billets = 0,
  bonus = 0,
  prochain = 0,
  camY = 0,
  secousse = 0,
  camCible = 0,
  tAff = 0;
let choses: Chose[] = [];
const rat = { couloir: 0, x: 0, y: 0, vy: 0, appui: 0, glisse: 0, pas: 0, tombe: 0, penche: 0 };
const rue = { g: [] as { z0: number; v: number }[], d: [] as { z0: number; v: number }[], zg: -8, zd: -6.7 };

/* ---------- Ce qui porte le rat : sol, rampe ou toit ---------- */
/** La hauteur du dessus de ce qui est sous le couloir l, à la distance z du rat (0 = le sol). */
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
/** Un bus dans le couloir l à hauteur du rat : on ne peut pas y passer de côté. */
function busA(l: number, y: number) {
  return choses.some((c) => c.s === "bus" && c.l === l && c.z - dist < 0.3 && c.z - dist + BUS > -0.3 && y < TOIT - 0.3);
}

/* ---------- Ce qui arrive : des motifs, toujours un passage ---------- */
function motif(s: number) {
  const r = alea();
  const couloirs = [-1, 0, 1];
  if (r < 0.45) {
    // la file de bus : une rampe, deux ou trois bus, des billets sur les toits
    const L = pioche(couloirs);
    const nb = alea() < 0.5 ? 2 : 3;
    choses.push({ s: "rampe", l: L, z: s });
    let z = s + RAMPE;
    for (let i = 0; i < nb; i++) {
      choses.push({ s: "bus", l: L, z, v: Math.floor(alea() * 3) });
      for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: L, z: z + 1 + k * 1.6, y: TOIT + 0.5 });
      z += BUS + (i < nb - 1 ? 3 : 0);
    }
    // à côté : un bus seul (sans rampe) ou des obstacles au sol
    for (const l of couloirs.filter((c) => c !== L)) {
      const q = alea();
      if (q < 0.4) choses.push({ s: "bus", l, z: s + 4 + alea() * 8, v: Math.floor(alea() * 3) });
      else if (q < 0.8) choses.push({ s: pioche(["factures", "peage", "guichet"] as const), l, z: s + 6 + alea() * 10, v: Math.floor(alea() * 4) });
    }
    return z + 10;
  }
  if (r < 0.85) {
    // une rangée au sol, comme dans le jeu
    const libre = pioche(couloirs);
    for (const l of couloirs.filter((c) => c !== libre)) if (alea() < 0.75) choses.push({ s: pioche(["factures", "peage", "guichet", "factures"] as const), l, z: s, v: Math.floor(alea() * 4) });
    for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: libre, z: s - 2 + k * 1.6, y: 0.45 });
    return s + vit * 0.95;
  }
  // les ressorts, puis des bus sans rampe : avec eux on monte d'un bond, sans eux on passe entre
  const L = pioche(couloirs);
  choses.push({ s: "ressorts", l: L, z: s, y: 0.5 });
  const passe = pioche(couloirs);
  for (const l of couloirs.filter((c) => c !== passe)) {
    const z = s + 10 + (l + 1) * 2;
    choses.push({ s: "bus", l, z, v: Math.floor(alea() * 3) });
    for (let k = 0; k < 4; k++) choses.push({ s: "billet", l, z: z + 1 + k * 1.6, y: TOIT + 0.5 });
  }
  for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: passe, z: s + 12 + k * 1.6, y: 0.45 });
  return s + 10 + BUS + 12;
}

function nouvellePartie() {
  dist = 0;
  t = 0;
  pts = 0;
  billets = 0;
  bonus = 0;
  camY = camCible = 0;
  choses = [];
  Object.assign(rat, { couloir: 0, x: 0, y: 0, vy: 0, appui: 0, glisse: 0, tombe: 0, penche: 0 });
  vit = R.vitesseDepart;
  prochain = 24;
  hud();
}

/* ---------- Gestes ---------- */
function geste(g: "gauche" | "droite" | "haut" | "bas") {
  if (etat !== "jeu" || rat.tombe > 0) return;
  if (g === "gauche" || g === "droite") {
    const n = rat.couloir + (g === "gauche" ? -1 : 1);
    if (n < -1 || n > 1) return;
    if (busA(n, rat.y)) {
      // contre le flanc d'un bus : on rebondit dans son couloir
      secousse = 0.15;
      rat.penche = g === "gauche" ? -1 : 1;
      return;
    }
    rat.couloir = n;
    rat.penche = g === "gauche" ? -1 : 1;
  } else if (g === "haut") {
    if (rat.y <= rat.appui + 0.02) {
      rat.vy = bonus > 0 ? R.sautRessorts : R.saut;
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

/* ---------- Le pilote (?auto, pour filmer) : vise les rampes, saute les trous, évite le reste ---------- */
const pilote = new URLSearchParams(location.search).has("auto");
function piloter() {
  const devant = (l: number, a: number, b: number) => choses.filter((c) => c.l === l && c.z - dist > a && c.z - dist < b && !c.pris);
  const bloque = (l: number) =>
    devant(l, -0.5, 9).some((c) => (c.s === "guichet" || (c.s === "bus" && rat.y < TOIT - 0.4 && !choses.some((r) => r.s === "rampe" && r.l === l && Math.abs(r.z + RAMPE - c.z) < 0.01)))) || busA(l, rat.y);
  const sol = rat.y <= rat.appui + 0.02;
  // un trou entre deux toits : sauter au bord
  if (rat.y > TOIT - 0.1 && sol && appuiSous(rat.couloir, 1.2) < TOIT - 0.1) return geste("haut");
  for (const c of devant(rat.couloir, 0, 3.2)) {
    if (c.s === "factures" && sol && c.z - dist < 2.6) return geste("haut");
    if (c.s === "peage" && rat.glisse <= 0 && c.z - dist < 2.4) return geste("bas");
  }
  // une rampe dans un autre couloir, pas trop loin : y aller
  const rampe = choses.find((c) => c.s === "rampe" && c.z - dist > 2 && c.z - dist < 16 && rat.y < 0.2);
  if (rampe && rampe.l !== rat.couloir && Math.abs(rat.x - rat.couloir) < 0.1) {
    const n = rat.couloir + Math.sign(rampe.l - rat.couloir);
    if (!bloque(n)) return geste(n < rat.couloir ? "gauche" : "droite");
  }
  if (bloque(rat.couloir) && Math.abs(rat.x - rat.couloir) < 0.1) {
    for (const n of [rat.couloir - 1, rat.couloir + 1].sort(() => alea() - 0.5)) if (n >= -1 && n <= 1 && !bloque(n)) return geste(n < rat.couloir ? "gauche" : "droite");
  }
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
function maj(dt: number) {
  // la rue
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
    rat.y = Math.max(rat.appui, rat.y + rat.vy * dt);
    rat.vy -= R.gravite * dt;
    return;
  }
  t += dt;
  vit = R.vitesseDepart + (R.vitesseMax - R.vitesseDepart) * Math.min(1, t / R.rampe);
  const d = vit * dt;
  const avant = dist;
  dist += d;
  pts += d;
  rat.pas += dt * (8 + vit * 0.55);
  if (bonus > 0) bonus -= dt;
  while (prochain < dist + R.loin) prochain = motif(prochain);
  if (pilote) piloter();

  // de côté
  rat.x += (rat.couloir - rat.x) * Math.min(1, dt * 14);
  rat.penche *= Math.max(0, 1 - dt * 8);
  if (rat.glisse > 0) rat.glisse -= dt;

  // le front d'un bus qui passe : trop bas, c'est le choc
  for (const c of choses) {
    if (c.s !== "bus" || c.touche) continue;
    const z0a = c.z - avant,
      z0 = c.z - dist;
    if (z0a > 0.25 && z0 <= 0.25 && Math.abs(c.l - rat.x) < 0.5 && rat.y < TOIT - 0.45) {
      c.touche = true;
      perdre("Contre le bus");
      return;
    }
  }
  // en haut, en bas : sol, rampe, toit (ce qui est sous le rat porte le nom d'appui)
  const sous = appuiSous(Math.round(rat.x), 0);
  rat.vy -= R.gravite * dt;
  rat.y += rat.vy * dt;
  if (rat.y <= sous) {
    rat.y = sous;
    rat.vy = 0;
    camCible = sous;
  }
  rat.appui = sous;
  const surToit = rat.y > TOIT - 0.1;
  camY += (camCible - camY) * Math.min(1, dt * 3);

  // ce qu'on touche
  const hRat = rat.glisse > 0 ? 0.62 : 1.25;
  for (const c of choses) {
    if (c.pris) continue;
    const z = c.z - dist;
    const long = LONG[c.s] ?? 0;
    if (z > 0.45 || z + long < -0.45) continue;
    const dx = Math.abs(c.l - rat.x);
    if (c.s === "billet" || c.s === "ressorts") {
      if (dx < 0.55 && Math.abs((c.y ?? 0) - (rat.y + 0.5)) < 0.75) {
        c.pris = true;
        if (c.s === "billet") {
          billets++;
          pts += 10 * (surToit ? 2 : 1);
        } else bonus = R.ressorts;
      }
      continue;
    }
    if (c.s === "bus" || c.s === "rampe" || dx > 0.5 || c.touche) continue;
    const heurte = c.s === "guichet" ? rat.y < 1.8 : c.s === "factures" ? rat.y < 0.55 : rat.y + hRat > 0.98 && rat.y < 1.6;
    if (heurte) {
      c.touche = true;
      perdre(c.s === "guichet" ? "Contre le guichet" : c.s === "factures" ? "Dans les factures" : "Bloqué au péage");
      return;
    }
  }
  choses = choses.filter((c) => c.z + (LONG[c.s] ?? 0) - dist > -CAM_D - 1 && !c.pris);
  hud();
}

/* ---------- Affichage ---------- */
let affiche = "";
function hud() {
  const s = `${Math.floor(pts)} €|${billets}|${bonus > 0 ? Math.ceil(bonus) : ""}`;
  if (s === affiche) return;
  affiche = s;
  ecran("pts").textContent = `${Math.floor(pts)} €`;
  ecran("billets").textContent = String(billets);
  const r = ecran("ressorts");
  r.hidden = bonus <= 0;
  r.style.setProperty("--reste", String(Math.max(0, bonus / R.ressorts)));
}
const objets: Objet3D[] = [],
  ombres: Ombre[] = [];
function rendu(dt: number) {
  tAff += dt;
  const cam = { W, H, dpr: Math.min(2, devicePixelRatio || 1), F, HZ, camH: CAM_H + camY * 0.85, camD: CAM_D };
  objets.length = ombres.length = 0;
  for (const c of choses) {
    const z = c.z - dist;
    if (z > 64 || z + (LONG[c.s] ?? 0) < -CAM_D) continue;
    const x = c.l * VOIE;
    if (c.s === "billet") {
      if (z < -0.7) continue;
      objets.push({ m: M.billet, x, y: (c.y ?? 0) + Math.sin(tAff * 5 + c.z) * 0.05, z, a: tAff * 3.5 + c.z * 0.3, e: 1.3 });
    } else if (c.s === "ressorts") {
      objets.push({ m: RESSORTS_M, x, y: (c.y ?? 0) + Math.sin(tAff * 4) * 0.08, z, a: tAff * 2, e: 1.6 });
      ombres.push({ x, z, r: 0.3, a: 0.2 });
    } else if (c.s === "bus") {
      objets.push({ m: BUS_M[c.v ?? 0], x, y: 0, z });
      for (const zz of [1, 3.5, 6]) ombres.push({ x, z: z + zz, r: 0.8, a: 0.24 });
    } else if (c.s === "rampe") {
      objets.push({ m: RAMPE_M, x, y: 0, z: z + RAMPE });
      ombres.push({ x, z: z + RAMPE * 0.6, r: 0.6, a: 0.18 });
    } else {
      const l = M[c.s];
      objets.push({ m: l[(c.v ?? 0) % l.length], x, y: 0, z });
      ombres.push({ x, z: z + 0.3, r: 0.62, a: 0.24 });
    }
  }
  ombres.push({ x: rat.x * VOIE, z: 0.05, r: 0.42 * Math.max(0.4, 1 - (rat.y - rat.appui) / 2.2), a: 0.32, y: rat.appui });
  const immeubles = [...rue.g.map((b) => ({ cote: -1, z0: b.z0, v: b.v })), ...rue.d.map((b) => ({ cote: 1, z0: b.z0, v: b.v }))];
  let dx = 0,
    dy = 0;
  if (secousse > 0) {
    secousse -= dt;
    dx = (Math.random() - 0.5) * secousse * 22;
    dy = (Math.random() - 0.5) * secousse * 22;
  }
  const ambiance = { nuit: false, fond: [0.894, 0.91, 0.918] as const, ciel: [0.81, 0.85, 0.87] as const, sol: [0.82, 0.84, 0.86] as const, decalage: [dx, dy] as const };
  rue3d!.dessiner(cam, dist, { immeubles, objets, ombres, lampes: [] }, ambiance);
  if (ratM) {
    let glisse = 0;
    if (rat.glisse > 0) glisse = Math.min(1, (R.glisse - rat.glisse) / 0.1, rat.glisse / 0.1);
    const enLair = rat.y - rat.appui;
    const m: Mouvement = {
      phi: rat.pas * (Math.PI / 4),
      foulee: rat.tombe > 0 ? Math.max(0, 1 - rat.tombe * 3) : 1,
      groupe: Math.min(1, Math.max(0, enLair / 0.45)),
      glisse,
      chute: rat.tombe > 0 ? Math.min(1.25, rat.tombe * 3.2) : 0.1,
      regard: 0,
    };
    figs.dessiner(ratM, { x: rat.x * VOIE, y: rat.y, z: 0, taille: TAILLE, roulis: -rat.penche * 0.3, lacet: -rat.penche * 0.2, mouvement: m }, cam, false, ambiance.decalage);
  }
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

for (const id of ["courir", "rejouer"])
  ecran(id).addEventListener("click", () => {
    ecran("menu").hidden = true;
    ecran("fin").hidden = true;
    nouvellePartie();
    etat = "jeu";
    toile.focus();
  });

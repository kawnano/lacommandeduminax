/** La vitrine : elle montre la partie (les têtes qui roulent, les corps qui attendent), filme, et fait voler les miettes. */
import { echelle, melanger, suite, tourY, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { aleatoire, creerPieces } from "@/components/jeux/plein-jour/pieces";
import type { P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import { autour, produit3, type PoseFigurine } from "../socle/figurines";
import type { Ambiance, Envoi, Objet, PleinJour, Vue } from "../socle/moteur";
import { CALME } from "../socle/toile";
import { creerTroupe, FIGURINES, type Figurine } from "../socle/troupe";
import { GATEAUX } from "./gateaux";
import * as M from "./modeles";
import type { Joueur, Partie } from "./partie";
import { angleFouet, avancer, CHOCOLAT, decalage, devant, PAS, poserTete, RAYON, tirer, type Fait, type Gateau, type V2 } from "./physique";

/** Le ciel de la vitrine : rose dragée, et un soleil doux de fin d'après-midi. */
const JOUR: Ambiance = {
  soleil: [-0.5, 0.86, 0.42],
  cSoleil: [1.62, 1.42, 1.16],
  ciel: [0.5, 0.45, 0.58],
  sol: [0.42, 0.26, 0.24],
  brume: [0.93, 0.6, 0.62],
  densite: 0.011,
  haut: [0.36, 0.6, 0.86],
  bas: [0.98, 0.66, 0.66],
  montee: 1.3,
};
const HAUTEUR = 2.15;
const BRUN: P3 = [0.3, 0.13, 0.06];
const CONFETTI: P3[] = [
  [0.86, 0.06, 0.12],
  [1, 0.56, 0.04],
  [0.05, 0.5, 0.4],
  [0.24, 0.16, 0.85],
  [1, 0.3, 0.5],
];
const doux = (a: number, b: number, dt: number, vite: number) => a + (b - a) * (1 - Math.exp(-dt * vite));
const douxAngle = (a: number, b: number, dt: number, vite: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-dt * vite));
const adoucir = (u: number) => u * u * (3 - 2 * u);
const borner = (u: number) => Math.max(0, Math.min(1, u));

/** Ce que l'écran retient d'une tête, en plus de sa place. */
type Allure = {
  tour: Float32Array;
  p: P3;
  humeur: NomExpression;
  tenue: number;
  ecrase: number;
  rentre: number;
  corps: P3;
  lacet: number;
  saut: number;
  vSaut: number;
  phase: number;
};
export type Visee = { dir: V2; force: number };

/** Un gâteau rond et bas pour l'accueil et la fin. */
const VITRINE: Gateau = { ...GATEAUX[7], nom: "vitrine", parts: [{ ...GATEAUX[7].parts[2], y: 0 }], murs: [], fouets: [], trou: { x: 0, z: -60, y: 0 } };

export function creerScene(m: PleinJour, taille: () => { l: number; h: number }) {
  const troupe = creerTroupe(m, HAUTEUR);
  const pieces = creerPieces(CONFETTI);
  const riviere = m.mailler(M.riviere());
  const bouchon = m.mailler(M.bouchon());
  const eclat = m.mailler(M.couronne());
  const perles = (["#ffffff", "#ffd54a", "#ff8b2e", "#ef3b52"] as const).map((c) => m.mailler(M.perle(c)));
  const gateaux = new Map<number, { fixe: Envoi; decor: Envoi; plateaux: Envoi[]; fouets: Envoi[]; milieu: P3 }>();
  const long = (g: Gateau) => Math.max(...g.parts.flatMap((p) => p.pts.map((q) => -q[1])));
  function preparer(n: number) {
    let r = gateaux.get(n);
    if (r) return r;
    const g = GATEAUX[n];
    r = {
      fixe: m.mailler(M.gateau(g, n)),
      decor: m.mailler(M.decor(n, long(g), g.parts)),
      plateaux: g.parts.filter((p) => p.bouge).map((p) => m.mailler(M.plateau(p, n))),
      fouets: g.fouets.map((f) => m.mailler(M.fouetMaille(f.long))),
      milieu: [0, 0, -long(g) / 2],
    };
    gateaux.set(n, r);
    return r;
  }
  const vitrine = { fixe: m.mailler(M.gateau(VITRINE, 0)), decor: m.mailler(M.decor(4, 16, VITRINE.parts)) };

  let t = 0;
  let partie: Partie | null = null;
  let allures: Allure[] = [];
  let mode: "accueil" | "vol" | "jeu" | "fin" = "accueil";
  let visee: Visee | null = null;
  let points: P3[] = [];
  let vol = 0;
  let tremble = 0;
  let eclats: { p: P3; t: number }[] = [];
  let heros: Figurine = "ours";
  let depuisHeros = 9;
  let podium: Figurine[] = [];
  const cam = { cible: [0, 1, 0] as P3, lacet: 0, pente: 0.7, zoom: 1 };
  const dernier: { vue: Vue } = { vue: { cible: [0, 1, 0], lacet: 0, pente: 0.7, demiL: 4, demiH: 5, fov: 0.62, marges: [0, 0, 0, 0] } };

  const face = (lacet: number) => produit3(autour([0, 1, 0], lacet), autour([1, 0, 0], -0.34));
  /** Où attend le corps : derrière le trou, face à celui qui arrive ; à quatre, en éventail. */
  function placeCorps(g: Gateau, i: number, nb: number): { p: P3; lacet: number } {
    const c = g.chemin;
    const [ax, az] = c[c.length - 2];
    const a0 = Math.atan2(g.trou.z - az, g.trou.x - ax);
    const a = a0 + (nb > 1 ? (i - (nb - 1) / 2) * 0.72 : 0.7);
    const r = 1.75;
    return { p: [g.trou.x + Math.cos(a) * r, g.trou.y, g.trou.z + Math.sin(a) * r], lacet: Math.atan2(-Math.cos(a), -Math.sin(a)) };
  }
  /** De quoi voir tout le gâteau d'un coup. */
  function vueEntiere(g: Gateau): { cible: P3; zoom: number } {
    const pts = g.parts.flatMap((p) => p.pts);
    const a = cam.lacet;
    const D = pts.map(([x, z]) => Math.cos(a) * x - Math.sin(a) * z);
    const P = pts.map(([x, z]) => Math.sin(a) * x + Math.cos(a) * z);
    const [d0, d1, p0, p1] = [Math.min(...D), Math.max(...D), Math.min(...P), Math.max(...P)];
    const [d, p] = [(d0 + d1) / 2, (p0 + p1) / 2];
    const { l, h } = taille();
    const debout = h > l;
    return { cible: [Math.cos(a) * d + Math.sin(a) * p, 0, -Math.sin(a) * d + Math.cos(a) * p], zoom: Math.max(((d1 - d0) / 2 + 1.2) / (debout ? 3.85 : 5), (((p1 - p0) / 2) * 0.92 + 1.4) / (debout ? 5.9 : 4.9)) };
  }
  function installer() {
    if (!partie) return;
    const g = partie.g;
    const [vx, vz] = devant(g, partie.joueurs[0].b.x, partie.joueurs[0].b.z, 6);
    const lacet = Math.atan2(-(vx - partie.joueurs[0].b.x), -(vz - partie.joueurs[0].b.z));
    allures = partie.joueurs.map((j, i) => {
      const c = placeCorps(g, i, partie!.joueurs.length);
      return { tour: face(lacet), p: [j.b.x, j.b.y, j.b.z], humeur: "defi", tenue: 0, ecrase: 0, rentre: -1, corps: c.p, lacet: c.lacet, saut: 0, vSaut: 0, phase: i * 1.7 };
    });
    cam.lacet = lacet;
    pieces.vider();
    eclats = [];
    visee = null;
    points = [];
  }

  const crier = (a: Allure, h: NomExpression, duree: number) => {
    a.humeur = h;
    a.tenue = duree;
  };
  const miettes = (x: number, y: number, z: number, n: number, c: P3[], f: number) => {
    if (CALME) n = Math.min(4, n);
    for (let i = 0; i < n; i++) pieces.lancer({ x, y, z, vx: aleatoire(f), vy: 1.5 + Math.random() * f * 0.7, vz: aleatoire(f), a: Math.random() * 6, b: Math.random() * 6, va: aleatoire(14), vb: aleatoire(14), e: 0.07 + Math.random() * 0.09, c: c[i % c.length], vie: 0.6 + Math.random() * 0.6 });
  };

  /** Ce qui vient d'arriver, montré : les visages, les miettes, les éclaboussures. */
  function montrer(f: Fait) {
    const a = allures[f.qui];
    if (!a || !partie) return;
    if (f.quoi === "mur" && f.force > 2.5) {
      crier(a, f.force > 8 ? "ko" : "choque", 0.5);
      a.ecrase = Math.min(0.3, f.force * 0.03);
      miettes(f.x, f.y, f.z, Math.min(10, f.force), [[0.9, 0.08, 0.14], [1, 0.95, 0.9]], 4);
    } else if (f.quoi === "gelee") {
      crier(a, "waouh", 0.5);
      a.ecrase = 0.3;
      miettes(f.x, f.y, f.z, 8, [[0.85, 0.05, 0.12]], 4);
    } else if (f.quoi === "fouet") {
      crier(a, "crie", 0.9);
      a.ecrase = 0.3;
      if (f.qui === 0) tremble = 0.5;
    } else if (f.quoi === "tete") {
      crier(a, "rage", 0.7);
      a.ecrase = 0.24;
      miettes(f.x, f.y, f.z, 8, CONFETTI, 5);
    } else if (f.quoi === "tombe") {
      a.ecrase = Math.min(0.34, f.force * 0.04);
      if (f.force > 5) crier(a, "choque", 0.4);
      miettes(f.x, f.y - RAYON, f.z, Math.min(12, f.force), [M.GOUTS[partie.n].dessus].map(couleur), 3);
    } else if (f.quoi === "chocolat") {
      eclats.push({ p: [f.x, CHOCOLAT, f.z], t: 0 });
      miettes(f.x, CHOCOLAT + 0.2, f.z, 26, [[0.12, 0.035, 0.012], [0.2, 0.07, 0.03]], 8);
      if (f.qui === 0) tremble = 0.6;
    } else if (f.quoi === "trou") {
      a.rentre = 0;
      a.humeur = "waouh";
    }
  }
  function couleur(h: string): P3 {
    const n = parseInt(h.slice(1), 16);
    return [((n >> 16) / 255) ** 2, (((n >> 8) & 255) / 255) ** 2, ((n & 255) / 255) ** 2];
  }

  /** Le départ du coup, en pointillé : la tête elle-même, jouée en pensée sur le premier morceau du trajet. */
  function viser(v: Visee | null) {
    visee = v;
    points = [];
    if (!v || !partie) return;
    const j = partie.joueurs[0];
    const b = poserTete(j.b.x, j.b.z, j.b.y - RAYON);
    tirer(b, v.dir, v.force);
    let parcouru = 0;
    let prochain = 0.95;
    const limite = 1.9 + v.force * 4.6;
    for (let i = 0; i < 1.4 / PAS && parcouru < limite && b.etat === "jeu" && b.roule; i++) {
      const [x, z] = [b.x, b.z];
      avancer(partie.g, [b], partie.t + i * PAS);
      parcouru += Math.hypot(b.x - x, b.z - z);
      if (parcouru >= prochain) {
        points.push([b.x, b.y - RAYON + 0.12, b.z]);
        prochain += 0.52;
      }
    }
  }

  function pasTete(j: Joueur, a: Allure, dt: number) {
    const b = j.b;
    const [dx, dy, dz] = [b.x - a.p[0], b.y - a.p[1], b.z - a.p[2]];
    a.p = [b.x, b.y, b.z];
    const d = Math.hypot(dx, dz);
    a.tenue = Math.max(0, a.tenue - dt);
    a.ecrase = doux(a.ecrase, 0, dt, 9);
    if (j.etat === "roule" && d < 2 && d > 1e-4) {
      const k = d / RAYON;
      a.tour = produit3(autour([dz / d, 0, -dx / d], k), a.tour);
      if (!a.tenue) {
        const v = Math.hypot(b.vx, b.vz);
        a.humeur = !b.sol && dy > 0 ? "waouh" : !b.sol ? "peur" : v > 9 ? "crie" : v > 4 ? "peur" : "effort";
      }
      return;
    }
    // Posée, elle se remet d'aplomb et regarde la caméra (ou là où on vise).
    if (j.etat !== "sous") {
      const vers = face(j.moi && visee ? cam.lacet + borner(visee.force) * 0.0 : cam.lacet);
      a.tour = rapprocher(a.tour, vers, 1 - Math.exp(-dt * (j.etat === "chute" ? 4 : 7)));
    }
    if (!a.tenue) a.humeur = j.choco > 0.25 ? "degoute" : j.etat === "chute" ? "peur" : j.moi && visee ? (visee.force > 0.75 ? "effort" : "concentre") : j.depuis > 6 ? "baille" : j.moi ? "defi" : "malicieux";
  }

  function pas(dt: number) {
    t += dt;
    depuisHeros += dt;
    pieces.avancer(dt);
    tremble = Math.max(0, tremble - dt * 1.8);
    for (const e of eclats) e.t += dt;
    eclats = eclats.filter((e) => e.t < 0.8);
    if (!partie || mode === "accueil" || mode === "fin") {
      cam.lacet = doux(cam.lacet, mode === "fin" ? Math.sin(t * 0.3) * 0.12 : Math.sin(t * 0.25) * 0.16, dt, 3);
      return;
    }
    const g = partie.g;
    partie.joueurs.forEach((j, i) => {
      const a = allures[i];
      if (a.rentre >= 0) {
        const avant = a.rentre;
        a.rentre += dt;
        if (avant < REVISSE && a.rentre >= REVISSE) {
          const c = a.corps;
          pieces.confettis(c[0], c[1] + HAUTEUR, c[2], CALME ? 12 : 70);
          for (let k = 0; k < 10; k++) miettes(c[0], c[1] + 1.5, c[2], 1, [[1, 0.94, 0.86]], 5);
          a.saut = 0;
          a.vSaut = 5;
        }
      } else if (j.etat !== "finie") pasTete(j, a, dt);
      // Les corps trépignent quand leur tête approche, et dansent quand elle est revissée.
      const pres = Math.hypot(j.b.x - g.trou.x, j.b.z - g.trou.z);
      const danse = a.rentre > REVISSE;
      a.vSaut -= 16 * dt;
      a.saut += a.vSaut * dt;
      if (a.saut <= 0) {
        a.saut = 0;
        a.vSaut = danse ? 4 : pres < 6 && j.etat === "roule" ? 3 : 0;
      }
      a.lacet = danse ? douxAngle(a.lacet, cam.lacet + Math.sin(t * 5 + a.phase) * 0.35, dt, 8) : a.lacet;
    });

    // La caméra : derrière la tête, un peu en avant sur le chemin.
    const moi = partie.joueurs[0];
    const a = allures[0];
    let but: P3;
    let pente = 0.82;
    let zoom = 1;
    if (a.rentre >= 0 || moi.etat === "finie") {
      // On regarde ceux qui jouent encore, sinon le corps qui danse.
      const autre = partie.joueurs.find((j) => j.etat !== "finie");
      if (autre && a.rentre > REVISSE + 1.2) but = [autre.b.x * 0.6 + g.trou.x * 0.4, 0.8, autre.b.z * 0.6 + g.trou.z * 0.4];
      else {
        but = [a.corps[0], a.corps[1] + 1.2, a.corps[2] + 0.3];
        pente = 0.42;
        zoom = 0.62;
      }
    } else {
      // Sous le chocolat, on regarde l'éclaboussure, puis on revient là où elle va retomber.
      const o = moi.etat === "sous" && moi.depuis > 0.55 ? moi.place : { x: a.p[0], y: a.p[1] - RAYON, z: a.p[2] };
      const [vx, vz] = devant(g, o.x, o.z, 6.4);
      const k = moi.etat === "roule" ? 0.34 : 0.5 + 0.16 * borner((Math.hypot(o.x - g.trou.x, o.z - g.trou.z) - 9) / 8);
      but = [o.x + (vx - o.x) * k, borner(o.y / 3) * 3, o.z + (vz - o.z) * k];
      const proche = Math.hypot(a.p[0] - g.trou.x, a.p[2] - g.trou.z);
      zoom = 0.84 + 0.16 * borner(proche / 9);
      // Avant de tirer, on recule pour voir plus loin.
      if (moi.etat !== "roule") zoom += 0.26 * borner((proche - 9) / 8);
      if ((moi.etat === "vise" || moi.etat === "chute") && !visee) cam.lacet = douxAngle(cam.lacet, Math.atan2(-(vx - o.x), -(vz - o.z)), dt, 2.6);
      if (visee) zoom += visee.force * 0.06;
    }
    if (mode === "vol") {
      // D'abord le trou et son corps, puis tout le parcours vu de haut, puis la tête.
      vol += dt / (CALME ? 1.6 : 3.4);
      const u = adoucir(borner((vol - 0.76) / 0.24));
      const v = CALME ? 1 : adoucir(borner((vol - 0.16) / 0.26));
      const tout = vueEntiere(g);
      const [vx, vz] = devant(g, a.p[0], a.p[2], 6.4);
      const depart: P3 = [a.p[0] + (vx - a.p[0]) * 0.5, a.p[1] - RAYON, a.p[2] + (vz - a.p[2]) * 0.5];
      const c = allures.length > 1 ? ([g.trou.x, g.trou.y, g.trou.z - 1] as P3) : allures[0].corps;
      const pres = allures.length > 1 ? 0.8 : 0.6;
      cam.cible = melanger(melanger([c[0], c[1] + 1, c[2]], tout.cible, v), depart, u);
      cam.pente = 0.4 + 0.7 * v - 0.28 * u;
      cam.zoom = (pres + (tout.zoom - pres) * v) * (1 - u) + 1.1 * u;
      if (vol >= 1) mode = "jeu";
      return;
    }
    const vite = moi.etat === "roule" ? 5 : 3.4;
    cam.cible = [doux(cam.cible[0], but[0], dt, vite), doux(cam.cible[1], but[1], dt, 4), doux(cam.cible[2], but[2], dt, vite)];
    cam.pente = doux(cam.pente, pente, dt, 3);
    cam.zoom = doux(cam.zoom, zoom, dt, 3);
  }

  /** Le trajet de la tête qui sort du trou et se revisse : place, puis plus rien (le corps est entier). */
  function rentree(a: Allure, g: Gateau, id: Figurine): PoseFigurine[] {
    const u = a.rentre;
    const cou: P3 = [a.corps[0], a.corps[1] + troupe.cou(id) + 0.5, a.corps[2]];
    if (u < 0.35) {
      const k = u / 0.35;
      return troupe.tete(id, { x: a.p[0] + (g.trou.x - a.p[0]) * k, y: a.p[1] - k * k * 1.3, z: a.p[2] + (g.trou.z - a.p[2]) * k, taille: RAYON * (1 - k * 0.5), tour: a.tour, humeur: { nom: "waouh", t: t * 1000 } });
    }
    if (u < 0.75) return [];
    const k = borner((u - 0.75) / (REVISSE - 0.75));
    const e = adoucir(k);
    return troupe.tete(id, {
      x: g.trou.x + (cou[0] - g.trou.x) * e,
      y: g.trou.y - 0.4 + (cou[1] - g.trou.y + 0.4) * e + Math.sin(k * Math.PI) * 2.6,
      z: g.trou.z + (cou[2] - g.trou.z) * e,
      taille: RAYON * (0.6 + 0.6 * k),
      tour: produit3(autour([0, 1, 0], a.lacet + (1 - k) * 12), autour([1, 0, 0], (1 - k) * 6)),
      humeur: { nom: "fourire", t: t * 1000 },
    });
  }

  function dessiner() {
    const { l, h } = taille();
    const debout = h > l;
    const objets: Objet[] = [];
    const figurines: PoseFigurine[] = [];
    let vue: Vue;
    let ombre: { centre: P3; rayon: number };
    const base = t * 1000;
    if (!partie || mode === "accueil" || mode === "fin") {
      objets.push({ maille: vitrine.fixe }, { maille: vitrine.decor });
      if (mode === "fin") {
        const nb = podium.length;
        podium.forEach((id, i) => {
          const x = nb > 1 ? [0, -1.75, 1.7, 2.95][i] : 0;
          const s = i === 0 ? Math.abs(Math.sin(t * 4)) * 0.45 : 0;
          figurines.push(...troupe.poser(id, { x, y: s, z: nb > 1 ? [-3.2, -4, -4.1, -5.2][i] : -3.4, lacet: i === 0 ? Math.sin(t * 4) * 0.3 : 0, taille: i === 0 ? 1.1 : 0.95, jA: i === 0 ? Math.sin(t * 8) * 0.3 : 0, jB: i === 0 ? -Math.sin(t * 8) * 0.3 : 0, humeur: { nom: (["victoire", "content", "blase", "boude"] as const)[i], t: base + i * 700 } }));
        });
        vue = { cible: [nb > 1 ? 0.5 : 0, 1.1, -3.6], lacet: cam.lacet, pente: 0.2, demiL: nb > 1 ? 3 : 1.7, demiH: nb > 1 ? 1.9 : 1.35, fov: 0.5, marges: debout ? [h * 0.2, 0, nb > 1 ? h * 0.44 : h * 0.33, 0] : [h * 0.2, l * 0.44, 24, 0] };
      } else {
        // L'accueil : le corps cherche sa tête, qui roule autour de lui.
        const u = t * 0.75;
        const x = Math.sin(u) * 1.75;
        const z = -3.1 + Math.cos(u) * 1.15;
        const roule = autour([Math.cos(u), 0, Math.sin(u) * 0.6], Math.sin(u) * 0);
        const v = t * 2.4;
        const surprise = depuisHeros < 0.5 ? depuisHeros / 0.5 : 1;
        figurines.push(...troupe.poser(heros, { x: 0, y: 0, z: -3.4, sansTete: true, lacet: Math.sin(u - 0.5) * 0.7, taille: 0.8 + 0.2 * surprise, jA: Math.sin(t * 7) * 0.35, jB: -Math.sin(t * 7) * 0.35 }));
        figurines.push(...troupe.tete(heros, { x, y: 0.62 + Math.abs(Math.sin(t * 3.1)) * 0.5, z, taille: 0.62 * surprise, tour: produit3(produit3(autour([0, 1, 0], Math.sin(u) * 0.35), autour([0, 0, 1], CALME ? 0 : Math.sin(v) * 0.5)), roule), humeur: { nom: (["fourire", "malicieux", "waouh", "langue"] as const)[Math.floor(t / 3.2) % 4], t: base } }));
        objets.push({ maille: bouchon, M: suite(translation(0, troupe.cou(heros) + Math.abs(Math.sin(t * 7)) * 0.03, -3.4), tourY(t)) });
        vue = { cible: [0, 1.05, -3.2], lacet: cam.lacet, pente: 0.26, demiL: 2.7, demiH: 2, fov: 0.5, marges: debout ? [h * 0.27, 0, h * 0.33, 0] : [h * 0.1, l * 0.44, 24, 0] };
      }
      objets.push({ maille: riviere, M: translation(0, CHOCOLAT, -10), onde: [0.06, 1.3, 1.5], sansOmbre: true });
      ombre = { centre: [0, 0, -5], rayon: 11 };
    } else {
      const g = partie.g;
      const r = preparer(partie.n);
      objets.push({ maille: r.fixe }, { maille: r.decor }, { maille: riviere, M: translation(0, CHOCOLAT, r.milieu[2]), onde: [0.06, 1.3, 1.5], sansOmbre: true });
      let k = 0;
      for (const p of g.parts)
        if (p.bouge) {
          const [x, z] = decalage(p.bouge, partie.t);
          objets.push({ maille: r.plateaux[k++], M: translation(x, 0, z) });
        }
      g.fouets.forEach((f, i) => objets.push({ maille: r.fouets[i], M: suite(translation(f.x, 0, f.z), tourY(-angleFouet(f, partie!.t))) }));
      partie.joueurs.forEach((j, i) => {
        const a = allures[i];
        const revisse = a.rentre > REVISSE;
        const [x, y, z] = a.corps;
        if (revisse) {
          figurines.push(...troupe.poser(j.id, { x, y: y + a.saut, z, lacet: a.lacet, ecrase: a.saut < 0.05 ? 0.08 : -0.04, jA: Math.sin(t * 9 + a.phase) * 0.35, jB: -Math.sin(t * 9 + a.phase) * 0.35, humeur: { nom: j.coups <= g.par ? "victoire" : "fourire", t: base + i * 300 } }));
        } else {
          const decu = j.etat === "finie" && !j.dedans;
          figurines.push(...troupe.poser(j.id, { x, y: y + a.saut, z, lacet: a.lacet + (decu ? 0 : Math.sin(t * 1.3 + a.phase) * 0.25), sansTete: true, tangage: decu ? 0.18 : 0 }));
          if (troupe.est(j.id)) objets.push({ maille: bouchon, M: suite(translation(x, y + a.saut + troupe.cou(j.id), z), tourY(a.lacet)) });
          if (a.rentre >= 0) figurines.push(...rentree(a, g, j.id));
          else if (j.etat !== "sous" && !(j.etat === "finie" && !j.dedans && j.b.y < CHOCOLAT + 0.2)) {
            figurines.push(...troupe.tete(j.id, { x: a.p[0], y: a.p[1] - a.ecrase * 0.2, z: a.p[2], taille: RAYON * 1.04, tour: a.ecrase > 0.02 ? ecraser(a.tour, a.ecrase) : a.tour, marbre: j.choco > 0 ? Math.min(0.86, j.choco * 1.2) : 0, pierre: BRUN, humeur: { nom: decu ? "triste" : a.humeur, t: base + i * 400 } }));
          }
        }
      });
      if (visee) points.forEach((p, i) => objets.push({ maille: perles[visee!.force > 0.82 ? 3 : visee!.force > 0.55 ? 2 : visee!.force > 0.28 ? 1 : 0], M: suite(translation(p[0], p[1] + (CALME ? 0 : Math.sin(t * 9 - i * 0.8) * 0.03), p[2]), echelle((0.09 + visee!.force * 0.13) * (1 - i / 22))), sansOmbre: true }));
      for (const e of eclats) {
        const u = e.t / 0.8;
        objets.push({ maille: eclat, M: suite(translation(e.p[0], e.p[1] - u * u * 1.2, e.p[2]), echelle(0.7 + u * 0.9, Math.sin(Math.min(1, u * 1.4) * Math.PI) * 1.3 + 0.05, 0.7 + u * 0.9)) });
      }
      const s = tremble && !CALME ? tremble * tremble * 0.25 : 0;
      vue = {
        cible: [cam.cible[0] + Math.sin(t * 61) * s, cam.cible[1] + Math.sin(t * 73) * s, cam.cible[2]],
        lacet: cam.lacet,
        pente: cam.pente - (debout ? 0 : 0.1),
        demiL: (debout ? 3.85 : 5) * cam.zoom,
        demiH: (debout ? 5.9 : 4.9) * cam.zoom,
        fov: 0.62,
        marges: debout ? [allures.length > 1 ? 132 : 96, 0, 60, 0] : [70, 0, 20, 0],
      };
      ombre = { centre: [cam.cible[0], 0, cam.cible[2] - Math.cos(cam.lacet) * 3], rayon: 14 };
    }
    dernier.vue = vue;
    m.rendre({ vue, ambiance: JOUR, objets, figurines, panneaux: [], pieces: pieces.toutes(), ombre, t: CALME ? 0 : t, airFigurines: [[0.76, 0.68, 0.76], [1.12, 1.04, 0.98]] });
  }

  return {
    charger: (ids: readonly Figurine[]) => {
      for (const id of ids) {
        troupe.charger(id);
        troupe.charger(id, true);
      }
      return troupe.pretes();
    },
    chargerTout: () => FIGURINES.forEach((id) => (troupe.charger(id), troupe.charger(id, true))),
    accueil: (id: Figurine) => {
      if (id !== heros) depuisHeros = 0;
      heros = id;
      mode = "accueil";
      partie = null;
      visee = null;
    },
    commencer: (p: Partie) => {
      partie = p;
      preparer(p.n);
      installer();
      mode = "vol";
      vol = 0;
    },
    passer: () => {
      if (mode === "vol") vol = Math.max(vol, 0.86);
    },
    enVol: () => mode === "vol",
    finir: (ids: Figurine[]) => {
      podium = ids;
      mode = "fin";
      partie = null;
      pieces.vider();
      pieces.confettis(0, 3.4, -3.4, CALME ? 20 : 160);
    },
    viser,
    montrer,
    pas,
    dessiner,
    lacet: () => cam.lacet,
    /** Où est la tête du joueur, sur l'écran. */
    ou: (i: number, dy = 0.8) => {
      const a = allures[i];
      return a ? m.projeter([a.p[0], a.p[1] + dy, a.p[2]]) : { x: 0, y: 0 };
    },
    pretPour: preparer,
    /** Où est le trou, sur l'écran. */
    trou: () => (partie ? m.projeter([partie.g.trou.x, partie.g.trou.y + 0.4, partie.g.trou.z]) : { x: 0, y: 0 }),
  };
}
export type Scene = ReturnType<typeof creerScene>;

/** Le moment où la tête se visse sur le cou, après être tombée dans le trou. */
export const REVISSE = 1.55;

/** Un pas de rotation vers une autre, en restant une rotation. */
function rapprocher(a: Float32Array, b: Float32Array, k: number): Float32Array {
  // L'écart entre les deux, en axe et angle.
  const tr = new Float32Array([a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]]);
  const d = produit3(b, tr);
  const c = Math.max(-1, Math.min(1, (d[0] + d[4] + d[8] - 1) / 2));
  const angle = Math.acos(c);
  if (angle < 1e-3) return b;
  const x = d[5] - d[7];
  const y = d[6] - d[2];
  const z = d[1] - d[3];
  const l = Math.hypot(x, y, z);
  if (l < 1e-4) return produit3(autour([0, 1, 0], angle * k), a);
  return produit3(autour([x / l, y / l, z / l], angle * k), a);
}
/** Aplatie un instant : moins haute, plus large. */
function ecraser(r: Float32Array, e: number): Float32Array {
  const o = new Float32Array(r);
  for (let c = 0; c < 3; c++) {
    o[c * 3] *= 1 + e * 0.5;
    o[c * 3 + 1] *= 1 - e;
    o[c * 3 + 2] *= 1 + e * 0.5;
  }
  return o;
}
export type { Matrice };

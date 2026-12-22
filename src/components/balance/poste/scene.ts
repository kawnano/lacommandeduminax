/**
 * Le poste de police de La balance (docs/design/la-balance/README.md) : le détecteur, son cadran et son aiguille, les têtes au bord ; la
 * balance contre la toise, avec son indice sur une pancarte. Le cadran est celui du jeu à plat : mêmes traits, mêmes zones, même geste.
 * Cette scène sait dessiner et bouger ; ce qui se passe et quand est décidé par partie.ts (un vrai salon) ou demo.ts (la démo de l'accueil).
 */
import { echelle, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { PoseFigurine } from "@/components/jeux/plein-jour/figurines";
import { creerPleinJour, type Ambiance, type Objet, type PanneauPose, type Vue } from "@/components/jeux/plein-jour/moteur";
import { arrondi, chargerImage, ecrire, ecrirePlanche, type Panneau, type Planche } from "@/components/jeux/plein-jour/panneaux";
import { creerPieces } from "@/components/jeux/plein-jour/pieces";
import { creerTroupe } from "@/components/jeux/plein-jour/troupe";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { ZONES } from "@/lib/balance";
import { FIGURINES, portraitFigurine } from "@/lib/figurines";
import { angleDe, CENTRE_Y, ecarter, JETON, PANCARTE, pointCadran, RAYON_TETES, valeurDe } from "./cadran";
import * as V from "./modeles";

/** La lampe du poste, un soir de service. */
const NUIT: Ambiance = {
  soleil: [-0.42, 0.62, 0.72],
  cSoleil: [2.15, 1.86, 1.42],
  ciel: [0.5, 0.56, 0.62],
  sol: [0.44, 0.36, 0.3],
  brume: [0.2, 0.34, 0.32],
  densite: 0.002,
  haut: [0.05, 0.1, 0.1],
  bas: [0.2, 0.34, 0.32],
  montee: 2,
};
const TITRE = "400 $ Bungee, sans-serif";
const TEXTE = "700 $ Geologica, sans-serif";
const ENCRE = "#1c2f50";
const PAPIER = "#fdf6e3";
/** Le dessin du cadran, en pixels, et ce qu'il mesure dans la scène : son centre est à `PIED` du bas. */
const FACE = { l: 1240, h: 640, large: 8.2 };
const PX = FACE.l / FACE.large;
const PIED = 0.1;
const BOUT = { l: 4.2, h: 1.14 };
/** Le plateau du bureau, et ce qui est posé dessus. */
const BUREAU = -0.95;
const COULEURS_ZONES = { 2: "#ffd75a", 3: "#ff9a1f", 4: "#1f9d55" } as const;
const MARCHES = [
  { x: 0, h: 2.5, couleur: "#f1b92e", encre: "#1d2b2a" },
  { x: -2.9, h: 1.7, couleur: "#27406b", encre: PAPIER },
  { x: 2.9, h: 1, couleur: "#3f7f73", encre: PAPIER },
];
const CONFETTIS: P3[] = [
  [1, 0.7, 0.05],
  [0.8, 0.06, 0.04],
  [1, 0.95, 0.8],
  [0.05, 0.4, 0.3],
  [0.05, 0.12, 0.45],
];
/** Où se tient la balance : derrière le détecteur quand l'écran est haut, à côté quand il est large. `p` et `pz` : sa pancarte. */
const PLACE = {
  haut: { x: 0, y: 6.05, z: -2.4, taille: 1, p: 1.3, pz: 2.3, lampe: 6.7, zLampe: -0.6 },
  large: { x: -8.3, y: BUREAU, z: -0.9, taille: 0.9, p: 1, pz: 2.3, lampe: 6.9, zLampe: -1.7 },
};
const HAUTEUR = 5.6;
/** Une tête plus loin que ça de sa position (en unités du cadran) n'a plus de tige. */
const TIGE_MAX = 14;

export type Tete = { id: string; figurine: string; position: number };
type TetePosee = Tete & { place: number; vue: number; entree: number; saute: number; vif: boolean };
/** Le décor : le cadran, avec la balance derrière (`haut`) ou à côté (`large`), ou sans elle (`seul`) ; ou le podium. */
export type Decor = "haut" | "large" | "seul" | "podium";

const vers = (a: number, b: number, pas: number) => (a < b ? Math.min(b, a + pas) : Math.max(b, a - pas));
const doux = (a: number, b: number, dt: number, vite: number) => a + (b - a) * (1 - Math.exp(-dt * vite));

export type ScenePoste = NonNullable<ReturnType<typeof creerScene>>;

/** Ce que la toile commune demande pour monter le poste. */
export const toilePoste = (calme: boolean) => ({ jeu: "balance", classe: "bp-toile", creer: (toile: HTMLCanvasElement, forcer: boolean) => creerScene(toile, { forcer, calme }) });

/** La scène sur cette toile ; null si l'appareil ne sait pas faire (le jeu passe alors à son dessin à plat). */
export function creerScene(toile: HTMLCanvasElement, { forcer = false, calme = false }: { forcer?: boolean; calme?: boolean } = {}) {
  const moteur = creerPleinJour(toile, { forcer });
  if (!moteur) return null;
  const r = moteur;
  const vent = calme ? 0 : 1;
  const maille = {
    salle: r.mailler(V.salle()),
    classeur: r.mailler(V.classeur()),
    toise: r.mailler(V.toise()),
    boitier: r.mailler(V.boitier()),
    aiguille: r.mailler(V.aiguille()),
    jeton: r.mailler(V.jeton(ENCRE)),
    jetonMoi: r.mailler(V.jeton("#e2342b")),
    tige: r.mailler(V.tige()),
    pancarte: r.mailler(V.pancarte()),
    lampe: r.mailler(V.lampe()),
    gyrophare: r.mailler(V.gyrophare()),
    verres: [r.mailler(V.verre(false)), r.mailler(V.verre(true))],
    socle: r.mailler(V.bloc("#8f4f29", 4)),
    marches: MARCHES.map((m) => r.mailler(V.bloc(m.couleur, m.h))),
  };
  const face = r.panneau(FACE.l, FACE.h);
  const zones = r.panneau(FACE.l, FACE.h);
  const indice = r.panneau(1000, 300);
  const bouts = [r.panneau(700, 190), r.panneau(700, 190)];
  const chiffres = r.panneau(128, 1920);
  const rayon = r.panneau(256, 256);
  const tableau = r.panneau(1024, 720);
  const numeros = MARCHES.map(() => r.panneau(256, 256));
  const portraits = new Map<string, Panneau>();
  const arret = new AbortController();
  const { charger, poser: poserFigurine } = creerTroupe(r, HAUTEUR, arret.signal);
  const pieces = creerPieces(CONFETTIS);

  /** Ce que la partie ou la démo règle ; le reste de l'état est à la scène. */
  const S = {
    decor: "haut" as Decor,
    moi: null as string | null,
    /** La figurine de la balance. */
    balance: null as string | null,
    /** Les zones autour de la cible, l'indice : montrés (1) ou cachés (0). */
    zones: 0,
    indice: 0,
    /** Où va l'aiguille, et comme elle tremble (1 : elle s'affole). */
    aiguille: 50,
    tremble: 0,
    /** Le gyrophare : 1, puis il s'éteint tout seul. */
    alerte: 0,
    podium: [] as string[],
    /** À gauche, le classeur et le gyrophare ; sans eux, le mur est uni derrière un titre. */
    meubles: true,
    t: 0,
  };
  const vu = { zones: 0, indice: 0, aiguille: 50, elan: 0 };
  let tetes: TetePosee[] = [];
  let vue: Vue | null = null;
  let but: Vue & { vite: number } = { cible: [0, 4.2, 0], lacet: 0, pente: 0.05, demiL: 5.75, demiH: 5, fov: 0.42, marges: [0, 0, 0, 0], vite: 3.6 };

  // --- Ce qui est écrit ---
  const X = FACE.l / 2;
  const Y = FACE.h - PIED * PX;
  function ecrireFixes() {
    // Le cadran : le même que le dessin à plat, un trait tous les 5, un long tous les 25.
    const g = face.g;
    g.clearRect(0, 0, FACE.l, FACE.h);
    g.strokeStyle = ENCRE;
    g.lineCap = "round";
    for (let i = 0; i <= 20; i++) {
      const a = angleDe(i * 5);
      const long = i % 5 === 0;
      const [r0, r1] = [3.86 * PX, (long ? 3.3 : 3.52) * PX];
      g.lineWidth = long ? 13 : 8;
      g.beginPath();
      g.moveTo(X + Math.cos(a) * r0, Y - Math.sin(a) * r0);
      g.lineTo(X + Math.cos(a) * r1, Y - Math.sin(a) * r1);
      g.stroke();
    }
    face.maj();
    chiffres.g.clearRect(0, 0, 128, 1920);
    for (let i = 0; i < 15; i += 5) ecrire(chiffres.g, String(150 + i * 5), { x: 0, y: 1802 - i * 128, l: 128, h: 116, police: TITRE, max: 50, couleur: "#23443f" });
    chiffres.maj();
    numeros.forEach((p, i) => {
      p.g.clearRect(0, 0, 256, 256);
      ecrire(p.g, String(i + 1), { x: 0, y: 8, l: 256, h: 256, police: TITRE, max: 200, couleur: MARCHES[i].encre });
      p.maj();
    });
  }
  /** Le rayon de la lampe. */
  function peindreRayon() {
    const { g } = rayon;
    const d = g.createLinearGradient(0, 0, 0, 256);
    d.addColorStop(0, "rgba(255,240,190,.5)");
    d.addColorStop(1, "rgba(255,240,190,0)");
    g.fillStyle = d;
    g.beginPath();
    for (const [x, y] of [[88, 0], [168, 0], [256, 256], [0, 256]]) g.lineTo(x, y);
    g.fill();
    rayon.maj();
  }
  /** Le tableau de l'enquête : tous les suspects, reliés par un fil rouge. */
  async function peindreTableau() {
    const images = await Promise.all(FIGURINES.map((f) => chargerImage(portraitFigurine(f, 128))));
    if (arret.signal.aborted) return;
    const { g } = tableau;
    const places = [[150, 120], [430, 90], [720, 130], [240, 380], [560, 330], [840, 400], [400, 520], [120, 540], [700, 560]];
    arrondi(g, 0, 0, 1024, 720, 24, "#8f4f29");
    arrondi(g, 26, 26, 972, 668, 8, "#d9a05f");
    g.strokeStyle = "#e2342b";
    g.lineWidth = 7;
    g.beginPath();
    for (const n of [0, 4, 2, 5, 4, 3, 6, 8, 5]) g.lineTo(places[n][0], places[n][1]);
    g.stroke();
    images.slice(0, places.length).forEach((image, n) => {
      g.save();
      g.translate(places[n][0], places[n][1]);
      g.rotate((((n * 37) % 11) - 5) * 0.03);
      g.fillStyle = "#fffdf5";
      g.fillRect(-66, -66, 132, 150);
      g.fillStyle = "#9cc3bb";
      g.fillRect(-56, -56, 112, 112);
      if (image) g.drawImage(image, -56, -56, 112, 112);
      g.fillStyle = "#e2342b";
      g.beginPath();
      g.arc(0, -64, 11, 0, 7);
      g.fill();
      g.restore();
    });
    tableau.maj();
  }
  function portrait(figurine: string): Panneau {
    let p = portraits.get(figurine);
    if (p) return p;
    p = r.panneau(192, 192);
    portraits.set(figurine, p);
    const { g, maj } = p;
    const fond = (image: HTMLImageElement | null) => {
      g.save();
      g.beginPath();
      g.arc(96, 96, 94, 0, 7);
      g.clip();
      g.fillStyle = "#cfe3cf";
      g.fillRect(0, 0, 192, 192);
      if (image) g.drawImage(image, 0, 0, 192, 192);
      g.restore();
      maj();
    };
    fond(null);
    void chargerImage(portraitFigurine(figurine, 256)).then((image) => image && !arret.signal.aborted && fond(image));
    return p;
  }

  ecrireFixes();
  peindreRayon();
  void peindreTableau();
  // Les polices du site peuvent arriver après : on réécrit alors ce qui est déjà affiché.
  const reecrire = new Map<string, () => void>([["fixes", ecrireFixes]]);
  void Promise.all([document.fonts.load('400 40px "Bungee"'), document.fonts.load('700 40px "Geologica"')]).then(
    () => {
      if (!arret.signal.aborted) for (const f of reecrire.values()) f();
    },
    () => {},
  );

  /** Les zones 2, 3 et 4 autour de la cible, une fois par manche. */
  function ecrireZones(cible: number) {
    const f = () => {
      const { g } = zones;
      g.clearRect(0, 0, FACE.l, FACE.h);
      const borner = (v: number) => Math.max(0, Math.min(100, v));
      for (const n of [2, 3, 4] as const) {
        g.fillStyle = COULEURS_ZONES[n];
        g.beginPath();
        g.moveTo(X, Y);
        g.arc(X, Y, 3.98 * PX, -angleDe(borner(cible - ZONES[n])), -angleDe(borner(cible + ZONES[n])));
        g.fill();
      }
      const deux = (ZONES[2] + ZONES[3]) / 2;
      const trois = (ZONES[3] + ZONES[4]) / 2;
      for (const [ecart, n] of [[-deux, 2], [-trois, 3], [0, 4], [trois, 3], [deux, 2]]) {
        const v = cible + ecart;
        if (v < 1 || v > 99) continue;
        const a = angleDe(v);
        ecrire(g, String(n), { x: X + Math.cos(a) * 3.24 * PX - 50, y: Y - Math.sin(a) * 3.24 * PX - 50, l: 100, h: 100, police: TITRE, max: 62, couleur: n === 4 ? "#fff" : ENCRE });
      }
      zones.maj();
    };
    reecrire.set("zones", f);
    f();
  }
  function ecrireBouts(gauche: string, droite: string) {
    const f = () =>
      [gauche, droite].forEach((texte, i) => {
        const p = bouts[i];
        p.g.clearRect(0, 0, p.l, p.h);
        arrondi(p.g, 4, 4, p.l - 8, p.h - 8, 26, PAPIER);
        ecrire(p.g, texte, { x: 30, y: 12, l: p.l - 60, h: p.h - 20, police: TEXTE, max: 84, min: 36, couleur: ENCRE });
        p.maj();
      });
    reecrire.set("bouts", f);
    f();
  }
  let ecrit = "";
  /** L'indice, sur la pancarte. Une image arrive après son texte. */
  function ecrireIndice(q: Planche) {
    const cle = `${q.texte}|${q.image ?? ""}`;
    if (cle === ecrit) return;
    ecrit = cle;
    let image: HTMLImageElement | null = null;
    const f = () => ecrirePlanche(indice, q, image, { police: TITRE, max: 150, min: 44, couleur: PAPIER, interligne: 1, marge: 20 });
    reecrire.set("indice", f);
    f();
    if (!q.image) return;
    void chargerImage(q.image).then((i) => {
      if (!i || arret.signal.aborted || ecrit !== cle) return;
      image = i;
      f();
    });
  }

  // --- Les têtes au bord du cadran ---
  function replacer() {
    const places = ecarter(tetes.map((t) => t.position));
    tetes.forEach((t, i) => (t.place = places[i]));
  }
  /** Pose une tête, ou la déplace ; `vif` : elle suit le doigt, sans glisser derrière. */
  function poser({ id, figurine, position }: Tete, vif = false) {
    let t = tetes.find((x) => x.id === id);
    if (t && t.position === position) return;
    if (!t) {
      t = { id, figurine, position, place: position, vue: position, entree: calme ? 1 : 0, saute: 0, vif: true };
      tetes.push(t);
    }
    t.position = position;
    t.vif ||= vif;
    replacer();
  }
  const oter = (garde: (id: string) => boolean) => {
    tetes = tetes.filter((t) => garde(t.id));
    replacer();
  };
  /** Une tête saute de joie, ou claque en se posant. */
  function sauter(id: string, duree: number) {
    const t = tetes.find((x) => x.id === id);
    if (t && !calme) t.saute = duree;
  }

  /** Une manche neuve : plus de têtes, plus d'indice, l'aiguille au milieu. */
  function vider() {
    tetes = [];
    pieces.vider();
    ecrit = "";
    Object.assign(S, { zones: 0, indice: 0, aiguille: 50, tremble: 0, alerte: 0 });
    Object.assign(vu, { zones: 0, indice: 0 });
  }
  function confettis(x: number, y: number, z: number, n: number) {
    if (!calme) pieces.confettis(x, y, z, n);
  }

  // --- La caméra ---
  /** La caméra va vers ce cadre ; `sec` : elle y est tout de suite. */
  function viser(v: Partial<Vue>, sec = false) {
    but = { ...but, ...v };
    if (sec || calme || !vue) vue = { ...but, cible: [...but.cible], marges: [...but.marges] };
  }
  /** Le cadre du décor : le cadran toujours entier. */
  function cadre(): Partial<Vue> {
    const entre = (bas: number, haut: number, demiL: number, x = 0): Partial<Vue> => ({ cible: [x, (bas + haut) / 2, 0], demiL, demiH: (haut - bas) / 2 });
    if (S.decor === "podium") return entre(-1.4, 7.2, 4.9);
    if (S.decor === "large") return entre(-1.25, 6.4, 8.9, -2.9);
    return entre(-1.25, S.decor === "seul" ? 6.2 : 11.9, 5.75);
  }

  function avancer(dt: number) {
    S.t += dt;
    if (vue) {
      const k = 1 - Math.exp(-dt * but.vite);
      for (const c of ["lacet", "pente", "demiL", "demiH", "fov"] as const) vue[c] += (but[c] - vue[c]) * k;
      vue.cible = vue.cible.map((x, i) => x + (but.cible[i] - x) * k) as P3;
      vue.marges = vue.marges.map((m, i) => m + (but.marges[i] - m) * k) as Vue["marges"];
    }
    if (calme) {
      Object.assign(vu, { zones: S.zones, indice: S.indice, aiguille: S.aiguille });
      for (const t of tetes) Object.assign(t, { vue: t.place, vif: false });
      return;
    }
    vu.zones = vers(vu.zones, S.zones, dt / 0.35);
    vu.indice = vers(vu.indice, S.indice, dt / 0.35);
    const vise = S.aiguille + (Math.sin(S.t * 9) * 30 + Math.sin(S.t * 23) * 9) * S.tremble;
    const affolee = S.tremble > 0.3;
    vu.elan += (-(vu.aiguille - vise) * (affolee ? 90 : 150) - vu.elan * (affolee ? 9 : 15)) * dt;
    vu.aiguille += vu.elan * dt;
    if (vu.aiguille < 0 || vu.aiguille > 100) {
      vu.aiguille = Math.max(0, Math.min(100, vu.aiguille));
      vu.elan *= -0.4;
    }
    S.alerte = Math.max(0, S.alerte - dt * 0.55);
    for (const t of tetes) {
      t.entree = Math.min(1, t.entree + dt * 5);
      t.vue = t.vif ? t.place : doux(t.vue, t.place, dt, 12);
      t.vif = false;
      t.saute = Math.max(0, t.saute - dt);
    }
    pieces.avancer(dt);
  }

  // --- Le dessin ---
  const ouTient = () => (S.decor === "large" ? PLACE.large : PLACE.haut);
  const matricePancarte = (): Matrice => {
    const q = ouTient();
    return suite(translation(q.x, q.y + q.p, q.z + q.pz), tourY(S.decor === "large" ? 0.12 : 0), tourZ(Math.sin(S.t * 1.1) * 0.015 * vent), echelle(vu.indice));
  };

  function dessinerDetecteur(o: Objet[], p: PanneauPose[]) {
    o.push({ maille: maille.boitier }, { maille: maille.aiguille, M: suite(translation(0, CENTRE_Y, 0.52), tourZ((0.5 - vu.aiguille / 100) * Math.PI)) });
    const hauteur = FACE.h / PX;
    const F = suite(translation(0, CENTRE_Y - PIED + hauteur / 2, 0.262), echelle(FACE.large, hauteur, 1));
    if (vu.zones > 0.01) {
      const k = 0.7 + 0.3 * vu.zones;
      p.push({ p: zones, M: suite(translation(0, CENTRE_Y, 0), echelle(k, k, 1), translation(0, -CENTRE_Y, 0), F), opacite: vu.zones, lueur: 0.6 });
    }
    p.push({ p: face, M: suite(translation(0, 0, 0.012), F) });
    bouts.forEach((b, i) => p.push({ p: b, M: suite(translation(i ? 2.28 : -2.28, -0.02, 0.925), echelle(BOUT.l, BOUT.h, 1)) }));
    for (const t of tetes) {
      const [x, y] = pointCadran(RAYON_TETES, t.vue);
      const [a, b] = pointCadran(4.36, t.position);
      const saut = t.saute ? Math.abs(Math.sin(t.saute * 9)) * 0.18 : 0;
      const estMoi = t.id === S.moi;
      const T = suite(translation(x, y + saut, 0.3 + (estMoi ? 0.12 : 0)), echelle(t.entree * (1.6 - 0.6 * t.entree)));
      o.push({ maille: estMoi ? maille.jetonMoi : maille.jeton, M: T });
      // Une tête écartée reste reliée à sa vraie position, sauf si sa tige devait traverser le cadran.
      if (Math.abs(t.place - t.position) < TIGE_MAX) {
        const penche = Math.atan2(y - b, x - a) - Math.PI / 2;
        o.push({ maille: maille.tige, M: suite(translation(a, b, 0.2), tourZ(penche), echelle(1, Math.hypot(x - a, y - b) * t.entree, 1)) });
      }
      p.push({ p: portrait(t.figurine), M: suite(T, translation(0, 0, 0.115), echelle(JETON * 1.75, JETON * 1.75, 1)), lueur: 0.7 });
    }
  }
  function dessinerBalance(o: Objet[], f: PoseFigurine[], p: PanneauPose[]) {
    const q = ouTient();
    const large = S.decor === "large";
    if (!large) o.push({ maille: maille.socle, M: translation(q.x, q.y - 4, q.z) });
    if (S.balance)
      f.push(
        ...poserFigurine(S.balance, {
          x: q.x,
          y: q.y,
          z: q.z,
          lacet: Math.sin(S.t * 0.7) * 0.12 * vent + (large ? 0.22 : 0),
          taille: q.taille,
          regard: S.indice ? 0 : -0.15,
          ecrase: Math.sin(S.t * 2.2) * 0.01 * vent,
        }),
      );
    if (vu.indice < 0.01) return;
    const T = matricePancarte();
    o.push({ maille: maille.pancarte, M: T });
    p.push({ p: indice, M: suite(T, translation(0, 0, 0.115), echelle(PANCARTE.l, PANCARTE.h, 1)) });
  }
  function dessinerPodium(o: Objet[], f: PoseFigurine[], p: PanneauPose[]) {
    S.podium.slice(0, 3).forEach((figurine, i) => {
      const { x, h } = MARCHES[i];
      o.push({ maille: maille.marches[i], M: translation(x, BUREAU, 0.2) });
      p.push({ p: numeros[i], M: suite(translation(x, BUREAU + h / 2, 1.27), echelle(0.95, 0.95, 1)) });
      const saut = i ? 0 : Math.abs(Math.sin(S.t * 4)) * 0.3 * vent;
      f.push(...poserFigurine(figurine, { x, y: BUREAU + h + saut, z: 0.1, taille: 0.72, lacet: Math.sin(S.t * 0.8 + i) * 0.15 * vent, ecrase: Math.sin(S.t * 2.2 + i * 2) * 0.01 * vent }));
    });
  }

  function dessiner() {
    if (!vue) return;
    const o: Objet[] = [];
    const f: PoseFigurine[] = [];
    const p: PanneauPose[] = [];
    const podium = S.decor === "podium";
    const q = ouTient();
    const x = podium ? 0 : q.x;
    const clignote = S.alerte > 0.02 && !calme && Math.sin(S.t * 16) > 0;
    const G = translation(-13, BUREAU, 0.9);
    o.push({ maille: maille.salle }, { maille: maille.toise, M: translation(x, 0, 0) });
    if (S.meubles) o.push({ maille: maille.classeur }, { maille: maille.gyrophare, M: G }, { maille: maille.verres[+clignote], M: G });
    for (const s of [-1, 1]) p.push({ p: chiffres, M: suite(translation(x + s * 5.25, 9.23, -4.02), echelle(1, 15, 1)) });
    p.push({ p: tableau, M: suite(translation(podium ? 13 : 10.6, 6.4, -4), echelle(8, 5.6, 1)) });
    const balancement = Math.sin(S.t * 0.8) * vent;
    const L = suite(translation(x + 0.2 + balancement * 0.06, podium ? 10.2 : q.y + q.lampe, podium ? -1.2 : q.z + q.zLampe), tourZ(balancement * 0.02));
    o.push({ maille: maille.lampe, M: L, sansOmbre: true });
    p.push({ p: rayon, M: suite(L, translation(0, -4.1, -0.9), echelle(8.4, 8, 1)), opacite: 0.75, lueur: 1 });
    if (podium) dessinerPodium(o, f, p);
    else {
      dessinerDetecteur(o, p);
      if (S.decor !== "seul") dessinerBalance(o, f, p);
    }
    // Le gyrophare bleuit la pièce quand quelqu'un est dans le mille.
    const eclat = clignote ? S.alerte : 0;
    const ambiance: Ambiance = { ...NUIT, ciel: [NUIT.ciel[0] * (1 - eclat * 0.3), NUIT.ciel[1] * (1 - eclat * 0.2), NUIT.ciel[2] + eclat * 0.5] };
    r.rendre({ vue, ambiance, objets: o, figurines: f, panneaux: p, pieces: pieces.toutes(), ombre: { centre: [vue.cible[0], vue.cible[1], -1], rayon: S.decor === "large" ? 13 : 9.5 }, t: S.t * vent });
  }

  return {
    S,
    charger,
    ecrireZones,
    ecrireBouts,
    ecrireIndice,
    poser,
    oter,
    sauter,
    vider,
    confettis,
    viser,
    cadre,
    avancer,
    dessiner,
    taille: r.taille,
    /** Le milieu d'une tête à l'écran, et la largeur de son jeton. */
    ecranTete(id: string) {
      const t = tetes.find((q) => q.id === id);
      if (!t) return null;
      const [x, y] = pointCadran(RAYON_TETES, t.vue);
      const a = r.projeter([x, y, 0.3]);
      return { ...a, cote: r.projeter([x + JETON * 2, y, 0.3]).x - a.x };
    },
    /** Le coin en haut à droite de la pancarte, à l'écran : la prime de la balance s'y accroche. */
    ecranPancarte() {
      const q = ouTient();
      return r.projeter([q.x + PANCARTE.l / 2, q.y + q.p + PANCARTE.h / 2, q.z + q.pz]);
    },
    /** La valeur du cadran sous un point de l'écran. */
    valeur(x: number, y: number) {
      const centre = r.projeter([0, CENTRE_Y, 0.4]);
      return valeurDe(x - centre.x, centre.y - y);
    },
    perdue: r.perdue,
    detruire: () => {
      arret.abort();
      r.detruire();
    },
  };
}

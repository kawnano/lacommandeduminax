/** Le musée à l'écran : la salle, les lampes, les faisceaux, les statues. La scène ne décide de rien, elle montre une partie (regles.ts) ou une ronde (gardien.ts). */
import type { NomExpression } from "@/lib/expressions";
import { creerPieces } from "@/components/jeux/plein-jour/pieces";
import { echelle, suite, tourY, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { Panneau } from "@/components/jeux/plein-jour/panneaux";
import type { P3 } from "@/components/jeux/ville3d/briques";
import type { PoseFigurine } from "../socle/figurines";
import type { Ambiance, Envoi, Lampe, Objet, PanneauPose, PleinJour } from "../socle/moteur";
import { CALME, ESSAI } from "../socle/toile";
import { creerTroupe, type Figurine } from "../socle/troupe";
import * as D from "./decor";
import { menacees, SALLE, type Ronde } from "./gardien";
import type { IdOeuvre, Plan, Point } from "./plans";
import { melerPose, pas, POSES } from "./poses";
import { OEUVRES, ouverture, reglagesNuit, type Partie } from "./regles";

const PENTE = 0.8;
const doux = (a: number, b: number, dt: number, vite: number) => a + (b - a) * (1 - Math.exp(-dt * vite));
const NUIT: Ambiance = { soleil: [-0.4, 0.85, 0.42], cSoleil: [0.36, 0.42, 0.72], ciel: [0.24, 0.24, 0.4], sol: [0.2, 0.13, 0.18], brume: [0.018, 0.008, 0.03], densite: 0.0, haut: [0.02, 0.015, 0.07], bas: [0.03, 0.015, 0.06], montee: 1 };
const ALLUME: Ambiance = { ...NUIT, cSoleil: [1.55, 1.3, 1.05], ciel: [0.66, 0.58, 0.66], sol: [0.45, 0.32, 0.32] };
const AIR_NUIT: [P3, P3] = [[0.4, 0.41, 0.6], [0.86, 0.88, 1.08]];
const AIR_ALLUME: [P3, P3] = [[0.42, 0.4, 0.52], [0.98, 0.9, 0.8]];
/** La salle de la ronde du gardien : pas de cloison, trois œuvres au fond, la verrière au milieu. */
export const PLAN_GARDIEN: Plan = { nom: "", depart: { x: 0, z: 6.4 }, corde: SALLE.sortie, murs: [], colonnes: [], bancs: [], statues: [], socles: [], oeuvres: SALLE.oeuvres, rondes: [] };
const PIERRE: P3 = [0.98, 0.96, 0.93];
const DECOR_PORTRAITS = ["ours", "parrain", "nain", "gobelin", "durag", "coureur"];

/** À plat sur le sol : l'image vue d'en haut. */
const auSol = (x: number, y: number, z: number, l: number, p: number, angle = 0): Matrice => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return new Float32Array([c * l, 0, -s * l, 0, -s * p, 0, -c * p, 0, 0, 1, 0, 0, x, y, z, 1]);
};
/** Face à la caméra. */
const deFace = (x: number, y: number, z: number, l: number, h: number, pente = PENTE): Matrice => {
  const c = Math.cos(pente);
  const s = Math.sin(pente);
  return new Float32Array([l, 0, 0, 0, 0, c * h, -s * h, 0, 0, s, c, 0, x, y, z, 1]);
};

export type VueVoleur = { p: Partie; moi: Figurine; humeur: NomExpression; statues: readonly Figurine[]; marge: [number, number, number, number]; zoom: number };
export type VueGardien = { r: Ronde; marge: [number, number, number, number]; vise: Point | null; choisie: number | null; noir: number; secoue: Map<number, number>; zoom: number };
export type Scene = ReturnType<typeof creerScene>;

export function creerScene(moteur: PleinJour, taille: () => { l: number; h: number }) {
  const troupe = creerTroupe(moteur, 1.62);
  const m = {
    socle: moteur.mailler(D.socle()),
    galette: moteur.mailler(D.galette()),
    presentoir: moteur.mailler(D.presentoir()),
    gemme: moteur.mailler(D.gemme()),
    vase: moteur.mailler(D.vase()),
    cadre: moteur.mailler(D.cadre(0.62, 0.78)),
    chevalet: moteur.mailler(D.chevalet()),
    corde: moteur.mailler(D.corde()),
    torche: moteur.mailler(D.lampeTorche()),
    sac: moteur.mailler(D.sac()),
    applique: moteur.mailler(D.applique()),
    grandCadre: moteur.mailler(D.cadre(0.98, 1.26, 0.12)),
  };
  const poussieres = creerPieces([[0.9, 0.87, 0.8], [0.75, 0.73, 0.7], [1, 1, 1]]);
  const confettis = creerPieces([[1, 0.68, 0.2], [0.75, 0.12, 0.25], [0.95, 0.92, 0.85], [0.1, 0.7, 0.62]]);

  // Les images : le faisceau, le halo, la lune au sol, l'anneau.
  const image = (l: number, h: number, f: (g: CanvasRenderingContext2D) => void) => {
    const p = moteur.panneau(l, h);
    f(p.g);
    p.maj();
    return p;
  };
  const faisceau = image(256, 256, (g) => {
    for (let i = 0; i < 26; i++) {
      const u = i / 25;
      const r = g.createLinearGradient(0, 256, 0, 0);
      r.addColorStop(0, "rgba(255,236,170,.1)");
      r.addColorStop(0.55, "rgba(255,226,150,.035)");
      r.addColorStop(1, "rgba(255,220,140,0)");
      g.fillStyle = r;
      g.beginPath();
      g.moveTo(128, 256);
      g.lineTo(128 - 126 * u, 0);
      g.lineTo(128 + 126 * u, 0);
      g.fill();
    }
  });
  const halo = image(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,214,140,.8)");
    r.addColorStop(0.35, "rgba(255,190,110,.25)");
    r.addColorStop(1, "rgba(255,170,90,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const eclatVert = image(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(120,255,235,.75)");
    r.addColorStop(0.4, "rgba(60,220,205,.22)");
    r.addColorStop(1, "rgba(40,200,190,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const lune = image(256, 256, (g) => {
    g.filter = "blur(4px)";
    g.fillStyle = "rgba(165,195,255,.62)";
    g.beginPath();
    g.arc(128, 128, 108, 0, 7);
    g.fill();
    g.globalCompositeOperation = "destination-out";
    g.strokeStyle = "#000";
    g.lineWidth = 11;
    for (const k of [70, 128, 186]) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k, 256);
      g.moveTo(0, k);
      g.lineTo(256, k);
      g.stroke();
    }
  });
  const colonneDeLune = image(64, 256, (g) => {
    const r = g.createLinearGradient(0, 0, 0, 256);
    r.addColorStop(0, "rgba(160,190,255,.0)");
    r.addColorStop(0.35, "rgba(160,190,255,.22)");
    r.addColorStop(1, "rgba(170,200,255,.3)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = "destination-in";
    const c = g.createLinearGradient(0, 0, 64, 0);
    c.addColorStop(0, "rgba(0,0,0,0)");
    c.addColorStop(0.35, "#000");
    c.addColorStop(0.65, "#000");
    c.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = c;
    g.fillRect(0, 0, 64, 256);
  });
  const anneau = (couleur: string) =>
    image(128, 128, (g) => {
      g.strokeStyle = couleur;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(64, 64, 52, 0, 7);
      g.stroke();
      const r = g.createRadialGradient(64, 64, 20, 64, 64, 60);
      r.addColorStop(0, "rgba(0,0,0,0)");
      r.addColorStop(1, couleur);
      g.globalAlpha = 0.3;
      g.fillStyle = r;
      g.beginPath();
      g.arc(64, 64, 52, 0, 7);
      g.fill();
    });
  const anneauMoi = anneau("#4fe3d2");
  const anneauSocle = anneau("#9db8ff");
  const anneauOr = anneau("#ffc94a");
  // Le halo de la figurine jouée : une lueur claire derrière elle, pour que même une figurine noire se détache des dalles.
  const auraMoi = image(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(200,250,255,.95)");
    r.addColorStop(0.62, "rgba(150,235,240,.6)");
    r.addColorStop(1, "rgba(120,220,230,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  /** Les pas du gardien quand il quitte le tapis : son nouveau chemin, entre la corde et la dernière œuvre. */
  let pistes: { de: Partie; p: Panneau } | null = null;
  function tracerPistes(p: Partie) {
    if (!p.alerte) return null;
    if (pistes?.de === p) return pistes.p;
    const q = pistes?.p.l === sol!.l && pistes.p.h === sol!.h ? pistes.p : moteur.panneau(sol!.l, sol!.h);
    pistes = { de: p, p: q };
    const { g, l, h } = q;
    g.clearRect(0, 0, l, h);
    g.fillStyle = "rgb(255,196,92)";
    const ronde = p.alerte.ronde.map((e) => sens.placer(e));
    let pied = 1;
    let reste = 0;
    ronde.forEach((A, i) => {
      const B = ronde[(i + 1) % ronde.length];
      const d = Math.hypot(B.X - A.X, B.Z - A.Z);
      const a = Math.atan2(B.X - A.X, B.Z - A.Z);
      for (; reste < d; reste += 0.42) {
        pied = -pied;
        g.save();
        g.translate((A.X + Math.sin(a) * reste + sens.L) * NET, (A.Z + Math.cos(a) * reste + sens.P) * NET);
        g.rotate(-a);
        g.translate(pied * 0.15 * NET, 0);
        g.beginPath();
        g.ellipse(0, 0.06 * NET, 0.075 * NET, 0.12 * NET, 0, 0, 7);
        g.ellipse(0, -0.12 * NET, 0.055 * NET, 0.055 * NET, 0, 0, 7);
        g.fill();
        g.restore();
      }
      reste -= d;
    });
    q.maj();
    return q;
  }

  // Les tableaux : les portraits du site, comme des huiles.
  const toiles = new Map<string, Panneau>();
  function peindre(id: string, fond: [string, string]) {
    const deja = toiles.get(id);
    if (deja) return deja;
    const p = moteur.panneau(196, 252);
    toiles.set(id, p);
    const img = new Image();
    const f = () => {
      const { g, l, h } = p;
      const r = g.createRadialGradient(l * 0.4, h * 0.3, 10, l / 2, h / 2, h * 0.75);
      r.addColorStop(0, fond[0]);
      r.addColorStop(1, fond[1]);
      g.fillStyle = r;
      g.fillRect(0, 0, l, h);
      if (img.complete && img.naturalWidth) {
        g.filter = "sepia(.35) saturate(.95) contrast(1.05)";
        g.drawImage(img, -l * 0.02, h * 0.17, l * 1.04, l * 1.04);
        g.filter = "none";
        // Le bas du portrait se perd dans l'ombre.
        const o = g.createLinearGradient(0, h * 0.62, 0, h);
        o.addColorStop(0, "rgba(0,0,0,0)");
        o.addColorStop(0.75, fond[1]);
        g.fillStyle = o;
        g.fillRect(0, h * 0.62, l, h * 0.38);
      }
      p.maj();
    };
    img.onload = f;
    img.src = `portraits/${id}.webp`;
    f();
    return p;
  }

  let plan: Plan | null = null;
  let sens = D.sens(false);
  let salle: Envoi | null = null;
  const NET = 34;
  let sol: Panneau | null = null;
  const connus = new Map<string, { salle: Envoi; sol: Panneau }>();
  function preparer(q: Plan) {
    const { l, h } = taille();
    const couche = l > h * 1.02;
    if (q === plan && sens.couche === couche && salle) return;
    plan = q;
    sens = D.sens(couche);
    const cle = `${q.nom}|${couche}`;
    let c = connus.get(cle);
    if (!c) connus.set(cle, (c = { salle: moteur.mailler(D.salle(q, sens)), sol: moteur.panneau(Math.round(sens.L * 2 * NET), Math.round(sens.P * 2 * NET)) }));
    ({ salle, sol } = c);
  }

  /** Jusqu'où va la lumière dans cette direction (monde). */
  function portee(ox: number, oz: number, dx: number, dz: number, max: number) {
    let r = max;
    for (const w of plan!.murs) {
      const { X, Z } = sens.placer(w);
      const [hl, hp] = sens.demi(w.l, w.p);
      let t0 = 0;
      let t1 = r;
      for (const [o, d, c, k] of [[ox, dx, X, hl], [oz, dz, Z, hp]]) {
        if (Math.abs(d) < 1e-6) {
          if (Math.abs(o - c) > k) t1 = -1;
          continue;
        }
        const a = (c - k - o) / d;
        const b = (c + k - o) / d;
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
      }
      if (t0 < t1) r = Math.min(r, t0 + 0.1);
    }
    for (const c of plan!.colonnes) {
      const { X, Z } = sens.placer(c);
      const b = (X - ox) * dx + (Z - oz) * dz;
      if (b < 0) continue;
      const e = (X - ox) ** 2 + (Z - oz) ** 2 - b * b;
      if (e < c.r * c.r) r = Math.min(r, b - Math.sqrt(c.r * c.r - e) + 0.05);
    }
    return Math.max(0.05, r);
  }
  type Torche = { X: number; Z: number; a: number; demi: number; portee: number; rouge?: boolean };
  /** La lumière au sol, coupée par les murs : exactement ce que voit le gardien. */
  function eclairerSol(torches: readonly Torche[]) {
    if (!sol) return;
    const { g, l, h } = sol;
    g.clearRect(0, 0, l, h);
    for (const t of torches) {
      const x = (t.X + sens.L) * NET;
      const z = (t.Z + sens.P) * NET;
      const r = g.createRadialGradient(x, z, 4, x, z, t.portee * NET);
      const c = t.rouge ? "255,120,90" : "255,226,140";
      r.addColorStop(0, `rgba(${c},.8)`);
      r.addColorStop(0.7, `rgba(${c},.55)`);
      r.addColorStop(0.97, `rgba(${c},.34)`);
      r.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = r;
      g.beginPath();
      g.moveTo(x, z);
      const N = 44;
      for (let i = 0; i <= N; i++) {
        const a = t.a - t.demi + (i / N) * t.demi * 2;
        const d = portee(t.X, t.Z, Math.sin(a), Math.cos(a), t.portee) * NET;
        g.lineTo(x + Math.sin(a) * d, z + Math.cos(a) * d);
      }
      g.closePath();
      g.fill();
      g.strokeStyle = `rgba(${c},.55)`;
      g.lineWidth = 2;
      g.stroke();
    }
    sol.maj();
  }

  // L'état qui glisse d'une image à l'autre.
  let t = 0;
  let dernier = 0;
  const moi = { marbre: 1, y: 0, pose: 0, figeait: false, p: {} as ReturnType<typeof pas>, marche: 0, x: 0, z: 0 };
  const decale = [0, 0];
  let descente = 0;
  let secousse = 0;
  let zoom = 1;
  const statues = new Map<number, { X: number; Z: number; marbre: number }>();
  const prise = new Map<IdOeuvre, number>();

  /** La caméra : toute la salle, plus près quand le jeu le demande. */
  function vue(marges: [number, number, number, number], vers: { X: number; Z: number } | null, but: number, dt: number) {
    zoom = doux(zoom, but, dt, 3);
    const c = Math.sin(PENTE);
    const haut = sens.P * c + 3.2 * Math.cos(PENTE);
    const bas = (sens.P + 0.45) * c * 1.05;
    const k = 1 - 1 / zoom;
    const z0 = (bas - haut) / 2 / c;
    const s = CALME ? 0 : secousse;
    return {
      cible: [(vers?.X ?? 0) * k + Math.sin(t * 71) * s, 0.2 * (1 - k) + 0.8 * k, z0 * (1 - k) + (vers?.Z ?? 0) * k + Math.cos(t * 83) * s] as P3,
      lacet: 0,
      pente: PENTE,
      demiL: (sens.L + 0.35) / zoom,
      demiH: (haut + bas) / 2 / zoom,
      fov: 0.42,
      marges,
    };
  }

  function mobilier(objets: Objet[], panneaux: PanneauPose[], lampes: Lampe[], oeuvres: (o: IdOeuvre) => number, allume: boolean, dt: number) {
    objets.push({ maille: salle! });
    const { L, P } = sens;
    // Les grands portraits du mur du fond.
    const n = sens.couche ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * ((L * 2 - 0.9) / n);
      const id = DECOR_PORTRAITS[i % DECOR_PORTRAITS.length];
      objets.push({ maille: m.grandCadre, M: translation(x, 1.98, -P + 0.1) });
      panneaux.push({ p: peindre(id, ["#8a7a4a", "#2b2418"]), M: suite(translation(x, 1.98, -P + 0.13), echelle(0.98, 1.26, 1)), lueur: allume ? 0.25 : 0.12 });
    }
    for (let i = 0; i < n - 1; i++) {
      const x = (i - (n - 2) / 2) * ((L * 2 - 0.9) / n);
      objets.push({ maille: m.applique, M: translation(x, 1.75, -P) });
      panneaux.push({ p: halo, M: deFace(x, 1.98, -P + 0.35, 1.9, 1.9), ajoute: true, lueur: 1, opacite: 0.75 });
      if (i === 0 || i === n - 2) lampes.push({ p: [x, 2.0, -P + 0.7], c: [1.5, 0.85, 0.4], portee: 4.6 });
    }
    // Les œuvres
    for (const o of OEUVRES) {
      const u = oeuvres(o);
      prise.set(o, doux(prise.get(o) ?? 0, u, dt, 9));
      const s = 1 - prise.get(o)!;
      const { X, Z } = sens.placer(plan!.oeuvres[o]);
      const saut = Math.sin((1 - s) * Math.PI) * 0.5;
      const flotte = CALME ? 0 : Math.sin(t * 2 + X) * 0.02;
      if (o === "tableau") {
        objets.push({ maille: m.chevalet, M: translation(X, 0, Z) });
        if (s > 0.03) {
          const M = suite(translation(X, 1.05 + saut, Z + 0.08), echelle(s));
          objets.push({ maille: m.cadre, M });
          panneaux.push({ p: peindre("gorille", ["#a89a58", "#36402c"]), M: suite(M, translation(0, 0, 0.02), echelle(0.62, 0.78, 1)), lueur: 0.35 });
          panneaux.push({ p: halo, M: deFace(X, 1.05, Z + 0.1, 1.7, 1.7), ajoute: true, lueur: 1, opacite: 0.3 * s });
        }
        continue;
      }
      objets.push({ maille: m.presentoir, M: translation(X, 0, Z) });
      if (s < 0.03) continue;
      if (o === "gemme") {
        objets.push({ maille: m.gemme, M: suite(translation(X, D.H_STAND + 0.03 + flotte + saut, Z), tourY(t * 0.9), echelle(1.15 * s)) });
        panneaux.push({ p: eclatVert, M: deFace(X, 1.2, Z, 1.9, 1.9), ajoute: true, lueur: 1, opacite: (0.55 + (CALME ? 0 : Math.sin(t * 3) * 0.12)) * s });
        lampes.push({ p: [X, 1.5, Z + 0.2], c: [0.15, 0.9, 0.8], portee: 2.2 });
      } else objets.push({ maille: m.vase, M: suite(translation(X, D.H_STAND - 0.02 + saut, Z), echelle(1.1 * s)) });
    }
    // La lune, par la verrière
    const c = sens.placer(plan!.corde);
    panneaux.push({ p: lune, M: auSol(c.X, 0.06, c.Z, 2.5, 2.5, 0.35), ajoute: true, lueur: 1, opacite: allume ? 0.35 : 0.85 });
    if (!allume) lampes.push({ p: [c.X, 3.4, c.Z], c: [0.5, 0.7, 1.5], portee: 4.4 });
    return c;
  }

  function torche(objets: Objet[], panneaux: PanneauPose[], lampes: Lampe[], q: Torche, y = 0.74, rouge = false) {
    const dx = Math.sin(q.a);
    const dz = Math.cos(q.a);
    const X = q.X;
    const Z = q.Z;
    objets.push({ maille: m.torche, M: suite(translation(X, y, Z), tourY(q.a), echelle(1.25)) });
    // Le voile de lumière s'arrête au premier mur.
    const aux = (o: number, d: number, k: number) => (Math.abs(d) < 1e-3 ? 99 : ((d > 0 ? k : -k) - o) / d);
    const l = Math.max(0.6, Math.min(q.portee * 0.98, portee(X, Z, dx, dz, q.portee), aux(X, dx, sens.L), aux(Z, dz, sens.P)));
    const large = Math.tan(q.demi) * l * 1.9;
    const cx = X + dx * (0.3 + l / 2);
    const cz = Z + dz * (0.3 + l / 2);
    // Couché le long du faisceau, qui descend un peu.
    panneaux.push({ p: faisceau, M: new Float32Array([dz * large, 0, -dx * large, 0, dx * l, -0.45, dz * l, 0, 0, 1, 0, 0, cx, y - 0.2, cz, 1]), ajoute: true, lueur: 1, opacite: rouge ? 0.85 : 0.72 });
    panneaux.push({ p: halo, M: deFace(X + dx * 0.4, y + 0.06, Z + dz * 0.4, 0.95, 0.95), ajoute: true, lueur: 1, opacite: 1 });
    lampes.push({ p: [X - dx * 0.1, y + 0.5, Z - dz * 0.1], c: rouge ? [3.2, 1.1, 0.8] : [2.5, 2.0, 1.1], portee: q.portee * 1.5, vers: [dx, -0.13, dz], ouverture: q.demi * 1.02 });
  }

  /** Une partie de voleur. */
  function voleur(v: VueVoleur) {
    const { p } = v;
    const dt = Math.min(ESSAI ? 0.4 : 0.05, Math.max(0, t - dernier));
    dernier = t;
    preparer(p.plan);
    const objets: Objet[] = [];
    const panneaux: PanneauPose[] = [];
    const lampes: Lampe[] = [];
    const gens: PoseFigurine[] = [];
    const reg = reglagesNuit(p.nuit);
    // Les torches d'abord : elles comptent plus que les appliques.
    // Quand il inspecte par devant, il se décale : on voit toujours la tête de la « statue ».
    const lui = sens.placer(p.voleur);
    const places = p.gardiens.map((g, i) => {
      const { X, Z } = sens.placer(g);
      const cote = lui.X > 0 ? -1 : 1;
      const devant = g.mode === "inspecte" && Z > lui.Z + 0.2 && Math.abs(X - lui.X) < 1.05;
      decale[i] = doux(decale[i], devant ? lui.X + cote * 1.05 - X : 0, dt, 5);
      const x = X + decale[i];
      const vise = Math.abs(decale[i]) > 0.05;
      return { X: x, Z, a: vise ? Math.atan2(lui.X - x, lui.Z - Z) : null };
    });
    const torches = p.gardiens.map((g, i): Torche => {
      const { X, Z } = places[i];
      const a = places[i].a ?? sens.angle(g.dir + g.lampe);
      return { X: X + Math.sin(a) * 0.45 + Math.cos(a) * 0.3, Z: Z + Math.cos(a) * 0.45 - Math.sin(a) * 0.3, a, demi: ouverture(p, i), portee: reg.portee, rouge: g.mode === "poursuite" };
    });
    eclairerSol(p.gardiens.map((g, i) => ({ ...torches[i], X: places[i].X, Z: places[i].Z, rouge: g.mode === "poursuite" })));
    panneaux.push({ p: sol!, M: auSol(0, 0.055, 0, sens.L * 2, sens.P * 2), ajoute: true, lueur: 1, opacite: 0.42 });
    const pas2 = tracerPistes(p);
    if (pas2) {
      panneaux.push({ p: pas2, M: auSol(0, 0.05, 0, sens.L * 2, sens.P * 2), lueur: 1, opacite: 0.75 });
    }
    torches.forEach((q) => torche(objets, panneaux, lampes, q, 0.74, q.rouge));
    const lune = mobilier(objets, panneaux, lampes, (o) => (p.prises[o].prise ? 1 : 0), false, dt);

    // La corde tombe dès la première œuvre.
    const nb = OEUVRES.filter((o) => p.prises[o].prise).length;
    descente = nb ? doux(descente, 1, dt, 5) : 0;
    if (nb) {
      const balance = CALME ? 0 : Math.sin(t * 1.7) * 0.05 * (2 - descente);
      objets.push({ maille: m.corde, M: suite(translation(lune.X + balance, (1 - descente) * 9, lune.Z), tourY(t * 0.2)) });
      panneaux.push({ p: anneauOr, M: auSol(lune.X, 0.07, lune.Z, 1.6 + (CALME ? 0 : Math.sin(t * 5) * 0.12), 1.6 + (CALME ? 0 : Math.sin(t * 5) * 0.12)), ajoute: true, lueur: 1, opacite: descente });
      panneaux.push({ p: colonneDeLune, M: deFace(lune.X, 3.4, lune.Z - 0.05, 2.1, 7, 0), ajoute: true, lueur: 1, opacite: descente * 0.8 });
    }

    // Les vraies statues, et les socles vides
    p.plan.statues.forEach((s, i) => {
      const { X, Z } = sens.placer(s);
      objets.push({ maille: m.socle, M: translation(X, 0, Z) });
      // Au téléphone comme sur l'ordinateur, elles restent un peu tournées vers nous.
      const a = sens.angle(s.dir);
      const f = Math.atan2(Math.sin(a), Math.cos(a) + 0.7);
      gens.push(...troupe.poser(v.statues[i % v.statues.length], { x: X, y: D.H_SOCLE, z: Z, lacet: f, marbre: 1, pierre: PIERRE, ...POSES[(i * 2 + p.nuit) % POSES.length], humeur: { nom: "neutre", t: 0, qui: "marbre" } }));
    });
    p.plan.socles.forEach((s, i) => {
      const { X, Z } = sens.placer(s);
      objets.push({ maille: m.socle, M: translation(X, 0, Z) });
      if (p.voleur.socle !== i) panneaux.push({ p: anneauSocle, M: auSol(X, D.H_SOCLE + 0.02, Z, 0.95, 0.95), ajoute: true, lueur: 1, opacite: CALME ? 0.6 : 0.5 + Math.sin(t * 2.4 + i) * 0.25 });
    });

    // Les gardiens
    const { X: moiX, Z: moiZ } = sens.placer(p.voleur);
    const prend = p.gardiens.reduce((k, g, i) => (Math.hypot(g.x - p.voleur.x, g.z - p.voleur.z) < Math.hypot(p.gardiens[k].x - p.voleur.x, p.gardiens[k].z - p.voleur.z) ? i : k), 0);
    p.gardiens.forEach((g, i) => {
      const tient = p.fin === "attrape" && i === prend;
      const lieu = { X: places[i].X, Z: places[i].Z };
      // Attrapé : il le tient par le col, face à nous.
      if (tient) Object.assign(lieu, { X: moiX + 0.62, Z: moiZ - 0.05 });
      const { X, Z } = lieu;
      const a = tient ? -0.35 : (places[i].a ?? sens.angle(g.dir));
      const court = !tient && g.mode === "poursuite";
      const marche = g.marche * 3.6;
      const bouge = !tient && (g.mode === "ronde" || g.mode === "approche" || g.mode === "retour" || court);
      const humeur: NomExpression = tient ? "fier" : court ? (g.t < 0.75 ? "siffle" : "rage") : g.mode === "inspecte" ? "suspicieux" : g.mode === "approche" ? "sceptique" : g.mode === "cherche" ? "colere" : g.mode === "volteface" ? "surpris" : p.alerte?.g === i ? "suspicieux" : p.nerfs ? "inquiet" : "blase";
      const k = court ? 1 : 0.62;
      gens.push(
        ...troupe.poser("controleur", {
          x: X,
          z: Z,
          y: bouge && !CALME ? Math.abs(Math.sin(marche)) * (court ? 0.09 : 0.03) : 0,
          lacet: a,
          jA: bouge ? Math.sin(marche) * k : 0,
          jB: bouge ? -Math.sin(marche) * k : 0,
          ...(tient ? { jB: 0.9 } : {}),
          tangage: tient ? -0.08 : court ? 0.2 : g.mode === "inspecte" ? 0.22 : 0.03,
          roulis: bouge ? Math.sin(marche) * 0.05 : 0,
          regard: Math.max(-1.1, Math.min(1.1, g.lampe)),
          taille: 1.1,
          humeur: { nom: humeur, t: t * 1000, qui: `g${i}` },
        }),
      );
    });

    // Le voleur : en couleurs quand il marche, de marbre dès qu'il s'arrête.
    const q = p.voleur;
    const { X, Z } = sens.placer(q);
    if (Math.hypot(q.x - moi.x, q.z - moi.z) > 1.5) Object.assign(moi, { y: 0, marbre: 1, x: q.x, z: q.z });
    moi.marche += Math.hypot(q.x - moi.x, q.z - moi.z) * 4.6;
    moi.x = q.x;
    moi.z = q.z;
    const enMouvement = q.bouge || p.fin === "attrape";
    if (!enMouvement && !moi.figeait) moi.pose = 1 + Math.floor(Math.abs(Math.sin(p.t * 91.7)) * 5);
    moi.figeait = !enMouvement;
    moi.marbre = doux(moi.marbre, enMouvement || p.fin ? 0 : 1, dt, enMouvement ? 14 : 11);
    moi.y = doux(moi.y, q.socle >= 0 ? D.H_SOCLE : 0, dt, 16);
    const pris = p.fin === "attrape";
    const vise = pris ? { jA: Math.sin(t * 13) * 0.9, jB: -Math.sin(t * 13) * 0.9, roulis: Math.sin(t * 4) * 0.14 } : enMouvement ? pas(moi.marche) : p.fin === "sorti" ? { jA: 0.5, jB: -0.3 } : POSES[moi.pose];
    moi.p = melerPose(moi.p, vise, 1 - Math.exp(-dt * (enMouvement ? 18 : 22)));
    const tremble = CALME || q.bouge ? 0 : Math.max(0, p.doute - 0.45) * 0.09;
    const monte = p.fin === "sorti" ? Math.max(0, finT) ** 2 * 3.4 : pris ? Math.min(1, finT * 5) * 0.55 : p.sortie * 0.5;
    const a = pris ? 0.25 : sens.angle(q.dir);
    const deFaceUnPeu = Math.atan2(Math.sin(a), Math.cos(a) + (enMouvement ? 0 : 1.1 * moi.marbre));
    gens.push(...troupe.poser(v.moi, { x: X + Math.sin(t * 60) * tremble, y: moi.y + monte, z: Z, lacet: deFaceUnPeu, marbre: moi.marbre, pierre: PIERRE, ...moi.p, humeur: { nom: v.humeur, t: t * 1000, qui: "moi" } }));
    if (nb) {
      const dos = [X - Math.sin(deFaceUnPeu) * 0.36, Z - Math.cos(deFaceUnPeu) * 0.36];
      objets.push({ maille: m.sac, M: suite(translation(dos[0], moi.y + monte + 0.32, dos[1]), tourY(a), echelle(0.75 + nb * 0.28)) });
    }
    if (!p.fin) {
      panneaux.push({ p: anneauMoi, M: auSol(X, moi.y + (moi.y > 0.2 ? 0.02 : 0.075), Z, 1.25, 1.25), ajoute: true, lueur: 1, opacite: 1 });
      // De marbre, elle se voit déjà : la lueur ne reste qu'en partie.
      panneaux.push({ p: auraMoi, M: deFace(X, moi.y + 0.72, Z - 0.42, 2.3, 2.6), ajoute: true, lueur: 1, opacite: 0.95 - moi.marbre * 0.45 });
      lampes.push({ p: [X, moi.y + 2.1, Z + 1.1], c: [0.5, 0.75, 0.8], portee: 2.7 });
    }

    poussieres.avancer(dt);
    confettis.avancer(dt);
    secousse = doux(secousse, 0, dt, 7);
    moteur.rendre({ vue: vue(v.marge, { X, Z }, v.zoom, dt), ambiance: NUIT, objets, figurines: gens, panneaux, pieces: [...poussieres.toutes(), ...confettis.toutes()], ombre: { centre: [0, 0, 0], rayon: Math.max(sens.L, sens.P) + 1.6 }, t, lampes, airFigurines: AIR_NUIT });
  }
  /** Depuis quand la partie est finie (la montée à la corde). */
  let finT = 0;

  /** Une ronde de gardien. */
  function gardien(v: VueGardien) {
    const { r } = v;
    const dt = Math.min(ESSAI ? 0.4 : 0.05, Math.max(0, t - dernier));
    dernier = t;
    preparer(PLAN_GARDIEN);
    const objets: Objet[] = [];
    const panneaux: PanneauPose[] = [];
    const lampes: Lampe[] = [];
    const gens: PoseFigurine[] = [];
    const g = sens.placer({ x: 0, z: 6.35 });
    const vise = v.vise ? sens.placer(v.vise) : null;
    const a = vise ? Math.atan2(vise.X - g.X, vise.Z - g.Z) : sens.angle(Math.PI + Math.sin(t * 0.7) * 0.5);
    const q: Torche = { X: g.X + Math.sin(a) * 0.45 + Math.cos(a) * 0.3, Z: g.Z + Math.cos(a) * 0.45 - Math.sin(a) * 0.3, a, demi: 0.2, portee: vise ? Math.hypot(vise.X - g.X, vise.Z - g.Z) + 0.7 : 6 };
    torche(objets, panneaux, lampes, q);
    mobilier(objets, panneaux, lampes, (o) => (r.oeuvres[o] === "la" ? 0 : 1), true, dt);
    gens.push(...troupe.poser("controleur", { x: g.X, z: g.Z, lacet: a, taille: 1.1, regard: 0, humeur: { nom: r.fin === "gagne" ? "fier" : r.fin ? "larmes" : "suspicieux", t: t * 1000, qui: "g0" } }));
    if (r.phase === "lumiere" && !r.fin)
      for (const o of menacees(r)) {
        const { X, Z } = sens.placer(SALLE.oeuvres[o]);
        const k = 1.7 + (CALME ? 0 : Math.sin(t * 8) * 0.16);
        panneaux.push({ p: anneauRouge, M: auSol(X, 0.07, Z, k, k), lueur: 1, opacite: 0.95 });
      }
    for (const s of r.statues) {
      const { X, Z } = sens.placer(s);
      const e = statues.get(s.id) ?? { X, Z, marbre: 1 };
      statues.set(s.id, e);
      Object.assign(e, { X, Z });
      if (s.avant && r.phase === "lumiere" && poussiere) {
        const o = sens.placer(s.avant);
        panneaux.push({ p: tachePoussiere, M: auSol(o.X, 0.06, o.Z, 1.1, 1.1, s.id), opacite: 0.5 * Math.max(0, 1 - r.t / 6) });
      }
      if (s.parti) continue;
      const libre = s.pris || (r.fin && s.voleur);
      e.marbre = doux(e.marbre, libre ? 0 : 1, dt, 6);
      const k = v.secoue.get(s.id) ?? 0;
      const x = X + (CALME ? 0 : Math.sin(t * 55) * k * 0.09);
      const visage = sens.angle(s.dir);
      objets.push({ maille: m.galette, M: translation(x, 0, Z) });
      gens.push(
        ...troupe.poser(s.figurine as Figurine, {
          x,
          y: 0.15,
          z: Z,
          lacet: libre ? Math.sin(t * 2 + s.id) * 0.25 : sens.couche ? Math.atan2(Math.sin(s.dir), Math.cos(s.dir) + 0.4) : visage,
          marbre: e.marbre,
          pierre: PIERRE,
          ...(libre ? { jA: 0, jB: 0, regard: Math.sin(t * 5 + s.id) * 0.3 } : POSES[s.pose]),
          humeur: libre ? { nom: s.pris ? "gene" : "langue", t: t * 1000, qui: `s${s.id}` } : { nom: "neutre", t: 0, qui: "marbre" },
        }),
      );
      if (s.porte && !s.pris) objets.push({ maille: m.sac, M: suite(translation(x - 0.2, 0.45, Z - 0.42), echelle(0.8)) });
      if (s.pris) panneaux.push({ p: anneauOr, M: auSol(X, 0.17, Z, 1.25, 1.25), ajoute: true, lueur: 1, opacite: 0.9 });
      if (v.choisie === s.id) {
        const k = 1.5 + (CALME ? 0 : Math.sin(t * 7) * 0.1);
        panneaux.push({ p: anneauOr, M: auSol(X, 0.17, Z, k, k), ajoute: true, lueur: 1 }, { p: halo, M: auSol(X, 0.08, Z, 3, 3), ajoute: true, lueur: 1, opacite: 0.5 });
      }
      if (s.accusee) panneaux.push({ p: anneauRouge, M: auSol(X, 0.17, Z, 1.2, 1.2), lueur: 1, opacite: 0.75 });
    }
    poussieres.avancer(dt);
    confettis.avancer(dt);
    secousse = doux(secousse, 0, dt, 7);
    const n = 1 - v.noir * 0.9;
    const teinte = (c: P3): P3 => [c[0] * n, c[1] * n, c[2] * n];
    moteur.rendre({
      vue: vue(v.marge, vise, v.zoom, dt),
      ambiance: { ...ALLUME, cSoleil: teinte(ALLUME.cSoleil), ciel: teinte(ALLUME.ciel), sol: teinte(ALLUME.sol) },
      objets,
      figurines: gens,
      panneaux,
      pieces: [...poussieres.toutes(), ...confettis.toutes()],
      ombre: { centre: [0, 0, 0], rayon: Math.max(sens.L, sens.P) + 1.6 },
      t,
      lampes,
      airFigurines: AIR_ALLUME,
    });
  }
  let poussiere = false;
  const anneauRouge = anneau("#ff5a45");
  const tachePoussiere = image(128, 128, (g) => {
    for (let i = 0; i < 90; i++) {
      const a = i * 2.4;
      const r = 14 + ((i * 37) % 44);
      g.fillStyle = `rgba(245,240,228,${0.25 + ((i * 13) % 10) / 20})`;
      g.beginPath();
      g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1.5 + ((i * 7) % 4), 0, 7);
      g.fill();
    }
  });

  return {
    troupe,
    voleur,
    gardien,
    preparer,
    avancer(dt: number, fini: boolean) {
      t += dt;
      finT = fini ? finT + dt : 0;
    },
    /** Repartir d'une salle neuve. */
    neuve(avecPoussiere = false) {
      prise.clear();
      statues.clear();
      descente = 0;
      zoom = 1;
      moi.marbre = 1;
      moi.p = {};
      poussiere = avecPoussiere;
      poussieres.vider();
      confettis.vider();
    },
    secouer: (k: number) => void (secousse = Math.max(secousse, k)),
    eclats(q: Point, y: number, n: number, or = false) {
      const { X, Z } = sens.placer(q);
      (or ? confettis : poussieres).confettis(X, y, Z, CALME ? Math.min(6, n) : n);
    },
    /** De l'écran vers le plan : pousser à droite, c'est aller vers la droite de l'écran. */
    manette: (x: number, y: number): Point => (sens.couche ? { x: y, z: -x } : { x, z: y }),
    ecran(q: Point, y: number): [number, number] {
      const { X, Z } = sens.placer(q);
      const e = moteur.projeter([X, y, Z]);
      return [e.x, e.y];
    },
    couche: () => sens.couche,
  };
}

/**
 * La scène de La lucarne : trois toiles superposées. Le fond (ciel, city, gazon, ombres, tour, valise) en 2D,
 * les figurines 3D en WebGL, puis le devant (ballons, cages, effets, textes) en 2D. Le monde a son y vers le haut.
 * La scène ne connaît ni React ni le réseau : on lui donne un match (`Match`) et l'heure, elle dessine.
 */
import { cercles, PAR_ID, R, TERRAIN as T, type Ballon, type Colis, type Evenement, type IdFigurine, type Joueur, type Match, type Tour, type Valise } from "@/lib/lucarne/regles";
import { ENCRE_ETIQUETTE } from "@/lib/joueurs";
import { devantCage, fond, preparer, type Caches, type Vue } from "./decor";
import { creerRendu3D, type Modele, type Pose } from "@/components/jeux/figurines3d";
import { preparerVisage } from "@/components/figurines/visage-jeu";
import type { NomExpression } from "@/lib/expressions";

type Particule = { x: number; y: number; vx: number; vy: number; vie: number; t: number; c: string; r: number; g: number; confetti?: boolean };
type TexteMonde = { x: number; y: number; mot: string; couleur: string; t: number; vie: number };
type Affichage = { angle: number; regard: number };

/** Un joueur d'un duel, tel qu'on le marque dans la scène. */
export type Marque = { nom: string; couleur: string };
export type ModeScene = "match" | "menu" | "vitrine";
export type Toiles = { fond: HTMLCanvasElement; gl: HTMLCanvasElement; devant: HTMLCanvasElement };

const hasard = (a: number, b: number) => a + Math.random() * (b - a);
const CONFETTIS = ["#ffd23f", "#ff5fa2", "#1fb5a8", "#ffffff"];
/** Ce que le visage d'un joueur raconte : ce qu'il subit d'abord, puis le score, puis le geste. */
function humeur(p: Joueur, m: Match): NomExpression {
  const autre = m.joueurs[p === m.joueurs[0] ? 1 : 0];
  if (m.etat === "fin" && p.buts !== autre.buts) return p.buts > autre.buts ? "victoire" : "larmes";
  if (p.joie > 0) return "rire";
  if (p.tristesse > 0) return p.tristesse > 0.6 ? "choque" : "decu";
  if (p.sonne > 0) return "ko";
  if (p.glaceT > 0) return "peur";
  if (p.bugT > 0 || p.chatSurTete > 0) return "surpris";
  if (p.amende > 0) return "boude";
  if (p.grandT > 0) return "rage";
  if (p.frappeT > 0) return "effort";
  if (p.arme > 0) return "defi";
  if (p.sprintT > 0 || p.vitesseT > 0) return "content";
  return "neutre";
}
/** Une figurine pas encore gagnée, au choix : une ombre. */
const OMBRE = [0.015, 0.02, 0.045] as const;

export type Scene = ReturnType<typeof creerScene>;

/** null si le navigateur ne sait pas dessiner la 3D (WebGL2). */
export function creerScene(toiles: Toiles) {
  const rendu = creerRendu3D(toiles.gl);
  if (!rendu) return null;
  const r3 = rendu;
  const cf = toiles.fond.getContext("2d")!;
  const cd = toiles.devant.getContext("2d")!;
  const modeles = new Map<IdFigurine, Modele>();
  const affichage = new WeakMap<Joueur, Affichage>();
  let vue: Vue = { l: 1, h: 1, ppu: 1, sol: 1, cx: T.L / 2, dpr: 1, xMin: T.L / 2, xMax: T.L / 2, enHauteur: false };
  let caches: Caches | null = null;
  let particules: Particule[] = [];
  let textes: TexteMonde[] = [];
  const traines = new WeakMap<Ballon, { x: number; y: number }[]>();
  let debutOr: number | null = null;

  /** Charge les modèles 3D de ces figurines (version de saison d'abord, sinon celle de tous les jours). */
  async function charger(ids: readonly IdFigurine[], adresse: (id: IdFigurine) => string[], signal?: AbortSignal, calme = false) {
    await Promise.all(
      ids
        .filter((id) => !modeles.has(id))
        .map(async (id) => {
          let erreur: unknown = null;
          for (const a of adresse(id)) {
            try {
              modeles.set(id, await r3.charger(a, signal, preparerVisage(id, calme)));
              return;
            } catch (e) {
              erreur = e;
              if (signal?.aborted) throw e;
            }
          }
          throw erreur;
        }),
    );
  }

  /**
   * Cadre la scène selon l'écran. `bas` : la place prise par les boutons tactiles en bas (téléphone debout).
   * En match, le téléphone debout montre 8,8 unités et suit le jeu ; ailleurs, tout le terrain tient.
   */
  function mesurer(l: number, h: number, mode: ModeScene, tactile: boolean, limite?: number) {
    const enHauteur = h > l * 1.1;
    const enMatch = mode === "match";
    const bas = tactile && enMatch && enHauteur ? Math.min(230, h * 0.3) : 0;
    const haut = 66;
    const piedVue = enHauteur ? 0.55 : tactile && enMatch ? 2.6 : 1.25;
    // Le terrain entier, cages comprises, même au téléphone debout : on voit toujours les deux buts et l'adversaire (le PO, 19/12).
    // Debout, les cages sont un peu rognées (la caméra glisse vers elles quand le ballon approche) : les figurines restent plus grandes.
    const largeur = enHauteur ? T.L + 1.6 : T.L + 2 * T.PROF + 1;
    let ppu = Math.min(l / largeur, (h - bas - haut) / (8.9 + piedVue));
    let sol = h - bas - piedVue * ppu;
    // Hors du match, au téléphone debout : la scène se place entre le titre et les boutons.
    // `limite` : le haut des panneaux du bas ; la figurine se tient au-dessus quand l'écran est court.
    if (!enMatch && enHauteur) {
      ppu = l / 8.6;
      sol = h * 0.58;
      if (limite && sol > limite - 6) {
        sol = Math.max(h * 0.3, limite - 6);
        ppu = Math.max(l / 14, Math.min(ppu, (sol - 70) / 3.3));
      }
    }
    const demi = l / ppu / 2;
    let xMin = demi - T.PROF - 0.7;
    let xMax = T.L - xMin;
    // Debout, en match : les deux lignes de but restent toujours à l'écran.
    if (enHauteur && enMatch) {
      xMin = T.L + 0.3 - demi;
      xMax = demi - 0.3;
    }
    if (xMin > xMax) xMin = xMax = T.L / 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    vue = { l, h, ppu, sol, dpr, xMin, xMax, cx: Math.max(xMin, Math.min(xMax, vue.cx)), enHauteur };
    for (const c of [toiles.fond, toiles.devant]) {
      c.width = Math.round(l * dpr);
      c.height = Math.round(h * dpr);
    }
    caches = preparer(vue);
  }

  // --- Les effets (poussière, confettis, textes), nés des événements du match ---------------------------

  function poussiere(x: number, y: number, n: number, c: string, force = 3) {
    for (let i = 0; i < n; i++) particules.push({ x, y, vx: hasard(-force, force), vy: hasard(0.5, force * 1.2), vie: hasard(0.4, 0.9), t: 0, c, r: hasard(0.05, 0.13), g: -9 });
  }
  const texte = (x: number, y: number, mot: string, couleur = "#fff") => textes.push({ x, y, mot, couleur, t: 0, vie: 1.3 });

  function effet(e: Evenement) {
    const x = e.x ?? T.L / 2;
    const y = e.y ?? 1;
    switch (e.type) {
      case "frappe":
        poussiere(x, y, 6, "#ffffff", 2.5);
        break;
      case "transfert":
        poussiere(x, 1.2, 14, "#ffe14d", 4);
        poussiere(e.x2 ?? x, 1.2, 14, "#ffe14d", 4);
        texte(x, y, "Transfert", "#ffe14d");
        break;
      case "galerie":
        poussiere(x, 0.1, 18, "#7a5a3a", 3.5);
        break;
      case "surgit":
        poussiere(x, 0.2, 24, "#7a5a3a", 4.5);
        break;
      case "bonneteau":
        poussiere(x, y, 10, "#ffffff", 3);
        break;
      case "pierre":
        poussiere(x, y, 5, "#9aa0b4", 2);
        break;
      case "seisme":
        poussiere(x, 0.1, 30, "#c9a46a", 6);
        break;
      case "pose":
        poussiere(x, 0.3, 10, "#7bd389", 2.5);
        break;
      case "billets":
        poussiere(x, 0.5, 20, "#7bd389", 3);
        break;
      case "pschitt":
        poussiere(x, y, 12, "#ffffff", 2);
        texte(x, y + 1, "Raté");
        break;
      case "butEnOr":
        texte(T.L / 2, 6.5, "But en or", "#ffd23f");
        break;
      case "sprint":
        poussiere(x, 0.3, 12, "#d8d4cc", 3);
        break;
      case "amende":
        texte(x, y, "Amende");
        break;
      case "bug":
        poussiere(x, y - 0.6, 14, "#5ef2ff", 3);
        texte(x, y, "Bug", "#5ef2ff");
        break;
      case "carton":
        poussiere(x, 1.5, 20, "#ff3b3b", 4);
        texte(x, y, "Carton rouge", "#ff4a4a");
        break;
      case "retour":
        poussiere(x, 1, 18, "#ffffff", 3);
        break;
      case "livre":
        poussiere(x, y, 16, "#c8a06a", 3.5);
        texte(x, y + 1.2, "Livré", "#ffd23f");
        break;
      case "copie":
        poussiere(x, 1.4, 16, "#ffd23f", 3);
        texte(x, y, "Copié", "#ffd23f");
        break;
      case "but":
        for (let i = 0; i < 40; i++)
          particules.push({ x, y, vx: hasard(-6, 6), vy: hasard(2, 9), vie: hasard(0.8, 1.6), t: 0, c: CONFETTIS[i % 4], r: hasard(0.07, 0.14), g: -10, confetti: true });
        break;
    }
  }

  /** Les effets avancent, et la caméra suit le jeu (au téléphone debout, le terrain ne tient pas en entier). */
  function avancer(m: Match | null, dt: number, suivre: boolean) {
    for (const q of particules) {
      q.t += dt;
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (q.y < 0.03 && !q.confetti) {
        q.y = 0.03;
        q.vy *= -0.3;
        q.vx *= 0.6;
      }
    }
    particules = particules.filter((q) => q.t < q.vie);
    for (const x of textes) x.t += dt;
    textes = textes.filter((x) => x.t < x.vie);
    if (!m) return;
    for (const b of m.ballons) {
      const tr = traines.get(b) ?? [];
      tr.unshift({ x: b.x, y: b.y });
      tr.length = Math.min(tr.length, b.mode === "fee" ? 14 : 5);
      traines.set(b, tr);
      if (b.mode === "galerie" && Math.random() < 0.5) poussiere(b.x, 0.05, 1, "#7a5a3a", 1.5);
    }
    if (suivre) {
      const b = m.ballons.find((x) => !x.leurre) ?? m.ballons[0];
      const [a, c] = m.joueurs;
      const vise = Math.max(vue.xMin, Math.min(vue.xMax, b.x * 0.55 + ((a.x + c.x) / 2) * 0.45));
      vue.cx += (vise - vue.cx) * Math.min(1, dt * 4);
    }
  }

  function centrer(x: number, dt: number | null) {
    const cible = Math.max(vue.xMin, Math.min(vue.xMax, x));
    vue.cx = dt === null ? cible : vue.cx + (cible - vue.cx) * Math.min(1, dt * 4);
  }

  /** Oublie les effets d'un match fini. */
  function vider() {
    particules = [];
    textes = [];
    debutOr = null;
  }

  // --- Dessin --------------------------------------------------------------------------------------------

  const monde = (c: CanvasRenderingContext2D, sx = 0, sy = 0) =>
    c.setTransform(vue.dpr * vue.ppu, 0, 0, -vue.dpr * vue.ppu, vue.dpr * (vue.l / 2 - vue.cx * vue.ppu + sx), vue.dpr * (vue.sol + sy));
  const ecranX = (x: number) => (x - vue.cx) * vue.ppu + vue.l / 2;
  const ecranY = (y: number) => vue.sol - y * vue.ppu;

  function ballon(c: CanvasRenderingContext2D, b: Ballon) {
    c.save();
    c.translate(b.x, b.y);
    const tr = traines.get(b) ?? [];
    if (tr.length && (b.mode === "fee" || Math.hypot(b.vx, b.vy) > 9)) {
      for (let i = tr.length - 1; i > 0; i--) {
        const q = tr[i];
        c.globalAlpha = (1 - i / tr.length) * (b.mode === "fee" ? 0.6 : 0.2);
        c.fillStyle = b.mode === "fee" ? "#8ff0ff" : "#ffffff";
        c.beginPath();
        c.arc(q.x - b.x, q.y - b.y, b.r * (1 - (i / tr.length) * 0.6), 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    c.rotate(-b.rot);
    const r = b.r;
    const g = c.createRadialGradient(-r * 0.35, r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, "#c9cfe6");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = "#1c2150";
    const penta = (x: number, y: number, s: number, a: number) => {
      c.beginPath();
      for (let k = 0; k < 5; k++) {
        const u = a + (k * Math.PI * 2) / 5;
        c.lineTo(x + Math.cos(u) * s, y + Math.sin(u) * s);
      }
      c.fill();
    };
    penta(0, 0, r * 0.36, -Math.PI / 2);
    for (let k = 0; k < 5; k++) {
      const u = -Math.PI / 2 + (k * Math.PI * 2) / 5 + Math.PI / 5;
      penta(Math.cos(u) * r * 0.95, Math.sin(u) * r * 0.95, r * 0.34, u);
    }
    c.restore();
    c.strokeStyle = "rgba(10,14,40,.5)";
    c.lineWidth = 0.025;
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.stroke();
    c.restore();
  }

  function ombre(c: CanvasRenderingContext2D, x: number, y: number, l: number) {
    c.fillStyle = `rgba(5,15,25,${Math.max(0.05, 0.38 - y * 0.05)})`;
    c.beginPath();
    c.ellipse(x, 0.02, l * (1 - Math.min(0.5, y * 0.06)), 0.12, 0, 0, 7);
    c.fill();
  }

  function tour(c: CanvasRenderingContext2D, tr: Tour) {
    if (tr.troll) return brasDeTroll(c, tr);
    const monte = Math.min(1, tr.t / 0.4) * (tr.t > tr.duree - 0.4 ? (tr.duree - tr.t) / 0.4 : 1);
    const h = tr.h * monte;
    const x0 = tr.x - tr.l / 2;
    c.save();
    c.beginPath();
    c.rect(x0 - 0.3, 0, tr.l + 0.6, h + 0.5);
    c.clip();
    c.fillStyle = "#8a8fa6";
    c.fillRect(x0, 0, tr.l, h);
    c.strokeStyle = "#5d627a";
    c.lineWidth = 0.035;
    for (let y = 0.32, k = 0; y < h; y += 0.32, k++) {
      c.beginPath();
      c.moveTo(x0, y);
      c.lineTo(x0 + tr.l, y);
      c.stroke();
      for (let x = x0 + (k % 2 ? 0.17 : 0.34); x < x0 + tr.l; x += 0.34) {
        c.beginPath();
        c.moveTo(x, y - 0.32);
        c.lineTo(x, y);
        c.stroke();
      }
    }
    c.fillStyle = "#8a8fa6";
    for (let k = 0; k < 3; k++) c.fillRect(x0 - 0.08 + k * (tr.l / 2.5), h, tr.l / 4.2, 0.28);
    c.fillStyle = "#2b2140";
    c.fillRect(tr.x - 0.12, h * 0.55, 0.24, 0.42);
    c.fillStyle = "#4b3a2a";
    c.fillRect(tr.x - 0.02, h, 0.04, 0.9);
    c.fillStyle = "#3fa34d";
    c.beginPath();
    c.moveTo(tr.x + 0.02, h + 0.9);
    c.lineTo(tr.x + 0.02 - tr.cote * 0.5, h + 0.75 + Math.sin(tr.t * 8) * 0.05);
    c.lineTo(tr.x + 0.02, h + 0.58);
    c.fill();
    c.restore();
  }

  /** Le bras du Troll : il sort du sol devant le but, poing serré, et y retourne. */
  function brasDeTroll(c: CanvasRenderingContext2D, tr: Tour) {
    const monte = Math.min(1, tr.t / 0.3) * (tr.t > tr.duree - 0.35 ? Math.max(0, (tr.duree - tr.t) / 0.35) : 1);
    const h = tr.h * monte;
    const l = tr.l;
    c.save();
    c.beginPath();
    c.rect(tr.x - 1.5, 0, 3, h + 1.2);
    c.clip();
    c.fillStyle = "#56704a";
    c.beginPath();
    c.moveTo(tr.x - l * 0.42, 0);
    c.lineTo(tr.x - l * 0.36, h - 0.35);
    c.lineTo(tr.x + l * 0.36, h - 0.35);
    c.lineTo(tr.x + l * 0.48, 0);
    c.fill();
    c.fillStyle = "rgba(0,0,0,.18)";
    c.fillRect(tr.x + l * 0.12, 0, l * 0.3, h - 0.4);
    c.fillStyle = "#c9a227";
    c.fillRect(tr.x - l * 0.4, h * 0.42, l * 0.84, 0.16);
    c.fillStyle = "#5f7b52";
    c.beginPath();
    c.ellipse(tr.x, h - 0.05, l * 0.52, 0.42, 0, 0, 7);
    c.fill();
    c.fillStyle = "#6f8c60";
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.arc(tr.x - l * 0.36 + k * l * 0.24, h + 0.26, 0.15, 0, 7);
      c.fill();
    }
    c.strokeStyle = "#3d5233";
    c.lineWidth = 0.035;
    for (let k = 1; k < 4; k++) {
      c.beginPath();
      c.moveTo(tr.x - l * 0.48 + k * l * 0.24, h + 0.38);
      c.lineTo(tr.x - l * 0.48 + k * l * 0.24, h + 0.05);
      c.stroke();
    }
    c.restore();
    if (monte > 0 && monte < 1) {
      c.fillStyle = "#7a5a3a";
      for (let k = 0; k < 5; k++) {
        c.beginPath();
        c.arc(tr.x - 0.6 + k * 0.3, 0.06 + Math.abs(Math.sin(k * 7 + tr.t * 20)) * 0.25, 0.08, 0, 7);
        c.fill();
      }
    }
  }

  /** Le colis de la Livreuse. */
  function colis(c: CanvasRenderingContext2D, k: Colis, t: number) {
    c.save();
    c.translate(k.x, k.y);
    if (!k.pose) c.rotate(Math.sin(t * 9) * 0.25);
    c.fillStyle = "#b88a52";
    c.fillRect(-0.4, -0.3, 0.8, 0.6);
    c.fillStyle = "#e3cf9a";
    c.fillRect(-0.4, -0.05, 0.8, 0.1);
    c.fillRect(-0.05, -0.3, 0.1, 0.6);
    c.strokeStyle = "#7d5a30";
    c.lineWidth = 0.04;
    c.strokeRect(-0.4, -0.3, 0.8, 0.6);
    c.restore();
  }

  /** Le bug de l'IA : un petit écran qui grésille au-dessus de la tête. */
  function ecranBug(c: CanvasRenderingContext2D, x: number, y: number, t: number, calme: boolean) {
    c.save();
    c.translate(x + (calme ? 0 : Math.round(Math.sin(t * 37)) * 0.04), y);
    c.scale(1.4, 1.4);
    c.fillStyle = "#d1cfc5";
    c.beginPath();
    c.roundRect(-0.36, -0.28, 0.72, 0.56, 0.1);
    c.fill();
    c.fillStyle = "#04060b";
    c.fillRect(-0.28, -0.2, 0.56, 0.4);
    const k = calme ? 0 : Math.floor(t * 12);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = (i + k) % 3 === 0 ? "#ff4fd8" : "#5ef2ff";
      const l = 0.18 + (((i * 7 + k * 3) % 5) / 5) * 0.34;
      c.fillRect(-0.26 + (((i * 5 + k) % 4) / 4) * (0.5 - l), -0.17 + i * 0.09, l, 0.05);
    }
    c.restore();
  }

  /** L'amende du Contrôleur, collée sur la tête. */
  function ticket(c: CanvasRenderingContext2D, x: number, y: number, a: number) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = "#fbf6e8";
    c.fillRect(-0.32, -0.2, 0.64, 0.4);
    c.fillStyle = "#c22";
    c.fillRect(-0.32, 0.12, 0.64, 0.08);
    c.fillStyle = "#555";
    for (let k = 0; k < 3; k++) c.fillRect(-0.24, 0.02 - k * 0.09, k === 2 ? 0.26 : 0.46, 0.035);
    c.restore();
  }

  /** Le carton rouge, au-dessus du but de l'exclu, avec les secondes qui restent. */
  function carton(c: CanvasRenderingContext2D, x: number, y: number, n: number, sx: number, sy: number) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.12);
    c.fillStyle = "#e02424";
    c.fillRect(-0.28, -0.4, 0.56, 0.8);
    c.restore();
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    texteEcran(c, String(n), ecranX(x) + sx, ecranY(y) + sy + 2, Math.max(16, vue.ppu * 0.42), "#ffffff");
    c.restore();
  }

  /** La glace sous les pieds de celui qui glisse (le Père Noël). */
  function glace(c: CanvasRenderingContext2D, p: Joueur, t: number) {
    c.fillStyle = "rgba(190,230,255,.55)";
    c.beginPath();
    c.ellipse(p.x, 0.03, 1.4, 0.2, 0, 0, 7);
    c.fill();
    c.strokeStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(t * 5)})`;
    c.lineWidth = 0.04;
    c.beginPath();
    c.moveTo(p.x - 0.8, 0.05);
    c.lineTo(p.x - 0.2, 0.1);
    c.stroke();
  }

  /** La neige du Père Noël, qui tombe tant que dure le pouvoir. */
  function neige(c: CanvasRenderingContext2D, reste: number, t: number, calme: boolean) {
    const a = Math.min(1, reste * 1.5, (5 - reste) * 3) * (calme ? 0.5 : 1);
    c.fillStyle = `rgba(255,255,255,${0.85 * a})`;
    for (let i = 0; i < 70; i++) {
      const x = ((i * 7.31) % (T.L + 4)) - 2 + Math.sin(t * 1.3 + i) * 0.3;
      const y = T.PLAFOND - ((t * (calme ? 0.4 : 0.9 + (i % 5) * 0.15) + i * 0.37) % T.PLAFOND);
      c.beginPath();
      c.arc(x, y, 0.04 + (i % 3) * 0.025, 0, 7);
      c.fill();
    }
  }

  function valise(c: CanvasRenderingContext2D, v: Valise, t: number) {
    c.save();
    c.translate(v.x, v.y);
    if (!v.posee) c.rotate(t * 8);
    c.fillStyle = "#6b4226";
    c.fillRect(-0.36, -0.24, 0.72, 0.48);
    c.fillStyle = "#c79a3a";
    c.fillRect(-0.36, -0.03, 0.72, 0.06);
    c.fillRect(-0.06, -0.08, 0.12, 0.12);
    c.strokeStyle = "#3b2414";
    c.lineWidth = 0.06;
    c.beginPath();
    c.arc(0, 0.26, 0.12, 0, Math.PI);
    c.stroke();
    c.restore();
    if (v.posee)
      for (let k = 0; k < 3; k++) {
        const a = t * 2 + k * 2.1;
        c.save();
        c.translate(v.x + Math.cos(a) * 0.5, 0.7 + Math.sin(a * 1.3) * 0.25 + k * 0.15);
        c.rotate(Math.sin(a) * 0.6);
        c.fillStyle = "#7bd389";
        c.fillRect(-0.18, -0.09, 0.36, 0.18);
        c.fillStyle = "#3d8a4c";
        c.beginPath();
        c.arc(0, 0, 0.05, 0, 7);
        c.fill();
        c.restore();
      }
  }

  /** Le chat orange du Chat : en vol, ou accroché à une tête. */
  function petitChat(c: CanvasRenderingContext2D, x: number, y: number, a: number, s: number) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(s, s);
    c.fillStyle = "#f29a3a";
    c.beginPath();
    c.ellipse(0, 0, 0.42, 0.24, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(0.4, 0.14, 0.2, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(0.28, 0.28);
    c.lineTo(0.32, 0.46);
    c.lineTo(0.42, 0.32);
    c.moveTo(0.44, 0.32);
    c.lineTo(0.56, 0.46);
    c.lineTo(0.58, 0.26);
    c.fill();
    c.strokeStyle = "#f29a3a";
    c.lineWidth = 0.1;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-0.4, 0.05);
    c.quadraticCurveTo(-0.7, 0.2, -0.62, 0.45);
    c.stroke();
    c.fillStyle = "#fff4e6";
    c.beginPath();
    c.ellipse(0.3, -0.06, 0.14, 0.12, 0, 0, 7);
    c.fill();
    c.fillStyle = "#1c1c2c";
    c.beginPath();
    c.arc(0.46, 0.17, 0.035, 0, 7);
    c.arc(0.36, 0.17, 0.035, 0, 7);
    c.fill();
    c.strokeStyle = "#c7712a";
    c.lineWidth = 0.05;
    for (const dx of [-0.2, 0, 0.2]) {
      c.beginPath();
      c.moveTo(dx, 0.2);
      c.lineTo(dx + 0.05, 0.05);
      c.stroke();
    }
    c.restore();
  }

  /** La petite IA du Randonneur : tête-écran violette, robe rouge, maillet. */
  function petiteFee(c: CanvasRenderingContext2D, x: number, y: number, s: number, frappe: number, cote: number) {
    c.save();
    c.translate(x, y);
    c.scale(s * cote, s);
    c.fillStyle = "#e4473b";
    c.beginPath();
    c.moveTo(-0.16, -0.05);
    c.lineTo(0.16, -0.05);
    c.lineTo(0.24, -0.4);
    c.lineTo(-0.24, -0.4);
    c.fill();
    c.fillStyle = "#7d4fd8";
    c.fillRect(-0.24, -0.05, 0.48, 0.38);
    c.fillStyle = "#e9f3ff";
    c.fillRect(-0.18, 0.01, 0.36, 0.26);
    c.fillStyle = "#3a2a6a";
    c.fillRect(-0.11, 0.1, 0.06, 0.06);
    c.fillRect(0.05, 0.1, 0.06, 0.06);
    c.fillStyle = "rgba(200,240,255,.7)";
    c.beginPath();
    c.ellipse(-0.3, -0.05, 0.16, 0.08, -0.5, 0, 7);
    c.ellipse(0.3, -0.05, 0.16, 0.08, 0.5, 0, 7);
    c.fill();
    c.save();
    c.translate(0.22, -0.15);
    c.rotate(-1.2 + frappe * 2.2);
    c.fillStyle = "#8a5a2b";
    c.fillRect(-0.03, 0, 0.06, 0.5);
    c.fillStyle = "#c9cfe6";
    c.fillRect(-0.14, 0.44, 0.28, 0.16);
    c.restore();
    c.restore();
  }

  function etoiles(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
    for (let k = 0; k < 3; k++) {
      const a = t * 4 + (k * Math.PI * 2) / 3;
      c.save();
      c.translate(x + Math.cos(a) * 0.55, y + Math.sin(a) * 0.16);
      c.rotate(t * 3);
      c.fillStyle = "#ffd23f";
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 0.06 : 0.16;
        const u = (i * Math.PI) / 4;
        c.lineTo(Math.cos(u) * r, Math.sin(u) * r);
      }
      c.fill();
      c.restore();
    }
  }

  function texteEcran(c: CanvasRenderingContext2D, mot: string, x: number, y: number, taille: number, couleur: string, o: { contour?: string; alpha?: number; police?: string } = {}) {
    c.save();
    c.setTransform(vue.dpr, 0, 0, vue.dpr, 0, 0);
    c.globalAlpha = o.alpha ?? 1;
    c.font = o.police === "texte" ? `600 ${taille}px Geologica, sans-serif` : `${taille}px Bungee, Geologica, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = Math.max(3, taille / 7);
    c.strokeStyle = o.contour ?? "#0b1030";
    c.strokeText(mot, x, y);
    c.fillStyle = couleur;
    c.fillText(mot, x, y);
    c.restore();
  }

  function bulle(c: CanvasRenderingContext2D, mot: string, x: number, y: number, alpha: number) {
    c.save();
    c.setTransform(vue.dpr, 0, 0, vue.dpr, 0, 0);
    c.globalAlpha = alpha;
    c.font = `600 ${Math.max(13, Math.min(18, vue.ppu * 0.32))}px Geologica, sans-serif`;
    const l = c.measureText(mot).width + 20;
    const h = 32;
    const bx = Math.max(6, Math.min(vue.l - l - 6, x - l / 2));
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.roundRect(bx, y - h, l, h, 12);
    c.fill();
    c.beginPath();
    c.moveTo(x - 7, y - 1);
    c.lineTo(x + 7, y - 1);
    c.lineTo(x, y + 9);
    c.fill();
    c.fillStyle = "#0b1030";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(mot, bx + l / 2, y - h / 2 + 1);
    c.restore();
  }

  function pose(p: Joueur, t: number, b: Ballon | undefined): Pose | null {
    const modele = modeles.get(p.id);
    if (!modele) return null;
    const ph = 1 - p.frappeT / R.dureeFrappe;
    let jA = 0;
    let jB = 0;
    if (p.frappeT > 0) jA = ph < 0.22 ? -0.7 * (ph / 0.22) : ph < 0.5 ? -0.7 + 2.6 * ((ph - 0.22) / 0.28) : 1.9 * (1 - (ph - 0.5) / 0.5);
    else if (!p.sol) {
      jA = 0.55;
      jB = -0.35;
    } else if (Math.abs(p.vx) > 0.4) {
      jA = Math.sin(p.marche) * 0.6;
      jB = -Math.sin(p.marche) * 0.6;
    }
    if (p.frappeT > 0 && !p.sol) jB = -0.3;
    let cible = p.cote > 0 ? 0.78 : -0.78;
    let dy = 0;
    let penche = -p.vx * 0.012;
    let regard = 0;
    let ecrase = 0;
    if (p.joie > 0) {
      cible *= 0.15;
      dy = Math.abs(Math.sin(t * 9)) * 0.5 * p.joie;
      jA = Math.sin(t * 18) * 0.5;
      jB = -jA;
    }
    if (p.tristesse > 0) {
      penche = p.cote * 0.2 * p.tristesse;
      regard = -p.cote * 0.4;
    }
    if (b && p.joie <= 0 && p.tristesse <= 0) regard = (b.x - p.x) * p.cote < -0.8 ? -p.cote * 1.1 : 0;
    if (p.sonne > 0) {
      regard = Math.sin(t * 9) * 0.6;
      penche = Math.sin(t * 6) * 0.12;
    }
    const a = affichage.get(p) ?? { angle: cible, regard: 0 };
    a.angle += (cible - a.angle) * 0.18;
    a.regard += (regard - a.regard) * 0.15;
    affichage.set(p, a);
    if (p.ecraseT > 0) ecrase = -0.14 * (p.ecraseT / 0.16);
    else if (!p.sol && p.vy > 2) ecrase = 0.07;
    return {
      modele,
      proportions: p.f.proportions,
      x: p.x,
      y: p.y + dy,
      angle: a.angle,
      jA,
      jB,
      ecrase,
      penche,
      regard: a.regard,
      taille: p.taille0 * p.echelle,
      flash: Math.min(1, p.flash * 0.7 + (p.arme > 0 ? 0.22 + 0.18 * Math.sin(t * 12) : 0)),
    };
  }

  type Options = {
    /** Les mots du match (« Prêt ? », « But »…), seulement en match. */
    annonces: boolean;
    /** Mouvements réduits : pas de secousse ni de grossissement. */
    calme: boolean;
    /** Une seule figurine qui tourne sur elle-même (le choix de la figurine). */
    vitrine?: { id: IdFigurine; x: number; verrou: boolean } | null;
    /** En duel : le nom et la couleur de chaque joueur, au sol et au-dessus de la tête. */
    marques?: [Marque, Marque] | null;
  };

  /** La couleur du joueur, en cercle sous ses pieds. */
  function cercleAuSol(c: CanvasRenderingContext2D, x: number, echelle: number, couleur: string) {
    c.save();
    c.beginPath();
    c.ellipse(x, 0.02, 0.95 * echelle, 0.24 * echelle, 0, 0, 7);
    c.strokeStyle = couleur;
    c.lineWidth = 0.1;
    c.stroke();
    c.globalAlpha = 0.4;
    c.fillStyle = couleur;
    c.fill();
    c.restore();
  }

  /** Le nom du joueur au-dessus de sa tête, sur sa couleur (à l'écran, en pixels). */
  function etiquette(c: CanvasRenderingContext2D, { nom, couleur }: Marque, x: number, y: number, taille: number) {
    c.save();
    c.setTransform(vue.dpr, 0, 0, vue.dpr, 0, 0);
    c.font = `700 ${taille}px Geologica, sans-serif`;
    const mot = nom.length > 12 ? `${nom.slice(0, 11)}…` : nom;
    const l = c.measureText(mot).width + taille * 1.1;
    const cx = Math.max(l / 2 + 4, Math.min(vue.l - l / 2 - 4, x));
    c.fillStyle = couleur;
    c.beginPath();
    c.roundRect(cx - l / 2, y - taille * 0.75, l, taille * 1.5, taille * 0.45);
    c.moveTo(x - taille * 0.35, y + taille * 0.7);
    c.lineTo(x + taille * 0.35, y + taille * 0.7);
    c.lineTo(x, y + taille * 1.15);
    c.fill();
    c.fillStyle = ENCRE_ETIQUETTE;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(mot, cx, y + taille * 0.06);
    c.restore();
  }

  function dessiner(m: Match | null, t: number, o: Options) {
    if (!caches) return;
    const secoue = m && m.secousse > 0 && !o.calme;
    const sx = secoue ? (Math.random() - 0.5) * 14 * m.secousse : 0;
    const sy = secoue ? (Math.random() - 0.5) * 10 * m.secousse : 0;
    cf.setTransform(vue.dpr, 0, 0, vue.dpr, sx * vue.dpr, sy * vue.dpr);
    fond(cf, caches, vue, t);
    monde(cf, sx, sy);
    cd.setTransform(1, 0, 0, 1, 0, 0);
    cd.clearRect(0, 0, toiles.devant.width, toiles.devant.height);
    r3.effacer(Math.round(vue.l * vue.dpr), Math.round(vue.h * vue.dpr), { x: vue.cx - sx / vue.ppu, y: (vue.sol + sy - vue.h / 2) / vue.ppu, hx: vue.l / 2 / vue.ppu, hy: vue.h / 2 / vue.ppu });

    if (o.vitrine) {
      const v = o.vitrine;
      const modele = modeles.get(v.id);
      ombre(cf, v.x, 0, 1.0);
      if (modele) {
        const f = PAR_ID[v.id];
        const p = f.proportions;
        const taille = (f.gabarit / ((p.cou - modele.bas) * p.corps + 2 * p.hr * p.tete)) * 1.25;
        modele.visage?.vivre(v.verrou ? "neutre" : "sourire", t * 1000);
        r3.dessiner({ modele, proportions: p, x: v.x, y: 0, angle: Math.sin(t * 0.7) * 0.9 + 0.2, jA: 0, jB: 0, taille, ecrase: o.calme ? 0 : Math.sin(t * 3) * 0.015, penche: 0, regard: 0, flash: 0, teinte: v.verrou ? OMBRE : undefined });
      }
      monde(cd, sx, sy);
      devantCage(cd, -1);
      devantCage(cd, 1);
      return;
    }
    if (!m) return;
    // Le sol : ombres, tour, valise, galerie du nain, ondes du séisme, traînées de vitesse.
    for (const p of m.joueurs) if (p.glaceT > 0 && p.exclu <= 0) glace(cf, p, t);
    for (const p of m.joueurs) if (p.exclu <= 0) ombre(cf, p.x, p.y, 0.7 * p.echelle);
    if (o.marques) m.joueurs.forEach((p, k) => p.exclu <= 0 && cercleAuSol(cf, p.x, p.echelle, o.marques![k].couleur));
    for (const b of m.ballons) if (b.mode !== "galerie") ombre(cf, b.x, b.y, b.r * 1.1);
    if (m.tour) tour(cf, m.tour);
    if (m.valise) valise(cf, m.valise, t);
    for (const b of m.ballons)
      if (b.mode === "galerie") {
        cf.fillStyle = "#6b4a2e";
        cf.beginPath();
        cf.ellipse(b.x, 0.05, 0.55, 0.22, 0, 0, Math.PI);
        cf.fill();
        cf.strokeStyle = "rgba(60,35,20,.6)";
        cf.lineWidth = 0.08;
        cf.beginPath();
        cf.moveTo(b.x, 0.02);
        cf.lineTo(b.x - Math.sign(b.vx) * 2.5, 0.02);
        cf.stroke();
      }
    for (const a of m.anneaux) {
      cf.strokeStyle = `rgba(255,230,170,${1 - a.t / 0.8})`;
      cf.lineWidth = 0.12;
      cf.beginPath();
      cf.ellipse(a.x, 0.05, a.t * 12, 0.25 + a.t * 0.4, 0, 0, 7);
      cf.stroke();
    }
    for (const p of m.joueurs)
      if (p.vitesseT > 0 && Math.abs(p.vx) > 1) {
        cf.strokeStyle = "rgba(255,225,77,.45)";
        cf.lineWidth = 0.06;
        const s = Math.sign(p.vx);
        for (let k = 0; k < 4; k++) {
          const y = 0.5 + k * 0.45;
          cf.beginPath();
          cf.moveTo(p.x - s * 0.5, y);
          cf.lineTo(p.x - s * (1.4 + k * 0.2), y);
          cf.stroke();
        }
      }
    // Les figurines.
    const b0 = m.ballons.find((b) => !b.leurre);
    for (const p of m.joueurs) {
      const f = p.exclu > 0 ? null : pose(p, t, b0);
      if (!f) continue;
      f.modele.visage?.vivre(humeur(p, m), t * 1000, p === m.joueurs[0] ? 0 : 1);
      r3.dessiner(f);
    }
    // Le devant : ballons, cages, effets.
    monde(cd, sx, sy);
    for (const b of m.ballons) if (b.mode !== "galerie") ballon(cd, b);
    devantCage(cd, -1);
    devantCage(cd, 1);
    for (const q of particules) {
      cd.globalAlpha = Math.max(0, 1 - q.t / q.vie);
      cd.fillStyle = q.c;
      if (q.confetti) {
        cd.save();
        cd.translate(q.x, q.y);
        cd.rotate(q.t * 9);
        cd.fillRect(-q.r, -q.r / 2, q.r * 2, q.r);
        cd.restore();
      } else {
        cd.beginPath();
        cd.arc(q.x, q.y, q.r, 0, 7);
        cd.fill();
      }
    }
    cd.globalAlpha = 1;
    if (m.chatVol) {
      const c = m.chatVol;
      const u = Math.min(1, c.t / c.duree);
      const a = cercles(m.joueurs[c.de])[0];
      const z = cercles(m.joueurs[c.vers])[0];
      petitChat(cd, a.x + (z.x - a.x) * u, a.y + (z.y + z.r - a.y) * u + Math.sin(u * Math.PI) * 2.5, 0, 1);
    }
    if (m.colis) colis(cd, m.colis, t);
    for (const p of m.joueurs) {
      if (p.exclu > 0) {
        carton(cd, p.cote > 0 ? 1.1 : T.L - 1.1, 6.4 + (o.calme ? 0 : Math.sin(t * 3) * 0.1), Math.ceil(p.exclu), sx, sy);
        continue;
      }
      const h = cercles(p)[0];
      if (p.amende > 0) ticket(cd, h.x, h.y + h.r * 0.85, o.calme ? 0 : Math.sin(t * 7) * 0.12);
      if (p.bugT > 0) ecranBug(cd, h.x, h.y + h.r + 0.45, t, !!o.calme);
      if (p.chatSurTete > 0) petitChat(cd, h.x, h.y + h.r * 0.95, Math.sin(t * 10) * 0.15, 0.85);
      if (p.sonne > 0) etoiles(cd, h.x, h.y + h.r + (p.chatSurTete > 0 ? 0.5 : 0.15), t);
      if (p.arme > 0) {
        cd.strokeStyle = `rgba(255,210,63,${0.5 + 0.4 * Math.sin(t * 12)})`;
        cd.lineWidth = 0.07;
        cd.beginPath();
        cd.ellipse(p.x, 0.06, 0.9, 0.22, 0, 0, 7);
        cd.stroke();
        if ((p.armeId ?? p.id) === "randonneur") petiteFee(cd, h.x - p.cote * (h.r + 0.3), h.y + 0.3 + Math.sin(t * 6) * 0.1, 0.8, 0, p.cote);
      }
    }
    if (m.neige > 0) neige(cd, m.neige, t, o.calme);
    if (m.fee) petiteFee(cd, m.fee.x, m.fee.y + Math.sin(m.fee.t * 20) * 0.05, 1.1, Math.min(1, m.fee.t / 0.18), m.fee.cote);
    if (o.marques)
      m.joueurs.forEach((p, k) => {
        if (p.exclu > 0 || p.bulle) return;
        const h = cercles(p)[0];
        const haut = p.bugT > 0 ? 1.5 : p.chatSurTete > 0 || p.sonne > 0 || p.amende > 0 ? 1.15 : 0.62;
        etiquette(cd, o.marques![k], ecranX(h.x) + sx, ecranY(h.y + h.r + haut) + sy, Math.max(13, vue.ppu * 0.3));
      });
    // Textes du monde (« Transfert », « Raté »), bulles, annonces.
    for (const x of textes) texteEcran(cd, x.mot, ecranX(x.x) + sx, ecranY(x.y + x.t * 0.8) + sy, Math.max(18, vue.ppu * 0.5), x.couleur, { alpha: Math.min(1, (x.vie - x.t) * 3) });
    for (const p of m.joueurs)
      if (p.bulle) {
        const h = cercles(p)[0];
        bulle(cd, p.bulle.mot, ecranX(h.x) + sx, ecranY(h.y + h.r + 0.45) + sy, Math.min(1, (p.bulle.vie - p.bulle.t) * 4));
      }
    if (o.annonces) {
      const cx = vue.l / 2;
      const cy = Math.min(vue.sol * 0.42, vue.h * 0.4);
      const gros = Math.min(78, vue.l * 0.16);
      if (m.etat === "depart") texteEcran(cd, m.etatT > 0.5 ? "Prêt ?" : "Allez", cx, cy, gros * 0.8, "#ffffff");
      if (m.etat === "but" && m.dernierBut !== null) {
        const k = Math.min(1, (R.pauseBut - m.etatT) * 5);
        const s = o.calme ? 1 : 1 + (1 - k) * 0.6;
        texteEcran(cd, "But", cx, cy, gros * 1.3 * s, "#ffd23f", { contour: "#b4471d" });
        texteEcran(cd, o.marques?.[m.dernierBut].nom ?? m.joueurs[m.dernierBut].f.nom, cx, cy + gros * 0.95, gros * 0.36, "#ffffff", { police: "texte" });
      }
      if (m.butEnOr && m.etat === "jeu" && m.temps === 0) {
        debutOr ??= m.t;
        if (t % 1.2 < 0.9 && m.t - debutOr < 2.5) texteEcran(cd, "But en or", cx, cy, gros * 0.7, "#ffd23f");
      }
    }
  }

  return {
    charger,
    aLeModele: (id: IdFigurine) => modeles.has(id),
    mesurer,
    effet,
    avancer,
    centrer,
    vider,
    dessiner,
    get vue() {
      return vue;
    },
    perdue: () => r3.perdue(),
  };
}

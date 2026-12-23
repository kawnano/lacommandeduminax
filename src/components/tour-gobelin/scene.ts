/* La tour du Roi gobelin · la scène : l'entrée de la mine, le filon à toucher, les piocheurs, les porteurs,
   le Roi sur son trésor (docs/design/tour-gobelin/README.md). Les personnages sont des images rendues une fois
   par le moteur 3D (moteur3d.ts) ; la scène les pose sur une toile 2D. */
import { METIERS, court, type Rgb } from "@/lib/tour-gobelin/regles";
import type { Image3d, Moteur3d, Piece } from "./moteur3d";
import type { Partie } from "./partie";

export type SonScene = "clic" | "rat" | "pepite";
export type Scene = {
  taille: (w: number, h: number) => void;
  dessiner: (dt: number) => void;
  /** Un toucher sur la scène : ce qui a été touché. */
  toucher: (x: number, y: number) => "filon" | "pepite" | "rat" | null;
  centreFilon: () => { x: number; y: number };
  achat: (k: number) => void;
  texte: (txt: string, grand?: boolean) => void;
  tour: (gain: number) => void;
  tas: (gain: number) => void;
};

const PROFIL = -1.15;
const POSES = [0.05, 0.55, 1];
const PEAUX: Rgb[] = [[0.15, 0.36, 0.085], [0.2, 0.4, 0.1], [0.3, 0.42, 0.12], [0.12, 0.3, 0.1], [0.32, 0.4, 0.1], [0.18, 0.3, 0.22]];
/** Les postes des piocheurs, autour du filon : x et profondeur en rayons du filon, taille. */
const POSTES: [number, number, number][] = [[-1.08, 0.02, 1], [1.08, 0.02, 1], [-0.94, -0.3, 0.86], [0.96, -0.28, 0.86], [-1.22, 0.28, 1.06], [1.22, 0.28, 1.06], [-0.8, -0.5, 0.76], [0.82, -0.48, 0.76]];

function alea(graine: number) {
  let s = graine >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}
/** L'allure d'un gobelin : tirée d'une graine, pour que chacun garde la sienne. */
export function allure(k: number, v = 0): Piece {
  const r = alea(k * 97 + v * 31 + 7);
  const pk = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  return {
    peau: k === 0 ? pk(PEAUX) : [0.15, 0.36, 0.085],
    tenue: METIERS[k].tenue,
    tenue2: pk<Rgb>([[0.25, 0.2, 0.12], [0.6, 0.15, 0.1], [0.15, 0.15, 0.2]]),
    coif: k === 0 ? pk([0, 0, 2, 4, 1]) : [0, 0, 2, 0, 0, 4, 0, 1, 2, 4][k] ?? 0,
    nez: Math.floor(r() * 3),
    dent: Math.floor(r() * 3),
    or: Math.floor(r() * 4),
    ventre: r() * 0.5,
    taille: 0.94 + r() * 0.12,
  };
}
/** Le buste de chaque métier, pour la boutique (une fois pour toutes). */
export function bustes(m: Moteur3d): Image3d[] {
  return METIERS.map((x, k) =>
    m.piece({ ...allure(k, 1), ...(k ? { porte: x.porte, pas: 0 } : { out: 1, outM: [0.5, 0.5, 0.52], pose: 0.15 }), boite: [-0.82, 0.82, 0.55, 2.25] }, 130 / 1.64, 1.5, -0.5),
  );
}

type Part = { x: number; y: number; vx: number; vy: number; g: number; r: number; c?: string; piece?: true; couronne?: true; t: number; vie: number };
type Texte = { txt: string; x: number; y: number; t: number; vie: number; taille: number; c?: string };
type Marcheur = { k: number; x: number; y: number; v: number; ph: number; fini?: true };
type Rat = { x: number; v: number; ph: number; etat: "vient" | "vu" | "file"; t: number };

export function creerScene(cv: HTMLCanvasElement, m: Moteur3d, partie: Partie, opts: { reduit: boolean; son: (n: SonScene) => void }): Scene {
  const cx = cv.getContext("2d")!;
  const reduit = opts.reduit;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  let W = 0, H = 0, sol = 0;
  let roc = { x: 0, y: 0, r: 0 };
  let roiP = { x: 0, y: 0, h: 0 };
  let decor: HTMLCanvasElement | null = null;
  let echG = 1;
  let IM: { pioche: Image3d[][]; porte: (Image3d[] | null)[]; filon: Image3d; pep: Image3d; roi: Image3d[]; tresor: Image3d[]; rat: Image3d[] } | null = null;
  const piocheurs = POSTES.map((d) => ({ ph: Math.random(), d }));
  let marcheurs: Marcheur[] = [], parts: Part[] = [], textes: Texte[] = [], ondes: { x: number; y: number; t: number }[] = [];
  let tps = 0, ecrase = 0, secoue = 0, hopRoi = 0;
  const tMarche: number[] = [];
  const roi = { regard: 0, t: 2, tourne: 0, agite: 0, alerte: 0 };
  let rat: Rat | null = null, tRat = 80;
  const ETINC = Array.from({ length: 7 }, (_, i) => ({ a: i * 1.9, ph: i * 0.37 }));
  const S = () => partie.e;

  function preparer() {
    echG = Math.max(0.8, roc.r / 95);
    const ppm = 78 * DPR * echG;
    const pr = (roiP.h * DPR) / 2.3;
    IM = {
      pioche: POSTES.map((p, v) => [0, 1, 2].map((j) => m.piece({ ...allure(0, v), out: 1, outM: [0.5, 0.5, 0.52], pose: POSES[j] }, ppm * p[2], 1.3, PROFIL))),
      porte: METIERS.map((x, k) => (k ? [0, 1].map((j) => m.piece({ ...allure(k), porte: x.porte, pas: j ? 1 : -1 }, ppm * 0.8, 1.3, PROFIL)) : null)),
      filon: m.piece({ obj: 7, ech: 1 }, roc.r * 0.98 * DPR, 1.4, -0.4),
      pep: m.piece({ obj: 5, ech: 0.9 }, 120 * DPR * Math.min(1.4, echG), 1.4),
      // Le Roi : trois regards (vers le filon, de face, vers son trésor).
      roi: [0.65, 0.1, -0.45].map((a) => m.piece({ obj: 1, ech: 1 }, pr, 1.3, a)),
      // Le trésor : quatre tailles, de la poignée de pièces à la montagne.
      tresor: [0, 0.33, 0.66, 1].map((f) => m.piece({ obj: 8, ech: 1, fill: f }, roiP.h * DPR * 0.62, 1.3, 0)),
      rat: [1.5, -1.5].map((a) => m.piece({ obj: 6, ech: 1 }, roiP.h * DPR * 0.55, 1.3, a)),
    };
  }

  function taille(w: number, h: number) {
    const avant = roc.r;
    W = w;
    H = h;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    sol = H * 0.86;
    const rr = Math.min(W * 0.24, H * 0.3, 170);
    roc = { x: W * (W > 700 ? 0.42 : 0.36), y: sol - rr * 0.62, r: rr };
    const rh = Math.min(H * 0.46, W * 0.34, rr * 1.9);
    roiP = { x: Math.min(W - rh * 0.42 - 8, roc.x + rr * 2.3), y: sol + 4, h: rh };
    decor = null;
    if (!IM || Math.abs(roc.r - avant) / Math.max(1, avant) > 0.15) preparer();
  }

  /* Le décor fixe, peint une fois : mur de pierres, entrée de mine, sol. */
  function peindreDecor() {
    const c = document.createElement("canvas");
    c.width = Math.round(W * DPR);
    c.height = Math.round(H * DPR);
    const x = c.getContext("2d")!;
    x.scale(DPR, DPR);
    const r = alea(42);
    let g = x.createLinearGradient(0, 0, 0, sol);
    g.addColorStop(0, "#2c1f14");
    g.addColorStop(1, "#3d2b1b");
    x.fillStyle = g;
    x.fillRect(0, 0, W, sol);
    const hb = Math.max(22, H * 0.085);
    for (let y = -hb * 0.3, l = 0; y < sol; y += hb, l++) {
      let xx = -(l % 2) * hb * 0.8;
      while (xx < W) {
        const w = hb * (1.3 + r() * 1.1), t = 0.75 + r() * 0.35;
        x.fillStyle = `rgb(${Math.round(70 * t)},${Math.round(52 * t)},${Math.round(36 * t)})`;
        x.beginPath();
        x.roundRect(xx + 2, y + 2, w - 4, hb - 4, 6);
        x.fill();
        x.fillStyle = "rgba(255,225,170,.07)";
        x.fillRect(xx + 5, y + 3, w - 10, 2);
        x.fillStyle = "rgba(0,0,0,.18)";
        x.fillRect(xx + 5, y + hb - 6, w - 10, 2);
        xx += w;
      }
    }
    // L'entrée de la mine derrière le filon.
    const ew = roc.r * 2.9, eh = roc.r * 2.35, ex = roc.x, ey = sol;
    x.beginPath();
    x.rect(ex - ew / 2, ey - eh * 0.84, ew, eh * 0.84);
    g = x.createRadialGradient(ex, ey - eh * 0.35, roc.r * 0.2, ex, ey - eh * 0.4, eh) as unknown as CanvasGradient;
    g.addColorStop(0, "#0a0604");
    g.addColorStop(1, "#1a110a");
    x.fillStyle = g;
    x.fill();
    const bw = Math.max(10, roc.r * 0.16);
    const poutre = (x0: number, y0: number, w: number, h: number) => {
      const gg = x.createLinearGradient(x0, 0, x0 + w, 0);
      gg.addColorStop(0, "#5a3a1e");
      gg.addColorStop(0.5, "#7a5130");
      gg.addColorStop(1, "#4a2f17");
      x.fillStyle = gg;
      x.fillRect(x0, y0, w, h);
      x.strokeStyle = "rgba(30,18,8,.35)";
      x.lineWidth = 1;
      for (let i = 1; i < 3; i++) {
        x.beginPath();
        x.moveTo(x0 + (w * i) / 3, y0 + 4);
        x.lineTo(x0 + (w * i) / 3 + (r() - 0.5) * 3, y0 + h - 4);
        x.stroke();
      }
      x.strokeStyle = "#2a1a0c";
      x.lineWidth = 2;
      x.strokeRect(x0, y0, w, h);
    };
    poutre(ex - ew / 2 - bw * 0.5, ey - eh * 0.8, bw, eh * 0.8);
    poutre(ex + ew / 2 - bw * 0.5, ey - eh * 0.8, bw, eh * 0.8);
    const y0 = ey - eh * 0.86, hh = bw * 1.05;
    const gg = x.createLinearGradient(0, y0, 0, y0 + hh);
    gg.addColorStop(0, "#7a5130");
    gg.addColorStop(1, "#4a2f17");
    x.fillStyle = gg;
    x.fillRect(ex - ew / 2 - bw, y0, ew + bw * 2, hh);
    x.strokeStyle = "#2a1a0c";
    x.lineWidth = 2;
    x.strokeRect(ex - ew / 2 - bw, y0, ew + bw * 2, hh);
    x.fillStyle = "#2a1a0c";
    for (const dx of [-ew / 2, ew / 2]) {
      x.beginPath();
      x.arc(ex + dx, y0 + hh / 2, 2.5, 0, 7);
      x.fill();
    }
    // Le sol : terre, cailloux, paillettes d'or.
    g = x.createLinearGradient(0, sol, 0, H);
    g.addColorStop(0, "#4a3420");
    g.addColorStop(1, "#241810");
    x.fillStyle = g;
    x.fillRect(0, sol, W, H - sol);
    x.fillStyle = "rgba(255,220,160,.12)";
    x.fillRect(0, sol, W, 2);
    for (let i = 0; i < W * 0.5; i++) {
      const px = r() * W, py = sol + 4 + r() * (H - sol - 4), s = 1 + r() * 2.5;
      x.fillStyle = r() < 0.08 ? "rgba(242,182,50,.8)" : `rgba(${(20 + r() * 40) | 0},${(14 + r() * 25) | 0},8,.6)`;
      x.beginPath();
      x.ellipse(px, py, s * 1.4, s * 0.7, 0, 0, 7);
      x.fill();
    }
    decor = c;
  }

  function lumieres() {
    const ty = sol - roc.r * 2.35 * 0.62;
    for (const tx of [roc.x - roc.r * 1.45 - Math.max(10, roc.r * 0.16) * 0.1, roc.x + roc.r * 1.45]) {
      const fl = reduit ? 1 : 1 + 0.07 * Math.sin(tps * 11 + tx) + 0.04 * Math.sin(tps * 23 + ty);
      const rg = cx.createRadialGradient(tx, ty, 2, tx, ty, H * 0.6 * fl);
      rg.addColorStop(0, "rgba(255,170,70,.32)");
      rg.addColorStop(0.5, "rgba(255,140,40,.08)");
      rg.addColorStop(1, "rgba(255,140,40,0)");
      cx.fillStyle = rg;
      cx.fillRect(0, 0, W, H);
      cx.fillStyle = "#3a2412";
      cx.fillRect(tx - 3, ty, 6, 18);
      cx.fillStyle = "#2a1a0c";
      cx.fillRect(tx - 5, ty - 2, 10, 5);
      const f = cx.createRadialGradient(tx, ty - 6, 1, tx, ty - 8, 11 * fl);
      f.addColorStop(0, "#fff3b0");
      f.addColorStop(0.45, "#ffb43c");
      f.addColorStop(1, "rgba(230,80,20,0)");
      cx.fillStyle = f;
      cx.beginPath();
      cx.ellipse(tx, ty - 9, 7 * fl, 13 * fl, reduit ? 0 : Math.sin(tps * 7) * 0.08, 0, 7);
      cx.fill();
    }
  }

  const niveauTresor = () => {
    const t = Math.log10(S().total + 10);
    return t < 3 ? 0 : t < 5 ? 1 : t < 7.5 ? 2 : 3;
  };
  function etoile(px: number, py: number, s: number, k: number) {
    cx.fillStyle = `rgba(255,250,220,${k})`;
    cx.beginPath();
    cx.moveTo(px, py - s);
    cx.lineTo(px + s * 0.25, py - s * 0.25);
    cx.lineTo(px + s, py);
    cx.lineTo(px + s * 0.25, py + s * 0.25);
    cx.lineTo(px, py + s);
    cx.lineTo(px - s * 0.25, py + s * 0.25);
    cx.lineTo(px - s, py);
    cx.lineTo(px - s * 0.25, py - s * 0.25);
    cx.fill();
  }
  /** Le trésor du Roi : un tas de pièces qui grossit avec l'or gagné dans la tour, et qui scintille. Rend la hauteur où se tient le Roi. */
  function tresor(): number {
    const n = niveauTresor(), im = IM!.tresor[n];
    const w = im.width / DPR, h = im.height / DPR, x = roiP.x + roiP.h * 0.06, y = sol + 6;
    cx.fillStyle = "rgba(0,0,0,.35)";
    cx.beginPath();
    cx.ellipse(x, y, w * 0.42, w * 0.07, 0, 0, 7);
    cx.fill();
    const gl = cx.createRadialGradient(x, y - h * 0.4, 4, x, y - h * 0.4, w * 0.7);
    gl.addColorStop(0, "rgba(255,200,70,.22)");
    gl.addColorStop(1, "rgba(255,180,50,0)");
    cx.fillStyle = gl;
    cx.fillRect(x - w, y - h * 1.5, w * 2, h * 2);
    cx.drawImage(im, x - w * im.cx, y - h * (1 - im.pied), w, h);
    const top = 0.68 * (0.5 + 0.7 * [0, 0.33, 0.66, 1][n]) * roiP.h * 0.62;
    if (!reduit)
      for (const e of ETINC) {
        const k = Math.max(0, Math.sin(tps * 1.6 + e.ph * 9));
        if (k >= 0.25) etoile(x + Math.cos(e.a * 3.7) * w * 0.3, y - top * (0.25 + 0.6 * Math.abs(Math.sin(e.a * 2.1))), (3 + 5 * k) * echG, k);
      }
    return y - top * 0.55;
  }
  function regarder(r: number) {
    if (roi.regard !== r) {
      roi.regard = r;
      roi.tourne = 1;
    }
  }
  function eclats(x: number, y: number, n: number, c?: string) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 60 + Math.random() * 120;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 500, r: 1.5 + Math.random() * 2, c: c ?? ["#f2b632", "#ffe38a", "#8a7a68"][i % 3], t: 0, vie: 0.6 });
    }
  }
  function pieces(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 150 + Math.random() * 120;
      parts.push({ piece: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 700, r: 5, t: 0, vie: 0.9 });
    }
  }

  /* Le temps qui passe, pour ce qui se voit seulement. */
  function avancer(dt: number) {
    tps += dt;
    const e = S(), fren = partie.enFrenesie;
    ecrase = Math.max(0, ecrase - dt * 7);
    secoue = Math.max(0, secoue - dt * 20);
    hopRoi = Math.max(0, hopRoi - dt * 3);
    for (const o of ondes) o.t += dt;
    ondes = ondes.filter((o) => o.t < 0.45);
    // Les piocheurs frappent le filon : un éclat à chaque coup.
    const n = Math.min(e.b[0], POSTES.length);
    for (let i = 0; i < n; i++) {
      const q = piocheurs[i], av = q.ph % 1;
      q.ph += dt * (1.1 + i * 0.07) * (fren ? 2 : 1);
      if (av < 0.55 && q.ph % 1 >= 0.55) eclats(roc.x + q.d[0] * roc.r * 0.8, sol - roc.r * 0.22 + q.d[1] * roc.r * 0.3, 3);
    }
    // Chaque métier envoie ses porteurs au Roi, plus souvent quand il y en a beaucoup.
    for (let k = 1; k < METIERS.length; k++) {
      if (!e.b[k]) continue;
      tMarche[k] = (tMarche[k] ?? Math.random() * 2) - dt;
      if (tMarche[k] <= 0 && marcheurs.length < 12) {
        tMarche[k] = Math.max(0.9, 7 / Math.sqrt(e.b[k])) * (0.7 + Math.random() * 0.6);
        marcheurs.push({ k, x: roc.x + roc.r * (0.2 + Math.random() * 0.3), y: sol - 2 - Math.random() * roc.r * 0.12, v: (30 + Math.random() * 12) * Math.max(1, echG), ph: Math.random() });
      }
    }
    for (const mm of marcheurs) {
      mm.x += mm.v * dt;
      mm.ph += (dt * mm.v) / (26 * Math.max(1, echG));
      if (mm.x >= roiP.x - roiP.h * 0.32) {
        mm.fini = true;
        pieces(mm.x, mm.y - 20, 1);
        if (hopRoi <= 0) hopRoi = 1;
      }
    }
    marcheurs = marcheurs.filter((mm) => !mm.fini);
    for (const q of parts) {
      q.t += dt;
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    parts = parts.filter((q) => q.t < q.vie);
    for (const t of textes) {
      t.t += dt;
      t.y -= 40 * dt;
    }
    textes = textes.filter((t) => t.t < t.vie);
    // Le Roi regarde surtout ses gobelins, parfois devant lui, la pépite quand elle passe, les rats.
    roi.tourne = Math.max(0, roi.tourne - dt * 6);
    roi.agite = Math.max(0, roi.agite - dt);
    roi.alerte = Math.max(0, roi.alerte - dt);
    roi.t -= dt;
    if (rat) regarder(2);
    else if (partie.pep) regarder(partie.pep.x * W < roiP.x ? 0 : 2);
    else if (roi.t <= 0) {
      roi.t = 2.5 + Math.random() * 3.5;
      regarder(Math.random() < 0.62 ? 0 : Math.random() < 0.7 ? 1 : 2);
    }
    // Un rat vient parfois lorgner le trésor : le Roi le chasse tout seul. Rien ne se perd.
    if (e.total < 300) return;
    if (!rat) {
      tRat -= dt;
      if (tRat <= 0 && !partie.pep) {
        tRat = 70 + Math.random() * 60;
        rat = { x: W + 30, v: -70 * Math.max(1, echG), ph: 0, etat: "vient", t: 0 };
      }
      return;
    }
    rat.x += rat.v * dt;
    rat.ph += dt * 9;
    if (rat.etat === "vient" && rat.x < Math.min(W - 30, roiP.x + roiP.h * 0.55)) {
      rat.etat = "vu";
      rat.v = 0;
      roi.agite = 1.1;
      roi.alerte = 1.4;
      rat.t = 0.7;
      opts.son("rat");
    } else if (rat.etat === "vu") {
      rat.t -= dt;
      if (rat.t <= 0) {
        rat.etat = "file";
        rat.v = 260 * Math.max(1, echG);
      }
    } else if (rat.etat === "file" && rat.x > W + 40) rat = null;
  }

  function dessiner(dt: number) {
    if (!IM || !W) return;
    avancer(dt);
    const e = S();
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!decor) peindreDecor();
    cx.drawImage(decor!, 0, 0, W, H);
    lumieres();
    const yRoi = tresor();
    if (rat) {
      const im = IM.rat[rat.v > 0 ? 1 : 0], w = im.width / DPR, h = im.height / DPR, y = sol + 10, b = rat.v ? Math.abs(Math.sin(rat.ph)) * 3 : 0;
      cx.fillStyle = "rgba(0,0,0,.3)";
      cx.beginPath();
      cx.ellipse(rat.x, y, w * 0.3, w * 0.06, 0, 0, 7);
      cx.fill();
      cx.drawImage(im, rat.x - w * im.cx, y - h * (1 - im.pied) - b, w, h);
    }
    // Le Roi respire, se tourne, sautille quand on lui apporte de l'or, agite son sceptre contre les rats.
    {
      const im = IM.roi[roi.regard], w = im.width / DPR, h = im.height / DPR;
      const b = reduit ? 0 : Math.sin(tps * 2.2) * 0.012, hp = Math.sin(Math.min(1, hopRoi) * Math.PI) * roiP.h * 0.06;
      const rz = (reduit ? 0 : Math.sin(tps * 19) * 0.07 * Math.min(1, roi.agite * 2)) + (roi.regard === 0 ? -0.025 : 0);
      cx.save();
      cx.translate(roiP.x, yRoi - hp);
      cx.rotate(rz);
      cx.scale((1 - b * 0.5) * (1 - roi.tourne * 0.1), 1 + b);
      cx.drawImage(im, -w * im.cx, -h * (1 - im.pied), w, h);
      cx.restore();
      if (roi.alerte > 0) {
        const k = Math.min(1, roi.alerte * 3), y = yRoi - h * 1.02 - hp - (1 - k) * 8;
        cx.globalAlpha = k;
        cx.font = "400 26px Bungee,sans-serif";
        cx.textAlign = "center";
        cx.lineWidth = 5;
        cx.strokeStyle = "#2a1406";
        cx.strokeText("!", roiP.x + w * 0.05, y);
        cx.fillStyle = "#ff5a3c";
        cx.fillText("!", roiP.x + w * 0.05, y);
        cx.globalAlpha = 1;
      }
    }
    // Les porteurs.
    for (const mm of marcheurs) {
      const im = IM.porte[mm.k]?.[(mm.ph * 2) % 2 | 0];
      if (!im) continue;
      const w = (im.width / DPR) * 0.9, h = (im.height / DPR) * 0.9;
      cx.fillStyle = "rgba(0,0,0,.28)";
      cx.beginPath();
      cx.ellipse(mm.x, mm.y, w * 0.28, w * 0.07, 0, 0, 7);
      cx.fill();
      cx.save();
      cx.translate(mm.x, mm.y + (reduit ? 0 : -Math.abs(Math.sin(mm.ph * Math.PI * 2)) * 2.5));
      cx.rotate(reduit ? 0 : Math.sin(mm.ph * Math.PI * 2) * 0.04);
      cx.drawImage(im, -w * im.cx, -h * (1 - im.pied), w, h);
      cx.restore();
    }
    // Les piocheurs de derrière, puis le filon, puis ceux de devant.
    const n = Math.min(e.b[0], POSTES.length);
    const gob = (i: number) => {
      const p = piocheurs[i], d = p.d, c = p.ph % 1;
      const f = c < 0.45 ? 0 : c < 0.55 ? 1 : c < 0.8 ? 2 : c < 0.9 ? 1 : 0;
      const im = IM!.pioche[i][f], w = im.width / DPR, h = im.height / DPR;
      const x = roc.x + d[0] * roc.r + (f === 2 && c < 0.62 ? Math.sign(-d[0]) * 2 : 0), y = sol + d[1] * roc.r * 0.3;
      cx.fillStyle = "rgba(0,0,0,.32)";
      cx.beginPath();
      cx.ellipse(x, y, w * 0.3, w * 0.08, 0, 0, 7);
      cx.fill();
      cx.save();
      cx.translate(x, y);
      if (d[0] > 0) cx.scale(-1, 1);
      cx.drawImage(im, -w * im.cx, -h * (1 - im.pied), w, h);
      cx.restore();
    };
    for (let i = 0; i < n; i++) if (piocheurs[i].d[1] < 0) gob(i);
    {
      const f = IM.filon, w = f.width / DPR, h = f.height / DPR, sx = secoue && !reduit ? Math.sin(tps * 70) * secoue : 0;
      cx.fillStyle = "rgba(0,0,0,.4)";
      cx.beginPath();
      cx.ellipse(roc.x, sol + 2, roc.r * 1.2, roc.r * 0.2, 0, 0, 7);
      cx.fill();
      const lu = (partie.enFrenesie ? 0.75 : 0.28) + (reduit ? 0 : 0.08 * Math.sin(tps * 2.5)) + ecrase * 0.3;
      const gl = cx.createRadialGradient(roc.x, roc.y, roc.r * 0.3, roc.x, roc.y, roc.r * 1.8);
      gl.addColorStop(0, `rgba(255,200,70,${lu})`);
      gl.addColorStop(1, "rgba(255,170,40,0)");
      cx.fillStyle = gl;
      cx.fillRect(roc.x - roc.r * 2, roc.y - roc.r * 2, roc.r * 4, roc.r * 4);
      cx.save();
      cx.translate(roc.x + sx, sol);
      cx.scale(1 + ecrase * 0.05, 1 - ecrase * 0.09);
      cx.drawImage(f, -w * f.cx, -h * (1 - f.pied), w, h);
      cx.restore();
    }
    for (let i = 0; i < n; i++) if (piocheurs[i].d[1] >= 0) gob(i);
    for (const o of ondes) {
      const u = o.t / 0.45;
      cx.strokeStyle = `rgba(255,215,94,${(1 - u) * 0.7})`;
      cx.lineWidth = 3 * (1 - u) + 1;
      cx.beginPath();
      cx.ellipse(o.x, o.y, roc.r * (0.3 + u * 0.9), roc.r * (0.2 + u * 0.6), 0, 0, 7);
      cx.stroke();
    }
    if (e.b[0] > POSTES.length) {
      cx.font = "600 12px Geologica,sans-serif";
      const t = `et ${e.b[0] - POSTES.length} autres`, w = cx.measureText(t).width + 16, ty = Math.min(H - 24, sol + roc.r * 0.32);
      cx.fillStyle = "rgba(20,12,6,.75)";
      cx.beginPath();
      cx.roundRect(roc.x - w / 2, ty, w, 20, 10);
      cx.fill();
      cx.fillStyle = "#e8c77a";
      cx.textAlign = "center";
      cx.fillText(t, roc.x, ty + 14);
    }
    // La pépite dorée.
    const pep = partie.pep;
    if (pep) {
      const im = IM.pep, w = im.width / DPR, h = im.height / DPR, b = reduit ? 0 : Math.sin(tps * 3) * 5;
      cx.save();
      cx.globalAlpha = Math.max(0, Math.min(1, pep.t * 3));
      cx.translate(pep.x * W, pep.y * H + b);
      if (!reduit) {
        cx.save();
        cx.rotate(tps * 0.8);
        cx.fillStyle = "rgba(255,230,140,.25)";
        for (let i = 0; i < 8; i++) {
          cx.rotate(Math.PI / 4);
          cx.beginPath();
          cx.moveTo(0, 0);
          cx.lineTo(w * 1.1, -w * 0.12);
          cx.lineTo(w * 1.1, w * 0.12);
          cx.fill();
        }
        cx.restore();
      }
      const gl = cx.createRadialGradient(0, 0, 4, 0, 0, w * 0.9);
      gl.addColorStop(0, "rgba(255,230,120,.85)");
      gl.addColorStop(1, "rgba(255,200,60,0)");
      cx.fillStyle = gl;
      cx.beginPath();
      cx.arc(0, 0, w * 0.9, 0, 7);
      cx.fill();
      if (!reduit) cx.rotate(Math.sin(tps * 2) * 0.15);
      cx.drawImage(im, -w / 2, -h / 2, w, h);
      cx.restore();
    }
    // Éclats, pièces, couronnes.
    for (const p of parts) {
      cx.globalAlpha = Math.max(0, 1 - p.t / p.vie);
      if (p.couronne) {
        cx.save();
        cx.translate(p.x, p.y);
        cx.rotate(Math.sin(p.t * 5) * 0.3);
        cx.fillStyle = "#f2b632";
        cx.strokeStyle = "#7a4c08";
        cx.lineWidth = 2;
        cx.beginPath();
        cx.moveTo(-11, 7);
        cx.lineTo(-13, -7);
        cx.lineTo(-5, -1);
        cx.lineTo(0, -10);
        cx.lineTo(5, -1);
        cx.lineTo(13, -7);
        cx.lineTo(11, 7);
        cx.closePath();
        cx.fill();
        cx.stroke();
        cx.restore();
      } else if (p.piece) {
        const g = cx.createLinearGradient(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r);
        g.addColorStop(0, "#fff0a8");
        g.addColorStop(1, "#d8960f");
        cx.fillStyle = g;
        cx.strokeStyle = "#8a5a08";
        cx.lineWidth = 1.2;
        cx.beginPath();
        cx.ellipse(p.x, p.y, p.r, p.r * Math.max(0.25, Math.abs(Math.cos(p.t * 12))), 0, 0, 7);
        cx.fill();
        cx.stroke();
      } else {
        cx.fillStyle = p.c!;
        cx.beginPath();
        cx.arc(p.x, p.y, p.r, 0, 7);
        cx.fill();
      }
    }
    cx.globalAlpha = 1;
    cx.textAlign = "center";
    for (const t of textes) {
      const u = t.t / t.vie, sc = u < 0.12 ? 0.6 + (u / 0.12) * 0.5 : u < 0.22 ? 1.1 - (u - 0.12) : 1;
      cx.globalAlpha = u > 0.6 ? (1 - u) / 0.4 : 1;
      cx.save();
      cx.translate(t.x, t.y);
      cx.scale(sc, sc);
      cx.font = `400 ${t.taille}px Bungee,sans-serif`;
      cx.lineWidth = 5;
      cx.lineJoin = "round";
      cx.strokeStyle = "rgba(28,16,6,.9)";
      cx.strokeText(t.txt, 0, 0);
      cx.fillStyle = t.c ?? "#ffe38a";
      cx.fillText(t.txt, 0, 0);
      cx.restore();
    }
    cx.globalAlpha = 1;
    // Un voile sombre sur les bords.
    const vg = cx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.8);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(10,5,0,.55)");
    cx.fillStyle = vg;
    cx.fillRect(0, 0, W, H);
  }

  function toucher(x: number, y: number) {
    if (rat && rat.etat !== "file" && Math.abs(x - rat.x) < 40 && Math.abs(y - sol) < 40) {
      rat.etat = "file";
      rat.v = 280 * Math.max(1, echG);
      roi.alerte = 0;
      hopRoi = 1;
      opts.son("rat");
      return "rat" as const;
    }
    const pep = partie.pep;
    if (pep && Math.hypot(x - pep.x * W, y - pep.y * H) < 44) {
      partie.attraper();
      secoue = 4;
      pieces(x, y, 6);
      return "pepite" as const;
    }
    const dx = (x - roc.x) / (roc.r * 1.2), dy = (y - roc.y) / (roc.r * 0.85);
    if (dx * dx + dy * dy > 1.25) return null;
    const v = partie.toucher();
    ecrase = 1;
    eclats(x, y, 6);
    pieces(x, y, v >= 10 ? 3 : 2);
    ondes.push({ x, y, t: 0 });
    textes.push({ txt: "+" + court(v), x: x + (Math.random() - 0.5) * 24, y: y - 14, t: 0, vie: 0.9, taille: 22 });
    opts.son("clic");
    return "filon" as const;
  }

  return {
    taille,
    dessiner,
    toucher,
    centreFilon: () => ({ x: roc.x, y: roc.y }),
    achat(k) {
      if (hopRoi <= 0) hopRoi = 1;
      regarder(0);
      roi.t = 2;
      const i = Math.min(S().b[0], POSTES.length) - 1;
      if (k === 0 && i >= 0) eclats(roc.x + POSTES[i][0] * roc.r * 1.22, sol - 20, 6, "#ffe38a");
    },
    texte(txt, grand) {
      textes.push({ txt, x: grand ? W / 2 : roc.x, y: grand ? H * 0.35 : roc.y - roc.r * 0.4, t: 0, vie: grand ? 2.4 : 1.4, taille: grand ? 28 : 30, c: "#ffd23f" });
      secoue = 3;
    },
    tour(gain) {
      secoue = 6;
      hopRoi = 1;
      marcheurs = [];
      rat = null;
      for (let i = 0; i < gain && i < 24; i++)
        parts.push({ couronne: true, x: W * (0.1 + Math.random() * 0.8), y: -20 - Math.random() * H * 0.4, vx: (Math.random() - 0.5) * 40, vy: 40 + Math.random() * 60, g: 260, r: 12, t: 0, vie: 2.4 });
    },
    tas(gain) {
      const p = partie.pep ?? { x: 0.5, y: 0.4 };
      pieces(p.x * W, p.y * H, 12);
      textes.push({ txt: "+" + court(gain), x: W / 2, y: H * 0.4, t: 0, vie: 1.6, taille: 24, c: "#ffd23f" });
    },
  };
}

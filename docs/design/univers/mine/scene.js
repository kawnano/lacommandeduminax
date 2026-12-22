// La mine : une galerie par question. En haut, la passerelle avec les deux wagonnets et le Nain ; dessous, la paroi avec
// le panneau de la question, la mèche qui brûle et les quatre dalles. À la fin de chaque question tout s'effondre d'un étage.
// Les places viennent de la page (les vrais boutons) : la scène se construit autour.
"use strict";
(function () {
  const { placer, projeter } = window.Moteur, { Maille, nuance, melange } = window.Briques, { hasard, calme } = window.UI;
  const PLAN = 0.5; // la face des dalles : là, un pixel de la page est un pixel de la scène
  const mix = (a, b, t) => a + (b - a) * t, borne = (x, a, b) => Math.min(b, Math.max(a, x)), doux = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lin = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2);
  const NIVEAUX = [
    { roche: "#9a6f52", ombre: "#5a3a2c", cristal: "#ffb52e", loin: "#1d100c", dalle: "#ecdcbd" },
    { roche: "#5d7f9c", ombre: "#33475f", cristal: "#35e6d2", loin: "#0a1420", dalle: "#dfe3dc" },
    { roche: "#5b8a5f", ombre: "#2f5140", cristal: "#5cf07a", loin: "#08170f", dalle: "#e6e6c8" },
    { roche: "#80609f", ombre: "#4a3566", cristal: "#c27bff", loin: "#140b20", dalle: "#e6dce6" },
    { roche: "#a75a55", ombre: "#66302f", cristal: "#ff5a72", loin: "#1e0a0c", dalle: "#f0dac8" },
    { roche: "#4f5a78", ombre: "#2b3150", cristal: "#ffd23f", loin: "#0b0d1a", dalle: "#f2e3b4" },
    { roche: "#8a6433", ombre: "#54371d", cristal: "#ffcb3a", loin: "#1c1006", dalle: "#f2e3b4" },
  ];

  // --- Du relief : bruit et cailloux serrés les uns contre les autres ---
  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const bruit = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), q = (a, b, c) => h3(i + a, j + b, k + c); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), u), mix(q(0, 1, 0), q(1, 1, 0), u), v), mix(mix(q(0, 0, 1), q(1, 0, 1), u), mix(q(0, 1, 1), q(1, 1, 1), u), v), w); };
  /** Les deux cailloux les plus proches : [bombé, joint, couleur au hasard]. */
  const cailloux = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, b = 9, c = 0; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const X = i + p, Y = j + q, Z = k + r, d = Math.hypot(X + 0.15 + 0.7 * h3(X, Y, Z) - x, Y + 0.15 + 0.7 * h3(X + 31, Y, Z) - y, Z + 0.15 + 0.7 * h3(X, Y + 17, Z) - z); if (d < a) { b = a; a = d; c = h3(X + 5, Y + 9, Z + 2); } else if (d < b) b = d; } return [a, b - a, c]; };
  /** Une surface en grille : où(i, j) donne le point, couleur(i, j, p) donne [couleur, ombre]. Normales calculées sur le relief. */
  function surface(m, nu, nv, ou, couleur) {
    const P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(ou(i, j)); const at = (i, j) => P[borne(j, 0, nv) * (nu + 1) + borne(i, 0, nu)], b = m.n;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i, j), a = at(i + 1, j), c = at(i - 1, j), d = at(i, j + 1), e = at(i, j - 1), A = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], B = [d[0] - e[0], d[1] - e[1], d[2] - e[2]]; let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l); const [k, o] = couleur(i, j, p, n); m.c = k; m.som(...p, ...n, o); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; m.quad(a, a + 1, a + nu + 2, a + nu + 1); }
  }

  // --- Les objets ---
  /** Un cristal taillé, pointe en haut : des facettes nettes. */
  function cristal(m, h, r, c, braise = 0.35, cotes = 6) {
    const e = h * 0.68, tour = Array.from({ length: cotes }, (_, i) => { const a = ((i + 0.5) / cotes) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
    for (let i = 0; i < cotes; i++) {
      const [ax, az] = tour[i], [bx, bz] = tour[(i + 1) % cotes], n = [ax + bx, 0, az + bz], l = Math.hypot(...n), k = 0.8 + 0.35 * ((i * 7) % 5) / 4;
      m.peindre(nuance(c, k), { brille: 0.95, braise }); let q = m.n; const nx = n[0] / l, nz = n[2] / l;
      m.som(ax * 0.86, 0, az * 0.86, nx, 0, nz, 0.6); m.som(bx * 0.86, 0, bz * 0.86, nx, 0, nz, 0.6); m.som(bx, e, bz, nx, 0, nz); m.som(ax, e, az, nx, 0, nz); m.quad(q, q + 3, q + 2, q + 1);
      m.peindre(melange(nuance(c, k), "#ffffff", 0.35), { brille: 0.95, braise }); q = m.n; const ny = r / Math.hypot(h - e, r); m.som(ax, e, az, nx * 0.8, ny, nz * 0.8); m.som(bx, e, bz, nx * 0.8, ny, nz * 0.8); m.som(0, h, 0, nx * 0.8, ny, nz * 0.8); m.tri(q, q + 2, q + 1);
    }
  }
  const grappe = (m, h, n, taille, c, braise) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + h() * 0.8, p = i ? 0.35 + h() * 0.45 : 0.05; m.poser(Math.cos(a) * taille * 0.28 * (i ? 1 : 0), 0, Math.sin(a) * taille * 0.2 * (i ? 1 : 0), { rz: -Math.cos(a) * p, rx: Math.sin(a) * p }, () => cristal(m, taille * (i ? 0.5 + h() * 0.4 : 1), taille * (0.13 + h() * 0.05), c, braise)); } };
  /** Une gemme taillée, comme un gros bonbon. */
  function gemme(m, r, c, braise = 0.3) { m.poser(0, -r * 0.1, 0, {}, () => { const n = 6, rang = [[0, -r], [r, 0], [r * 0.72, r * 0.5], [0, r * 0.5]]; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, [r0, y0] = rang[k], [r1, y1] = rang[k + 1], mi = (a + b) / 2, dy = y1 - y0, dr = r1 - r0, l = Math.hypot(dy, dr) || 1, N = [(Math.cos(mi) * dy) / l, -dr / l, (Math.sin(mi) * dy) / l]; m.peindre(melange(nuance(c, 0.82 + ((i * 5 + k * 3) % 4) * 0.13), "#ffffff", k ? 0.3 : 0.05), { brille: 0.95, braise }); const q = m.n; m.som(Math.cos(a) * r0, y0, Math.sin(a) * r0, ...N); m.som(Math.cos(b) * r0, y0, Math.sin(b) * r0, ...N); m.som(Math.cos(b) * r1, y1, Math.sin(b) * r1, ...N); m.som(Math.cos(a) * r1, y1, Math.sin(a) * r1, ...N); m.quad(q, q + 3, q + 2, q + 1); } }); }
  function caillou(m, r, g, c) { m.peindre(c, { brille: 0.12 }); surface(m, 10, 7, (i, j) => { const a = (i % 10) / 10 * 6.283, b = (j / 7) * Math.PI, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], k = r * (0.78 + 0.45 * bruit(n[0] * 1.6 + g * 7, n[1] * 1.6, n[2] * 1.6 + g)); return n.map((v) => v * k); }, (i, j, p) => [nuance(c, 0.85 + 0.3 * h3(i % 10, j, g)), 1]); }
  /** Une dalle de pierre taillée à la main : face à peu près plate, bords ébréchés. l, h : sa taille ; p : son épaisseur. */
  function pierre(m, l, h, p, g, c, { bord = 0.16, relief = 0.03 } = {}) {
    const nu = Math.max(10, Math.round(l / 0.11)), nv = Math.max(8, Math.round(h / 0.11)), rc = Math.min(0.26, h * 0.3); m.peindre(c, { brille: 0.14 });
    surface(m, nu, nv, (i, j) => {
      let x = (i / nu - 0.5) * l * 1.06, y = (j / nv - 0.5) * h * 1.06; const qx = Math.abs(x) - l / 2 + rc, qy = Math.abs(y) - h / 2 + rc, de = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rc; let e = -de;
      if (e < 0) { const nx = qx > 0 && qy > 0 ? (Math.sign(x) * qx) / Math.hypot(qx, qy) : qx > qy ? Math.sign(x) : 0, ny = qx > 0 && qy > 0 ? (Math.sign(y) * qy) / Math.hypot(qx, qy) : qx > qy ? 0 : Math.sign(y); x -= nx * de; y -= ny * de; return [x, y, 0]; }
      const b = bord * (0.7 + 0.9 * bruit(x * 2.2 + g * 9, y * 2.2, g)), t = Math.min(1, e / b); return [x, y, p - b * (1 - Math.sqrt(1 - (1 - t) ** 2)) + (bruit(x * 3 + g, y * 3, 2) - 0.5) * relief];
    }, (i, j, q) => { const b = bruit(q[0] * 1.7 + g * 3, q[1] * 1.7, 5), e = bruit(q[0] * 9, q[1] * 9, g); return [nuance(c, 0.9 + 0.13 * b + 0.07 * e), q[2] < p * 0.5 ? 0.45 : 1]; });
  }
  const BOIS = ["#a8713f", "#96622f", "#b57d49", "#8a5829"], FER = "#59606e", FER2 = "#3b404d";
  const planche = (m, x, y, z, hx, hy, hz, k = 0, r = 0.05) => { m.peindre(BOIS[k % 4], { brille: 0.16 }); m.boite(x, y, z, hx, hy, hz, r, ""); };
  const chaine = (m, x, y0, y1, z) => { const n = Math.max(1, Math.round((y1 - y0) / 0.17)); m.peindre(FER, { brille: 0.8 }); for (let i = 0; i < n; i++) { const y = y0 + ((i + 0.5) / n) * (y1 - y0), a = i % 2, p = []; for (let k = 0; k <= 8; k++) { const t = (k / 8) * 6.283, c = Math.cos(t) * 0.055, s = Math.sin(t) * 0.11; p.push(a ? [x + c, y + s, z] : [x, y + s, z + c]); } m.tube(p, 0.02, 5); } };
  function lanterne(m) { m.peindre(FER2, { brille: 0.7 }); m.tour(0, -0.02, 0, [[0.02, 0.5], [0.05, 0.46], [0.2, 0.34], [0.21, 0.3]], 12); m.tour(0, -0.32, 0, [[0, 0], [0.18, 0], [0.2, 0.06], [0.16, 0.1]], 12); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; m.tube([[Math.cos(a) * 0.16, -0.25, Math.sin(a) * 0.16], [Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17]], 0.016, 5); } m.peindre("#ffd27a", { brille: 0.6, braise: 1 }); m.tour(0, -0.22, 0, [[0.09, 0], [0.13, 0.08], [0.13, 0.4], [0.1, 0.5]], 12); m.peindre(FER, { brille: 0.8 }); m.tube([[0, 0.46, 0], [0, 0.62, 0]], 0.02, 5); }
  /** Le wagonnet : tôle peinte, rebord, rivets, plaque du score devant. */
  function wagon(m, l, c) {
    const h = 1.0, p = 0.62, haut = l / 2, bas = l / 2 - 0.22, face = (z, s) => { m.peindre(c, { brille: 0.5 }); const q = m.n, n = [0, -0.1, s]; m.som(-bas, 0.3, z * 0.82, ...n, 0.7); m.som(bas, 0.3, z * 0.82, ...n, 0.7); m.som(haut, 0.3 + h, z, ...n); m.som(-haut, 0.3 + h, z, ...n); m.quad(q, q + 1, q + 2, q + 3); };
    face(p, 1); face(-p, -1); m.peindre(nuance(c, 0.45), { brille: 0.1 }); { const q = m.n; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.som(x * haut * 0.95, 0.3 + h * 0.74, z * p * 0.95, 0, 1, 0, 0.35); m.quad(q, q + 3, q + 2, q + 1); }
    for (const s of [-1, 1]) { m.peindre(nuance(c, 0.86), { brille: 0.5 }); const q = m.n, n = [s, -0.2, 0]; m.som(s * bas, 0.3, -p * 0.82, ...n, 0.7); m.som(s * bas, 0.3, p * 0.82, ...n, 0.7); m.som(s * haut, 0.3 + h, p, ...n); m.som(s * haut, 0.3 + h, -p, ...n); m.quad(q, q + 1, q + 2, q + 3); }
    m.peindre(FER, { brille: 0.75 }); const y = 0.3 + h; for (const z of [-p, p]) m.boite(0, y, z, haut + 0.06, 0.07, 0.06, 0.05, ""); for (const s of [-1, 1]) m.boite(s * haut, y, 0, 0.06, 0.07, p + 0.06, 0.05, "");
    for (const s of [-1, 1]) m.poser(s * (haut + bas) / 2, 0.3 + h / 2, p * 0.93, { rz: -s * 0.2 }, () => m.boite(0, 0, 0, 0.055, h / 2, 0.05, 0.03, ""));
    m.peindre(FER2, { brille: 0.4 }); m.boite(0, 0.26, 0, bas, 0.07, p * 0.8, 0.05, "");
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.poser(x * bas * 0.62, 0.21, z * (p * 0.82), { rx: Math.PI / 2 }, () => { m.peindre(FER2, { brille: 0.6 }); m.tour(0, -0.06, 0, [[0, 0], [0.21, 0], [0.23, 0.03], [0.23, 0.09], [0.21, 0.12], [0, 0.12]], 16); m.peindre("#c9ced8", { brille: 0.9 }); m.tour(0, -0.08, 0, [[0, 0], [0.07, 0], [0.07, 0.16], [0, 0.16]], 10); });
    m.peindre("#33261d", { brille: 0.2 }); m.boite(0, 0.84, p + 0.02, l * 0.36, 0.36, 0.05, 0.05, ""); m.peindre("#d9a441", { brille: 0.85 }); for (const x of [-1, 1]) for (const yy of [0.56, 1.12]) m.boule(x * l * 0.33, yy, p + 0.09, 0.035, 0.035, 0.025, 8);
  }
  function detonateur(m) { m.peindre("#c8372a", { brille: 0.4 }); m.boite(0, 0.3, 0, 0.32, 0.3, 0.26, 0.07, ""); m.peindre("#f3e6cd", { brille: 0.3 }); m.boite(0, 0.32, 0.27, 0.2, 0.13, 0.015, 0, ""); m.peindre(FER2, { brille: 0.7 }); m.tour(0, 0.58, 0, [[0.1, 0], [0.1, 0.06], [0.05, 0.08]], 12); }
  function poignee(m) { m.peindre("#c9ced8", { brille: 0.9 }); m.tube([[0, -0.35, 0], [0, 0.32, 0]], 0.035, 8); m.peindre("#e0a636", { brille: 0.5 }); m.tube([[-0.26, 0.34, 0], [0.26, 0.34, 0]], 0.065, 10); m.boule(-0.26, 0.34, 0, 0.066, 0.066, 0.066, 10); m.boule(0.26, 0.34, 0, 0.066, 0.066, 0.066, 10); }
  function dynamite(m, n, c = "#d8392b") { for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2, z = i % 2 ? 0.1 : 0.02; m.poser(a * 0.115 * (n - 1), 0, z, { rz: Math.PI / 2 * 0 }, () => { m.peindre(nuance(c, 0.92 + 0.12 * (i % 2)), { brille: 0.45 }); m.tour(0, -0.32, 0, [[0, 0], [0.1, 0.01], [0.115, 0.04], [0.115, 0.6], [0.1, 0.63], [0, 0.64]], 12); }); } m.peindre("#33261d", { brille: 0.3 }); m.boite(0, 0.02, 0.09, 0.12 * n + 0.03, 0.07, 0.13, 0.05, ""); }
  function pioche(m, c) { m.peindre("#a8713f", { brille: 0.25 }); m.tube([[0, -0.75, 0], [0, 0.35, 0]], (t) => 0.05 + 0.012 * t, 8); m.boule(0, -0.75, 0, 0.06, 0.05, 0.06, 8); m.peindre(c, { brille: 0.4 }); m.tube([[0, -0.72, 0], [0, -0.42, 0]], 0.062, 8); m.peindre("#c9ced8", { brille: 0.9 }); m.tube([[-0.58, 0.12, 0], [-0.32, 0.28, 0], [0, 0.34, 0], [0.32, 0.28, 0], [0.58, 0.12, 0]], (t) => 0.02 + 0.075 * Math.sin(Math.PI * t), 8); }

  function creer(toile) {
    const m3 = window.Moteur.creer(toile, { calme, soleil: [-0.42, 0.72, 0.85], sol: [0.5, 0.42, 0.36] }); if (!m3) return null;
    const figs = {}, petits = {}, petit = (nom, f) => (petits[nom] ||= (() => { const m = new Maille(); f(m); return m3.mailler(m); })());
    const cam = { x: 0, y: 0, demiL: 4.2, demiH: 7, plan: PLAN, oeil: [0, 0, 20] };
    let L = 390, H = 664, U = 46, HN = 14, temps = 0, VP = null, secousse = 0, eclair = 0, niveaux = new Map(), plans = {}, cache = [];
    const etat = { niveau: 0, y: 0, vy: 0, chute: null, meche: 1, etincelle: false, poignee: 0, regardX: 0, regardY: 0 };
    const morceaux = [], poussieres = [], vols = [], halos = [], sautes = {};
    const joueurs = {}; // toi, adv : { fig, x, tas : [couleur…], ... }

    function taille(l, h) {
      L = l; H = h; U = l < 760 ? l / 8.4 : Math.max(l / 26, h / 11.4); if (l < 760 && h < 560) U = h / 12; cam.demiL = l / U / 2; cam.demiH = h / U / 2; HN = cam.demiH * 2 + 1.2;
      for (const n of niveaux.values()) jeter(n); niveaux.clear(); for (const o of cache) o.liberer(); cache = [];
      cam.y = etat.y = -etat.niveau * HN;
    }
    const jeter = (n) => { for (const o of n.libres) o.liberer(); };
    const mailler = (f) => { const m = new Maille(); f(m); const o = m3.mailler(m); cache.push(o); return o; };
    /** Un rectangle de la page, en unités de la scène, pour l'étage k. */
    const monde = (r, k) => ({ x: ((r.left + r.width / 2) / L * 2 - 1) * cam.demiL, y: -k * HN + (1 - ((r.top + r.height / 2) / H) * 2) * cam.demiH, l: r.width / U, h: r.height / U });

    // --- Bâtir un étage ---
    /** p : { galerie, panneau, dalles : [4 rectangles], tresor } (rectangles de la page). */
    function planifier(k, p) { plans[k] = p; const n = niveaux.get(k); if (n) { jeter(n); niveaux.delete(k); } }
    function batir(k) {
      const p = plans[k]; if (!p) return null; const deja = niveaux.get(k); if (deja) return deja;
      const C = NIVEAUX[k], h = hasard(k * 77 + 5), n = { k, C, libres: [], planches: [], dalles: [], lampes: [], casse: false, y: -k * HN }, faire = (f) => { const m = new Maille(); f(m); const o = m3.mailler(m); n.libres.push(o); return o; };
      const g = monde(p.galerie, k), sol = g.y - g.h / 2, toit = n.y + cam.demiH - 0.25 + (p.toit ? monde(p.toit, k).y * 0 : 0), fond = -3.1; n.sol = sol; n.g = g;
      // La paroi : elle suit un chemin (face, sol de la galerie, fond, plafond, face) et se couvre de cailloux.
      const chemin = [], pas = L < 760 ? 0.15 : 0.17, ligne = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), q = Math.max(1, Math.round(d / pas)); for (let i = 0; i < q; i++) chemin.push([mix(a[0], b[0], i / q), mix(a[1], b[1], i / q), b[0] === a[0] ? 0 : 1, b[0] === a[0] ? 1 : 0]); };
      const y0 = n.y - cam.demiH - 1.6, y1 = n.y + cam.demiH + 0.4; ligne([y0, -0.05], [sol, -0.05]); ligne([sol, -0.05], [sol, fond]); ligne([sol, fond], [toit, fond]); ligne([toit, fond], [toit, -0.05]); ligne([toit, -0.05], [y1, -0.05]); chemin.push([y1, -0.05, 1, 0]);
      const lx = cam.demiL * 1.24 + 0.8, nu = Math.round((lx * 2) / pas), roche = window.Briques.rgb(C.roche), sombre = window.Briques.rgb(C.ombre), prof = [];
      // Derrière le panneau et les dalles, la roche est aplanie : rien ne doit percer sous un texte.
      const plats = [p.panneau, ...(p.dalles || [])].filter(Boolean).map((q) => monde(q, k)), creux = (x, y) => { let d = 9; for (const q of plats) d = Math.min(d, Math.max(Math.abs(x - q.x) - q.l / 2, Math.abs(y - q.y) - q.h / 2)); return mix(0.06, 1, doux(0.06, 0.34, d)); };
      n.mur = faire((m) => { m.peindre(C.roche, { brille: 0.16 }); surface(m, nu, chemin.length - 1, (i, j) => {
        const x = (i / nu - 0.5) * 2 * lx, [y, z] = chemin[j], e = 1.15, [a, b] = cailloux(x * e, y * e * 1.15, z * e), q = 0.42 * (1 - a * a * 1.1) * doux(0, 0.22, b) + 0.16 * bruit(x * 0.5, y * 0.5, k), plat = y === sol && z > fond + 0.4 ? 0.3 : 1; prof[j * (nu + 1) + i] = [a, b];
        const av = Math.abs(y - toit) < 0.01 ? -1 : 0, au = Math.abs(y - sol) < 0.01 && z < -0.1 ? 1 : 0; return [x, y + (av || au) * q * plat, z + (av || au ? 0 : z > -0.1 && y < sol ? q * creux(x, y) : q)];
      }, (i, j, q) => { const [, b] = prof[j * (nu + 1) + i], c = cailloux(q[0] * 1.15, q[1] * 1.15 * 1.15, q[2] * 1.15)[2], t = 0.55 * c + 0.45 * bruit(q[0] * 0.7, q[1] * 1.4, 3); return [melange(roche, sombre, borne(t * 1.1 - 0.15, 0, 1)), mix(0.32, 1, doux(0, 0.3, b)) * (q[2] < -2 ? 0.75 : 1)]; }); });
      // Des grappes de cristaux dans les coins : la couleur de l'étage.
      n.deco = faire((m) => {
        const place = (x, y, z, rz, t, nb = 5) => m.poser(x, y, z, { rz, rx: 0.35 }, () => grappe(m, h, nb, t, C.cristal, 0.42)), bl = cam.demiL;
        const dans = (x, y) => [p.panneau, ...(p.dalles || [])].some((r) => { if (!r) return false; const q = monde(r, k); return Math.abs(x - q.x) < q.l / 2 + 0.25 && Math.abs(y - q.y) < q.h / 2 + 0.25; });
        for (const s of [-1, 1]) { place(s * (bl - 0.3), sol + 0.1, fond + 0.8, s * 0.35, 1.5, 6); place(s * (bl * 0.52), sol + 0.05, fond + 0.4, -s * 0.1, 0.9, 5); place(s * (bl * 0.3), toit - 0.1, fond + 0.5, Math.PI + s * 0.2, 0.9, 4); }
        const nb = Math.round(cam.demiL * cam.demiH * (p.tresor ? 0.8 : 0.32)); for (let i = 0; i < nb; i++) { const x = (h() * 2 - 1) * bl, y = n.y + (h() * 2 - 1) * cam.demiH, t = 0.45 + h() * 0.55; if (y > sol - 0.7 && y < toit || dans(x, y)) continue; m.poser(x, y, 0.12, { rx: 1.0, rz: (h() - 0.5) * 1.6 }, () => grappe(m, h, 3 + Math.floor(h() * 3), t, C.cristal, 0.42)); }
        if (p.tresor) for (let i = 0; i < 46; i++) { const x = (h() * 2 - 1) * bl, z = fond + 0.5 + h() * 1.6; m.poser(x, sol + 0.12 + h() * 0.2, z, { rz: h() * 6, ry: h() * 6 }, () => gemme(m, 0.13 + h() * 0.14, ["#ffcb3a", "#ff5a72", "#5cf07a", "#35e6d2", "#c27bff"][i % 5], 0.3)); }
        // Le boisage de la galerie : poteaux, poutre, renforts.
        const px = Math.min(bl - 0.32, g.l / 2 + 0.2) , cx = g.x; for (const s of [-1, 1]) { const x = borne(cx + s * px, -bl + 0.2, bl - 0.2); planche(m, x, (sol + toit) / 2, -1.5, 0.17, (toit - sol) / 2, 0.17, 1, 0.07); m.poser(x - s * 0.42, toit - 0.55, -1.5, { rz: s * 0.8 }, () => planche(m, 0, 0, 0, 0.09, 0.55, 0.11, 3)); m.peindre(FER, { brille: 0.7 }); m.boite(x, toit - 0.42, -1.5, 0.2, 0.07, 0.2, 0.03, ""); }
        planche(m, cx, toit - 0.12, -1.5, px + 0.35, 0.17, 0.2, 0, 0.07);
      });
      // Les lanternes de la poutre.
      const px = Math.min(cam.demiL - 0.32, g.l / 2 + 0.2); n.lanternes = [-1, 1].map((s) => ({ x: g.x + s * px * 0.62, y: toit - 0.95, z: -1.35 }));
      // La passerelle : des planches posées sur deux longerons, avec les rails. Chacune part de son côté quand ça saute.
      const larg = Math.min(g.l / 2 + (L < 760 ? 0.3 : 0.6), cam.demiL * 1.15), nbP = Math.round((larg * 2) / 0.62), hx = larg / nbP;
      for (let i = 0; i < nbP; i++) { const kk = i % 4; n.planches.push({ maille: petit("planche" + kk + hx.toFixed(3), (m) => { planche(m, 0, -0.09, 0, hx - 0.025, 0.09, 1.22, kk); m.peindre(FER2, { brille: 0.6 }); for (const z of [-0.95, 0.95]) m.boule(0, 0.005, z, 0.045, 0.02, 0.045, 6); }), x: g.x - larg + hx * (2 * i + 1), y: sol + (h() - 0.5) * 0.03, z: 0.62, rz: (h() - 0.5) * 0.02, ry: 0, rx: 0, i }); }
      n.rails = faire((m) => { m.peindre("#8d95a5", { brille: 0.9 }); for (const z of [0.1, 1.14]) m.boite(g.x, sol + 0.06, z, larg, 0.045, 0.05, 0.03, ""); planche(m, g.x, sol - 0.28, 1.6, larg, 0.12, 0.09, 1); planche(m, g.x, sol - 0.28, 0.1, larg, 0.12, 0.09, 1); });
      // Le panneau de la question, pendu à la passerelle.
      if (p.panneau) {
        const q = monde(p.panneau, k); n.q = q; const haut = q.y + q.h / 2;
        n.panneau = faire((m) => {
          const nbq = Math.max(2, Math.round(q.h / 0.62)), hy = q.h / nbq / 2; for (let i = 0; i < nbq; i++) { m.peindre(nuance("#6a4326", 0.9 + 0.16 * h()), { brille: 0.18 }); m.boite(q.x + (h() - 0.5) * 0.06, q.y - q.h / 2 + hy * (2 * i + 1), 0.28, q.l / 2 - 0.04, hy - 0.012, 0.13, 0.05, ""); }
          m.peindre("#8a5829", { brille: 0.2 }); for (const s of [-1, 1]) { m.boite(q.x + s * (q.l / 2 - 0.02), q.y, 0.34, 0.1, q.h / 2 + 0.07, 0.17, 0.06, ""); m.peindre("#d9a441", { brille: 0.85 }); for (const t of [-1, 1]) m.boule(q.x + s * (q.l / 2 - 0.02), q.y + t * (q.h / 2 - 0.12), 0.52, 0.055, 0.055, 0.04, 8); m.peindre("#8a5829", { brille: 0.2 }); }
          for (const s of [-1, 1]) chaine(m, q.x + s * (q.l / 2 - 0.5), haut, sol - 0.3, 0.4);
        });
        // La mèche : elle part en haut à gauche, fait le tour par la droite et finit au bâton de dynamite, sous le panneau.
        const e = 0.17, gx = q.x - q.l / 2, dx = q.x + q.l / 2, by = q.y - q.h / 2, pts = [], ajouter = (a, b) => { const nb = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12)); for (let i = 0; i < nb; i++) pts.push([mix(a[0], b[0], i / nb), mix(a[1], b[1], i / nb)]); };
        const fin = [q.x + 0.05, by - 0.12]; ajouter([gx + 0.25, haut + e], [dx + 0.02, haut + e]); ajouter([dx + 0.02, haut + e], [dx + e, haut - 0.1]); ajouter([dx + e, haut - 0.1], [dx + e, by + 0.1]); ajouter([dx + e, by + 0.1], [dx, by - e]); ajouter([dx, by - e], fin); pts.push(fin);
        n.meche = pts.map(([x, y], i) => [x + Math.sin(i * 1.3) * 0.02, y + Math.sin(i * 0.9) * 0.035, 0.56]).reverse(); // du bâton vers le bout allumé
        n.cordon = faire((m) => { m.peindre("#f1e2bd", { brille: 0.2 }); m.tube(n.meche, 0.048, 7); for (let i = m.n - n.meche.length * 8, q2 = 0; i < m.n; i++, q2++) { const t = Math.floor(q2 / 8) % 3; if (t === 0) { m.C[i * 8] *= 0.55; m.C[i * 8 + 1] *= 0.4; m.C[i * 8 + 2] *= 0.35; } } });
        n.batons = { maille: petit(k === 5 ? "dynamite4" : "dynamite2", (m) => dynamite(m, k === 5 ? 4 : 2, k === 5 ? "#e8a81e" : "#d8392b")), x: q.x, y: by - 0.2, z: 0.62 };
      }
      // Les quatre dalles, et derrière la bonne, une géode.
      (p.dalles || []).forEach((r, i) => { const d = monde(r, k), cle = d.l.toFixed(2) + d.h.toFixed(2) + i + k; n.dalles.push({ ...d, i, maille: petit("dalle" + cle, (m) => pierre(m, d.l, d.h, PLAN, i + 1 + k * 4, C.dalle)), z: 0, vz: 0, teinte: 1, vise: 1, etat: null, tr: 0, sortie: 0 }); });
      niveaux.set(k, n); return n;
    }
    const geode = (d, C) => petit("geode" + d.l.toFixed(2) + d.h.toFixed(2) + C.cristal, (m) => {
      const h = hasard(9); m.peindre(nuance(C.cristal, 0.16), { brille: 0.3, braise: 0.1 }); m.boite(0, 0, 0.06, d.l / 2 - 0.05, d.h / 2 - 0.05, 0.12, 0.1, "");
      const nb = Math.round((d.l + d.h) * 5.5); for (let i = 0; i < nb; i++) { const t = i / nb * 2 * (d.l + d.h); let x, y, a; if (t < d.l) { x = t - d.l / 2; y = -d.h / 2; a = 0; } else if (t < d.l + d.h) { x = d.l / 2; y = t - d.l - d.h / 2; a = Math.PI / 2; } else if (t < 2 * d.l + d.h) { x = d.l / 2 - (t - d.l - d.h); y = d.h / 2; a = Math.PI; } else { x = -d.l / 2; y = d.h / 2 - (t - 2 * d.l - d.h); a = -Math.PI / 2; } m.poser(x, y, 0.12, { rz: a + (h() - 0.5) * 0.7, rx: 0.75 + h() * 0.55 }, () => cristal(m, 0.3 + h() * 0.34, 0.07 + h() * 0.05, C.cristal, 0.7)); }
    });

    // --- Ce qui arrive ---
    const poudre = (nb, x, y, z, { v = 2.4, r = 0.4, c = [0.62, 0.52, 0.44], a = 0.55, d = 1.1, g = 0.6, dur = 0 } = {}) => { if (calme) nb = Math.ceil(nb / 4); for (let i = 0; i < nb; i++) { const q = Math.random() * 6.283, s = v * (0.3 + Math.random()); poussieres.push({ x, y, z: z + Math.random() * 0.6, vx: Math.cos(q) * s, vy: Math.sin(q) * s * 0.8, r: r * (0.6 + Math.random() * 0.8), c, a, d: d * (0.6 + Math.random() * 0.7), t: 0, g, dur }); } };
    const eclat = (x, y, z, r, c, { v = 4, vy = 3, vz = 4, d = 1.6 } = {}) => morceaux.push({ maille: petit("caillou" + (morceaux.length % 4) + c, (m) => caillou(m, 1, (morceaux.length % 4) + 1, c)), x, y, z, e: r, vx: (Math.random() - 0.5) * 2 * v, vy: Math.random() * vy + 1, vz: Math.random() * vz, rx: Math.random() * 6, ry: Math.random() * 6, wx: (Math.random() - 0.5) * 12, wy: (Math.random() - 0.5) * 12, t: 0, d });
    /** La mèche arrive au bout : la bonne dalle éclate et montre ses cristaux, les autres s'enfoncent. */
    function exploser(juste, choisies = []) {
      const n = batir(etat.niveau); if (!n) return; const C = n.C, d = n.dalles[juste]; etat.poignee = 1; secousse = calme ? 0 : 0.5; eclair = 1; n.batons.parti = true; etat.etincelle = false;
      poudre(16, n.batons.x, n.batons.y, 0.9, { v: 5, r: 0.8, c: [1, 0.72, 0.3], a: 0, d: 0.5 }); poudre(18, n.batons.x, n.batons.y, 0.7, { v: 3.4, r: 0.75 });
      n.dalles.forEach((q, i) => { if (i === juste) { q.etat = "juste"; q.tr = 0; } else if (choisies.includes(i)) { q.etat = "faux"; q.vise = 0.34; for (let z = 0; z < 5; z++) eclat(q.x + (Math.random() - 0.5) * q.l, q.y - q.h * 0.3, 0.5, 0.07 + Math.random() * 0.07, C.dalle, { v: 1, vy: 1, vz: 1.5, d: 1 }); } else { q.etat = "eteint"; q.vise = 0.17; } });
      const nb = calme ? 6 : 26; for (let i = 0; i < nb; i++) eclat(d.x + (Math.random() - 0.5) * d.l, d.y + (Math.random() - 0.5) * d.h, 0.5, 0.1 + Math.random() * 0.17, C.dalle, { v: 3.6, vy: 4.5, vz: 5 });
      poudre(14, d.x, d.y, 0.6, { v: 2.6, r: 0.6 }); halos.push({ x: d.x, y: d.y, z: 1.4, c: lin(C.cristal).map((v) => v * 7), r: 6, t: 0, d: 6 });
    }
    /** Des gemmes volent de la géode au wagonnet. */
    function verser(qui, juste, nb, arrive) { const n = batir(etat.niveau), d = n.dalles[juste], j = joueurs[qui]; for (let i = 0; i < nb; i++) vols.push({ qui, c: n.C.cristal, x0: d.x + (Math.random() - 0.5) * d.l * 0.6, y0: d.y, t: -i * 0.07, d: 0.62 + Math.random() * 0.12, dx: (Math.random() - 0.5) * 0.7, haut: 1.6 + Math.random(), fin: () => { j.tas.push(n.C.cristal); j.neuf = true; j.choc = 0.12; if (arrive) arrive(i); } }); }
    /** Raté : un gros caillou tombe dans le wagonnet. */
    function plomber(qui, arrive) { const j = joueurs[qui]; vols.push({ qui, roc: true, x0: j.x, y0: null, t: 0, d: 0.42, dx: 0, haut: 0, fin: () => { j.tas.push("#8b8680"); j.neuf = true; j.choc = 0.34; const n = batir(etat.niveau); poudre(6, j.x, n.sol + 1.6, 1.2, { v: 1.4, r: 0.3 }); if (arrive) arrive(); } }); }
    /** Le coup de pioche sur la dalle choisie. qui : la couleur du manche. */
    function piocher(qui, i) { const n = batir(etat.niveau), d = n.dalles[i]; sautes[qui] = { i, t: 0, k: n.k, cote: qui === "toi" ? -1 : 1, fait: false, d }; }
    function depiocher() { delete sautes.toi; delete sautes.adv; }
    /** Tout s'effondre : on tombe à l'étage k. Rend la durée de la chute (ms). */
    function tomber(k) {
      const n = batir(etat.niveau); batir(k); depiocher(); etat.meche = 1; etat.etincelle = false;
      if (calme) { etat.niveau = k; etat.y = cam.y = -k * HN; return 60; }
      if (n) { n.casse = true; secousse = 0.35; for (const p of n.planches) Object.assign(p, { vx: (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 3.5, vz: 1 + Math.random() * 3, wx: (Math.random() - 0.5) * 8, wz: (Math.random() - 0.5) * 8 }); poudre(26, n.g.x, n.sol, 1, { v: 4.5, r: 0.7 }); }
      etat.chute = { de: etat.niveau, vers: k, t: 0, d: 0.92 }; etat.niveau = k; return 1250;
    }
    const allumer = (v) => { etat.etincelle = v; };

    // --- Les personnages ---
    async function personnage(id) { if (!figs[id]) figs[id] = await m3.charger(id, window.MODELES[id].corps); return figs[id]; }
    async function installer(qui, id, couleur) { const f = await personnage(id), j = joueurs[qui] = { ...(joueurs[qui] || {}), fig: f, id, couleur, tas: [], neuf: true, choc: 0, joie: 0 }; return j; }
    const humeur = (qui, nom, o) => { const f = qui === "nain" ? figs.nain : joueurs[qui]?.fig; if (f && f.jeu) f.jeu.jouer(nom, temps * 1000, o); };
    const parler = (ms) => { if (figs.nain) { figs.nain.jeu.parler(ms, temps * 1000); etat.parle = temps + ms / 1000; } };
    const feter = (qui, d = 1.6) => { if (qui === "nain") etat.joieNain = d; else joueurs[qui].joie = d; };

    function tas(j) { // le contenu du wagonnet
      if (!j.neuf) return j.maTas; j.neuf = false; if (j.maTas) j.maTas.liberer(); if (!j.tas.length) return (j.maTas = null); const m = new Maille(), h = hasard(3), nb = j.tas.length, l = etat.lw;
      j.tas.forEach((c, i) => { const roc = c === "#8b8680", a = h() * 6.283, r = Math.sqrt(h()) * 0.95, x = Math.cos(a) * r * (l / 2 - 0.22), z = 0.1 + Math.abs(Math.sin(a)) * r * 0.36, y = 1.12 + Math.min(0.62, i * 0.02) * (1 - r * 0.55) + (roc ? 0.08 : 0); m.poser(x, y, z, { rx: h() * 6, ry: h() * 6, rz: h() * 6 }, () => (roc ? caillou(m, 0.3, i, c) : gemme(m, 0.15 + h() * 0.06, c, 0.32))); });
      return (j.maTas = m3.mailler(m));
    }

    /** Une image. dt en secondes. */
    function rendre(dt) {
      temps += dt; const objets = [], images = [], figurines = [], ronds = [], lampes = [];
      // La chute : on lâche, on accélère, on rebondit un peu.
      let ecrase = 0, enLAir = false;
      if (etat.chute) { const c = etat.chute; c.t += dt; const u = Math.min(1, c.t / c.d), y0 = -c.de * HN, y1 = -c.vers * HN; if (u < 1) { etat.y = mix(y0, y1, u * u * (0.55 + 0.45 * u)); enLAir = u > 0.05; } else { if (!c.pose) { c.pose = true; secousse = 0.32; const n = batir(c.vers); poudre(20, n.g.x, n.sol + 0.1, 1.2, { v: 4, r: 0.55, g: 0.2 }); if (c.quand) c.quand(); } const v = c.t - c.d; etat.y = y1; ecrase = -0.24 * Math.exp(-v * 7) * Math.cos(v * 22); if (v > 0.7) etat.chute = null; } }
      const suit = 1 - Math.exp(-(etat.chute ? 11 : 9) * dt); cam.y += (etat.y - cam.y) * (dt > 0 ? suit : 1); if (Math.abs(etat.y - cam.y) < 0.002) cam.y = etat.y;
      secousse = Math.max(0, secousse - dt); eclair = Math.max(0, eclair - dt * 2.6); etat.poignee = Math.max(0, etat.poignee - dt * 0.7);
      const sx = Math.sin(temps * 71) * secousse * 0.35, sy = Math.sin(temps * 53) * secousse * 0.35;
      cam.oeil = [Math.sin(temps * 0.35) * (calme ? 0 : 0.45) + etat.regardX * 1.1 + sx, cam.y + 2.6 + Math.sin(temps * 0.27) * (calme ? 0 : 0.25) + sy, 19];
      // L'ambiance glisse d'un étage à l'autre.
      const f = borne(-cam.y / HN, 0, 6), a = NIVEAUX[Math.floor(f)], b = NIVEAUX[Math.min(6, Math.ceil(f))], ft = f % 1, cr = lin(a.cristal).map((v, i) => mix(v, lin(b.cristal)[i], ft)), loin = lin(a.loin).map((v, i) => mix(v, lin(b.loin)[i], ft));
      const e = eclair, amb = { fond: loin.map(Math.sqrt), loin, brume: [-1.2, -6.5], lumSoleil: [1.75 + e * 2, 1.58 + e * 1.3, 1.36 + e * 0.6], ciel: [0.42 + cr[0] * 0.12, 0.44 + cr[1] * 0.12, 0.56 + cr[2] * 0.12], sol: [0.24 + cr[0] * 0.12, 0.19 + cr[1] * 0.12, 0.18 + cr[2] * 0.12] };

      for (const k of [etat.niveau, etat.niveau - 1, etat.niveau + 1]) if (plans[k] && Math.abs(-k * HN - cam.y) < HN * 1.05) batir(k);
      for (const [k, n] of niveaux) if (Math.abs(k - etat.niveau) > 1) { jeter(n); niveaux.delete(k); }
      for (const n of niveaux.values()) {
        if (Math.abs(n.y - cam.y) > HN * 1.05) continue; const ici = n.k === etat.niveau;
        objets.push({ maille: n.mur }, { maille: n.deco }); if (!n.casse) objets.push({ maille: n.rails });
        for (const l of n.lanternes) { const osc = Math.sin(temps * 1.3 + l.x) * 0.06; objets.push({ maille: petit("lanterne", lanterne), M: placer(l.x + osc * 0.4, l.y, l.z, { rz: osc }), braise: 0.9 + 0.1 * Math.sin(temps * 9 + l.x) }); lampes.push({ x: l.x, y: l.y, z: l.z + 0.7, r: 6.5, c: [3.4, 1.9, 0.75] }); ronds.push({ x: l.x, y: l.y, z: l.z + 0.4, r: 1.5, c: [0.42, 0.24, 0.09], a: 0 }); }
        for (const p of n.planches) { if (n.casse) { p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.rz += p.wz * dt; if (p.y < n.sol - HN) continue; } objets.push({ maille: p.maille, M: placer(p.x, p.y, p.z, { rx: p.rx, rz: p.rz }) }); }
        if (n.panneau) {
          objets.push({ maille: n.panneau }); const reste = ici ? etat.meche : 1, nbP = n.meche.length, t = reste * (nbP - 1), i = Math.floor(t);
          objets.push({ maille: n.cordon, nb: Math.max(0, i) * 7 * 6 }); if (!n.batons.parti) objets.push({ maille: n.batons.maille, M: placer(n.batons.x, n.batons.y, n.batons.z, { rz: Math.PI / 2 + (ici && etat.meche < 0.22 && etat.etincelle ? Math.sin(temps * 60) * 0.06 : 0) }) });
          if (ici && etat.etincelle) { const A = n.meche[i], B = n.meche[Math.min(nbP - 1, i + 1)], u = t - i, x = mix(A[0], B[0], u), y = mix(A[1], B[1], u), z = 0.62, s = 0.8 + 0.3 * Math.sin(temps * 47); etat.ou = [x, y, z]; lampes.unshift({ x, y, z: z + 0.5, r: 3.4, c: [5 * s, 2.8 * s, 0.9 * s] }); ronds.push({ x, y, z: z + 0.1, r: 0.62 * s, c: [1, 0.62, 0.2], a: 0 }, { x, y, z: z + 0.12, r: 0.2, c: [1, 0.95, 0.75], a: 0.2 }); if (!calme && Math.random() < dt * 50) { const q = Math.random() * 6.283; poussieres.push({ x, y, z: z + 0.1, vx: Math.cos(q) * 2, vy: Math.sin(q) * 2 + 1, r: 0.07, c: [1, 0.8, 0.35], a: 0, d: 0.35, t: 0, g: -5, dur: 0.6 }); } }
        }
        for (const d of n.dalles) {
          d.teinte += (d.vise - d.teinte) * (1 - Math.exp(-9 * dt)); const vz = d.etat === "eteint" ? -0.12 : d.etat === "choisi" ? -0.05 : 0; d.z += (vz - d.z) * (1 - Math.exp(-10 * dt));
          if (d.etat === "juste") { d.tr += dt; const s = 1 + 0.12 * Math.exp(-d.tr * 5) * Math.sin(d.tr * 26); objets.push({ maille: geode(d, n.C), M: placer(d.x, d.y, 0.02, { e: s }), braise: 0.9 + 0.35 * Math.sin(temps * 3) }); ronds.push({ x: d.x, y: d.y, z: 0.9, r: d.l * 0.8, c: lin(n.C.cristal).map((v) => v * 0.14), a: 0 }); }
          else { const F = d.etat === "faux", t = d.teinte; objets.push({ maille: d.maille, M: placer(d.x, d.y, d.z, { rz: F ? (d.i % 2 ? 0.025 : -0.025) : 0, ez: d.sortie < 1 && d.sortie > 0 ? d.sortie : 1 }), teinte: F ? [t * 1.25, t * 0.62, t * 0.5] : [t, t, t] }); }
        }
      }
      for (const h of halos) { h.t += dt; const k = Math.max(0, 1 - h.t / h.d); lampes.unshift({ x: h.x, y: h.y, z: h.z, r: h.r, c: h.c.map((v) => v * k * 0.5) }); } while (halos.length && halos[0].t > halos[0].d) halos.shift();

      // Les pioches
      for (const [qui, s] of Object.entries(sautes)) { s.t += dt; const d = s.d, u = Math.min(1, s.t / 0.16), a = s.cote, x = d.x + a * (d.l / 2 - 0.1), y = d.y + d.h / 2 - 0.06, br = u < 1 ? mix(-1.5, 0, u * u) : Math.sin(s.t * 40) * 0.12 * Math.exp(-s.t * 9); objets.push({ maille: petit("pioche" + qui, (m) => pioche(m, joueurs[qui].couleur)), M: placer(x + a * 0.2, y + 0.16 - br * 0.5, 0.95 - br * 0.4, { rz: a * (1.05 + br * 0.5), ry: a * -0.5, e: L < 760 ? 0.72 : 0.9 }) }); if (u >= 1 && !s.fait) { s.fait = true; secousse = Math.max(secousse, 0.1); poudre(8, x, y, 0.8, { v: 2.6, r: 0.09, c: [1, 0.85, 0.5], a: 0, d: 0.35, g: -4, dur: 0.5 }); for (let i = 0; i < 4; i++) eclat(x, y, 0.6, 0.05 + Math.random() * 0.05, "#d8ccb4", { v: 1.6, vy: 1.6, vz: 2, d: 0.8 }); } }

      // La passerelle : deux wagonnets, le Nain entre les deux et son détonateur.
      const N = niveaux.get(etat.niveau) || batir(etat.niveau), g = N.g, chute = etat.chute && !etat.chute.pose, solY = chute ? N.sol + (etat.y - N.y) + Math.sin(Math.min(1, etat.chute.t / 0.25) * 1.57) * 0.0 : N.sol, tel = L < 760, lw = tel ? 2.15 : 2.7, tf = tel ? 0.84 : 1.04; if (etat.lw !== lw) { etat.lw = lw; for (const j of Object.values(joueurs)) j.neuf = true; }
      const lum = (x, y, z) => { let c = [1.02, 0.95, 0.9]; for (const l of lampes) { const d = Math.hypot(l.x - x, l.y - y, l.z - z), k = Math.max(0, 1 - d / l.r); if (k > 0) c = c.map((v, i) => v + l.c[i] * k * k * 0.16); } return c; };
      const bord = cr.map((v) => v * 0.55 + 0.06), ecart = Math.min(g.l / 2 - lw / 2 - (tel ? 0.02 : 0.2), tel ? 3.1 : 5.4);
      etat.ancres = {};
      for (const [qui, s] of [["toi", -1], ["adv", 1]]) {
        const j = joueurs[qui]; if (!j) continue; j.x = g.x + s * ecart; j.choc = Math.max(0, j.choc - dt); j.joie = Math.max(0, j.joie - dt);
        const w = ecrase * 0.6 - j.choc * 0.35 * Math.sin(j.choc * 40), tan = chute ? Math.sin(etat.chute.t * 7 + s) * 0.14 : 0, wy = solY + 0.1, M = placer(j.x, wy, 0.62, { rz: tan, ex: 1 - w * 0.4, ey: 1 + w, ez: 1 });
        objets.push({ maille: petit("wagon" + lw + j.couleur, (m) => wagon(m, lw, j.couleur)), M }); const t = tas(j); if (t) objets.push({ maille: t, M });
        const saut = j.joie > 0 ? Math.abs(Math.sin(j.joie * 9)) * 0.42 : 0, bob = Math.sin(temps * 2.2 + s * 1.3) * 0.012, l = lum(j.x, wy + 2, 0.4);
        figurines.push({ modele: j.fig, x: j.x, y: wy + 0.42 * (1 + w) + saut + (enLAir ? 0.35 : 0), z: 0.36, lacet: -s * (qui === "toi" ? 0.3 : 0.3) + (j.joie > 0 ? Math.sin(j.joie * 7) * 0.3 : 0), roulis: tan + (enLAir ? Math.sin(temps * 13 + s) * 0.12 : 0), ecrase: bob + ecrase + (saut ? 0.05 : 0), taille: tf, teinte: l, bord });
        etat.ancres[qui] = [j.x, wy + 0.84, 0.62 + 0.68];
      }
      if (figs.nain && !etat.sansNain) {
        etat.joieNain = Math.max(0, (etat.joieNain || 0) - dt); const jn = etat.joieNain, parle = etat.parle > temps, y = solY + 0.02, p = etat.poignee, appui = p > 0.75 ? (1 - p) / 0.25 : p > 0 ? p / 0.75 : 0, nx = g.x + (tel ? 0.12 : 0.2), saut = jn > 0 ? Math.abs(Math.sin(jn * 8)) * 0.4 : 0;
        figurines.push({ modele: figs.nain, x: nx, y: y + saut + (enLAir ? 0.3 : 0), z: 0.75, lacet: Math.sin(temps * 0.8) * 0.12 + (jn > 0 ? (1.6 - jn) * 7.85 * (jn > 0.8 ? 1 : 1) : 0) + (etat.tourneNain || 0), ecrase: Math.sin(temps * 2.4) * 0.014 + (parle ? Math.abs(Math.sin(temps * 11)) * 0.035 : 0) + ecrase - appui * 0.1, roulis: enLAir ? Math.sin(temps * 15) * 0.16 : 0, taille: tel ? 0.9 : 1.12, teinte: lum(nx, y + 1.5, 1), bord });
        const dx = nx - (tel ? 0.92 : 1.2); objets.push({ maille: petit("detonateur", detonateur), M: placer(dx, y, 1.1, { e: tel ? 0.8 : 1, ry: 0.25 }) }, { maille: petit("poignee", poignee), M: placer(dx, y + (0.86 - appui * 0.34) * (tel ? 0.8 : 1), 1.1, { e: tel ? 0.8 : 1, ry: 0.25 }) });
        etat.ancres.nain = [nx, y + figs.nain.hauteur * (tel ? 0.9 : 1.12), 0.75];
      }

      // Gemmes en vol, éclats, poussières
      for (const v of vols) { v.t += dt; if (v.t < 0) continue; const j = joueurs[v.qui], u = Math.min(1, v.t / v.d), y1 = N.sol + 1.45, y0 = v.y0 ?? N.sol + 5.2; if (v.roc) { objets.push({ maille: petit("roc", (m) => caillou(m, 0.34, 2, "#8b8680")), M: placer(j.x, mix(y0, y1, u * u), 0.95, { rx: v.t * 4 }) }); } else { const x = mix(v.x0, j.x + v.dx, u), y = mix(y0, y1, u) + Math.sin(u * Math.PI) * v.haut, z = mix(0.7, 0.9, u) + Math.sin(u * Math.PI) * 1.6; objets.push({ maille: petit("gemme" + v.c, (m) => gemme(m, 0.17, v.c, 0.5)), M: placer(x, y, z, { ry: v.t * 9, rx: v.t * 6 }) }); ronds.push({ x, y, z, r: 0.42, c: lin(v.c).map((q) => q * 0.4), a: 0 }); } if (u >= 1 && !v.fait) { v.fait = true; v.fin(); } }
      for (let i = vols.length - 1; i >= 0; i--) if (vols[i].fait) vols.splice(i, 1);
      for (let i = morceaux.length - 1; i >= 0; i--) { const p = morceaux[i]; p.t += dt; if (p.t > p.d) { morceaux.splice(i, 1); continue; } p.vy -= 15 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; objets.push({ maille: p.maille, M: placer(p.x, p.y, p.z, { rx: p.rx + p.wx * p.t, ry: p.ry + p.wy * p.t, e: p.e * Math.min(1, (p.d - p.t) * 5) }) }); }
      for (let i = poussieres.length - 1; i >= 0; i--) { const p = poussieres[i]; p.t += dt; if (p.t > p.d) { poussieres.splice(i, 1); continue; } p.vy += p.g * dt; const fr = Math.exp(-2.2 * dt); p.vx *= fr; if (p.a) p.vy *= fr; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.d; ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r * (p.a ? 1.5 - k * 0.7 : 1), c: p.c.map((v) => v * k * (p.a ? p.a : 1)), a: p.a * k, dur: p.dur }); }
      // Des poussières qui flottent dans la lumière des lanternes.
      if (!calme) for (let i = 0; i < 22; i++) { const q = h3(i, 1, 1), w = h3(i, 2, 1), t = temps * 0.05 + q; ronds.push({ x: ((q * 7 + t * 0.6) % 1 * 2 - 1) * cam.demiL, y: cam.y + (((w * 5 + t) % 1) * 2 - 1) * cam.demiH, z: 1 + w * 2, r: 0.035 + q * 0.03, c: [0.5, 0.4, 0.26], a: 0 }); }

      for (const ff of new Set(figurines.map((x) => x.modele))) ff.modeler(temps * 1000);
      lampes.sort((p, q) => Math.abs(p.y - cam.y) - Math.abs(q.y - cam.y) + (q.c[0] + q.c[1] - p.c[0] - p.c[1]) * 0.15);
      VP = m3.dessiner({ cam, amb, objets, images, figurines, ronds, lampes });
      return { objets: objets.length, triangles: Math.round(objets.reduce((s, o) => s + (o.nb ?? (o.maille ? o.maille.nb : 0)) / 3, 0) + figurines.reduce((s, x) => s + x.modele.nb / 3, 0)) };
    }
    /** Où tombe une ancre (toi, adv, nain) sur la page, en pixels. */
    const ancre = (nom) => { const a = etat.ancres && etat.ancres[nom]; if (!a || !VP) return null; const [x, y] = projeter(VP, ...a); return [x * L, y * H]; };
    /** Remettre les dalles d'un étage (la démo de l'accueil recommence). */
    const refaire = (k) => { const n = niveaux.get(k); if (!n) return; etat.meche = 1; etat.etincelle = false; depiocher(); if (n.batons) n.batons.parti = false; for (const d of n.dalles) Object.assign(d, { etat: null, vise: 1, tr: 0, z: -0.5 }); };
    const marquer = (i, quoi) => { const d = batir(etat.niveau).dalles[i]; d.etat = quoi; d.vise = quoi === "choisi" ? 1.12 : quoi === "eteint" ? 0.62 : 1; };
    const vider = () => { for (const j of Object.values(joueurs)) { j.tas = []; j.neuf = true; } };
    return { m3, taille, planifier, rendre, exploser, verser, plomber, piocher, tomber, allumer, personnage, installer, humeur, parler, feter, ancre, refaire, marquer, vider, etat, joueurs, cam, NIVEAUX, poudre };
  }
  window.Mine = { creer, NIVEAUX };
})();

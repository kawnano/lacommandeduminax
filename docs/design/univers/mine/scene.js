// La mine : une galerie vue en coupe. En haut, le tunnel où les joueurs marchent avec le Nain ; dessous, la roche, avec la
// question et quatre dalles encastrées. On avance d'une galerie par question, chacune a sa couleur de roche.
// Les places viennent de la page (les vrais boutons) : la scène se construit autour.
"use strict";
(function () {
  const { placer, projeter } = window.Moteur, { Maille, nuance, melange } = window.Briques, { calme } = window.UI;
  const PLAN = 0.5; // la face des dalles : là, un pixel de la page est un pixel de la scène
  const mix = (a, b, t) => a + (b - a) * t, borne = (x, a, b) => Math.min(b, Math.max(a, x)), lisse = (t) => t * t * (3 - 2 * t);
  const lin = (c) => nuance(c, 1).map((v) => (v / 255) ** 2);
  // Une couleur de roche et une couleur de gemme par galerie : l'accueil, les cinq questions, la fin.
  const NIVEAUX = [
    { roche: "#6d4a38", cristal: "#ffc24a" },
    { roche: "#33606f", cristal: "#4fe0cf" },
    { roche: "#3a6a52", cristal: "#6fe887" },
    { roche: "#5a4a7c", cristal: "#cf9bff" },
    { roche: "#7c4350", cristal: "#ff8d9c" },
    { roche: "#7a5a2a", cristal: "#ffd23f" },
    { roche: "#6d4a38", cristal: "#ffc24a" },
  ];
  const PIERRE = "#d9ccb4", CAILLOU = "#a29c94", FER = "#7d8494", FER2 = "#3b404d", BOIS = "#a8713f", BLANC = "#ffffff", GEMME = [0.5, 0.5, 0.5];

  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const bruit = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), q = (a, b, c) => h3(i + a, j + b, k + c); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), u), mix(q(0, 1, 0), q(1, 1, 0), u), v), mix(mix(q(0, 0, 1), q(1, 0, 1), u), mix(q(0, 1, 1), q(1, 1, 1), u), v), w); };
  /** Une surface en grille : ou(i, j) donne le point, couleur(i, j, p) donne [couleur, ombre]. Normales calculées sur le relief. */
  function surface(m, nu, nv, ou, couleur) {
    const P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(ou(i, j)); const at = (i, j) => P[borne(j, 0, nv) * (nu + 1) + borne(i, 0, nu)], b = m.n;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i, j), a = at(i + 1, j), c = at(i - 1, j), d = at(i, j + 1), e = at(i, j - 1), A = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], B = [d[0] - e[0], d[1] - e[1], d[2] - e[2]]; let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l); const [k, o] = couleur(i, j, p, n); m.c = k; m.som(...p, ...n, o); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; m.quad(a, a + 1, a + nu + 2, a + nu + 1); }
  }
  /** Une gemme taillée, comme un gros bonbon. */
  function gemme(m, r, c, braise = 0.3) { m.poser(0, -r * 0.1, 0, {}, () => { const n = 6, rang = [[0, -r], [r, 0], [r * 0.72, r * 0.5], [0, r * 0.5]]; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, [r0, y0] = rang[k], [r1, y1] = rang[k + 1], mi = (a + b) / 2, dy = y1 - y0, dr = r1 - r0, l = Math.hypot(dy, dr) || 1, N = [(Math.cos(mi) * dy) / l, -dr / l, (Math.sin(mi) * dy) / l]; m.peindre(melange(nuance(c, 0.82 + ((i * 5 + k * 3) % 4) * 0.13), "#ffffff", k ? 0.3 : 0.05), { brille: 0.95, braise }); const q = m.n; m.som(Math.cos(a) * r0, y0, Math.sin(a) * r0, ...N); m.som(Math.cos(b) * r0, y0, Math.sin(b) * r0, ...N); m.som(Math.cos(b) * r1, y1, Math.sin(b) * r1, ...N); m.som(Math.cos(a) * r1, y1, Math.sin(a) * r1, ...N); m.quad(q, q + 3, q + 2, q + 1); } }); }
  function caillou(m, r, g, c) { m.peindre(c, { brille: 0.12 }); surface(m, 10, 7, (i, j) => { const a = (i % 10) / 10 * 6.283, b = (j / 7) * Math.PI, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], k = r * (0.78 + 0.45 * bruit(n[0] * 1.6 + g * 7, n[1] * 1.6, n[2] * 1.6 + g)); return n.map((v) => v * k); }, (i, j) => [nuance(c, 0.85 + 0.3 * h3(i % 10, j, g)), 1]); }
  /** Une dalle de pierre taillée à la main : face à peu près plate, bords ébréchés. l, h : sa taille ; p : son épaisseur. */
  function pierre(m, l, h, p, g, c, { bord = 0.16, relief = 0.03 } = {}) {
    const nu = Math.max(10, Math.round(l / 0.11)), nv = Math.max(8, Math.round(h / 0.11)), rc = Math.min(0.26, h * 0.3); m.peindre(c, { brille: 0.14 });
    surface(m, nu, nv, (i, j) => {
      let x = (i / nu - 0.5) * l * 1.06, y = (j / nv - 0.5) * h * 1.06; const qx = Math.abs(x) - l / 2 + rc, qy = Math.abs(y) - h / 2 + rc, de = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rc; let e = -de;
      if (e < 0) { const nx = qx > 0 && qy > 0 ? (Math.sign(x) * qx) / Math.hypot(qx, qy) : qx > qy ? Math.sign(x) : 0, ny = qx > 0 && qy > 0 ? (Math.sign(y) * qy) / Math.hypot(qx, qy) : qx > qy ? 0 : Math.sign(y); x -= nx * de; y -= ny * de; return [x, y, 0]; }
      const b = bord * (0.7 + 0.9 * bruit(x * 2.2 + g * 9, y * 2.2, g)), t = Math.min(1, e / b); return [x, y, p - b * (1 - Math.sqrt(1 - (1 - t) ** 2)) + (bruit(x * 3 + g, y * 3, 2) - 0.5) * relief];
    }, (i, j, q) => { const b = bruit(q[0] * 1.7 + g * 3, q[1] * 1.7, 5), e = bruit(q[0] * 9, q[1] * 9, g); return [nuance(c, 0.9 + 0.13 * b + 0.07 * e), q[2] < p * 0.5 ? 0.45 : 1]; });
  }
  function lanterne(m) { m.peindre(FER2, { brille: 0.7 }); m.tour(0, -0.02, 0, [[0.02, 0.5], [0.05, 0.46], [0.2, 0.34], [0.21, 0.3]], 12); m.tour(0, -0.32, 0, [[0, 0], [0.18, 0], [0.2, 0.06], [0.16, 0.1]], 12); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; m.tube([[Math.cos(a) * 0.16, -0.25, Math.sin(a) * 0.16], [Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17]], 0.016, 5); } m.peindre("#ffd27a", { brille: 0.6, braise: 1 }); m.tour(0, -0.22, 0, [[0.09, 0], [0.13, 0.08], [0.13, 0.4], [0.1, 0.5]], 12); m.peindre(FER, { brille: 0.8 }); m.tube([[0, 0.46, 0], [0, 0.62, 0]], 0.02, 5); }
  function pioche(m, c) { m.peindre("#a8713f", { brille: 0.25 }); m.tube([[0, -0.75, 0], [0, 0.35, 0]], (t) => 0.05 + 0.012 * t, 8); m.boule(0, -0.75, 0, 0.06, 0.05, 0.06, 8); m.peindre(c, { brille: 0.4 }); m.tube([[0, -0.72, 0], [0, -0.42, 0]], 0.062, 8); m.peindre("#c9ced8", { brille: 0.9 }); m.tube([[-0.58, 0.12, 0], [-0.32, 0.28, 0], [0, 0.34, 0], [0.32, 0.28, 0], [0.58, 0.12, 0]], (t) => 0.02 + 0.075 * Math.sin(Math.PI * t), 8); }
  function dynamite(m, n, c = "#d8392b") { for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2, z = i % 2 ? 0.1 : 0.02; m.poser(a * 0.115 * (n - 1), 0, z, { rz: Math.PI / 2 * 0 }, () => { m.peindre(nuance(c, 0.92 + 0.12 * (i % 2)), { brille: 0.45 }); m.tour(0, -0.32, 0, [[0, 0], [0.1, 0.01], [0.115, 0.04], [0.115, 0.6], [0.1, 0.63], [0, 0.64]], 12); }); } m.peindre("#33261d", { brille: 0.3 }); m.boite(0, 0.02, 0.09, 0.12 * n + 0.03, 0.07, 0.13, 0.05, ""); }

  function creer(toile) {
    const m3 = window.Moteur.creer(toile, { calme, soleil: [-0.3, 0.7, 1], sol: [0.5, 0.44, 0.4] }); if (!m3) return null;
    const figs = {}, petits = {}, petit = (nom, f) => (petits[nom] ||= (() => { const m = new Maille(); f(m); return m3.mailler(m); })());
    const cam = { x: 0, y: 0, demiL: 4.2, demiH: 7, plan: PLAN, oeil: [0, 0, 20] };
    let L = 390, H = 664, U = 46, W = 10, temps = 0, VP = null, tel = true;
    const niveaux = new Map(), plans = {}, morceaux = [], etincelles = [], vols = [], joueurs = {};
    const etat = { niveau: 0, x: 0, marche: null, meche: 1, etincelle: false, regardX: 0, pas: 0 };

    const jeter = (n) => { for (const o of n.libres) o.liberer(); };
    function taille(l, h) {
      L = l; H = h; tel = l < 760; U = tel ? l / 8.4 : Math.max(l / 26, h / 11.4);
      cam.demiL = l / U / 2; cam.demiH = h / U / 2; W = cam.demiL * 2.3;
      for (const n of niveaux.values()) jeter(n);
      niveaux.clear(); aller(etat.niveau);
    }
    const aller = (k) => { etat.niveau = k; etat.x = k * W; etat.marche = null; };
    /** Un rectangle de la page, en unités de la scène, pour la galerie k. */
    const monde = (r, k) => ({ x: ((r.left + r.width / 2) / L * 2 - 1) * cam.demiL + k * W, y: (1 - ((r.top + r.height / 2) / H) * 2) * cam.demiH, l: r.width / U, h: r.height / U });
    /** p : { galerie, meche, dalles } en rectangles de la page. */
    function planifier(k, p) { plans[k] = p; const n = niveaux.get(k); if (n) { jeter(n); niveaux.delete(k); } }

    function batir(k) {
      const p = plans[k]; if (!p) return null;
      const deja = niveaux.get(k); if (deja) return deja;
      const C = NIVEAUX[k], X = k * W, n = { k, C, X, libres: [], dalles: [] };
      const faire = (f) => { const m = new Maille(); f(m); const o = m3.mailler(m); n.libres.push(o); return o; };
      const g = monde(p.galerie, k), sol = g.y - g.h / 2, toit = g.y + g.h / 2, bas = cam.demiH * 1.3 + 1, demi = W / 2; Object.assign(n, { sol, toit, h: g.h, ecart: Math.min(cam.demiL * 0.62, 4.3), cadre: Math.min(cam.demiL * 0.93, 6.6) });
      // La roche, en blanc : sa couleur vient de la galerie où l'on est, elle change en marchant. Des veines à peine plus claires ou
      // plus sombres la traversent, jamais assez pour gêner la lecture ; ses bords, au plafond et au sol, sont irréguliers.
      const veine = (x, y) => { const w = y * 1.5 + x * 0.16 + bruit(x * 0.5, y * 0.5, 3) * 2.2; return 0.93 + 0.13 * bruit(x * 0.12, w, 7) + 0.05 * bruit(x * 3.1, y * 3.1, 1); };
      const pan = (m, y0, y1, bordBas, bordHaut) => surface(m, Math.round(W / 0.3), Math.max(4, Math.round((y1 - y0) / 0.3)), (i, q) => { const nu = Math.round(W / 0.3), nv = Math.max(4, Math.round((y1 - y0) / 0.3)), x = X - demi + (i / nu) * W, u = q / nv; let y = mix(y0, y1, u); if (q === 0 && bordBas) y += (bruit(x * 1.3, 2, 5) - 0.35) * 0.2; if (q === nv && bordHaut) y += (bruit(x * 1.7, 9, 5) - 0.6) * 0.07; return [x, y, 0.25 - (q === 0 && bordBas) * 0.12 - (q === nv && bordHaut) * 0.1]; }, (i, q, v) => [nuance(BLANC, borne(veine(v[0], v[1]), 0, 1)), 1]);
      n.roche = faire((m) => {
        m.peindre(BLANC, { brille: 0.04 }); m.boite(X, (sol - bas) / 2, -1.25, demi, (sol + bas) / 2, 1.35, 0, "x+x-"); m.boite(X, (toit + bas) / 2 + 0.05, -1.25, demi, (bas - toit) / 2, 1.35, 0, "x+x-"); pan(m, -bas, sol, false, true); pan(m, toit, bas, true, false);
      });
      // Au fond, la paroi taillée à la pioche, et une galerie qui s'enfonce derrière le Nain.
      const relief = (x, y) => (bruit(x * 0.9, y * 0.9, 4) - 0.4) * 0.75 + (bruit(x * 2.4, y * 2.4, 8) - 0.5) * 0.35;
      const oh = Math.min(g.h * 0.76, 3), ol = Math.min(cam.demiL * 0.3, 1.5), ZF = -2.6, FOND = -7.6; Object.assign(n, { ol, oh });
      n.fond = faire((m) => {
        m.peindre(BLANC, { brille: 0.05 });
        const mur = (x0, x1, y0, y1) => { const nu = Math.max(3, Math.round((x1 - x0) / 0.3)), nv = Math.max(3, Math.round((y1 - y0) / 0.3)); surface(m, nu, nv, (i, q) => { const x = mix(x0, x1, i / nu), y = mix(y0, y1, q / nv); return [x, y, ZF + relief(x, y)]; }, (i, q, v) => [nuance(BLANC, borne(0.78 + 0.25 * bruit(v[0] * 1.4, v[1] * 1.4, 6), 0, 1)), 1]); };
        mur(X - demi, X - ol, sol - 0.2, toit + 0.6); mur(X + ol, X + demi, sol - 0.2, toit + 0.6); mur(X - ol, X + ol, sol + oh, toit + 0.6);
        // les parois du couloir, puis la pénombre
        const face = (a, b, c, d, nn) => { const q = m.n; for (const [v, o] of [[a, 0.9], [b, 0.9], [c, 0.12], [d, 0.12]]) m.som(...v, ...nn, o); const U = [0, 1, 2].map((i) => b[i] - a[i]), V = [0, 1, 2].map((i) => d[i] - a[i]), dit = (U[1] * V[2] - U[2] * V[1]) * nn[0] + (U[2] * V[0] - U[0] * V[2]) * nn[1]; if (dit > 0) m.quad(q, q + 1, q + 2, q + 3); else m.quad(q, q + 3, q + 2, q + 1); }; m.peindre(nuance(BLANC, 0.9), { brille: 0.04 });
        for (const s of [-1, 1]) face([X + s * ol, sol, ZF + 0.3], [X + s * ol, sol + oh, ZF + 0.3], [X + s * ol, sol + oh, FOND], [X + s * ol, sol, FOND], [-s, 0, 0]);
        face([X - ol, sol + oh, ZF + 0.3], [X + ol, sol + oh, ZF + 0.3], [X + ol, sol + oh, FOND], [X - ol, sol + oh, FOND], [0, -1, 0]); face([X - ol, sol, ZF + 0.6], [X + ol, sol, ZF + 0.6], [X + ol, sol, FOND], [X - ol, sol, FOND], [0, 1, 0]);
        m.peindre(nuance(BLANC, 0.62), { brille: 0 }); m.boite(X, sol + oh / 2, FOND - 0.1, ol, oh / 2, 0.1, 0, "");
      });
      // Ce qui dit « mine » : un étai en bois de chaque côté, sa lanterne, un éclat de gemmes au sol.
      n.bois = faire((m) => { for (const s of tel ? [-1, 1] : [-1.9, -1, 1, 1.9]) { const x = X + borne(s * n.cadre, 0.3 - demi, demi - 0.3); m.peindre(BOIS, { brille: 0.2 }); m.boite(x, g.y, -1.5, 0.17, g.h / 2 + 0.1, 0.17, 0.05, ""); m.poser(x - Math.sign(s) * 0.42, toit - 0.42, -1.5, { rz: Math.sign(s) * 0.8 }, () => m.boite(0, 0, 0, 0.42, 0.09, 0.1, 0.04, "")); } m.peindre(nuance(BOIS, 0.9), { brille: 0.2 }); m.boite(X, toit - 0.1, -1.5, tel ? n.cadre + 0.4 : W / 2, 0.17, 0.2, 0.06, "");
        for (const [z, e] of [[-2.35, 0.13], [-4.6, 0.12], [-6.8, 0.12]]) { m.peindre(nuance(BOIS, z < -3 ? 0.72 : 0.86), { brille: 0.12 }); for (const s of [-1, 1]) m.boite(X + s * (ol - e * 0.6), sol + oh / 2, z, e, oh / 2, 0.13, 0.04, ""); m.boite(X, sol + oh - e * 0.6, z, ol + 0.12, e, 0.15, 0.04, ""); } });
      // Quelques gemmes prises dans la paroi : elles accrochent la lumière des lanternes.
      n.filon = []; const hz = (q) => h3(k * 3.1 + q, 5, 2);
      n.gemmes2 = faire((m) => { for (const s of tel ? [-1, 1] : [-1.7, -1, 1, 1.7]) for (let q = 0; q < 1; q++) { const x = X + s * mix(ol + 0.5, n.cadre - 0.45, 0.28 + hz(s * 5) * 0.28), y = sol + g.h * (0.7 + 0.16 * hz(q * 3 + s)), t = 0.13 + 0.06 * hz(q + s); m.poser(x, y, ZF + relief(x, y) + 0.03, { rx: 1.2, rz: hz(q) * 2 }, () => gemme(m, t, C.cristal, 0.15)); m.poser(x + 0.2, y - 0.13, ZF + relief(x + 0.2, y - 0.13) + 0.02, { rx: 1.1, rz: 1 }, () => gemme(m, t * 0.6, C.cristal, 0.15)); n.filon.push([x, y, ZF + relief(x, y) + 0.3, hz(q * 7 + s) * 6]); } });
      n.gemmes = faire((m) => { for (const s of [-1, 1]) for (const [x, y, r, a] of [[0, 0.16, 0.3, 0.1], [-0.36, 0.08, 0.2, 0.5], [0.34, 0.06, 0.17, -0.45]]) m.poser(X + s * n.ecart * 0.5 + x, sol + y, -2.1, { rz: a, rx: 0.2 }, () => gemme(m, r, C.cristal, 0)); });
      if (p.meche) { // la mèche : une corde droite, qui se consume de droite à gauche jusqu'au bâton
        const q = monde(p.meche, k), nb = 60; n.meche = { x0: q.x - q.l / 2 + 0.55, x1: q.x + q.l / 2, y: q.y, nb };
        const pts = Array.from({ length: nb + 1 }, (_, i) => [mix(n.meche.x0, n.meche.x1, i / nb), q.y + Math.sin(i * 0.5) * 0.02, PLAN]);
        n.corde = faire((m) => { m.peindre("#f3e6c8", { brille: 0.15 }); m.tube(pts, 0.062, 8); });
      }
      (p.dalles || []).forEach((r, i) => {
        const d = monde(r, k), cle = d.l.toFixed(2) + "x" + d.h.toFixed(2);
        n.dalles.push({
          ...d, i, z: 0, teinte: 1, vise: 1, etat: null, tr: 0,
          trou: petit("trou" + cle, (m) => { m.peindre(BLANC, { brille: 0 }); m.boite(0, 0, 0, d.l / 2 + 0.05, d.h / 2 + 0.05, 0.03, 0.03, ""); }),
          pierre: petit("pierre" + cle + (i % 2), (m) => pierre(m, d.l, d.h, 0.3, i % 2, PIERRE, { bord: 0.11, relief: 0.012 })),
          gemme: petit("coeur" + cle + C.cristal, (m) => { m.peindre(C.cristal, { brille: 0.7 }); m.boite(0, 0, 0, d.l / 2, d.h / 2, 0.2, 0.16, ""); }),
        });
      });
      niveaux.set(k, n); return n;
    }

    // --- Ce qui arrive ---
    const etinceler = (nb, x, y, c, v = 3, z = 0.9) => { if (calme) return; for (let i = 0; i < nb; i++) { const a = Math.random() * 6.283, s = v * (0.3 + Math.random()); etincelles.push({ x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 0.05 + Math.random() * 0.05, c, t: 0, d: 0.35 + Math.random() * 0.35 }); } };
    const eclat = (x, y, z, r, c = PIERRE, v = 1) => { if (!calme) morceaux.push({ g: (morceaux.length % 3) + 1, c, x, y, z, e: r, vx: (Math.random() - 0.5) * 5 * v, vy: 1 + Math.random() * 3 * v, vz: 1 + Math.random() * 3, wx: (Math.random() - 0.5) * 10, t: 0, d: 0.8 }); };
    /** La mèche arrive au bout : la bonne dalle éclate et montre sa gemme, les autres s'éteignent. */
    function exploser(juste, choisies = []) {
      const n = batir(etat.niveau); if (!n) return; etat.etincelle = false; etat.meche = 0;
      n.dalles.forEach((q, i) => { const faux = choisies.includes(i); q.etat = i === juste ? "juste" : faux ? "faux" : "eteint"; q.vise = i === juste ? 1 : faux ? 0.3 : 0.2; q.tr = 0; });
      const d = n.dalles[juste]; for (let z = 0; z < 14; z++) eclat(d.x + (Math.random() - 0.5) * d.l, d.y + (Math.random() - 0.5) * d.h, 0.8, 0.12 + Math.random() * 0.14); etinceler(14, d.x, d.y, lin(n.C.cristal), 4.5);
    }
    /** Des gemmes vont de la bonne dalle au joueur. */
    function verser(qui, juste, nb, arrive) {
      const n = batir(etat.niveau), d = n.dalles[juste]; nb = Math.min(6, nb);
      for (let i = 0; i < nb; i++) vols.push({ qui, c: n.C.cristal, x0: d.x + (i / nb - 0.5) * d.l * 0.5, y0: d.y, t: -0.25 - i * 0.07, d: 0.6, fin: () => { const j = joueurs[qui]; etinceler(3, j.x, j.y + j.h * 0.5, lin(n.C.cristal), 1.8, 0.6); if (arrive) arrive(i); } });
    }
    /** Raté : un caillou tombe du plafond sur la tête. */
    function plomber(qui, arrive) { vols.push({ qui, roc: true, t: -0.2, d: 0.4, fin: () => { const j = joueurs[qui]; j.choc = 0.35; for (let i = 0; i < 4; i++) eclat(j.x, j.y + j.h, 0, 0.07, CAILLOU, 0.6); if (arrive) arrive(); } }); }
    /** Le coup de pioche du joueur, à ses pieds. */
    function piocher(qui) { joueurs[qui].coup = calme ? 0 : 0.42; joueurs[qui].frappe = false; }
    /** Tout le monde marche jusqu'à la galerie k. Rend la durée (ms). */
    function avancer(k) {
      batir(etat.niveau); batir(k); etat.meche = 1; etat.etincelle = false; if (calme || k !== etat.niveau + 1) { aller(k); return 60; }
      etat.marche = { de: etat.niveau, t: 0, d: 1.25 }; etat.niveau = k; return 1300;
    }

    // --- Les personnages ---
    const personnage = async (id) => (figs[id] ||= await m3.charger(id, window.MODELES[id].corps));
    async function installer(qui, id, couleur) { const fig = await personnage(id); joueurs[qui] = { fig, id, couleur, x: 0, y: 0, h: 2, choc: 0, joie: 0, coup: 0, entre: 0.35, bras: 0 }; }
    const humeur = (qui, nom, o) => { const f = qui === "nain" ? figs.nain : joueurs[qui]?.fig; if (f?.jeu) f.jeu.jouer(nom, temps * 1000, o); };
    const parler = (ms) => { if (figs.nain) { figs.nain.jeu.parler(ms, temps * 1000); etat.parle = temps + ms / 1000; } };
    const feter = (qui, d = 1.2) => { if (qui === "nain") etat.joieNain = d; else joueurs[qui].joie = d; };

    /** Une image. dt en secondes. */
    function rendre(dt) {
      temps += dt; const objets = [], figurines = [], ronds = [], lampes = []; let elan = 0, de = etat.niveau;
      if (etat.marche) { const c = etat.marche; de = c.de; c.t += dt; const u = Math.min(1, c.t / c.d); etat.x = mix(c.de * W, etat.niveau * W, lisse(u)); elan = Math.min(1, Math.sin(u * Math.PI) * 2.2); if (u >= 1) etat.marche = null; } else etat.x = etat.niveau * W;
      etat.pas += dt * elan * 11; cam.x = etat.x;
      const f = borne(cam.x / W, 0, 6), a0 = plans[de] && batir(de), N = batir(etat.niveau), u = etat.niveau === de ? 1 : borne((cam.x / W - de) / (etat.niveau - de), 0, 1), sol = mix(a0.sol, N.sol, u), ton = lin(melange(NIVEAUX[Math.floor(f)].roche, NIVEAUX[Math.ceil(f)].roche, f % 1));
      cam.oeil = [cam.x + etat.regardX * 0.8, sol + 2.1, 20];
      const amb = { fond: ton.map((v) => Math.sqrt(v * 0.7)), loin: ton.map((v) => v * 0.25), brume: [-20, -40], lumSoleil: [1.3, 1.24, 1.12], ciel: [0.7, 0.72, 0.78], sol: [0.5, 0.46, 0.44] };
      const roche = ton.map((v) => v * 0.55), creux = ton.map((v) => v * 0.2), paroi = ton.map((v) => v * 0.42);
      for (const [k, n] of niveaux) if (Math.abs(k - etat.niveau) > 1 && k !== de) { jeter(n); niveaux.delete(k); }
      for (const k of [etat.niveau - 1, etat.niveau + 1]) if (plans[k]) batir(k);

      for (const n of niveaux.values()) {
        if (Math.abs(n.X - cam.x) > W / 2 + cam.demiL * 1.2) continue;
        const ici = n.k === etat.niveau, dy = sol - n.sol, D = dy ? placer(0, dy, 0) : undefined; // chaque galerie a sa hauteur : le sol reste de niveau en marchant
        objets.push({ maille: n.roche, M: D, teinte: roche, sansOmbre: true }, { maille: n.fond, M: D, teinte: paroi, sansOmbre: true }, { maille: n.bois, M: D, teinte: [0.8, 0.78, 0.76] }, { maille: n.gemmes, M: D, teinte: GEMME, sansOmbre: true }, { maille: n.gemmes2, M: D, teinte: [0.36, 0.36, 0.36], sansOmbre: true });
        { const x = n.X, y = n.sol + dy + n.oh - 0.62, z = -5.6; objets.push({ maille: petit("lanterne", lanterne), M: placer(x, y, z, { rz: Math.sin(temps + n.k) * 0.05, e: 0.6 }), sansOmbre: true }); ronds.push({ x, y, z: z + 0.3, r: 1.1, c: [0.34, 0.2, 0.07], a: 0 }); lampes.push({ x, y, z: z + 0.4, r: 5, c: [3.2, 1.9, 0.8] }); }
        if (!calme) for (const [x, y, z, a] of n.filon) { const e = Math.max(0, Math.sin(temps * 0.9 + a)) ** 12; if (e > 0.03) ronds.push({ x, y: y + dy, z, r: 0.3 * e, c: [0.7, 0.68, 0.6], a: 0 }); }
        for (const s of [-1, 1]) { const x = n.X + s * n.cadre * 0.74, y = n.toit + dy - 0.85, z = -1.3; objets.push({ maille: petit("lanterne", lanterne), M: placer(x, y, z, { rz: Math.sin(temps * 1.2 + n.k + s) * 0.05, e: 0.75 }), sansOmbre: true }); ronds.push({ x, y, z: z + 0.3, r: 1.5, c: [0.4, 0.24, 0.09], a: 0 }); lampes.push({ x, y, z: z + 0.6, r: 5, c: [2.2, 1.3, 0.55] }); }
        const vu = ici || !etat.marche; // on ne voit les dalles que de près
        if (n.meche && (vu || n.k === de)) {
          const reste = ici ? etat.meche : 0, y = n.meche.y, x = mix(n.meche.x0, n.meche.x1, reste);
          if (reste > 0.01) objets.push({ maille: n.corde, nb: Math.ceil(reste * n.meche.nb) * 8 * 6 });
          objets.push({ maille: petit("baton", (m) => dynamite(m, 2)), M: placer(n.meche.x0 - 0.18, y, PLAN, { rz: Math.PI / 2, e: 0.82 }), teinte: reste > 0.01 ? [1, 1, 1] : [0.4, 0.4, 0.4] });
          if (ici && etat.etincelle) { const s = 0.85 + 0.2 * Math.sin(temps * 40); ronds.push({ x, y, z: 0.7, r: 0.5 * s, c: [1, 0.62, 0.2], a: 0 }, { x, y, z: 0.72, r: 0.17, c: [1, 0.95, 0.75], a: 0.3 }); if (Math.random() < dt * 22) etinceler(1, x, y, [1, 0.8, 0.35], 1.6); }
        }
        for (const d of n.dalles) {
          d.teinte += (d.vise - d.teinte) * (1 - Math.exp(-10 * dt)); d.tr += dt; d.z += ((d.etat === "choisi" ? -0.07 : 0) - d.z) * (1 - Math.exp(-18 * dt));
          const t = d.teinte * 0.74, faux = d.etat === "faux"; objets.push({ maille: d.trou, M: placer(d.x, d.y, 0.24), teinte: creux });
          if (d.etat === "juste") { const e = calme ? 1 : 1 + 0.07 * Math.sin(Math.min(1, d.tr / 0.3) * Math.PI); objets.push({ maille: d.gemme, M: placer(d.x, d.y, PLAN - 0.2, { e }), teinte: [0.85, 0.85, 0.85] }); } else objets.push({ maille: d.pierre, M: placer(d.x, d.y, PLAN - 0.3 + d.z), teinte: faux ? [t * 1.6, t * 0.62, t * 0.52] : [t, t, t] });
        }
      }

      // Les trois mineurs : toi, le Nain, l'adversaire. Ils tiennent leur pioche, marchent de profil d'une galerie à l'autre.
      const haut = Math.min(mix(a0.h, N.h, u) * 0.66, tel ? 2.45 : 2.7), z = -0.75, zy = sol, lum = [1.1, 1.04, 0.96], bord = [0.3, 0.22, 0.14]; etat.ancres = {};
      const debout = (fig, x, h, o) => { const m = elan > 0.02, p = etat.pas + o.g, t = h / fig.hauteur; figurines.push({ modele: fig, x, y: zy + o.saut + (m ? Math.abs(Math.sin(p)) * 0.07 * elan : 0), z, lacet: mix(o.lacet, 1.05, elan), jA: Math.sin(p) * 0.65 * elan, jB: -Math.sin(p) * 0.65 * elan, roulis: o.roulis || 0, ecrase: Math.sin(temps * 2.2 + o.g) * 0.01 + (o.ecrase || 0), taille: t, teinte: lum, bord }); };
      for (const [qui, s] of [["toi", -1], ["adv", 1]]) {
        const j = joueurs[qui]; if (!j) continue;
        for (const k of ["choc", "joie", "entre", "coup"]) j[k] = Math.max(0, j[k] - dt);
        j.x = cam.x + s * mix(a0.ecart, N.ecart, u); j.y = zy; j.h = haut; const c = j.coup / 0.42, saut = j.joie > 0 && !calme ? Math.abs(Math.sin(j.joie * 7)) * 0.3 : 0;
        // le geste : la pioche se lève, tombe, et mord le sol
        const leve = c > 0.45 ? lisse((1 - c) / 0.55) * 0.9 : c > 0 ? mix(-1.25, 0.9, lisse(Math.max(0, (c - 0.25) / 0.2))) : 0, bx = j.x - s * (0.62 + (c && leve < 0 ? 0.12 : 0)) * (haut / 2.4), by = zy + haut * 0.34 + saut;
        if (c > 0 && c < 0.28 && !j.frappe) { j.frappe = true; etinceler(9, bx - s * 0.7, zy + 0.1, [1, 0.8, 0.4], 2.4, z + 0.6); for (let i = 0; i < 5; i++) eclat(bx - s * 0.7, zy + 0.1, z + 0.5, 0.06, PIERRE, 0.5); }
        debout(j.fig, j.x + (j.entre && !calme ? s * j.entre * 3 : 0), haut, { g: s, lacet: -s * 0.32, saut, ecrase: j.choc ? -Math.sin(j.choc / 0.35 * Math.PI) * 0.16 : 0, roulis: c ? s * -leve * 0.08 : 0 });
        const e = haut / 2.45, rep = -s * -0.35; objets.push({ maille: petit("pioche" + j.couleur, (m) => pioche(m, j.couleur)), M: placer(bx + (elan ? elan * (s > 0 ? 0.9 : 0.1) : 0), by + Math.abs(Math.sin(etat.pas + s)) * 0.05 * elan, z + 0.55, { rz: s * leve + rep * (c ? 0 : 1), ry: s * 0.35, e }), sansOmbre: true });
        etat.ancres[qui] = [j.x, sol - 0.36, 0.3]; etat.ancres["tete-" + qui] = [j.x, zy + haut, z];
      }
      if (figs.nain) {
        etat.joieNain = Math.max(0, (etat.joieNain || 0) - dt); const parle = etat.parle > temps, h = haut * 0.8, saut = etat.joieNain > 0 && !calme ? Math.abs(Math.sin(etat.joieNain * 7)) * 0.28 : 0;
        debout(figs.nain, cam.x, h, { g: 0.7, lacet: Math.sin(temps * 0.8) * 0.1, saut, ecrase: parle ? Math.abs(Math.sin(temps * 11)) * 0.03 : 0 }); etat.ancres.nain = [cam.x, zy + h, z];
      }

      for (const v of vols) {
        v.t += dt; if (v.t < 0) continue;
        const j = joueurs[v.qui], k = calme ? 1 : Math.min(1, v.t / v.d), w = lisse(k);
        if (v.roc) objets.push({ maille: petit("roc", (m) => caillou(m, 0.26, 2, CAILLOU)), M: placer(j.x, mix(N.toit + 0.2, j.y + j.h + 0.1, k * k), z, { rx: v.t * 4 }) });
        else objets.push({ maille: petit("gemme" + v.c, (m) => gemme(m, 0.19, v.c, 0)), teinte: GEMME, M: placer(mix(v.x0, j.x, w), mix(v.y0, j.y + j.h * 0.45, w), 0.9 + Math.sin(k * Math.PI) * 1.2 - w * 0.9, { ry: v.t * 6, rx: v.t * 4, e: 1 - w * 0.3 }), sansOmbre: true });
        if (k >= 1) { v.fait = true; v.fin(); }
      }
      for (let i = vols.length - 1; i >= 0; i--) if (vols[i].fait) vols.splice(i, 1);
      for (let i = morceaux.length - 1; i >= 0; i--) { const p = morceaux[i]; p.t += dt; if (p.t > p.d) { morceaux.splice(i, 1); continue; } p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; objets.push({ maille: petit("eclat" + p.g + p.c, (m) => caillou(m, 1, p.g, p.c)), M: placer(p.x, p.y, p.z, { rx: p.wx * p.t, e: p.e * Math.min(1, (p.d - p.t) * 5) }), sansOmbre: true }); }
      for (let i = etincelles.length - 1; i >= 0; i--) { const p = etincelles[i]; p.t += dt; if (p.t > p.d) { etincelles.splice(i, 1); continue; } p.vy -= 4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.d; ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r, c: p.c.map((v) => v * k), a: 0, dur: 0.6 }); }

      lampes.sort((p, q) => Math.abs(p.x - cam.x) - Math.abs(q.x - cam.x));
      for (const ff of new Set(figurines.map((x) => x.modele))) ff.modeler(temps * 1000);
      VP = m3.dessiner({ cam, amb, objets, images: [], figurines, ronds, lampes });
      return { objets: objets.length, triangles: Math.round(objets.reduce((s, o) => s + (o.nb ?? o.maille.nb) / 3, 0) + figurines.reduce((s, x) => s + x.modele.nb / 3, 0)) };
    }
    /** Où tombe une ancre (toi, adv, nain, tete-toi, tete-adv) sur la page, en pixels. */
    const ancre = (nom) => { const a = etat.ancres && etat.ancres[nom]; if (!a || !VP) return null; const [x, y] = projeter(VP, ...a); return [x * L, y * H]; };
    const marquer = (i, quoi) => { const d = batir(etat.niveau).dalles[i]; d.etat = quoi; };
    return { m3, taille, planifier, rendre, exploser, verser, plomber, piocher, avancer, aller, allumer: (v) => (etat.etincelle = v), personnage, installer, humeur, parler, feter, ancre, marquer, etat, cam };
  }
  window.Mine = { creer, NIVEAUX };
})();

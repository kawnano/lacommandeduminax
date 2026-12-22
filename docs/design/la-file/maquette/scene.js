// La file, son univers : le grand huit d'un parc, au coucher du soleil. La file, c'est le train arrêté en haut de la descente :
// le 1 dans le wagon de tête, en bas, le 100 tout en haut. Au départ, le train plonge, fait la boucle, et les nuls s'envolent.
"use strict";
(function () {
  const { mul, translation, echelle, tourX, tourY, tourZ, suite, appliquer, ecrire, arrondi } = PleinJour;
  const { Maille } = Briques;
  const TAILLES = { nain: 0.94, gobelin: 0.88, chat: 0.86, parrain: 0.94, randonneur: 0.9, coureur: 0.86, gorille: 0.96, ours: 0.94, durag: 0.92, controleur: 1 };
  const GAP = 1.95, C_WAGON = ["#f2435a", "#ffb01f", "#19a8a0", "#7a55d8", "#ff7a3d", "#2f86e0", "#e84f9c", "#58b84a", "#d9392c"];
  const TEXTE = '800 $ "Baloo 2", sans-serif', TITRE = '400 $ "Bungee", "Baloo 2", sans-serif';
  const doux = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v));
  const alea = (g) => () => { g |= 0; g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const AMB = { soleil: [-0.72, 0.42, 0.62], cSoleil: [2.7, 1.72, 1.12], ciel: [0.5, 0.46, 0.86], sol: [0.6, 0.36, 0.42], brume: [0.88, 0.36, 0.36], densite: 0.007, haut: [0.09, 0.07, 0.42], bas: [1.0, 0.40, 0.25], montee: 1.7 };
  const v3 = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], norme: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, croix: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sca: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mel: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t) };

  // --- La voie : une suite de points avec leur direction et leur « haut » ---
  const BAS = [0, 2.4, 0], PENTE = [0, -0.77, 0.638], BOUCLE = { x: 18, y: 6.4, r: 5.6, z0: 9.6, z1: 7 };
  function voie() {
    const av = [], ap = [], pts = [];
    for (let i = 0; i <= 10; i++) av.push(v3.add(BAS, PENTE, -20 + i * 2)); av.push([0, 1.15, 1.9], [0.5, 0.8, 4.6], [3.4, 0.8, 8.0], [8, 0.8, 9.6], [13, 0.8, 9.6], [BOUCLE.x, 0.8, BOUCLE.z0]);
    ap.push([BOUCLE.x, 0.8, BOUCLE.z1], [23, 0.8, 6.8], [29, 1.4, 4.6], [33, 3.4, -1], [32, 6.4, -8], [26, 5, -14], [18, 3.4, -19], [9, 6.4, -23], [2, 13.5, -24], [0, 18.0, -20.5], [0, 19.2, -16.6]);
    const cr = (a, b, c, d, t) => a.map((_, i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t));
    const courbe = (P, debut, fin) => { const Q = [debut, ...P, fin]; for (let k = 1; k < Q.length - 2; k++) { const n = Math.max(4, Math.round(Math.hypot(...v3.add(Q[k + 1], Q[k], -1)) / 0.4)); for (let i = 0; i < n; i++) pts.push({ p: cr(Q[k - 1], Q[k], Q[k + 1], Q[k + 2], i / n) }); } };
    courbe(av, [0, 19.2, -16.6], [23, 0.8, BOUCLE.z0]);
    for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2; pts.push({ p: [BOUCLE.x + Math.sin(a) * BOUCLE.r, BOUCLE.y - Math.cos(a) * BOUCLE.r, BOUCLE.z0 + (BOUCLE.z1 - BOUCLE.z0) * (i / 90)], h: [-Math.sin(a), Math.cos(a), 0] }); }
    courbe([...ap, av[0]], [13, 0.8, BOUCLE.z1], av[1]);
    const n = pts.length; let s = 0;
    pts.forEach((q, i) => { const a = pts[(i + n - 1) % n].p, b = pts[(i + 1) % n].p; q.t = v3.norme(v3.add(b, a, -1)); q.s = s; s += Math.hypot(...v3.add(b, q.p, -1)); });
    pts.forEach((q) => { let h = q.h || [0, 1, 0]; q.r = v3.norme(v3.croix(h, q.t)); q.h = v3.croix(q.t, q.r); });
    return { pts, long: s, a(s) { s = ((s % this.long) + this.long) % this.long; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pts[m].s <= s) lo = m; else hi = m - 1; } const A = pts[lo], B = pts[(lo + 1) % n], fin = lo === n - 1 ? this.long : B.s, u = (s - A.s) / (fin - A.s || 1); return { p: v3.mel(A.p, B.p, u), t: v3.norme(v3.mel(A.t, B.t, u)), h: v3.norme(v3.mel(A.h, B.h, u)) }; } };
  }
  const V = voie(), S_BAS = V.pts.reduce((m, q) => (Math.hypot(...v3.add(q.p, BAS, -1)) < Math.hypot(...v3.add(m.p, BAS, -1)) ? q : m)).s;
  const S_BOUCLE = V.pts.find((q) => Math.abs(q.p[0] - BOUCLE.x) < 0.3 && q.p[1] > BOUCLE.y + BOUCLE.r - 0.1).s, S_SORTIE = S_BOUCLE + Math.PI * BOUCLE.r + 6;

  function rails() {
    const m = new Maille(), P = V.pts, n = P.length, pas = [], ecart = (q, x, y) => v3.add(v3.add(q.p, q.r, x), q.h, y);
    for (let i = 0; i <= n; i += 1) pas.push(P[i % n]);
    m.peindre("#fff3e0", { brille: 0.55 }); for (const x of [-0.5, 0.5]) m.tube(pas.map((q) => ecart(q, x, 0)), 0.085, 7);
    m.peindre("#e8384f", { brille: 0.45 }).tube(pas.map((q) => ecart(q, 0, -0.52)), 0.2, 8);
    for (let i = 0; i < n; i += 3) { const q = P[i]; m.tube([ecart(q, -0.5, 0), ecart(q, 0, -0.42), ecart(q, 0.5, 0)], 0.06, 5); }
    // Les piliers
    for (let i = 0; i < n; i += 9) { const q = P[i], b = ecart(q, 0, -0.6); if (q.h[1] < 0.45 || b[1] < 0.6) continue; m.peindre("#fff3e0", { brille: 0.3 }).tube([[b[0] - 0.02, -1.4, b[2]], b], 0.13, 7); if (b[1] > 4) for (let y = 1.5; y < b[1] - 1.5; y += 4.2) m.peindre("#19a8a0", { brille: 0.4 }).tour(b[0], y, b[2], [[0.13, 0], [0.24, 0.05], [0.24, 0.3], [0.13, 0.35]], 10); }
    // La tour de la boucle
    for (const s of [-1, 1]) m.peindre("#fff3e0", { brille: 0.3 }).tube([[BOUCLE.x + s * 7.2, -1.4, 8.3], [BOUCLE.x + s * 1.2, BOUCLE.y + BOUCLE.r + 0.7, 8.3]], 0.16, 7);
    m.peindre("#19a8a0", { brille: 0.4 }).boite(BOUCLE.x, BOUCLE.y + BOUCLE.r + 0.8, 8.3, 1.4, 0.14, 1.5, 0.06, "");
    return m;
  }
  function parc() {
    const m = new Maille(), r = alea(12);
    m.peindre("#4f9a5b", { brille: 0.02 }).boite(6, -1.9, -40, 130, 0.4, 72, 0, "y-");
    m.peindre("#e9b98c", { brille: 0.02 }).boite(6, -1.46, 9, 44, 0.06, 5.2, 0, "y-").boite(-9, -1.46, -20, 2.4, 0.055, 26, 0, "y-");
    const chapiteau = (x, z, e, c) => { const n = 14, R = 3.1 * e, h0 = 2.2 * e, h1 = 5.2 * e; m.peindre(c); m.nappe((u, v) => { const a = u * Math.PI * 2; return [x + Math.cos(a) * R, -1.5 + v * h0, z + Math.sin(a) * R]; }, 56, 1, (u) => (Math.floor(u * n + 0.001) % 2 ? "#fff6e8" : c)); m.nappe((u, v) => { const a = u * Math.PI * 2, q = R * 1.12 * Math.pow(1 - v, 1.25); return [x + Math.cos(a) * q, -1.5 + h0 + v * (h1 - h0), z + Math.sin(a) * q]; }, 56, 7, (u) => (Math.floor(u * n + 0.001) % 2 ? "#fff6e8" : c)); m.peindre("#ffcf4a", { brille: 0.7 }).boule(x, -1.5 + h1 + 0.2 * e, z, 0.25 * e); m.peindre("#ff4f5e").boite(x + 0.5 * e, -1.5 + h1 + 0.9 * e, z, 0.5 * e, 0.22 * e, 0.03, 0, "").peindre("#fff3e0").boite(x, -1.5 + h1 + 0.6 * e, z, 0.04, 0.6 * e, 0.04, 0, ""); };
    [[-7, -7, 1.15, "#e8384f"], [-14, -13, 1.5, "#2f86e0"], [7.5, -8, 1.2, "#7a55d8"], [13, -13, 1.4, "#ff8a2a"], [27, -5, 1.2, "#e84f9c"], [-22, -24, 1.7, "#19a8a0"], [24, -26, 1.7, "#e8384f"], [38, -18, 1.6, "#2f86e0"], [-9, 4.6, 0.8, "#ff8a2a"], [10.8, 3.0, 0.85, "#19a8a0"]].forEach((a) => chapiteau(...a));
    // Arbres en boule, stands
    for (let i = 0; i < 46; i++) { const x = -50 + r() * 110, z = -14 - r() * 60, e = 0.8 + r() * 0.9; if (Math.abs(x) < 3 && z > -26) continue; m.peindre("#8a5a3a").tour(x, -1.5, z, [[0.22 * e, 0], [0.18 * e, 1.5 * e]], 7); const c = ["#3f8f58", "#5aa860", "#2f7f63", "#e98a4a"][(r() * 4) | 0]; m.peindre(c, { brille: 0.05 }).boule(x, 0.9 * e, z, 1.3 * e, 1.4 * e, 1.3 * e, 10); }
    // Les guirlandes d'ampoules
    const guirlande = (a, b, n, creux) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n; P.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - creux * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]); } m.peindre("#5b3a55").tube(P, 0.025, 4); P.forEach((q, i) => i % 2 && m.peindre(["#ffe08a", "#ff9aa8", "#9fe8df"][i % 3], { braise: 1 }).boule(q[0], q[1] - 0.12, q[2], 0.11, 0.13, 0.11, 7)); };
    const mat = (x, z, h) => m.peindre("#fff3e0", { brille: 0.4 }).tube([[x, -1.5, z], [x, h, z]], 0.07, 6);
    [[-9, 6.6, 3.6], [-3.4, 4.2, 4.2], [5.2, 4.4, 4.2], [11.5, 5.4, 3.4]].forEach(([x, z, h]) => mat(x, z, h)); guirlande([-9, 3.6, 6.6], [-3.4, 4.2, 4.2], 16, 0.9); guirlande([5.2, 4.2, 4.4], [11.5, 3.4, 5.4], 18, 0.9);
    // Le quai du contrôleur, au pied de la descente
    m.peindre("#c9854f", { brille: 0.15 }).boite(3.6, -1.0, 1.6, 1.7, 0.5, 1.3, 0.05, ""); for (let i = 0; i < 6; i++) m.peindre(i % 2 ? "#fff3e0" : "#e8384f", { brille: 0.3 }).boite(2.18 + i * 0.57, -0.7, 2.92, 0.285, 0.2, 0.05, 0, "z-");
    return m;
  }
  /** La grande roue : la jante et ses nacelles, au loin. */
  function roue() { const m = new Maille(), N = 14, cercle = (R, z) => Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R, z]; }); for (const z of [-0.5, 0.5]) { m.peindre("#fff3e0", { brille: 0.3 }).tube(cercle(7, z), 0.13, 6); m.tube(cercle(5.4, z), 0.07, 5); } for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const z of [-0.5, 0.5]) m.peindre("#ff9aa8").tube([[0, 0, z], [c * 7, s * 7, z]], 0.06, 5); m.peindre("#ffe08a", { braise: 0.9 }).boule(c * 7, s * 7, 0.66, 0.2, 0.2, 0.2, 7); } m.peindre("#ffcf4a", { brille: 0.7 }).boule(0, 0, 0.5, 0.7, 0.7, 0.5, 12); return m; }
  const nacelle = (c) => { const m = new Maille(); m.peindre(c, { brille: 0.4 }).tour(0, -1.5, 0, [[0, 0], [0.7, 0.05], [0.85, 0.5], [0.8, 0.55], [0.75, 0.2]], 14); m.peindre("#fff3e0").tour(0, -0.4, 0, [[0.95, 0], [0, 0.5]], 14); m.tube([[0, -1, 0], [0, 0, 0]], 0.05, 5); return m; };
  function wagon(c, tete) {
    const m = new Maille(), F = Briques.nuance(c, 0.72), O = "#ffcf4a";
    m.peindre(c, { brille: 0.6 }).boite(0, 0.42, 0.7, 0.86, 0.42, 0.2, 0.18, "").boite(0, 0.5, -0.74, 0.86, 0.62, 0.14, 0.12, ""); for (const s of [-1, 1]) m.boite(s * 0.78, 0.36, 0, 0.12, 0.36, 0.78, 0.1, "");
    m.peindre(F, { brille: 0.3 }).boite(0, 0.04, 0, 0.8, 0.08, 0.76, 0.04, "").peindre("#3a2440", { brille: 0.1 }).boite(0, 0.12, 0, 0.68, 0.06, 0.66, 0, "");
    m.peindre(O, { brille: 0.8 }).tube([[-0.8, 0.86, 0.72], [0.8, 0.86, 0.72]], 0.055, 7); for (const s of [-1, 1]) m.tube([[s * 0.8, 0.74, 0.7], [s * 0.8, 0.74, -0.7]], 0.05, 7);
    m.peindre("#3a3145", { brille: 0.7 }); for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) m.poser(s * 0.62, -0.14, z, { rz: Math.PI / 2 }, () => m.tour(0, -0.08, 0, [[0, 0], [0.17, 0], [0.17, 0.16], [0, 0.16]], 12));
    if (tete) { for (const s of [-1, 1]) m.peindre("#fff2b8", { braise: 0.9 }).boule(s * 0.58, 0.32, 0.9, 0.15, 0.15, 0.08, 12); m.peindre(O, { brille: 0.8 }).tour(0, 0.0, 0.92, [[0, 0], [0.42, 0.02], [0.3, 0.1], [0, 0.12]], 14); }
    return m;
  }
  /** Le jeu de force : une échelle de 1 à 100, un palet, une cloche. Il montre où tombe un ticket. */
  function maillet() {
    const m = new Maille(), O = "#ffcf4a";
    m.peindre("#e8384f", { brille: 0.4 }).boite(0, 3.7, 0, 0.62, 3.9, 0.16, 0.1, ""); m.peindre("#3a2a55", { brille: 0.2 }).boite(0, 3.65, 0.15, 0.15, 3.55, 0.04, 0, "z-");
    m.nappe((u, v) => [(-0.5 + u) * 0.26 - 0.33, 0.1 + v * 7.1, 0.175], 1, 24, (u, v) => (v < 0.5 ? Briques.melange("#33b56a", "#ffcf4a", v * 2) : Briques.melange("#ffcf4a", "#f2435a", v * 2 - 1)));
    for (let i = 0; i <= 20; i++) m.peindre("#fff6e8", { brille: 0.3 }).boite(0.36, 0.12 + i * 0.353, 0.18, i % 5 ? 0.09 : 0.17, 0.022, 0.02, 0, "z-");
    m.peindre(O, { brille: 0.9 }).tour(0, 7.72, 0, [[0.72, 0], [0.62, 0.12], [0.5, 0.5], [0.2, 0.72], [0, 0.76]], 20).boule(0, 7.72, 0, 0.16); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) m.peindre("#ffe08a", { braise: 0.9 }).boule(s * 0.62, 0.2 + i * 0.64, 0.12, 0.075, 0.075, 0.06, 7);
    m.peindre("#7a55d8", { brille: 0.4 }).boite(0, -0.5, 0.5, 1.5, 0.3, 1.0, 0.1, "").peindre(O, { brille: 0.6 }).tour(0.95, -0.2, 0.85, [[0.42, 0], [0.42, 0.14], [0.36, 0.2], [0, 0.2]], 18);
    return m;
  }
  function palet() { const m = new Maille(); m.peindre("#ffffff", { brille: 0.8 }).boite(0, 0, 0, 0.3, 0.13, 0.13, 0.08, "").peindre("#ffcf4a", { brille: 0.9 }).boite(0, 0, 0.1, 0.36, 0.05, 0.08, 0.03, ""); return m; }
  const planche = (l, h, c, bord) => { const m = new Maille(); m.peindre(bord, { brille: 0.5 }).boite(0, 0, 0, l / 2 + 0.08, h / 2 + 0.08, 0.07, 0.07, ""); m.peindre(c, { brille: 0.2 }).boite(0, 0, 0.05, l / 2, h / 2, 0.05, 0.04, "z-"); return m; };
  const ticket = () => { const m = planche(1.02, 0.6, "#ffe9a8", "#c9762a"); m.peindre("#fffaf0", { brille: 0.2 }).boite(0, 0, -0.05, 0.51, 0.3, 0.05, 0.04, "z+"); return m; };
  const bras = () => { const m = new Maille(); m.peindre("#ffcf4a", { brille: 0.7 }).boite(0, 0, 0, 0.5, 0.5, 0.5, 0, ""); return m; };
  function ballons() { const m = new Maille(), C = ["#f2435a", "#ffb01f", "#2f86e0"]; [[-0.5, 2.0, 0], [0.5, 2.1, 0.1], [0, 2.6, -0.1]].forEach(([x, y, z], i) => { m.peindre(C[i], { brille: 0.9 }).boule(x, y, z, 0.52, 0.62, 0.52, 16).tour(x, y - 0.72, z, [[0.09, 0], [0.03, 0.12]], 8); m.peindre("#fff3e0").tube([[x, y - 0.7, z], [0, 0, 0]], 0.014, 4); }); return m; }
  const nuage = (g) => { const m = new Maille(), r = alea(g); m.peindre("#ffe3d6", { brille: 0.05, braise: 0.05 }); const n = 7; for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, e = 0.7 + r() * 0.7 + (0.5 - Math.abs(u)) * 1.2; m.boule(u * 6.4, e * 0.3 + r() * 0.3, (r() - 0.5) * 1.4, e * 1.2, e * 0.75, e, 14); } return m; };

  function creer(toile) {
    const r = PleinJour.creer(toile); if (!r) return null;
    const M = { rails: r.mailler(rails()), parc: r.mailler(parc()), roue: r.mailler(roue()), nacelles: ["#f2435a", "#ffb01f", "#19a8a0", "#7a55d8"].map((c) => r.mailler(nacelle(c))), wagons: C_WAGON.map((c, i) => r.mailler(wagon(c, i === 0))), maillet: r.mailler(maillet()), palet: r.mailler(palet()), rep: r.mailler(planche(3.5, 1.12, "#fff8ea", "#ffcf4a")), repMoi: r.mailler(planche(3.5, 1.12, "#fff8ea", "#f2435a")), ticket: r.mailler(ticket()), bout: r.mailler(planche(5.5, 0.86, "#3a2a55", "#ffcf4a")), boutF: r.mailler(planche(3.3, 1.2, "#3a2a55", "#ffcf4a")), bras: r.mailler(bras()), ballons: r.mailler(ballons()), nuages: [5, 6, 7].map((g) => r.mailler(nuage(g))) };
    const NUAGES = [[-15, 21, -46, 2.0, 0], [16, 27, -52, 2.4, 1], [2, 34, -60, 2.6, 2], [-28, 32, -64, 3, 1], [34, 18, -56, 2.2, 0], [-8, 13, -40, 1.3, 2], [24, 38, -66, 2.4, 0]];
    const pBouts = [r.panneau(1100, 172), r.panneau(1100, 172)], pBoutsF = [r.panneau(792, 288), r.panneau(792, 288)], pDos = r.panneau(204, 120), pNul = r.panneau(360, 200), pTicket = {}, pRep = {}, modeles = {};
    const S = { t: 0, l: 1, h: 1, finesse: 1, calme: false, moi: null, ordre: [], gens: {}, confettis: [], colle: 0, avance: 0, vitesse: 0, roule: false, palet: 0, paletV: 0, paletBut: 0, mode: "train", signes: 0, controleur: 0, vue: null, plein: true };
    let but = null;

    function peindreFixes() {
      const g = pDos.g; ecrire(g, "?", { x: 0, y: 0, l: 204, h: 120, police: TITRE, max: 104, couleur: "#c9762a" }); pDos.maj();
      const n = pNul.g; n.clearRect(0, 0, 360, 200); n.save(); n.translate(180, 100); n.rotate(-0.12); n.lineWidth = 13; n.strokeStyle = "#d3202f"; n.beginPath(); n.roundRect(-160, -70, 320, 140, 26); n.stroke(); n.fillStyle = "rgba(255,248,234,.92)"; n.fill(); n.stroke(); ecrire(n, "NUL", { x: -150, y: -68, l: 300, h: 144, police: TITRE, max: 118, couleur: "#d3202f" }); n.restore(); pNul.maj();
    }
    /** Les deux bouts : le 1 en bas, le 100 en haut. */
    function ecrireBouts(bas, haut) {
      [[bas, "1"], [haut, "100"]].forEach(([t, n], i) => {
        for (const [p, l, h, k] of [[pBouts[i], 1100, 172, 210], [pBoutsF[i], 792, 288, 230]]) { const g = p.g; g.clearRect(0, 0, l, h); arrondi(g, 14, h / 2 - 62, k - 20, 124, 62, i ? "#f2435a" : "#33b56a"); ecrire(g, n, { x: 26, y: h / 2 - 62, l: k - 44, h: 128, police: TITRE, max: 78, couleur: "#fffaf0" }); ecrire(g, t, { x: k + 14, y: 8, l: l - k - 34, h: h - 16, police: TEXTE, max: 104, min: 40, couleur: "#fff3e0", aligne: "left" }); p.maj(); }
      });
    }
    function ecrireReponse(id, t) { const p = pRep[id] || (pRep[id] = r.panneau(910, 292)); p.g.clearRect(0, 0, 910, 292); ecrire(p.g, t, { x: 26, y: 12, l: 858, h: 272, police: TEXTE, max: 150, min: 52, couleur: "#3a2440", interligne: 0.94 }); p.maj(); }
    function ecrireTicket(id, n) { const p = pTicket[id] || (pTicket[id] = r.panneau(204, 120)); p.g.clearRect(0, 0, 204, 120); ecrire(p.g, String(n), { x: 0, y: 0, l: 204, h: 124, police: TITRE, max: 100, couleur: "#3a2440" }); p.maj(); }

    function installer(ids) { S.gens = {}; S.ordre = [...ids]; ids.forEach((id, i) => { S.gens[id] = { id, place: i, de: i, u: 1, tourne: 0, tourneBut: 0, nul: 0, nulBut: 0, vole: null, phase: i * 1.3, ecrase: 0, pret: false }; }); S.colle = 0; S.avance = 0; S.vitesse = 0; S.roule = false; }
    /** Le nouvel ordre : ceux qui changent de wagon sautent de l'un à l'autre. */
    function ranger(file) { S.ordre = [...file]; file.forEach((id, i) => { const g = S.gens[id]; if (g.place !== i) { g.de = g.u >= 1 ? g.place : g.de + (g.place - g.de) * g.u; g.place = i; g.u = 0; } }); }
    const sSlot = (i) => S_BAS - 0.9 - i * GAP + S.avance;
    /** La matrice d'un wagon : de niveau à l'arrêt (on lit les visages), collé à la voie quand il roule. */
    function matWagon(i) {
      const q = V.a(sSlot(i)), k = S.colle, h = v3.norme(v3.mel([0, 1, 0.12], q.h, k)); let t = v3.norme(v3.mel([0, -0.12, 1], q.t, k)); const d = v3.sca(t, h); t = v3.norme(v3.add(t, h, -d)); const x = v3.croix(h, t), o = v3.add(q.p, h, 0.3 + (1 - k) * 0.42);
      return new Float32Array([...x, 0, ...h, 0, ...t, 0, ...o, 1]);
    }
    function confettis(x, y, z, n = 90) { if (S.calme) return; const C = [[1, 0.55, 0.02], [0.9, 0.06, 0.1], [1, 0.9, 0.75], [0.03, 0.4, 0.4], [0.25, 0.1, 0.7]]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = 2 + Math.random() * 6; S.confettis.push({ x, y, z, vx: Math.cos(a) * f * 0.8, vy: 3 + Math.random() * 7, vz: Math.sin(a) * f * 0.5, a: Math.random() * 6, b: Math.random() * 6, va: (Math.random() - 0.5) * 12, vb: (Math.random() - 0.5) * 12, e: 0.13 + Math.random() * 0.1, c: C[i % 5], vie: 2.4 + Math.random() * 1.6 }); } if (S.confettis.length > 400) S.confettis.splice(0, S.confettis.length - 400); }
    /** Des boulons qui sautent de la voie. */
    function boulons(n) { const q = V.a(sSlot(0) + 1.4).p; for (let i = 0; i < n; i++) S.confettis.push({ x: q[0] + (Math.random() - 0.5), y: q[1], z: q[2] + 0.4, vx: (Math.random() - 0.5) * 5, vy: 6 + Math.random() * 4, vz: 2, a: 0, b: 0, va: 9, vb: 14, e: 0.42, c: [0.45, 0.48, 0.55], vie: 2 }); }
    function eject(id) { const g = S.gens[id], i = g.place, T = matWagon(i), v = V.a(sSlot(i)).t; g.vole = { p: appliquer(T, [0, 0.3, 0]), v: [v[0] * 3 + (Math.random() - 0.5) * 3, 2.5, 2.4 + Math.random()], r: Math.PI, vr: 7, t: 0 }; }

    function viser(v, sec) { but = v; if (sec || !S.vue) S.vue = JSON.parse(JSON.stringify(v)); }
    function suivre(dt) { const a = S.vue, b = but, k = 1 - Math.exp(-dt * (b.vite || 3.2)); for (const c of ["lacet", "pente", "demiL", "demiH", "fov"]) a[c] += (b[c] - a[c]) * k; for (let i = 0; i < 3; i++) a.cible[i] += (b.cible[i] - a.cible[i]) * k; for (let i = 0; i < 4; i++) a.marges[i] += (b.marges[i] - a.marges[i]) * k; }
    function avancer(dt) {
      S.t += dt; suivre(dt);
      if (S.roule) { const h = V.a(sSlot(1)).p[1]; S.vitesse = doux(S.vitesse, Math.sqrt(Math.max(30, 2 * 11 * (17 - h))), dt, 1.9); S.avance += S.vitesse * dt; S.colle = Math.min(1, S.colle + dt * 1.6); }
      S.paletV += (-(S.palet - S.paletBut) * 70 - S.paletV * 9) * dt; S.palet += S.paletV * dt; if (S.palet < 0) { S.palet = 0; S.paletV *= -0.3; }
      for (const g of Object.values(S.gens)) { if (g.u < 1) { g.u = Math.min(1, g.u + dt * 2.9); if (g.u >= 1) g.ecrase = -0.22; } g.ecrase = doux(g.ecrase, 0, dt, 8); g.tourne = doux(g.tourne, g.tourneBut, dt, 9); g.nul = doux(g.nul, g.nulBut, dt, 14); if (g.vole) { const q = g.vole; q.t += dt; const port = q.t > 0.75; q.v[1] += (port ? (1.5 - q.v[1]) * 4 : -13) * dt; q.v[0] *= 1 - dt * 0.8; q.v[2] *= 1 - dt * 0.8; for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt; q.r = port ? doux(q.r % 6.283, Math.sin(S.t * 2 + g.phase) * 0.18, dt, 5) : q.r + q.vr * dt; } }
      for (const c of S.confettis) { c.vy -= 9 * dt; c.vx *= 1 - dt * 1.2; c.vz *= 1 - dt * 1.2; c.vy *= 1 - dt * 0.9; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.va * dt; c.b += c.vb * dt; c.vie -= dt; } S.confettis = S.confettis.filter((c) => c.vie > 0);
    }

    const fig = (id, o) => ({ modele: modeles[id], prop: Figurines.PROPORTIONS[id], x: 0, y: 0, z: 0, lacet: 0, taille: TAILLES[id] || 0.9, ...o });
    const FORCE = [-15, 0, 9]; // où est le jeu de force
    function dessiner() {
      const o = [], f = [], p = [], vent = S.calme ? 0 : 1, n = S.ordre.length;
      o.push({ maille: M.parc }, { maille: M.rails }); const R = suite(translation(-13.5, 10.2, -30), echelle(1.25), tourZ(S.t * 0.06 * vent)); o.push({ maille: M.roue, M: R, sansOmbre: true }); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, q = appliquer(R, [Math.cos(a) * 7, Math.sin(a) * 7, 0]); o.push({ maille: M.nacelles[i % 4], M: suite(translation(...q), echelle(1.2)), sansOmbre: true }); }
      NUAGES.forEach(([x, y, z, e, i], k) => o.push({ maille: M.nuages[i], sansOmbre: true, M: suite(translation(x + Math.sin(S.t * 0.04 + k) * 1.5 * vent, y, z), echelle(e * 1.3, e, e)) }));
      if (S.mode === "force" || S.mode === "seul") {
        o.push({ maille: M.maillet, M: translation(...FORCE) }, { maille: M.palet, M: translation(FORCE[0], 0.25 + S.palet * 6.95, FORCE[2] + 0.28) });
        if (S.mode === "force") [0, 1].forEach((i) => { const T = translation(FORCE[0] + 2.75, i ? 6.7 : 1.35, FORCE[2] + 0.1); o.push({ maille: M.boutF, M: T }, { maille: M.bras, M: suite(translation(FORCE[0] + 0.85, i ? 6.7 : 1.35, FORCE[2]), echelle(0.8, 0.12, 0.08)) }); p.push({ p: pBoutsF[i], M: suite(T, translation(0, 0, 0.112), echelle(3.3, 1.2, 1)) }); });
        if (S.moi && modeles[S.moi]) f.push(fig(S.moi, { x: FORCE[0] - 2.15, y: -1.4, z: FORCE[2] + 1.3, lacet: 0.35 + Math.sin(S.t * 0.7) * 0.12, regard: S.palet > 0.05 ? 0.25 : 0, taille: 1.35, ecrase: Math.sin(S.t * 2.2) * 0.012 + (S.palet > 0.1 ? 0.02 : 0) }));
      }
      if (S.mode === "train") {
        for (let i = 0; i < n; i++) o.push({ maille: M.wagons[i % M.wagons.length], M: matWagon(i) });
        for (const id of S.ordre) {
          const g = S.gens[id], u = g.u < 1 ? (g.u < 0.5 ? 2 * g.u * g.u : 1 - 2 * (1 - g.u) * (1 - g.u)) : 1; let T = matWagon(g.place), saut = 0;
          if (g.u < 1) { const A = matWagon(g.de), a = appliquer(A, [0, 0, 0]), b = appliquer(T, [0, 0, 0]); saut = Math.sin(u * Math.PI); T = mul(translation(...v3.add(v3.mel(a, b, u), b, -1)), T); T = mul(translation(-saut * (id === S.moi ? 1.25 : 0.3), saut * 0.5, saut * (id === S.moi ? 1.5 : 0.4)), T); }
          if (g.vole) { const q = g.vole; f.push(fig(id, { parent: suite(translation(...q.p), tourZ(q.r)), y: -0.7, taille: TAILLES[id] })); if (q.t > 0.6) o.push({ maille: M.ballons, M: suite(translation(q.p[0], q.p[1] + 1.35, q.p[2]), tourZ(Math.sin(S.t * 2 + g.phase) * 0.1), echelle(Math.min(1, (q.t - 0.6) * 3))) }); }
          else { const crie = S.roule ? Math.sin(S.t * 24 + g.phase) * 0.05 : 0; f.push(fig(id, { parent: T, y: 0.06, z: -0.1, lacet: (S.roule ? 0 : Math.sin(S.t * 0.6 + g.phase) * 0.18) + crie, tangage: S.roule ? -0.16 : 0, roulis: crie, ecrase: g.ecrase + saut * 0.1 + Math.sin(S.t * 2.6 + g.phase) * 0.008, taille: (TAILLES[id] || 0.9) * 0.98, regard: S.roule ? crie * 3 : 0 })); }
          // Son ticket, au bout d'un bras : il se retourne à l'appel
          if (!g.vole && S.signes > 0.01) { const a = g.tourne * Math.PI, A = suite(T, translation(-1.0, 0.5, 0.45), echelle(S.signes, S.signes, S.signes)), K = suite(A, translation(-0.5, 0, 0.1), tourY(a)); o.push({ maille: M.bras, M: suite(A, translation(0.2, 0, 0), echelle(0.5, 0.1, 0.08)) }, { maille: M.ticket, M: K }); if (a < Math.PI / 2) p.push({ p: pDos, M: suite(K, translation(0, 0, 0.115), echelle(1.02, 0.6, 1)) }); else if (pTicket[id]) p.push({ p: pTicket[id], M: suite(K, tourY(Math.PI), translation(0, 0, 0.12), echelle(1.02, 0.6, 1)) }); }
          // Sa réponse, sur une planche à côté
          if (S.signes > 0.01 && pRep[id]) { const K = suite(T, translation(1.05, 0.98, 0.2), echelle(S.signes, S.signes, S.signes)); o.push({ maille: M.bras, M: suite(K, translation(0.05, -0.1, -0.05), echelle(0.7, 0.1, 0.08)) }); const Q = suite(K, translation(1.95, 0, 0)); o.push({ maille: id === S.moi ? M.repMoi : M.rep, M: Q }); p.push({ p: pRep[id], M: suite(Q, translation(0, 0, 0.112), echelle(3.5, 1.12, 1)) }); if (g.nul > 0.02) p.push({ p: pNul, M: suite(Q, translation(1.05, -0.42, 0.3), echelle(1.5 * (2.2 - 1.2 * Math.min(1, g.nul)), 0.83 * (2.2 - 1.2 * Math.min(1, g.nul)), 1)), opacite: Math.min(1, g.nul * 1.4) }); }
        }
        // Les deux bouts : sous le premier wagon, et au-dessus du dernier
        if (S.signes > 0.01) [0, 1].forEach((i) => { const q = appliquer(matWagon(i ? n - 1 : 0), [0, 0, 0]), T = suite(translation(1.55, q[1] + (i ? 2.75 : -0.95), q[2] + (i ? -0.2 : 1.1)), echelle(S.signes)); o.push({ maille: M.bout, M: T }); p.push({ p: pBouts[i], M: suite(T, translation(0, 0, 0.112), echelle(5.5, 0.86, 1)) }); });
        if (S.controleur && modeles.controleur) f.push(fig("controleur", { x: 3.7, y: -0.5, z: 1.9, lacet: -0.35 + Math.sin(S.t * 0.8) * 0.1, taille: 1.05, ecrase: S.siffle ? Math.abs(Math.sin(S.t * 14)) * 0.06 : 0 }));
      }
      r.taille(S.l, S.h, S.finesse); const c = S.vue.cible, ray = S.mode === "train" ? (S.roule || S.loin ? 17 : 13) : 8;
      r.rendre({ vue: S.vue, amb: AMB, objets: o, figurines: f, panneaux: p, pieces: S.confettis, ombre: { centre: c, rayon: ray, prof: 60 }, t: S.t * vent });
    }
    /** Le bas de l'écran d'un wagon, pour y poser les flèches, ou pour savoir au-dessus duquel on glisse. */
    const ecranPlace = (i) => r.projeter(appliquer(matWagon(i), [-1.95, 0.95, 0.6]));
    const hautPlace = (i) => appliquer(matWagon(i), [0, 0, 0]);
    async function charger(id, b) { modeles[id] = await r.charger(b); }
    return { S, V, charger, installer, ranger, viser, avancer, dessiner, peindreFixes, ecrireBouts, ecrireReponse, ecrireTicket, confettis, boulons, eject, ecranPlace, hautPlace, sSlot, FORCE, BOUCLE, S_BOUCLE, S_SORTIE, toile };
  }
  window.Scene = { creer };
})();

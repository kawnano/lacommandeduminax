// Les masques du bal, en vraie 3D. Chacun est moulé sur le visage de sa figurine : on relève le relief du modèle autour
// des yeux, on le lisse, et le masque suit cette surface à deux doigts de la peau. Galon doré, plumes, pierre.
"use strict";
(function () {
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  // Du repère de la tête (docs/design/comptoir/figurines/*.glsl) au fichier .corps : (p * s + t - centre) / k.
  const K = 0.8 / 0.9, CY = 1.15 / 0.9;
  // Les yeux de chaque figurine (écart, hauteur), l'échelle et le décalage de sa tête, puis son masque.
  const VISAGES = {
    nain: { s: 0.81, y: -0.2541, z: 0, oeil: [0.17, 1.37], c: "#2f66d0", d: "#1c3f8f", plumes: ["#f6d26b", "#ffffff"], cote: 1, forme: "loup" },
    gobelin: { oeil: [0.18, 1.35], c: "#8a3bd1", d: "#5a1f96", plumes: ["#f08bc0", "#8a3bd1", "#f6d26b"], cote: -1, forme: "pointu" },
    chat: { oeil: [0.175, 1.375], c: "#f0a020", d: "#b86a08", plumes: [], cote: 1, forme: "felin" },
    parrain: { oeil: [0.18, 1.385], c: "#26222e", d: "#0e0c14", plumes: ["#f4efe6"], cote: 1, forme: "loup" },
    randonneur: { oeil: [0.18, 1.4], c: "#1f9c74", d: "#0f6248", plumes: ["#a8e05f", "#1f9c74"], cote: -1, forme: "papillon" },
    coureur: { oeil: [0.175, 1.47], c: "#f4c81e", d: "#c08a06", plumes: [], cote: 1, forme: "eclair" },
    gorille: { s: 0.84, y: 0.252, z: 0.2016, oeil: [0.135, 1.355], c: "#e8562a", d: "#a3300f", plumes: ["#ffb347"], cote: 1, forme: "pointu", large: 0.86 },
    ours: { oeil: [0.17, 1.46], c: "#f2ead9", d: "#c9b48c", plumes: ["#e2547f", "#f7b6c8"], cote: 1, forme: "papillon" },
    durag: { oeil: [0.18, 1.415], c: "#22b3c9", d: "#0f7385", plumes: ["#ffffff", "#22b3c9"], cote: -1, forme: "loup" },
  };
  // Le demi-contour de chaque forme, du milieu du front au nez, dans le repère de la tête, autour du milieu des yeux.
  const FORMES = {
    loup: [[0, 0.085], [0.09, 0.128], [0.21, 0.148], [0.33, 0.165], [0.41, 0.2], [0.405, 0.09], [0.365, -0.02], [0.28, -0.09], [0.17, -0.108], [0.085, -0.075], [0.04, -0.03], [0, -0.022]],
    pointu: [[0, 0.16], [0.07, 0.125], [0.2, 0.15], [0.32, 0.215], [0.43, 0.27], [0.4, 0.1], [0.37, -0.02], [0.29, -0.105], [0.17, -0.105], [0.09, -0.08], [0.045, -0.035], [0, -0.025]],
    felin: [[0, 0.09], [0.08, 0.115], [0.15, 0.15], [0.23, 0.26], [0.32, 0.17], [0.42, 0.1], [0.39, 0], [0.3, -0.085], [0.18, -0.115], [0.09, -0.085], [0.045, -0.035], [0, -0.025]],
    papillon: [[0, 0.06], [0.06, 0.12], [0.18, 0.18], [0.31, 0.21], [0.41, 0.17], [0.38, 0.055], [0.37, -0.05], [0.31, -0.13], [0.2, -0.13], [0.1, -0.085], [0.045, -0.03], [0, -0.022]],
    eclair: [[0, 0.075], [0.1, 0.12], [0.2, 0.125], [0.31, 0.135], [0.44, 0.16], [0.4, 0.06], [0.42, 0.005], [0.33, -0.045], [0.25, -0.1], [0.14, -0.1], [0.05, -0.04], [0, -0.025]],
  };

  /** Une courbe lisse et fermée par ses points (Catmull-Rom). */
  function lisser(pts, n) {
    const o = [], N = pts.length;
    for (let i = 0; i < N; i++) for (let k = 0; k < n; k++) {
      const t = k / n, p = [pts[(i + N - 1) % N], pts[i], pts[(i + 1) % N], pts[(i + 2) % N]];
      o.push([0, 1].map((q) => 0.5 * (2 * p[1][q] + (p[2][q] - p[0][q]) * t + (2 * p[0][q] - 5 * p[1][q] + 4 * p[2][q] - p[3][q]) * t * t + (3 * p[1][q] - p[0][q] - 3 * p[2][q] + p[3][q]) * t * t * t)));
    }
    return o;
  }
  /** Distance signée à un contour fermé : positive dedans. */
  function dedans(c, x, y) {
    let d = 1e9, s = -1;
    for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
      const [ax, ay] = c[j], [bx, by] = c[i], ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
      d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t));
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) s = -s;
    }
    return d * s;
  }

  /** Le relief du visage, lissé : rend z(x, y) dans le repère de la tête, autour du milieu des yeux. */
  function relief(modele, v) {
    const s = v.s || 1, ty = v.y || 0, tz = v.z || 0, k = K / s, e = modele.echelle;
    const X0 = -0.56, Y0 = -0.24, PAS = 0.014, NX = 81, NY = 46, g = new Float32Array(NX * NY).fill(-9);
    const P = modele.points, I = modele.indices, lire = (i) => [P[i * 4] * e * k, (P[i * 4 + 1] * e * K + CY - ty) / s - v.oeil[1], (P[i * 4 + 2] * e * K - tz) / s];
    for (let t = 0; t < I.length; t += 3) {
      const a = lire(I[t]), b = lire(I[t + 1]), c = lire(I[t + 2]);
      if (Math.max(a[2], b[2], c[2]) < 0) continue;
      const x0 = Math.max(0, Math.ceil((Math.min(a[0], b[0], c[0]) - X0) / PAS)), x1 = Math.min(NX - 1, Math.floor((Math.max(a[0], b[0], c[0]) - X0) / PAS));
      const y0 = Math.max(0, Math.ceil((Math.min(a[1], b[1], c[1]) - Y0) / PAS)), y1 = Math.min(NY - 1, Math.floor((Math.max(a[1], b[1], c[1]) - Y0) / PAS));
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(den) < 1e-9) continue;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const x = X0 + i * PAS, y = Y0 + j * PAS, u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den, w = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
        if (u < 0 || w < 0 || u + w > 1) continue;
        const z = u * a[2] + w * b[2] + (1 - u - w) * c[2];
        if (z > g[j * NX + i]) g[j * NX + i] = z;
      }
    }
    // Au-delà de la joue, la tête tourne : on continue l'arrondi au lieu de tomber dans le vide.
    const ov = (i, j) => { const x = X0 + i * PAS, y = Y0 + j * PAS; return 0.44 - 1.15 * x * x - 0.35 * y * y; };
    const g2 = g.map((z, n) => { const f = ov(n % NX, (n / NX) | 0); return z < f - 0.13 ? f - 0.13 : z > f + 0.16 ? f + 0.16 : z; });
    const passe = (src, r, fct) => { const o = new Float32Array(src.length); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) o[j * NX + i] = fct(src, i, j, r); return o; };
    const lu = (src, i, j) => src[Math.max(0, Math.min(NY - 1, j)) * NX + Math.max(0, Math.min(NX - 1, i))];
    const maxi = (src, i, j, r) => { let m = -9; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 1) m = Math.max(m, lu(src, i + a, j + b)); return m; };
    const flou = (src, i, j, r) => { let m = 0, n = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const w = Math.exp((-2 * (a * a + b * b)) / (r * r)); m += w * lu(src, i + a, j + b); n += w; } return m / n; };
    const large = passe(passe(g2, 2, maxi), 4, flou), pres = passe(passe(g2, 1, maxi), 1, flou);
    const h = passe(large.map((z, n) => Math.max(z + 0.012, pres[n] + 0.01)), 2, flou);
    return (x, y) => { const a = Math.max(0, Math.min(NX - 1.001, (x - X0) / PAS)), b = Math.max(0, Math.min(NY - 1.001, (y - Y0) / PAS)), i = a | 0, j = b | 0, u = a - i, w = b - j; return (lu(h, i, j) * (1 - u) + lu(h, i + 1, j) * u) * (1 - w) + (lu(h, i, j + 1) * (1 - u) + lu(h, i + 1, j + 1) * u) * w; };
  }

  /** F : l'atelier de formes de la scène. Rend la forme du masque, dans le repère du fichier .corps. */
  function sculpter(F, id, modele) {
    const v = VISAGES[id], [ex, ey] = v.oeil, z = relief(modele, v), l = v.large || 1, demi = FORMES[v.forme].map(([x, y]) => [x * l, y * l]);
    const contour = lisser([...demi, ...demi.slice(1, -1).reverse().map(([x, y]) => [-x, y])], 6);
    const trou = (sg) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); return [sg * (ex + 0.004 + 0.082 * l * c), 0.004 + (0.074 + 0.012 * c) * l * s + 0.012 * c]; });
    const trous = [trou(1), trou(-1)], bord = (x, y) => Math.min(dedans(contour, x, y), -dedans(trous[0], x, y), -dedans(trous[1], x, y));
    const s = v.s || 1, k = K / s, M = [1 / k, 0, 0, 0, 0, 1 / k, 0, 0, 0, 0, 1 / k, 0, 0, ((ey * s + (v.y || 0) - CY) / K), (v.z || 0) / K, 1];
    const c1 = hex(v.c), c2 = hex(v.d), or = hex("#f0bf4a");
    const norm = (x, y) => { const h = 0.012, a = (z(x + h, y) - z(x - h, y)) / (2 * h), b = (z(x, y + h) - z(x, y - h)) / (2 * h), q = Math.hypot(a, b, 1); return [-a / q, -b / q, 1 / q]; };
    // La toile du masque : une grille coupée net au bord.
    const PAS = 0.017, memo = new Map();
    const pt = (x, y) => { const cle = Math.round(x * 5000) + "," + Math.round(y * 5000); let i = memo.get(cle); if (i === undefined) { const r = Math.min(1, Math.max(0, bord(x, y) / 0.05)), m = (0.5 + 0.5 * Math.min(1, Math.max(0, (y + 0.1) / 0.22))) * (0.55 + 0.45 * r); i = F.point(M, [x, y, z(x, y)], norm(x, y), c1.map((q, n) => c2[n] + (q - c2[n]) * m), 0.45); memo.set(cle, i); } return i; };
    for (let a = -0.5; a < 0.5; a += PAS) for (let b = -0.2; b < 0.32; b += PAS) for (const tri of [[[a, b], [a + PAS, b], [a + PAS, b + PAS]], [[a, b], [a + PAS, b + PAS], [a, b + PAS]]]) {
      const d = tri.map(([x, y]) => bord(x, y)), o = [];
      if (d.every((q) => q <= 0)) continue;
      for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (d[i] > 0) o.push(tri[i]); if (d[i] > 0 !== d[j] > 0) { const t = d[i] / (d[i] - d[j]); o.push([tri[i][0] + (tri[j][0] - tri[i][0]) * t, tri[i][1] + (tri[j][1] - tri[i][1]) * t]); } }
      const q = o.map(([x, y]) => pt(x, y)); for (let i = 1; i < q.length - 1; i++) F.triangle(q[0], q[i], q[i + 1]);
    }
    // Le galon doré, autour du masque et des yeux.
    const suivre = (c) => [...c, c[0], c[1]].map(([x, y]) => [x, y, z(x, y) + 0.003]);
    F.tube(M, suivre(contour), 0.0125, or, 6, 1);
    for (const t of trous) F.tube(M, suivre(t), 0.0095, or, 6, 1);
    // La pierre, au milieu du front.
    const py = demi[0][1] - 0.028; F.boule(F.mul(M, F.translation(0, py, z(0, py) + 0.012)), 0.026, 0.032, 0.018, hex(v.plumes[0] || "#e2547f"), 10, 8, 0.8);
    // Les plumes : une tige qui part de la tempe, une palme de chaque côté.
    v.plumes.forEach((c, i) => {
      const sg = v.cote, x0 = sg * (0.3 - i * 0.045) * l, y0 = 0.15 * l, z0 = z(x0, y0) + 0.012, L = 0.54 - i * 0.07, a0 = 0.35 - i * 0.42, cl = hex(c), tige = [];
      for (let q = 0; q <= 14; q++) { const u = q / 14, an = a0 + u * u * 1.15; tige.push([x0 + sg * Math.sin(a0 + an * 0.35 * u) * L * u + sg * u * u * 0.07, y0 + Math.cos(an * 0.55) * L * u - u * u * u * 0.06, z0 - 0.1 * u * u + 0.05 * u + i * 0.014]); }
      F.grille(14, 6, (u, w) => {
        const q = Math.round(u * 14), p = tige[q], n = tige[Math.min(14, q + 1)], o = tige[Math.max(0, q - 1)], dx = n[0] - o[0], dy = n[1] - o[1], r = Math.hypot(dx, dy) || 1, k2 = (w - 0.5) * 2;
        const lar = 0.072 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.9)), 0.7) * (1 + 0.04 * Math.sin(u * 60)), frange = 0.02 * Math.abs(k2);
        const m = 0.72 + 0.28 * (1 - Math.abs(k2)) + 0.05 * Math.sin(u * 40);
        return F.point(M, [p[0] + (dy / r) * lar * k2 + (dx / r) * frange * 2, p[1] - (dx / r) * lar * k2 + (dy / r) * frange * 2, p[2] - 0.03 * k2 * k2], [(dy / r) * k2 * 0.55, -(dx / r) * k2 * 0.55, 1], cl.map((x) => x * m), 0.1);
      });
      F.tube(M, tige.map(([x, y, q]) => [x, y, q + 0.004]), (u) => 0.007 * (1 - u * 0.7), or, 5, 1);
    });
    return F.fin();
  }
  /** Le milieu du masque, dans le repère du fichier : il tourne autour en tombant. */
  const centre = (id) => { const v = VISAGES[id], s = v.s || 1; return [0, ((v.oeil[1] + 0.03) * s + (v.y || 0) - CY) / K, (0.42 * s + (v.z || 0)) / K]; };
  window.Masques = { sculpter, centre, VISAGES };
})();

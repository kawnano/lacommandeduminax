// La scène du Bal masqué : la salle de bal, son lustre, le parquet qui brille, les figurines et leurs masques.
// WebGL écrit à la main, aucune bibliothèque ; toutes les formes sont construites ici par le code.
"use strict";
(function () {
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  const TAILLES = { nain: 0.94, gobelin: 0.88, chat: 0.86, parrain: 0.98, randonneur: 0.92, coureur: 0.86, gorille: 1.02, ours: 1.02, durag: 0.96 };

  // --- Petites matrices (colonnes) ---
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3]; return o; };
  const translation = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const echelle = (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  const tourY = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const tourX = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const tourZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  const suite = (...m) => m.reduce(mul);
  const ID = translation(0, 0, 0), MIROIR = echelle(1, -1, 1);
  const norme = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  const vec = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // --- Fabrique de formes en jouet. Dernière case d'un point : sa matière (0 mate, 0,45 satin, 1 doré, 2 lumineux) ---
  function atelier() {
    const v = [], idx = [];
    const point = (M, p, n, c, br = 0) => {
      const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14];
      const q = norme([M[0] * n[0] + M[4] * n[1] + M[8] * n[2], M[1] * n[0] + M[5] * n[1] + M[9] * n[2], M[2] * n[0] + M[6] * n[1] + M[10] * n[2]]);
      v.push(x, y, z, q[0], q[1], q[2], c[0], c[1], c[2], br);
      return v.length / 10 - 1;
    };
    const grille = (a, b, f) => { const g = []; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) g.push(f(i / a, j / b)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = i * (b + 1) + j; idx.push(g[k], g[k + b + 1], g[k + 1], g[k + 1], g[k + b + 1], g[k + b + 2]); } };
    const F = {
      point, grille, mul, translation, triangle: (a, b, c) => idx.push(a, b, c),
      boule(M, rx, ry, rz, c, a = 12, b = 8, br = 0) { grille(a, b, (u, w) => { const t = u * 2 * Math.PI, f = w * Math.PI, n = [Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)]; return point(M, [n[0] * rx, n[1] * ry, n[2] * rz], [n[0] / rx, n[1] / ry, n[2] / rz], c, br); }); return F; },
      /** Un tube qui suit des points, bouts arrondis, rayon variable. */
      tube(M, pts, r, c, cotes = 8, br = 0) {
        const n = pts.length, ray = (i) => (typeof r === "function" ? r(i / (n - 1)) : r);
        const cadre = pts.map((p, i) => { const t = norme([0, 1, 2].map((k) => pts[Math.min(n - 1, i + 1)][k] - pts[Math.max(0, i - 1)][k])), h = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], a = norme(vec(t, h)); return [a, vec(a, t)]; });
        grille(n - 1, cotes, (u, w) => { const i = Math.round(u * (n - 1)), t = w * 2 * Math.PI, [a, b] = cadre[i], q = [0, 1, 2].map((k) => a[k] * Math.cos(t) + b[k] * Math.sin(t)), ri = ray(i); return point(M, [0, 1, 2].map((k) => pts[i][k] + q[k] * ri), q, c, br); });
        for (const i of [0, n - 1]) F.boule(mul(M, translation(...pts[i])), ray(i), ray(i), ray(i), c, cotes, 5, br);
        return F;
      },
      /** Un profil (rayon, hauteur) tourné autour de la verticale, sur l'arc a0..a1 (0 = le fond de la salle). */
      tour(M, prof, c, n = 24, br = 0, a0 = 0, a1 = 2 * Math.PI) {
        const m = prof.length - 1;
        grille(n, m, (u, w) => { const i = Math.round(w * m), a = a0 + (a1 - a0) * u, p = prof[i], q = prof[Math.max(0, i - 1)], s = prof[Math.min(m, i + 1)], dr = s[0] - q[0], dy = s[1] - q[1], l = Math.hypot(dr, dy) || 1; return point(M, [Math.sin(a) * p[0], p[1], -Math.cos(a) * p[0]], [(Math.sin(a) * dy) / l, -dr / l, (-Math.cos(a) * dy) / l], typeof c === "function" ? c(i, u) : c, br); });
        return F;
      },
      fin: () => ({ v: new Float32Array(v), idx: new Uint32Array(idx) }),
    };
    return F;
  }

  const P = { mur: hex("#1f6a5a"), mur2: hex("#17564a"), ivoire: hex("#f3e6cd"), or: hex("#efbb45"), rose: hex("#d23e72"), rose2: hex("#a3264f"), rose3: hex("#ee7ba0"), vert: hex("#2c7a68"), flamme: [1, 0.86, 0.5], cire: hex("#fff6e2"), cristal: hex("#dff4ff"), bois: hex("#7a3b22") };
  const RAYON = 8.4, HAUT = 6.7, PAS = 0.47;
  const pol = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];

  /** La porte d'honneur : deux vantaux à moulures dorées, et l'horloge du bal au-dessus. */
  function vantaux(F, l, r, bas) {
    F.tube(ID, [pol(0, r - 0.05, bas), pol(0, r - 0.05, 4.1)], 0.035, P.or, 6, 1);
    for (const sg of [-1, 1]) {
      for (const [y0, y1] of [[bas + 0.2, 1.75], [1.95, 3.55]]) { const a0 = sg * 0.022, a1 = sg * (l - 0.024), q = [pol(a0, r - 0.04, y0), pol(a1, r - 0.04, y0), pol(a1, r - 0.04, y1), pol(a0, r - 0.04, y1), pol(a0, r - 0.04, y0)]; for (let i = 0; i < 4; i++) F.tube(ID, [q[i], q[i + 1]], 0.028, P.or, 6, 1); }
      F.boule(translation(...pol(sg * 0.012, r - 0.14, 1.85)), 0.06, 0.06, 0.06, P.or, 10, 8, 1);
    }
    const C = translation(...pol(0, r - 0.12, 4.42)), rond = (n, ray) => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * 2 * Math.PI) * ray, Math.sin((i / n) * 2 * Math.PI) * ray, 0]);
    F.boule(C, 0.62, 0.62, 0.05, P.cire, 28, 10, 0.3); F.tube(C, rond(36, 0.63), 0.075, P.or, 8, 1);
    for (let i = 0; i < 12; i++) { const t = (i / 12) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), e = i % 3 ? 0.46 : 0.42; F.tube(C, [[c * e, s * e, 0.05], [c * 0.52, s * 0.52, 0.045]], i % 3 ? 0.012 : 0.022, P.mur2, 5); }
    F.tube(C, [[0, 0, 0.07], [-0.13, 0.27, 0.07]], 0.026, P.mur2, 6); F.tube(C, [[0, 0, 0.08], [-0.05, 0.43, 0.08]], 0.018, P.mur2, 6); F.boule(mul(C, translation(0, 0, 0.08)), 0.045, 0.045, 0.03, P.or, 8, 6, 1);
  }

  /** Toute la salle en un seul bloc : murs, fenêtres sur la nuit, rideaux, colonnes, escalier, guirlandes. */
  function salle() {
    const F = atelier(), A = 2.12;
    F.tour(ID, [[RAYON, 0], [RAYON, 1.15], [RAYON, HAUT]].map(([r, y]) => [r, y]), (i) => (i === 0 ? P.mur2 : P.mur), 60, 0, -A, A);
    F.tour(ID, [[RAYON - 0.06, 0], [RAYON - 0.06, 0.95]], P.ivoire, 60, 0.2, -A, A);
    const jonc = (y, r, c, br = 1, rec = 0.08) => F.tour(ID, Array.from({ length: 7 }, (_, i) => { const t = (i / 6) * Math.PI; return [RAYON - rec - Math.sin(t) * r, y - Math.cos(t) * r]; }), c, 60, br, -A, A);
    jonc(0.98, 0.055, P.or); jonc(0.12, 0.12, P.ivoire, 0.2, 0.04); jonc(HAUT - 0.5, 0.16, P.ivoire, 0.2); jonc(HAUT - 0.22, 0.08, P.or); jonc(HAUT - 0.78, 0.05, P.or); jonc(HAUT, 0.2, P.ivoire, 0.2);
    for (let k = -4; k <= 4; k++) {
      const a = k * PAS;
      // Colonne à gauche de chaque baie.
      for (const b of k === 4 ? [a - PAS / 2, a + PAS / 2] : [a - PAS / 2]) {
        const M = translation(...pol(b, RAYON - 0.22, 0));
        F.tour(M, [[0.26, 0], [0.26, 0.22], [0.2, 0.3], [0.17, 0.42], [0.155, 3], [0.15, HAUT - 1.35], [0.2, HAUT - 1.25], [0.28, HAUT - 1.05], [0.28, HAUT - 0.85]], P.ivoire, 14, 0.3);
        F.tour(M, [[0.17, 0.42], [0.205, 0.46], [0.17, 0.5]], P.or, 14, 1); F.tour(M, [[0.16, HAUT - 1.4], [0.215, HAUT - 1.33], [0.18, HAUT - 1.25]], P.or, 14, 1);
        // Une applique et sa flamme.
        const q = translation(...pol(b, RAYON - 0.5, 2.75)); F.tube(q, [[0, -0.18, 0], [0, 0, 0]], 0.045, P.cire, 6, 0.2); F.boule(mul(q, translation(0, -0.22, 0)), 0.09, 0.05, 0.09, P.or, 10, 6, 1); F.boule(mul(q, translation(0, 0.1, 0)), 0.035, 0.085, 0.035, P.flamme, 8, 6, 2);
      }
      const porte = k === 0, l = porte ? 0.165 : 0.128, bas = porte ? 0.6 : 1.35, haut = porte ? 3.9 : 4.1, r = RAYON - 0.09, arc = (u) => haut + Math.sin(u * Math.PI) * l * RAYON;
      // La vitre : un ciel de nuit, plus clair vers le bas.
      F.grille(20, 10, (u, w) => { const y = bas + (arc(u) - bas) * w, h = (y - 1) / 5, c = porte ? P.vert.map((x) => x * (0.75 + 0.3 * Math.min(1, Math.abs(u - 0.5) * 14))) : [0.16 - 0.1 * h, 0.42 - 0.28 * h, 0.62 - 0.3 * h]; return F.point(ID, pol(a - l * Math.cos(u * Math.PI), r, y), pol(a, -1, 0), c, porte ? 0.3 : 2); });
      if (porte) vantaux(F, l, r, bas);
      if (!porte) { let g = (k + 7) * 97; const h = () => ((g = (g * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 9; i++) { const u = 0.15 + h() * 0.7, y = 2.3 + h() * 2.1, t = 0.012 + h() * 0.018; F.boule(translation(...pol(a - l * Math.cos(u * Math.PI), r - 0.02, y)), t, t, t, [1, 0.97, 0.85], 6, 4, 2); } }
      if (k === 1) F.boule(translation(...pol(a - 0.02, r - 0.02, 3.95)), 0.33, 0.33, 0.05, [1, 0.95, 0.78], 20, 12, 2);
      const cadre = [pol(a - l, r - 0.05, bas), pol(a - l, r - 0.05, haut)]; for (let i = 1; i < 12; i++) cadre.push(pol(a - l * Math.cos((i / 12) * Math.PI), r - 0.05, arc(i / 12))); cadre.push(pol(a + l, r - 0.05, haut), pol(a + l, r - 0.05, bas));
      F.tube(ID, cadre, 0.075, porte ? P.or : P.ivoire, 8, porte ? 1 : 0.2);
      if (!porte) { F.tube(ID, [pol(a, r - 0.04, bas), pol(a, r - 0.04, arc(0.5))], 0.03, P.ivoire, 6, 0.2); for (const y of [2.3, 3.2, 4.1]) F.tube(ID, [pol(a - l, r - 0.04, y), pol(a, r - 0.06, y), pol(a + l, r - 0.04, y)], 0.025, P.ivoire, 6, 0.2); F.tube(ID, [pol(a - l - 0.02, r - 0.12, bas), pol(a + l + 0.02, r - 0.12, bas)], 0.09, P.ivoire, 8, 0.2); }
      // Les rideaux : des plis, serrés par une embrasse, et une cantonnière en vagues.
      for (const sg of [-1, 1]) {
        const y0 = porte ? 0.62 : 0.12, y1 = 5.55, ta = porte ? 1.9 : 1.7;
        F.grille(30, 22, (u, w) => {
          const y = y0 + (y1 - y0) * w, d = Math.abs(y - ta), se = y < ta ? 0.42 + 0.3 * Math.min(1, d / 1.3) : 0.42 + 0.58 * Math.min(1, Math.pow(d / 2.6, 0.8)), L = porte ? 0.125 : 0.115;
          const an = a + sg * (l + 0.052 - u * L * se), pli = u * 30, p = Math.sin(pli) * 0.07 * (0.5 + 0.5 * se), q = Math.cos(pli);
          const n = norme([Math.sin(an) * -1 + sg * q * 0.8 * Math.cos(an), 0.05, Math.cos(an) + sg * q * 0.8 * Math.sin(an)]), o = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(pli));
          return F.point(ID, pol(an, RAYON - 0.3 - p, y), n, P.rose.map((x) => x * o), 0.25);
        });
        F.boule(translation(...pol(a + sg * (l + 0.028), RAYON - 0.33, ta)), 0.17, 0.05, 0.13, P.or, 12, 6, 1);
      }
      F.grille(40, 8, (u, w) => { const f = (u * 4) % 1, creux = Math.sin(f * Math.PI), y = 5.72 - w * (0.38 + creux * 0.42), an = a + (u - 0.5) * 2 * (l + 0.06), o = 0.66 + 0.34 * Math.abs(Math.sin(w * 9 + creux * 2)); return F.point(ID, pol(an, RAYON - 0.42 - creux * 0.08, y), norme([-Math.sin(an) + (f - 0.5) * 0.7 * Math.cos(an), -0.25 + Math.sin(w * 9) * 0.35, Math.cos(an)]), P.rose3.map((x, i) => x * o * (i ? 0.72 : 0.9)), 0.25); });
      F.tube(ID, [-1, -0.5, 0, 0.5, 1].map((u) => pol(a + u * (l + 0.075), RAYON - 0.42, 5.75)), 0.06, P.or, 8, 1);
    }
    // L'escalier d'honneur, son tapis, ses deux candélabres.
    const E0 = translation(0, 0, -RAYON + 0.1);
    for (let i = 0; i < 3; i++) { const r = 3.5 - i * 0.62, y = i * 0.2; F.tour(E0, [[r, y], [r, y + 0.15], [r - 0.03, y + 0.19], [r - 0.07, y + 0.2], [0, y + 0.2]], P.ivoire, 40, 0.25, Math.PI * 0.45, Math.PI * 1.55); F.tour(E0, [[r + 0.012, y + 0.1], [r + 0.03, y + 0.13], [r + 0.005, y + 0.16]], P.or, 40, 1, Math.PI * 0.45, Math.PI * 1.55); }
    for (const sg of [-1, 1]) {
      const M = translation(sg * 3.05, 0, -RAYON + 2.6);
      F.tour(M, [[0.34, 0], [0.34, 0.08], [0.12, 0.18], [0.07, 0.4], [0.1, 0.8], [0.055, 1.2], [0.055, 1.75], [0.13, 1.85], [0, 1.88]], P.or, 14, 1);
      for (let i = 0; i < 5; i++) { const t = (i / 5) * 2 * Math.PI, r = 0.42, x = Math.cos(t) * r, z = Math.sin(t) * r; F.tube(M, [[0, 1.65, 0], [x * 0.5, 1.56, z * 0.5], [x, 1.7, z], [x, 1.86, z]], 0.028, P.or, 6, 1); F.tube(M, [[x, 1.88, z], [x, 2.12, z]], 0.042, P.cire, 7, 0.2); F.boule(mul(M, translation(x, 2.24, z)), 0.035, 0.09, 0.035, P.flamme, 7, 6, 2); }
    }
    return F.fin();
  }
  const FLAMMES = [];
  for (let k = -4; k <= 5; k++) FLAMMES.push([...pol(k * PAS - PAS / 2, RAYON - 0.52, 2.87), 0.55]);
  for (const sg of [-1, 1]) for (let i = 0; i < 5; i++) { const t = (i / 5) * 2 * Math.PI; FLAMMES.push([sg * 3.05 + Math.cos(t) * 0.42, 2.26, -RAYON + 2.6 + Math.sin(t) * 0.42, 0.42]); }

  /** Le lustre, accroché en (0, 0, 0) ; il pend. */
  const BOUGIES = [];
  function lustre() {
    const F = atelier();
    F.tube(ID, [[0, 0, 0], [0, -1.2, 0]], 0.03, P.or, 6, 1);
    F.tour(ID, [[0, -1.1], [0.1, -1.2], [0.2, -1.45], [0.09, -1.62], [0.07, -1.9], [0.24, -2.15], [0.3, -2.35], [0.14, -2.6], [0.06, -2.75], [0, -2.85]].reverse(), P.or, 16, 1);
    F.boule(translation(0, -2.98, 0), 0.11, 0.13, 0.11, P.cristal, 10, 8, 0.8);
    for (const [r, y, n] of [[1.42, -2.3, 12], [0.86, -1.62, 8]]) {
      F.tube(ID, Array.from({ length: 41 }, (_, i) => [Math.cos((i / 40) * 2 * Math.PI) * r, y, Math.sin((i / 40) * 2 * Math.PI) * r]), 0.045, P.or, 8, 1);
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
        if (i % 2 === 0) F.tube(ID, [[c * 0.16, y - 0.15, s * 0.16], [c * r * 0.5, y - 0.28, s * r * 0.5], [c * r * 0.85, y - 0.14, s * r * 0.85], [c * r, y, s * r]], 0.03, P.or, 6, 1);
        F.tour(translation(c * r, y, s * r), [[0.03, 0.03], [0.1, 0.09], [0.11, 0.12], [0.05, 0.11]], P.or, 10, 1); F.tube(ID, [[c * r, y + 0.1, s * r], [c * r, y + 0.36, s * r]], 0.042, P.cire, 7, 0.2);
        F.boule(translation(c * r, y + 0.48, s * r), 0.036, 0.095, 0.036, P.flamme, 7, 6, 2); BOUGIES.push([c * r, y + 0.5, s * r]);
        F.boule(translation(c * r, y - 0.15, s * r), 0.045, 0.1, 0.045, P.cristal, 6, 5, 0.8);
        // Des guirlandes de perles d'une bougie à l'autre.
        for (let q = 1; q < 6; q++) { const u = q / 6, t2 = t + (u * 2 * Math.PI) / n; F.boule(translation(Math.cos(t2) * r, y - 0.06 - Math.sin(u * Math.PI) * 0.17, Math.sin(t2) * r), 0.028, 0.028, 0.028, P.cristal, 6, 4, 0.8); }
      }
    }
    return F.fin();
  }

  const COMMUN = `
uniform vec3 oeil,projo;uniform float nuit,force;
vec3 ton(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float cone(vec3 w){return force*smoothstep(1.35,.75,length(w.xz-projo.xy)/projo.z);}
vec3 eclaire(vec3 b,vec3 n,vec3 w,float br){
 vec3 v=normalize(oeil-w),dl=vec3(0.,4.3,0.)-w;float d2=dot(dl,dl);dl/=sqrt(d2);
 float l=max(dot(n,dl)*.75+.25,0.)*18./(12.+d2),f=max(dot(n,normalize(vec3(-.4,.7,.75))),0.),s=cone(w);
 vec3 a=mix(vec3(.15,.12,.12),vec3(.27,.25,.25),n.y*.5+.5),lum=a+vec3(1.2,.9,.56)*l*.78+vec3(.6,.54,.46)*f*.5;
 lum=lum*mix(1.,.13,nuit)+vec3(.05,.1,.16)*nuit*(.4+.6*max(n.y,0.))+vec3(1.25,1.15,.95)*s*(.35+.65*max(n.y,f));
 vec3 h=normalize(v+normalize(vec3(-.4,.7,.75))),r=reflect(-v,n);
 if(br>.9){float k=smoothstep(-.35,.95,r.y+.25*r.x),z=smoothstep(.55,.95,r.y)+.6*pow(max(dot(n,h),0.),24.);return b*b*(.28+1.5*k)*lum*1.1+vec3(1.,.86,.55)*z*(.75*mix(1.,.12,nuit)+s*.6);}
 return b*b*lum+vec3(1.,.95,.86)*pow(max(dot(n,h),0.),mix(14.,46.,br))*br*.55*(mix(1.,.1,nuit)+s*.6);}`;
  const S_SOLIDE = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float m;
uniform mat4 vp,mod;uniform float ombre;out vec3 N,W,C;out float B;
void main(){vec4 w=mod*vec4(p,1);N=mat3(mod)*n;W=w.xyz;C=c;B=m;if(ombre>0.){W.x+=max(W.y,0.)*.1;W.z-=max(W.y,0.)*.24;W.y=.012;}gl_Position=vp*vec4(W,1);}`;
  const P_SOLIDE = `#version 300 es
precision highp float;in vec3 N,W,C;in float B;uniform float ombre;uniform vec3 teinte;out vec4 s;${COMMUN}
void main(){if(ombre>0.){s=vec4(.52,.6,.58,1);return;}
 if(B>1.5){s=vec4(C*mix(1.,.34,nuit),1);return;}
 s=vec4(ton(eclaire(C*teinte,normalize(gl_FrontFacing?N:-N),W,B)),1);}`;
  const S_SOL = `#version 300 es
layout(location=0)in vec2 p;uniform mat4 vp;out vec3 W;void main(){W=vec3(p.x,0,p.y);gl_Position=vp*vec4(W,1);}`;
  const P_SOL = `#version 300 es
precision highp float;in vec3 W;uniform sampler2D dessin;uniform float reflet;out vec4 s;${COMMUN}
void main(){vec3 b=texture(dessin,W.xz/18.+.5).rgb,v=normalize(oeil-W);float r=length(W.xz),f=pow(1.-max(v.y,0.),3.);
 vec3 c=ton(eclaire(b,vec3(0,1,0),W,.15)*mix(1.,.62,smoothstep(4.,9.,r)));
 s=vec4(c,1.-reflet*clamp(.13+f*.55,0.,.6));}`;
  const S_GRAIN = `#version 300 es
layout(location=0)in vec2 p;layout(location=1)in vec4 i0;layout(location=2)in vec4 i1;layout(location=3)in vec2 i2;
uniform mat4 vp;uniform vec3 dr,ha;out vec2 U;out vec4 C;out float F;
void main(){float c=cos(i2.x),s=sin(i2.x);vec2 q=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*i0.w;if(i2.y>1.5)q.y*=abs(cos(i2.x*1.7));U=p;C=i1;F=i2.y;gl_Position=vp*vec4(i0.xyz+dr*q.x+ha*q.y,1);}`;
  const P_GRAIN = `#version 300 es
precision highp float;in vec2 U;in vec4 C;in float F;out vec4 s;
void main(){float r=length(U),a=F<.5?pow(max(1.-r,0.),2.2):F<1.5?smoothstep(1.,.2,r)*.7:step(abs(U.y),.55);a*=C.a;s=vec4(C.rgb*a,F<.5?0.:a);}`;

  function programme(gl, sv, sf) {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, sv], [gl.FRAGMENT_SHADER, sf]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nom = gl.getActiveUniform(p, i).name; U[nom] = gl.getUniformLocation(p, nom); }
    return { p, U };
  }

  /** Le parquet : un damier en étoile autour d'un grand loup, dans une rosace dorée. */
  function dessinSol() {
    const T = 2048, c = document.createElement("canvas"); c.width = c.height = T;
    const g = c.getContext("2d"), u = T / 18, m = T / 2;
    g.fillStyle = "#efe0c4"; g.fillRect(0, 0, T, T);
    const N = 24, rs = []; for (let r = 2.05; r < 13; r *= 1.262) rs.push(r);
    for (let i = 0; i < rs.length - 1; i++) for (let k = 0; k < N; k++) { if ((i + k) % 2) continue; const a = ((k + 0.5) / N) * 2 * Math.PI, b = ((k + 1.5) / N) * 2 * Math.PI; g.fillStyle = "#33806d"; g.beginPath(); g.arc(m, m, rs[i] * u, a, b); g.arc(m, m, rs[i + 1] * u, b, a, true); g.fill(); }
    const rond = (r, c2) => { g.fillStyle = c2; g.beginPath(); g.arc(m, m, r * u, 0, 7); g.fill(); };
    rond(2.05, "#d9a43a"); rond(1.93, "#efe0c4"); rond(1.8, "#b8325f"); rond(1.62, "#efe0c4");
    g.fillStyle = "#d9a43a"; for (let k = 0; k < 24; k++) { const a = (k / 24) * 2 * Math.PI; g.beginPath(); g.arc(m + Math.cos(a) * 1.865 * u, m + Math.sin(a) * 1.865 * u, 0.045 * u, 0, 7); g.fill(); }
    // Le loup du médaillon.
    g.save(); g.translate(m, m); g.scale(3.1 * u, 3.1 * u); g.fillStyle = "#1f5c4e"; g.beginPath();
    g.moveTo(0, -0.1); g.bezierCurveTo(0.12, -0.2, 0.3, -0.2, 0.46, -0.27); g.bezierCurveTo(0.45, -0.05, 0.38, 0.13, 0.22, 0.14); g.bezierCurveTo(0.1, 0.14, 0.06, 0.02, 0, 0.02); g.bezierCurveTo(-0.06, 0.02, -0.1, 0.14, -0.22, 0.14); g.bezierCurveTo(-0.38, 0.13, -0.45, -0.05, -0.46, -0.27); g.bezierCurveTo(-0.3, -0.2, -0.12, -0.2, 0, -0.1); g.fill();
    g.fillStyle = "#efe0c4"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.2, -0.04, 0.085, 0.055, s * -0.25, 0, 7); g.fill(); } g.restore();
    return c;
  }

  function creer(toile) {
    const gl = toile.getContext("webgl2", { alpha: false, antialias: true, stencil: true, powerPreference: "high-performance" });
    if (!gl || typeof DecompressionStream === "undefined") return null;
    const figs = window.Figurines.creer(gl);
    const solide = programme(gl, S_SOLIDE, P_SOLIDE), sol = programme(gl, S_SOL, P_SOL), grain = programme(gl, S_GRAIN, P_GRAIN);
    const maille = (f) => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, f.v, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, f.idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null); return { vao, nb: f.idx.length };
    };
    const M = { salle: maille(salle()), lustre: maille(lustre()) };
    const plan = (() => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-16, -12, 16, -12, -16, 14, 16, 14]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return vao; })();
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dessinSol()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    { const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); }

    // Lueurs, poussière d'or, confettis.
    const MAXG = 460, grains = [], donnees = new Float32Array(MAXG * 10), vaoG = gl.createVertexArray(), tamponG = gl.createBuffer();
    gl.bindVertexArray(vaoG);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, tamponG); gl.bufferData(gl.ARRAY_BUFFER, donnees.byteLength, gl.DYNAMIC_DRAW);
    [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(l, 1); });
    gl.bindVertexArray(null);

    const S = { modeles: {}, masques: {}, gens: {}, cam: null, vp: ID, t: 0, l: 1, h: 1, dpr: 1, nuit: 0, nuitVers: 0, projo: { x: 0, z: 0, r: 1.3, k: 0 }, projoVers: { x: 0, z: 0, r: 1.3, k: 0 }, calme: false, reflet: true, net: 2, valse: null };
    const h = (a, b) => a + Math.random() * (b - a);

    // --- Les gens : chacun a une place, une humeur, un masque ---
    function installer(ids) {
      S.gens = {}; S.valse = null; grains.length = 0;
      ids.forEach((id, i) => (S.gens[id] = { id, k: i * 1.7, x: 0, z: 0, y: 0, lac: 0, but: { x: 0, z: 0, y: 0, lac: 0 }, pas: 0, vit: 0, masque: { pose: true }, humeur: "", depuis: 0, rou: 0, tan: 0, ecr: 0, reg: 0, regVers: 0 }));
    }
    function placer(id, x, z, lac = 0, net, y = 0) { const g = S.gens[id]; Object.assign(g.but, { x, z, lac, y }); if (net) Object.assign(g, { x, z, lac, y }); }
    /** En fer à cheval, face à la caméra. */
    function cercle(ids, net, { rx = 3.1, rz = 2.1, z = -0.55, ouvre = 1.75 } = {}) { const n = ids.length; ids.forEach((id, i) => { const a = n < 2 ? 0 : (i / (n - 1) - 0.5) * 2 * ouvre; placer(id, Math.sin(a) * rx, z - Math.cos(a) * rz, -Math.sin(a) * 0.75, net); }); }
    function humeur(id, h2) { const g = S.gens[id]; g.humeur = h2; g.depuis = 0; }
    function valser(groupes) { S.valse = groupes && { groupes, t: 0 }; }
    /** Le masque se détache et tombe. */
    function tomber(id) { const g = S.gens[id]; if (!g.masque.pose || !g.fig) { g.masque.pose = false; return; } const m = figs.matriceTete(g.fig, mul), c = window.Masques.centre(id), axe = [0, 1, 2].map((i) => m[i] * c[0] + m[4 + i] * c[1] + m[8 + i] * c[2] + m[12 + i]), q = axe[1] - g.y; g.masque = { pose: false, m, x: 0, y: 0, z: 0, vx: Math.sin(g.lac) * 0.9, vz: Math.cos(g.lac) * 0.9 + 0.3, vy: 1.6, rx: 0, vr: 3.2, axe }; for (let i = 0; i < 26; i++) { const a = h(0, 6.28); poser({ x: g.x + Math.sin(g.lac) * 0.5, y: g.y + q, z: g.z + 0.5, vx: Math.cos(a) * h(0.4, 1.6), vy: h(0.4, 2.4), vz: Math.sin(a) * h(0.4, 1.6), g: 3.4, taille: h(0.03, 0.08), c: [1, 0.85, 0.45], vie: h(0.6, 1.3) }); } }
    /** Le masque resté par terre disparaît dans une poussière d'or. */
    function ramasser(id) { const q = S.gens[id].masque; if (!q.m || q.parti) return; q.parti = true; q.m = null; for (let i = 0; i < 14; i++) poser({ x: q.axe[0] + q.x + h(-0.4, 0.4), y: 0.15, z: q.axe[2] + q.z + h(-0.2, 0.2), vy: h(0.3, 1), g: 0.6, taille: h(0.03, 0.07), c: [1, 0.85, 0.45], vie: h(0.5, 1) }); }
    const poser = (g) => { if (grains.length < 260) grains.push(Object.assign({ vx: 0, vy: 0, vz: 0, g: 0, rot: h(0, 6), vr: 0, forme: 0, age: 0, vie: 1, a: 1, c: [1, 1, 1] }, g)); };
    const CONF = ["#f0bf4a", "#d23e72", "#f3e6cd", "#2fa184", "#ee7ba0"].map(hex);
    function confettis(n) { for (let i = 0; i < n; i++) poser({ x: h(-4, 4), y: h(4.5, 7), z: h(-3.5, 2.5), vx: h(-0.4, 0.4), vz: h(-0.3, 0.3), vy: h(-1.4, -0.7), g: 0.25, taille: h(0.05, 0.1), c: CONF[i % 5], forme: 2, vr: h(-5, 5), vie: h(3, 6) }); }

    // --- La caméra ; `bas`/`haut`/`gauche` = part de l'écran prise par l'interface ---
    function camera(c, dt) {
      if (!S.cam || c.net) S.cam = Object.assign({}, c);
      const k = S.calme ? 1 : 1 - Math.exp(-(c.vite || 3) * dt), o = S.cam;
      for (const q of ["x", "y", "z", "lacet", "pente", "dist", "haut", "bas", "gauche"]) o[q] = (o[q] || 0) + ((c[q] || 0) - (o[q] || 0)) * k;
      const f = 1 / Math.tan(0.26), a = S.l / S.h, pr = 0.5, lo = 60, cp = Math.cos(o.pente), sp = Math.sin(o.pente), cy = Math.cos(o.lacet), sy = Math.sin(o.lacet);
      const av = [sy * cp, sp, cy * cp], dr = [cy, 0, -sy], ha = vec(av, dr), e = [o.x + av[0] * o.dist, o.y + av[1] * o.dist, o.z + av[2] * o.dist], d = (p) => -(p[0] * e[0] + p[1] * e[1] + p[2] * e[2]);
      S.vp = mul(new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, -o.gauche, -(o.bas - o.haut), (pr + lo) / (pr - lo), -1, 0, 0, (2 * pr * lo) / (pr - lo), 0]), new Float32Array([dr[0], ha[0], av[0], 0, dr[1], ha[1], av[1], 0, dr[2], ha[2], av[2], 0, d(dr), d(ha), d(av), 1]));
      S.oeil = e; S.dr = dr; S.ha = ha;
    }
    /** La distance pour voir une largeur w et une hauteur v, dans la partie libre de l'écran. */
    function distance(w, v, { haut = 0, bas = 0, gauche = 0 } = {}) { const f = 1 / Math.tan(0.26), a = S.l / S.h; return Math.max((w * f) / a / (1 - Math.abs(gauche)), (v * f) / (1 - haut - bas)) / 2; }
    function projeter(x, y, z) { const v = S.vp, w = v[3] * x + v[7] * y + v[11] * z + v[15]; return { x: (((v[0] * x + v[4] * y + v[8] * z + v[12]) / w) * 0.5 + 0.5) * S.l / S.dpr, y: (0.5 - ((v[1] * x + v[5] * y + v[9] * z + v[13]) / w) * 0.5) * S.h / S.dpr }; }
    function tete(id) { const g = S.gens[id], m = S.modeles[id]; if (!g || !m) return null; const H = figs.hauteur(m, window.Figurines.PROPORTIONS[id], TAILLES[id]); return { ...projeter(g.x, g.y + H * 1.05, g.z), ...{ milieu: projeter(g.x, g.y + H * 0.6, g.z), H } }; }
    function toucher(px, py) { let q = null, min = 60; for (const id in S.gens) { const t = tete(id); if (!t) continue; const d = Math.hypot(t.milieu.x - px, (t.milieu.y - py) * 0.7); if (d < min) { min = d; q = id; } } return q; }

    // --- Comment chacun se tient ---
    function animer(g, dt) {
      const T = S.t, mo = S.modeles[g.id]; g.depuis += dt;
      let tan = 0, rou = 0, ecr = Math.sin(T * 2.3 + g.k) * 0.012, jA = 0, jB = 0, y = 0, lac = g.but.lac;
      const dx = g.but.x - g.x, dz = g.but.z - g.z, d = Math.hypot(dx, dz), vmax = S.valse && g.danse ? 5 : 3.1, pas = Math.min(d, Math.min(vmax, d * 5 + 0.15) * dt);
      if (d > 1e-4) { g.x += (dx / d) * pas; g.z += (dz / d) * pas; } g.y += (g.but.y - g.y) * Math.min(1, dt * 7);
      const v = dt > 0 ? pas / dt : 0; g.vit += (v - g.vit) * Math.min(1, dt * 12); g.pas += pas;
      if (g.danse) { // un, deux, trois : on se balance, on se soulève sur le temps fort
        const b = (T * 2.5 + g.phase) * Math.PI; y = Math.abs(Math.sin(b * 0.5)) * 0.1; rou = Math.sin(b * 0.5) * 0.13; jA = Math.sin(b) * 0.38; jB = -jA; ecr = -0.03 + Math.abs(Math.sin(b * 0.5)) * 0.05;
      } else if (g.vit > 0.35) { const m = g.pas * 4.8, a = Math.min(0.7, g.vit * 0.3); jA = Math.sin(m) * a; jB = -jA; rou = Math.sin(m) * 0.09; y = Math.abs(Math.cos(m)) * 0.07; tan = 0.08; if (d > 0.5) lac = Math.atan2(dx, dz); }
      else if (g.humeur === "parle") { const u = g.depuis; ecr = Math.sin(u * 13) * 0.045 * Math.exp(-u * 1.1) + 0.01; y = u < 0.45 ? Math.sin((u / 0.45) * Math.PI) * 0.2 : 0; tan = Math.sin(u * 6) * 0.05 * Math.exp(-u * 0.7); rou = Math.sin(u * 4.4) * 0.05; }
      else if (g.humeur === "tremble") { rou = Math.sin(T * 38) * 0.03; ecr = -0.05; }
      else if (g.humeur === "choque") { const u = g.depuis; tan = -0.28 * Math.exp(-u * 1.4) * Math.cos(u * 5); ecr = 0.07 * Math.exp(-u * 2) * Math.sin(u * 16); }
      else if (g.humeur === "fete") { const s = T * 4.4 + g.k; y = Math.abs(Math.sin(s)) * 0.3; ecr = Math.abs(Math.sin(s)) < 0.25 ? -0.09 : 0.03; jA = Math.sin(s) * 0.45; jB = -jA; rou = Math.sin(s * 0.5) * 0.08; }
      else if (g.humeur === "boude") { tan = 0.16; ecr = -0.04; }
      else rou = Math.sin(T * 1.25 + g.k) * 0.03;
      if (S.calme) { y = rou = 0; if (!g.vit) tan = 0; }
      const k = Math.min(1, dt * 14); g.tan += (tan - g.tan) * k; g.rou += (rou - g.rou) * k; g.ecr += (ecr - g.ecr) * Math.min(1, dt * 18); g.reg += (g.regVers - g.reg) * Math.min(1, dt * 6);
      let dl = (lac - g.lac) % (2 * Math.PI); if (dl > Math.PI) dl -= 2 * Math.PI; if (dl < -Math.PI) dl += 2 * Math.PI; g.lac += dl * Math.min(1, dt * (g.danse ? 14 : 8));
      // Sa lumière : la salle, plus le projecteur s'il est dessus.
      const p = S.projo, s = p.k * Math.max(0, Math.min(1, (1.35 - Math.hypot(g.x - p.x, g.z - p.z) / p.r) / 0.6)), l = 1 - 0.8 * S.nuit + s * (0.12 + 0.95 * S.nuit), loin = g.z < -4.5 ? 0.86 : 1;
      g.fig = { modele: mo, prop: window.Figurines.PROPORTIONS[g.id], x: g.x, y: g.y + y, z: g.z, lacet: g.lac, tangage: g.tan, roulis: g.rou, jA, jB, ecrase: g.ecr, regard: g.reg, taille: TAILLES[g.id], teinte: [l * loin, l * loin * (1 - 0.02 * S.nuit), l * loin * (0.97 + 0.1 * S.nuit * (1 - s))], sansOmbre: g.y > 0.03 };
      const q = g.masque;
      if (q.pose) g.mm = figs.matriceTete(g.fig, mul);
      else if (q.m) {
        if (!q.repos) { q.vy -= 9.5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += q.vr * dt; if (q.axe[1] + q.y < 0.17) { q.y = 0.17 - q.axe[1]; if (Math.abs(q.vy) > 1.2) { q.vy *= -0.38; q.vx *= 0.6; q.vz *= 0.6; q.vr *= 0.5; } else q.repos = true; } }
        if (q.repos) { const penche = -Math.PI / 2 + 0.42, plat = penche + Math.round((q.rx - penche) / (2 * Math.PI)) * 2 * Math.PI; q.rx += (plat - q.rx) * Math.min(1, dt * 10); }
        g.mm = suite(translation(q.x + q.axe[0], q.y + q.axe[1], q.z + q.axe[2]), tourY(g.lacTombe ?? (g.lacTombe = g.lac)), tourX(q.rx), tourY(-g.lacTombe), translation(-q.axe[0], -q.axe[1], -q.axe[2]), q.m);
      }
    }
    function danser(dt) {
      for (const id in S.gens) S.gens[id].danse = false;
      if (!S.valse) return;
      S.valse.t += dt; const n = S.valse.groupes.length, t = S.valse.t * (S.calme ? 0 : 1);
      S.valse.groupes.forEach((gr, i) => {
        const vedette = S.valse.vedette === i && S.valse.centre, a = (i / n) * 2 * Math.PI + t * 0.34, r = n < 2 ? 0 : S.valse.rayon || 2.25, cx = vedette ? 0 : Math.sin(a) * r, cz = vedette ? 0.5 : S.valse.centre ? -2.3 - Math.cos(a) * r * 0.5 : -0.35 - Math.cos(a) * r * 0.78;
        gr.forEach((id, j) => { const b = vedette ? [-1.5, 1.5, Math.PI][(j - S.valse.moi + gr.length) % gr.length] + Math.sin(t * 0.9) * 0.22 : t * 1.35 + i + (j / gr.length) * 2 * Math.PI, e = gr.length > 2 ? 0.78 : 0.6, g = S.gens[id]; g.danse = true; g.phase = i * 0.37; placer(id, cx + Math.sin(b) * e, cz + Math.cos(b) * e, vedette ? (b > 3 || b < -3 ? 0 : -b * 0.72) : b + Math.PI); });
      });
    }

    function dessinerMaille(q, mod, teinte) { gl.uniformMatrix4fv(solide.U.mod, false, mod); gl.uniform3fv(solide.U.teinte, teinte || [1, 1, 1]); gl.bindVertexArray(q.vao); gl.drawElements(gl.TRIANGLES, q.nb, gl.UNSIGNED_INT, 0); }
    function commun(pr, vp) { gl.useProgram(pr.p); gl.uniformMatrix4fv(pr.U.vp, false, vp); gl.uniform3fv(pr.U.oeil, S.oeil); gl.uniform1f(pr.U.nuit, S.nuit); gl.uniform1f(pr.U.force, S.projo.k); gl.uniform3f(pr.U.projo, S.projo.x, S.projo.z, S.projo.r); }

    function rendre(o) {
      const dt = Math.min(0.05, o.dt); S.t += dt;
      const dpr = Math.min(window.devicePixelRatio || 1, S.net), l = Math.round(toile.clientWidth * dpr), ha = Math.round(toile.clientHeight * dpr);
      if (toile.width !== l || toile.height !== ha) { toile.width = l; toile.height = ha; }
      S.l = l; S.h = ha; S.dpr = dpr;
      S.nuit += (S.nuitVers - S.nuit) * Math.min(1, dt * 4); for (const q of ["x", "z", "r", "k"]) S.projo[q] += (S.projoVers[q] - S.projo[q]) * Math.min(1, dt * (q === "k" ? 6 : S.projoVers.vite || 7));
      danser(dt); camera(typeof o.camera === "function" ? o.camera() : o.camera, dt);
      const gens = Object.values(S.gens).filter((g) => S.modeles[g.id]); for (const g of gens) animer(g, dt);
      if (o.muet) return;
      const liste = gens.map((g) => g.fig), avecMasque = gens.filter((g) => g.mm && S.masques[g.id] && (g.masque.pose || g.masque.m));
      const balance = S.calme ? 0 : Math.sin(S.t * 0.7) * 0.025, ML = suite(translation(0, 6.75, -0.6), tourZ(balance), tourX(balance * 0.6), tourY(S.t * 0.04));
      const teinte = (g) => (g.masque.pose ? g.fig.teinte.map((x) => 0.75 + 0.25 * x) : [1, 1, 1]);
      const corps = (vp) => { commun(solide, vp); gl.uniform1f(solide.U.ombre, 0); dessinerMaille(M.salle, ID); dessinerMaille(M.lustre, ML); for (const g of avecMasque) dessinerMaille(S.masques[g.id], g.mm, teinte(g)); figs.dessiner(vp, S.oeil, liste, false); };

      gl.viewport(0, 0, l, ha); gl.clearColor(0.03, 0.1, 0.09, 1); gl.clearStencil(0);
      gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      // Le reflet dans le parquet : la même scène, à l'envers sous le sol.
      if (S.reflet) { gl.frontFace(gl.CW); corps(mul(S.vp, MIROIR)); gl.frontFace(gl.CCW); gl.clear(gl.DEPTH_BUFFER_BIT); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      commun(sol, S.vp); gl.uniform1i(sol.U.dessin, 0); gl.uniform1f(sol.U.reflet, S.reflet ? 1 : 0); gl.bindVertexArray(plan); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // Les ombres portées, une seule épaisseur même quand elles se croisent.
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false);
      figs.dessiner(S.vp, S.oeil, liste, true);
      commun(solide, S.vp); gl.uniform1f(solide.U.ombre, 1); for (const g of avecMasque) if (!g.fig.sansOmbre) dessinerMaille(S.masques[g.id], g.mm);
      gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
      corps(S.vp);

      // Les lueurs des bougies, le faisceau, la poussière.
      let n = 0; const mettre = (x, y, z, t, c, a, rot, f) => { if (n < MAXG) donnees.set([x, y, z, t, c[0], c[1], c[2], a, rot, f], n++ * 10); };
      const eclat = 1 - 0.72 * S.nuit;
      for (const [i, b] of BOUGIES.entries()) { const m = ML, x = m[0] * b[0] + m[4] * b[1] + m[8] * b[2] + m[12], y = m[1] * b[0] + m[5] * b[1] + m[9] * b[2] + m[13], z = m[2] * b[0] + m[6] * b[1] + m[10] * b[2] + m[14]; mettre(x, y, z, 0.42 + (S.calme ? 0 : Math.sin(S.t * 9 + i * 2.1) * 0.03), [1, 0.66, 0.28], 0.42 * eclat, 0, 0); }
      for (const [i, f] of FLAMMES.entries()) mettre(f[0], f[1], f[2], f[3] * (1 + (S.calme ? 0 : Math.sin(S.t * 8 + i * 1.3) * 0.06)), [1, 0.62, 0.26], 0.4 * eclat, 0, 0);
      for (let i = grains.length - 1; i >= 0; i--) { const g = grains[i]; g.age += dt; if (g.age > g.vie) { grains.splice(i, 1); continue; } g.vy -= g.g * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.rot += g.vr * dt; if (g.y < 0.03) { g.y = 0.03; g.vx = g.vz = g.vr = 0; } mettre(g.x, g.y, g.z, g.taille, g.c, g.a * Math.min(1, (g.vie - g.age) / 0.5), g.rot, g.forme); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(grain.p); gl.uniformMatrix4fv(grain.U.vp, false, S.vp); gl.uniform3fv(grain.U.dr, S.dr); gl.uniform3fv(grain.U.ha, S.ha);
      gl.bindVertexArray(vaoG); gl.bindBuffer(gl.ARRAY_BUFFER, tamponG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, donnees, 0, n * 10); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    }

    /** Pour les essais sans dessin : fait vieillir la poussière. */
    const vieillir = (dt) => { for (const g of grains) { g.age += dt; g.vy -= g.g * dt; g.x += g.vx * dt; g.y = Math.max(0.03, g.y + g.vy * dt); g.z += g.vz * dt; } };
    async function charger(id, b64) { const m = await figs.charger(b64); S.masques[id] = maille(window.Masques.sculpter(atelier(), id, m)); m.points = m.indices = null; S.modeles[id] = m; }
    return { S, gl, charger, installer, placer, cercle, humeur, valser, tomber, ramasser, confettis, distance, projeter, tete, toucher, rendre, vieillir, nuit: (v) => (S.nuitVers = v), projo: (p) => Object.assign(S.projoVers, p) };
  }
  window.Scene = { creer };
})();

/* Tout droit · le moteur : des formes répétées en masse, une lanterne qui fait de vraies ombres, une lueur autour de ce qui brille.
   Sans bibliothèque. Ne connaît pas le jeu : scene.js lui dit quoi poser. */
(function (g) {
  const N = g.NUANCEURS;
  /* ---------- petites maths ---------- */
  const V = {
    n: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    m: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    p: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    d: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  };
  /** Une pose : trois lignes de quatre nombres (rotation, échelle, place). */
  const P = {
    un: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
    fois(a, b) { const o = new Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0); return o; },
    va: (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z],
    ech: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0],
    rx: (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; },
    ry: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; },
    rz: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; },
    suite: (...l) => l.reduce((a, b) => P.fois(a, b)),
    pt: (a, p) => [a[0] * p[0] + a[1] * p[1] + a[2] * p[2] + a[3], a[4] * p[0] + a[5] * p[1] + a[6] * p[2] + a[7], a[8] * p[0] + a[9] * p[1] + a[10] * p[2] + a[11]],
  };
  const persp = (fov, r, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / r, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; };
  const regarder = (o, c, h) => { const z = V.n(V.m(o, c)), x = V.n(V.x(h, z)), y = V.x(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.d(x, o), -V.d(y, o), -V.d(z, o), 1]; };
  const mul4 = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };

  /* ---------- les formes ---------- */
  const tangente = (n) => V.n(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : V.x([0, 1, 0], n));
  /** Un bloc aux arêtes rondes, comme un jouet. */
  function pave(r, coupes) {
    const pas = coupes, d = [], I = [];
    const faces = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    for (const [n, t, b] of faces) {
      const k0 = d.length / 11;
      for (const j of pas) for (const i of pas) {
        const q = [0, 1, 2].map((k) => n[k] * 0.5 + t[k] * (i - 0.5) + b[k] * (j - 0.5));
        const c = q.map((v) => Math.max(-0.5 + r, Math.min(0.5 - r, v))); const e = V.m(q, c), l = Math.hypot(...e); const nn = l > 1e-6 ? V.n(e) : n; const p = V.p(c, nn, r);
        d.push(...p, ...nn, i, j, ...t);
      }
      const w = pas.length; for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const a = k0 + j * w + i; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
    }
    return [d, I];
  }
  /** Des faces planes : chaque triangle garde sa propre lumière (gemmes, éclats). */
  function facettes(pts, tris, ech = 1) {
    const d = [], I = [];
    for (const f of tris) for (let k = 1; k < f.length - 1; k++) {
      let [a, b, c] = [pts[f[0]], pts[f[k]], pts[f[k + 1]]].map((p) => p.map((v) => v * ech)); let n = V.n(V.x(V.m(b, a), V.m(c, a)));
      if (V.d(n, V.p(V.p(a, b), c)) < 0) { [b, c] = [c, b]; n = n.map((v) => -v); }
      const t = tangente(n), bt = V.x(n, t); for (const p of [a, b, c]) { I.push(d.length / 11); d.push(...p, ...n, V.d(p, t) + 0.5, V.d(p, bt) + 0.5, ...t); }
    }
    return [d, I];
  }
  /** Une forme tournée : une liste de (rayon, hauteur), avec le nombre de côtés. */
  function tourner(profil, cotes, plat) {
    const pts = [], tris = []; const w = cotes;
    profil.forEach(([r, y]) => { for (let i = 0; i < w; i++) { const a = (i / w) * Math.PI * 2; pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); } });
    for (let j = 0; j < profil.length - 1; j++) for (let i = 0; i < w; i++) { const a = j * w + i, b = j * w + ((i + 1) % w); tris.push([a, b, b + w, a + w]); }
    if (plat) return facettes(pts, tris);
    const d = [], I = []; const nrm = profil.map((_, j) => { const p = profil[Math.max(0, j - 1)], q = profil[Math.min(profil.length - 1, j + 1)]; const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    profil.forEach(([r, y], j) => { for (let i = 0; i <= w; i++) { const a = (i / w) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); d.push(c * r, y, s * r, ...V.n([c * nrm[j][0], nrm[j][1], s * nrm[j][0]]), i / w, y, -s, 0, c); } });
    for (let j = 0; j < profil.length - 1; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
    return [d, I];
  }
  const boule = () => { const p = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; p.push([Math.max(0.0001, Math.cos(a) * 0.5), Math.sin(a) * 0.5]); } return tourner(p, 18); };
  const alea = (s) => () => ((s = (s * 16807) % 2147483647), (s - 1) / 2147483646);
  function caillou(graine, aplati) {
    const h = alea(graine), t = (1 + Math.sqrt(5)) / 2; const pts = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => { const k = 0.2 + h() * 0.11; return [p[0] * k * 1.25, p[1] * k * aplati, p[2] * k]; });
    return facettes(pts, [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]);
  }
  /** Le fer de la pioche : une lame courbe qui s'affine. `f` : longueur, courbe, épaisseur, largeur, dos (1 : deux pointes, 0 : marteau). */
  function fer(f) {
    const pts = [], tris = [], n = 14, m = 6;
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * 2 - 1, av = s < 0; const k = Math.abs(s); const L = av ? f.long : f.long * (f.dos ? 0.92 : 0.5);
      const fin = f.dos || av ? Math.pow(1 - k, 0.62) * 0.94 + 0.06 : 0.9 - 0.15 * Math.sin(k * 3.1); const z = s * L, y = -f.courbe * k * k * (av ? 1 : f.dos ? 1 : 0.2);
      const bosse = f.crans ? 1 + 0.22 * Math.max(0, Math.sin(k * 15)) : 1; const w = f.epais * fin * (0.75 + 0.25 * bosse), h = f.large * fin * bosse;
      for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI * 2 + Math.PI / 6; pts.push([Math.cos(a) * w * 0.5, y + Math.sin(a) * h * 0.5, z]); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); tris.push([a, b, b + m, a + m]); }
    tris.push([0, 1, 2, 3, 4, 5]); tris.push([0, 1, 2, 3, 4, 5].map((j) => n * m + j));
    // Vers l'extérieur : on compare au centre de la section, pas à l'origine.
    const d = [], I = [];
    for (const t of tris) { const c0 = t.reduce((a, i) => V.p(a, pts[i], 1 / t.length), [0, 0, 0]); const sec = Math.round(c0[2] * 1000) / 1000; const s = c0[2] / f.long, y = -f.courbe * s * s; const ref = [0, y, sec * 0.97];
      for (let k = 1; k < t.length - 1; k++) { let [a, b, c] = [pts[t[0]], pts[t[k]], pts[t[k + 1]]]; let nn = V.n(V.x(V.m(b, a), V.m(c, a))); if (V.d(nn, V.m(c0, ref)) < 0) { [b, c] = [c, b]; nn = nn.map((v) => -v); } const tt = [0, 0, 1]; for (const p of [a, b, c]) { I.push(d.length / 11); d.push(...p, ...nn, p[2] * 0.8 + 0.5, p[1] * 0.8 + 0.5, ...tt); } } }
    return [d, I];
  }
  const cristal = () => tourner([[0.0001, -0.5], [0.2, -0.42], [0.24, 0.16], [0.0001, 0.55]], 6, true);
  const brillant = () => tourner([[0.0001, -0.42], [0.42, 0.1], [0.3, 0.3], [0.0001, 0.3]], 8, true);

  class Moteur {
    constructor(toile, options = {}) {
      this.toile = toile;
      const gl = (this.gl = toile.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: !!options.garder }));
      if (!gl) throw new Error("webgl2");
      gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"); gl.getExtension("OES_texture_float_linear");
      this.formes = {}; this.taille = [0, 0]; this.finesse = 1; this.expo = 1; this.iris = 2; this.halo = 0.9; this.voile = [0, 0, 0]; this.centre = [0.5, 0.5];
      this.pS = this.prog(N.SCENE_VS, N.SCENE_FS); this.pO = this.prog(N.OMBRE_VS, N.OMBRE_FS); this.pP = this.prog(N.POUSSIERE_VS, N.POUSSIERE_FS); this.pF = this.prog(N.PLEIN_VS, N.FLOU_FS); this.pZ = this.prog(N.PLEIN_VS, N.FINIR_FS);
      this.vide = gl.createVertexArray(); this.peindre(); this.ombres(); this.volume();
      const r = 0.1, c = [0, r * 0.4, r, 0.5, 1 - r, 1 - r * 0.4, 1];
      this.forme("bloc", pave(r, c), 900); this.forme("pave", pave(0.14, [0, 0.05, 0.14, 0.86, 0.95, 1]), 160); this.forme("boule", boule(), 560); this.forme("eclat0", caillou(7, 0.8), 420); this.forme("eclat1", caillou(91, 1.2), 420);
      this.forme("pepite", caillou(23, 0.95), 700); this.forme("cristal", cristal(), 700); this.forme("brillant", brillant(), 700);
      this.forme("tube", tourner([[0.0001, 0], [0.42, 0], [0.5, 0.03], [0.5, 0.97], [0.42, 1], [0.0001, 1]], 14), 120);
      this.forme("foret", tourner([[0.0001, 0], [0.5, 0], [0.5, 0.1], [0.4, 0.2], [0.44, 0.26], [0.3, 0.42], [0.34, 0.48], [0.2, 0.64], [0.24, 0.7], [0.1, 0.86], [0.0001, 1]], 14), 6);
      this.forme("fer", fer({ long: 0.6, courbe: 0.2, epais: 0.13, large: 0.17, dos: 1 }), 4);
      this.poussieres(700);
    }
    prog(vs, fs) {
      const gl = this.gl, p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    }
    /** Peint toutes les roches une fois, dans la carte graphique. */
    peindre() {
      const gl = this.gl, T = 256, C = 12; const p = this.prog(N.PLEIN_VS, N.PEINDRE_FS), f = this.prog(N.PLEIN_VS, N.FENDRE_FS); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindVertexArray(this.vide); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      const an = gl.getExtension("EXT_texture_filter_anisotropic");
      const table = (mode) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.RGBA8, T, T, C); gl.viewport(0, 0, T, T); gl.useProgram(p.p); gl.uniform1i(p.u.mode, mode);
        for (let i = 0; i < C; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, i); gl.uniform1i(p.u.M, i); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
      this.tA = table(0); this.tB = table(1);
      const F = 512; this.tF = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tF); gl.texStorage2D(gl.TEXTURE_2D, 10, gl.RGBA8, F, F); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tF, 0); gl.viewport(0, 0, F, F); gl.useProgram(f.p); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.deleteFramebuffer(fb);
    }
    /** Un panneau écrit à la main (toile 2D, 256 x 256) dans la table des images. */
    ecrire(toile, i) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tA); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, toile); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
    ombres() {
      const gl = this.gl, t = (this.tO = gl.createTexture()); this.oT = 1024; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.oT, this.oT);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.fO = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fO); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    }
    /** Une petite grille qui dit où la roche est pleine (coins sombres) et où les gemmes éclairent. */
    volume() {
      const gl = this.gl; this.vD = [14, 14, 18]; this.vol = new Uint8Array(14 * 14 * 18 * 4); this.volO = [0, 0, 0]; this.tV = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, this.tV); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, ...this.vD);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    envoyerVolume() { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, this.tV); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, ...this.vD, gl.RGBA, gl.UNSIGNED_BYTE, this.vol); }
    forme(nom, [d, I], max) {
      const gl = this.gl; const f = this.formes[nom] || (this.formes[nom] = { vao: gl.createVertexArray(), b: gl.createBuffer(), i: gl.createBuffer(), inst: gl.createBuffer(), max, buf: new Float32Array(max * 20), n: 0 }); f.nb = I.length;
      gl.bindVertexArray(f.vao); gl.bindBuffer(gl.ARRAY_BUFFER, f.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); [3, 3, 2, 3].reduce((o, s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 44, o); return o + s * 4; }, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, f.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, f.inst); gl.bufferData(gl.ARRAY_BUFFER, f.max * 80, gl.DYNAMIC_DRAW); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(4 + i, 1); } gl.bindVertexArray(null);
    }
    poussieres(max) {
      const gl = this.gl; this.po = { vao: gl.createVertexArray(), b: gl.createBuffer(), max, buf: new Float32Array(max * 12), n: 0 }; gl.bindVertexArray(this.po.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.po.b); gl.bufferData(gl.ARRAY_BUFFER, max * 48, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    }
    debut() { for (const k in this.formes) this.formes[k].n = 0; this.po.n = 0; }
    /** Pose une forme. `m` : la pose ; image (-1 sans, -2 gemme), graine, fissure 0 à 1, lueur, teinte, éclair. */
    poser(nom, m, image, graine, fissure, lueur, r, v, b, eclair) { const f = this.formes[nom]; if (f.n >= f.max) return; const o = f.n++ * 20, d = f.buf; for (let i = 0; i < 12; i++) d[o + i] = m[i]; d[o + 12] = image; d[o + 13] = graine; d[o + 14] = fissure; d[o + 15] = lueur; d[o + 16] = r; d[o + 17] = v; d[o + 18] = b; d[o + 19] = eclair || 0; }
    /** genre : 0 poussière, 1 lueur, 2 anneau, 3 étincelle, 4 feu. */
    nuage(x, y, z, t, r, v, b, a, genre, rot, etire) { const p = this.po; if (p.n >= p.max) return; const o = p.n++ * 12, d = p.buf; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = t; d[o + 4] = r; d[o + 5] = v; d[o + 6] = b; d[o + 7] = a; d[o + 8] = genre; d[o + 9] = rot || 0; d[o + 10] = etire || 1; }

    tailler(l, h) {
      l = Math.max(2, Math.round(l)); h = Math.max(2, Math.round(h)); if (this.taille[0] === l && this.taille[1] === h) return; this.taille = [l, h]; this.toile.width = l; this.toile.height = h; this.cibles = this.creer(l, h, this.cibles);
    }
    creer(l, h, vieux) {
      const gl = this.gl; if (vieux) { for (const t of vieux.tx) gl.deleteTexture(t); for (const f of vieux.fb) gl.deleteFramebuffer(f); for (const r of vieux.rb) gl.deleteRenderbuffer(r); }
      const c = { tx: [], fb: [], rb: [], n: [] }; const F = gl.RGBA16F; const s = Math.min(4, ...[Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, F, gl.SAMPLES) || [0]))]);
      const tex = (w, k) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, F, w, k); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); c.tx.push(t); c.fb.push(f); return { t, f, w, h: k }; };
      c.s = tex(l, h); c.ms = gl.createFramebuffer(); c.fb.push(c.ms); gl.bindFramebuffer(gl.FRAMEBUFFER, c.ms); for (const [a, f] of [[gl.COLOR_ATTACHMENT0, F], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, l, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); c.rb.push(r); }
      let w = l, k = h; for (let i = 0; i < 5; i++) { w = Math.max(2, w >> 1); k = Math.max(2, k >> 1); c.n.push(tex(w, k)); } return c;
    }
    /** Dessine tout ce qui a été posé. `v` : la vue et les lumières ; `cible` : une image à part (vignettes). */
    dessiner(v, cible) {
      const gl = this.gl, c = cible || this.cibles, [l, h] = cible ? cible.t : this.taille;
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      for (const k in this.formes) { const f = this.formes[k]; if (f.n) { gl.bindBuffer(gl.ARRAY_BUFFER, f.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.buf, 0, f.n * 20); } }
      const tout = () => { for (const k in this.formes) { const f = this.formes[k]; if (f.n) { gl.bindVertexArray(f.vao); gl.drawElementsInstanced(gl.TRIANGLES, f.nb, gl.UNSIGNED_SHORT, 0, f.n); } } };
      const VPL = mul4(persp(v.cleA || 1.5, 1, 0.4, 24), regarder(v.cleP, v.cleV, [0, 1, 0.01])); const VP = mul4(persp(v.fov, l / h, 0.08, 60), regarder(v.oeil, v.vers, v.haut || [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fO); gl.viewport(0, 0, this.oT, this.oT); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.useProgram(this.pO.p); gl.uniformMatrix4fv(this.pO.u.VPL, false, VPL); tout(); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.ms); gl.viewport(0, 0, l, h); gl.clearColor(...(cible ? [0, 0, 0, 0] : [...v.brume, 1])); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const u = this.pS.u; gl.useProgram(this.pS.p); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniformMatrix4fv(u.VPL, false, VPL);
      const lier = (i, t, x, n) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(t, x); if (n) gl.uniform1i(n, i); };
      lier(0, gl.TEXTURE_2D_ARRAY, this.tA, u.tA); lier(1, gl.TEXTURE_2D_ARRAY, this.tB, u.tB); lier(2, gl.TEXTURE_2D, this.tF, u.tF); lier(3, gl.TEXTURE_3D, this.tV, u.tV); lier(4, gl.TEXTURE_2D, this.tO, u.tO);
      for (const k of ["oeil", "cleP", "cleD", "cleC", "frD", "frC", "flP", "flC", "amb", "sol", "brume"]) gl.uniform3fv(u[k], v[k]); gl.uniform3fv(u.volO, cible ? [500, 500, 500] : this.volO); gl.uniform3fv(u.volD, this.vD); gl.uniform1f(u.temps, v.temps); gl.uniform1f(u.fond, v.fond); tout();
      if (this.po.n && !cible) {
        const z = V.n(V.m(v.oeil, v.vers)), x = V.n(V.x([0, 1, 0], z)), y = V.x(z, x); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(this.pP.p); gl.uniformMatrix4fv(this.pP.u.VP, false, VP); gl.uniform3fv(this.pP.u.X, x); gl.uniform3fv(this.pP.u.Y, y);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.po.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.po.buf, 0, this.po.n * 12); gl.bindVertexArray(this.po.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.po.n); gl.depthMask(true); gl.disable(gl.BLEND);
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, c.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, c.s.f); gl.blitFramebuffer(0, 0, l, h, 0, 0, l, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.vide);
      const p = this.pF; gl.useProgram(p.p); gl.uniform1i(p.u.t, 0); const passe = (de, vers, monte, seuil) => { gl.bindFramebuffer(gl.FRAMEBUFFER, vers.f); gl.viewport(0, 0, vers.w, vers.h); lier(0, gl.TEXTURE_2D, de.t); gl.uniform2f(p.u.px, 1 / de.w, 1 / de.h); gl.uniform1f(p.u.monte, monte); gl.uniform1f(p.u.seuil, seuil); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      passe(c.s, c.n[0], 0, 1.05); for (let i = 1; i < c.n.length; i++) passe(c.n[i - 1], c.n[i], 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = c.n.length - 1; i > 0; i--) passe(c.n[i], c.n[i - 1], 1, 0); gl.disable(gl.BLEND);
      const q = this.pZ; gl.bindFramebuffer(gl.FRAMEBUFFER, cible ? cible.sortie : null); gl.viewport(0, 0, l, h); gl.useProgram(q.p); lier(0, gl.TEXTURE_2D, c.s.t, q.u.t); lier(1, gl.TEXTURE_2D, c.n[0].t, q.u.b);
      gl.uniform1f(q.u.expo, cible ? 1.05 : this.expo); gl.uniform1f(q.u.iris, cible ? 9 : this.iris); gl.uniform1f(q.u.temps, (v.temps * 60) % 97); gl.uniform1f(q.u.rapport, l / h); gl.uniform1f(q.u.halo, cible ? 0.12 : this.halo * 0.3); gl.uniform1f(q.u.alpha, cible ? 1 : 0); gl.uniform3fv(q.u.voile, cible ? [0, 0, 0] : this.voile); gl.uniform2fv(q.u.centre, cible ? [0.5, 0.5] : this.centre); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /** Une petite image à fond clair (pioche, gemme) pour les boutons, dessinée par le même moteur. */
    vignette(taille, remplir, vue) {
      const gl = this.gl; const c = this.creer(taille, taille); c.t = [taille, taille]; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, taille, taille); c.sortie = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, c.sortie); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); c.tx.push(t); c.fb.push(c.sortie);
      this.debut(); remplir(); this.dessiner(vue, c); const d = new Uint8Array(taille * taille * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, c.sortie); gl.readPixels(0, 0, taille, taille, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const o = document.createElement("canvas"); o.width = o.height = taille; const x = o.getContext("2d"), im = x.createImageData(taille, taille); for (let y = 0; y < taille; y++) for (let i = 0; i < taille; i++) { const a = ((taille - 1 - y) * taille + i) * 4, b = (y * taille + i) * 4, al = d[a + 3] || 1; for (let k = 0; k < 3; k++) im.data[b + k] = Math.min(255, (d[a + k] * 255) / al); im.data[b + 3] = d[a + 3]; } x.putImageData(im, 0, 0);
      for (const z of c.tx) gl.deleteTexture(z); for (const f of c.fb) gl.deleteFramebuffer(f); for (const r of c.rb) gl.deleteRenderbuffer(r); this.debut(); return o.toDataURL("image/png");
    }
  }
  g.Moteur = Moteur; g.V3 = V; g.Pose = P; g.fer = fer;
})(window);

/* Tout droit · les sons, tous fabriqués ici (aucun fichier, aucun service).
   Une pierre qui casse n'est pas une note : c'est un choc grave, un craquement sec, puis des dizaines de grains qui s'entrechoquent.
   `fabriquer` calcule ces bruits un par un, en plusieurs versions, pour qu'un coup ne sonne jamais deux fois pareil. */
(function (g) {
  const TAU = Math.PI * 2;
  /* ---------- la matière sonore ---------- */
  function atelier(fe, graine = 1) {
    let s = graine * 7919 + 13; const h = () => ((s = (s * 48271) % 2147483647) / 2147483647), b = () => h() * 2 - 1;
    const vide = (d) => new Float32Array(Math.ceil(d * fe));
    /** Un choc sourd : une note grave qui tombe. */
    const choc = (o, t, f0, f1, d, a) => { let ph = 0; const n = d * fe, i0 = Math.floor(t * fe); for (let i = 0; i < n && i0 + i < o.length; i++) { const u = i / n; ph += (TAU * (f1 + (f0 - f1) * Math.exp(-u * 7))) / fe; o[i0 + i] += Math.sin(ph) * a * Math.pow(1 - u, 2.2) * Math.min(1, i / (fe * 0.0012)); } };
    /** Un objet qui résonne : quelques fréquences qui s'éteignent, frappées par un souffle très court. */
    const corps = (o, t, modes, a, dur = 0.002) => { const i0 = Math.floor(t * fe); for (const [f, d, k] of modes) { if (f > fe * 0.45) continue; const r = Math.exp(-1 / (d * fe)), c = 2 * r * Math.cos((TAU * f) / fe), r2 = r * r, gn = a * k * Math.sin((TAU * f) / fe) * 1.6; let y1 = 0, y2 = 0; const n = Math.min(o.length - i0, Math.floor(d * fe * 7)), m = Math.max(2, Math.floor(dur * fe)); for (let i = 0; i < n; i++) { const x = i < m ? b() * (1 - i / m) : 0; const y = x * gn + c * y1 - r2 * y2; y2 = y1; y1 = y; o[i0 + i] += y; } } };
    /** Du souffle filtré (deux pôles), qui s'éteint. */
    const souffle = (o, t, d, bas, haut, a, forme = 2) => { const i0 = Math.floor(t * fe), n = d * fe; const kb = 1 - Math.exp((-TAU * haut) / fe), kh = 1 - Math.exp((-TAU * bas) / fe); let l = 0, l2 = 0, m = 0; for (let i = 0; i < n && i0 + i < o.length; i++) { l += kb * (b() - l); l2 += kb * (l - l2); m += kh * (l2 - m); o[i0 + i] += (l2 - m) * a * Math.pow(1 - i / n, forme) * Math.min(1, i / (fe * 0.0008)); } };
    /** Les grains : des dizaines de petits chocs, de plus en plus rares. C'est ce qui fait « scrounch ». */
    const grains = (o, t, d, combien, f0, f1, dg, a, decroit = 2.2) => { for (let k = 0; k < combien; k++) { const u = Math.pow(h(), decroit); const q = t + u * d; const f = f0 * Math.pow(f1 / f0, h()); const am = a * (0.25 + 0.75 * h()) * Math.pow(1 - u, 1.3); corps(o, q, [[f, dg * (0.5 + h()), 1], [f * (1.5 + h() * 0.7), dg * 0.6, 0.5]], am, 0.0006 + h() * 0.0014); } };
    /** Un « blop » : la petite bulle qui monte, quand le bloc lâche. */
    const blop = (o, t, f0, f1, d, a) => { let ph = 0; const n = d * fe, i0 = Math.floor(t * fe); for (let i = 0; i < n && i0 + i < o.length; i++) { const u = i / n; ph += (TAU * (f0 * Math.pow(f1 / f0, u))) / fe; o[i0 + i] += Math.sin(ph) * a * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 1.4; } };
    /** Même force pour tous, bords doux, une pointe de saturation pour la rondeur. */
    const finir = (o, crete, sat = 1.3) => { let m = 1e-9; for (const v of o) m = Math.max(m, Math.abs(v)); const n = o.length, q = Math.floor(fe * 0.012); const th = Math.tanh(sat); for (let i = 0; i < n; i++) { o[i] = (Math.tanh((o[i] / m) * sat) / th) * crete; if (n - i < q) o[i] *= (n - i) / q; } return o; };
    return { h, b, vide, choc, corps, souffle, grains, blop, finir };
  }

  /* Comment sonne chaque roche. `coup` : la pioche tape. `casse` : le bloc lâche. */
  const ROCHES = [
    { /* terre : mat, gras, des mottes */ coup: (A, o) => { A.choc(o, 0, 170, 82, 0.09, 0.9); A.souffle(o, 0, 0.055, 180, 1500, 2.6, 2.4); A.grains(o, 0.004, 0.085, 16, 350, 1700, 0.0035, 0.5); },
      casse: (A, o) => { A.choc(o, 0, 150, 58, 0.17, 1); A.souffle(o, 0, 0.13, 130, 1300, 3, 2); A.grains(o, 0.005, 0.3, 58, 280, 1900, 0.004, 0.55); A.blop(o, 0.012, 190, 400, 0.075, 0.42); } },
    { /* grès : sableux, sec */ coup: (A, o) => { A.choc(o, 0, 230, 120, 0.06, 0.7); A.corps(o, 0, [[620, 0.012, 1], [1150, 0.008, 0.7]], 0.9); A.souffle(o, 0, 0.07, 900, 5200, 1.3, 2.6); A.grains(o, 0.002, 0.1, 24, 1200, 4600, 0.0024, 0.34); },
      casse: (A, o) => { A.choc(o, 0, 190, 70, 0.14, 1); A.corps(o, 0, [[480, 0.02, 1], [900, 0.014, 0.8]], 0.9); A.souffle(o, 0.004, 0.24, 700, 4800, 1.25, 2.2); A.grains(o, 0.004, 0.34, 80, 900, 4600, 0.0028, 0.36); A.blop(o, 0.012, 230, 470, 0.065, 0.36); } },
    { /* granit : dur, claquant, avec du corps */ coup: (A, o) => { const k = 0.94 + A.h() * 0.12; A.choc(o, 0, 260, 120, 0.065, 1.5); A.corps(o, 0, [[430 * k, 0.02, 1], [790 * k, 0.016, 0.9], [1330 * k, 0.011, 0.8], [2240 * k, 0.007, 0.6]], 1); A.grains(o, 0.003, 0.085, 22, 900, 3900, 0.004, 0.6); },
      casse: (A, o) => { const k = 0.9 + A.h() * 0.14; A.choc(o, 0, 180, 60, 0.18, 1.1); A.corps(o, 0, [[330 * k, 0.03, 1], [610 * k, 0.024, 0.9], [1080 * k, 0.015, 0.7]], 1.1); A.souffle(o, 0, 0.09, 300, 3000, 1.6, 2.4); A.grains(o, 0.012, 0.36, 46, 600, 3300, 0.0062, 0.5, 1.7); for (let i = 0; i < 4; i++) { const t = 0.09 + A.h() * 0.24, f = 420 + A.h() * 620; A.corps(o, t, [[f, 0.013, 1], [f * 1.87, 0.009, 0.6]], 0.32); } A.blop(o, 0.014, 200, 430, 0.07, 0.36); } },
    { /* glace : claire, qui se fend */ coup: (A, o) => { const k = 0.93 + A.h() * 0.14; A.choc(o, 0, 300, 140, 0.05, 1); A.corps(o, 0, [[1180 * k, 0.03, 0.7], [1910 * k, 0.034, 0.55], [2870 * k, 0.026, 0.42], [4150 * k, 0.018, 0.26]], 0.7); A.grains(o, 0.003, 0.09, 16, 1900, 5200, 0.007, 0.22); },
      casse: (A, o) => { const k = 0.9 + A.h() * 0.16; A.choc(o, 0, 210, 85, 0.13, 0.9); A.corps(o, 0, [[820 * k, 0.04, 0.8], [1390 * k, 0.045, 0.6], [2260 * k, 0.04, 0.45], [3480 * k, 0.03, 0.28]], 0.8); A.souffle(o, 0, 0.05, 1200, 6000, 0.7, 3); A.grains(o, 0.01, 0.42, 48, 1500, 5000, 0.013, 0.26, 1.6); A.blop(o, 0.014, 300, 640, 0.06, 0.32); } },
    { /* géode : la pierre qui tinte */ coup: (A, o) => { const k = [1, 1.122, 1.26, 1.498][Math.floor(A.h() * 4)]; A.choc(o, 0, 240, 115, 0.06, 1.2); A.corps(o, 0, [[587 * k, 0.05, 0.6], [1174 * k, 0.06, 0.42], [1761 * k, 0.045, 0.3], [2790 * k, 0.03, 0.2]], 0.75); A.grains(o, 0.003, 0.08, 20, 1200, 4200, 0.005, 0.42); },
      casse: (A, o) => { const k = [1, 1.122, 1.335, 1.498][Math.floor(A.h() * 4)]; A.choc(o, 0, 180, 66, 0.16, 1); A.corps(o, 0, [[440 * k, 0.09, 0.6], [880 * k, 0.12, 0.4], [1318 * k, 0.1, 0.3], [2093 * k, 0.07, 0.18]], 0.8); A.grains(o, 0.01, 0.4, 44, 1000, 4400, 0.016, 0.26, 1.6); A.blop(o, 0.014, 220, 470, 0.07, 0.36); } },
    { /* basalte : creux, avec une braise */ coup: (A, o) => { const k = 0.93 + A.h() * 0.14; A.choc(o, 0, 200, 88, 0.09, 0.95); A.corps(o, 0, [[255 * k, 0.035, 1], [520 * k, 0.022, 0.8], [980 * k, 0.012, 0.5]], 1); A.grains(o, 0.004, 0.11, 30, 700, 3200, 0.003, 0.62); },
      casse: (A, o) => { const k = 0.9 + A.h() * 0.14; A.choc(o, 0, 150, 48, 0.24, 1.2); A.corps(o, 0, [[205 * k, 0.05, 1], [410 * k, 0.03, 0.8], [760 * k, 0.018, 0.5]], 1.1); A.souffle(o, 0.02, 0.4, 1800, 6500, 0.55, 1.6); A.grains(o, 0.01, 0.4, 60, 500, 3000, 0.005, 0.44, 1.7); A.blop(o, 0.014, 160, 360, 0.08, 0.36); } },
  ];

  /** Tous les bruits, calculés une fois : { "coup0": [versions], … } en Float32Array. */
  function fabriquer(fe) {
    const T = {}; const faire = (nom, versions, d, crete, f, sat) => { T[nom] = []; for (let v = 0; v < versions; v++) { const A = atelier(fe, v * 31 + nom.length * 7 + nom.charCodeAt(nom.length - 1)); const o = A.vide(d); f(A, o); T[nom].push(A.finir(o, crete, sat)); } };
    ROCHES.forEach((r, i) => { faire("coup" + i, 6, 0.24, 0.5, r.coup); faire("casse" + i, 6, 0.56, 0.85, r.casse, 1.7); });
    faire("fer", 5, 0.2, 0.3, (A, o) => { const k = 0.95 + A.h() * 0.1; A.corps(o, 0, [[2130 * k, 0.018, 0.7], [3420 * k, 0.026, 0.5], [5260 * k, 0.014, 0.35]], 1, 0.0008); });
    // Une gemme : une petite cloche de verre. Jouée plus haut ou plus bas pour rester dans la gamme.
    faire("cloche", 1, 1.1, 0.5, (A, o) => { for (const [f, d, a] of [[587.33, 0.3, 1], [587.33 * 2.005, 0.22, 0.5], [587.33 * 3.01, 0.11, 0.3], [587.33 * 5.4, 0.04, 0.2]]) { const n = o.length; for (let i = 0; i < n; i++) o[i] += Math.sin((TAU * f * i) / fe) * a * Math.exp(-i / (d * fe)) * Math.min(1, i / (fe * 0.0015)); } }, 0.6);
    faire("blop", 1, 0.09, 0.5, (A, o) => { A.blop(o, 0, 420, 900, 0.07, 1); }, 0.6);
    faire("boum", 3, 1.7, 0.95, (A, o) => { A.choc(o, 0, 130, 30, 0.9, 1.5); A.souffle(o, 0, 0.7, 40, 900, 7, 2.4); A.souffle(o, 0, 0.12, 400, 5000, 2.4, 2.6); A.grains(o, 0.08, 1.3, 90, 260, 2300, 0.006, 0.5, 1.5); for (let i = 0; i < 9; i++) { const f = 260 + A.h() * 700; A.corps(o, 0.2 + A.h() * 1, [[f, 0.016, 1], [f * 1.8, 0.01, 0.6]], 0.4); } }, 2.4);
    faire("pas", 4, 0.22, 0.4, (A, o) => { A.choc(o, 0, 110, 60, 0.08, 0.8); A.grains(o, 0, 0.15, 34, 500, 2600, 0.003, 0.4, 1.2); });
    faire("dent", 5, 0.09, 0.3, (A, o) => { A.corps(o, 0, [[900 + A.h() * 300, 0.006, 1], [1900, 0.004, 0.6]], 1); A.grains(o, 0.002, 0.05, 9, 900, 3000, 0.003, 0.4); });
    faire("clic", 1, 0.09, 0.4, (A, o) => { A.corps(o, 0, [[1700, 0.004, 1], [3100, 0.003, 0.6]], 1); A.corps(o, 0.028, [[1100, 0.006, 1]], 0.7); });
    faire("bois", 3, 0.16, 0.45, (A, o) => { A.corps(o, 0, [[410 + A.h() * 30, 0.02, 1], [1040, 0.012, 0.5]], 1); A.choc(o, 0, 190, 120, 0.05, 0.4); });
    faire("papier", 3, 0.2, 0.25, (A, o) => { A.souffle(o, 0, 0.17, 1600, 6500, 1.4, 1.4); A.grains(o, 0, 0.14, 20, 2200, 6000, 0.0015, 0.25, 1); });
    faire("goutte", 3, 0.3, 0.3, (A, o) => { A.blop(o, 0, 900 + A.h() * 500, 1700 + A.h() * 500, 0.035, 1); A.corps(o, 0.02, [[1500 + A.h() * 500, 0.03, 0.4]], 0.6); });
    // Les notes de la musique : une lame de bois et de métal, pincée au pouce ; une basse ronde ; une corde.
    faire("lame", 1, 1.6, 0.5, (A, o) => { for (const [f, d, a] of [[293.66, 0.5, 1], [293.66 * 2, 0.18, 0.16], [293.66 * 5.4, 0.045, 0.16], [293.66 * 8.9, 0.02, 0.07]]) for (let i = 0; i < o.length; i++) o[i] += Math.sin((TAU * f * i) / fe) * a * Math.exp(-i / (d * fe)) * Math.min(1, i / (fe * 0.002)); }, 0.5);
    faire("basse", 1, 1.4, 0.5, (A, o) => { for (const [f, d, a] of [[73.42, 0.55, 1], [146.83, 0.3, 0.4], [220.2, 0.12, 0.12]]) for (let i = 0; i < o.length; i++) o[i] += Math.sin((TAU * f * i) / fe) * a * Math.exp(-i / (d * fe)) * Math.min(1, i / (fe * 0.006)); }, 0.8);
    faire("corde", 1, 2.2, 0.5, (A, o) => { const n = Math.round(fe / 293.66), l = Float32Array.from({ length: n }, () => A.b()); for (let k = 0; k < 3; k++) for (let i = 1; i < n; i++) l[i] = (l[i] + l[i - 1]) / 2; let p = 0; for (let i = 0; i < o.length; i++) { const q = (p + 1) % n; o[i] = l[p]; l[p] = (l[p] * 0.5 + l[q] * 0.5) * 0.9965; p = q; } }, 0.6);
    return T;
  }

  /* ---------- la table de mixage ---------- */
  const PENTA = [0, 2, 4, 7, 9]; const demi = (n) => Math.pow(2, n / 12);
  /** Le n-ième degré d'une gamme de cinq notes : toujours juste, quel que soit l'ordre. */
  const degre = (n) => demi(PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));
  class Sons {
    constructor() { this.reglages = { musique: true, bruits: true, vm: 0.5, vb: 0.7 }; try { Object.assign(this.reglages, JSON.parse(localStorage.getItem("tout-droit:son") || "{}")); } catch { /* sans mémoire */ } this.der = {}; this.degre = 0; this.lieu = "camp"; }
    /** À appeler dans un geste : le navigateur ne laisse pas sonner avant. */
    ouvrir(Contexte) {
      if (this.c) { if (this.c.state !== "running" && this.c.resume) this.c.resume(); return; }
      const AC = Contexte || window.AudioContext || window.webkitAudioContext; if (!AC) return; try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch { /* pas réglable */ }
      const c = (this.c = Contexte ? Contexte : new AC({ latencyHint: "interactive" })); const T = fabriquer(c.sampleRate); this.T = {}; for (const k in T) this.T[k] = T[k].map((d) => { const b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0); return b; });
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -24; lim.ratio.value = 5; lim.attack.value = 0.003; lim.release.value = 0.16; lim.connect(c.destination);
      this.vb = c.createGain(); this.vb.connect(lim); this.vm = c.createGain(); this.vm.connect(lim);
      // La galerie : un écho court et sombre.
      const n = Math.floor(c.sampleRate * 1.5), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const u = i / n; const kf = 0.55 - 0.42 * Math.sqrt(u); l += kf * (Math.random() * 2 - 1 - l); d[i] = l * Math.pow(1 - u, 3.4) * (i < c.sampleRate * 0.012 ? 0.2 : 1); } for (const t of [0.019, 0.031, 0.047, 0.068]) d[Math.floor((t + k * 0.004) * c.sampleRate)] += 0.7 * (1 - t * 8); }
      const conv = c.createConvolver(); conv.buffer = ir; this.echo = c.createGain(); this.echo.gain.value = 0.3; this.echo.connect(conv); conv.connect(this.vb); const conv2 = c.createConvolver(); conv2.buffer = ir; this.echoM = c.createGain(); this.echoM.gain.value = 0.5; this.echoM.connect(conv2); conv2.connect(this.vm);
      // Le vent de la galerie, à peine là.
      const v = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), dv = v.getChannelData(0); let l = 0, l2 = 0; for (let i = 0; i < dv.length; i++) { l += 0.02 * (Math.random() * 2 - 1 - l); l2 += 0.05 * (l - l2); dv[i] = l2 * 6 * Math.min(1, i / 9000, (dv.length - i) / 9000); } const s = c.createBufferSource(); s.buffer = v; s.loop = true; this.vent = c.createGain(); this.vent.gain.value = 0.05; s.connect(this.vent); this.vent.connect(this.vb); s.start();
      this.regler(); this.temps = c.currentTime + 0.2; this.pas = 0;
      if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) c.suspend(); else c.resume().then(() => { this.temps = Math.max(this.temps, c.currentTime + 0.1); }); });
    }
    regler(r) { if (r) Object.assign(this.reglages, r); try { localStorage.setItem("tout-droit:son", JSON.stringify(this.reglages)); } catch { /* sans mémoire */ } if (!this.c) return; const q = this.reglages, t = this.c.currentTime; this.vb.gain.setTargetAtTime(q.bruits ? q.vb * q.vb * 0.5 : 0, t, 0.04); this.vm.gain.setTargetAtTime(q.musique ? q.vm * q.vm * 0.34 : 0, t, 0.25); }
    /** Joue un bruit. force, hauteur, place (-1 à 1), écho. `min` : pas deux fois en moins de tant de secondes. */
    jouer(nom, { f = 1, h = 1, x = 0, e = 1, dans = 0, min = 0.012, musique = false, grave = 0 } = {}) {
      const c = this.c; if (!c || c.state === "suspended") return; const t = c.currentTime + dans; if (min && t - (this.der[nom] || -9) < min) return; this.der[nom] = t;
      // Quand tout casse à la fois, chaque bruit s'efface un peu : la fin de partie n'est pas plus forte que le début.
      if (!musique) { this.foule = (this.foule || 0) * Math.exp(-Math.max(0, t - (this.fouleT || 0)) / 0.18) + f; this.fouleT = Math.max(this.fouleT || 0, t); if (this.foule > 3.5) { f *= Math.pow(3.5 / this.foule, 0.85); e *= Math.pow(3.5 / this.foule, 0.6); if (f < 0.05) return; } }
      const l = this.T[nom]; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === l.der) i = (i + 1) % l.length; l.der = i;
      const s = c.createBufferSource(); s.buffer = l[i]; s.playbackRate.value = h; const g1 = c.createGain(); g1.gain.value = f; s.connect(g1); let q = g1; if (grave) { const b = c.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = grave; g1.connect(b); q = b; } if (x && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); q.connect(p); q = p; } q.connect(musique ? this.vm : this.vb); if (e) { const r = c.createGain(); r.gain.value = e; q.connect(r); r.connect(musique ? this.echoM : this.echo); } s.start(t);
    }
    /** Traduit ce que raconte la partie. `n` : la largeur du mur, pour placer le son. */
    lire(ev, n) {
      const v = () => 0.96 + Math.random() * 0.08; const x = ev.b ? ((ev.b.x - (n - 1) / 2) / n) * 0.8 : 0;
      if (ev.t === "frappe") { this.jouer("fer", { f: 0.3, h: v(), x, e: 0.6 }); if (ev.crit) this.jouer("cloche", { f: 0.4, h: degre(3 + ev.suite) / (ev.suite > 12 ? 2 : 1), x, e: 1.4 }); }
      else if (ev.t === "touche") { const u = 1 - Math.max(0, ev.b.pv / ev.b.max); const w = ev.b.genre === "dynamite" || ev.b.genre === "porte"; if (ev.par === "feu") return; if (ev.par === "pioche") { this.jouer(w ? "bois" : "coup" + ev.b.c, { f: 0.85, h: v() * (1 + u * 0.16), x }); if (ev.b.genre === "minerai") this.jouer("cloche", { f: 0.1, h: 2 * v(), x, e: 1 }); } else if (ev.par === "foreuse") this.jouer("coup" + ev.b.c, { f: 0.16, h: 1.5 * v(), x, min: 0.09, e: 0.4 }); else if (ev.par === "marmotte") this.jouer("dent", { f: 0.6, h: v(), x }); else this.jouer("coup" + ev.b.c, { f: 0.28, h: v() * 1.1, x, min: 0.03 }); }
      else if (ev.t === "casse") { const loin = ev.par !== "pioche"; this.jouer("casse" + ev.b.c, { f: loin ? 0.6 : 1, h: v() * (loin ? 1.06 : 1), x, e: 1.2, min: loin ? 0.028 : 0.01 }); if (ev.b.genre === "dynamite") this.jouer("bois", { f: 0.8, h: 0.8, x }); }
      else if (ev.t === "gemme") { this.serie(); for (let i = 0; i < Math.min(3, ev.n); i++) this.jouer("cloche", { f: 0.42, h: degre(this.degre + i * 2), x, dans: i * 0.055, min: 0, e: 1.6 }); }
      else if (ev.t === "boum") { this.jouer("boum", { f: 1, h: 0.94 + Math.random() * 0.12, x, e: 1.4, min: 0.05 }); }
      else if (ev.t === "eclat") { this.jouer("boum", { f: 0.8, h: 1.25, e: 1.6 }); [0, 2, 4, 7].forEach((d, i) => this.jouer("cloche", { f: 0.3, h: degre(d + 2), dans: 0.05 + i * 0.06, min: 0, e: 2 })); }
      else if (ev.t === "avance") { for (let i = 0; i < 2; i++) this.jouer("pas", { f: 0.6, h: v(), dans: 0.09 + i * 0.17, min: 0, x: i ? 0.2 : -0.2 }); this.jouer("cloche", { f: 0.16, h: degre(0), dans: 0.02, min: 0, e: 2 }); this.jouer("cloche", { f: 0.16, h: degre(3), dans: 0.11, min: 0, e: 2 }); }
      else if (ev.t === "couche") [0, 2, 3, 5, 7].forEach((d, i) => this.jouer("lame", { f: 0.5, h: degre(d), dans: 0.2 + i * 0.09, min: 0, e: 2 }));
      else if (ev.t === "depart") this.jouer("clic", { f: 0.5 });
      else if (ev.t === "fleur") [0, 4, 7].forEach((d, i) => this.jouer("lame", { f: 0.5, h: degre(d + 5), x, dans: i * 0.07, min: 0, e: 2 }));
      else if (ev.t === "porte") { this.jouer("boum", { f: 0.7, h: 0.8, x, e: 2 }); [0, 2, 4, 5, 7, 9, 12].forEach((d, i) => this.jouer("cloche", { f: 0.36, h: degre(d), dans: 0.12 + i * 0.085, min: 0, e: 2.4 })); }
      else if (ev.t === "resonance") [0, 2, 4].forEach((d, i) => this.jouer("lame", { f: 0.34, h: degre(d + 3), x, dans: i * 0.05, min: i ? 0 : 0.12, e: 2.4 }));
      else if (ev.t === "echo") this.jouer("fer", { f: 0.22, h: 1.5, x, dans: 0.07, min: 0.05, e: 1.6 });
      else if (ev.t === "fore") this.jouer("dent", { f: 0.2, h: 0.55 * v(), x, min: 0.07, e: 0.4, grave: 1400 });
      else if (ev.t === "perce") { this.jouer("fer", { f: 0.6, h: 0.6, x, e: 2 }); this.jouer("boum", { f: 0.45, h: 1.5, x, e: 1.2 }); }
      else if (ev.t === "fusee") this.jouer("papier", { f: 0.6, h: 0.6, x, e: 1 });
      else if (ev.t === "comete") [9, 7, 5, 4, 2, 0].forEach((d, i) => this.jouer("cloche", { f: 0.32, h: degre(d + 5), dans: i * 0.05, min: 0, e: 2 }));
      else if (ev.t === "feu") this.jouer("papier", { f: 0.16, h: 0.55, x, min: 0.18 });
      else if (ev.t === "fin") { this.jouer("clic", { f: 0.7, h: 0.8 }); this.jouer("casse0", { f: 0.3, h: 0.5, dans: 0.05, min: 0, grave: 400 }); }
    }
    /** Chaque gemme ramassée monte d'une marche ; après un silence, on repart d'en bas. */
    serie() { const t = this.c ? this.c.currentTime : 0; this.degre = t - (this.derSerie || -9) > 1.3 ? 0 : Math.min(9, this.degre + 1); this.derSerie = t; }
    ramasser(gemme, i) { this.jouer("blop", { f: gemme ? 0.4 : 0.2, h: (gemme ? 1.3 : 0.9) * degre(i % 10) * 0.8, e: 0.3, min: 0.03 }); }
    /** La musique : quatre accords qui tournent, une lame, une basse, une corde au camp. À faire avancer à chaque image. */
    musique() {
      const c = this.c; if (!c || c.state !== "running" || !this.reglages.musique) { if (c) this.temps = Math.max(this.temps, c.currentTime + 0.1); return; }
      const camp = this.lieu === "camp", tic = camp ? 0.24 : 0.2; const ACC = [[0, 4, 7, 9], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]];
      while (this.temps < c.currentTime + 0.25) {
        const p = this.pas % 64, a = ACC[Math.floor(p / 16)], q = p % 16; const dans = this.temps - c.currentTime; const n = (nom, d, f, e = 1) => this.jouer(nom, { f: f * (0.85 + Math.random() * 0.3), h: demi(d), dans, min: 0, musique: true, e, x: (Math.random() - 0.5) * 0.4 });
        if (q === 0) n("basse", a[0], 0.9, 0.3); if (q === 10 && !camp) n("basse", a[0] + (p > 40 ? 7 : 0), 0.5, 0.3);
        if (camp) { const m = [0, null, 2, null, 1, null, 3, null, 2, null, 1, null, 3, null, 2, null][q]; if (m != null && Math.random() < 0.9) n("corde", a[m] + (m === 0 ? 0 : 12) - 12, 0.4, 1); if (q === 4 && Math.random() < 0.6) n("lame", a[2] + 12, 0.3, 2); }
        else { const m = [0, null, null, 2, null, null, 3, null, 1, null, null, 2, null, 3, null, null][q]; if (m != null) n("lame", a[m] + 12, 0.42, 1.2); if (this.reglages.vm && Math.floor(this.pas / 64) % 2 && [2, 5, 9, 12].includes(q) && Math.random() < 0.7) n("lame", a[Math.floor(Math.random() * 4)] + 24, 0.2, 2); }
        this.temps += tic * (this.pas % 2 ? 0.94 : 1.06); this.pas++;
      }
      if (!camp && Math.random() < 0.0016) this.jouer("goutte", { f: 0.25, h: 0.8 + Math.random() * 0.5, x: Math.random() * 1.6 - 0.8, e: 3 });
    }
  }
  g.Sons = Sons; g.fabriquerSons = fabriquer; g.degreSon = degre;
})(typeof window === "undefined" ? globalThis : window);

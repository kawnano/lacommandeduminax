/* Tout droit · la scène : la galerie, les blocs qui se fendent, les éclats, la pioche, les marmottes.
   Lit la partie (partie.js), pose les formes (moteur.js). */
(function (g) {
  const { V3: V, Pose: P, R } = g; const PI = Math.PI;
  const alea = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)); const lisse = (t) => t * t * (3 - 2 * t);
  const hz = () => Math.random() - 0.5;

  /* L'air de chaque couche : lumière d'ambiance, sol, brume, lanterne. */
  const AIRS = [
    { amb: [0.16, 0.13, 0.12], sol: [0.07, 0.045, 0.03], brume: [0.02, 0.012, 0.008], cle: [1, 0.74, 0.44], k: 11 },
    { amb: [0.2, 0.13, 0.1], sol: [0.1, 0.05, 0.025], brume: [0.05, 0.02, 0.008], cle: [1, 0.78, 0.5], k: 9 },
    { amb: [0.12, 0.15, 0.22], sol: [0.05, 0.06, 0.09], brume: [0.01, 0.016, 0.03], cle: [1, 0.8, 0.54], k: 11 },
    { amb: [0.13, 0.24, 0.33], sol: [0.06, 0.13, 0.2], brume: [0.02, 0.075, 0.12], cle: [1, 0.86, 0.66], k: 8 },
    { amb: [0.2, 0.12, 0.32], sol: [0.09, 0.04, 0.16], brume: [0.03, 0.01, 0.06], cle: [1, 0.78, 0.62], k: 10 },
    { amb: [0.16, 0.1, 0.1], sol: [0.24, 0.06, 0.015], brume: [0.06, 0.012, 0.004], cle: [1, 0.72, 0.42], k: 12 },
  ];
  /* Le fer de chaque pioche : sa forme, sa matière, sa couleur. */
  const FERS = [
    { long: 0.42, courbe: 0.1, epais: 0.075, large: 0.12, dos: 0, coul: [0.5, 0.54, 0.6], image: 7, bague: [0.75, 0.1, 0.06], manche: [1, 0.9, 0.75] },
    { long: 0.56, courbe: 0.17, epais: 0.12, large: 0.15, dos: 1, coul: [0.9, 0.23, 0.07], image: 7, bague: [0.4, 0.22, 0.14], manche: [1, 0.85, 0.7] },
    { long: 0.64, courbe: 0.2, epais: 0.14, large: 0.18, dos: 1, coul: [0.01, 0.6, 0.48], image: -2, bague: [0.9, 0.62, 0.25], manche: [0.8, 0.6, 0.45] },
    { long: 0.68, courbe: 0.26, epais: 0.15, large: 0.21, dos: 1, coul: [1, 0.5, 0.03], image: 7, bague: [0.75, 0.08, 0.1], manche: [0.65, 0.4, 0.3], gemme: 2 },
    { long: 0.72, courbe: 0.28, epais: 0.17, large: 0.25, dos: 1, coul: [0.85, 0.012, 0.07], image: -2, bague: [1, 0.72, 0.2], manche: [0.4, 0.22, 0.2], gemme: 3 },
    { long: 0.76, courbe: 0.3, epais: 0.18, large: 0.28, dos: 1, crans: 1, coul: [0.02, 0.66, 0.09], image: -2, bague: [1, 0.72, 0.2], manche: [0.3, 0.2, 0.18], gemme: 4 },
    { long: 0.82, courbe: 0.34, epais: 0.2, large: 0.32, dos: 1, crans: 1, coul: [0.42, 0.78, 1], image: -2, bague: [1, 0.76, 0.26], manche: [0.16, 0.14, 0.2], gemme: 5 },
  ];
  /* Au-delà, le fer prend la couleur et la forme de sa gemme ; le manche et la bague changent aussi. */
  const MANCHES = [[0.22, 0.2, 0.26], [0.55, 0.3, 0.16], [0.9, 0.82, 0.7], [0.14, 0.22, 0.2], [0.3, 0.12, 0.12]], BAGUES = [[1, 0.76, 0.26], [0.8, 0.86, 0.95], [0.75, 0.1, 0.08], [0.1, 0.5, 0.45]];
  const fers = []; const FER = (i) => (fers[i] ||= FERS[i] || (() => { const m = R.minerai(i - 1), q = i - 7; return { long: 0.72 + (q % 4) * 0.045, courbe: 0.2 + (q % 5) * 0.05, epais: 0.18 + (q % 3) * 0.02, large: 0.27 + (q % 4) * 0.022, dos: 1, crans: q % 2, coul: m.coul, image: m.forme === "pepite" ? 7 : -2, bague: BAGUES[q % 4], manche: MANCHES[q % 5], gemme: Math.max(0, i - 2) }; })());
  const HAUT = 1.36;

  class Scene {
    constructor(toile, options) {
      this.mo = new g.Moteur(toile, options); this.t = 0; this.calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.eclats = []; this.butin = []; this.nuages = []; this.anneaux = []; this.anim = new Map(); this.cam = 0; this.camV = 0; this.secousse = 0; this.pause = 0; this.lampe = 1; this.expoV = 1; this.main = [1, -0.6, 1]; this.phase = 0; this.vise = null; this.viseP = [0, 0, 0]; this.regard = [0, 0]; this.flash = [0, 0, 0, 0]; this.flashP = [0, 0, 0]; this.recul = 0; this.air = JSON.parse(JSON.stringify(AIRS[0])); this.marm = []; this.arrivees = []; this.pas = 0; this.lever = 0; this.fin = 0; this.coupA = 9; this.panneauM = -1;
      this.changerPioche(0);
    }
    brancher(partie) { this.pa = partie; this.anim.clear(); this.cam = partie.e.m; this.n = partie.mur; this.changerPioche(partie.e.pioche); this.volumeSale = true; }
    changerPioche(i) { this.pioche = i; this.mo.forme("fer", g.fer(FER(i))); }
    /** La place d'un bloc : x à droite, y en haut, la montagne vers -z. */
    lieu(b) { const n = this.n; return [b.x - (n - 1) / 2, b.y, -b.z]; }
    get centreY() { return (this.n - 1) / 2; }

    vue(l, h) {
      const n = this.n, r = l / h; const fov = r < 0.75 ? 1.28 : r < 1.2 ? 1.05 : 0.9; const demi = Math.tan(fov / 2);
      const D = Math.max((n / 2 + 0.3) / (demi * r), (n / 2 + (r > 1.2 ? 0.55 : 0.9)) / demi) + 0.4; this.D = D; this.fov = fov; this.rapport = r;
      const cy = this.centreY + (r < 0.75 ? -0.12 * n : -0.04 * n); const k = this.calme ? 0 : 1; const sx = this.secousse * hz() * k, sy = this.secousse * hz() * k; const marche = Math.sin(this.pas * PI * 2) * 0.05 * k * Math.min(1, Math.abs(this.camV));
      const o = [this.regard[0] * 0.28 + sx, cy + this.regard[1] * 0.16 + sy + Math.abs(marche) + 0.05, -this.cam + 0.5 + D]; this.oeil = o;
      this.vers = [this.regard[0] * 0.1 + sx * 0.4, cy + this.regard[1] * 0.06 + sy * 0.4, -this.cam + 0.5];
      return { oeil: o, vers: this.vers, fov };
    }
    /** Du doigt (0 à 1 dans l'écran) au bloc touché, en marchant dans la grille. */
    viser(px, py) {
      const o = this.oeil; if (!o || !this.pa) return null; const z = V.n(V.m(this.vers, o)), x = V.n(V.x(z, [0, 1, 0])), y = V.x(x, z); const t = Math.tan(this.fov / 2);
      const d = V.n(V.p(V.p(z, x, (px * 2 - 1) * t * this.rapport), y, (1 - py * 2) * t)); const n = this.n, m = this.pa.e.m; let sol = null;
      for (let c = m; c < m + 5; c++) {
        // La face avant du rang, puis l'intérieur du rang par petits pas : on touche aussi les côtés d'un trou.
        for (let s = 0; s < 6; s++) { const zz = -c + 0.5 - s * 0.19, k = (zz - o[2]) / d[2]; if (k <= 0) continue; const p = V.p(o, d, k); const bx = Math.round(p[0] + (n - 1) / 2), by = Math.round(p[1]); if (bx < 0 || by < 0 || bx >= n || by >= n) { if (s === 0 && c === m) { sol = [borne(bx, 0, n - 1), borne(by, 0, n - 1)]; } break; } const b = this.pa.bloc(bx, by, c); if (b) return { b, p: [p[0], p[1], s ? zz : -c + 0.5], direct: true }; }
        if (sol) break;
      }
      // À côté du mur ou dans un trou : le bloc debout le plus proche du doigt.
      const k = (-m + 0.5 - o[2]) / d[2], p = V.p(o, d, k); let mieux = null, md = 1e9; for (let i = 0; i < n * n; i++) { const b = this.pa.devant(i % n, Math.floor(i / n)); if (!b) continue; const l = this.lieu(b), q = Math.hypot(l[0] - p[0], l[1] - p[1]) + (b.z - m) * 0.9; if (q < md) { md = q; mieux = b; } }
      if (!mieux || md > 1.3 + n * 0.12) return null; const l = this.lieu(mieux); return { b: mieux, p: [l[0], l[1], l[2] + 0.5] };
    }
    animer(b) { let a = this.anim.get(b); if (!a) this.anim.set(b, (a = { t: 9, f: 0, dx: 0, dy: 0, e: 0 })); return a; }

    /* ---------- ce qui jaillit ---------- */
    eclat(p, v, t, image, coul, vie) { if (this.eclats.length > 420) this.eclats.shift(); this.eclats.push({ p, v, t, image, coul, r: [Math.random() * 6, Math.random() * 6], w: [hz() * 14, hz() * 14], g: Math.random(), vie, age: 0, f: Math.random() < 0.5 ? "eclat0" : "eclat1", pose: 0 }); }
    poussiere(p, t, coul, a, v = [0, 0.2, 0.3], vie = 0.7, genre = 0) { if (this.nuages.length > 260) this.nuages.shift(); this.nuages.push({ p, v, t, coul, a, vie, age: 0, rot: Math.random() * 6, w: hz() * 1.5, genre }); }
    couleurRoche(c) { return [[0.42, 0.27, 0.17], [0.85, 0.55, 0.3], [0.42, 0.48, 0.58], [0.72, 0.92, 1], [0.5, 0.3, 0.75], [0.2, 0.16, 0.17]][c]; }
    flasher(p, c, k) { this.flashP = p; this.flash = [...c, k]; }
    placeGemme(b, i) {
      const n = b.gemMax, a = i * 2.2 + b.graine * 9; const r = i === 0 ? 0.03 : 0.27 + alea(b.graine * 50 + i) * 0.07; const t = (i === 0 ? 0.4 : 0.2 + alea(b.graine * 70 + i) * 0.12) * (n > 4 ? 1.05 : 1.2);
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, t, a: a + alea(i + b.graine) * 2, b: alea(i * 3 + b.graine * 9) };
    }
    gemme(p, minerai, v) { if (this.butin.length > 90) return; this.butin.push({ p, v, minerai, age: 0, att: 0.24 + Math.random() * 0.2, r: Math.random() * 6, t: minerai < 0 ? 0.13 : 0.24, d: 0 }); }

    /* ---------- la partie raconte, la scène montre ---------- */
    lire(ev, sons) {
      const n = this.n, te = (b) => (b.genre === "dynamite" || b.genre === "porte" ? [1, 1, 1] : this.pa.teinte(b.z)), roche = (b) => { const c = this.couleurRoche(b.c), q = this.pa.teinte(b.z); return [c[0] * q[0], c[1] * q[1], c[2] * q[2]]; }, k = this.eclats.length > 260 ? 0.35 : 1;
      if (ev.t === "frappe") {
        this.coupA = 0; const l = this.lieu(ev.b), f = this.viseP; this.secousse = Math.max(this.secousse, ev.crit ? 0.05 : 0.022);
        for (let i = 0; i < 3; i++) this.poussiere([f[0], f[1], f[2] + 0.06], 0.1 + Math.random() * 0.12, roche(ev.b), 0.35, [hz() * 1.4, 0.3 + hz(), 0.9], 0.4);
        if (ev.crit) { this.flasher([f[0], f[1], f[2] + 0.5], [1, 0.8, 0.35], 2.2); this.anneaux.push({ p: [f[0], f[1], f[2] + 0.12], t: 0.75, coul: [1.6, 1.2, 0.5], age: 0, vie: 0.28 }); for (let i = 0; i < 7; i++) this.poussiere([f[0], f[1], f[2] + 0.1], 0.1 + Math.random() * 0.14, [2, 1.5, 0.6], 1, [hz() * 5, hz() * 5, 1.5 + Math.random()], 0.3, 3); }
        else for (let i = 0; i < 2; i++) this.poussiere([f[0], f[1], f[2] + 0.08], 0.05 + Math.random() * 0.05, [2.4, 1.5, 0.6], 1, [hz() * 5, hz() * 5 + 1, 1.6], 0.18, 3);
        void l;
      } else if (ev.t === "touche") {
        const b = ev.b, a = this.animer(b), l = this.lieu(b); a.t = 0; a.f = ev.par === "pioche" ? 1 : 0.6; a.dx = hz(); a.dy = hz(); a.e = 0.5; const q = ev.par === "pioche" ? this.viseP : [l[0] + hz() * 0.5, l[1] + hz() * 0.5, l[2] + 0.5];
        const c = b.genre === "dynamite" ? 8 : b.genre === "porte" ? 9 : b.c; for (let i = 0; i < (ev.par === "pioche" ? 5 : 2) * k; i++) this.eclat([q[0] + hz() * 0.2, q[1] + hz() * 0.2, q[2] + 0.05], [hz() * 3, 1 + Math.random() * 2.4, 1 + Math.random() * 2.2], 0.05 + Math.random() * 0.09, c, te(b), 0.9);
      } else if (ev.t === "casse") {
        const b = ev.b, l = this.lieu(b); this.anim.delete(b); this.volumeSale = true; const c = b.genre === "dynamite" ? 8 : b.genre === "porte" ? 7 : b.c; const loin = ev.par !== "pioche" && ev.par !== "zone" && ev.par !== "marmotte";
        this.secousse = Math.max(this.secousse, loin ? 0.05 : 0.06); if (!loin && !this.calme) this.pause = Math.max(this.pause, 0.028);
        for (let i = 0; i < (loin ? 7 : 13) * k; i++) { const o = [hz(), hz(), hz()]; const s = i < 4 ? 0.17 + Math.random() * 0.1 : 0.06 + Math.random() * 0.1; this.eclat([l[0] + o[0] * 0.75, l[1] + o[1] * 0.75, l[2] + o[2] * 0.6 + 0.1], [o[0] * 5 + hz(), 1.2 + o[1] * 4 + Math.random() * 1.4, 0.9 + Math.random() * 1.7], s, c, te(b), 0.85 + Math.random() * 0.45); }
        for (let i = 0; i < 4 * k; i++) this.poussiere([l[0] + hz() * 0.6, l[1] + hz() * 0.6, l[2] + 0.3], 0.34 + Math.random() * 0.3, roche(b), 0.34, [hz() * 1.2, 0.35, 0.8], 0.75 + Math.random() * 0.3);
        if (this.butin.length < 34) this.gemme([l[0], l[1], l[2] + 0.2], -1 - b.c, [hz() * 1.6, 2 + Math.random(), 1.4]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = this.pa.bloc(b.x + dx, b.y + dy, b.z); if (w) { const a = this.animer(w); if (a.t > 0.15) { a.t = 0.02; a.f = 0.35; a.dx = dx; a.dy = dy; } } }
      } else if (ev.t === "gemme") {
        const b = ev.b, l = this.lieu(b), c = R.minerai(b.minerai).coul; this.volumeSale = true;
        for (let i = 0; i < Math.min(6, ev.n); i++) { const o = this.placeGemme(b, b.gem + i); this.gemme([l[0] + o.x, l[1] + o.y, l[2] + 0.62], b.minerai, [o.x * 5 + hz(), 2 + Math.random() * 1.2, 1.7]); }
        this.flasher([l[0], l[1], l[2] + 0.8], c, 2.4); for (let i = 0; i < 5; i++) this.poussiere([l[0] + hz() * 0.6, l[1] + hz() * 0.6, l[2] + 0.6], 0.12 + Math.random() * 0.16, c.map((v) => v * 1.8 + 0.3), 1, [hz() * 2, hz() * 2 + 0.6, 0.8], 0.4 + Math.random() * 0.3, 3); this.poussiere([l[0], l[1], l[2] + 0.62], 0.9, c, 0.6, [0, 0, 0], 0.25, 1);
      } else if (ev.t === "boum") {
        const l = this.lieu(ev.b); this.secousse = 0.34; this.pause = this.calme ? 0 : 0.045; this.flasher([l[0], l[1], l[2] + 0.4], [1, 0.55, 0.2], 26); this.anneaux.push({ p: [l[0], l[1], l[2] + 0.6], t: 3.1, coul: [2.2, 1.1, 0.4], age: 0, vie: 0.36 });
        for (let i = 0; i < 16; i++) { const d = [hz() * 2, hz() * 2, Math.random()]; this.poussiere([l[0] + d[0] * 0.4, l[1] + d[1] * 0.4, l[2] + 0.4], 0.55 + Math.random() * 0.6, [1, 1, 1], 1, [d[0] * 2.6, d[1] * 2.6 + 0.4, d[2] * 2], 0.5 + Math.random() * 0.45, 4); }
        for (let i = 0; i < 14; i++) this.poussiere([l[0], l[1], l[2] + 0.4], 0.12, [3, 1.6, 0.5], 1, [hz() * 12, hz() * 12, 2 + Math.random() * 3], 0.45, 3);
      } else if (ev.t === "eclat") { this.secousse = 0.4; this.flasher([0, this.centreY, -this.pa.e.m + 1.4], [1, 0.9, 0.6], 40); this.anneaux.push({ p: [0, this.centreY, -this.pa.e.m + 1], t: 5, coul: [2.4, 2, 1.2], age: 0, vie: 0.5 }); }
      else if (ev.t === "avance") this.volumeSale = true;
      else if (ev.t === "fleur") { const l = this.lieu(ev.b); for (let i = 0; i < Math.min(5, ev.n); i++) this.gemme([l[0] + hz() * 0.4, l[1] + hz() * 0.4, l[2] + 0.6], 999, [hz() * 2, 2.2 + Math.random(), 1.6]); this.flasher([l[0], l[1], l[2] + 0.8], [1, 0.97, 0.85], 4); this.anneaux.push({ p: [l[0], l[1], l[2] + 0.6], t: 1.3, coul: [1.5, 1.45, 1.2], age: 0, vie: 0.35 }); for (let i = 0; i < 12; i++) this.poussiere([l[0], l[1], l[2] + 0.6], 0.1 + Math.random() * 0.14, [2, 1.9, 1.6], 1, [hz() * 4, hz() * 4 + 0.6, 1], 0.6, 3); }
      else if (ev.t === "porte") { const l = this.lieu(ev.b); this.secousse = 0.3; this.flasher([l[0], l[1], l[2] + 0.6], [1, 0.8, 0.45], 20); this.anneaux.push({ p: [l[0], l[1], l[2] + 0.6], t: 3.4, coul: [2, 1.6, 0.8], age: 0, vie: 0.5 }); for (let i = 0; i < 24; i++) this.poussiere([l[0], l[1], l[2] + 0.4], 0.16 + Math.random() * 0.12, [2.4, 1.8, 0.8], 1, [hz() * 8, hz() * 8, 1 + Math.random() * 2], 0.8, 3); }
      else if (ev.t === "resonance") { const l = this.lieu(ev.b), c = R.minerai(ev.b.minerai).coul; this.anneaux.push({ p: [l[0], l[1], -this.pa.e.m + 0.75], t: this.n * 1.5, coul: c.map((v) => v * 1.5 + 0.35), age: 0, vie: 0.42 }); }
      else if (ev.t === "echo") { const f = this.viseP; this.anneaux.push({ p: [f[0], f[1], f[2] + 0.2], t: 1.2, coul: [0.9, 0.6, 1.6], age: 0, vie: 0.24 }); }
      else if (ev.t === "fusee") { const l = this.lieu(ev.b); for (let i = 0; i < 16; i++) this.poussiere([l[0] + hz() * 0.2, l[1] + hz() * 0.2, l[2] + 1.9 - i * 0.14], 0.3 - i * 0.008, [2.6, 1.2, 0.3], 1, [hz() * 0.5, hz() * 0.5, 0.4], 0.35 + Math.random() * 0.25, 1); this.secousse = Math.max(this.secousse, 0.12); }
      else if (ev.t === "comete") { this.secousse = 0.25; this.flasher([0, this.centreY, -this.pa.e.m + 1.5], [0.7, 0.85, 1], 30); this.anneaux.push({ p: [0, this.centreY, -this.pa.e.m + 0.9], t: this.n * 2, coul: [1.2, 1.6, 2.4], age: 0, vie: 0.6 }); }
      else if (ev.t === "fore") { const l = this.lieu(ev.b); this.foreA = 0; for (let i = 0; i < 2; i++) this.poussiere([l[0] + hz() * 0.2, l[1] + hz() * 0.2, l[2] + 0.56], 0.06 + Math.random() * 0.05, [2.4, 1.4, 0.5], 1, [hz() * 5, hz() * 5, 1.8], 0.2, 3); }
      else if (ev.t === "perce") { const l = this.lieu(ev.b); this.secousse = Math.max(this.secousse, 0.2); this.flasher([l[0], l[1], l[2] + 0.7], [1, 0.85, 0.3], 14); for (let i = 0; i < 3; i++) this.anneaux.push({ p: [l[0], l[1], l[2] + 0.6 - i * 0.7], t: 1.8 - i * 0.3, coul: [2, 1.6, 0.5], age: -i * 0.05, vie: 0.35 }); }
      else if (ev.t === "marmotte") { const m = this.marm[ev.m.i]; if (m) m.coup = 0; }
      void n; void sons;
    }

    /* ---------- le temps ---------- */
    avancer(dt, etat) {
      this.t += dt; const f = (v) => 1 - Math.exp(-dt * v); if (this.pause > 0) { this.pause -= dt; dt *= 0.12; }
      const m = this.pa.e.m, dc = m - this.cam; const av = this.cam; this.cam += dc * f(7); this.camV = (this.cam - av) / Math.max(dt, 1e-3); this.pas += Math.abs(this.cam - av) * 0.9; this.secousse *= Math.exp(-dt * 9); this.coupA += dt;
      for (let i = 0; i < 2; i++) this.regard[i] += (etat.regard[i] - this.regard[i]) * f(5);
      const A = AIRS[this.pa.matiere(Math.min(m, this.pa.fin - 1))]; for (const k of ["amb", "sol", "brume", "cle"]) for (let i = 0; i < 3; i++) this.air[k][i] += (A[k][i] - this.air[k][i]) * f(1.6); this.air.k += (A.k - this.air.k) * f(1.6);
      this.flash[3] *= Math.exp(-dt * 11);
      for (const [b, a] of this.anim) { a.t += dt; a.e *= Math.exp(-dt * 13); if (a.t > 1) this.anim.delete(b); }
      const solY = -0.42, bord = this.n / 2 - 0.1;
      for (const e of this.eclats) {
        e.age += dt; if (e.pose) continue; e.v[1] -= 18 * dt; for (let i = 0; i < 3; i++) e.p[i] += e.v[i] * dt; e.r[0] += e.w[0] * dt; e.r[1] += e.w[1] * dt;
        if (e.p[1] < solY + e.t * 0.3 && e.v[1] < 0) { e.p[1] = solY + e.t * 0.3; e.v[1] *= -0.32; e.v[0] *= 0.55; e.v[2] *= 0.55; e.w[0] *= 0.5; e.w[1] *= 0.5; if (Math.abs(e.v[1]) < 0.5) e.pose = 1; }
        if (Math.abs(e.p[0]) > bord) { e.p[0] = Math.sign(e.p[0]) * bord; e.v[0] *= -0.4; }
      }
      this.eclats = this.eclats.filter((e) => e.age < e.vie + (e.pose ? 0.5 : 0));
      for (const p of this.nuages) { p.age += dt; for (let i = 0; i < 3; i++) { p.p[i] += p.v[i] * dt; p.v[i] *= Math.exp(-dt * 2.6); } p.rot += p.w * dt; if (p.genre === 3) p.v[1] -= 5 * dt; } this.nuages = this.nuages.filter((p) => p.age < p.vie);
      for (const a of this.anneaux) a.age += dt; this.anneaux = this.anneaux.filter((a) => a.age < a.vie);
      // Le butin saute, puis file vers son compteur.
      for (const b of this.butin) {
        b.age += dt; b.r += dt * 6; if (b.age < b.att) { b.v[1] -= 9 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; b.de = [...b.p]; continue; }
        b.d += dt * (2.1 + b.d * 3); const u = Math.min(1, b.d), c = this.versEcran(etat.sacs[b.minerai === 999 ? "fleur" : b.minerai < 0 ? 0 : b.minerai + 1] || etat.sacs[0] || [0.1, 0.05], 1.5); const e = u * u; b.p = V.mix(b.de, c, e); b.p[1] += Math.sin(u * PI) * 0.35 * (1 - u); b.u = u; if (u >= 1) { b.mort = 1; this.arrivees.push(b.minerai); }
      } this.butin = this.butin.filter((b) => !b.mort);
      if (this.volumeSale) { this.volumeSale = false; this.remplirVolume(); }
    }
    versEcran([px, py], dist) { const o = this.oeil; if (!o) return [0, 0, 0]; const z = V.n(V.m(this.vers, o)), x = V.n(V.x(z, [0, 1, 0])), y = V.x(x, z), t = Math.tan(this.fov / 2); return V.p(V.p(V.p(o, z, dist), x, (px * 2 - 1) * t * this.rapport * dist), y, (1 - py * 2) * t * dist); }
    versPage(p, l, h) { const o = this.oeil; const z = V.n(V.m(this.vers, o)), x = V.n(V.x(z, [0, 1, 0])), y = V.x(x, z), t = Math.tan(this.fov / 2), d = V.m(p, o), k = V.d(d, z); return [(V.d(d, x) / (k * t * this.rapport) * 0.5 + 0.5) * l, (0.5 - V.d(d, y) / (k * t) * 0.5) * h]; }
    /** Où la roche est pleine, où les gemmes éclairent : deux fois floutée pour des coins doux. */
    remplirVolume() {
      const M = this.mo, [X, Y, Z] = M.vD, n = this.n, m = this.pa.e.m, ox = -(n - 1) / 2 - 3, oy = -3, oz = -(m + 6); M.volO = [ox, oy, oz]; const lum = (this.lum ||= new Float32Array(X * Y * Z * 3)), tmp = (this.tmp ||= new Float32Array(X * Y * Z * 3)); lum.fill(0); const d = M.vol; let o = 0; const feu = (r, k) => { const t = this.pa.teinte(r); lum[o * 3] = k * t[0]; lum[o * 3 + 1] = k * 0.2 * t[1]; lum[o * 3 + 2] = k * Math.max(0, t[2] - t[0]); };
      for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
        o = (k * Y + j) * X + i; const bx = i - 3, by = j - 3, z = -(oz + k); let plein = bx < 0 || by < 0 || bx >= n || by >= n; const b = !plein && z >= m ? this.pa.bloc(bx, by, z) : null; if (z > m + 4 && !plein) plein = true; if (b) plein = true; d[o * 4 + 3] = plein ? 255 : 0;
        if (b && b.genre === "minerai" && b.gem) { const c = R.minerai(b.minerai).coul, s = 0.5 + 0.5 * (b.gem / b.gemMax); for (let q = 0; q < 3; q++) lum[o * 3 + q] = c[q] * 1.7 * s; } else if (b && b.genre === "porte") { lum[o * 3] = 0.3; lum[o * 3 + 1] = 0.22; lum[o * 3 + 2] = 0.1; } else if (b && b.genre === "fleur") { lum[o * 3] = lum[o * 3 + 1] = 0.4; lum[o * 3 + 2] = 0.3; } else if (b && b.genre === "dynamite") { lum[o * 3] = 0.22; lum[o * 3 + 1] = 0.04; } else if (b && b.c === 5) feu(b.z, 0.42); else if (plein && this.pa.matiere(borne(z, this.pa.e.base, this.pa.fin - 1)) === 5) feu(borne(z, this.pa.e.base, this.pa.fin - 1), 0.3);
      }
      for (let t = 0; t < 3; t++) for (const [pas, len] of [[1, X], [X, Y], [X * Y, Z]]) { tmp.set(lum); const tot = X * Y * Z; for (let o = 0; o < tot; o++) { const c = Math.floor(o / pas) % len; for (let q = 0; q < 3; q++) { const a = c > 0 ? tmp[(o - pas) * 3 + q] : 0, b = c < len - 1 ? tmp[(o + pas) * 3 + q] : 0; lum[o * 3 + q] = tmp[o * 3 + q] * 0.5 + (a + b) * 0.25; } } }
      for (let o = 0; o < X * Y * Z; o++) for (let q = 0; q < 3; q++) d[o * 4 + q] = Math.min(255, Math.sqrt(lum[o * 3 + q]) * 255);
      M.envoyerVolume();
    }

    /* ---------- poser ---------- */
    poserPioche(m, i, lueur = 0) {
      const M = this.mo, f = FER(i), g2 = f.gemme, x = (nom, q, im, c, e = 0) => M.poser(nom, P.fois(m, q), im, 0.13, 0, e, c[0], c[1], c[2], lueur);
      x("tube", P.suite(P.va(0, -0.16, 0), P.ech(0.105, HAUT + 0.3, 0.13)), 6, f.manche); x("tube", P.suite(P.va(0, -0.2, 0), P.ech(0.15, 0.1, 0.175)), -1, f.bague); x("fer", P.va(0, HAUT, 0), f.image, f.coul, f.image === -2 ? 0.05 : 0);
      x("pave", P.suite(P.va(0, HAUT, 0.0), P.ech(f.epais + 0.09, f.large + 0.09, 0.2)), 7, f.bague); x("tube", P.suite(P.va(0, HAUT - 0.24, 0), P.ech(0.15, 0.07, 0.175)), 7, f.bague); if (i === 0) { x("tube", P.suite(P.va(0, 0.62, 0), P.ech(0.125, 0.18, 0.15)), -1, [0.95, 0.75, 0.1]); }
      if (g2 != null) for (const s of [1, -1]) x("brillant", P.suite(P.va(s * (f.epais / 2 + 0.05), HAUT, 0), P.rz(-s * PI / 2), P.ech(0.17)), -2, R.minerai(g2).coul);
    }
    poserMain(m) {
      const M = this.mo, peau = [0.52, 0.27, 0.155], x = (nom, q, im, c) => M.poser(nom, P.fois(m, q), im, 0.3, 0, 0, c[0], c[1], c[2], 0);
      x("boule", P.suite(P.va(0.05, 0.1, 0.02), P.ech(0.31, 0.33, 0.34)), -1, peau); for (let i = 0; i < 4; i++) x("boule", P.suite(P.va(-0.045, 0.0 + i * 0.078, -0.12 + 0.01 * Math.abs(i - 1.5)), P.rz(0.1), P.ech(0.22, 0.1, 0.15)), -1, peau); x("boule", P.suite(P.va(-0.08, 0.25, 0.06), P.rz(0.9), P.ech(0.1, 0.2, 0.11)), -1, peau);
      x("boule", P.suite(P.va(0.15, -0.01, 0.17), P.rx(1.15), P.rz(-0.6), P.ech(0.4, 0.2, 0.4)), 11, [0.95, 0.9, 0.82]); x("boule", P.suite(P.va(0.24, -0.07, 0.34), P.rx(1.15), P.rz(-0.6), P.ech(0.42, 0.62, 0.42)), 11, [0.03, 0.34, 0.12]);
    }
    outil(dt) {
      const e = this.vise, f = (v) => 1 - Math.exp(-dt * v), n = this.n, t = this.t; const k = borne(0.62 + n * 0.09, 0.85, 1.3); let a, cible;
      if (e) {
        const s = (this.viseP = V.mix(this.viseP, e.p, f(this.arme ? 26 : 200))); this.arme = 1; const A = this.phase; /* 0 : le coup vient de tomber ; 1 : il retombe */
        const rebond = A < 0.4 ? Math.sin((A / 0.4) * PI * 0.5) * 0.62 : A < 0.62 ? 0.62 + (A - 0.4) / 0.22 * 0.3 : 0.92 * (1 - Math.pow((A - 0.62) / 0.38, 2.4)); a = -0.42 + rebond * 1.5;
        const strike = P.suite(P.ry(-0.34), P.rz(0.55), P.rx(-0.42), P.ech(k)); const bout = P.pt(strike, [0, HAUT - FER(this.pioche).courbe, -FER(this.pioche).long * 0.95]); cible = [s[0] - bout[0], s[1] - bout[1], s[2] - bout[2] + rebond * 0.12]; this.main = V.mix(this.main, cible, f(24));
      } else {
        this.arme = 0; const bas = this.versEcran(this.rapport < 0.75 ? [0.72, 0.7] : [0.68, 0.84], this.D * 0.6); cible = [bas[0], bas[1] + Math.sin(t * 1.7) * 0.03, bas[2]]; this.main = V.mix(this.main, cible, f(8)); a = 0.35 + Math.sin(t * 1.7 + 0.6) * 0.03; if (this.angle != null) a = this.angle + (a - this.angle) * f(9);
      }
      this.angle = a; const m = P.suite(P.va(...this.main), P.ry(-0.34), P.rz(0.55), P.rx(a), P.ech(k)); this.poserPioche(m, this.pioche); this.poserMain(m);
    }
    poserMarmottes(dt) {
      const K = (i) => (i % 3) - 1 + (i > 2 ? 0.45 : 0);
      const M = this.mo; const l = this.pa.marmottes; const f = (v) => 1 - Math.exp(-dt * v);
      l.forEach((m, i) => {
        const o = (this.marm[i] ||= { p: [K(i), -0.3, -this.cam + 1.4], coup: 9, s: 0 }); o.coup += dt; const b = m.cible && m.cible.pv > 0 && m.cible.z >= this.pa.e.m ? m.cible : null; const c = b ? this.lieu(b) : [K(i) * 0.9, -0.12, -this.cam + 1.3]; const but = b ? [c[0] + K(i) * 0.06, c[1] - 0.16, c[2] + 0.78] : c; const d = Math.hypot(but[0] - o.p[0], but[1] - o.p[1]); o.p = V.mix(o.p, but, f(7)); o.s = Math.min(1, o.s + dt * 3);
        const saut = Math.min(0.35, d * 0.3), mord = o.coup < 0.24 ? Math.sin((o.coup / 0.24) * PI) : 0; const q = P.suite(P.va(o.p[0], o.p[1] + saut, o.p[2] - mord * 0.16), P.ry(PI + (b ? 0.25 * K(i) : 0.3)), P.rx(-mord * 0.35), P.ech(0.62 * o.s)); const x = (nom, r, im, c) => M.poser(nom, P.fois(q, r), im, 0.4, 0, 0, c[0], c[1], c[2], 0); const br = [0.2, 0.085, 0.032], cl = [0.46, 0.27, 0.13];
        x("boule", P.suite(P.va(0, 0, 0), P.ech(0.74, 0.86, 0.64)), -1, br); x("boule", P.suite(P.va(0, -0.04, 0.12), P.ech(0.52, 0.64, 0.5)), -1, cl); x("boule", P.suite(P.va(0, 0.5, 0.06), P.ech(0.6, 0.5, 0.56)), -1, br); x("boule", P.suite(P.va(0, 0.42, 0.28), P.ech(0.34, 0.24, 0.26)), -1, cl); x("boule", P.suite(P.va(0, 0.49, 0.41), P.ech(0.12, 0.08, 0.08)), -1, [0.05, 0.03, 0.03]); x("pave", P.suite(P.va(0, 0.31 - mord * 0.03, 0.38), P.ech(0.12, 0.13, 0.05)), -1, [1, 0.98, 0.9]);
        for (const s of [1, -1]) { x("boule", P.suite(P.va(s * 0.24, 0.7, -0.02), P.ech(0.16, 0.18, 0.1)), -1, br); x("boule", P.suite(P.va(s * 0.15, 0.56, 0.3), P.ech(0.09, 0.11, 0.07)), -1, [0.03, 0.02, 0.02]); x("boule", P.suite(P.va(s * 0.3, 0.02 + mord * 0.1, 0.3), P.rx(-0.9), P.ech(0.16, 0.34, 0.16)), -1, br); x("boule", P.suite(P.va(s * 0.2, -0.42, 0.14), P.ech(0.22, 0.14, 0.34)), -1, [0.3, 0.17, 0.09]); }
        x("boule", P.suite(P.va(0, -0.2, -0.38), P.rx(0.9), P.ech(0.22, 0.22, 0.5)), -1, [0.3, 0.17, 0.09]); x("boule", P.suite(P.va(0, 0.66, 0.02), P.ech(0.56, 0.34, 0.54)), -1, [0.98, 0.72, 0.08]); x("tube", P.suite(P.va(0, 0.63, 0.04), P.ech(0.66, 0.045, 0.66)), -1, [0.98, 0.72, 0.08]); x("boule", P.suite(P.va(0, 0.76, 0.27), P.ech(0.13)), -1, [1.6, 1.4, 1]);
      }); this.marm.length = l.length;
    }
    /** La foreuse : un coffre jaune sur un mât, son foret qui tourne, son phare. */
    poserForeuse(dt) {
      const s = this.pa.s; if (!s.foreuse) { this.fo = null; return; } const M = this.mo, f = (v) => 1 - Math.exp(-dt * v), n = this.n, m = this.pa.e.m; const F = this.pa.foret, b = F && F.cible && F.cible.pv > 0 && F.cible.z >= m ? F.cible : null; const o = (this.fo ||= { p: [n / 2 - 0.6, 0.1, -this.cam + 1.7], a: 0 }); this.foreA = (this.foreA ?? 9) + dt; const mord = this.foreA < 0.4 ? 1 : 0;
      const l = b ? this.lieu(b) : [n / 2 - 0.7, 0.1, -m + 0.3]; const but = [l[0], l[1], l[2] + (b ? 0.98 : 1.4)]; o.p = V.mix(o.p, but, f(9)); o.a += dt * (mord ? 26 : 6); const k = s.tete === 9 ? 1.5 : s.tete === 5 ? 1.25 : 1; const tr = mord && !this.calme ? Math.sin(this.t * 90) * 0.012 : 0; const [x, y, z] = [o.p[0] + tr, o.p[1], o.p[2]]; const J = [1, 0.62, 0.03], N = [0.045, 0.04, 0.04], G = [0.55, 0.58, 0.62];
      const pose = (nom, q, im, c, e = 0) => M.poser(nom, P.fois(P.va(x, y, z), q), im, 0.3, 0, e, c[0], c[1], c[2], 0); const T = P.fois(P.va(0, 0, -0.1), P.fois(P.rx(-PI / 2), P.ry(o.a)));
      pose("foret", P.fois(T, P.ech(0.44 * k, 0.46, 0.44 * k)), 7, G); for (let i = 0; i < 3; i++) { const a = (i * PI * 2) / 3; pose("pave", P.fois(T, P.suite(P.ry(a), P.va(0.15 * k, 0.12 + i * 0.08, 0), P.ech(0.13, 0.05, 0.09))), -1, J); }
      pose("tube", P.suite(P.rx(-PI / 2), P.va(0, 0.02, 0), P.ech(0.34, 0.12, 0.34)), 7, N); pose("pave", P.suite(P.va(0, 0.02, 0.22), P.ech(0.42, 0.4, 0.42)), -1, J); for (const q of [-0.1, 0.1]) pose("pave", P.suite(P.va(q, 0.02, 0.22), P.rz(0.35), P.ech(0.07, 0.42, 0.43)), -1, N); pose("pave", P.suite(P.va(0, 0.25, 0.26), P.ech(0.24, 0.12, 0.3)), -1, N); pose("boule", P.suite(P.va(0, 0.28, 0.08), P.ech(0.13)), -1, [1.8, 1.6, 1.1], 0.3); pose("tube", P.suite(P.va(0.15, 0.18, 0.36), P.ech(0.07, 0.26, 0.07)), 7, G);
      const bas = -0.42; M.poser("tube", P.suite(P.va(x, bas, z + 0.24), P.ech(0.12, Math.max(0.05, y - 0.18 - bas), 0.12)), 7, 0.2, 0, 0, ...G, 0); for (const q of [-1, 1]) M.poser("pave", P.suite(P.va(x + q * 0.2, bas + 0.07, z + 0.24), P.ech(0.13, 0.15, 0.55)), -1, 0.2, 0, 0, ...N, 0); M.poser("pave", P.suite(P.va(x, bas + 0.13, z + 0.24), P.ech(0.34, 0.09, 0.34)), -1, 0.2, 0, 0, ...J, 0);
      if (mord && Math.random() < 0.3) this.poussiere([x + 0.15, y + 0.5, z + 0.36], 0.1 + Math.random() * 0.1, [0.6, 0.6, 0.6], 0.3, [hz() * 0.3, 0.9, 0.3], 0.6);
    }
    poserGalerie() {
      const M = this.mo, n = this.n, m0 = Math.floor(this.cam - this.D) - 1, m1 = this.pa.e.m + 4; const c = (n - 1) / 2;
      for (let z = m0; z <= m1; z++) {
        const zz = borne(z, this.pa.e.base, this.pa.fin - 1), cz = this.pa.matiere(zz), te = this.pa.teinte(zz); const loin = z > this.pa.e.m;
        for (let y = -1; y <= n; y++) for (let x = -1; x <= n; x++) {
          if (x >= 0 && y >= 0 && x < n && y < n) continue; if (loin && (x < 0 || x >= n) && (y < 0 || y >= n)) continue; const gr = alea(x * 7.3 + y * 13.1 + z * 3.7), g2 = alea(gr * 91 + 3), dedans = 0.02 + gr * 0.12;
          const px = x - c + (x < 0 ? dedans : x >= n ? -dedans : 0), py = y + (y >= n ? -dedans : y < 0 ? gr * 0.05 : 0); const s = 1.02 + g2 * 0.05; M.poser("bloc", [s, 0, 0, px, 0, s, 0, py, 0, 0, s, -z], cz, g2, 0, 0, 0.94 * te[0], 0.94 * te[1], 0.94 * te[2], 0);
        }
      }
      // Les étais, tous les quatre mètres, et la lanterne pendue au dernier.
      const pas = 4; const dernier = Math.floor((this.pa.e.m - 1.2) / pas) * pas; const bo = [1, 0.92, 0.82];
      for (let z = dernier; z > m0; z -= pas) { if (z < 0) break; const Z = -z - 0.1, l = n / 2 - 0.13; for (const s of [1, -1]) M.poser("pave", P.suite(P.va(s * l, c, Z), P.rz(s * 0.02), P.ech(0.2, n + 0.1, 0.24)), 6, 0.2, 0, 0, ...bo, 0); M.poser("pave", P.suite(P.va(0, n - 0.62, Z), P.rz(PI / 2), P.ech(0.24, n + 0.2, 0.28)), 6, 0.2, 0, 0, ...bo, 0); for (const s of [1, -1]) M.poser("pave", P.suite(P.va(s * (l - 0.3), n - 0.95, Z), P.rz(s * -PI / 4), P.ech(0.13, 0.75, 0.16)), 6, 0.6, 0, 0, ...bo, 0); }
      // Le panneau de sentier : la distance parcourue, comme en randonnée.
      const zp = Math.floor(this.pa.e.m / 6) * 6; if (zp > 0 && this.pa.e.m - zp < 2) { if (this.panneauM !== zp) { this.panneauM = zp; this.ecrirePanneau(zp); } const w = Math.min(0.95, n * 0.24), h = w * 0.5, X = -n / 2 + w / 2 + 0.1, Z = -zp + 0.7; M.poser("pave", P.suite(P.va(X - w * 0.22, 0.05, Z - 0.09), P.ech(0.09, 1.25, 0.09)), 6, 0.2, 0, 0, ...bo, 0); M.poser("pave", P.suite(P.va(X, 0.5, Z), P.ry(0.3), P.rz(0.035), P.ech(w, h, 0.07)), 10, 0.1, 0, 0.08, 1, 1, 1, 0); }
    }
    ecrirePanneau(m) {
      const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#ffcf1a"; x.fillRect(0, 0, 256, 256); x.strokeStyle = "#17130a"; x.lineWidth = 9; x.strokeRect(14, 16, 228, 224); x.fillStyle = "#17130a"; x.textAlign = "center"; x.textBaseline = "middle"; x.save(); x.translate(128, 134); x.scale(0.62, 1.3); x.font = "120px Dela, sans-serif"; x.fillText(m + " m", 0, 0); x.restore();
      this.mo.ecrire(c, 10);
    }
    /** Un edelweiss : des pétales de feutre, un coeur jaune. */
    poserFleur(m, lueur = 0) {
      const M = this.mo; for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, l = i % 3 ? 0.29 : 0.35; M.poser("boule", P.fois(m, P.suite(P.rz(a), P.rx(-0.32), P.va(0, l * 0.72, 0.04), P.ech(0.17, l, 0.06))), -1, 0.8, 0, 0.12, 0.93, 0.95, 0.86, lueur); }
      for (let i = 0; i < 7; i++) { const a = i * 1.05, q = i ? 0.085 : 0; M.poser("boule", P.fois(m, P.suite(P.va(Math.cos(a) * q, Math.sin(a) * q, 0.1), P.ech(0.095))), -1, 0.6, 0, 0.1, 0.98, 0.66, 0.06, lueur); }
    }
    poserFeu(b, x, y, z) {
      const M = this.mo, t = this.t, k = Math.min(1, b.feu); M.nuage(x, y, z + 0.06, 1.05, 1.5, 0.34, 0.03, 0.62 * k, 1);
      for (let i = 0; i < 5; i++) { const u = (t * (1.1 + alea(i + b.graine) * 0.8) + alea(i * 7 + b.graine * 31)) % 1, a = alea(i * 3 + b.graine * 17) - 0.5; M.nuage(x + a * 0.8 + Math.sin(t * 6 + i) * 0.04, y - 0.42 + u * 0.95, z + 0.1, 0.34 * (1 - u) + 0.05, 2.6, 0.45 + 0.4 * (1 - u), 0.05, (1 - u) * 0.75 * k, i % 2 ? 4 : 1, t * 2 + i); }
    }
    /** La porte cachée : une dalle taillée, cerclée de laiton, avec l'emblème de la carte qu'elle garde. */
    ecrirePorte(id, css) {
      const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); const f = x.createRadialGradient(128, 128, 20, 128, 128, 180); f.addColorStop(0, "#51402f"); f.addColorStop(1, "#231a13"); x.fillStyle = f; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = "#0008"; x.lineWidth = 3; for (const y of [64, 128, 192]) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); }
      x.strokeStyle = "#c79a3a"; x.lineWidth = 17; x.strokeRect(17, 17, 222, 222); x.strokeStyle = "#ffe39a"; x.lineWidth = 3; x.strokeRect(11, 11, 234, 234); x.fillStyle = "#ffe39a"; for (const [a, b] of [[17, 17], [239, 17], [17, 239], [239, 239]]) { x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); }
      x.fillStyle = "#130d08"; x.beginPath(); x.arc(128, 128, 82, 0, 7); x.fill(); x.strokeStyle = css; x.lineWidth = 6; x.stroke(); x.save(); x.translate(70, 70); x.scale(116 / 24, 116 / 24); x.fillStyle = css; x.fill(new Path2D(g.ICONES[id]), "evenodd"); x.restore(); this.mo.ecrire(c, 9);
    }
    poserMur() {
      const M = this.mo, m = this.pa.e.m, t = this.t; const vb = this.vise && this.vise.b;
      for (const [z, r] of this.pa.rangs) for (const b of r) {
        if (!b) continue; const p = this.lieu(b), a = this.anim.get(b); const g1 = b.graine, sx = 0.972, dz = (g1 - 0.5) * 0.16 + (alea(g1 * 33) - 0.5) * 0.06, ton = 0.84 + alea(g1 * 57) * 0.3; let e = 1, ez = 1, px = p[0], py = p[1], pz = p[2] + dz, rx = 0, ry = 0, ecl = 0;
        if (a) { const q = Math.exp(-a.t * 15) * a.f; e = 1 - 0.09 * q; ez = 1 - 0.05 * q; pz -= 0.13 * q; const tr = Math.exp(-a.t * 11) * Math.sin(a.t * 70) * a.f; px += tr * a.dx * 0.05; py += tr * a.dy * 0.05; rx = tr * a.dy * 0.05; ry = -tr * a.dx * 0.05; ecl = a.e * a.f; }
        if (b === vb) ecl += 0.07; const im = b.genre === "dynamite" ? 8 : b.genre === "porte" ? 9 : b.c; const fissure = b.pv < b.max ? Math.pow(1 - b.pv / b.max, 0.75) * 0.82 + 0.16 : 0; const s = sx * e; if (fissure > 0.7 && !this.calme) { px += Math.sin(t * 60 + g1 * 9) * 0.004; }
        const pose = rx || ry ? P.suite(P.va(px, py, pz), P.rx(rx), P.ry(ry), P.ech(s, s, sx * ez)) : [s, 0, 0, px, 0, s, 0, py, 0, 0, sx * ez, pz]; const loin = z - m; const te = im > 7 ? [1, 1, 1] : this.pa.teinte(b.z); M.poser("bloc", pose, im, im === 9 ? 0 : g1, fissure, 0, im === 9 ? 1.1 : ton * te[0], im === 9 ? 1.1 : ton * te[1], im === 9 ? 1.1 : ton * te[2], ecl); void loin;
        if (b.feu > 0) this.poserFeu(b, px, py, pz + 0.5); if (b.genre === "fleur") this.poserFleur(P.suite(P.va(px, py, pz + 0.5), P.rx(Math.sin(t * 1.3 + g1 * 9) * 0.05), P.ry(Math.sin(t * 1.7 + g1 * 5) * 0.06), P.ech(0.86 * e)), ecl);
        if (b.genre === "porte") { const q = b.arbre ? R.ARBRES.find((o) => o.id === b.arbre).css : "#fff3c8", h = [1, 3, 5].map((i) => Math.pow(parseInt(q.slice(i, i + 2), 16) / 255, 2.2)); if (this.porteVue !== (b.arbre || "fleur")) { this.porteVue = b.arbre || "fleur"; this.ecrirePorte(this.porteVue, q); } const k = 0.75 + 0.25 * Math.sin(t * 2.6); M.nuage(px, py, pz + 0.56, 1.5, h[0], h[1], h[2], 0.13 * k, 1); M.nuage(px + Math.sin(t) * 0.3, py + Math.cos(t * 1.3) * 0.3, pz + 0.7, 0.16 * k, 2, 2, 2, 1, 3, t * 0.4); }
        if (b.genre === "minerai") { const c = R.minerai(b.minerai), nom = R.minerai(b.minerai).forme; for (let i = 0; i < b.gem; i++) { const o = this.placeGemme(b, i); const q = P.suite(P.va(px + o.x * e, py + o.y * e, pz + 0.47 * ez), P.rz(o.a), P.rx(nom === "cristal" ? 1.15 + o.b * 0.35 : 0.4 + o.b * 1.5), P.ry(o.b * 3), P.ech(o.t * (nom === "cristal" ? 1.05 : nom === "brillant" ? 0.88 : 0.95) * (1 + ecl * 0.12))); M.poser(nom, q, -2, alea(g1 * 9 + i), 0, 0, ...c.coul, ecl * 0.3); } for (let i = 0; i < 5; i++) { const w = g1 * 9 + i * 1.26 + 0.6, d = 0.24 + alea(g1 * 41 + i) * 0.15, q = 0.07 + alea(g1 * 23 + i) * 0.055; M.poser(nom, P.suite(P.va(px + Math.cos(w) * d * e, py + Math.sin(w) * d * e, pz + 0.485 * ez), P.rz(w), P.rx(i), P.ech(q)), -2, alea(i + g1), 0, 0, ...c.coul, 0); } const v = Math.sin(t * 2.1 + g1 * 30); if (v > 0.86) { const o = this.placeGemme(b, Math.floor(alea(Math.floor((t * 2.1 + g1 * 30) / 6.283)) * b.gem)); M.nuage(px + o.x, py + o.y, pz + 0.72, 0.2 * (v - 0.86) * 7, 1.4, 1.4, 1.4, 1, 3, 0.2); } }
      }
      const f = this.pa.faible; if (f && f.b && f.b.pv > 0) { const p = this.lieu(f.b), k = 0.17 + Math.sin(t * 11) * 0.025; const x = p[0] + Math.cos(f.a) * f.r, y = p[1] + Math.sin(f.a) * f.r; M.nuage(x, y, p[2] + 0.6, k * 1.7, 2.2, 1.5, 0.5, 1, 3, t * 1.2); M.nuage(x, y, p[2] + 0.6, k * 1.6, 1.6, 0.9, 0.25, 0.75, 1); M.nuage(x, y, p[2] + 0.6, k * (0.7 + 0.25 * Math.sin(t * 9)), 2, 1.5, 0.7, 0.9, 2); }
    }
    /** Le point faible est-il sous le doigt ? */
    surFaible(v) { const f = this.pa.faible; if (!f || !f.b || !v || v.b !== f.b) return false; const p = this.lieu(f.b); return Math.hypot(v.p[0] - p[0] - Math.cos(f.a) * f.r, v.p[1] - p[1] - Math.sin(f.a) * f.r) < 0.24 + this.n * 0.02; }

    dessiner(l, h, dt, etat) {
      const M = this.mo; M.tailler(l, h); M.debut(); const v = this.vue(l, h); this.vise = etat.vise; this.phase = etat.phase;
      this.poserGalerie(); this.poserMur(); this.poserMarmottes(dt); this.poserForeuse(dt); if (!etat.sansPioche) this.outil(dt);
      for (const e of this.eclats) { const r = e.age > e.vie - 0.25 ? borne((e.vie + (e.pose ? 0.5 : 0) - e.age) / 0.5, 0, 1) : 1; if (r <= 0) continue; M.poser(e.f, P.suite(P.va(...e.p), P.rx(e.r[0]), P.ry(e.r[1]), P.ech(e.t * 1.9 * r)), e.image, e.g, 0, 0, ...e.coul, 0); }
      for (const b of this.butin) { const s = b.t * (b.u ? 1 - 0.62 * b.u * b.u : 1); if (b.minerai === 999) { this.poserFleur(P.suite(P.va(...b.p), P.ry(b.r * 0.4), P.rx(0.2), P.ech(s * 2.2)), 0.1); M.nuage(...b.p, s * 2, 1, 0.95, 0.7, 0.3, 1); } else if (b.minerai < 0) M.poser("bloc", P.suite(P.va(...b.p), P.ry(b.r), P.rx(0.4), P.ech(s)), -1 - b.minerai, 0.3, 0, 0.1, 1.15, 1.15, 1.15, 0); else { M.poser(R.minerai(b.minerai).forme, P.suite(P.va(...b.p), P.ry(b.r), P.rx(0.5), P.ech(s)), -2, b.r, 0, 0, ...R.minerai(b.minerai).coul, 0); const c = R.minerai(b.minerai).coul; M.nuage(...b.p, s * 1.5, c[0], c[1], c[2], 0.35, 1); } }
      for (const p of this.nuages) { const u = p.age / p.vie; if (p.genre === 0) { const al = p.a * (1 - u) * Math.min(1, u * 8); const lu = 0.22 + this.lampe * 0.32; M.nuage(...p.p, p.t * (0.7 + u * 1.1), p.coul[0] * lu, p.coul[1] * lu, p.coul[2] * lu, al, 0, p.rot); } else if (p.genre === 4) M.nuage(...p.p, p.t * (0.55 + 0.9 * Math.sqrt(u)), 1, 1, 1, 1 - u, 4, p.rot); else M.nuage(...p.p, p.t * (p.genre === 3 ? 1 - u : 1), ...p.coul, p.a * (1 - u), p.genre, p.rot); }
      for (const a of this.anneaux) { if (a.age < 0) continue; const u = a.age / a.vie; M.nuage(...a.p, a.t * (0.25 + 0.75 * Math.sqrt(u)), ...a.coul, 1 - u, 2); }
      // Des poussières qui flottent dans la lumière.
      for (let i = 0; i < 26; i++) { const s = alea(i + 1), s2 = alea(i * 3 + 7); const z = ((s * 9 + this.t * 0.05 + this.cam) % this.D); M.nuage((s2 - 0.5) * this.n * 0.95 + Math.sin(this.t * 0.4 + i) * 0.15, ((alea(i * 5) * this.n + this.t * 0.06 * (0.5 + s)) % this.n) - 0.4, -this.cam + 0.6 + this.D - z, 0.016 + s * 0.012, 1, 0.8, 0.5, 0.35 * this.lampe, 1); }
      const ba = this.calme ? 0 : 1, n = this.n; const L = this.lampe * (etat.vacille && !this.calme ? 0.72 + 0.28 * Math.sin(this.t * 31) * Math.sin(this.t * 13.7) : 1); const lx = this.oeil[0] - n * 0.42 + Math.sin(this.t * 1.1) * 0.05 * ba, lz = -this.cam + 0.5 + Math.min(this.D * 0.7, 1.5 + n * 0.45), ly = n - 0.72; const lan = [lx, ly, lz];
      if (this.pa.comete > 0 && etat.vise) this.flasher([0, this.centreY, -this.pa.e.m + 1.6], [0.55, 0.75, 1], 5 + 2 * Math.sin(this.t * 20) * ba);
      const A = this.air, vise = this.vise ? this.viseP : [this.regard[0] * n * 0.4, this.centreY, -this.cam + 0.5]; const fr = V.n(V.m(vise, V.p(this.oeil, [0, 0.25, 0])));
      const cle = 0.2; M.dessiner({ ...v, cleP: lan, cleV: [n * 0.06, this.centreY - 0.1, -this.cam], cleA: 1.75, cleD: V.n(V.m(vise, lan)), cleC: A.cle.map((c) => c * A.k * L * cle), frD: fr, frC: [1.0, 0.95, 0.84].map((c) => c * 0.42 * L), flP: this.flashP, flC: this.flash.slice(0, 3).map((c) => c * this.flash[3]), amb: A.amb.map((c) => c * (0.35 + 0.65 * L) * 0.8), sol: A.sol.map((c) => c * (0.35 + 0.65 * L) * 0.8), brume: A.brume, temps: this.t, fond: -this.cam + 0.5 });
    }
    /** Les petites images des boutons : les pioches et les gemmes, rendues par le même moteur. */
    images() {
      const vue = (o, k = 1) => ({ oeil: [0, 0, 4], vers: [0, 0, 0], fov: 0.52 * k, cleP: [-3, 4, 5], cleD: [0.424, -0.566, -0.707], cleV: [0, 0, 0], cleA: 1, cleC: [3.5, 3.3, 3], frD: [0, 0, -1], frC: [0.7, 0.75, 0.85], flP: [2, -2, 1], flC: [0.8, 0.9, 1.3], amb: [0.34, 0.36, 0.42], sol: [0.2, 0.18, 0.17], brume: [0, 0, 0], temps: 0.6, fond: -20, ...o });
      const pioches = new Map(), gemmes = new Map(); const une = (l, i, f) => { if (!l.has(i)) l.set(i, f()); return l.get(i); };
      const pioche = (i) => une(pioches, i, () => { this.mo.forme("fer", g.fer(FER(i))); const v = this.mo.vignette(448, () => this.poserPioche(P.suite(P.rz(-0.72), P.ry(1.22), P.va(0, -0.72, 0), P.ech(1.0)), i), vue({}, 1)); this.changerPioche(this.pioche); return v; });
      const gemme = (i) => une(gemmes, i, () => { const m = R.minerai(i); return this.mo.vignette(96, () => this.mo.poser(m.forme, P.suite(P.rz(0.3), P.rx(0.35), P.ry(0.5), P.ech({ cristal: 1.5, brillant: 1.75, boule: 1.8 }[m.forme] || 2.05)), -2, 0.35, 0, 0, ...m.coul, 0), vue({ temps: 0.2 })); });
      const caillou = this.mo.vignette(96, () => this.mo.poser("bloc", P.suite(P.rx(0.5), P.ry(0.7), P.ech(1.18)), 2, 0.3, 0, 0, 1.5, 1.5, 1.5, 0), vue({}));
      const fleur = this.mo.vignette(96, () => this.poserFleur(P.suite(P.rx(-0.35), P.rz(0.2), P.ech(2.5))), vue({}));
      const e = document.createElement("canvas"); e.width = e.height = 96; const x = e.getContext("2d"); const pointe = (k, dy) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, r = (i % 2 ? 19 : 41) * k; x.lineTo(48 + Math.cos(a) * r, 51 + dy + Math.sin(a) * r); } x.closePath(); }; x.lineJoin = "round"; const f = x.createLinearGradient(0, 8, 0, 90); f.addColorStop(0, "#fffbe0"); f.addColorStop(0.5, "#ffd84a"); f.addColorStop(1, "#f29a12"); pointe(1, 0); x.strokeStyle = "#8a4c00"; x.lineWidth = 9; x.stroke(); x.fillStyle = f; x.fill(); pointe(0.5, -2); x.fillStyle = "#fffdf0aa"; x.fill();
      return { pioche, gemme, caillou, fleur, etoile: e.toDataURL() };
    }
  }
  g.Scene = Scene; g.FERS = FERS; void lisse;
})(window);

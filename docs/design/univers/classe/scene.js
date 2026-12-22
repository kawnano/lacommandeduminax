// L'ardoise du site, en vrai volume : même mur clair, même ardoise, même cadre de bois, mêmes couleurs de lignes. Les cartes à
// venir attendent sur le haut du cadre, avec le Contrôleur ; craies et éponge sur la tablette du bas.
// Les places viennent de la page (les lignes, la carte) : la scène se construit autour.
"use strict";
(function () {
  const { placer, projeter } = window.Moteur, { Maille } = window.Briques, { hasard, calme } = window.UI;
  const mix = (a, b, t) => a + (b - a) * t, lisse = (u) => u * u * (3 - 2 * u), pi = Math.PI;
  // Les couleurs de src/styles/tierlist.css.
  const LIGNES = [{ nom: "S", c: "#f5d67a" }, { nom: "A", c: "#f2b9a6" }, { nom: "B", c: "#bfe0c2" }, { nom: "C", c: "#b8d1ea" }, { nom: "D", c: "#a9b2af" }];
  const CRAIE = "#f3f1e7", MUR = [0.53, 0.575, 0.605], NUIT = [0.6, 0.6, 0.6], ARDOISE = "#243034", CADRE = "#6d573e", CADRE2 = "#4c3c2a", ROND = "#3a4a51", ROND_CLAIR = "#f6f8f8", OR = "#f3cf6b", POLICE = "Geologica, sans-serif";
  function eponge(m) { m.peindre("#f0b64a", { brille: 0.05 }); m.boite(0, 0, 0, 0.36, 0.13, 0.2, 0.07, ""); m.peindre("#4c9a6a", { brille: 0.05 }); m.boite(0, -0.1, 0, 0.35, 0.05, 0.19, 0.04, ""); }

  function creer(toile) {
    const m3 = window.Moteur.creer(toile, { calme, soleil: [-0.3, 0.62, 1], sol: [0.62, 0.52, 0.42] }); if (!m3) return null;
    const figs = {}, petits = {}, petit = (nom, f) => (petits[nom] ||= (() => { const m = new Maille(); f(m); return m3.mailler(m); })());
    const D = 19, Z = 0.1, cam = { x: 0, y: 0, demiL: 4.2, demiH: 7, plan: 0, oeil: [0, 3, D], oeil0: [0, 3, D] };
    let L = 390, H = 664, U = 46, tel = true, temps = 0, VP = null, secousse = 0, places = null, decor = [], fond = null, ombre = null;
    const cartes = new Map(), poussieres = [], tetes = new Map(), surligne = { rang: -1, f: [0, 0, 0, 0, 0] };
    const maitre = { fig: null, la: 1, vu: 1, regard: 0, geste: 0, parle: 0 }, ep = { t: 9, d: 0.7, de: null }, etat = { regardX: 0, vx: 0, dx: 0, dy: 0, vaX: 0, vaY: 0 };

    function taille(l, h) { L = l; H = h; tel = l < 760; U = tel ? l / 8.4 : Math.max(l / 26, h / 11.4); cam.demiL = l / U / 2; cam.demiH = h / U / 2; }
    /** Le point de la scène, à la profondeur z, qui tombe sur le pixel (px, py). */
    const viser = (px, py, z = 0) => { const X = ((px / L) * 2 - 1) * cam.demiL, Y = (1 - (py / H) * 2) * cam.demiH, k = (D - z) / D; return [mix(cam.oeil0[0], X, k), mix(cam.oeil0[1], Y, k), z]; };
    const toucher = (l, h) => { const c = document.createElement("canvas"); c.width = Math.max(2, Math.round(l)); c.height = Math.max(2, Math.round(h)); return c; };

    // --- Le tableau, d'après les places ---
    /** p : { planche : le tableau avec son cadre, bord : l'épaisseur du cadre, maitre : { x, h }, rangs : [5 rectangles], gauche : largeur de la lettre } en pixels de la page. */
    function planifier(p) {
      places = p; for (const o of decor) o.liberer(); decor = []; if (fond) { fond.liberer(); fond = null; } if (ombre) { ombre.texture.liberer(); ombre = null; }
      const f = (g) => { const m = new Maille(); g(m); const o = m3.mailler(m); decor.push(o); return o; }, P = p.planche, [x0, y0] = viser(P.left, P.top + P.height), [x1, y1] = viser(P.left + P.width, P.top), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hl = (x1 - x0) / 2, hh = (y1 - y0) / 2, e = p.bord / U; p.y = y1;
      p.mur = f((m) => { m.peindre("#ffffff", { brille: 0 }); m.boite(0, 0, -0.5, cam.demiL * 1.5 + 1, cam.demiH * 1.5 + 2, 0.1, 0, ""); });
      f((m) => {
        m.peindre(ARDOISE, { brille: 0.05 }); m.boite(cx, cy, -0.12, hl - e * 0.5, hh - e * 0.5, 0.12, 0, "");
        // Quatre pièces de bois coupées d'onglet, un liseré plus sombre à l'intérieur, une tablette en bas.
        const piece = (long, x, y, rz) => m.poser(x, y, 0, { rz }, () => { const q = m.n, z = [0.22, 0.3, 0.3, 0.2], v = [0, 0.22, 0.72, 1]; m.peindre(CADRE, { brille: 0.3 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.som(s * (long - v[i] * e), -v[i] * e, z[i], 0, i === 0 ? 0.6 : i === 3 ? -0.5 : 0, 1); for (let i = 0; i < 3; i++) m.quad(q + i * 2 + 2, q + i * 2 + 3, q + i * 2 + 1, q + i * 2); const w = m.n; m.peindre(CADRE, { brille: 0.2 }); for (const [s, y2, z2] of [[-1, 0, 0.22], [1, 0, 0.22], [1, 0, -0.3], [-1, 0, -0.3]]) m.som(s * long, y2, z2, 0, 1, 0); m.quad(w, w + 1, w + 2, w + 3); const d = m.n; m.peindre(CADRE2, { brille: 0.1 }); for (const [s, y2, z2] of [[-1, 0, 0.2], [1, 0, 0.2], [1, 0, 0], [-1, 0, 0]]) m.som(s * (long - e), -e + y2, z2, 0, -1, 0.3); m.quad(d, d + 3, d + 2, d + 1); });
        piece(hl, cx, y1, 0); piece(hl, cx, y0, pi); piece(hh, x0, cy, pi / 2); piece(hh, x1, cy, -pi / 2);
        m.peindre(CADRE, { brille: 0.3 }); m.boite(cx, y0 + e * 0.2, 0.42, hl * 0.94, 0.06, 0.24, 0.04, "");
      });
      p.craies = f((m) => {
        ["#f5d67a", "#f2b9a6", "#b8d1ea"].forEach((c, i) => { const x = x0 + hl * 0.2 + i * 0.5; m.peindre(c, { brille: 0.05 }); m.tube([[x, y0 + e * 0.2 + 0.12, 0.4 + (i % 2) * 0.12], [x + 0.36, y0 + e * 0.2 + 0.12, 0.5 - (i % 2) * 0.1]], 0.06, 8); });
      });
      p.eponge = [x1 - hl * 0.28, y0 + e * 0.2 + 0.19, 0.46];
      { const g0 = 60, c = toucher(P.width / 2 + g0 * 2, P.height / 2 + g0 * 2), g = c.getContext("2d"); g.filter = "blur(13px)"; g.fillStyle = "rgba(20,30,36,.42)"; g.beginPath(); g.roundRect(g0, g0, P.width / 2, P.height / 2, 8); g.fill(); ombre = { texture: m3.texture(c), M: placer(cx + 0.16, cy - 0.34, -0.38), l: hl * 2 * (c.width / (P.width / 2)), h: hh * 2 * (c.height / (P.height / 2)), grain: 0, liberer() {} }; }
      // L'ardoise : traces d'éponge, tirets et lettres à la craie.
      const k = Math.min(2.5, 2048 / Math.max(P.width, P.height)), c = toucher(P.width * k, P.height * k), g = c.getContext("2d"), h = hasard(4); g.scale(k, k); g.translate(-P.left, -P.top); g.lineCap = "round";
      for (let i = 0; i < 10; i++) { const r = 60 + h() * 130; g.save(); g.translate(P.left + h() * P.width, P.top + h() * P.height); g.rotate(h() * pi); g.scale(1, 0.3); const d = g.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, `rgba(235,240,232,${0.03 + h() * 0.03})`); d.addColorStop(1, "rgba(235,240,232,0)"); g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
      p.rangs.forEach((r, i) => {
        const l = LIGNES[i], q = Math.min(p.gauche * 0.68, r.height * 0.58); if (i) { g.strokeStyle = "rgba(243,241,231,.3)"; g.lineWidth = 1.8; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(r.left + 6, r.top); g.lineTo(r.left + r.width - 6, r.top); g.stroke(); }
        g.fillStyle = l.c; g.font = `600 ${q}px ${POLICE}`; g.textAlign = "center"; const me = g.measureText(l.nom); g.fillText(l.nom, r.left + p.gauche / 2, r.top + r.height / 2 + (me.actualBoundingBoxAscent - me.actualBoundingBoxDescent) / 2);
      });
      const tx = m3.texture(c); fond = { texture: tx, M: placer(cx, cy, 0.012), l: hl * 2, h: hh * 2, grain: 0.35, liberer: tx.liberer };
      if (maitre.fig) { const [x] = viser(p.maitre.x, 0, 0.1); Object.assign(maitre, { x, z: 0.1, t: (p.maitre.h / U) * ((D - 0.1) / D) / maitre.fig.hauteur }); }
    }
    /** Le tableau glisse de (x, y) pixels par rapport à sa place : à l'accueil, il attend en bas de l'écran. */
    function decaler(x, y, vite) { etat.vaX = x / U; etat.vaY = -y / U; if (vite || calme) { etat.dx = etat.vaX; etat.dy = etat.vaY; } }

    // --- Les cartes : la tête d'un membre sur son aimant, ou un mot sur une carte épaisse ---
    /** l : [{ id, mot?, teinte? }] ; sans mot, id est un membre. */
    function sujet(l) { for (const c of cartes.values()) if (c.texture) c.texture.liberer(); cartes.clear(); l.forEach((q, i) => { const c = { id: q.id, mot: q.mot, i, x: 0, y: 0, z: 0.3, r: 1, vue: 0, but: null, vol: null, rang: -1, coin: null, tour: 0 }; if (q.mot) { const t = toucher(320, 160), g = t.getContext("2d"); g.fillStyle = "#26302f"; g.textAlign = "center"; g.textBaseline = "middle"; let s = 64; do { g.font = `600 ${s}px Geologica, sans-serif`; s -= 2; } while (Math.max(...q.mot.split("|").map((x) => g.measureText(x).width)) > 284); q.mot.split("|").forEach((x, k, a) => g.fillText(x, 160, 84 + (k - (a.length - 1) / 2) * s * 1.12)); c.texture = m3.texture(t); } cartes.set(q.id, c); }); }
    /** Où va la carte (pixels) : { x, y, r (demi-hauteur), rang, mode, haut (en main), attend (sur le cadre) }. mode « vol » : elle part en arc ; « suit » : elle colle au doigt ; « entre » : elle arrive. null : cachée. */
    function mettre(id, b) {
      const c = cartes.get(id); if (!c) return; if (!b) { c.but = null; c.vol = null; return; }
      const z = b.haut ? 0.6 : b.attend ? Z : 0.3, [x, y] = viser(b.x, b.y, z), but = { x, y, z, r: b.r / U * (D - z) / D, rang: b.rang ?? -1, coin: b.coin ?? null, attend: !!b.attend, haut: !!b.haut }, avant = c.but; c.but = but; c.suit = b.mode === "suit";
      if (!c.vue) Object.assign(c, { x, y, z, r: b.mode === "entre" ? but.r * 0.5 : but.r });
      if (b.mode === "vol" && !calme) c.vol = { t: 0, d: 0.36, x: c.x, y: c.y, z: c.z, r: c.r }; else if ((!avant && b.mode !== "entre") || calme) Object.assign(c, { x, y, z, r: but.r });
    }
    /** Les membres posés sur le cadre, pour comparer : [{ id, x, y, r, choisi }] ; liste vide : personne. */
    function aligner(l) { tetes.clear(); for (const q of l) { const [x, y] = viser(q.x, q.y, Z); tetes.set(q.id, { id: q.id, x, y, r: q.r / U * (D - Z) / D, choisi: q.choisi, v: 0 }); } }

    // --- Ce qui arrive ---
    const poudre = (nb, x, y, z, { v = 1.4, r = 0.16, c = [0.86, 0.85, 0.78], a = 0.5, d = 0.8, g = -0.7, dur = 0 } = {}) => { if (calme) nb = Math.ceil(nb / 4); for (let i = 0; i < nb; i++) { const q = Math.random() * 6.283, s = v * (0.25 + Math.random()); poussieres.push({ x, y, z: z + Math.random() * 0.3, vx: Math.cos(q) * s, vy: Math.sin(q) * s, r: r * (0.5 + Math.random()), c, a, d: d * (0.6 + Math.random() * 0.7), t: 0, g, dur }); } };
    const HUMEURS = [["victoire", "waouh", "fier"], ["sourire", "content", "clin"], ["neutre", "blase", "sceptique"], ["decu", "gene", "boude"], ["choque", "larmes", "boude", "colere"]], PROF = [["waouh", "content"], ["sourire"], ["neutre"], ["sceptique", "decu"], ["choque", "blase"]], au = (l) => l[Math.floor(Math.random() * l.length)];
    const humeur = (id, nom, d = 2) => { const f = id === "maitre" ? maitre.fig : figs[id]; if (f) f.jeu.jouer(nom, temps * 1000, { duree: d * 1000 }); };
    /** La carte posée montre ce qu'elle pense de sa note, le Contrôleur aussi. */
    function reagir(id, rang, d = 2.3) { if (figs[id]) { humeur(id, au(HUMEURS[rang]), d); if (rang === 0) cartes.get(id).saut = 1.2; } humeur("maitre", au(PROF[rang]), d); }
    const parler = (ms) => { maitre.fig.jeu.parler(ms, temps * 1000); maitre.parle = temps + ms / 1000; };
    const montrer = () => (maitre.geste = 1.1);
    /** Un coup d'éponge autour d'un point de la page. */
    function effacer(px, py) { ep.t = 0; ep.de = viser(px, py, 0.3); poudre(8, ep.de[0], ep.de[1], 0.4, { v: 1.6, r: 0.2, d: 1 }); }

    async function personnage(id) { return (figs[id] ||= await m3.charger(id, window.MODELES[id].corps)); }
    async function inscrire(ids) { maitre.fig = await personnage("controleur"); for (const id of ids) await personnage(id); }
    // La lettre des pastilles, quand on compare.
    const notes = {}; const note = (r) => (notes[r] ||= (() => { const c = toucher(96, 96), g = c.getContext("2d"); g.fillStyle = "#26302f"; g.textAlign = "center"; g.font = "600 74px Geologica, sans-serif"; g.fillText(LIGNES[r].nom, 48, 75); return m3.texture(c); })());

    const disque = (c) => petit("disque" + c, (m) => { m.peindre(c, { brille: 0.12 }); m.poser(0, 0, -0.1, { rx: pi / 2 }, () => m.tour(0, 0, 0, [[0, 0], [0.95, 0], [1, 0.05], [1, 0.12], [0.95, 0.17], [0, 0.17]], 36)); });
    const LUM = { teinte: [1.14, 1.1, 1.06], bord: [0.16, 0.17, 0.18] };
    let flou = null; const douce = () => (flou ||= (() => { const c = toucher(128, 128), g = c.getContext("2d"), d = g.createRadialGradient(64, 64, 26, 64, 64, 62); d.addColorStop(0, "rgba(20,30,36,.42)"); d.addColorStop(1, "rgba(20,30,36,0)"); g.fillStyle = d; g.fillRect(0, 0, 128, 128); return m3.texture(c); })());

    /** Une image. dt en secondes. */
    function rendre(dt) {
      temps += dt; const objets = [], images = [], figurines = [], ronds = [], P = places; secousse = Math.max(0, secousse - dt);
      cam.oeil = [etat.regardX * 0.7, 3, D]; if (secousse && !calme) { cam.oeil[0] += Math.sin(temps * 70) * secousse; cam.oeil[1] += Math.sin(temps * 57) * secousse; }
      const amb = { fond: [0.89, 0.91, 0.92], loin: [0.7, 0.72, 0.74], brume: [-30, -60], lumSoleil: [1.1, 1.06, 1], ciel: [0.72, 0.74, 0.78], sol: [0.6, 0.6, 0.6] };
      const g = 1 - Math.exp(-7 * dt); etat.dx += (etat.vaX - etat.dx) * g; etat.dy += (etat.vaY - etat.dy) * g; const { dx, dy } = etat, avec = (M) => { const N = new Float32Array(M); N[12] += dx; N[13] += dy; return N; }, DM = placer(dx, dy, 0);
      for (const o of decor) objets.push(o === P.mur ? { maille: o, teinte: MUR } : { maille: o, M: DM, teinte: o === P.craies ? undefined : NUIT, sansOmbre: true });
      if (ombre) images.push({ ...ombre, M: avec(ombre.M) }); if (fond) images.push({ ...fond, M: avec(fond.M) });

      // La ligne visée s'éclaire quand une carte passe dessus.
      P.rangs.forEach((r, i) => { const v = surligne.f[i] += ((surligne.rang === i ? 1 : 0) - surligne.f[i]) * (1 - Math.exp(-14 * dt)); if (v < 0.02) return; const [x, y] = viser(r.left + r.width / 2, r.top + r.height / 2); images.push({ texture: voile(), M: avec(placer(x, y, 0.015)), l: r.width / U, h: r.height / U, grain: 0, force: v * 0.16 }); });

      // Les cartes : en main, posées sur une ligne, ou en attente sur le cadre.
      for (const c of cartes.values()) {
        const b = c.but; c.vue += ((b ? 1 : 0) - c.vue) * (1 - Math.exp(-14 * dt)); if (!b && c.vue < 0.02) { c.vue = 0; continue; }
        if (b) {
          if (c.vol) { const v = c.vol; v.t += dt; const u = Math.min(1, v.t / v.d), w = lisse(u); c.x = mix(v.x, b.x, w); c.y = mix(v.y, b.y, w) + Math.sin(u * pi) * 0.25; c.z = mix(v.z, b.z, w) + Math.sin(u * pi) * 1.6; c.r = mix(v.r, b.r, w); c.tour = Math.sin(u * pi) * 0.5; if (u >= 1) { c.vol = null; c.tour = 0; c.choc = 0.35; if (b.rang >= 0) { secousse = 0.04; poudre(9, c.x, c.y, 0.15, { v: 2, r: 0.17, a: 0.4 }); if (scene.quandPose) scene.quandPose(c.id); } } }
          else { const k = 1 - Math.exp(-(c.suit ? 30 : 11) * dt); c.x += (b.x - c.x) * k; c.y += (b.y - c.y) * k; c.z += (b.z - c.z) * k; c.r += (b.r - c.r) * k; }
        }
        c.choc = Math.max(0, (c.choc || 0) - dt); c.saut = Math.max(0, (c.saut || 0) - dt);
        const bal = b && b.haut && !calme ? Math.sin(temps * 1.9 + c.i) : 0, tr = c.choc ? Math.sin(c.choc * 60) * c.choc * 0.35 : 0, ech = c.r * c.vue, sj = c.saut && !calme ? Math.abs(Math.sin(c.saut * 8)) * ech * 0.22 : 0, pose = b && b.rang >= 0, main = b && b.haut; if (main) images.push({ texture: douce(), M: placer(c.x + ech * 0.1, c.y - ech * 0.28, -0.36), l: ech * (c.mot ? 5 : 2.9), h: ech * 2.9, grain: 0, force: 0.8 });
        if (c.mot) {
          const M = placer(c.x, c.y, c.z, { ry: bal * 0.12 + c.tour, rx: bal * 0.03, rz: tr, e: ech }), F = new Float32Array(M); for (let q = 0; q < 3; q++) F[12 + q] += M[8 + q] * 0.17;
          objets.push({ maille: petit("mot", (m) => { m.peindre("#f3f1e7", { brille: 0.25 }); m.boite(0, 0, 0, 2, 1, 0.16, 0.15, ""); }), M, teinte: pose ? [0.62, 0.62, 0.6] : [0.8, 0.8, 0.79], sansOmbre: main }); images.push({ texture: c.texture, M: F, l: 4, h: 2, grain: 0 });
        } else {
          const f = figs[c.id], nu = b && b.attend, t = (ech * (nu ? 1 : 0.86)) / f.rayonTete; if (!nu) objets.push({ maille: disque(pose ? ROND : ROND_CLAIR), M: placer(c.x, c.y, Math.max(0.1, c.z - 0.14), { e: ech, rz: tr }), teinte: pose ? [0.62, 0.62, 0.62] : [0.72, 0.74, 0.75], sansOmbre: main });
          figurines.push({ modele: f, seule: true, x: c.x, y: c.y + (nu ? -0.05 : 0.02) * ech + sj, z: c.z + (nu ? 0 : ech * 0.2), taille: t, lacet: nu ? 0.3 : bal * 0.3 + c.tour * 2, roulis: tr, ...LUM, sansOmbre: true });
        }
        if (b && b.coin !== null) { const x = c.x + ech * (c.mot ? 1.9 : 0.78), y = c.y - ech * (c.mot ? 0.95 : 0.72), z = c.z + ech * (c.mot ? 0.3 : 1.75), q = Math.max(0.17, ech * 0.4); objets.push({ maille: disque(LIGNES[b.coin].c), M: placer(x, y, z, { e: q }), teinte: [0.62, 0.62, 0.6], sansOmbre: true }); images.push({ texture: note(b.coin), M: placer(x, y, z + 0.08 * q + 0.02), l: q * 1.5, h: q * 1.5, grain: 0 }); }
      }

      // Pour comparer : neuf têtes sur le cadre, celle qu'on regarde devant son disque d'or.
      for (const s of tetes.values()) {
        s.v += ((s.choisi ? 1 : 0) - s.v) * (1 - Math.exp(-12 * dt)); const y = s.y + s.v * s.r * 0.35; if (s.v > 0.03) objets.push({ maille: disque(OR), M: placer(s.x, y, Z - 0.35, { e: s.r * 1.3 * s.v }), teinte: [0.62, 0.6, 0.56], sansOmbre: true });
        figurines.push({ modele: figs[s.id], seule: true, x: s.x, y, z: Z, taille: s.r / figs[s.id].rayonTete, lacet: 0, ...LUM, sansOmbre: true });
      }

      // Le Contrôleur, debout sur le cadre : il se tourne vers le tableau quand on pose une carte.
      maitre.vu += (maitre.la - maitre.vu) * (1 - Math.exp(-10 * dt));
      if (maitre.fig && maitre.vu > 0.02) {
        maitre.geste = Math.max(0, maitre.geste - dt); const parle = maitre.parle > temps, lac = (maitre.geste ? -0.6 : -0.22) + Math.sin(temps * 0.6) * 0.06; maitre.regard += (lac - maitre.regard) * (1 - Math.exp(-9 * dt)); const h = maitre.fig.hauteur * maitre.t;
        figurines.push({ modele: maitre.fig, x: maitre.x + dx, y: P.y + dy + (1 - maitre.vu) * h * 0.2, z: maitre.z, taille: maitre.t * maitre.vu, lacet: maitre.regard, ecrase: Math.sin(temps * 2.1) * 0.01 + (parle ? Math.abs(Math.sin(temps * 11)) * 0.025 : 0), ...LUM, sansOmbre: true }); etat.ancre = [maitre.x + dx - maitre.fig.rayonTete * maitre.t, P.y + dy + maitre.fig.centreTete * maitre.t, maitre.z];
      }

      // L'éponge : sur la tablette, ou qui frotte.
      { ep.t += dt; const [rx, ry, rz] = P.eponge; let x = rx, y = ry, z = rz, r = 0; if (ep.de && ep.t < ep.d) { const u = ep.t / ep.d, a = u < 0.25 ? u * 4 : u > 0.75 ? (1 - u) * 4 : 1; x = mix(rx, ep.de[0] + Math.sin(u * 26) * 0.4, a); y = mix(ry, ep.de[1] + Math.cos(u * 13) * 0.16, a); z = mix(rz, 0.5, a); r = a * pi / 2; } objets.push({ maille: petit("eponge", eponge), M: placer(x + dx, y + dy, z, { rx: r, ry: 0.2 * (1 - r), e: tel ? 0.8 : 1 }), sansOmbre: true }); }
      for (let i = poussieres.length - 1; i >= 0; i--) { const p = poussieres[i]; p.t += dt; if (p.t > p.d) { poussieres.splice(i, 1); continue; } p.vy += p.g * dt; const fr = Math.exp(-2.6 * dt); p.vx *= fr; if (!p.dur) p.vy *= fr; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.d; ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r * (p.dur ? 1 : 1.6 - k * 0.7), c: p.c.map((v) => v * k * p.a), a: p.a * k, dur: p.dur }); }

      for (const f of new Set(figurines.map((x) => x.modele))) f.modeler(temps * 1000);
      VP = m3.dessiner({ cam, amb, objets, images, figurines, ronds, lampes: [] });
      return { objets: objets.length, triangles: Math.round(objets.reduce((s, o) => s + o.maille.nb / 3, 0) + figurines.reduce((s, x) => s + x.modele.nb / 3, 0)) };
    }
    let blanc = null; const voile = () => (blanc ||= (() => { const c = toucher(8, 8), g = c.getContext("2d"); g.fillStyle = CRAIE; g.fillRect(0, 0, 8, 8); return m3.texture(c); })());
    const page = (p) => { if (!VP) return null; const [x, y] = projeter(VP, ...p); return [x * L, y * H]; };
    const scene = { m3, taille, planifier, inscrire, sujet, mettre, aligner, decaler, reagir, humeur, parler, montrer, effacer, surligner: (i) => (surligne.rang = i), presence: (v) => (maitre.la = v ? 1 : 0), ancre: () => (etat.ancre ? page(etat.ancre) : null), cartes, etat, cam, quandPose: null, rendre };
    return scene;
  }
  window.Classe = { creer, LIGNES };
})();

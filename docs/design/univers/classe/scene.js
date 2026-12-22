// L'ardoise du site, en vrai volume : même mur clair, même ardoise, même cadre de bois, mêmes couleurs de lignes. Les cartes à
// venir attendent sur le haut du cadre, avec le Contrôleur ; craies et éponge sur la tablette du bas. À l'accueil, l'ardoise est
// nue et porte le menu ; quand on commence, les cinq plaques S A B C D se posent.
// Les places viennent de la page (les lignes, la carte) : la scène se construit autour.
"use strict";
(function () {
  const { placer, projeter } = window.Moteur, { Maille } = window.Briques, { hasard, calme } = window.UI;
  const mix = (a, b, t) => a + (b - a) * t, lisse = (u) => u * u * (3 - 2 * u), pi = Math.PI;
  // Les couleurs de src/styles/tierlist.css.
  // vif : la même teinte, plus franche, parce que la lumière de la scène pâlit les couleurs claires.
  const LIGNES = [{ nom: "S", c: "#f5d67a", vif: "#fab93a" }, { nom: "A", c: "#f2b9a6", vif: "#f0897a" }, { nom: "B", c: "#bfe0c2", vif: "#83cf8b" }, { nom: "C", c: "#b8d1ea", vif: "#74b0ee" }, { nom: "D", c: "#a9b2af", vif: "#98a5a3" }];
  const couleur = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const MUR = [0.53, 0.575, 0.605], NUIT = [0.6, 0.6, 0.6], ARDOISE = "#243034", CADRE = "#6d573e", CADRE2 = "#4c3c2a", ROND = "#31414a";
  function eponge(m) { m.peindre("#f0b64a", { brille: 0.05 }); m.boite(0, 0, 0, 0.36, 0.13, 0.2, 0.07, ""); m.peindre("#4c9a6a", { brille: 0.05 }); m.boite(0, -0.1, 0, 0.35, 0.05, 0.19, 0.04, ""); }

  function creer(toile) {
    const m3 = window.Moteur.creer(toile, { calme, soleil: [-0.3, 0.62, 1], sol: [0.62, 0.52, 0.42] }); if (!m3) return null;
    const figs = {}, petits = {}, petit = (nom, f) => (petits[nom] ||= (() => { const m = new Maille(); f(m); return m3.mailler(m); })());
    const D = 19, Z = 0.1, cam = { x: 0, y: 0, demiL: 4.2, demiH: 7, plan: 0, oeil: [0, 3, D], oeil0: [0, 3, D] };
    let L = 390, H = 664, U = 46, tel = true, temps = 0, VP = null, secousse = 0, places = null, decor = [], plats = [];
    const cartes = new Map(), poussieres = [], tetes = new Map(), surligne = { rang: -1, f: [0, 0, 0, 0, 0], eclat: [0, 0, 0, 0, 0] };
    const maitre = { fig: null, la: 1, vu: 1, regard: 0, geste: 0, parle: 0 }, ep = { t: 9, d: 0.7, de: null }, etat = { regardX: 0, vx: 0, rangs: 0, vaRangs: 0, fete: 9 };

    function taille(l, h) { L = l; H = h; tel = l < 760; U = tel ? l / 8.4 : Math.max(l / 26, h / 11.4); cam.demiL = l / U / 2; cam.demiH = h / U / 2; }
    /** Le point de la scène, à la profondeur z, qui tombe sur le pixel (px, py). */
    const viser = (px, py, z = 0) => { const X = ((px / L) * 2 - 1) * cam.demiL, Y = (1 - (py / H) * 2) * cam.demiH, k = (D - z) / D; return [mix(cam.oeil0[0], X, k), mix(cam.oeil0[1], Y, k), z]; };
    /** Le même point de l'écran, avancé de la profondeur z à z2 : { x, y, k (de combien le réduire) }. */
    const glisser = (x, y, z, z2) => { const k = (D - z2) / (D - z); return { x: cam.oeil0[0] + (x - cam.oeil0[0]) * k, y: cam.oeil0[1] + (y - cam.oeil0[1]) * k, k }; };
    const toucher = (l, h) => { const c = document.createElement("canvas"); c.width = Math.max(2, Math.round(l)); c.height = Math.max(2, Math.round(h)); return c; };

    // --- Le tableau, d'après les places ---
    /** p : { planche : le tableau avec son cadre, bord : l'épaisseur du cadre, maitre : { x, h }, rangs : [5 rectangles], gauche : largeur de la lettre } en pixels de la page. */
    function planifier(p) {
      places = p; for (const o of [...decor, ...plats]) o.liberer(); decor = []; plats = [];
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
      // Une image à plat sur tout le tableau (ou tout le mur) ; dessin(g) travaille en pixels de la page.
      const plat = (R, z, ech, dessin, o = {}) => { const c = toucher(R.width * ech, R.height * ech), g = c.getContext("2d"); g.scale(ech, ech); g.translate(-R.left, -R.top); dessin(g); const t = m3.texture(c), [a, b] = viser(R.left, R.top + R.height, z), [c2, d] = viser(R.left + R.width, R.top, z), q = { texture: t, M: placer((a + c2) / 2, (b + d) / 2, z), l: c2 - a, h: d - b, grain: 0, liberer: t.liberer, ...o }; plats.push(q); return q; };
      // Le mur : le jour d'une fenêtre, de biais.
      p.jour = plat({ left: 0, top: 0, width: L, height: H }, -0.385, Math.min(1, 700 / Math.max(L, H)), (g) => { const u = tel ? 74 : 120; g.filter = `blur(${tel ? 5 : 8}px)`; g.fillStyle = "#fffaf0"; g.setTransform(g.getTransform().multiply(new DOMMatrix([1, 0.16, -0.42, 1, tel ? L * 0.5 : L * 0.1, tel ? -26 : 60]))); for (let i = 0; i < 3; i++) for (let j = 0; j < (tel ? 3 : 4); j++) g.fillRect(i * u * 1.12, j * u * 1.12, u, u); }, { force: 0.75 });
      { const g0 = 60, c = toucher(P.width / 2 + g0 * 2, P.height / 2 + g0 * 2), g = c.getContext("2d"); g.filter = "blur(13px)"; g.fillStyle = "rgba(20,30,36,.42)"; g.beginPath(); g.roundRect(g0, g0, P.width / 2, P.height / 2, 8); g.fill(); const t = m3.texture(c); plats.push({ texture: t, M: placer(cx + 0.16, cy - 0.34, -0.38), l: hl * 2 * (c.width / (P.width / 2)), h: hh * 2 * (c.height / (P.height / 2)), grain: 0, liberer: t.liberer }); }
      const k = Math.min(2.5, 2048 / Math.max(P.width, P.height)), h = hasard(4);
      // L'ardoise : des traces d'éponge. Puis les cinq lignes, chacune teintée de sa couleur à gauche.
      plat(P, 0.008, 1, (g) => { for (let i = 0; i < 12; i++) { const r = 70 + h() * 150; g.save(); g.translate(P.left + h() * P.width, P.top + h() * P.height); g.rotate(h() * pi); g.scale(1, 0.3); const d = g.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, `rgba(235,240,232,${0.04 + h() * 0.04})`); d.addColorStop(1, "rgba(235,240,232,0)"); g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); } });
      p.lignes = plat(P, 0.012, Math.min(k, 1.5), (g) => p.rangs.forEach((r, i) => {
        const d = g.createLinearGradient(r.left, 0, r.left + r.width, 0); d.addColorStop(0, LIGNES[i].vif + "66"); d.addColorStop(0.75, LIGNES[i].vif + "0f"); g.fillStyle = d; g.fillRect(r.left, r.top + 2, r.width, r.height - 4);
        if (i) { g.lineCap = "round"; g.strokeStyle = "rgba(243,241,231,.34)"; g.lineWidth = 2; g.setLineDash([8, 9]); g.beginPath(); g.moveTo(r.left + 4, r.top); g.lineTo(r.left + r.width - 4, r.top); g.stroke(); }
      }), { grain: 0.3 });
      // Le fil du bois, sur les quatre pièces du cadre, et leurs coupes d'onglet.
      plat(P, 0.303, Math.min(k, 2), (g) => {
        const b = p.bord, X = P.left, Y = P.top, l = P.width, hp = P.height; g.lineCap = "round";
        for (const [x, y, long, a] of [[X, Y, l, 0], [X + l, Y + hp, l, pi], [X, Y + hp, hp, -pi / 2], [X + l, Y, hp, pi / 2]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(long, 0); g.lineTo(long - b, b); g.lineTo(b, b); g.clip(); for (let i = 0; i < long / 9; i++) { const u = h() * long, v = b * (0.2 + h() * 0.55), w = 20 + h() * 70; g.strokeStyle = h() < 0.6 ? `rgba(40,24,10,${0.12 + h() * 0.2})` : `rgba(255,226,180,${0.08 + h() * 0.12})`; g.lineWidth = 0.5 + h(); g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + w / 2, v + (h() - 0.5) * 2.4, u + w, v); g.stroke(); } g.strokeStyle = "rgba(30,18,8,.5)"; g.lineWidth = 1; g.beginPath(); g.moveTo(b * 0.2, b * 0.2); g.lineTo(b * 0.76, b * 0.76); g.stroke(); g.restore(); }
      });
      // Les plaques des lignes, aux couleurs du site, lettre foncée.
      p.plaques = p.rangs.map((r, i) => { const l = (p.gauche - (tel ? 10 : 18)) / U, hq = Math.min(r.height - (tel ? 12 : 16), p.gauche * 1.25) / U, [x, y] = viser(r.left + p.gauche / 2, r.top + r.height / 2, 0.1), m = new Maille(); m.peindre(LIGNES[i].vif, { brille: 0.35 }); m.boite(0, 0, 0, l / 2, hq / 2, 0.07, Math.min(0.16, l * 0.2), ""); const o = m3.mailler(m); plats.push({ liberer: o.liberer, vide: true }); return { maille: o, x, y, e: Math.min(l * 0.95, hq * 0.95), choc: 0 }; });
      if (maitre.fig) { const [x] = viser(p.maitre.x, 0, 0.1); Object.assign(maitre, { x, z: 0.1, t: (p.maitre.h / U) * ((D - 0.1) / D) / maitre.fig.hauteur }); }
    }
    /** Les cinq lignes apparaissent (en jeu) ou s'effacent (à l'accueil). */
    function rangs(oui, vite) { etat.vaRangs = oui ? 1 : 0; if (vite || calme) etat.rangs = etat.vaRangs; }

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
    function aligner(l) { const avant = new Map(tetes); tetes.clear(); for (const q of l) { const [x, y] = viser(q.x, q.y, Z); tetes.set(q.id, { id: q.id, x, y, r: q.r / U * (D - Z) / D, choisi: q.choisi, v: avant.get(q.id)?.v ?? 0, o: avant.get(q.id)?.o ?? 0 }); } }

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

    /** La tierlist est finie : les lignes s'allument de D à S, leurs têtes sautent, et S a droit à ses confettis. */
    const feter = () => (etat.fete = 0);

    async function personnage(id) { return (figs[id] ||= await m3.charger(id, window.MODELES[id].corps)); }
    async function inscrire(ids) { maitre.fig = await personnage("controleur"); for (const id of ids) await personnage(id); }
    // La lettre des pastilles, quand on compare.
    const notes = {}; const note = (r) => (notes[r] ||= (() => { const c = toucher(96, 96), g = c.getContext("2d"); g.fillStyle = "#26302f"; g.textAlign = "center"; g.font = "600 74px Geologica, sans-serif"; g.fillText(LIGNES[r].nom, 48, 75); return m3.texture(c); })());

    const disque = (c) => petit("disque" + c, (m) => { m.peindre(c, { brille: 0.12 }); m.poser(0, 0, -0.1, { rx: pi / 2 }, () => m.tour(0, 0, 0, [[0, 0], [0.95, 0], [1, 0.05], [1, 0.12], [0.95, 0.17], [0, 0.17]], 36)); });
    let rondelle = null; const rond = () => (rondelle ||= (() => { const c = toucher(256, 256), g = c.getContext("2d"); g.shadowColor = "rgba(8,14,16,.7)"; g.shadowBlur = 14; g.shadowOffsetY = 7; g.fillStyle = ROND; g.beginPath(); g.arc(128, 124, 104, 0, 7); g.fill(); return m3.texture(c); })());
    const LUM = { teinte: [1.14, 1.1, 1.06], bord: [0.16, 0.17, 0.18] };
    let flou = null; const douce = () => (flou ||= (() => { const c = toucher(128, 128), g = c.getContext("2d"), d = g.createRadialGradient(64, 64, 26, 64, 64, 62); d.addColorStop(0, "rgba(20,30,36,.42)"); d.addColorStop(1, "rgba(20,30,36,0)"); g.fillStyle = d; g.fillRect(0, 0, 128, 128); return m3.texture(c); })());

    /** Une image. dt en secondes. */
    function rendre(dt) {
      temps += dt; const objets = [], images = [], figurines = [], ronds = [], P = places; secousse = Math.max(0, secousse - dt);
      cam.oeil = [etat.regardX * 0.7, 3, D]; if (secousse && !calme) { cam.oeil[0] += Math.sin(temps * 70) * secousse; cam.oeil[1] += Math.sin(temps * 57) * secousse; }
      const amb = { fond: [0.89, 0.91, 0.92], loin: [0.7, 0.72, 0.74], brume: [-30, -60], lumSoleil: [1.1, 1.06, 1], ciel: [0.72, 0.74, 0.78], sol: [0.6, 0.6, 0.6] };
      const vers = etat.vaRangs - etat.rangs; etat.rangs += Math.sign(vers) * Math.min(Math.abs(vers), dt / (vers > 0 ? 0.8 : 0.3));
      for (const o of decor) objets.push(o === P.mur ? { maille: o, teinte: MUR } : { maille: o, teinte: o === P.craies ? undefined : NUIT, sansOmbre: true });
      for (const q of plats) if (!q.vide && (q !== P.lignes || etat.rangs > 0.01)) images.push(q === P.lignes ? { ...q, force: lisse(etat.rangs) } : q);

      // La fin : D, C, B, A, puis S.
      if (etat.fete < 3) { const avant = etat.fete; etat.fete += dt; for (let i = 0; i < 5; i++) { const q = 0.15 + (4 - i) * 0.17; if (avant < q && etat.fete >= q) { surligne.eclat[i] = 1; P.plaques[i].choc = 1; for (const c of cartes.values()) if (c.but && c.but.rang === i) c.saut = i ? 0.4 : 1.6; if (!i) for (const l of LIGNES) poudre(9, P.plaques[0].x + 2 + Math.random() * (tel ? 4 : 9), P.plaques[0].y + 0.4, 1.2, { v: 5, r: 0.1, c: couleur(l.vif), a: 1, d: 1.6, g: -5, dur: 1 }); if (scene.quandLigne) scene.quandLigne(i); } } }

      // Une ligne s'éclaire de sa couleur quand on la vise, et quand une carte s'y pose.
      P.rangs.forEach((r, i) => {
        const v = surligne.f[i] += ((surligne.rang === i ? 1 : 0) - surligne.f[i]) * (1 - Math.exp(-14 * dt)); surligne.eclat[i] *= Math.exp(-3.2 * dt); const force = v * 0.24 + surligne.eclat[i] * 0.42; if (force > 0.01) { const [x, y] = viser(r.left + r.width / 2, r.top + r.height / 2); images.push({ texture: voile(i), M: placer(x, y, 0.015), l: r.width / U, h: (r.height - 4) / U, grain: 0, force }); }
        const q = P.plaques[i], u = Math.min(1, Math.max(0, etat.rangs * 1.8 - i * 0.2)); q.choc *= Math.exp(-6 * dt); if (u < 0.01) return; const e = (1 + 1.7 * (u - 1) ** 3 + 0.7 * (u - 1) ** 2) * (1 + q.choc * 0.16 + v * 0.05); // elle dépasse un peu, puis se cale
        objets.push({ maille: q.maille, M: placer(q.x, q.y, 0.09, { e }), teinte: [0.7, 0.7, 0.68], sansOmbre: true }); images.push({ texture: note(i), M: placer(q.x, q.y, 0.09 + 0.075 * e), l: q.e * e, h: q.e * e, grain: 0 });
      });

      // Les cartes : en main, posées sur une ligne, ou en attente sur le cadre.
      for (const c of cartes.values()) {
        const b = c.but; c.vue += ((b ? 1 : 0) - c.vue) * (1 - Math.exp(-14 * dt)); if (!b && c.vue < 0.02) { c.vue = 0; continue; }
        if (b) {
          if (c.vol) { const v = c.vol; v.t += dt; const u = Math.min(1, v.t / v.d), w = lisse(u); c.x = mix(v.x, b.x, w); c.y = mix(v.y, b.y, w) + Math.sin(u * pi) * 0.25; c.z = mix(v.z, b.z, w) + Math.sin(u * pi) * 1.6; c.r = mix(v.r, b.r, w); c.tour = Math.sin(u * pi) * 0.5; if (u >= 1) { c.vol = null; c.tour = 0; c.choc = 0.35; if (b.rang >= 0) { secousse = 0.04; surligne.eclat[b.rang] = 1; P.plaques[b.rang].choc = 1; poudre(12, c.x, c.y, 0.15, { v: 2.6, r: 0.17, a: 0.5, c: couleur(LIGNES[b.rang].vif) }); if (scene.quandPose) scene.quandPose(c.id); } } }
          else { const k = 1 - Math.exp(-(c.suit ? 30 : 11) * dt); c.x += (b.x - c.x) * k; c.y += (b.y - c.y) * k; c.z += (b.z - c.z) * k; c.r += (b.r - c.r) * k; }
        }
        c.choc = Math.max(0, (c.choc || 0) - dt); c.saut = Math.max(0, (c.saut || 0) - dt);
        const bal = b && b.haut && !calme ? Math.sin(temps * 1.9 + c.i) : 0, tr = c.choc ? Math.sin(c.choc * 60) * c.choc * 0.35 : 0, ech = c.r * c.vue, sj = c.saut && !calme ? Math.abs(Math.sin(c.saut * 8)) * ech * 0.22 : 0, pose = b && b.rang >= 0, main = b && b.haut; if (main) images.push({ texture: douce(), M: placer(c.x + ech * 0.1, c.y - ech * 0.28, -0.36), l: ech * (c.mot ? 5 : 2.9), h: ech * 2.9, grain: 0, force: 0.8 });
        if (c.mot) {
          const M = placer(c.x, c.y, c.z, { ry: bal * 0.12 + c.tour, rx: bal * 0.03, rz: tr, e: ech }), F = new Float32Array(M); for (let q = 0; q < 3; q++) F[12 + q] += M[8 + q] * 0.17;
          objets.push({ maille: petit("mot", (m) => { m.peindre("#f3f1e7", { brille: 0.25 }); m.boite(0, 0, 0, 2, 1, 0.16, 0.15, ""); }), M, teinte: pose ? [0.62, 0.62, 0.6] : [0.8, 0.8, 0.79], sansOmbre: main }); images.push({ texture: c.texture, M: F, l: 4, h: 2, grain: 0 });
        } else {
          // La tête entière, devant tout le reste : rien ne lui coupe le menton. Posée, elle a derrière elle le rond du site.
          const f = figs[c.id], nu = b && b.attend, z2 = nu ? c.z : c.z + ech * 0.95, q = glisser(c.x, c.y, c.z, z2), t = (ech * q.k * (nu ? 1 : 0.92)) / f.rayonTete; c.rond = (c.rond || 0) + ((pose && !c.vol ? 1 : 0) - (c.rond || 0)) * (1 - Math.exp(-16 * dt));
          if (c.rond > 0.02) { const a = glisser(c.x, c.y, c.z, 0.02); images.push({ texture: rond(), M: placer(a.x, a.y - ech * 0.05, 0.02), l: ech * a.k * 2.5, h: ech * a.k * 2.5, grain: 0, force: c.rond }); }
          figurines.push({ modele: f, seule: true, x: q.x, y: q.y + (nu ? -0.05 : 0.13) * ech + sj, z: z2, taille: t, lacet: nu ? 0.3 : bal * 0.3 + c.tour * 2, roulis: tr, ...LUM, sansOmbre: true });
        }
        if (b && b.coin !== null) { const z = c.z + ech * (c.mot ? 0.3 : 1.9), { x, y, k } = glisser(c.x + ech * (c.mot ? 1.9 : 0.78), c.y - ech * (c.mot ? 0.8 : 0.6), c.z, z), q = Math.max(0.17, ech * 0.36) * k; objets.push({ maille: disque(LIGNES[b.coin].vif), M: placer(x, y, z, { e: q }), teinte: [0.62, 0.62, 0.6], sansOmbre: true }); images.push({ texture: note(b.coin), M: placer(x, y, z + 0.08 * q + 0.02), l: q * 1.5, h: q * 1.5, grain: 0 }); }
      }

      // Pour comparer : neuf têtes sur le cadre, celle qu'on regarde passe devant, en grand.
      const choix = [...tetes.values()].some((s) => s.choisi);
      for (const s of tetes.values()) {
        s.v += ((s.choisi ? 1 : 0) - s.v) * (1 - Math.exp(-12 * dt)); s.o = (s.o ?? 0) + ((choix && !s.choisi ? 1 : 0) - (s.o ?? 0)) * (1 - Math.exp(-10 * dt)); const lum = 1 - s.o * 0.65;
        figurines.push({ modele: figs[s.id], seule: true, x: s.x, y: s.y + s.v * s.r * 0.75, z: Z + s.v * 0.9, taille: (s.r / figs[s.id].rayonTete) * (1 + s.v * 0.42), lacet: 0, teinte: LUM.teinte.map((x) => x * lum), bord: LUM.bord, sansOmbre: true });
      }

      // Le Contrôleur, debout sur le cadre : il se tourne vers le tableau quand on pose une carte.
      maitre.vu += (maitre.la - maitre.vu) * (1 - Math.exp(-10 * dt));
      if (maitre.fig && maitre.vu > 0.02) {
        maitre.geste = Math.max(0, maitre.geste - dt); const parle = maitre.parle > temps, lac = (maitre.geste ? -0.6 : -0.22) + Math.sin(temps * 0.6) * 0.06; maitre.regard += (lac - maitre.regard) * (1 - Math.exp(-9 * dt)); const h = maitre.fig.hauteur * maitre.t;
        figurines.push({ modele: maitre.fig, x: maitre.x, y: P.y + (1 - maitre.vu) * h * 0.2, z: maitre.z, taille: maitre.t * maitre.vu, lacet: maitre.regard, ecrase: Math.sin(temps * 2.1) * 0.01 + (parle ? Math.abs(Math.sin(temps * 11)) * 0.025 : 0), ...LUM, sansOmbre: true }); etat.ancre = [maitre.x - maitre.fig.rayonTete * maitre.t, P.y + maitre.fig.centreTete * maitre.t, maitre.z];
      }

      // L'éponge : sur la tablette, ou qui frotte.
      { ep.t += dt; const [rx, ry, rz] = P.eponge; let x = rx, y = ry, z = rz, r = 0; if (ep.de && ep.t < ep.d) { const u = ep.t / ep.d, a = u < 0.25 ? u * 4 : u > 0.75 ? (1 - u) * 4 : 1; x = mix(rx, ep.de[0] + Math.sin(u * 26) * 0.4, a); y = mix(ry, ep.de[1] + Math.cos(u * 13) * 0.16, a); z = mix(rz, 0.5, a); r = a * pi / 2; } objets.push({ maille: petit("eponge", eponge), M: placer(x, y, z, { rx: r, ry: 0.2 * (1 - r), e: tel ? 0.8 : 1 }), sansOmbre: true }); }
      for (let i = poussieres.length - 1; i >= 0; i--) { const p = poussieres[i]; p.t += dt; if (p.t > p.d) { poussieres.splice(i, 1); continue; } p.vy += p.g * dt; const fr = Math.exp(-2.6 * dt); p.vx *= fr; if (!p.dur) p.vy *= fr; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.d; ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r * (p.dur ? 1 : 1.6 - k * 0.7), c: p.c.map((v) => v * k * p.a), a: p.a * k, dur: p.dur }); }

      for (const f of new Set(figurines.map((x) => x.modele))) f.modeler(temps * 1000);
      VP = m3.dessiner({ cam, amb, objets, images, figurines, ronds, lampes: [] });
      return { objets: objets.length, triangles: Math.round(objets.reduce((s, o) => s + o.maille.nb / 3, 0) + figurines.reduce((s, x) => s + x.modele.nb / 3, 0)) };
    }
    const voiles = [], voile = (i) => (voiles[i] ||= (() => { const c = toucher(8, 8), g = c.getContext("2d"); g.fillStyle = LIGNES[i].vif; g.fillRect(0, 0, 8, 8); return m3.texture(c); })());
    const page = (p) => { if (!VP) return null; const [x, y] = projeter(VP, ...p); return [x * L, y * H]; };
    const scene = { m3, taille, planifier, inscrire, sujet, mettre, aligner, rangs, feter, reagir, humeur, parler, montrer, effacer, surligner: (i) => (surligne.rang = i), presence: (v) => (maitre.la = v ? 1 : 0), ancre: () => (etat.ancre ? page(etat.ancre) : null), cartes, etat, cam, quandPose: null, quandLigne: null, rendre };
    return scene;
  }
  window.Classe = { creer, LIGNES };
})();

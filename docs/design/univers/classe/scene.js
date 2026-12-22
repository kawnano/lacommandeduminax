// L'ardoise, en sobre : un grand tableau sombre, la craie qui écrit pour de vrai, une tablette en bois avec les cartes à venir
// et le Contrôleur. Rien d'autre. Les places viennent de la page (les lignes, la carte) : la scène se construit autour.
"use strict";
(function () {
  const { placer, projeter } = window.Moteur, { Maille } = window.Briques, { hasard, calme } = window.UI;
  const mix = (a, b, t) => a + (b - a) * t, lisse = (u) => u * u * (3 - 2 * u), pi = Math.PI;
  const LIGNES = [
    { nom: "S", c: "#f5d67a" }, { nom: "A", c: "#f2b9a6" }, { nom: "B", c: "#bfe0c2" }, { nom: "C", c: "#b8d1ea" }, { nom: "D", c: "#c3c9c5" },
  ];
  const CRAIE = "#f3f1e7", TABLEAU = "#2b3b3c";
  const COURSIVE = "Playwrite, Georgia, cursive";
  const BOIS = "#c08a55", BOIS2 = "#a8733f";
  function eponge(m) { m.peindre("#f0b64a", { brille: 0.05 }); m.boite(0, 0, 0, 0.36, 0.13, 0.2, 0.07, ""); m.peindre("#4c9a6a", { brille: 0.05 }); m.boite(0, -0.1, 0, 0.35, 0.05, 0.19, 0.04, ""); }

  function creer(toile) {
    const m3 = window.Moteur.creer(toile, { calme, soleil: [-0.3, 0.62, 1], sol: [0.62, 0.52, 0.42] }); if (!m3) return null;
    const figs = {}, petits = {}, petit = (nom, f) => (petits[nom] ||= (() => { const m = new Maille(); f(m); return m3.mailler(m); })());
    const D = 19, Z = 0.45, cam = { x: 0, y: 0, demiL: 4.2, demiH: 7, plan: 0, oeil: [0, 3, D], oeil0: [0, 3, D] };
    let L = 390, H = 664, U = 46, tel = true, temps = 0, VP = null, secousse = 0, places = null, decor = [], fond = null;
    const cartes = new Map(), craies = new Map(), poussieres = [], tetes = new Map(), surligne = { rang: -1, f: [0, 0, 0, 0, 0] };
    const maitre = { fig: null, la: 1, vu: 1, regard: 0, geste: 0, parle: 0 }, ep = { t: 9, d: 0.7, de: null }, etat = { regardX: 0, vx: 0 };

    function taille(l, h) { L = l; H = h; tel = l < 760; U = tel ? l / 8.4 : Math.max(l / 26, h / 11.4); cam.demiL = l / U / 2; cam.demiH = h / U / 2; }
    /** Le point de la scène, à la profondeur z, qui tombe sur le pixel (px, py). */
    const viser = (px, py, z = 0) => { const X = ((px / L) * 2 - 1) * cam.demiL, Y = (1 - (py / H) * 2) * cam.demiH, k = (D - z) / D; return [mix(cam.oeil0[0], X, k), mix(cam.oeil0[1], Y, k), z]; };
    const toucher = (l, h) => { const c = document.createElement("canvas"); c.width = Math.max(2, Math.round(l)); c.height = Math.max(2, Math.round(h)); return c; };

    // --- Le tableau, d'après les places ---
    /** p : { tablette : hauteur du plateau, maitre : { x, h }, rangs : [5 rectangles] ou null, gauche : largeur de la lettre, trait } en pixels de la page. */
    function planifier(p) {
      places = p; for (const o of decor) o.liberer(); decor = []; if (fond) { fond.liberer(); fond = null; }
      const f = (g) => { const m = new Maille(); g(m); const o = m3.mailler(m); decor.push(o); return o; }, bl = cam.demiL * 1.4 + 1, y = viser(0, p.tablette, Z)[1]; p.y = y;
      f((m) => { m.peindre(TABLEAU, { brille: 0.06 }); m.boite(0, 0, -0.1, bl, cam.demiH * 1.5 + 2, 0.1, 0, ""); });
      f((m) => { m.peindre(BOIS, { brille: 0.35 }); m.boite(0, y - 0.09, 0.5, bl, 0.09, 0.62, 0.05, ""); m.peindre(BOIS2, { brille: 0.3 }); m.boite(0, y - 2.1, 0.4, bl, 1.95, 0.55, 0.02, ""); });
      p.eponge = tel ? viser(L * 0.75, H + 40, 0.7) : [viser(p.craies, 0, Z)[0], y + 0.18, Z];
      if (!tel) f((m) => ["#f5d67a", "#f2b9a6", "#b8d1ea"].forEach((c, i) => { const x = p.eponge[0] + 0.85 + i * 0.52; m.peindre(c, { brille: 0.05 }); m.tube([[x, y + 0.07, 0.35 + (i % 2) * 0.2], [x + 0.4, y + 0.07, 0.45 - (i % 2) * 0.15]], 0.065, 8); }));
      // Les traces d'éponge, les traits de craie et les lettres des lignes.
      const k = Math.min(2, 2048 / Math.max(L, H)), c = toucher(L * k, H * k), g = c.getContext("2d"), h = hasard(4); g.scale(k, k); g.lineCap = "round";
      for (let i = 0; i < 9; i++) { const r = 90 + h() * 170; g.save(); g.translate(h() * L, h() * H); g.rotate(h() * pi); g.scale(1, 0.3); const d = g.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, `rgba(235,240,232,${0.02 + h() * 0.02})`); d.addColorStop(1, "rgba(235,240,232,0)"); g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
      const trait = (x, y, X, Y, l, coul) => { g.strokeStyle = coul; g.lineWidth = l; g.beginPath(); const n = Math.max(3, Math.round(Math.hypot(X - x, Y - y) / 40)); for (let i = 0; i <= n; i++) { const u = i / n, a = mix(x, X, u) + (h() - 0.5) * 1.2, b = mix(y, Y, u) + (h() - 0.5) * 1.6; if (i) g.lineTo(a, b); else g.moveTo(a, b); } g.stroke(); };
      if (p.rangs) {
        p.rangs.forEach((r, i) => {
          const l = LIGNES[i], t = Math.min(p.gauche * 0.66, r.height * 0.62); if (i) trait(r.left + 4, r.top, r.left + r.width - 4, r.top, 1.4, "rgba(243,241,231,.34)");
          g.fillStyle = g.strokeStyle = l.c; g.font = `400 ${t}px ${COURSIVE}`; g.textAlign = "center"; const me = g.measureText(l.nom), x = r.left + p.gauche / 2, y = r.top + r.height / 2 + (me.actualBoundingBoxAscent - me.actualBoundingBoxDescent) / 2; g.lineWidth = tel ? 1.2 : 1.8; g.fillText(l.nom, x, y); g.strokeText(l.nom, x, y);
        });
        if (p.trait) trait(...p.trait, 1.8, "rgba(243,241,231,.5)");
      }
      const tx = m3.texture(c); fond = { texture: tx, M: placer(0, 0, 0.012), l: cam.demiL * 2, h: cam.demiH * 2, grain: 0.5, liberer: tx.liberer };
      if (maitre.fig) { const [x] = viser(p.maitre.x, 0, 0.6); Object.assign(maitre, { x, z: 0.6, t: (p.maitre.h / U) * ((D - 0.6) / D) / maitre.fig.hauteur }); }
    }

    // --- La craie : un texte qui s'écrit de gauche à droite ---
    /** nom : la case ; o : { texte, x, y, l, h (pixels), taille, c, aligne, police }. Rien si rien ne change ; texte vide : effacé à l'éponge. */
    function craie(nom, o) {
      const cle = JSON.stringify(o), d = craies.get(nom); if (d && d.cle === cle) return; if (d && !d.part) { d.part = 0.001; craies.set(nom + "#" + Math.random(), d); craies.delete(nom); } if (!o || !o.texte) return;
      const k = 2, c = toucher(o.l * k, o.h * k), n = { cle, o, c, u: 0, d: calme ? 0.01 : Math.min(0.75, 0.16 + o.texte.length * 0.028), force: 1 }; peindreCraie(n, calme ? 1 : 0); n.texture = m3.texture(c); const [x, y] = viser(o.x + o.l / 2, o.y + o.h / 2); n.M = placer(x, y, 0.02); n.L = (o.l / U); n.H = (o.h / U); craies.set(nom, n);
    }
    function peindreCraie(n, u) {
      const { o, c } = n, g = c.getContext("2d"), k = 2; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, o.l, o.h); if (!u) return; g.save(); g.beginPath(); g.rect(0, 0, o.l * (o.aligne === "centre" ? 1 : 1) * u + 2, o.h); g.clip();
      let t = o.taille; const police = (x) => `${o.gras ? 600 : 400} ${x}px ${o.police || COURSIVE}`, couper = () => { g.font = police(t); const mots = o.texte.split(" "), L2 = [""]; for (const m of mots) { const e = (L2.at(-1) + " " + m).trim(); if (g.measureText(e).width > o.l - 8 && L2.at(-1)) L2.push(m); else L2[L2.length - 1] = e; } return L2; };
      let ls = couper(); const maxi = o.lignes || 1; while ((ls.length > maxi || Math.max(...ls.map((x) => g.measureText(x).width)) > o.l - 6 || ls.length * t * 1.5 > o.h + 4) && t > 9) { t *= 0.94; ls = couper(); }
      const pas = t * 1.55, y0 = o.h / 2 - ((ls.length - 1) * pas) / 2; g.fillStyle = g.strokeStyle = o.c || CRAIE; g.textAlign = o.aligne === "centre" ? "center" : "left"; g.lineJoin = "round"; g.lineWidth = Math.max(0.5, t * 0.022);
      ls.forEach((x, i) => { const X = o.aligne === "centre" ? o.l / 2 : 4, Y = y0 + i * pas + t * 0.33; g.fillText(x, X, Y); if (!o.police) g.strokeText(x, X, Y); }); g.restore();
    }

    // --- Les cartes : la tête d'un membre sur son aimant, ou un mot sur une carte épaisse ---
    /** l : [{ id, mot?, teinte? }] ; sans mot, id est un membre. */
    function sujet(l) { for (const c of cartes.values()) if (c.texture) c.texture.liberer(); cartes.clear(); l.forEach((q, i) => { const c = { id: q.id, mot: q.mot, i, x: 0, y: 0, z: 0.3, r: 1, vue: 0, but: null, vol: null, rang: -1, coin: null, tour: 0 }; if (q.mot) { const t = toucher(320, 160), g = t.getContext("2d"); g.fillStyle = "#26302f"; g.textAlign = "center"; g.textBaseline = "middle"; let s = 64; do { g.font = `600 ${s}px Geologica, sans-serif`; s -= 2; } while (Math.max(...q.mot.split("|").map((x) => g.measureText(x).width)) > 284); q.mot.split("|").forEach((x, k, a) => g.fillText(x, 160, 84 + (k - (a.length - 1) / 2) * s * 1.12)); c.texture = m3.texture(t); } cartes.set(q.id, c); }); }
    /** Où va la carte (pixels) : { x, y, r (demi-hauteur), rang, mode, haut (en main), attend (sur la tablette) }. mode « vol » : elle part en arc ; « suit » : elle colle au doigt ; « entre » : elle arrive. null : cachée. */
    function mettre(id, b) {
      const c = cartes.get(id); if (!c) return; if (!b) { c.but = null; c.vol = null; return; }
      const z = b.haut ? 0.6 : b.attend ? Z : 0.3, [x, y] = viser(b.x, b.y, z), but = { x, y, z, r: b.r / U * (D - z) / D, rang: b.rang ?? -1, coin: b.coin ?? null, attend: !!b.attend, haut: !!b.haut }, avant = c.but; c.but = but; c.suit = b.mode === "suit";
      if (!c.vue) Object.assign(c, { x, y, z, r: b.mode === "entre" ? but.r * 0.5 : but.r });
      if (b.mode === "vol" && !calme) c.vol = { t: 0, d: 0.36, x: c.x, y: c.y, z: c.z, r: c.r }; else if ((!avant && b.mode !== "entre") || calme) Object.assign(c, { x, y, z, r: but.r });
    }
    /** Les membres posés sur la tablette, pour comparer : [{ id, x, y, r, choisi }] ; liste vide : personne. */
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

    const disque = (c) => petit("disque" + c, (m) => { m.peindre(c, { brille: 0.4 }); m.poser(0, 0, -0.1, { rx: pi / 2 }, () => m.tour(0, 0, 0, [[0, 0], [0.95, 0], [1, 0.05], [1, 0.12], [0.95, 0.17], [0, 0.17]], 36)); });
    const LUM = { teinte: [1.14, 1.08, 1.02], bord: [0.34, 0.34, 0.32] };

    /** Une image. dt en secondes. */
    function rendre(dt) {
      temps += dt; const objets = [], images = [], figurines = [], ronds = [], P = places; secousse = Math.max(0, secousse - dt);
      cam.oeil = [etat.regardX * 0.7, 3, D]; if (secousse && !calme) { cam.oeil[0] += Math.sin(temps * 70) * secousse; cam.oeil[1] += Math.sin(temps * 57) * secousse; }
      const amb = { fond: [0.17, 0.23, 0.24], loin: [0.03, 0.05, 0.05], brume: [-30, -60], lumSoleil: [1.4, 1.3, 1.12], ciel: [0.6, 0.62, 0.66], sol: [0.46, 0.4, 0.34] };
      for (const o of decor) objets.push({ maille: o });
      if (fond) images.push(fond);

      // Les lignes s'éclairent quand une carte passe dessus.
      if (P.rangs) P.rangs.forEach((r, i) => { const v = surligne.f[i] += ((surligne.rang === i ? 1 : 0) - surligne.f[i]) * (1 - Math.exp(-14 * dt)); const [x, y] = viser(r.left + r.width / 2, r.top + r.height / 2); images.push({ texture: voile(i), M: placer(x, y, 0.015), l: r.width / U, h: r.height / U, grain: 0.25, force: 0.1 + v * 0.3 }); });
      for (const [nom, n] of craies) {
        if (n.part) { n.part += dt; n.force = Math.max(0, 1 - n.part / 0.22); if (!n.force) { n.texture.liberer(); craies.delete(nom); continue; } }
        else if (n.u < 1) { n.u = Math.min(1, n.u + dt / n.d); peindreCraie(n, n.u); n.texture.maj(); if (Math.random() < dt * 20 && !calme) { const [x, y] = viser(n.o.x + n.o.l * n.u, n.o.y + n.o.h * 0.7); poudre(1, x, y, 0.1, { v: 0.3, r: 0.06, a: 0.35, d: 0.6, g: -2 }); } }
        images.push({ texture: n.texture, M: n.M, l: n.L, h: n.H, grain: 0.6, force: n.force });
      }

      // Les cartes : en main, posées sur une ligne, ou en attente sur la tablette.
      for (const c of cartes.values()) {
        const b = c.but; c.vue += ((b ? 1 : 0) - c.vue) * (1 - Math.exp(-14 * dt)); if (!b && c.vue < 0.02) { c.vue = 0; continue; }
        if (b) {
          if (c.vol) { const v = c.vol; v.t += dt; const u = Math.min(1, v.t / v.d), w = lisse(u); c.x = mix(v.x, b.x, w); c.y = mix(v.y, b.y, w) + Math.sin(u * pi) * 0.25; c.z = mix(v.z, b.z, w) + Math.sin(u * pi) * 1.6; c.r = mix(v.r, b.r, w); c.tour = Math.sin(u * pi) * 0.5; if (u >= 1) { c.vol = null; c.tour = 0; c.choc = 0.35; if (b.rang >= 0) { secousse = 0.04; poudre(9, c.x, c.y, 0.15, { v: 2, r: 0.17, a: 0.4 }); if (scene.quandPose) scene.quandPose(c.id); } } }
          else { const k = 1 - Math.exp(-(c.suit ? 30 : 11) * dt); c.x += (b.x - c.x) * k; c.y += (b.y - c.y) * k; c.z += (b.z - c.z) * k; c.r += (b.r - c.r) * k; }
        }
        c.choc = Math.max(0, (c.choc || 0) - dt); c.saut = Math.max(0, (c.saut || 0) - dt);
        const bal = b && b.haut && !calme ? Math.sin(temps * 1.9 + c.i) : 0, tr = c.choc ? Math.sin(c.choc * 60) * c.choc * 0.35 : 0, ech = c.r * c.vue, sj = c.saut && !calme ? Math.abs(Math.sin(c.saut * 8)) * ech * 0.22 : 0, teinte = b && b.rang >= 0 ? LIGNES[b.rang].c : "#f3f1e7";
        if (c.mot) {
          const M = placer(c.x, c.y, c.z, { ry: bal * 0.12 + c.tour, rx: bal * 0.03, rz: tr, e: ech }), F = new Float32Array(M); for (let q = 0; q < 3; q++) F[12 + q] += M[8 + q] * 0.17;
          objets.push({ maille: petit("mot", (m) => { m.peindre("#f3f1e7", { brille: 0.25 }); m.boite(0, 0, 0, 2, 1, 0.16, 0.15, ""); }), M, teinte: b && b.rang >= 0 ? [0.86, 0.86, 0.84] : [0.9, 0.9, 0.88] }); images.push({ texture: c.texture, M: F, l: 4, h: 2, grain: 0 });
        } else {
          const f = figs[c.id], nu = b && b.attend, t = (ech * (nu ? 1 : 0.86)) / f.rayonTete; if (!nu) objets.push({ maille: disque(teinte), M: placer(c.x, c.y, Math.max(0.1, c.z - 0.14), { e: ech, rz: tr }), teinte: [0.78, 0.76, 0.74], sansOmbre: !!(b && b.haut) });
          figurines.push({ modele: f, seule: true, x: c.x, y: c.y - ech * 0.05 + sj, z: c.z + (nu ? 0 : ech * 0.45), taille: t, lacet: nu ? 0.3 : bal * 0.3 + c.tour * 2, roulis: tr, ...LUM, sansOmbre: true });
        }
        if (b && b.coin !== null) { const x = c.x + ech * (c.mot ? 1.9 : 0.78), y = c.y - ech * (c.mot ? 0.95 : 0.72), z = c.z + ech * (c.mot ? 0.3 : 1.75), q = Math.max(0.17, ech * 0.4); objets.push({ maille: disque(LIGNES[b.coin].c), M: placer(x, y, z, { e: q }), teinte: [0.85, 0.83, 0.8], sansOmbre: true }); images.push({ texture: note(b.coin), M: placer(x, y, z + 0.08 * q + 0.02), l: q * 1.5, h: q * 1.5, grain: 0 }); }
      }

      // Pour comparer : neuf têtes sur la tablette, celle qu'on regarde devant son disque jaune.
      for (const s of tetes.values()) {
        s.v += ((s.choisi ? 1 : 0) - s.v) * (1 - Math.exp(-12 * dt)); const y = s.y + s.v * s.r * 0.35; if (s.v > 0.03) objets.push({ maille: disque(LIGNES[0].c), M: placer(s.x, y, Z - 0.3, { e: s.r * 1.32 * s.v }), teinte: [0.85, 0.72, 0.4] });
        figurines.push({ modele: figs[s.id], seule: true, x: s.x, y, z: Z, taille: s.r / figs[s.id].rayonTete, lacet: 0, ...LUM });
      }

      // Le Contrôleur, au bout de la tablette : il se tourne vers le tableau quand on pose une carte.
      maitre.vu += (maitre.la - maitre.vu) * (1 - Math.exp(-10 * dt));
      if (maitre.fig && maitre.vu > 0.02) {
        maitre.geste = Math.max(0, maitre.geste - dt); const parle = maitre.parle > temps, lac = (maitre.geste ? -0.6 : -0.22) + Math.sin(temps * 0.6) * 0.06; maitre.regard += (lac - maitre.regard) * (1 - Math.exp(-9 * dt)); const h = maitre.fig.hauteur * maitre.t;
        figurines.push({ modele: maitre.fig, x: maitre.x, y: P.y - (1 - maitre.vu) * h * 1.3, z: maitre.z, taille: maitre.t, lacet: maitre.regard, ecrase: Math.sin(temps * 2.1) * 0.01 + (parle ? Math.abs(Math.sin(temps * 11)) * 0.025 : 0), ...LUM }); etat.ancre = [maitre.x - maitre.fig.rayonTete * maitre.t, P.y + maitre.fig.centreTete * maitre.t, maitre.z];
      }

      // L'éponge : sur le rebord, ou qui frotte.
      { ep.t += dt; const [rx, ry, rz] = P.eponge; let x = rx, y = ry, z = rz, r = 0; if (ep.de && ep.t < ep.d) { const u = ep.t / ep.d, a = u < 0.25 ? u * 4 : u > 0.75 ? (1 - u) * 4 : 1; x = mix(rx, ep.de[0] + Math.sin(u * 26) * 0.4, a); y = mix(ry, ep.de[1] + Math.cos(u * 13) * 0.16, a); z = mix(rz, 0.5, a); r = a * pi / 2; } objets.push({ maille: petit("eponge", eponge), M: placer(x, y, z, { rx: r, ry: 0.2 * (1 - r) }) }); }
      for (let i = poussieres.length - 1; i >= 0; i--) { const p = poussieres[i]; p.t += dt; if (p.t > p.d) { poussieres.splice(i, 1); continue; } p.vy += p.g * dt; const fr = Math.exp(-2.6 * dt); p.vx *= fr; if (!p.dur) p.vy *= fr; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.d; ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r * (p.dur ? 1 : 1.6 - k * 0.7), c: p.c.map((v) => v * k * p.a), a: p.a * k, dur: p.dur }); }

      for (const f of new Set(figurines.map((x) => x.modele))) f.modeler(temps * 1000);
      VP = m3.dessiner({ cam, amb, objets, images, figurines, ronds, lampes: [] });
      return { objets: objets.length, triangles: Math.round(objets.reduce((s, o) => s + o.maille.nb / 3, 0) + figurines.reduce((s, x) => s + x.modele.nb / 3, 0)) };
    }
    const voiles = {}, voile = (i) => (voiles[i] ||= (() => { const c = toucher(64, 32), g = c.getContext("2d"); g.fillStyle = LIGNES[i].c; g.fillRect(0, 1, 64, 30); return m3.texture(c); })());
    const page = (p) => { if (!VP) return null; const [x, y] = projeter(VP, ...p); return [x * L, y * H]; };
    const scene = { m3, taille, planifier, inscrire, sujet, mettre, aligner, craie, reagir, humeur, parler, montrer, effacer, surligner: (i) => (surligne.rang = i), presence: (v) => (maitre.la = v ? 1 : 0), ancre: () => (etat.ancre ? page(etat.ancre) : null), cartes, craies, etat, cam, quandPose: null, rendre };
    return scene;
  }
  window.Classe = { creer, LIGNES };
})();

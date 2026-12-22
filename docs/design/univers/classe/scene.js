// La salle de classe : le tableau noir en bois, la craie qui écrit pour de vrai, les membres assis de dos à leurs pupitres et le
// Contrôleur en maître. Les places viennent de la page (le tableau, les lignes, la carte) : la scène se construit autour.
"use strict";
(function () {
  const { placer, projeter } = window.Moteur, { Maille, nuance } = window.Briques, { hasard, calme } = window.UI;
  const mix = (a, b, t) => a + (b - a) * t, borne = (x, a, b) => Math.min(b, Math.max(a, x)), pi = Math.PI;
  const LIGNES = [
    { nom: "S", c: "#f5d67a" }, { nom: "A", c: "#f2b9a6" }, { nom: "B", c: "#bfe0c2" }, { nom: "C", c: "#b8d1ea" }, { nom: "D", c: "#c3c9c5" },
  ];
  const MOTS = ["#f5d67a", "#f2b9a6", "#bfe0c2", "#b8d1ea", "#e6d3f2", "#f3f1e7"], CRAIE = "#f3f1e7", TABLEAU = "#2b3b3c";
  const COURSIVE = "Playwrite, Georgia, cursive";
  const lin = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2);

  // --- Le mobilier ---
  const BOIS = "#c08a55", BOIS2 = "#a8733f", TUBE = "#3f6f9c";
  function chaise(m) { // le dossier vu de l'arrière : une planche galbée sur deux tubes
    m.peindre(TUBE, { brille: 0.7 }); for (const s of [-1, 1]) m.tube([[s * 0.42, -1.4, 0.05], [s * 0.42, 0.1, 0.05], [s * 0.4, 0.42, 0.12]], 0.05, 8);
    m.peindre(BOIS, { brille: 0.35 }); m.boite(0, 0.3, 0.1, 0.56, 0.23, 0.055, 0.09, ""); m.peindre(BOIS2, { brille: 0.3 }); m.boite(0, -0.45, -0.45, 0.55, 0.05, 0.5, 0.05, "");
  }
  function pupitre(m, g) {
    m.peindre(BOIS, { brille: 0.4 }); m.boite(0, 0, 0, 0.92, 0.055, 0.5, 0.05, ""); m.peindre(TUBE, { brille: 0.7 }); for (const s of [-1, 1]) m.tube([[s * 0.8, -1.6, 0.35], [s * 0.8, -0.05, 0.35]], 0.05, 8);
    const C = ["#d8554a", "#4c8fd0", "#e8b23a", "#5cae7a"]; m.poser(-0.38, 0.09, 0.05, { ry: 0.25 }, () => { m.peindre(C[g % 4], { brille: 0.3 }); m.boite(0, 0, 0, 0.25, 0.035, 0.33, 0.03, ""); }); m.poser(0.32, 0.075, 0, { ry: -0.18 }, () => { m.peindre("#f7f4ea", { brille: 0.1 }); m.boite(0, 0, 0, 0.27, 0.018, 0.34, 0.01, ""); });
    m.peindre(C[(g + 1) % 4], { brille: 0.4 }); m.tube([[0.66, 0.1, -0.2], [0.72, 0.1, 0.25]], 0.032, 6);
  }
  function eponge(m) { m.peindre("#f0b64a", { brille: 0.05 }); m.boite(0, 0, 0, 0.36, 0.13, 0.2, 0.07, ""); m.peindre("#4c9a6a", { brille: 0.05 }); m.boite(0, -0.1, 0, 0.35, 0.05, 0.19, 0.04, ""); }
  function avion(m) { const f = (a, b, c, k) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); m.peindre(k, { brille: 0.1 }); const q = m.n; for (const p of [a, b, c]) m.som(...p, n[0] / l, n[1] / l, n[2] / l); m.tri(q, q + 1, q + 2); }; const N = [0.6, 0, 0], P = [-0.45, 0, 0], B = [-0.4, -0.2, 0]; f(N, P, [-0.45, 0.06, 0.36], "#ffffff"); f(N, [-0.45, 0.06, -0.36], P, "#eef0f2"); f(N, B, P, "#d9dde2"); }
  function horloge(m) { m.peindre("#b5483d", { brille: 0.6 }); m.poser(0, 0, 0, { rx: pi / 2 }, () => m.tour(0, 0, 0, [[0, 0], [0.6, 0], [0.62, 0.06], [0.62, 0.16], [0.55, 0.2], [0.52, 0.12], [0, 0.12]], 28)); m.peindre("#fbf6e6", { brille: 0.2 }); m.poser(0, 0, 0.125, { rx: pi / 2 }, () => m.tour(0, 0, 0, [[0, 0], [0.52, 0], [0.52, 0.01], [0, 0.012]], 28)); m.peindre("#2c2a28", { brille: 0.3 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * pi; m.boite(Math.sin(a) * 0.43, Math.cos(a) * 0.43, 0.15, i % 3 ? 0.014 : 0.026, i % 3 ? 0.014 : 0.026, 0.008, 0, ""); } }
  function globe(m) { m.peindre("#8a5a2e", { brille: 0.5 }); m.tour(0, 0, 0, [[0, 0], [0.34, 0], [0.34, 0.05], [0.06, 0.12], [0.05, 0.3]], 16); m.peindre("#4c9fd0", { brille: 0.7 }); m.boule(0, 0.72, 0, 0.42, 0.42, 0.42, 20); m.peindre("#69b56a", { brille: 0.4 }); for (const [a, b, r] of [[0.3, 0.3, 0.2], [0.9, -0.2, 0.16], [-0.6, 0.1, 0.19], [-0.2, -0.5, 0.13], [1.7, 0.4, 0.17]]) m.boule(Math.sin(a) * Math.cos(b) * 0.3, 0.72 + Math.sin(b) * 0.3, Math.cos(a) * Math.cos(b) * 0.3, r, r * 1.05, r, 10); m.peindre("#d9a441", { brille: 0.9 }); const p = []; for (let i = 0; i <= 14; i++) { const a = -pi / 2 + 0.35 + (i / 14) * pi; p.push([Math.cos(a) * 0.5, 0.72 + Math.sin(a) * 0.5, 0]); } m.tube(p, 0.03, 6); }
  const livre = (m, x, y, z, l, c, ry) => m.poser(x, y, z, { ry }, () => { m.peindre(c, { brille: 0.35 }); m.boite(0, 0, 0, l, 0.075, 0.3, 0.03, ""); m.peindre("#f5efdd", { brille: 0.05 }); m.boite(0.03, 0, 0.02, l - 0.02, 0.05, 0.295, 0.01, ""); });

  function creer(toile) {
    const m3 = window.Moteur.creer(toile, { calme, soleil: [-0.3, 0.62, 1], sol: [0.62, 0.52, 0.42] }); if (!m3) return null;
    const figs = {}, petits = {}, petit = (nom, f) => (petits[nom] ||= (() => { const m = new Maille(); f(m); return m3.mailler(m); })());
    const cam = { x: 0, y: 0, demiL: 4.2, demiH: 7, plan: 0, oeil: [0, 3, 19] }, D = 19;
    let L = 390, H = 664, U = 46, tel = true, temps = 0, VP = null, secousse = 0, eclair = 0, places = null, decor = [], fond = null, fini = false;
    const eleves = [], cartes = new Map(), craies = new Map(), feuilles = new Map(), poussieres = [], avions = [], surligne = { rang: -1, f: [0, 0, 0, 0, 0] };
    const maitre = { fig: null, regard: 0, cible: 0, geste: 0, vers: null, joie: 0, parle: 0 }, ep = { t: 9, d: 0.7, de: null }, etat = { avance: 0, aiguille: 0, regardX: 0, vx: 0, tous: 0, ambiance: 0, sombre: 0 };

    function taille(l, h) { L = l; H = h; tel = l < 760; U = tel ? l / 8.4 : Math.max(l / 26, h / 11.4); cam.demiL = l / U / 2; cam.demiH = h / U / 2; }
    /** Le point de la scène, à la profondeur z, qui tombe sur le pixel (px, py). */
    const viser = (px, py, z = 0) => { const X = ((px / L) * 2 - 1) * cam.demiL, Y = (1 - (py / H) * 2) * cam.demiH, k = (D - z) / D; return [mix(cam.oeil0[0], X, k), mix(cam.oeil0[1], Y, k), z]; };
    cam.oeil0 = [0, 3, D];
    const toucher = (l, h) => { const c = document.createElement("canvas"); c.width = Math.max(2, Math.round(l)); c.height = Math.max(2, Math.round(h)); return c; };

    // --- Le décor, d'après les places ---
    /** p : { tableau, classe, rangs : [5 rectangles] ou null, gauche : largeur de la lettre } en pixels de la page. */
    function planifier(p) {
      places = p; for (const o of decor) o.liberer(); decor = []; if (fond) { fond.liberer(); fond = null; }
      const T = p.tableau, [x0, y0] = viser(T.left, T.top + T.height), [x1, y1] = viser(T.left + T.width, T.top), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hl = (x1 - x0) / 2, hh = (y1 - y0) / 2, bl = cam.demiL * 1.5 + 1, haut = cam.demiH * 1.4 + 1;
      const f = (g) => { const m = new Maille(); g(m); const o = m3.mailler(m); decor.push(o); return o; }, sol = y0 - 2.6; p.sol = sol; p.cx = cx; p.x1 = x1; p.y0 = y0; p.y1 = y1; p.x0 = x0;
      f((m) => { // le mur, le soubassement, le parquet
        m.peindre("#f0dcae", { brille: 0.05 }); m.boite(0, haut, -0.5, bl, haut * 2, 0.2, 0, ""); const ls = y0 - 0.25; m.peindre("#6f9f8d", { brille: 0.25 }); m.boite(0, (ls + sol) / 2, -0.32, bl, (ls - sol) / 2, 0.08, 0.02, ""); m.peindre("#8a5a34", { brille: 0.35 }); m.boite(0, ls + 0.02, -0.26, bl, 0.1, 0.12, 0.04, ""); m.boite(0, sol + 0.14, -0.22, bl, 0.14, 0.1, 0.04, "");
        const nb = Math.ceil(bl / 0.75); for (let i = -nb; i <= nb; i++) { m.peindre("#5f8f7d", { brille: 0.2 }); m.boite(i * 0.75, (ls + sol) / 2, -0.235, 0.012, (ls - sol) / 2 - 0.1, 0.01, 0, ""); }
        for (let i = 0; i < 16; i++) { m.peindre(nuance("#b98250", 0.9 + 0.16 * ((i * 7) % 5) / 4), { brille: 0.4 }); m.boite(0, sol - 0.05, 0.1 + i * 0.6, bl, 0.05, 0.293, 0.01, ""); }
      });
      f((m) => { // le tableau : cadre, coins de laiton, rebord et craies
        const e = tel ? 0.15 : 0.2; m.peindre(TABLEAU, { brille: 0.12 }); m.boite(cx, cy, -0.1, hl, hh, 0.1, 0, ""); m.peindre("#b57a45", { brille: 0.4 });
        for (const s of [-1, 1]) { m.boite(cx, cy + s * (hh + e * 0.8), 0, hl + e * 1.8, e, 0.2, 0.07, ""); m.boite(cx + s * (hl + e * 0.8), cy, 0, e, hh + e, 0.2, 0.07, ""); }
        m.peindre("#d9a441", { brille: 0.9 }); for (const s of [-1, 1]) for (const t of [-1, 1]) m.boule(cx + s * (hl + e * 0.8), cy + t * (hh + e * 0.8), 0.2, e * 0.42, e * 0.42, 0.05, 10);
        m.peindre("#a56b39", { brille: 0.4 }); m.boite(cx, y0 - e * 1.7, 0.3, hl * 0.96, 0.05, 0.32, 0.04, ""); m.boite(cx, y0 - e * 1.7 + 0.08, 0.6, hl * 0.96, 0.07, 0.035, 0.03, "");
        LIGNES.forEach((l, i) => { m.peindre(l.c, { brille: 0.05 }); const x = cx - hl * 0.8 + i * (tel ? 0.52 : 0.62); m.tube([[x, y0 - e * 1.7 + 0.12, 0.3 + (i % 2) * 0.1], [x + 0.38, y0 - e * 1.7 + 0.12, 0.36 - (i % 2) * 0.08]], 0.06, 8); });
      });
      p.eponge = [cx + hl * 0.72, y0 - (tel ? 0.15 : 0.2) * 1.7 + 0.2, 0.36];
      if (!tel) f((m) => { // le bureau du maître, sur le côté
        const [bx] = viser(L - (L - T.left - T.width) * 0.2 - 30, 0, 1.2), by = sol + 1.75; m.peindre("#9a6233", { brille: 0.45 }); m.boite(bx, by, 0.9, 1.5, 0.08, 0.7, 0.05, ""); m.boite(bx, (by + sol) / 2 - 0.05, 1.35, 1.35, (by - sol) / 2, 0.06, 0.03, ""); m.poser(bx + 0.75, by + 0.08, 0.7, {}, () => globe(m)); livre(m, bx - 0.55, by + 0.15, 0.8, 0.42, "#c94f43", 0.12); livre(m, bx - 0.5, by + 0.3, 0.82, 0.38, "#3f7fb5", -0.1); livre(m, bx - 0.58, by + 0.45, 0.8, 0.35, "#e0a93a", 0.2); m.peindre("#d43c36", { brille: 0.7 }); m.boule(bx - 0.55, by + 0.7, 0.8, 0.18, 0.17, 0.18, 14); m.peindre("#6a4a2a", { brille: 0.2 }); m.tube([[bx - 0.55, by + 0.83, 0.8], [bx - 0.51, by + 0.96, 0.8]], 0.018, 5);
      });
      p.horloge = viser(tel ? L / 2 : T.left + T.width / 2, tel ? 31 : 32, -0.15);
      // Le fond du tableau : traces d'éponge, traits de craie et lettres des lignes.
      const k = Math.min(2, 2048 / Math.max(T.width, T.height)), c = toucher(T.width * k, T.height * k), g = c.getContext("2d"), h = hasard(4); g.scale(k, k); g.lineCap = "round";
      for (let i = 0; i < 26; i++) { const x = h() * T.width, y = h() * T.height, r = 30 + h() * 90, a = h() * pi; g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.28); const d = g.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, `rgba(235,240,232,${0.035 + h() * 0.045})`); d.addColorStop(1, "rgba(235,240,232,0)"); g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
      const main = (x, y, X, Y, ep2, coul) => { g.strokeStyle = coul; g.lineWidth = ep2; g.beginPath(); const n = Math.max(3, Math.round(Math.hypot(X - x, Y - y) / 40)); for (let i = 0; i <= n; i++) { const u = i / n, X2 = mix(x, X, u) + (h() - 0.5) * 1.2, Y2 = mix(y, Y, u) + (h() - 0.5) * 1.6; if (i) g.lineTo(X2, Y2); else g.moveTo(X2, Y2); } g.stroke(); };
      if (p.rangs) p.rangs.forEach((r, i) => {
        const x = r.left - T.left, y = r.top - T.top, l = LIGNES[i], ta = Math.min(p.gauche * 0.62, r.height * 0.66); if (i) main(x + 4, y - 1.5, x + r.width - 4, y - 1.5, 1.6, "rgba(243,241,231,.42)");
        g.fillStyle = l.c; g.font = `400 ${ta}px ${COURSIVE}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; const me = g.measureText(l.nom); g.fillText(l.nom, x + p.gauche / 2, y + r.height / 2 + (me.actualBoundingBoxAscent - me.actualBoundingBoxDescent) / 2); g.strokeStyle = l.c; g.lineWidth = tel ? 1.1 : 1.6; g.strokeText(l.nom, x + p.gauche / 2, y + r.height / 2 + (me.actualBoundingBoxAscent - me.actualBoundingBoxDescent) / 2);
      });
      if (p.rangs) { const a = p.rangs[0], b = p.rangs.at(-1), x = a.left - T.left + p.gauche; main(x, a.top - T.top + 6, x, b.top + b.height - T.top - 6, 1.6, "rgba(243,241,231,.42)"); if (p.trait) main(p.trait[0] - T.left, p.trait[1] - T.top, p.trait[2] - T.left, p.trait[3] - T.top, 2.2, "rgba(243,241,231,.6)"); }
      const tx = m3.texture(c); fond = { texture: tx, M: placer(cx, cy, 0.012), l: hl * 2, h: hh * 2, grain: 0.55, liberer: tx.liberer };
      asseoir();
    }
    /** Les places des élèves et du maître, dans la bande du bas. */
    function asseoir() {
      const C = places.classe, n = eleves.length; if (!n) return; const pres = Math.ceil(n / 2), loin = n - pres, large = tel ? L : Math.min(L * 0.78, 1040), e1 = Math.min(large / (pres + 0.1), tel ? 90 : 170), gauche = tel ? L / 2 : L / 2 - L * 0.06;
      eleves.forEach((s, i) => {
        const av = i < pres, z = av ? 4.1 : 2.1, py = C.top + C.height * (av ? 0.62 : 0.29), px = av ? gauche + (i - (pres - 1) / 2) * e1 : gauche - (tel ? e1 * 0.62 : 0) + (i - pres - (loin - 1) / 2) * e1 * (tel ? 0.92 : 1), tf = (e1 / U) / (2 * s.fig.rayonTete) / (D / (D - z)) * (tel ? 0.93 : 0.66) * 1.0, t = Math.min(tf, tel ? 0.74 : 0.86) * (av ? 1 : 0.98), [x, y] = viser(px, py, z);
        Object.assign(s, { x, z, t, y: y - s.fig.centreTete * t, av, px, py });
      });
      const z = tel ? 1.1 : 2.3, t = tel ? 0.98 : 1.02, px = tel ? L - 52 : places.tableau.left + places.tableau.width - 110, py = tel ? C.top + C.height * 0.2 : C.top + C.height * 0.12, [x, y] = viser(px, py, z); Object.assign(maitre, { x, z, t, y: y - maitre.fig.centreTete * t });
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
    function sujet(l) { for (const c of cartes.values()) if (c.texture) c.texture.liberer(); cartes.clear(); l.forEach((q, i) => { const c = { id: q.id, mot: q.mot, i, x: 0, y: 0, z: 0.3, r: 1, vue: 0, but: null, vol: null, rang: -1, coin: null, tour: 0 }; if (q.mot) { const t = toucher(320, 160), g = t.getContext("2d"); g.fillStyle = "#26302f"; g.textAlign = "center"; g.textBaseline = "middle"; let s = 64; do { g.font = `600 ${s}px Geologica, sans-serif`; s -= 2; } while (Math.max(...q.mot.split("|").map((x) => g.measureText(x).width)) > 284); q.mot.split("|").forEach((x, k, a) => g.fillText(x, 160, 84 + (k - (a.length - 1) / 2) * s * 1.12)); c.texture = m3.texture(t); c.teinte = MOTS[i % 6]; } cartes.set(q.id, c); }); for (const s of eleves) { s.note = -1; s.debout = 0; } }
    /** Où va la carte (pixels) : { x, y, r (demi-hauteur), rang, mode }. mode « vol » : elle part en arc ; « suit » : elle colle au doigt ; sinon elle glisse. null : cachée. */
    function mettre(id, b) {
      const c = cartes.get(id); if (!c) return; if (!b) { c.but = null; c.vol = null; return; } const z = b.haut ? 0.6 : 0.3, [x, y] = viser(b.x, b.y, z), but = { x, y, z, r: b.r / U * (D - z) / D, rang: b.rang ?? -1, coin: b.coin ?? null }, avant = c.but; c.but = but; c.suit = b.mode === "suit";
      if (!c.vue) Object.assign(c, { x, y: y + (b.mode === "entre" ? 0.6 : 0), z, r: b.mode === "entre" ? but.r * 0.5 : but.r });
      if (b.mode === "vol" && !calme) c.vol = { t: 0, d: 0.36, x: c.x, y: c.y, z: c.z, r: c.r }; else if (!avant || calme) { if (b.mode !== "entre" || calme) Object.assign(c, { x, y, z, r: but.r }); }
    }

    // --- Ce qui arrive ---
    const poudre = (nb, x, y, z, { v = 1.4, r = 0.16, c = [0.86, 0.85, 0.78], a = 0.5, d = 0.8, g = -0.7, dur = 0 } = {}) => { if (calme) nb = Math.ceil(nb / 4); for (let i = 0; i < nb; i++) { const q = Math.random() * 6.283, s = v * (0.25 + Math.random()); poussieres.push({ x, y, z: z + Math.random() * 0.3, vx: Math.cos(q) * s, vy: Math.sin(q) * s, r: r * (0.5 + Math.random()), c, a, d: d * (0.6 + Math.random() * 0.7), t: 0, g, dur }); } };
    const eleve = (id) => eleves.find((s) => s.id === id);
    const HUMEURS = [["victoire", "waouh", "fier"], ["sourire", "content", "clin"], ["neutre", "blase", "sceptique"], ["decu", "gene", "boude"], ["choque", "larmes", "boude", "colere"]];
    /** L'élève se retourne et montre ce qu'il pense de sa note. */
    function reagir(id, rang, d = 2.3) { const s = eleve(id); if (!s) return; s.face = d; s.saut = rang === 0 ? 1.3 : 0; s.note = rang; const l = HUMEURS[rang]; s.fig.jeu.jouer(l[Math.floor(Math.random() * l.length)], temps * 1000, { duree: d * 1000 }); }
    const humeur = (id, nom, d = 2) => { const f = id === "maitre" ? maitre.fig : eleve(id)?.fig; if (f) f.jeu.jouer(nom, temps * 1000, { duree: d * 1000 }); };
    const tourner = (id, d) => { const s = eleve(id); if (s) s.face = d; };
    const lever = (id) => { for (const s of eleves) s.debout = s.id === id ? 1 : 0; };
    const noter = (id, rang) => { const s = eleve(id); if (s) s.note = rang; };
    const parler = (ms) => { maitre.fig.jeu.parler(ms, temps * 1000); maitre.parle = temps + ms / 1000; };
    const montrer = (px, py) => { maitre.vers = viser(px, py, 0.3); maitre.geste = 1.1; };
    /** Un coup d'éponge autour d'un point de la page. */
    function effacer(px, py) { ep.t = 0; ep.de = viser(px, py, 0.3); poudre(10, ep.de[0], ep.de[1], 0.4, { v: 1.6, r: 0.22, d: 1.1 }); }
    const lancer = () => { if (calme) return; const g = Math.random() < 0.5 ? -1 : 1; avions.push({ t: 0, d: 2.4 + Math.random() * 0.8, g, y: places.y0 + (0.4 + Math.random() * 1.2), h: 0.8 + Math.random() * 1.3, z: 1.6 + Math.random() }); };
    /** La photo : tout le monde se tourne vers l'appareil, éclair, et on garde l'image. */
    function classer(tous) { etat.tous = tous ? 1 : 0; }
    const flash = () => { eclair = 1; };

    async function personnage(id) { return (figs[id] ||= await m3.charger(id, window.MODELES[id].corps)); }
    async function inscrire(ids) { maitre.fig = await personnage("controleur"); for (const id of ids) { const fig = await personnage(id); eleves.push({ id, fig, tour: 0, face: 0, saut: 0, note: -1, debout: 0, leve: 0, g: eleves.length }); } }
    // Les notes à la craie collées derrière les chaises, et sur les cartes quand on compare.
    const notes = {}; const note = (r) => (notes[r] ||= (() => { const c = toucher(96, 96), g = c.getContext("2d"); g.fillStyle = "#26302f"; g.textAlign = "center"; g.font = "600 74px Geologica, sans-serif"; g.fillText(LIGNES[r].nom, 48, 75); return m3.texture(c); })());

    /** Une image. dt en secondes. */
    function rendre(dt) {
      temps += dt; const objets = [], images = [], figurines = [], ronds = [], lampes = [], P = places; secousse = Math.max(0, secousse - dt); eclair = Math.max(0, eclair - dt * 1.9); etat.sombre += (etat.ambiance - etat.sombre) * (1 - Math.exp(-4 * dt));
      cam.oeil = [Math.sin(temps * 0.3) * (calme ? 0 : 0.35) + etat.regardX * 0.9, 3 + Math.sin(temps * 0.23) * (calme ? 0 : 0.15), D];
      if (secousse && !calme) { cam.oeil[0] += Math.sin(temps * 70) * secousse; cam.oeil[1] += Math.sin(temps * 57) * secousse; }
      const e = eclair, so = etat.sombre, amb = { fond: [0.9, 0.8, 0.6], loin: [0.75, 0.6, 0.38], brume: [-30, -60], lumSoleil: [1.5, 1.34, 1.08].map((v, i) => v * mix(1, [0.42, 0.5, 0.7][i], so) + e * 2.5), ciel: [0.62, 0.64, 0.68].map((v, i) => v * mix(1, [0.5, 0.55, 0.75][i], so) + e), sol: [0.46, 0.37, 0.28].map((v) => v * mix(1, 0.55, so)) };
      for (const o of decor) objets.push({ maille: o });
      if (fond) images.push(fond);

      // L'horloge avance avec les cartes.
      const [hx, hy, hz] = P.horloge, eh = tel ? 0.72 : 0.8; etat.aiguille += (etat.avance - etat.aiguille) * (1 - Math.exp(-5 * dt)); if (P.montre !== false) { objets.push({ maille: petit("horloge", horloge), M: placer(hx, hy, hz, { e: eh }) }); for (const [nom, l, ep2, a] of [["gr", 0.36, 0.022, etat.aiguille * 2 * pi], ["pt", 0.23, 0.034, etat.aiguille * pi / 6 + 2.1]]) objets.push({ maille: petit("aig" + nom, (m) => { m.peindre("#2c2a28", { brille: 0.4 }); m.boite(0, l / 2, 0, ep2, l / 2 + 0.04, 0.012, 0.01, ""); }), M: placer(hx, hy, hz + 0.17 * eh, { rz: -a, e: eh }) }); }

      // Les lignes du tableau s'éclairent quand une carte passe dessus.
      if (P.rangs) P.rangs.forEach((r, i) => { const v = surligne.f[i] += ((surligne.rang === i ? 1 : 0) - surligne.f[i]) * (1 - Math.exp(-14 * dt)); const [x, y] = viser(r.left + r.width / 2, r.top + r.height / 2); images.push({ texture: voile(i), M: placer(x, y, 0.015), l: r.width / U, h: r.height / U, grain: 0.35, force: 0.15 + v * 0.28 }); });
      for (const [nom, n] of craies) {
        if (n.part) { n.part += dt; n.force = Math.max(0, 1 - n.part / 0.22); if (!n.force) { n.texture.liberer(); craies.delete(nom); continue; } }
        else if (n.u < 1) { n.u = Math.min(1, n.u + dt / n.d); peindreCraie(n, n.u); n.texture.maj(); if (Math.random() < dt * 30 && !calme) { const [x, y] = viser(n.o.x + n.o.l * n.u, n.o.y + n.o.h * 0.7); poudre(1, x, y, 0.1, { v: 0.3, r: 0.07, a: 0.4, d: 0.7, g: -2 }); } }
        images.push({ texture: n.texture, M: n.M, l: n.L, h: n.H, grain: 0.75, force: n.force });
      }
      // Les feuilles de papier (choix du sujet), aimantées au tableau.
      for (const f of feuilles.values()) { const k = 1 - Math.exp(-12 * dt); f.v += ((f.choisie ? 1 : 0) - f.v) * k; f.a = (f.a ?? 0) + (1 - (f.a ?? 0)) * (1 - Math.exp(-9 * dt)); const z = 0.06 + f.v * 0.32, [x, y] = viser(f.r.left + f.r.width / 2, f.r.top + f.r.height / 2, z), M = placer(x, y, z, { rz: f.rz * (1 - f.v), e: 1 + f.v * 0.02 }), l = f.r.width / U, h = f.r.height / U; objets.push({ maille: f.maille, M, teinte: [0.86, mix(0.86, 0.72, f.v), mix(0.86, 0.3, f.v)] }); images.push({ texture: f.texture, M: placer(x, y, z + 0.04, { rz: f.rz * (1 - f.v) }), l, h, grain: 0 }); objets.push({ maille: petit("aimant" + (f.choisie ? 1 : 0), (m) => { m.peindre(f.choisie ? "#f0b52e" : "#c9564a", { brille: 0.8 }); m.poser(0, 0, 0, { rx: pi / 2 }, () => m.tour(0, 0, 0, [[0, 0], [0.15, 0], [0.16, 0.03], [0.14, 0.12], [0, 0.13]], 16)); }), M: placer(x, y + h / 2 - 0.1, z + 0.04) }); }

      // Les cartes
      for (const c of cartes.values()) {
        const b = c.but; c.vue += ((b ? 1 : 0) - c.vue) * (1 - Math.exp(-14 * dt)); if (!b && c.vue < 0.02) { c.vue = 0; continue; }
        if (b) {
          if (c.vol) { const v = c.vol; v.t += dt; const u = Math.min(1, v.t / v.d), w = u * u * (3 - 2 * u); c.x = mix(v.x, b.x, w); c.y = mix(v.y, b.y, w) + Math.sin(u * pi) * 0.25; c.z = mix(v.z, b.z, w) + Math.sin(u * pi) * 1.6; c.r = mix(v.r, b.r, w); c.tour = Math.sin(u * pi) * 0.5; if (u >= 1) { c.vol = null; c.tour = 0; c.choc = 0.35; if (b.rang >= 0) { secousse = 0.05; poudre(12, c.x, c.y, 0.15, { v: 2.2, r: 0.2, a: 0.45 }); if (scene.quandPose) scene.quandPose(c.id); } } }
          else { const k = 1 - Math.exp(-(c.suit ? 30 : 11) * dt); c.x += (b.x - c.x) * k; c.y += (b.y - c.y) * k; c.z += (b.z - c.z) * k; c.r += (b.r - c.r) * k; }
        }
        c.choc = Math.max(0, (c.choc || 0) - dt); const main = !b || b.rang < 0, bal = main && !calme ? Math.sin(temps * 1.9 + c.i) : 0, tr = c.choc ? Math.sin(c.choc * 60) * c.choc * 0.35 : 0, ech = c.r * c.vue, teinte = b && b.rang >= 0 ? LIGNES[b.rang].c : "#f3f1e7";
        if (c.mot) {
          const M = placer(c.x, c.y, c.z, { ry: bal * 0.16 + c.tour, rx: bal * 0.03, rz: tr + bal * 0.02, e: ech }); objets.push({ maille: petit("mot" + c.teinte, (m) => { m.peindre(c.teinte, { brille: 0.35 }); m.boite(0, 0, 0, 2, 1, 0.16, 0.15, ""); }), M, teinte: [0.8, 0.8, 0.8] }); const F = new Float32Array(M); for (let q = 0; q < 3; q++) F[12 + q] += M[8 + q] * 0.17; images.push({ texture: c.texture, M: F, l: 4, h: 2, grain: 0 });
        } else {
          const f = figs[c.id], t = (ech * 0.86) / f.rayonTete, [tx, ty] = [c.x, c.y - ech * 0.05]; objets.push({ maille: petit("disque" + teinte, (m) => { m.peindre(teinte, { brille: 0.45 }); m.poser(0, 0, -0.1, { rx: pi / 2 }, () => m.tour(0, 0, 0, [[0, 0], [0.95, 0], [1, 0.05], [1, 0.12], [0.95, 0.17], [0, 0.17]], 36)); }), M: placer(c.x, c.y, Math.max(0.1, c.z - 0.14), { e: ech, rz: tr }) });
          figurines.push({ modele: f, seule: true, x: tx, y: ty, z: c.z + ech * 0.45, taille: t, lacet: bal * 0.3 + c.tour * 2, roulis: tr, tangage: 0, teinte: [1.12, 1.08, 1.02], bord: [0.12, 0.12, 0.12], sansOmbre: ech < 0.4 });
        }
        if (b && b.coin !== null) { const cl = c.mot ? 1.9 : 0.78, x = c.x + ech * cl, y = c.y - ech * (c.mot ? 0.95 : 0.72), z = c.z + ech * (c.mot ? 0.3 : 1.75), q = Math.max(0.17, ech * 0.42); objets.push({ maille: petit("pastille" + b.coin, (m) => { m.peindre(LIGNES[b.coin].c, { brille: 0.4 }); m.poser(0, 0, -0.1, { rx: pi / 2 }, () => m.tour(0, 0, 0, [[0, 0], [1, 0], [1, 0.14], [0, 0.14]], 24)); }), M: placer(x, y, z, { e: q }) }); images.push({ texture: note(b.coin), M: placer(x, y, z + 0.06), l: q * 1.5, h: q * 1.5, grain: 0 }); }
      }

      // Les élèves : de dos, ils se retournent quand on parle d'eux.
      for (const s of eleves) {
        s.face = Math.max(0, s.face - dt); s.saut = Math.max(0, s.saut - dt); const veut = s.face > 0 || etat.tous ? 1 : 0; s.tour += (veut - s.tour) * (1 - Math.exp(-7 * dt)); s.leve += ((s.debout || etat.tous ? 1 : 0) - s.leve) * (1 - Math.exp(-7 * dt));
        const o = temps * 0.7 + s.g * 1.9, coup = Math.sin(o) > 0.6 ? Math.sin(o * 2.3) : 0, sj = s.saut > 0 ? Math.abs(Math.sin(s.saut * 9)) * 0.35 : 0, t = s.t, y = s.y + s.leve * 0.3 * t + sj;
        figurines.push({ modele: s.fig, x: s.x, y, z: s.z, taille: t, lacet: pi * (1 - s.tour) + Math.sin(temps * 1.3 + s.g) * 0.04, regard: s.tour < 0.4 ? coup * 0.35 * (1 - s.leve) : 0, jA: (1 - s.tour) * 1.2, jB: (1 - s.tour) * 1.2, ecrase: Math.sin(temps * 2 + s.g) * 0.012 + (sj ? 0.04 : 0), roulis: s.leve && !etat.tous ? Math.sin(temps * 6) * 0.03 : 0, teinte: [1.12, 1.06, 0.98].map((v, i) => v * mix(1, [0.6, 0.66, 0.85][i], so) + e * 0.7), bord: [0.3, 0.26, 0.18] });
        const cy = s.y + s.fig.centreTete * t - s.fig.rayonTete * t * 1.02 - 0.42 * t; objets.push({ maille: petit("chaise", chaise), M: placer(s.x, cy, s.z + 0.55 * t, { e: t * 1.05 }) }, { maille: petit("pupitre" + (s.g % 4), (m) => pupitre(m, s.g)), M: placer(s.x, cy - 0.02, s.z - 1.15 * t, { e: t * 1.05 }) });
        if (s.note >= 0) { const q = 0.21 * t * 1.05, ny = cy + 0.3 * t, nz = s.z + 0.55 * t + 0.19 * t; objets.push({ maille: petit("etiquette" + s.note, (m) => { m.peindre(LIGNES[s.note].c, { brille: 0.2 }); m.boite(0, 0, 0, 1.25, 1, 0.08, 0.12, ""); }), M: placer(s.x, ny, nz, { e: q }) }); images.push({ texture: note(s.note), M: placer(s.x, ny, nz + 0.03), l: q * 1.9, h: q * 1.9, grain: 0 }); }
      }

      // Le maître : il regarde la classe, montre le tableau avec sa baguette.
      if (maitre.fig) {
        maitre.geste = Math.max(0, maitre.geste - dt); maitre.joie = Math.max(0, maitre.joie - dt); const parle = maitre.parle > temps, g = Math.min(1, maitre.geste * 4) * Math.min(1, 1.2 - 0), lac = -0.45 * g - 0.12 + Math.sin(temps * 0.6) * 0.14; maitre.regard += (lac - maitre.regard) * (1 - Math.exp(-9 * dt)); const sj = maitre.joie > 0 ? Math.abs(Math.sin(maitre.joie * 8)) * 0.3 : 0;
        figurines.push({ modele: maitre.fig, x: maitre.x, y: maitre.y + sj, z: maitre.z, taille: maitre.t, lacet: maitre.regard, ecrase: Math.sin(temps * 2.1) * 0.012 + (parle ? Math.abs(Math.sin(temps * 11)) * 0.03 : 0), teinte: [1.1, 1.05, 0.98].map((v, i) => v * mix(1, [0.6, 0.66, 0.85][i], so) + e * 0.7), bord: [0.3, 0.26, 0.18] });
        const mx = maitre.x - 0.52 * maitre.t, my = maitre.y + 0.62 * maitre.t, mz = maitre.z + 0.35, V = maitre.vers && g > 0 ? maitre.vers : [mx - 1, my + 1.6, mz], ang = Math.atan2(V[1] - my, V[0] - mx), but = mix(2.15, ang, g); maitre.ang = (maitre.ang ?? but) + (but - (maitre.ang ?? but)) * (1 - Math.exp(-12 * dt)); objets.push({ maille: petit("baguette", (m) => { m.peindre("#b98a52", { brille: 0.4 }); m.tube([[-0.18, 0, 0], [1.35, 0, 0]], (u) => 0.045 - 0.022 * u, 8); m.peindre("#c9473c", { brille: 0.5 }); m.boule(1.36, 0, 0, 0.05, 0.05, 0.05, 8); }), M: placer(mx, my + sj, mz, { rz: maitre.ang, e: tel ? 0.85 : 1.1 }) });
        etat.ancre = [maitre.x, maitre.y + maitre.fig.hauteur * maitre.t, maitre.z];
      }

      // L'éponge : sur le rebord, ou qui frotte.
      { ep.t += dt; const [rx, ry, rz] = P.eponge; let x = rx, y = ry, z = rz, r = 0; if (ep.de && ep.t < ep.d) { const u = ep.t / ep.d, a = u < 0.25 ? u * 4 : u > 0.75 ? (1 - u) * 4 : 1; x = mix(rx, ep.de[0] + Math.sin(u * 26) * 0.4, a); y = mix(ry, ep.de[1] + Math.cos(u * 13) * 0.16, a); z = mix(rz, 0.5, a); r = a * pi / 2; } objets.push({ maille: petit("eponge", eponge), M: placer(x, y, z, { rx: r, ry: 0.2 * (1 - r) }) }); }
      for (let i = avions.length - 1; i >= 0; i--) { const a = avions[i]; a.t += dt; const u = a.t / a.d; if (u > 1) { avions.splice(i, 1); continue; } const x = a.g * mix(-1, 1, u) * (cam.demiL + 1.2), y = a.y + Math.sin(u * pi) * a.h, dy = Math.cos(u * pi) * a.h * pi / (2 * cam.demiL + 2.4); objets.push({ maille: petit("avion", avion), M: placer(x, y, a.z, { ry: a.g > 0 ? 0 : pi, rz: Math.atan(dy), rx: 0.5 + Math.sin(a.t * 5) * 0.2, e: tel ? 0.75 : 1 }) }); }
      for (let i = poussieres.length - 1; i >= 0; i--) { const p = poussieres[i]; p.t += dt; if (p.t > p.d) { poussieres.splice(i, 1); continue; } p.vy += p.g * dt; const fr = Math.exp(-2.6 * dt); p.vx *= fr; if (!p.dur) p.vy *= fr; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.d; ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r * (p.dur ? 1 : 1.6 - k * 0.7), c: p.c.map((v) => v * k * p.a), a: p.a * k, dur: p.dur }); }

      for (const f of new Set(figurines.map((x) => x.modele))) f.modeler(temps * 1000);
      VP = m3.dessiner({ cam, amb, objets, images, figurines, ronds, lampes });
      return { objets: objets.length, triangles: Math.round(objets.reduce((s, o) => s + o.maille.nb / 3, 0) + figurines.reduce((s, x) => s + x.modele.nb / 3, 0)) };
    }
    const voiles = {}, voile = (i) => (voiles[i] ||= (() => { const c = toucher(64, 32), g = c.getContext("2d"); g.fillStyle = LIGNES[i].c; g.fillRect(2, 1, 60, 30); return m3.texture(c); })());
    /** Une feuille d'écolier, avec sa marge et ses carreaux. o : { r, titre, sous, choisie } ; null : enlevée. */
    function feuille(nom, o) {
      const f = feuilles.get(nom); if (!o) { if (f) { f.texture.liberer(); f.maille.liberer(); feuilles.delete(nom); } return; } if (f && f.titre === o.titre && f.r.width === o.r.width && f.r.height === o.r.height) { f.choisie = o.choisie; f.r = o.r; return; } if (f) feuille(nom, null);
      const { r } = o, k = 2.5, c = toucher(r.width * k, r.height * k), g = c.getContext("2d"); g.scale(k, k); g.strokeStyle = "rgba(110,140,200,.32)"; g.lineWidth = 0.7; for (let y = 12; y < r.height; y += 9) { g.beginPath(); g.moveTo(4, y); g.lineTo(r.width - 4, y); g.stroke(); } g.strokeStyle = "rgba(214,84,84,.6)"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(20, 3); g.lineTo(20, r.height - 3); g.stroke();
      g.fillStyle = "#2a3f7a"; g.textAlign = "left"; let t = tel ? 19 : 25; const mots = r.height < 62 ? [o.titre.replace("|", " ")] : o.titre.split("|"); do { g.font = `400 ${t}px ${COURSIVE}`; t -= 0.5; } while (Math.max(...mots.map((x) => g.measureText(x).width)) > r.width - 38); mots.forEach((x, i) => { g.fillText(x, 28, r.height / 2 + t * 0.32 + (i - (mots.length - 1) / 2) * t * 1.6); }); 
      const m = new Maille(); m.peindre("#fbf8ee", { brille: 0.08 }); m.boite(0, 0, 0, r.width / U / 2, r.height / U / 2, 0.035, 0.03, ""); feuilles.set(nom, { ...o, v: o.choisie ? 1 : 0, rz: (feuilles.size % 2 ? -1 : 1) * 0.016, texture: m3.texture(c), maille: m3.mailler(m) });
    }
    const page = (p) => { if (!VP) return null; const [x, y] = projeter(VP, ...p); return [x * L, y * H]; };
    const scene = { m3, taille, planifier, inscrire, sujet, mettre, craie, feuille, reagir, humeur, tourner, lever, noter, parler, montrer, effacer, lancer, classer, flash, poudre, surligner: (i) => (surligne.rang = i), feter: () => (maitre.joie = 1.6), ancre: () => page(etat.ancre || [0, 0, 0]), eleves, cartes, craies, etat, cam, quandPose: null, rendre, places: () => places, tetes: () => eleves.map((s) => { const p = page([s.x, s.y + s.fig.centreTete * s.t, s.z]); return p && { id: s.id, x: p[0], y: p[1], r: s.fig.rayonTete * s.t * U * D / (D - s.z) }; }) };
    return scene;
  }
  window.Classe = { creer, LIGNES };
})();

// La balance, son univers : une poutre de chantier en plein ciel, au bout d'une grue, au-dessus de la ville.
// La poutre est l'échelle de 0 à 100. La balance est dans la cabine du grutier : elle seule sait où accrocher.
// À la révélation, le crochet descend sur la cible et soulève la poutre : ceux qui sont trop loin tombent, en parachute.
"use strict";
(function () {
  const { mul, translation, echelle, tourX, tourY, tourZ, suite, ecrire, arrondi } = PleinJour;
  const { Maille } = Briques;
  const TAILLES = { nain: 0.94, gobelin: 0.88, chat: 0.86, parrain: 0.96, randonneur: 0.9, coureur: 0.86, gorille: 1.0, ours: 0.98, durag: 0.94 };
  const DEMI = 4; // la poutre utile : de -4 (0) à +4 (100)
  const X = (v) => (v / 100 - 0.5) * 2 * DEMI;
  const ZONES = [[12, "#ffd75a"], [7.5, "#ff9a1f"], [3, "#0f8f4c"]];
  const JIB = 11.4; // la flèche de la grue
  const TEXTE = '800 $ "Saira", sans-serif', POCHOIR = '400 $ "Saira Stencil One", "Saira", sans-serif';
  const doux = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v));
  const alea = (g) => () => { g |= 0; g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const AMB = { soleil: [-0.6, 0.66, 0.7], cSoleil: [2.5, 2.02, 1.5], ciel: [0.36, 0.52, 0.86], sol: [0.42, 0.4, 0.44], brume: [0.42, 0.66, 0.92], densite: 0.0105, haut: [0.012, 0.16, 0.56], bas: [0.45, 0.74, 0.95], montee: 4.2 };

  // --- Les volumes ---
  function poutre() {
    const m = new Maille(), R = "#e0452b", F = "#b8301b";
    m.peindre(R, { brille: 0.45 }).boite(0, -0.07, 0, 4.55, 0.07, 0.5, 0.05, "").boite(0, -0.63, 0, 4.55, 0.07, 0.42, 0.05, "");
    m.peindre(F, { brille: 0.4 }).boite(0, -0.35, 0, 4.5, 0.24, 0.1, 0.02, "");
    for (let i = 0; i <= 10; i++) { const x = -4 + i * 0.8, g = i % 5 === 0; m.peindre(R, { brille: 0.45 }).boite(x, -0.35, 0.22, 0.05, 0.22, 0.14, 0.02, "z-").boite(x, -0.35, -0.22, 0.05, 0.22, 0.14, 0.02, ""); m.peindre("#ffe9c9").boite(x, 0.004, 0.36, g ? 0.035 : 0.022, 0.012, 0.12, 0, ""); }
    for (const x of [-4.46, 4.46]) { m.peindre("#f28500", { brille: 0.4 }).boite(x, -0.35, 0, 0.1, 0.36, 0.52, 0.05, ""); for (const y of [-0.15, -0.35, -0.55]) for (const z of [-0.3, 0.3]) m.peindre("#8d939c", { brille: 0.8 }).boule(x + Math.sign(x) * 0.1, y, z, 0.06, 0.06, 0.06, 8); }
    return m;
  }
  /** Un treillis d'acier le long de y, entre y0 et y1. */
  function treillis(m, x, z, y0, y1, l, c, ep = 0.09) {
    m.peindre(c, { brille: 0.4 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.boite(x + a * l, (y0 + y1) / 2, z + b * l, ep, (y1 - y0) / 2, ep, 0, "");
    const pas = l * 2.3, n = Math.max(1, Math.round((y1 - y0) / pas));
    for (let i = 0; i < n; i++) { const a = y0 + ((y1 - y0) * i) / n, b = y0 + ((y1 - y0) * (i + 1)) / n, s = i % 2 ? 1 : -1;
      for (const k of [-1, 1]) { m.tube([[x - l * s, a, z + k * l], [x + l * s, b, z + k * l]], ep * 0.6, 5); m.tube([[x + k * l, a, z - l * s], [x + k * l, b, z + l * s]], ep * 0.6, 5); m.boite(x, b, z + k * l, l, ep * 0.7, ep * 0.7, 0, ""); m.boite(x + k * l, b, z, ep * 0.7, ep * 0.7, l, 0, ""); } }
  }
  function chantier() {
    const m = new Maille(), J = "#e87d00", r = alea(9);
    // Les deux piles où la poutre est posée, et leurs plateaux
    for (const x of [-3.75, 3.75]) { treillis(m, x, 0, -40, -1.02, 0.42, "#4f7fa8"); m.peindre("#f28500", { brille: 0.4 }).boite(x, -0.86, 0, 0.7, 0.14, 0.66, 0.06, ""); for (const y of [-9, -18]) m.peindre("#4f7fa8").boite(x, y, 0, 0.7, 0.12, 0.7, 0.04, ""); }
    // L'immeuble en construction, derrière et plus bas
    const c = "#c9583a";
    for (let e = 0; e < 5; e++) { const y = -8.5 - e * 4.4; m.peindre("#d8cbbb", { brille: 0.1 }).boite(-5.4, y, -10, 7.4, 0.2, 4.2, 0.05, ""); if (e < 5) for (const x of [-12, -7.6, -3.2, 1.2]) for (const z of [-6.4, -13.4]) m.peindre(c, { brille: 0.35 }).boite(x, y - 2.2 + (e ? 0 : 0), z, 0.2, 2.2, 0.2, 0.03, ""); }
    for (const x of [-12, -7.6, -3.2]) m.peindre(c, { brille: 0.35 }).boite(x, -7.1, -13.4, 0.2, 1.4, 0.2, 0.03, "").boite(x, -7.1, -6.4, 0.2, 1.2, 0.2, 0.03, "");
    m.peindre("#4fb3a3", { brille: 0.3 }).boite(-10.4, -7.9, -7.6, 1.2, 0.4, 0.8, 0.06, ""); for (let i = 0; i < 4; i++) m.peindre("#e2b06a", { brille: 0.1 }).boite(-5.4, -8.15 + i * 0.22, -7.4, 1.5, 0.1, 0.7, 0.02, "");
    // La grue : la tour derrière à droite, la flèche au-dessus, le contrepoids
    treillis(m, 9.4, -4.6, -40, JIB + 0.3, 0.75, J, 0.13); m.peindre("#ffffff", { brille: 0.4 }).boite(9.4, JIB + 0.4, -4.6, 1.1, 0.24, 1.1, 0.08, "");
    m.peindre(J, { brille: 0.4 });
    m.poser(9.4, JIB + 0.7, -4.6, { ry: -0.46 }, () => {
      const L = 22; for (const z of [-0.6, 0.6]) m.boite(-L / 2 + 2, 0, z, L / 2 + 2, 0.11, 0.11, 0, ""); m.boite(-L / 2 + 2, 1.1, 0, L / 2 + 1, 0.11, 0.11, 0, "");
      for (let i = 0; i < 22; i++) { const x = 3 - i * 1.05, s = i % 2 ? 0 : 1; for (const z of [-0.6, 0.6]) m.tube([[x, s ? 0 : 1.1, s ? z : 0], [x - 1.05, s ? 1.1 : 0, s ? 0 : z]], 0.055, 5); m.boite(x, 0, 0, 0.05, 0.05, 0.6, 0, ""); }
      m.peindre("#8e97a3", { brille: 0.2 }).boite(4.6, -0.5, 0, 0.9, 1.0, 0.7, 0.08, ""); m.peindre(J).tube([[0, 4.2, 0], [-12, 1.1, 0]], 0.04, 5); m.tube([[0, 4.2, 0], [4.4, 0.2, 0]], 0.04, 5); m.tube([[-0.5, 0.2, 0], [0, 4.2, 0], [0.5, 0.2, 0]], 0.12, 6);
    });
    return m;
  }
  /** Le rail du chariot, au-dessus de la poutre. Il monte si la pyramide monte. */
  function rail() {
    const m = new Maille(), J = "#e87d00";
    m.peindre(J, { brille: 0.4 }).boite(0, 0, 0, 9.4, 0.16, 0.3, 0.05, "").boite(0, 0.75, 0, 9.4, 0.1, 0.12, 0.03, ""); for (let i = 0; i < 18; i++) m.tube([[-9 + i, 0, 0], [-8.5 + i, 0.75, 0], [-8 + i, 0, 0]], 0.05, 5);
    return m;
  }
  function ville() {
    const m = new Maille(), r = alea(4), C = ["#e9a27c", "#f0d3a5", "#7fb7b0", "#c9664b", "#e6be5a", "#dfe1dc", "#8fa7c4", "#b98aa0", "#f2efe6"];
    for (let i = -9; i <= 9; i++) for (let j = 0; j < 13; j++) {
      if (r() < 0.1) continue; const l = 2.1 + r() * 1.3, p = 2 + r() * 1.2, h = 3 + r() * r() * 11 + (j > 5 ? r() * 5 : 0), x = i * 7.6 + r() * 1.5 + (j % 2) * 3, z = -7 - j * 7.6 - r() * 1.4, sol = -42, c = C[(r() * C.length) | 0];
      m.peindre(c, { brille: 0.12 }).boite(x, sol + h, z, l, h, p, 0.12, "y-");
      const n = Math.min(9, Math.floor(h / 1.5)); m.peindre(Briques.nuance(c, 0.55), { brille: 0.7 });
      for (let k = 0; k < n; k++) { const y = sol + h * 2 - 1.6 - k * 2.2; if (y < sol + 1) break; m.boite(x, y, z + p, l * 0.8, 0.42, 0.04, 0, "z-xy"); m.boite(x - l, y, z, 0.04, 0.42, p * 0.8, 0, ""); m.boite(x + l, y, z, 0.04, 0.42, p * 0.8, 0, ""); }
      const t = r(); if (t < 0.3) m.peindre("#8b6a4d").tour(x + 0.4, sol + h * 2, z, [[0.7, 0.5], [0.75, 1.8], [0, 2.6]], 9); else if (t < 0.55) m.peindre("#f4f1ea").boite(x - 0.4, sol + h * 2 + 0.5, z, 0.8, 0.5, 0.8, 0.05, "y-"); else if (t < 0.65) m.peindre("#d64a35").boite(x, sol + h * 2 + 1.8, z, 0.09, 1.8, 0.09, 0, "");
    }
    m.peindre("#b98c77", { brille: 0 }).boite(0, -42.4, -50, 120, 0.4, 62, 0, "y-");
    return m;
  }
  function nuage(g) {
    const m = new Maille(), r = alea(g); m.peindre("#fffaf2", { brille: 0.05, braise: 0.12 }); const n = 6 + ((r() * 4) | 0);
    for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, e = 0.75 + r() * 0.7 + (0.5 - Math.abs(u)) * 1.3; m.boule(u * 6.4, e * 0.35 + r() * 0.3, (r() - 0.5) * 1.6, e * 1.15, e * 0.82, e, 14); }
    return m;
  }
  /** La cabine du grutier : sans vitre devant, pour voir qui est dedans. */
  function cabine() {
    const m = new Maille(), J = "#f28500", B = "#20303f";
    m.peindre(J, { brille: 0.5 }).boite(0, -0.12, 0, 1.18, 0.14, 0.95, 0.08, "").boite(0, 2.42, 0, 1.24, 0.14, 1.02, 0.1, "").boite(0, 0.34, 0.82, 1.12, 0.36, 0.1, 0.06, "");
    m.peindre("#fff4dc", { brille: 0.2 }).boite(0, 1.2, -0.84, 1.08, 1.2, 0.06, 0.02, "");
    m.peindre(J, { brille: 0.5 }); for (const x of [-1.08, 1.08]) for (const z of [-0.82, 0.82]) m.boite(x, 1.2, z, 0.08, 1.2, 0.08, 0.03, ""); for (const x of [-1.1, 1.1]) m.boite(x, 0.34, 0, 0.07, 0.36, 0.82, 0.03, "");
    for (let i = -4; i <= 4; i++) m.peindre(i % 2 ? B : J, { brille: 0.4 }).boite(i * 0.248, 0.02, 0.94, 0.124, 0.08, 0.02, 0, "z-");
    m.peindre(B, { brille: 0.5 }).boite(0, 2.72, 0, 0.5, 0.18, 0.42, 0.06, ""); for (const x of [-0.42, 0.42]) m.poser(x, 3.0, 0.3, { rx: Math.PI / 2 }, () => m.peindre("#8e97a3", { brille: 0.9 }).tour(0, -0.1, 0, [[0, 0], [0.2, 0], [0.2, 0.2], [0, 0.2]], 14));
    m.peindre("#ff5a3c", { brille: 0.6, braise: 0.4 }).tour(0.85, 2.55, 0.5, [[0.14, 0], [0.14, 0.16], [0, 0.28]], 12);
    return m;
  }
  function crochet() {
    const m = new Maille(), J = "#f28500", B = "#2a3a49";
    m.peindre(J, { brille: 0.5 }).boite(0, 1.15, 0, 0.34, 0.3, 0.24, 0.1, ""); m.peindre(B, { brille: 0.6 }).boite(0, 1.15, 0.25, 0.09, 0.3, 0.02, 0, "z-");
    // La pince, derrière, qui serre le dos de la poutre : devant, on doit lire les points
    m.peindre(B, { brille: 0.6 }); for (const s of [-1, 1]) m.tube([[0, 0.9, 0], [s * 0.3, 0.6, 0], [s * 0.34, 0.1, 0.05], [s * 0.3, -0.16, 0.2]], 0.085, 7);
    m.peindre(J, { brille: 0.5 }).boite(0, 0.02, 0.12, 0.5, 0.1, 0.14, 0.04, "");
    return m;
  }
  const PARA = ["#e23a28", "#fff4dc", "#2f86c4", "#f28500", "#3f9f73"];
  function parachute(c) {
    const m = new Maille().peindre(c, { brille: 0.2 }), n = 12;
    m.nappe((u, v) => { const a = u * Math.PI * 2, b = v * 1.35, f = 1 + 0.07 * Math.abs(Math.sin(a * n / 2)) * v; return [Math.cos(a) * Math.sin(b) * 1.35 * f, Math.cos(b) * 1.0, Math.sin(a) * Math.sin(b) * 1.35 * f]; }, 48, 8, (u) => (Math.floor(u * n) % 2 ? "#fff7e6" : c));
    m.peindre("#4a3a30"); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m.tube([[Math.cos(a) * 1.3, 0.24, Math.sin(a) * 1.3], [Math.cos(a) * 0.15, -1.6, Math.sin(a) * 0.1]], 0.012, 4); }
    return m;
  }
  function plomb(c) { const m = new Maille(); m.peindre(c, { brille: 0.7 }).tour(0, -0.5, 0, [[0, 0], [0.12, 0.2], [0.13, 0.36], [0.05, 0.44], [0.05, 0.5]], 14); return m; }
  const fil = () => { const m = new Maille(); m.peindre("#2a3a49", { brille: 0.3 }).boite(0, -0.5, 0, 0.5, 0.5, 0.5, 0, ""); return m; };
  const plaque = (l, h, c, bord) => { const m = new Maille(); m.peindre(bord, { brille: 0.4 }).boite(0, 0, 0, l / 2 + 0.09, h / 2 + 0.09, 0.07, 0.06, ""); m.peindre(c, { brille: 0.25 }).boite(0, 0, 0.05, l / 2, h / 2, 0.05, 0.03, "z-"); return m; };
  const podium = (h, c) => { const m = new Maille(); for (let i = 0; i < h; i++) { const y = i * 0.62; m.peindre(c, { brille: 0.45 }).boite(0, y + 0.56, 0, 1.12, 0.06, 0.62, 0.04, "").boite(0, y + 0.06, 0, 1.12, 0.06, 0.62, 0.04, ""); m.peindre(Briques.nuance(c, 0.8), { brille: 0.4 }).boite(0, y + 0.31, 0, 1.1, 0.25, 0.42, 0.02, ""); } return m; };

  function creer(toile) {
    const r = PleinJour.creer(toile); if (!r) return null;
    const M = { poutre: r.mailler(poutre()), chantier: r.mailler(chantier()), rail: r.mailler(rail()), ville: r.mailler(ville()), nuages: [1, 2, 3, 4].map((g) => r.mailler(nuage(g))), cabine: r.mailler(cabine()), crochet: r.mailler(crochet()), para: PARA.map((c) => r.mailler(parachute(c))), fil: r.mailler(fil()), plombMoi: r.mailler(plomb("#e23a28")), plomb: r.mailler(plomb("#e87d00")), indice: r.mailler(plaque(5.3, 1.5, "#fffaf0", "#20303f")), bout: r.mailler(plaque(3.85, 1.35, "#20303f", "#f28500")), pod: [3, 2, 1].map((h, i) => r.mailler(podium([4, 3, 2][i], ["#e0452b", "#f28500", "#4f7fa8"][i]))) };
    const NUAGES = [[-9, -5.6, -9, 0.9, 0], [8, -7.4, -6, 1.0, 1], [2, -11.5, -4, 1.2, 2], [-6, -13.5, -2, 1.1, 3], [13, 4.6, -26, 1.6, 0], [-15, 8, -30, 1.9, 2], [-2, 16, -44, 2.4, 1], [22, 13, -46, 2.2, 3], [-24, -3, -34, 2.3, 1], [6, -3, -36, 1.8, 3], [-4, -9.5, 3, 0.7, 1], [9, -13, 2, 1.0, 0]];
    const pIndice = r.panneau(1060, 300), pBouts = [r.panneau(770, 270), r.panneau(770, 270)], pZones = r.panneau(1536, 96), pRang = [1, 2, 3].map(() => r.panneau(128, 128));
    const modeles = {};

    // Les bandes de points, à poser sur l'âme de la poutre : centrées sur la cible (de -12 à +12)
    function peindreZones() {
      const g = pZones.g, L = 1536, u = (v) => L / 2 + (v / 12) * (L / 2 - 4); g.clearRect(0, 0, L, 96);
      for (const [d, c] of ZONES) { g.fillStyle = c; g.fillRect(u(-d), 0, u(d) - u(-d), 96); }
      
      const t = (v, s, c) => ecrire(g, s, { x: u(v) - 100, y: 0, l: 200, h: 96, police: '800 $ "Saira", sans-serif', max: 96, couleur: c || "#20303f" });
      t(0, "4", "#ffffff"); t(-5.25, "3"); t(5.25, "3"); t(-9.75, "2"); t(9.75, "2"); pZones.maj();
      pRang.forEach((p, i) => { ecrire(p.g, String(i + 1), { x: 0, y: 0, l: 128, h: 128, police: POCHOIR, max: 124, couleur: "#ffffff" }); p.maj(); });
    }

    const S = {
      t: 0, l: 1, h: 1, finesse: 1, calme: false, gens: {}, ordre: [], cible: null, zones: 0, balance: null, chariot: 0, chariotV: 0, descente: 0, leve: 0, tangue: 0, tangueV: 0, indiceY: 6.2, indiceVu: 0, confettis: [], mode: "jeu", jib: JIB, podium: [],
      vue: null, vueV: null,
    };
    function ecrireBouts(g, d) {
      [g, d].forEach((t, i) => { const p = pBouts[i], c = p.g; c.clearRect(0, 0, p.l, p.h); const a = i ? 640 : 0; c.fillStyle = "#f28500"; c.beginPath(); if (i) { c.moveTo(742, 135); c.lineTo(676, 82); c.lineTo(676, 188); } else { c.moveTo(28, 135); c.lineTo(94, 82); c.lineTo(94, 188); } c.fill();
        ecrire(c, t, { x: i ? 24 : 116, y: 14, l: 630, h: 242, police: TEXTE, max: 104, min: 40, couleur: "#fff8ea" }); p.maj(); });
    }
    /** genre : « oeuvre » ajoute la petite affiche. texte null : rien d'écrit encore. */
    function ecrireIndice(texte) {
      const p = pIndice, g = p.g; g.clearRect(0, 0, p.l, p.h);
      if (texte === null) for (let i = 0; i < 3; i++) { g.fillStyle = "#20303f"; g.beginPath(); g.arc(p.l / 2 + (i - 1) * 90, p.h / 2, 24, 0, 7); g.fill(); }
      else ecrire(g, texte, { x: 40, y: 16, l: p.l - 80, h: p.h - 32, police: TEXTE, max: 190, min: 54, couleur: "#20303f" });
      p.maj();
    }

    // --- Les gens : chacun a une place sur la poutre, une hauteur, un état ---
    function installer(ids) { S.gens = {}; S.ordre = ids; ids.forEach((id, i) => { S.gens[id] = { id, x: X(50), y: 0, vy: 0, v: 50, etat: "absent", lacet: 0, pas: 0, niveau: 0, assis: 0, saut: 0, couleur: i % PARA.length, phase: i * 1.7 }; }); }
    const taille = (id) => (TAILLES[id] || 0.9) * S.grand;
    S.grand = 1;
    const haut = (id) => r.hauteur(modeles[id], Figurines.PROPORTIONS[id], taille(id));
    /** Qui est debout sur qui : ceux qui sont trop près montent sur les épaules des autres. */
    function empiler() {
      const la = S.ordre.map((id) => S.gens[id]).filter((g) => g.etat === "poutre" || g.etat === "arrive"), etages = [];
      la.sort((a, b) => a.rang - b.rang);
      for (const g of la) {
        let n = 0, y = 0; for (;;) { const e = etages[n] || (etages[n] = []); if (!e.some((o) => Math.abs(o.x - X(g.v)) < 1.02 * S.grand)) { e.push({ x: X(g.v), haut: 0, g }); break; } n++; }
        if (n) for (const e of etages[n - 1]) if (Math.abs(e.x - X(g.v)) < 1.02 * S.grand) y = Math.max(y, e.haut);
        etages[n].find((o) => o.g === g).haut = y + haut(g.id) * 0.93; g.but = y; g.niveau = n;
      }
      S.sommet = Math.max(0, ...etages.flat().map((o) => o.haut));
    }
    /** Pose quelqu'un sur la poutre ; il tombe du ciel si `chute`. */
    function arriver(id, v, chute) { const g = S.gens[id]; g.v = v; g.x = X(v); g.rang = S.t; g.vy = 0; g.assis = 0; g.etat = chute ? "arrive" : "poutre"; if (chute) { g.y = 13; } else g.y = 0; empiler(); }
    function bouger(id, v) { const g = S.gens[id]; g.v = v; empiler(); }
    function tomber(id) { const g = S.gens[id]; if (g.etat !== "poutre" && g.etat !== "arrive") return; g.etat = "chute"; g.y0 = g.y; g.vy = 5.2; g.z = 0; g.vz = -2.2 - Math.random(); g.vr = (Math.random() - 0.5) * 3; g.r = 0; g.ouvre = 0; empiler(); }
    const vider = () => { for (const g of Object.values(S.gens)) { g.etat = "absent"; g.assis = 0; } S.sommet = 0; };
    function confettis(x, y, n = 90) { if (S.calme) return; const C = [[1, 0.6, 0.02], [0.9, 0.06, 0.03], [1, 0.9, 0.75], [0.05, 0.3, 0.65], [0.08, 0.45, 0.25]]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = 2 + Math.random() * 6; S.confettis.push({ x, y, z: 0.4, vx: Math.cos(a) * f * 0.7, vy: 3 + Math.random() * 7, vz: Math.sin(a) * f * 0.4, a: Math.random() * 6, b: Math.random() * 6, va: (Math.random() - 0.5) * 12, vb: (Math.random() - 0.5) * 12, e: 0.12 + Math.random() * 0.1, c: C[i % 5], vie: 2.6 + Math.random() * 1.6 }); } if (S.confettis.length > 400) S.confettis.splice(0, S.confettis.length - 400); }
    const secouer = (f) => { S.tangueV += f; };

    // --- La caméra : on lui demande un cadre, elle y va doucement ---
    function viser(v, sec) { S.but = v; if (sec || !S.vue) S.vue = JSON.parse(JSON.stringify(v)); }
    function suivre(dt) { const a = S.vue, b = S.but, k = 1 - Math.exp(-dt * (b.vite || 3.2)); for (const c of ["lacet", "pente", "demiL", "demiH", "fov"]) a[c] += (b[c] - a[c]) * k; for (let i = 0; i < 3; i++) a.cible[i] += (b.cible[i] - a.cible[i]) * k; for (let i = 0; i < 4; i++) a.marges[i] += (b.marges[i] - a.marges[i]) * k; }

    const matPoutre = () => { const p = X(S.cible ?? 50) * S.leve; return suite(translation(p, S.leve * 0.95, 0), tourZ(S.tangue), translation(-p, 0, 0)); };

    function avancer(dt) {
      S.t += dt; const vent = S.calme ? 0 : 1;
      suivre(dt);
      // La poutre : raide quand elle est posée, elle balance quand elle est au crochet
      let penche = 0; for (const g of Object.values(S.gens)) if (g.etat === "poutre") penche -= (g.x - (S.leve > 0.5 ? X(S.cible) : 0)) * (S.leve > 0.5 ? 0.0085 : 0.0012);
      const k = S.leve > 0.5 ? 9 : 60, am = S.leve > 0.5 ? 1.15 : 9; S.tangueV += (-(S.tangue - penche) * k - S.tangueV * am) * dt; S.tangue += S.tangueV * dt; if (vent && S.leve > 0.5) S.tangue += Math.sin(S.t * 1.1) * 0.0004;
      const cx = S.accroche ? X(S.cible) : 0; S.chariot = doux(S.chariot, cx, dt, 3.6);
      S.indiceY = doux(S.indiceY, Math.max(3.4, (S.sommet || 0) + S.leve + 0.75), dt, 4); S.jib = doux(S.jib, Math.max(JIB, S.indiceY + 5.7), dt, 4);
      for (const g of Object.values(S.gens)) {
        const bx = X(g.v);
        if (g.etat === "poutre" || g.etat === "arrive") {
          const d = bx - g.x; g.x = doux(g.x, bx, dt, 14); const v = Math.abs(d) > 0.02 ? 1 : 0; g.marche = doux(g.marche || 0, v, dt, 12); g.pas += dt * 15 * g.marche; g.lacet = doux(g.lacet, v ? Math.sign(d) * 1.15 : g.assis > 0.5 ? 0 : Math.sin(S.t * 0.6 + g.phase) * 0.16, dt, 10);
          const but = g.but || 0; g.vy -= 34 * dt; g.y += g.vy * dt; if (g.y <= but) { if (g.etat === "arrive") { g.etat = "poutre"; g.ecrase = -0.32; secouer((g.x - X(S.cible ?? 50) * S.leve) * -0.02); if (S.surImpact) S.surImpact(g); } else if (g.vy < -6) g.ecrase = -0.2; g.y = but; g.vy = 0; } 
          if (g.saute && g.y <= but + 0.001) { g.vy = 5 + Math.random() * 1.6; g.y += 0.01; }
          g.ecrase = doux(g.ecrase || 0, 0, dt, 9); g.assis = doux(g.assis, g.assisBut ? 1 : 0, dt, 9);
        } else if (g.etat === "chute") { g.vy = Math.max(g.ouvre > 0.6 ? -1.15 : -13, g.vy - (g.ouvre > 0.6 ? -26 : 17) * dt); if (g.ouvre > 0.6 && g.vy > -1.15) g.vy = -1.15; g.y += g.vy * dt; g.z += g.vz * dt; g.vz *= 1 - dt * 1.2; if (g.y < -2.4) g.ouvre = Math.min(1, (g.ouvre || 0) + dt * 2.4); g.r = g.ouvre > 0.3 ? doux(g.r, Math.sin(S.t * 1.8 + g.phase) * 0.22, dt, 4) : g.r + g.vr * dt; g.x += (g.ouvre > 0.5 ? Math.sin(S.t * 0.9 + g.phase) * 0.35 : 0) * dt; if (g.y < -24) g.etat = "absent"; }
      }
      for (const c of S.confettis) { c.vy -= 9 * dt; c.vx *= 1 - dt * 1.4; c.vz *= 1 - dt * 1.4; c.vy *= 1 - dt * 1.1; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.va * dt; c.b += c.vb * dt; c.vie -= dt; } S.confettis = S.confettis.filter((c) => c.vie > 0);
    }

    const fig = (id, o) => ({ modele: modeles[id], prop: Figurines.PROPORTIONS[id], x: 0, y: 0, z: 0, lacet: 0, taille: TAILLES[id] || 0.9, ...o });
    function dessiner() {
      const o = [], f = [], p = [], vent = S.calme ? 0 : 1, B = matPoutre();
      o.push({ maille: M.ville, sansOmbre: true }, { maille: M.chantier });
      NUAGES.forEach(([x, y, z, e, i], n) => o.push({ maille: M.nuages[i], sansOmbre: true, M: suite(translation(x + Math.sin(S.t * 0.05 + n) * 1.6 * vent, y, z), echelle(e * 1.25, e, e)) }));
      if (S.mode === "podium") {
        const place = [[0, 0], [-2.55, 1], [2.55, 2]]; o.push({ maille: M.poutre, M: suite(translation(0, 0, 0), echelle(1, 1, 1.5)) });
        S.podium.forEach((id, i) => { const [x, n] = place[i], h = [4, 3, 2][n] * 0.62, saut = i === 0 && vent ? Math.abs(Math.sin(S.t * 4.2)) * 0.45 : 0; o.push({ maille: M.pod[n], M: translation(x, 0, 0) }); p.push({ p: pRang[n], M: suite(translation(x, h / 2, 0.68), echelle(0.95)) }); f.push(fig(id, { x, y: h + saut, lacet: Math.sin(S.t * 0.8 + i) * 0.2, taille: (TAILLES[id] || 0.9) * 1.12, ecrase: saut < 0.06 && i === 0 ? -0.08 : 0 })); });
      } else {
        o.push({ maille: M.poutre, M: B });
        // Les pancartes des deux bouts, pendues à la poutre
        if (!S.sansBouts) [-2.08, 2.08].forEach((x, i) => { const q = suite(B, translation(x, -0.62, 0.6), tourZ(-S.tangue * 0.8 + Math.sin(S.t * 1.3 + i * 2) * 0.012 * vent)); for (const s of [-1.5, 1.5]) o.push({ maille: M.fil, M: suite(q, translation(s, 0, 0), echelle(0.035, 1.0, 0.035)) }); const c = suite(q, translation(0, -1.72, 0)); o.push({ maille: M.bout, M: c }); p.push({ p: pBouts[i], M: suite(c, translation(0, 0, 0.112), echelle(3.85, 1.35, 1)) }); });
        // Le chariot, la cabine de la balance, le panneau de l'indice et le crochet
        const cx = S.chariot, cy = S.jib - 3.35; o.push({ maille: M.rail, M: translation(0, S.jib, 0) }, { maille: M.cabine, M: suite(translation(cx, cy, 0), tourZ(Math.sin(S.t * 0.9) * 0.008 * vent)) });
        if (S.balance && modeles[S.balance]) { const h = r.hauteur(modeles[S.balance], Figurines.PROPORTIONS[S.balance], 1), t = Math.min(TAILLES[S.balance] * 0.98, 2.22 / h); f.push(fig(S.balance, { x: cx, y: cy + Math.max(0.04, 2.16 - h * t), z: -0.12, taille: t, lacet: Math.sin(S.t * 0.7) * 0.25, regard: S.leve ? Math.sin(S.t * 9) * 0.1 : 0, tangage: 0.1, ecrase: Math.sin(S.t * 3) * 0.012 })); }
        if (S.indiceVu > 0.01) { const ix = Math.max(-1.9, Math.min(1.9, cx)), iy = S.indiceY + 0.95, bal = Math.sin(S.t * 1.05) * 0.014 * vent, q = suite(translation(ix, cy - 0.2, 0.75), tourZ(bal)), long = cy - 0.2 - iy - 0.8; for (const s of [-1.9, 1.9]) o.push({ maille: M.fil, M: suite(q, translation(s * 0.5, 0, 0), tourZ(0), echelle(0.04, Math.max(0.05, long), 0.04)) }); const c = suite(q, translation(0, -long - 0.82, 0), echelle(S.indiceVu)); o.push({ maille: M.indice, M: c }); p.push({ p: pIndice, M: suite(c, translation(0, 0, 0.112), echelle(5.3, 1.5, 1)) }); }
        if (S.descente > 0.001) { const y0 = cy - 0.3, y = y0 + (S.leve * 0.95 - y0 + 0) * S.descente; o.push({ maille: M.crochet, M: suite(translation(cx, y, -0.66), tourZ(S.tangue * 0.4)) }); o.push({ maille: M.fil, M: suite(translation(cx, y0 + 0.2, -0.66), echelle(0.06, Math.max(0.01, y0 + 0.2 - y - 1.4), 0.06)) }); }
        if (S.zones > 0.01 && S.cible !== null) p.push({ p: pZones, M: suite(B, translation(X(S.cible), -0.35, 0.44), echelle((24 / 100) * 2 * DEMI * S.zones, 0.5, 1)) });
        // Les gens, leur fil à plomb, leur parachute
        for (const id of S.ordre) { const g = S.gens[id]; if (g.etat === "absent") continue; const t = taille(id);
          if (g.etat === "chute") { const T = suite(B, translation(g.x, g.y, g.z), tourZ(g.r)); f.push(fig(id, { parent: g.ouvre > 0.05 ? T : suite(T, translation(0, 0.9, 0), tourX(-0.3), translation(0, -0.9, 0)), taille: t, jA: Math.sin(S.t * 13 + g.phase) * (g.ouvre > 0.6 ? 0.15 : 0.8), jB: -Math.sin(S.t * 13 + g.phase) * (g.ouvre > 0.6 ? 0.15 : 0.8) })); if (g.ouvre > 0.02) { const h = haut(id), e = Math.min(1, g.ouvre * 1.15); o.push({ maille: M.para[g.couleur], M: suite(T, translation(0, h * 0.62 + 1.6 * 0.95, 0), echelle(e * 0.95, 0.4 + e * 0.55, e * 0.95)) }); } continue; }
          const a = Math.sin(g.pas) * 0.75 * (g.marche || 0), s = g.assis; f.push(fig(id, { parent: B, x: g.x, y: g.y - s * 0.3 * t + Math.abs(Math.sin(g.pas)) * 0.07 * (g.marche || 0), z: s * 0.28, lacet: g.lacet, taille: t, jA: a * (1 - s) + s * 1.35, jB: -a * (1 - s) + s * 1.35, ecrase: g.ecrase, roulis: (S.leve > 0.5 ? -S.tangue * 0.6 : 0) + Math.sin(g.pas) * 0.04 * (g.marche || 0) }));
          if (S.plombs) { const moi = id === S.moi, y = S.zones > 0.01 ? -0.62 : -0.02, long = S.zones > 0.01 ? 0.16 : 0.72; o.push({ maille: M.fil, M: suite(B, translation(g.x, y, 0.54), echelle(0.03, long, 0.03)) }, { maille: moi ? M.plombMoi : M.plomb, M: suite(B, translation(g.x, y - long, 0.54), echelle(moi ? 1 : 0.8)) }); }
        }
      }
      // Le vol de confettis
      const finesse = S.finesse; r.taille(S.l, S.h, finesse);
      r.rendre({ vue: S.vue, amb: AMB, objets: o, figurines: f, panneaux: p, pieces: S.confettis, ombre: { centre: [0, 1.5, 0], rayon: 9.5, prof: 40 }, t: S.t * vent });
    }
    /** Le dessus de la tête de quelqu'un, en pixels. */
    function tete(id) { const g = S.gens[id], h = haut(id), a = r.projeter(PleinJour.appliquer(matPoutre(), [g.x, g.y + h * 0.62, 0])), b = r.projeter(PleinJour.appliquer(matPoutre(), [g.x + h * 0.36, g.y + h * 0.62, 0])); const serre = S.ordre.some((q) => { const o = S.gens[q]; return o !== g && o.etat === "poutre" && o.niveau === g.niveau && o.x > g.x && o.x - g.x < 2 * S.grand; });
      return { ...a, cote: b.x - a.x, serre }; }
    /** La hauteur où la flèche va s'arrêter, une fois la pyramide soulevée. */
    const fleche = () => Math.max(JIB, Math.max(3.4, (S.sommet || 0) + (S.accroche || S.leve ? 1.75 : 0.75)) + 5.7);
    const versValeur = (px) => { const a = r.projeter([-DEMI, 0, 0]), b = r.projeter([DEMI, 0, 0]); return Math.max(0, Math.min(100, ((px - a.x) / (b.x - a.x)) * 100)); };
    async function charger(id, b) { modeles[id] = await r.charger(b); }
    return { S, X, charger, installer, arriver, bouger, tomber, vider, confettis, secouer, viser, avancer, dessiner, ecrireBouts, ecrireIndice, peindreZones, empiler, tete, versValeur, fleche, r, JIB };
  }
  window.Scene = { creer };
})();

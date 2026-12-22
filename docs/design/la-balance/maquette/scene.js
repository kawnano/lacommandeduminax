// La balance, son univers : le poste de police. Celui qui sait se fait tirer le portrait contre la toise et tient son indice ;
// devant, le détecteur : un grand cadran et une aiguille, de 0 à gauche à 100 à droite. L'aiguille se manie comme sur le site.
"use strict";
(function () {
  const { translation, echelle, tourX, tourY, tourZ, suite, ecrire, arrondi } = PleinJour;
  const { Maille } = Briques;
  const TAILLES = { nain: 0.94, gobelin: 0.88, chat: 0.88, parrain: 0.96, randonneur: 0.9, coureur: 0.86, gorille: 1.0, ours: 0.96, durag: 0.94 };
  const TEXTE = '800 $ "Archivo", sans-serif', TITRE = '400 $ "Bowlby One", "Archivo", sans-serif';
  const CY = 0.9, R = 4, RT = 4.92, SERRE = 8.6; // le centre du cadran, son rayon, celui des têtes, et l'écart mini entre deux têtes
  const doux = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v));
  const AMB = { soleil: [-0.42, 0.62, 0.72], cSoleil: [2.15, 1.86, 1.42], ciel: [0.5, 0.56, 0.62], sol: [0.44, 0.36, 0.3], brume: [0.2, 0.34, 0.32], densite: 0.002, haut: [0.05, 0.1, 0.1], bas: [0.2, 0.34, 0.32], montee: 2 };
  const angle = (v) => Math.PI * (1 - v / 100), pt = (r, v) => [Math.cos(angle(v)) * r, CY + Math.sin(angle(v)) * r];

  // --- Les volumes ---
  function salle() {
    const m = new Maille();
    // Le mur en deux couleurs, la toise, la plinthe
    m.peindre("#84ae9f", { brille: 0.04 }).boite(0, 11, -4.4, 60, 9.6, 0.3, 0, "").peindre("#2d6158", { brille: 0.08 }).boite(0, -4.6, -4.36, 60, 6, 0.32, 0, "").peindre("#23443f", { brille: 0.2 }).boite(0, 1.5, -4.05, 60, 0.13, 0.08, 0.03, "");
    m.peindre("#8a5a3a", { brille: 0.1 }).boite(0, -9.4, 4, 60, 0.4, 12, 0, "");
    // Le bureau
    m.peindre("#b8713d", { brille: 0.25 }).boite(-2, -1.2, 0.6, 14.6, 0.24, 2.9, 0.1, "").peindre("#8f4f29", { brille: 0.15 }).boite(-2, -4, 0.2, 13.8, 2.7, 2.2, 0.08, "");
    for (const x of [-11.5, -7.7, -3.9, -0.05, 3.8, 7.6]) { m.peindre("#a5612f", { brille: 0.2 }).boite(x, -2.9, 2.42, 1.6, 1.1, 0.08, 0.05, "").peindre("#e6b84a", { brille: 0.8 }).boite(x, -2.6, 2.56, 0.4, 0.08, 0.07, 0.04, ""); }
    // Une tasse, des dossiers
    m.peindre("#f4f0e4", { brille: 0.6 }).tour(7.2, -0.96, 1.1, [[0, 0], [0.5, 0], [0.56, 0.95], [0.48, 0.95], [0.44, 0.7], [0, 0.7]], 20).tube([[7.72, -0.2, 1.1], [8.1, -0.3, 1.1], [8.05, -0.75, 1.1], [7.7, -0.75, 1.1]], 0.08, 6); m.peindre("#4a2a18", { brille: 0.5 }).tour(7.2, -0.3, 1.1, [[0.45, 0], [0, 0.01]], 20);
    ["#e8c27a", "#d9a857", "#e8c27a", "#f0d79c"].forEach((c, i) => m.poser(9.7, -0.86 + i * 0.17, 0.2, { ry: 0.2 - i * 0.13 }, () => m.peindre(c, { brille: 0.05 }).boite(0, 0, 0, 1.4, 0.07, 1, 0.02, "")));
    // Le classeur, à gauche
    m.peindre("#6d8791", { brille: 0.35 }).boite(-17, -2.6, -2.4, 2, 6.6, 1.6, 0.1, ""); for (const y of [2.2, -0.6]) m.peindre("#5b7480", { brille: 0.35 }).boite(-17, y, -0.76, 1.7, 1.2, 0.08, 0.05, "").peindre("#e6b84a", { brille: 0.8 }).boite(-17, y + 0.5, -0.62, 0.45, 0.09, 0.08, 0.04, "");
    return m;
  }
  function toise() { const m = new Maille(); for (let i = 0; i < 15; i++) m.peindre("#23443f", { brille: 0.02 }).boite(0, 2.2 + i, -4.07, i % 5 ? 4.1 : 4.6, i % 5 ? 0.03 : 0.065, 0.02, 0, ""); return m; }
  /** Le boîtier du détecteur : un demi-disque épais sur un socle. */
  function boitier() {
    const m = new Maille(), B = "#27406b", N = 56, arc = (r, z) => (u) => [Math.cos(Math.PI * (1 - u)) * r, CY + Math.sin(Math.PI * (1 - u)) * r, z];
    const bande = (r0, z0, r1, z1, c, o) => { m.peindre(c, o); m.nappe((u, v) => { const a = arc(r0 + (r1 - r0) * v, z0 + (z1 - z0) * v); return a(u); }, N, 1); };
    bande(4.5, -0.7, 4.5, 0.42, B, { brille: 0.5 }); bande(4.5, 0.42, 4.38, 0.54, B, { brille: 0.6 }); bande(4.38, 0.54, 4.12, 0.54, B, { brille: 0.5 }); m.peindre("#f1c04a", { brille: 0.9 }).tube(Array.from({ length: N + 1 }, (_, i) => arc(4.08, 0.5)(i / N)), 0.1, 8);
    bande(4.05, 0.5, 4.05, 0.24, "#1c2f50", { brille: 0.3 }); bande(4.5, -0.7, 0, -0.7, B, {}); m.peindre("#fdf6e3", { brille: 0.25 }); m.nappe((u, v) => arc(4.08 * v, 0.24)(u), N, 1);
    m.peindre(B, { brille: 0.5 }).boite(0, -0.02, 0.05, 4.62, 0.94, 0.86, 0.2, "").peindre("#1c2f50", { brille: 0.4 }).boite(0, -0.86, 0.1, 4.9, 0.12, 1.05, 0.08, "");
    for (const s of [-1, 1]) for (const y of [0.62, -0.62]) m.peindre("#f1c04a", { brille: 0.9 }).boule(s * 4.36, y, 0.92, 0.09, 0.09, 0.05, 10);
    return m;
  }
  function aiguille() { const m = new Maille(); m.peindre("#e2342b", { brille: 0.7 }).nappe((u, v) => { const l = 0.17 * (1 - v) + 0.035 * v, a = u * Math.PI * 2; return [Math.cos(a) * l, -0.75 + v * 3.6, Math.sin(a) * l * 0.7]; }, 10, 1); m.boule(0, 2.85, 0, 0.045); m.boule(0, -0.75, 0, 0.17, 0.17, 0.12); m.peindre("#1c2f50", { brille: 0.7 }).poser(0, 0, 0, { rx: Math.PI / 2 }, () => m.tour(0, -0.12, 0, [[0.52, 0], [0.52, 0.3], [0.42, 0.4], [0, 0.42]], 28)); m.peindre("#f1c04a", { brille: 0.9 }).boule(0, 0, 0.3, 0.2, 0.2, 0.1, 14); return m; }
  const jeton = (c) => { const m = new Maille(); m.peindre(c, { brille: 0.6 }).poser(0, 0, 0, { rx: Math.PI / 2 }, () => m.tour(0, -0.1, 0, [[0, 0], [0.6, 0], [0.64, 0.05], [0.64, 0.16], [0.56, 0.2], [0, 0.2]], 32)); return m; };
  const tige = () => { const m = new Maille(); m.peindre("#1c2f50", { brille: 0.6 }).boite(0, 0.5, 0, 0.05, 0.5, 0.05, 0, ""); return m; };
  const pancarte = () => { const m = new Maille(); m.peindre("#1d2b2a", { brille: 0.15 }).boite(0, 0, 0, 2.55, 0.82, 0.09, 0.1, "").peindre("#f1c04a", { brille: 0.8 }).tube([[-2.5, -0.77, 0.08], [2.5, -0.77, 0.08], [2.5, 0.77, 0.08], [-2.5, 0.77, 0.08], [-2.5, -0.77, 0.08]], 0.055, 6); return m; };
  function lampe() { const m = new Maille(); m.peindre("#1d2b2a", { brille: 0.3 }).tube([[0, 0.8, 0], [0, 12, 0]], 0.05, 6); m.peindre("#e2342b", { brille: 0.6 }).tour(0, -0.2, 0, [[1.5, 0], [1.42, 0.12], [0.5, 0.95], [0.3, 1.25], [0, 1.3]], 30); m.peindre("#fff1c4", { braise: 1 }).boule(0, -0.05, 0, 0.62, 0.4, 0.62, 16); m.peindre("#fff6dd", { braise: 0.6 }).tour(0, -0.12, 0, [[1.36, 0], [0.4, 0.7]], 30); return m; }
  function gyrophare() { const m = new Maille(); m.peindre("#1d2b2a", { brille: 0.4 }).tour(0, 0, 0, [[0, 0], [0.62, 0], [0.62, 0.22], [0.5, 0.28]], 22); return m; }
  const verre = () => { const m = new Maille(); m.peindre("#2f6bff", { brille: 0.9, braise: 0.35 }).tour(0, 0.26, 0, [[0.48, 0], [0.48, 0.55], [0.34, 0.82], [0, 0.9]], 22); return m; };
  function bloc(c, h) { const m = new Maille(); m.peindre(c, { brille: 0.3 }).boite(0, h / 2, 0, 1.3, h / 2, 1.05, 0.12, ""); return m; }

  function creer(toile) {
    const r = PleinJour.creer(toile); if (!r) return null;
    const M = { salle: r.mailler(salle()), toise: r.mailler(toise()), boitier: r.mailler(boitier()), aiguille: r.mailler(aiguille()), jeton: r.mailler(jeton("#1c2f50")), jetonMoi: r.mailler(jeton("#e2342b")), tige: r.mailler(tige()), pancarte: r.mailler(pancarte()), lampe: r.mailler(lampe()), gyro: r.mailler(gyrophare()), verre: r.mailler(verre()), socle: r.mailler(bloc("#8f4f29", 4)), blocs: [["#f1b92e", 2.5], ["#27406b", 1.7], ["#3f7f73", 1.0]].map(([c, h]) => r.mailler(bloc(c, h))) };
    const pFace = r.panneau(1240, 640), pZones = r.panneau(1240, 640), pIndice = r.panneau(1000, 300), pG = r.panneau(700, 190), pD = r.panneau(700, 190), pChiffres = r.panneau(128, 1920), pCone = r.panneau(256, 256), pMur = r.panneau(1024, 720), pNum = [1, 2, 3].map(() => r.panneau(256, 256)), pPortrait = {}, modeles = {};
    const S = { t: 0, l: 1, h: 1, finesse: 1, calme: false, moi: null, balance: null, cible: 50, zones: 0, indiceVu: 0, mode: "jeu", large: false, aig: 50, aigV: 0, aigBut: 50, tremble: 0, gens: {}, sortis: [], confettis: [], podium: [], alerte: 0, sansCadran: false };
    let but = null;

    async function peindreFixes(portraits) {
      // Le cadran : le même que sur le site, traits tous les 5, longs tous les 25
      const g = pFace.g, k = 1240 / 8.2, X = 620, Y = 640 - 0.1 * k; g.clearRect(0, 0, 1240, 640); g.strokeStyle = "#1c2f50"; g.lineCap = "round";
      for (let i = 0; i <= 20; i++) { const a = angle(i * 5), long = i % 5 === 0; g.lineWidth = long ? 13 : 8; g.beginPath(); g.moveTo(X + Math.cos(a) * 3.86 * k, Y - Math.sin(a) * 3.86 * k); g.lineTo(X + Math.cos(a) * (long ? 3.3 : 3.52) * k, Y - Math.sin(a) * (long ? 3.3 : 3.52) * k); g.stroke(); } pFace.maj();
      const c = pChiffres.g; for (let i = 0; i < 15; i += 5) ecrire(c, String(150 + i * 5), { x: 0, y: 1920 - 60 - i * 128 - 58, l: 128, h: 116, police: TITRE, max: 50, couleur: "#23443f" }); pChiffres.maj();
      const l = pCone.g, d = l.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, "rgba(255,240,190,.5)"); d.addColorStop(1, "rgba(255,240,190,0)"); l.fillStyle = d; l.beginPath(); l.moveTo(88, 0); l.lineTo(168, 0); l.lineTo(256, 256); l.lineTo(0, 256); l.fill(); pCone.maj();
      pNum.forEach((p, i) => { ecrire(p.g, String(i + 1), { x: 0, y: 0, l: 256, h: 256, police: TITRE, max: 200, couleur: i ? "#fdf6e3" : "#1d2b2a" }); p.maj(); });
      // Les portraits des têtes, puis le tableau de l'enquête
      const images = await Promise.all(Object.entries(portraits).map(async ([id, u]) => { const i = new Image(); i.src = u; try { await i.decode(); } catch {} return [id, i]; }));
      for (const [id, i] of images) { const p = (pPortrait[id] = r.panneau(192, 192)), q = p.g; q.save(); q.beginPath(); q.arc(96, 96, 94, 0, 7); q.clip(); q.fillStyle = "#cfe3cf"; q.fillRect(0, 0, 192, 192); q.drawImage(i, 0, 0, 192, 192); q.restore(); p.maj(); }
      const m = pMur.g; arrondi(m, 0, 0, 1024, 720, 24, "#8f4f29"); arrondi(m, 26, 26, 972, 668, 8, "#d9a05f"); const P = [[150, 120], [430, 90], [720, 130], [240, 380], [560, 330], [840, 400], [400, 520], [120, 540], [700, 560]];
      m.strokeStyle = "#e2342b"; m.lineWidth = 7; m.beginPath(); [0, 4, 2, 5, 4, 3, 6, 8, 5].forEach((n, i) => m[i ? "lineTo" : "moveTo"](P[n][0], P[n][1])); m.stroke();
      images.forEach(([, i], n) => { const [x, y] = P[n]; m.save(); m.translate(x, y); m.rotate(((n * 37) % 11 - 5) * 0.03); m.fillStyle = "#fffdf5"; m.fillRect(-66, -66, 132, 150); m.fillStyle = "#9cc3bb"; m.fillRect(-56, -56, 112, 112); m.drawImage(i, -56, -56, 112, 112); m.fillStyle = "#e2342b"; m.beginPath(); m.arc(0, -64, 11, 0, 7); m.fill(); m.restore(); }); pMur.maj();
    }
    /** Les zones 4, 3 et 2 autour de la cible, une fois par manche. */
    function peindreZones(c) {
      const g = pZones.g, k = 1240 / 8.2, X = 620, Y = 640 - 0.1 * k, borne = (v) => Math.max(0, Math.min(100, v)); g.clearRect(0, 0, 1240, 640);
      for (const [e, col] of [[12, "#ffd75a"], [7.5, "#ff9a1f"], [3, "#1f9d55"]]) { g.fillStyle = col; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, 3.98 * k, -angle(borne(c - e)), -angle(borne(c + e))); g.fill(); }
      for (const [v, n] of [[c - 9.75, 2], [c - 5.25, 3], [c, 4], [c + 5.25, 3], [c + 9.75, 2]]) if (v > 1 && v < 99) { const a = angle(v); ecrire(g, String(n), { x: X + Math.cos(a) * 3.24 * k - 50, y: Y - Math.sin(a) * 3.24 * k - 50, l: 100, h: 100, police: TITRE, max: 64, couleur: n === 4 ? "#fff" : "#1c2f50" }); } pZones.maj();
    }
    function ecrireBouts(a, b) { for (const [p, t] of [[pG, a], [pD, b]]) { const g = p.g; g.clearRect(0, 0, 700, 190); arrondi(g, 4, 4, 692, 182, 26, "#fdf6e3"); ecrire(g, t, { x: 30, y: 12, l: 640, h: 170, police: TEXTE, max: 84, min: 36, couleur: "#1c2f50" }); p.maj(); } }
    function ecrireIndice(t) { pIndice.g.clearRect(0, 0, 1000, 300); ecrire(pIndice.g, t, { x: 40, y: 16, l: 920, h: 268, police: TITRE, max: 150, min: 48, couleur: "#fdf6e3" }); pIndice.maj(); }

    // --- Les têtes au bord du cadran ---
    const vider = () => { S.gens = {}; S.sortis = []; };
    function poser(id, v) { if (S.gens[id]) S.gens[id].v = v; else { S.gens[id] = { v, vu: v, e: 0, saute: 0 }; } ecarter(); }
    /** Deux têtes ne se couvrent jamais : elles s'écartent, et leur tige montre la vraie place. */
    function ecarter() { const l = Object.values(S.gens).sort((a, b) => a.v - b.v); l.forEach((g) => (g.place = g.v)); for (let n = 0; n < 40; n++) for (let i = 1; i < l.length; i++) { const d = SERRE - (l[i].place - l[i - 1].place); if (d > 0.01) { l[i].place += d / 2; l[i - 1].place -= d / 2; } } if (l.length) { const a = Math.min(...l.map((g) => g.place)), b = Math.max(...l.map((g) => g.place)); const s = a < -3 ? -3 - a : b > 103 ? 103 - b : 0; l.forEach((g) => (g.place += s)); } }
    const bouger = (id, v) => { S.gens[id].v = v; S.gens[id].vif = true; ecarter(); };
    function tete(id) { const g = S.gens[id], [x, y] = pt(RT, g.vu), a = r.projeter([x, y, 0.3]), b = r.projeter([x + 0.6, y, 0.3]); return { x: a.x, y: a.y, cote: b.x - a.x }; }
    function versValeur(px, py) { const a = r.projeter([0, CY, 0.4]), x = px - a.x, y = Math.max(0, a.y - py); return Math.max(0, Math.min(100, Math.round((1 - Math.atan2(y, x) / Math.PI) * 1000) / 10)); }
    function confettis(x, y, z, n = 90) { if (S.calme) return; const C = [[1, 0.7, 0.05], [0.8, 0.06, 0.04], [1, 0.95, 0.8], [0.05, 0.4, 0.3], [0.05, 0.12, 0.45]]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = 2 + Math.random() * 5; S.confettis.push({ x, y, z, vx: Math.cos(a) * f, vy: 3 + Math.random() * 6, vz: 1 + Math.sin(a) * f * 0.3, a: Math.random() * 6, b: Math.random() * 6, va: (Math.random() - 0.5) * 12, vb: (Math.random() - 0.5) * 12, e: 0.14 + Math.random() * 0.1, c: C[i % 5], vie: 2.2 + Math.random() * 1.4 }); } if (S.confettis.length > 400) S.confettis.splice(0, S.confettis.length - 400); }

    function viser(v, sec) { but = v; if (sec || !S.vue) S.vue = JSON.parse(JSON.stringify(v)); }
    function suivre(dt) { const a = S.vue, b = but, k = 1 - Math.exp(-dt * (b.vite || 3.2)); for (const c of ["lacet", "pente", "demiL", "demiH", "fov"]) a[c] += (b[c] - a[c]) * k; for (let i = 0; i < 3; i++) a.cible[i] += (b.cible[i] - a.cible[i]) * k; for (let i = 0; i < 4; i++) a.marges[i] += (b.marges[i] - a.marges[i]) * k; }
    function avancer(dt) {
      S.t += dt; suivre(dt); const vise = S.aigBut + (S.tremble ? Math.sin(S.t * 9) * 30 * S.tremble + Math.sin(S.t * 23) * 9 * S.tremble : 0);
      S.aigV += (-(S.aig - vise) * (S.tremble ? 90 : 150) - S.aigV * (S.tremble ? 9 : 15)) * dt; S.aig += S.aigV * dt; if (S.aig < 0) { S.aig = 0; S.aigV *= -0.4; } if (S.aig > 100) { S.aig = 100; S.aigV *= -0.4; }
      S.alerte = Math.max(0, S.alerte - dt * 0.55); for (const g of Object.values(S.gens)) { g.e = Math.min(1, g.e + dt * 5); g.vu = g.vif ? g.place : doux(g.vu, g.place, dt, 12); g.vif = false; g.saute = Math.max(0, g.saute - dt); }
      for (const c of S.confettis) { c.vy -= 9 * dt; c.vx *= 1 - dt * 1.2; c.vz *= 1 - dt * 1.2; c.vy *= 1 - dt * 0.9; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.va * dt; c.b += c.vb * dt; c.vie -= dt; } S.confettis = S.confettis.filter((c) => c.vie > 0);
    }
    const fig = (id, o) => ({ modele: modeles[id], prop: Figurines.PROPORTIONS[id], x: 0, y: 0, z: 0, lacet: 0, ...o, taille: (TAILLES[id] || 0.9) * (o.taille || 1), ecrase: Math.sin(S.t * 2.2 + (o.phase || 0)) * 0.01 + (o.ecrase || 0) });
    /** Où se tient celui qui sait : derrière le détecteur au téléphone, à côté sur un écran large. */
    const place = () => (S.large ? { x: -8.3, y: -0.95, z: -0.9, e: 2.7, p: 1.0, pz: 2.3 } : { x: 0, y: 6.05, z: -2.4, e: 3.0, p: 1.3, pz: 2.3 });
    function dessiner() {
      const o = [], f = [], p = [], vent = S.calme ? 0 : 1, q = place(), jeu = S.mode === "jeu", tx = jeu ? q.x : S.large || S.mode === "podium" ? 0 : 0;
      o.push({ maille: M.salle }, { maille: M.toise, M: translation(tx, 0, 0) }); for (const s of [-1, 1]) p.push({ p: pChiffres, M: suite(translation(tx + s * 5.25, 2.2 - 0.47 + 7.5, -4.02), echelle(1, 15, 1)) });
      p.push({ p: pMur, M: suite(translation(jeu ? 10.6 : 13, 6.4, -4.0), echelle(8, 5.6, 1)) }); o.push({ maille: M.gyro, M: translation(-13, -0.95, 0.9) }, { maille: M.verre, M: translation(-13, -0.95, 0.9), teinte: S.alerte > 0.02 && Math.sin(S.t * 16) > 0 ? [2.6, 2.2, 1.4, 0] : [1, 1, 1, 0] });
      const lx = tx + 0.2 + Math.sin(S.t * 0.8) * 0.06 * vent, ly = jeu ? q.y + (S.large ? 6.9 : 6.7) : 9.4, B = suite(translation(lx, ly, jeu ? q.z + (S.large ? -1.7 : -0.6) : -1.2), tourZ(Math.sin(S.t * 0.8) * 0.02 * vent)); o.push({ maille: M.lampe, M: B, sansOmbre: true }); p.push({ p: pCone, M: suite(B, translation(0, -4.1, -0.9), echelle(8.4, 8, 1)), opacite: 0.75, propre: 1 });
      if (jeu) {
        o.push({ maille: M.boitier }, { maille: M.aiguille, M: suite(translation(0, CY, 0.52), tourZ((0.5 - S.aig / 100) * Math.PI)) }); const F = suite(translation(0, CY - 0.1 + 640 / 1240 * 4.1, 0.262), echelle(8.2, (640 / 1240) * 8.2, 1));
        if (S.zones > 0.01) { const k = 0.7 + 0.3 * S.zones; p.push({ p: pZones, M: suite(translation(0, CY, 0), echelle(k, k, 1), translation(0, -CY, 0), F), opacite: S.zones, propre: 0.6 }); } p.push({ p: pFace, M: suite(translation(0, 0, 0.012), F) });
        [pG, pD].forEach((x, i) => p.push({ p: x, M: suite(translation(i ? 2.28 : -2.28, -0.02, 0.925), echelle(4.2, 1.14, 1)) }));
        for (const id in S.gens) { const g = S.gens[id], [x, y] = pt(RT, g.vu), [a, b] = pt(4.36, g.v), h = g.saute ? Math.abs(Math.sin(g.saute * 9)) * 0.18 : 0, T = suite(translation(x, y + h, 0.3 + (id === S.moi ? 0.12 : 0)), echelle(g.e * (1.6 - 0.6 * g.e))); const d = Math.atan2(y - b, x - a) - Math.PI / 2; o.push({ maille: M.tige, M: suite(translation(a, b, 0.2), tourZ(d), echelle(1, Math.hypot(x - a, y - b) * g.e, 1)) }, { maille: id === S.moi ? M.jetonMoi : M.jeton, M: T }); if (pPortrait[id]) p.push({ p: pPortrait[id], M: suite(T, translation(0, 0, 0.115), echelle(1.12, 1.12, 1)), propre: 0.7 }); }
        const seul = S.balance && !S.court; if (seul && !S.large) o.push({ maille: M.socle, M: translation(q.x, q.y - 4, q.z) }); if (seul) { f.push(fig(S.balance, { x: q.x, y: q.y, z: q.z, lacet: Math.sin(S.t * 0.7) * 0.12 + (S.large ? 0.22 : 0), taille: q.e, regard: S.indiceVu ? 0 : -0.15 })); if (S.indiceVu > 0.01) { const T = suite(translation(q.x, q.y + q.p, q.z + q.pz), tourY(S.large ? 0.12 : 0), tourZ(Math.sin(S.t * 1.1) * 0.015 * vent), echelle(S.indiceVu * (S.large ? 1.05 : 1))); o.push({ maille: M.pancarte, M: T }); p.push({ p: pIndice, M: suite(T, translation(0, 0, 0.115), echelle(4.8, 1.44, 1)) }); } }
      } else if (S.mode === "seul" && S.moi) { f.push(fig(S.moi, { y: -0.95, z: -0.6, taille: 3.6, lacet: Math.sin(S.t * 0.7) * 0.14 })); }
      else if (S.mode === "podium") S.podium.forEach((id, i) => { const x = [0, -2.9, 2.9][i], h = [2.5, 1.7, 1.0][i]; o.push({ maille: M.blocs[i], M: translation(x, -0.95, 0.2) }); p.push({ p: pNum[i], M: suite(translation(x, -0.95 + h / 2, 1.27), echelle(0.95, 0.95, 1)) }); f.push(fig(id, { x, y: -0.95 + h + (i ? 0 : Math.abs(Math.sin(S.t * 4)) * 0.3 * vent), z: 0.1, taille: 2.1, phase: i * 2, lacet: Math.sin(S.t * 0.8 + i) * 0.15 })); });
      const fl = S.alerte > 0.02 && !S.calme ? S.alerte * (Math.sin(S.t * 16) > 0 ? 1 : 0) : 0, amb = { ...AMB, ciel: [AMB.ciel[0] * (1 - fl * 0.3), AMB.ciel[1] * (1 - fl * 0.2), AMB.ciel[2] + fl * 0.5] };
      r.taille(S.l, S.h, S.finesse); r.rendre({ vue: S.vue, amb, objets: o, figurines: f, panneaux: p, pieces: S.confettis, ombre: { centre: [S.vue.cible[0], S.vue.cible[1], -1], rayon: S.large ? 13 : 9.5, prof: 40 }, t: S.t * vent });
    }
    const secouer = () => {};
    return { S, charger: async (id, b) => { modeles[id] = await r.charger(b); }, peindreFixes, peindreZones, ecrireBouts, ecrireIndice, vider, poser, bouger, tete, versValeur, confettis, viser, avancer, dessiner, secouer, place };
  }
  window.Scene = { creer };
})();

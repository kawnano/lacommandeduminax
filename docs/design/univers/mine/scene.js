// La mine, en sobre : un fond uni par question, deux wagonnets sur un rail, une mèche pour le temps et quatre dalles.
// Tout ce qui est montré sert au jeu ; le reste est calme pour que la question et les réponses se lisent d'abord.
// Les places viennent de la page (les vrais boutons) : la scène se construit autour.
"use strict";
(function () {
  const { placer, projeter } = window.Moteur, { Maille, nuance, melange } = window.Briques, { calme } = window.UI;
  const PLAN = 0.5; // la face des dalles : là, un pixel de la page est un pixel de la scène
  const mix = (a, b, t) => a + (b - a) * t, borne = (x, a, b) => Math.min(b, Math.max(a, x)), lisse = (t) => t * t * (3 - 2 * t);
  const lin = (c) => window.Briques.nuance(c, 1).map((v) => (v / 255) ** 2);
  // Une couleur de roche et une couleur de gemme par galerie : l'accueil, les cinq questions, la fin.
  const NIVEAUX = [
    { roche: "#6d4a38", cristal: "#ffc24a" },
    { roche: "#33606f", cristal: "#4fe0cf" },
    { roche: "#3a6a52", cristal: "#6fe887" },
    { roche: "#5a4a7c", cristal: "#cf9bff" },
    { roche: "#7c4350", cristal: "#ff8d9c" },
    { roche: "#7a5a2a", cristal: "#ffd23f" },
    { roche: "#6d4a38", cristal: "#ffc24a" },
  ];
  const DALLE = "#efe5d0", CAILLOU = "#a29c94", FER = "#7d8494", FER2 = "#3b404d", BOIS = "#a8713f";

  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const bruit = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), q = (a, b, c) => h3(i + a, j + b, k + c); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), u), mix(q(0, 1, 0), q(1, 1, 0), u), v), mix(mix(q(0, 0, 1), q(1, 0, 1), u), mix(q(0, 1, 1), q(1, 1, 1), u), v), w); };
  /** Une surface en grille : ou(i, j) donne le point, couleur(i, j, p) donne [couleur, ombre]. Normales calculées sur le relief. */
  function surface(m, nu, nv, ou, couleur) {
    const P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(ou(i, j)); const at = (i, j) => P[borne(j, 0, nv) * (nu + 1) + borne(i, 0, nu)], b = m.n;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i, j), a = at(i + 1, j), c = at(i - 1, j), d = at(i, j + 1), e = at(i, j - 1), A = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], B = [d[0] - e[0], d[1] - e[1], d[2] - e[2]]; let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l); const [k, o] = couleur(i, j, p, n); m.c = k; m.som(...p, ...n, o); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; m.quad(a, a + 1, a + nu + 2, a + nu + 1); }
  }
  /** Une gemme taillée, comme un gros bonbon. */
  function gemme(m, r, c, braise = 0.3) { m.poser(0, -r * 0.1, 0, {}, () => { const n = 6, rang = [[0, -r], [r, 0], [r * 0.72, r * 0.5], [0, r * 0.5]]; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, [r0, y0] = rang[k], [r1, y1] = rang[k + 1], mi = (a + b) / 2, dy = y1 - y0, dr = r1 - r0, l = Math.hypot(dy, dr) || 1, N = [(Math.cos(mi) * dy) / l, -dr / l, (Math.sin(mi) * dy) / l]; m.peindre(melange(nuance(c, 0.82 + ((i * 5 + k * 3) % 4) * 0.13), "#ffffff", k ? 0.3 : 0.05), { brille: 0.95, braise }); const q = m.n; m.som(Math.cos(a) * r0, y0, Math.sin(a) * r0, ...N); m.som(Math.cos(b) * r0, y0, Math.sin(b) * r0, ...N); m.som(Math.cos(b) * r1, y1, Math.sin(b) * r1, ...N); m.som(Math.cos(a) * r1, y1, Math.sin(a) * r1, ...N); m.quad(q, q + 3, q + 2, q + 1); } }); }
  function caillou(m, r, g, c) { m.peindre(c, { brille: 0.12 }); surface(m, 10, 7, (i, j) => { const a = (i % 10) / 10 * 6.283, b = (j / 7) * Math.PI, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], k = r * (0.78 + 0.45 * bruit(n[0] * 1.6 + g * 7, n[1] * 1.6, n[2] * 1.6 + g)); return n.map((v) => v * k); }, (i, j) => [nuance(c, 0.85 + 0.3 * h3(i % 10, j, g)), 1]); }
  /** Le wagonnet : tôle peinte, rebord, rivets, plaque du score devant. */
  function wagon(m, l, c) {
    const h = 1.0, p = 0.62, haut = l / 2, bas = l / 2 - 0.22, face = (z, s) => { m.peindre(c, { brille: 0.5 }); const q = m.n, n = [0, -0.1, s]; m.som(-bas, 0.3, z * 0.82, ...n, 0.7); m.som(bas, 0.3, z * 0.82, ...n, 0.7); m.som(haut, 0.3 + h, z, ...n); m.som(-haut, 0.3 + h, z, ...n); m.quad(q, q + 1, q + 2, q + 3); };
    face(p, 1); face(-p, -1); m.peindre(nuance(c, 0.45), { brille: 0.1 }); { const q = m.n; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.som(x * haut * 0.95, 0.3 + h * 0.74, z * p * 0.95, 0, 1, 0, 0.35); m.quad(q, q + 3, q + 2, q + 1); }
    for (const s of [-1, 1]) { m.peindre(nuance(c, 0.86), { brille: 0.5 }); const q = m.n, n = [s, -0.2, 0]; m.som(s * bas, 0.3, -p * 0.82, ...n, 0.7); m.som(s * bas, 0.3, p * 0.82, ...n, 0.7); m.som(s * haut, 0.3 + h, p, ...n); m.som(s * haut, 0.3 + h, -p, ...n); m.quad(q, q + 1, q + 2, q + 3); }
    m.peindre(FER, { brille: 0.75 }); const y = 0.3 + h; for (const z of [-p, p]) m.boite(0, y, z, haut + 0.06, 0.07, 0.06, 0.05, ""); for (const s of [-1, 1]) m.boite(s * haut, y, 0, 0.06, 0.07, p + 0.06, 0.05, "");
    for (const s of [-1, 1]) m.poser(s * (haut + bas) / 2, 0.3 + h / 2, p * 0.93, { rz: -s * 0.2 }, () => m.boite(0, 0, 0, 0.055, h / 2, 0.05, 0.03, ""));
    m.peindre(FER2, { brille: 0.4 }); m.boite(0, 0.26, 0, bas, 0.07, p * 0.8, 0.05, "");
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.poser(x * bas * 0.62, 0.21, z * (p * 0.82), { rx: Math.PI / 2 }, () => { m.peindre(FER2, { brille: 0.6 }); m.tour(0, -0.06, 0, [[0, 0], [0.21, 0], [0.23, 0.03], [0.23, 0.09], [0.21, 0.12], [0, 0.12]], 16); m.peindre("#c9ced8", { brille: 0.9 }); m.tour(0, -0.08, 0, [[0, 0], [0.07, 0], [0.07, 0.16], [0, 0.16]], 10); });
    m.peindre("#33261d", { brille: 0.2 }); m.boite(0, 0.84, p + 0.02, l * 0.36, 0.36, 0.05, 0.05, ""); m.peindre("#d9a441", { brille: 0.85 }); for (const x of [-1, 1]) for (const yy of [0.56, 1.12]) m.boule(x * l * 0.33, yy, p + 0.09, 0.035, 0.035, 0.025, 8);
  }
  function pioche(m, c) { m.peindre("#a8713f", { brille: 0.25 }); m.tube([[0, -0.75, 0], [0, 0.35, 0]], (t) => 0.05 + 0.012 * t, 8); m.boule(0, -0.75, 0, 0.06, 0.05, 0.06, 8); m.peindre(c, { brille: 0.4 }); m.tube([[0, -0.72, 0], [0, -0.42, 0]], 0.062, 8); m.peindre("#c9ced8", { brille: 0.9 }); m.tube([[-0.58, 0.12, 0], [-0.32, 0.28, 0], [0, 0.34, 0], [0.32, 0.28, 0], [0.58, 0.12, 0]], (t) => 0.02 + 0.075 * Math.sin(Math.PI * t), 8); }
  function dynamite(m, n, c = "#d8392b") { for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2, z = i % 2 ? 0.1 : 0.02; m.poser(a * 0.115 * (n - 1), 0, z, { rz: Math.PI / 2 * 0 }, () => { m.peindre(nuance(c, 0.92 + 0.12 * (i % 2)), { brille: 0.45 }); m.tour(0, -0.32, 0, [[0, 0], [0.1, 0.01], [0.115, 0.04], [0.115, 0.6], [0.1, 0.63], [0, 0.64]], 12); }); } m.peindre("#33261d", { brille: 0.3 }); m.boite(0, 0.02, 0.09, 0.12 * n + 0.03, 0.07, 0.13, 0.05, ""); }

  function creer(toile) {
    const m3 = window.Moteur.creer(toile, { calme, soleil: [-0.3, 0.7, 1], sol: [0.5, 0.44, 0.4] }); if (!m3) return null;
    const figs = {}, petits = {}, petit = (nom, f) => (petits[nom] ||= (() => { const m = new Maille(); f(m); return m3.mailler(m); })());
    const cam = { x: 0, y: 0, demiL: 4.2, demiH: 7, plan: PLAN, oeil: [0, 0, 20] };
    let L = 390, H = 664, U = 46, HN = 14, temps = 0, VP = null, eclair = 0, tel = true;
    const niveaux = new Map(), plans = {}, morceaux = [], etincelles = [], vols = [], sautes = {}, joueurs = {};
    const etat = { niveau: 0, y: 0, descente: null, meche: 1, etincelle: false, regardX: 0 };

    const jeter = (n) => { for (const o of n.libres) o.liberer(); };
    function taille(l, h) {
      L = l; H = h; tel = l < 760; U = tel ? l / 8.4 : Math.max(l / 26, h / 11.4);
      cam.demiL = l / U / 2; cam.demiH = h / U / 2; HN = cam.demiH * 2.26 + 0.6;
      for (const n of niveaux.values()) jeter(n);
      niveaux.clear(); cam.y = etat.y = -etat.niveau * HN;
    }
    /** Un rectangle de la page, en unités de la scène, pour l'étage k. */
    const monde = (r, k) => ({ x: ((r.left + r.width / 2) / L * 2 - 1) * cam.demiL, y: -k * HN + (1 - ((r.top + r.height / 2) / H) * 2) * cam.demiH, l: r.width / U, h: r.height / U });
    /** p : { galerie, meche, dalles } en rectangles de la page. */
    function planifier(k, p) { plans[k] = p; const n = niveaux.get(k); if (n) { jeter(n); niveaux.delete(k); } }

    function batir(k) {
      const p = plans[k]; if (!p) return null;
      const deja = niveaux.get(k); if (deja) return deja;
      const C = NIVEAUX[k], n = { k, C, libres: [], dalles: [], y: -k * HN };
      const faire = (f) => { const m = new Maille(); f(m); const o = m3.mailler(m); n.libres.push(o); return o; };
      const g = monde(p.galerie, k); n.rail = g.y - g.h / 2 - n.y; n.cx = g.x; n.large = g.l;
      // Le fond : une roche unie, et quelques grosses pierres du même ton sur les bords.
      n.fond = faire((m) => {
        m.peindre(C.roche, { brille: 0.05 }); m.boite(0, n.y, -1.6, cam.demiL * 1.4 + 1, HN / 2, 0.2, 0, "");
        const pierres = [[-1, 0.62, 1.5], [1, 0.3, 1.9], [-1, -0.28, 1.2], [1, -0.72, 1.6], [-1, -0.95, 1.9]];
        pierres.forEach(([s, y, r], i) => m.poser(s * cam.demiL * 1.06, n.y + y * cam.demiH, -1.5, {}, () => caillou(m, r * (tel ? 0.62 : 1.05), i + 1, nuance(C.roche, 0.93))));
      });
      if (p.meche) { // la mèche : une corde droite, qui se consume de droite à gauche jusqu'au bâton
        const q = monde(p.meche, k), nb = 60; n.meche = { x0: q.x - q.l / 2 + 0.55, x1: q.x + q.l / 2, y: q.y, nb };
        const pts = Array.from({ length: nb + 1 }, (_, i) => [mix(n.meche.x0, n.meche.x1, i / nb), q.y + Math.sin(i * 0.5) * 0.02, PLAN]);
        n.corde = faire((m) => { m.peindre("#f3e6c8", { brille: 0.15 }); m.tube(pts, 0.062, 8); });
      }
      (p.dalles || []).forEach((r, i) => {
        const d = monde(r, k), cle = d.l.toFixed(2) + "x" + d.h.toFixed(2);
        const bloc = (c) => (m) => { m.peindre(c, { brille: 0.18 }); m.boite(0, 0, 0, d.l / 2, d.h / 2, 0.22, 0.14, ""); };
        n.dalles.push({ ...d, i, face: petit("dalle" + cle, bloc(DALLE)), dos: petit("dos" + cle + C.cristal, bloc(C.cristal)), z: 0, teinte: 1, vise: 1, etat: null, tr: 0 });
      });
      niveaux.set(k, n); return n;
    }

    // --- Ce qui arrive ---
    const etinceler = (nb, x, y, c, v = 3) => { if (calme) return; for (let i = 0; i < nb; i++) { const a = Math.random() * 6.283, s = v * (0.3 + Math.random()); etincelles.push({ x, y, z: 0.9, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 0.05 + Math.random() * 0.05, c, t: 0, d: 0.35 + Math.random() * 0.35 }); } };
    const eclat = (x, y, r) => { if (!calme) morceaux.push({ g: (morceaux.length % 3) + 1, x, y, z: 0.7, e: r, vx: (Math.random() - 0.5) * 4, vy: 1.5 + Math.random() * 2.5, vz: Math.random() * 2, wx: (Math.random() - 0.5) * 10, t: 0, d: 0.9 }); };
    /** La mèche arrive au bout : la bonne dalle se retourne en gemme, les autres s'éteignent. */
    function exploser(juste, choisies = []) {
      const n = batir(etat.niveau); if (!n) return;
      eclair = 1; etat.etincelle = false; etat.meche = 0;
      n.dalles.forEach((q, i) => { const faux = choisies.includes(i); q.etat = i === juste ? "juste" : faux ? "faux" : "eteint"; q.vise = i === juste ? 1 : faux ? 0.16 : 0.1; q.tr = 0; if (faux && i !== juste) for (let z = 0; z < 4; z++) eclat(q.x + (Math.random() - 0.5) * q.l * 0.7, q.y, 0.09); });
      const d = n.dalles[juste]; etinceler(16, d.x, d.y, lin(n.C.cristal), 4.5);
    }
    /** Des gemmes vont de la bonne dalle au wagonnet. */
    function verser(qui, juste, nb, arrive) {
      const n = batir(etat.niveau), d = n.dalles[juste], j = joueurs[qui]; nb = Math.min(6, nb);
      for (let i = 0; i < nb; i++) vols.push({ qui, c: n.C.cristal, x0: d.x + (i / nb - 0.5) * d.l * 0.5, y0: d.y, t: -0.25 - i * 0.07, d: 0.6, fin: () => { j.tas.push(n.C.cristal); j.neuf = true; j.choc = 0.12; if (arrive) arrive(i); } });
    }
    /** Raté : un caillou tombe dans le wagonnet. */
    function plomber(qui, arrive) { const j = joueurs[qui]; vols.push({ qui, roc: true, t: -0.25, d: 0.42, fin: () => { j.tas.push(CAILLOU); j.neuf = true; j.choc = 0.3; if (arrive) arrive(); } }); }
    /** Le coup de pioche sur la dalle choisie. */
    function piocher(qui, i) { sautes[qui] = { t: 0, cote: qui === "toi" ? -1 : 1, fait: false, d: batir(etat.niveau).dalles[i] }; }
    /** Les wagonnets descendent à la galerie k. Rend la durée (ms). */
    function tomber(k) {
      const de = etat.niveau; batir(de); batir(k); delete sautes.toi; delete sautes.adv; etat.meche = 1; etat.etincelle = false; etat.niveau = k;
      if (calme) { etat.y = -k * HN; return 60; }
      etat.descente = { de, t: 0, d: 0.85 }; return 900;
    }

    // --- Les personnages ---
    const personnage = async (id) => (figs[id] ||= await m3.charger(id, window.MODELES[id].corps));
    async function installer(qui, id, couleur) { const fig = await personnage(id); joueurs[qui]?.maTas?.liberer(); joueurs[qui] = { fig, id, couleur, tas: [], neuf: true, choc: 0, joie: 0, entre: 0.35 }; }
    const humeur = (qui, nom, o) => { const f = qui === "nain" ? figs.nain : joueurs[qui]?.fig; if (f?.jeu) f.jeu.jouer(nom, temps * 1000, o); };
    const parler = (ms) => { if (figs.nain) { figs.nain.jeu.parler(ms, temps * 1000); etat.parle = temps + ms / 1000; } };
    const feter = (qui, d = 1.2) => { if (qui === "nain") etat.joieNain = d; else joueurs[qui].joie = d; };
    function tas(j, l) { // le contenu du wagonnet
      if (!j.neuf) return j.maTas;
      j.neuf = false; if (j.maTas) j.maTas.liberer(); if (!j.tas.length) return (j.maTas = null);
      const m = new Maille();
      j.tas.forEach((c, i) => { const a = i * 2.4, r = Math.sqrt(h3(i, 1, 1)) * 0.9; m.poser(Math.cos(a) * r * (l / 2 - 0.25), 1.13 + Math.min(0.4, i * 0.025) * (1 - r * 0.5), 0.1 + Math.abs(Math.sin(a)) * r * 0.34, { rx: i, ry: i * 2, rz: i * 3 }, () => (c === CAILLOU ? caillou(m, 0.26, i, c) : gemme(m, 0.17, c, 0.3))); });
      return (j.maTas = m3.mailler(m));
    }

    /** Une image. dt en secondes. */
    function rendre(dt) {
      temps += dt; const objets = [], figurines = [], ronds = []; let elan = 0;
      if (etat.descente) { const c = etat.descente; c.t += dt; const u = Math.min(1, c.t / c.d); etat.y = mix(-c.de * HN, -etat.niveau * HN, lisse(u)); elan = Math.sin(u * Math.PI); }
      const de = etat.descente ? etat.descente.de : etat.niveau; if (etat.descente && etat.descente.t >= etat.descente.d) etat.descente = null;
      cam.y = etat.y; cam.oeil = [etat.regardX * 0.8, cam.y + 1.6, 20]; eclair = Math.max(0, eclair - dt * 3);
      const f = borne(-cam.y / HN, 0, 6), ton = lin(melange(NIVEAUX[Math.floor(f)].roche, NIVEAUX[Math.ceil(f)].roche, f % 1));
      const amb = { fond: ton.map((v) => Math.sqrt(v * 0.7)), loin: ton, brume: [-20, -40], lumSoleil: [1.32 + eclair * 0.5, 1.26 + eclair * 0.4, 1.14 + eclair * 0.2], ciel: [0.72, 0.74, 0.8], sol: [0.5, 0.46, 0.44] };
      batir(de); const N = batir(etat.niveau);
      for (const [k, n] of niveaux) if (Math.abs(k - etat.niveau) > 1 && k !== de) { jeter(n); niveaux.delete(k); }

      for (const n of niveaux.values()) {
        if (Math.abs(n.y - cam.y) >= HN) continue;
        const ici = n.k === etat.niveau; objets.push({ maille: n.fond, teinte: [0.52, 0.52, 0.52] });
        if (n.meche) {
          const reste = ici ? etat.meche : n.k < etat.niveau ? 0 : 1, y = n.meche.y, x = mix(n.meche.x0, n.meche.x1, reste);
          if (reste > 0.01) objets.push({ maille: n.corde, nb: Math.ceil(reste * n.meche.nb) * 8 * 6 });
          objets.push({ maille: petit("baton", (m) => dynamite(m, 2)), M: placer(n.meche.x0 - 0.18, y, PLAN, { rz: Math.PI / 2, e: 0.82 }), teinte: reste > 0.01 ? [1, 1, 1] : [0.4, 0.4, 0.4] });
          if (ici && etat.etincelle) { const s = 0.85 + 0.2 * Math.sin(temps * 40); ronds.push({ x, y, z: 0.7, r: 0.5 * s, c: [1, 0.62, 0.2], a: 0 }, { x, y, z: 0.72, r: 0.17, c: [1, 0.95, 0.75], a: 0.3 }); if (Math.random() < dt * 22) etinceler(1, x, y, [1, 0.8, 0.35], 1.6); }
        }
        for (const d of n.dalles) {
          d.teinte += (d.vise - d.teinte) * (1 - Math.exp(-10 * dt)); d.tr += dt; d.z += ((d.etat === "choisi" ? -0.1 : 0) - d.z) * (1 - Math.exp(-16 * dt));
          const u = d.etat === "juste" ? (calme ? 1 : lisse(Math.min(1, d.tr / 0.42))) : 0, t = d.teinte, faux = d.etat === "faux";
          objets.push({ maille: u > 0.5 ? d.dos : d.face, M: placer(d.x, d.y, PLAN - 0.22 + d.z + Math.sin(u * Math.PI) * d.h * 0.5, { rx: u * Math.PI, rz: faux ? (d.i % 2 ? 0.02 : -0.02) : 0 }), teinte: faux ? [t * 1.5, t * 0.72, t * 0.62] : [t, t, t] });
        }
      }

      // Les pioches : un coup, et elles restent plantées au coin de la dalle.
      for (const [qui, s] of Object.entries(sautes)) {
        s.t += dt; const d = s.d, u = calme ? 1 : Math.min(1, s.t / 0.16), c = s.cote, x = d.x + c * (d.l / 2 - 0.12), y = d.y + d.h / 2 - 0.05, br = u < 1 ? mix(-1.4, 0, u * u) : 0;
        objets.push({ maille: petit("pioche" + joueurs[qui].couleur, (m) => pioche(m, joueurs[qui].couleur)), M: placer(x + c * 0.1, y + 0.12 - br * 0.4, 0.95 - br * 0.3, { rz: c * (1.05 + br * 0.5), ry: c * -0.5, e: tel ? 0.62 : 0.8 }) });
        if (u >= 1 && !s.fait) { s.fait = true; for (let i = 0; i < 4; i++) eclat(x, y, 0.06); }
      }

      // Le rail, qui descend avec nous : deux wagonnets, et le Nain entre les deux.
      const large = Math.min(N.large, tel ? 99 : 13), demi = large / 2 + (tel ? 1 : 0.3), sol = cam.y + N.rail, lw = tel ? 2.1 : 2.5, tf = tel ? 0.84 : 1, ecart = Math.min(large / 2 - lw / 2 - 0.05, tel ? 3.05 : 4.6);
      objets.push({ maille: petit("rail" + large.toFixed(2), (m) => { m.peindre(FER, { brille: 0.7 }); m.boite(0, 0, 0.62, demi, 0.05, 0.62, 0.03, ""); m.peindre(BOIS, { brille: 0.2 }); m.boite(0, -0.13, 0.62, demi, 0.08, 0.66, 0.05, ""); }), M: placer(N.cx, sol, 0), sansOmbre: true });
      const lum = [1.08, 1.03, 0.98], bord = [0.16, 0.15, 0.14]; etat.ancres = {};
      for (const [qui, s] of [["toi", -1], ["adv", 1]]) {
        const j = joueurs[qui]; if (!j) continue;
        j.x = N.cx + s * ecart; for (const k of ["choc", "joie", "entre"]) j[k] = Math.max(0, j[k] - dt);
        const w = -j.choc * 0.3 * Math.sin(j.choc * 40), y = sol + 0.05, tan = Math.sin(temps * 16 + s) * elan * 0.05, M = placer(j.x, y, 0.62, { rz: tan, ex: 1 - w * 0.4, ey: 1 + w }), saut = j.joie > 0 && !calme ? Math.abs(Math.sin(j.joie * 7)) * 0.3 : 0;
        objets.push({ maille: petit("wagon" + lw + j.couleur, (m) => wagon(m, lw, j.couleur)), M, sansOmbre: true }); const t = tas(j, lw); if (t) objets.push({ maille: t, M });
        figurines.push({ modele: j.fig, x: j.x, y: y + 0.42 + saut + elan * 0.22 - (calme ? 0 : j.entre / 0.35) * 0.9, z: 0.36, lacet: -s * 0.3, roulis: tan, ecrase: Math.sin(temps * 2.2 + s) * 0.012, taille: tf, teinte: lum, bord, sansOmbre: true });
        etat.ancres[qui] = [j.x, y + 0.84, 1.3];
      }
      if (figs.nain) {
        etat.joieNain = Math.max(0, (etat.joieNain || 0) - dt); const parle = etat.parle > temps, t = tel ? 0.86 : 1.05, y = sol + 0.05, saut = etat.joieNain > 0 && !calme ? Math.abs(Math.sin(etat.joieNain * 7)) * 0.28 : 0;
        figurines.push({ modele: figs.nain, x: N.cx, y: y + saut + elan * 0.18, z: 0.75, lacet: Math.sin(temps * 0.8) * 0.1, ecrase: Math.sin(temps * 2.4) * 0.012 + (parle ? Math.abs(Math.sin(temps * 11)) * 0.03 : 0), taille: t, teinte: lum, bord, sansOmbre: true });
        etat.ancres.nain = [N.cx, y + figs.nain.hauteur * t, 0.75];
      }

      for (const v of vols) {
        v.t += dt; if (v.t < 0) continue;
        const j = joueurs[v.qui], u = calme ? 1 : Math.min(1, v.t / v.d), y1 = sol + 1.4, w = lisse(u);
        if (v.roc) objets.push({ maille: petit("roc", (m) => caillou(m, 0.28, 2, CAILLOU)), M: placer(j.x, mix(sol + 3.6, y1, u * u), 0.95, { rx: v.t * 4 }) });
        else objets.push({ maille: petit("gemme" + v.c, (m) => gemme(m, 0.19, v.c, 0.35)), M: placer(mix(v.x0, j.x, w), mix(v.y0, y1, w) + Math.sin(u * Math.PI) * 0.6, 0.9 + Math.sin(u * Math.PI) * 1.4, { ry: v.t * 6, rx: v.t * 4 }), sansOmbre: true });
        if (u >= 1) { v.fait = true; v.fin(); }
      }
      for (let i = vols.length - 1; i >= 0; i--) if (vols[i].fait) vols.splice(i, 1);
      for (let i = morceaux.length - 1; i >= 0; i--) { const p = morceaux[i]; p.t += dt; if (p.t > p.d) { morceaux.splice(i, 1); continue; } p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; objets.push({ maille: petit("eclat" + p.g, (m) => caillou(m, 1, p.g, DALLE)), M: placer(p.x, p.y, p.z, { rx: p.wx * p.t, e: p.e * Math.min(1, (p.d - p.t) * 5) }) }); }
      for (let i = etincelles.length - 1; i >= 0; i--) { const p = etincelles[i]; p.t += dt; if (p.t > p.d) { etincelles.splice(i, 1); continue; } p.vy -= 4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.d; ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r, c: p.c.map((v) => v * k), a: 0, dur: 0.6 }); }

      for (const ff of new Set(figurines.map((x) => x.modele))) ff.modeler(temps * 1000);
      VP = m3.dessiner({ cam, amb, objets, images: [], figurines, ronds, lampes: [] });
      return { objets: objets.length, triangles: Math.round(objets.reduce((s, o) => s + (o.nb ?? o.maille.nb) / 3, 0) + figurines.reduce((s, x) => s + x.modele.nb / 3, 0)) };
    }
    /** Où tombe une ancre (toi, adv, nain) sur la page, en pixels. */
    const ancre = (nom) => { const a = etat.ancres && etat.ancres[nom]; if (!a || !VP) return null; const [x, y] = projeter(VP, ...a); return [x * L, y * H]; };
    const marquer = (i, quoi) => { const d = batir(etat.niveau).dalles[i]; d.etat = quoi; };
    const vider = () => { for (const j of Object.values(joueurs)) { j.tas = []; j.neuf = true; } };
    return { m3, taille, planifier, rendre, exploser, verser, plomber, piocher, tomber, allumer: (v) => (etat.etincelle = v), personnage, installer, humeur, parler, feter, ancre, marquer, vider, etat, cam };
  }
  window.Mine = { creer, NIVEAUX };
})();

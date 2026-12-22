// Ce qu'on voit : la caméra, la lumière de chaque quartier, le Chat animé, les voisins, la fumée et les poussières.
"use strict";
(function () {
  const { placer } = window.Moteur3D, { Maille } = window.Briques, { R, QUARTIERS, quartier, alea } = window.Parcours9, V = window.Ville;
  const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  // Une couleur de l'écran, remise dans la lumière de la scène (l'inverse de la courbe du moteur).
  const courbe = (c) => { const v = Math.min(1, Math.max(0, (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14))); return v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; };
  const inverse = (h) => hex(h).map((v) => { let a = 0, b = 4; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (courbe(m) < v) a = m; else b = m; } return a; });
  // La lumière de chaque quartier : lune, ciel, reflet du sol, brume, haut et bas du ciel.
  const AMB = [
    { lumLune: [0.95, 1.12, 1.75], ciel: [0.2, 0.25, 0.52], sol: [0.2, 0.12, 0.17], brume: "#7f8bd0", crete: "#c3cbf6", loin: "#2f3a78", cH: "#141a4c", cB: "#4a4f9e", aube: 0 },
    { lumLune: [1.0, 1.05, 1.7], ciel: [0.24, 0.23, 0.55], sol: [0.24, 0.12, 0.16], brume: "#8a80cf", crete: "#d3c4f5", loin: "#3b3280", cH: "#1b1450", cB: "#6a4aa6", aube: 0.05 },
    { lumLune: [1.05, 1.18, 1.7], ciel: [0.22, 0.31, 0.6], sol: [0.2, 0.15, 0.24], brume: "#7fa0dc", crete: "#cfe4fb", loin: "#2a4688", cH: "#0f1f58", cB: "#3f74b8", aube: 0.1 },
    { lumLune: [1.45, 1.1, 1.3], ciel: [0.4, 0.27, 0.5], sol: [0.34, 0.17, 0.2], brume: "#e39ab0", crete: "#ffd9cf", loin: "#7a4a8c", cH: "#3a2a7a", cB: "#f08f8a", aube: 0.8 },
  ].map((a) => ({ ...a, brumeVue: hex(a.brume), brume: inverse(a.brume), crete: hex(a.crete), loin: inverse(a.loin), cH: hex(a.cH), cB: hex(a.cB) }));
  const melanger = (a, b, t) => { const r = {}; for (const k in a) r[k] = Array.isArray(a[k]) ? a[k].map((v, i) => mix(v, b[k][i], t)) : mix(a[k], b[k], t); return r; };
  const REGLAGES = {
    chat: { cou: -0.27, hanche: -1.0, larg: 0.4, zmax: 0.22, tete: 1.22, corps: 1.0 }, ours: { cou: -0.25, hanche: -1.0, larg: 0.42, tete: 1.45, corps: 0.8 }, parrain: { cou: -0.18, hanche: -1.28, larg: 0.42, tete: 1.5, corps: 0.8 },
    nain: { cou: -0.66, hanche: -1.2, larg: 0.34, tete: 1.25, corps: 0.95 }, gobelin: { cou: -0.36, hanche: -1.12, larg: 0.38, zmin: -0.25, tete: 1.4, corps: 0.8 },
  };
  const VOISINS = ["ours", "parrain", "nain", "gobelin"], HOTES = ["nain", "gobelin", "parrain", "ours"];

  function creer(toile) {
    const m3 = window.Moteur3D.creer(toile); if (!m3) return null;
    const modeles = {}, prises = new Map(), petits = {};
    const petit = (nom, f) => (petits[nom] ||= (() => { const m = new Maille(); f(m); return m3.mailler(m); })());
    const calme = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let partie = null, maisons = new Map(), cotes = [], fonds = [], cam = { x: 0, y: 0, D: 20, demiL: 6, demiH: 10 }, amb = AMB[0], poussieres = [], secousse = 0, VP = null, temps = 0, anim = null, marques = [];

    function taille(l, h) {
      toile.width = l; toile.height = h; const a = l / h;
      if (a < 0.85) { cam.demiL = 5.42; cam.demiH = cam.demiL / a; cam.D = 21; cam.decale = 0.13; } else { cam.demiH = 8.1; cam.demiL = cam.demiH * a; if (cam.demiL < 5.6) { cam.demiL = 5.6; cam.demiH = 5.6 / a; } cam.D = 19; cam.decale = 0.12; }
    }
    const prise = (p) => { const w = Math.round(p.w * 4) / 4, cle = p.genre + w + ":" + (p.graine % 4); let o = prises.get(cle); if (!o) { const m = new Maille(); V.PRISES[p.genre](m, w, alea(p.graine % 4 + 11), p.graine % 4); prises.set(cle, (o = m3.mailler(m))); } return o; };

    function nouvelle(p, marquesAmis = []) {
      partie = p; for (const m of [...maisons.values(), ...cotes, ...fonds]) m.maille?.liberer(); maisons = new Map(); cotes = []; fonds = []; poussieres = []; marques = marquesAmis;
      const h = alea(p.p.graine + 5); cam.y = p.c.y + cam.demiH * cam.decale + 1; cam.x = 0; amb = AMB[0]; anim = { angle: 0.6, jA: 0, jB: 0, ecrase: 0, penche: 0, regard: 0, z: 0.2 };
      // Les tours de chaque côté du couloir, puis des maisons plus loin, qui s'arrêtent une à une : plus on monte, plus le ciel s'ouvre.
      for (const c of [-1, 1]) {
        let x = 5; for (const [z, fin] of [[0.9, 1e9], [-1.7, 1e9], [-3.6, 95 + h() * 60], [-5.4, 40 + h() * 40]]) { const l = 3.8 + h() * 1.6; cotes.push({ c, x, l, z, fin, y: -16, h: alea(Math.floor(h() * 1e9)), pile: [] }); x += l + 0.02 + (z < -3 ? 0.7 : 0); }
      }
      for (const [x, l, fin] of [[-3.2, 4.4, 58], [2.6, 3.8, 34], [-9.5, 4.2, 82], [8.8, 4.6, 47], [-15.5, 5, 30], [15, 4.4, 66]]) fonds.push({ x: x + h() * 1.5, l, fin: fin + h() * 12, z: -8.5 - h() * 2, y: -20, h: alea(Math.floor(h() * 1e9)), pile: [] });
    }
    const loger = (b, z, o) => { const feux = [], lampes = [], m = o.plein ? V.donjon(b, z, { feux }) : V.maison(b, z, { feux, lampes, ...o }); return { y0: b.y0, y1: b.y1, maille: m3.mailler(m), feux, lampes }; };

    /** Bâtir ce qui arrive : tout ce qui va entrer dans l'image, tout de suite ; le reste en avance, un morceau par image. Ce qui est solide passe d'abord. */
    function batir(tout) {
      const haut = cam.y + cam.demiH + 12, vu = cam.y + cam.demiH * 1.25 + 2, bas = Math.min(cam.y - cam.demiH * 1.4 - 6, partie.brume - 14); let droit = tout ? 1e3 : 1;
      const peut = (y0) => y0 < vu || (y0 < haut && droit > 0);
      // Jamais ce qui est déjà passé sous l'image : le rebâtir à chaque image empêchait la suite d'apparaître.
      for (const b of partie.p.blocs) if (!maisons.has(b) && b.y1 >= bas && peut(b.y0)) { maisons.set(b, loger(b, 0.75, { plein: true })); droit--; }
      const pile = (s, x0, x1, o, force) => { while (s.y < s.fin && peut(s.y)) { const hh = 8 + s.h() * 5, b = { x0, x1, y0: s.y, y1: s.y + hh, q: quartier(s.y), graine: Math.floor(s.h() * 1e9), plat: s.y + hh < s.fin }; s.y += hh; if (b.y1 < bas) continue; s.pile.push(loger(b, s.z, { ...o, s: force })); droit--; } while (s.pile.length && s.pile[0].y1 < bas - 4) s.pile.shift().maille.liberer(); };
      for (const s of cotes) if (s.x < cam.demiL * 1.35 + 1) pile(s, s.c > 0 ? s.x : -s.x - s.l, s.c > 0 ? s.x + s.l : -s.x, {}, 0.62);
      for (const m of partie.p.maisons) if (!maisons.has(m) && m.y1 >= bas && peut(m.y0)) {
        const eviter = [...partie.p.savates.filter((s) => s.y > m.y0 - 3 && s.y < m.y1 + 1), ...partie.p.relais.map((r) => ({ x: ouPorte(r.y), y: r.y + 0.6 }))];
        maisons.set(m, loger({ ...m, plat: true }, -1.6, { eviter, sage: true, s: 0.64 })); droit--;
      }
      for (const s of fonds) if (Math.abs(s.x) < cam.demiL * 1.5 + 4) pile(s, s.x - s.l / 2, s.x + s.l / 2, { brut: true, lantern: false }, 0.72);
      for (const [k, m] of maisons) if (m.y1 < bas) { m.maille.liberer(); maisons.delete(k); }
    }
    const ouPorte = (y) => { const m = partie.p.maisons.find((q) => y + 0.2 >= q.y0 && y < q.y1), t = partie.p.plats.find((p) => p.genre === "terrasse" && Math.abs(p.y - y) < 0.1); return m && t ? Math.max(t.x - t.w / 2 + 1.6, Math.min(t.x + t.w / 2 - 1.6, (m.x0 + m.x1) / 2)) : 0; };

    const souffler = (n, x, y, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (o.v || 2) * (0.4 + Math.random()); poussieres.push({ x, y, z: o.z ?? 0.4, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v * (o.plat ? 0.35 : 1) + (o.vy || 0), g: o.g || 0, t: 0, d: (o.d || 0.5) * (0.7 + Math.random() * 0.6), r: (o.r || 0.16) * (0.6 + Math.random() * 0.8), c: o.c || [0.8, 0.78, 0.9], a: o.a ?? 0.7, dur: o.dur || 0 }); } };
    function evenement(e) {
      if (e.type === "saut") souffler(5, e.x, e.y + 0.05, { plat: 1, v: 1.6, r: 0.17, a: 0.5 });
      if (e.type === "mur") souffler(6, e.x, e.y, { v: 1.8, r: 0.12 });
      if (e.type === "pose" && e.force > 0.35) souffler(8, e.x, e.y + 0.06, { plat: 1, v: 2.6, r: 0.2, a: 0.55 });
      if (e.type === "pose" && e.plat.pigeons) for (const p of e.plat.pigeons) if (!p.vole) p.vole = 0.001 + Math.random() * 0.12;
      if (e.type === "store") souffler(8, e.x, e.y, { plat: 1, v: 3, r: 0.14, c: [1, 0.85, 0.8], a: 0.6 });
      if (e.type === "craque") souffler(9, e.x, e.y - 0.2, { v: 1.5, g: -9, r: 0.08, c: [0.6, 0.54, 0.68], a: 1, dur: 1, d: 0.7 });
      if (e.type === "sardine") souffler(9, e.x, e.y, { v: 3, r: 0.12, c: [0.65, 0.88, 1], a: 0, d: 0.4 });
      if (e.type === "vie") souffler(20, e.x, e.y, { v: 3.4, r: 0.17, c: [1, 0.85, 0.45], a: 0, d: 0.8 });
      if (e.type === "touche") { souffler(12, e.x, e.y, { v: 4, r: 0.13, c: [1, 0.92, 0.7], a: 0, d: 0.35 }); secousse = 0.35; }
      if (e.type === "perdue") { souffler(26, e.x, e.y, { v: 4, vy: 3, r: 0.5, c: [0.8, 0.83, 0.97], a: 0.6, d: 0.9 }); secousse = 0.3; }
      if (e.type === "depose") souffler(12, e.x, e.y + 0.4, { v: 2.4, r: 0.2, c: [1, 0.95, 0.75], a: 0, d: 0.7 });
    }

    function animer(dt) {
      const c = partie.c, a = anim, k = (v) => 1 - Math.exp(-v * dt), vit = Math.abs(c.vx) / R.course; let angle = c.sens * 0.55, jA = 0, jB = 0, ecrase = Math.sin(temps * 2.4) * 0.012, penche = 0, regard = Math.sin(temps * 0.7) * 0.18, vite = 16;
      if (c.porte) { angle = c.sens * 0.5; jA = 0.5; jB = 0.25; penche = Math.sin(temps * 5) * 0.08; regard = 0; }
      else if (c.sonne > 0) { angle = a.angle + dt * 16; penche = 0.25 * Math.sin(temps * 30); jA = 0.8; jB = -0.8; vite = 60; }
      else if (c.mur && !c.sol) { angle = c.mur * 1.25; penche = -c.mur * 0.12; jA = 0.75; jB = 0.15; ecrase = -0.05; regard = -c.mur * 0.55; vite = 24; }
      else if (!c.sol) { angle = c.sens * 1.0; const v = Math.max(-1, Math.min(1, c.vy / 14)); ecrase = v > 0 ? v * 0.17 : -v * 0.05; jA = v > 0 ? 0.95 : 0.45; jB = v > 0 ? -0.75 : -0.25; penche = -c.sens * vit * 0.12 * (v > 0 ? 1 : -0.4); regard = 0; }
      else if (vit > 0.12) { angle = c.sens * 1.08; const p = c.pas * 2.35; jA = Math.sin(p) * 0.95 * Math.min(1, vit * 1.3); jB = -jA; ecrase = Math.abs(Math.cos(p)) * 0.05 - 0.02; penche = -c.sens * 0.13 * vit; regard = 0; vite = 40; }
      if (c.sol && c.reception < 0.3) ecrase -= (0.12 + 0.2 * (c.choc || 0)) * Math.cos((c.reception / 0.3) * Math.PI * 0.5) * (1 - c.reception / 0.3);
      // En montant, il passe devant les balcons, puis se pose dessus : rien ne le cache jamais.
      const zv = c.porte ? 1.2 : c.mur && !c.sol ? 0.95 : !c.sol && c.vy > -2 ? 1.3 : 0.25; a.z += (zv - a.z) * k(zv > a.z ? 26 : 13);
      a.angle += (angle - a.angle) * k(c.sonne > 0 ? 60 : 15); a.jA += (jA - a.jA) * k(vite); a.jB += (jB - a.jB) * k(vite); a.ecrase += (ecrase - a.ecrase) * k(30); a.penche += (penche - a.penche) * k(14); a.regard += (regard - a.regard) * k(6);
    }

    /** Dessiner. avant : la caméra suit ; dt : temps passé. o : { x : décalage de la scène à l'écran, fixe } */
    function rendre(dt, o = {}) {
      temps += dt; const c = partie.c, P = partie.p, objets = [], figurines = [], ronds = [], lampes = [];
      const vise = Math.max((c.porte ? c.porte.y1 : c.y) + cam.demiH * cam.decale, partie.brume + cam.demiH * 0.62), k = 1 - Math.exp(-(vise > cam.y ? 5 : 3.2) * dt);
      cam.y += (vise - cam.y) * (dt > 0 ? k : 0); cam.x += (c.x * 0.1 - cam.x) * (1 - Math.exp(-3 * dt)); if (o.fixe) cam.y = vise;
      batir(o.fixe); animer(dt); secousse = Math.max(0, secousse - dt);
      const q = quartier(cam.y), suite = AMB[Math.min(3, q + 1)], fr = q < 3 ? doux(QUARTIERS[q + 1].y - 16, QUARTIERS[q + 1].y, cam.y) : 0; amb = fr ? melanger(AMB[q], suite, fr) : AMB[q];
      const cy = cam.y, vu = (y, d = 0) => Math.abs(y - cy) < cam.demiH * 1.2 + 2 + d;
      const ajouterMaison = (m, coef = 1, sansOmbre = false) => { if (m.y1 < cy - cam.demiH * 1.4 - 2 || m.y0 > cy + cam.demiH * 1.4 + 3) return; objets.push({ maille: m.maille, sansOmbre }); for (const f of m.feux) if (vu(f.y)) ronds.push(coef === 1 ? f : { ...f, c: f.c.map((v) => v * coef) }); for (const l of m.lampes) lampes.push(l); };
      for (const m of maisons.values()) ajouterMaison(m); for (const s of cotes) for (const m of s.pile) ajouterMaison(m, 0.7, s.z < 0);
      for (const s of fonds) for (const m of s.pile) { objets.push({ maille: m.maille, sansOmbre: true }); }

      for (const p of P.plats) {
        if (!vu(p.y, 2)) continue; const dy = p.dy || 0, tremble = p.genre === "fragile" && p.tombe && p.tombe < 0.55 ? Math.sin(temps * 70) * 0.035 : 0;
        const dep = { maille: prise(p), M: placer(p.x + tremble, p.y + dy * (p.genre === "corde" ? 0 : 1) - (p.genre === "store" || p.genre === "corde" ? 0 : Math.max(0, p.sag) * 0.12), 0, tremble * 0.8 + (p.genre === "panier" ? -(p.vx || 0) * 0.02 : 0)) };
        if (p.genre === "corde") dep.pli = [Math.abs(c.x - p.x) < p.w / 2 + 0.5 && Math.abs(c.y - p.y) < 2.5 ? c.x : p.x, p.sag * 0.55, 1.5];
        if (p.genre === "store") dep.M = placer(p.x, p.y - Math.max(-0.12, p.sag * 0.3), 0, 0, 0, 1, 1 - Math.max(-0.3, Math.min(0.75, p.sag)) * 0.55, 1);
        objets.push(dep);
        if (p.genre === "panier") objets.push({ maille: petit("cable", (m) => { m.peindre("#e8d3a0", { brille: 0.2 }); m.tube([[-5, 0.05, 0], [0, 0, 0], [5, 0.05, 0]], 0.03, 5); }), M: placer(0, p.y + 3.32, -0.75) });
        if (p.genre === "cheminee") {
          objets.push({ maille: petit("souche", (m) => V.souche(m, alea(4))), M: placer(p.fx, p.y, 0) }); lampes.push({ x: p.fx, y: p.y + 1.7, z: -0.4, r: 4, c: [2.2, 0.95, 0.3] }); ronds.push({ x: p.fx, y: p.y + 1.6, z: -0.7, r: 1.1, c: [0.7, 0.32, 0.1], a: 0 });
          for (let i = 0; i < 20; i++) { const u = (temps * 0.42 + i / 20) % 1, s = Math.sin(i * 7.3 + temps * 1.4) * (0.15 + u * 0.35), f = Math.min(1, u * 5) * (1 - u * u) * 0.8; ronds.push({ x: p.fx + s, y: p.y + 1.5 + u * (p.fh - 0.6), z: -0.75, r: 0.44 + u * 0.7, c: [mix(1, 0.72, u * 1.6 > 1 ? 1 : u * 1.6), mix(0.74, 0.72, u), mix(0.6, 0.95, u)].map((v) => v * f), a: f, dur: 0.6 }); }
        }
        if (p.genre === "balcon" && p.graine % 5 === 0) {
          p.pigeons ||= [0, 1].map((i) => ({ x: (i - 0.3) * 0.75 + (p.graine % 3) * 0.2, s: i ? 1 : -1, vole: 0 }));
          for (const g of p.pigeons) { if (g.vole) g.vole += dt; if (g.vole > 2.2) continue; const v = Math.max(0, g.vole), x = p.x + g.x + g.s * v * 4.5, y = p.y + v * 3.4 + v * v * 1.2; objets.push({ maille: g.vole ? petit("pigeonV", (m) => V.pigeon(m, true)) : petit("pigeon", (m) => V.pigeon(m)), M: placer(x, y + (g.vole ? 0 : Math.abs(Math.sin(temps * 3 + g.x * 9)) * 0.012), 0.15 + v, g.vole ? g.s * 0.35 : 0, g.s > 0 ? 0 : Math.PI, 1.15, g.vole ? 1.15 * (0.65 + 0.6 * Math.abs(Math.sin(temps * 26))) : 1.15, 1.15) }); }
        } else if ((p.genre === "balcon" || p.genre === "toit") && p.graine % 5 === 1) objets.push({ maille: petit("dort" + (p.graine % 2), (m) => V.chat(m, "dort", p.graine % 2 ? "#4a4660" : "#e7e2ee", p.graine % 2 ? "#efeaf5" : "#ffffff")), M: placer(p.x + 0.3, p.y, -0.75, 0, 0.2, 1.05, 1.05 + Math.sin(temps * 1.8) * 0.02, 1.05) });
        if (p.genre === "terrasse") {
          const x = ouPorte(p.y), n = p.relais ?? -1; objets.push({ maille: petit("porte", V.porte), M: placer(x, p.y, -1.6) }); lampes.push({ x, y: p.y + 1.8, z: 0.2, r: 6, c: [2.4, 1.25, 0.42] }); ronds.push({ x, y: p.y + 1.6, z: -1.2, r: 2.6, c: [0.32, 0.19, 0.06], a: 0 });
          objets.push({ maille: petit("fanions", (m) => V.fanions(m, 9.6)), M: placer(0, p.y + 4.6, -1.1) });
          for (const s of [-1, 1]) { const lx = p.x + s * (p.w / 2 - 0.5); objets.push({ maille: petit("lampadaire", (m) => { m.peindre("#2c2a3a", { brille: 0.7 }); m.tour(0, 0, 0, [[0.16, 0], [0.1, 0.12], [0.045, 0.2], [0.045, 1.9], [0.09, 1.95]], 8); m.peindre("#ffcf7a", { braise: 1 }); m.boule(0, 2.12, 0, 0.19, 0.2, 0.19, 10); }), M: placer(lx, p.y, -1.0) }); lampes.push({ x: lx, y: p.y + 2.1, z: -0.8, r: 4.5, c: [1.7, 0.9, 0.3] }); ronds.push({ x: lx, y: p.y + 2.12, z: -0.7, r: 1.2, c: [0.7, 0.4, 0.14], a: 0 }); }
          objets.push({ maille: petit("assis", (m) => V.chat(m, "assis", "#e88a3a", "#fff6ea")), M: placer(x + 1.75, p.y, -0.85, 0, -0.35, 1.15) });
          if (n >= 0) { const id = HOTES[n % HOTES.length]; if (modeles[id]) figurines.push({ modele: modeles[id], reglage: REGLAGES[id], x, y: p.y, z: -0.95, angle: Math.max(-0.7, Math.min(0.7, (c.x - x) * 0.25)), jA: 0, jB: 0, ecrase: Math.sin(temps * 2.2) * 0.012, regard: 0, taille: 0.62, teinte: [1.05, 0.95, 0.85] }); }
        }
      }
      for (const s of P.savates) if (vu(s.y, 2)) {
        const b = s.braise; objets.push({ maille: petit("voisin", V.fenetreVoisin), M: placer(s.x, s.y, -1.6), braise: 0.03 + b * 1.0 });
        const id = VOISINS[s.qui]; s.id = id;
        if (b > 0.05) { lampes.push({ x: s.x, y: s.y + 1, z: 0, r: 5, c: [2.8 * b, 1.5 * b, 0.5 * b] }); ronds.push({ x: s.x, y: s.y + 1, z: -1, r: 2.4, c: [0.4 * b, 0.24 * b, 0.08 * b], a: 0 }); if (modeles[id]) { const lance = s.etat === "lance" ? Math.sin(Math.min(1, s.t / 0.25) * Math.PI) : 0; figurines.push({ modele: modeles[id], reglage: REGLAGES[id], x: s.x, y: s.y, z: -1.1, angle: Math.max(-0.9, Math.min(0.9, (c.x - s.x) * 0.3)), ecrase: Math.sin(temps * 13) * 0.02, penche: Math.sin(temps * 11) * 0.05 - lance * 0.25 * Math.sign(c.x - s.x || 1), taille: 0.56 * Math.min(1, 0.3 + b * 0.8), teinte: [1.1, 0.95, 0.8] }); } }
      }
      for (const s of P.sardines) if (vu(s.y)) { const u = s.prise ? Math.min(1, s.prise / 0.25) : 0; if (u >= 1) continue; const y = s.y + Math.sin(temps * 2.6 + s.x * 2) * 0.09 + u * 0.8; objets.push({ maille: petit("sardine", V.sardine), M: placer(s.x, y, 0.1, Math.sin(temps * 2.6 + s.x * 2) * 0.16, Math.sin(temps * 1.7 + s.y) * 0.7, 1.15 * (1 - u)), sansOmbre: true }); ronds.push({ x: s.x, y, z: 0, r: 0.62, c: [0.1, 0.17, 0.25].map((v) => v * (1 - u)), a: 0 }); }
      for (const t of partie.tirs) objets.push({ maille: petit("savate", V.savate), M: placer(t.x, t.y, t.z, -t.t * 14 * Math.sign(t.vx || 1), 0, 1.5) });
      for (const m of marques) if (vu(m.y)) objets.push({ maille: petit("fanions", (q) => V.fanions(q, 9.6)), M: placer(0, m.y + 0.3, -1.25) });

      // Le Chat, et le petit fantôme qui le remonte
      let ch = [1, 1, 1.08]; for (const l of lampes) { const d = Math.hypot(l.x - c.x, l.y - c.y - 1, l.z), f = Math.max(0, 1 - d / l.r); if (f > 0) ch = ch.map((v, i) => v + l.c[i] * f * f * 0.2); }
      if (modeles.chat && !partie.fini) {
        const blink = c.invul > 0 && !c.porte && c.sonne <= 0 ? 0.28 * (0.5 + 0.5 * Math.sin(temps * 22)) : 0;
        figurines.push({ modele: modeles.chat, reglage: REGLAGES.chat, x: c.x + c.decX, y: c.y + c.decY, z: anim.z, angle: anim.angle, jA: anim.jA, jB: anim.jB, ecrase: anim.ecrase, penche: anim.penche, regard: anim.regard, taille: 0.68, teinte: ch, flash: blink });
      }
      if (c.porte) { const y = c.y - 0.28; objets.push({ maille: petit("fantome", (m) => V.chat(m, "vole", "#dfe9ff", "#ffffff", { braise: 0.42 })), M: placer(c.x, y, anim.z + 0.1, Math.sin(temps * 6) * 0.1, c.sens > 0 ? 0 : Math.PI, 1.35), sansOmbre: true }); ronds.push({ x: c.x, y: y + 0.3, z: 0.2, r: 2, c: [0.2, 0.25, 0.4], a: 0 }); if (!calme) souffler(1, c.x - c.sens * 0.5, y, { v: 0.6, r: 0.1, c: [0.9, 0.95, 1], a: 0, d: 0.7 }); }

      poussieres = poussieres.filter((p) => (p.t += dt) < p.d); for (const p of poussieres) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.4 * dt; if (!p.g) p.vy *= 1 - 2.4 * dt; const f = 1 - p.t / p.d; ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r * (p.dur ? 1 : 1.5 - 0.5 * f), c: p.c.map((v) => v * (p.a ? p.a : 1) * f), a: p.a * f, dur: p.dur }); }
      lampes.sort((a, b) => Math.hypot(a.x, a.y - cy) - Math.hypot(b.x, b.y - cy));
      const s = calme ? 0 : secousse, vue = { ...cam, x: cam.x + Math.sin(temps * 61) * s * 0.3, y: cam.y + Math.sin(temps * 47) * s * 0.3 };
      VP = m3.dessiner({ cam: vue, amb, objets, figurines, ronds, lampes, hBrume: partie.brume, t: temps, lune: [cam.demiL * (toile.width > toile.height ? 0.5 : 0.42) - cam.x * 0.6, cam.demiH * 0.6] });
      return { triangles: objets.reduce((n, o) => n + o.maille.nb / 3, 0), objets: objets.length, figurines: figurines.length, ronds: ronds.length };
    }
    /** Un point de la scène en pixels de l'écran (pour les bulles et les repères des amis). */
    function projeter(x, y, z, l, h) { if (!VP) return [0, 0]; const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; return [((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * 0.5 + 0.5) * l, (0.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * 0.5) * h]; }
    const charger = async (id) => { if (!modeles[id] && window.MODELES[id]) modeles[id] = await m3.charger(window.MODELES[id].corps); };
    return { taille, nouvelle, rendre, evenement, projeter, charger, modeles, cam, ouPorte, gl: m3.gl };
  }
  window.Scene9 = { creer };
})();

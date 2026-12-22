// Le city de nuit : ciel, barres d'immeubles, projecteurs, grillage, palissade peinte, gazon et cages.
// Tout est dessiné par le code (aucune image). Les plans du fond sont gardés en image et glissent plus lentement (parallaxe).
"use strict";
(function () {
  const T = window.TERRAIN; // dimensions du terrain, dans jeu.js

  function hasardFixe(graine) {
    let a = graine >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const COULEURS = {
    ciel: ["#0b1030", "#1b1d4a", "#3a2a5e"],
    barreLoin: "#1d2350", barrePres: "#151a3d",
    fenetre: ["#ffd77a", "#ffc25a", "#ffe9b0", "#9fd3ff"],
    gazon: "#2e9a55", gazonSombre: "#24814a", ligne: "rgba(255,255,255,.85)",
    planches: ["#ff7a2f", "#1fb5a8", "#ff5fa2", "#ffd23f", "#7b5cff", "#2f7bff"],
  };

  // Un plan gardé en image : ses limites (en unités du monde) et sa netteté.
  function plan(x0, x1, y0, y1, ppu, dessiner) {
    const l = Math.ceil((x1 - x0) * ppu), h = Math.ceil((y1 - y0) * ppu);
    const c = document.createElement("canvas");
    c.width = l; c.height = h;
    const g = c.getContext("2d");
    g.setTransform(ppu, 0, 0, -ppu, -x0 * ppu, y1 * ppu); // y vers le haut, comme dans le jeu
    dessiner(g, ppu);
    return { c, x0, y1, ppu };
  }

  function barres(g, x0, x1, graine, couleur, hMin, hMax, base, fenetres) {
    const r = hasardFixe(graine);
    let x = x0;
    while (x < x1) {
      const l = 2.2 + r() * 3.2, h = hMin + r() * (hMax - hMin);
      g.fillStyle = couleur;
      g.fillRect(x, base, l, h);
      // Toit : antennes et paraboles.
      if (r() < 0.6) { g.fillRect(x + l * r(), base + h, 0.05, 0.5 + r() * 0.6); }
      if (r() < 0.5) { g.beginPath(); g.arc(x + 0.4 + r() * (l - 0.8), base + h + 0.18, 0.18, 0, Math.PI); g.fill(); }
      if (fenetres) {
        const px = 0.42, py = 0.55;
        for (let fy = base + 0.5; fy < base + h - 0.4; fy += py) {
          for (let fx = x + 0.3; fx < x + l - 0.35; fx += px) {
            const allume = r() < 0.28;
            g.fillStyle = allume ? COULEURS.fenetre[(r() * 4) | 0] : "rgba(255,255,255,.05)";
            g.globalAlpha = allume ? 0.55 + r() * 0.45 : 1;
            g.fillRect(fx, fy, 0.2, 0.26);
          }
        }
        g.globalAlpha = 1;
      }
      x += l + 0.15 + r() * 0.8;
    }
  }

  function mat(g, x, h) {
    // Mât de projecteur : poteau, rampe de lampes, halo.
    g.fillStyle = "#3a3f63";
    g.fillRect(x - 0.08, 0, 0.16, h);
    g.fillStyle = "#4a5080";
    g.fillRect(x - 0.9, h, 1.8, 0.75);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = "#fff6d8";
      g.fillRect(x - 0.78 + i * 0.42, h + 0.1 + j * 0.33, 0.3, 0.24);
    }
    const halo = g.createRadialGradient(x, h + 0.4, 0, x, h + 0.4, 3.2);
    halo.addColorStop(0, "rgba(255,244,214,.55)");
    halo.addColorStop(1, "rgba(255,244,214,0)");
    g.fillStyle = halo;
    g.fillRect(x - 3.2, h - 2.8, 6.4, 6.4);
  }

  function palissade(g, x0, x1) {
    // Planches peintes au bas du grillage : de grands aplats et des formes, sans un mot sauf le nom du jeu.
    const r = hasardFixe(7);
    const bas = 0.95, haut = 2.1;
    let x = x0, k = 0;
    while (x < x1) {
      const l = 2.6 + r() * 1.6;
      const c = COULEURS.planches[k % COULEURS.planches.length];
      g.fillStyle = c;
      g.fillRect(x, bas, l - 0.06, haut - bas);
      g.fillStyle = "rgba(0,0,0,.18)";
      g.fillRect(x, bas, l - 0.06, 0.08);
      g.save();
      g.beginPath(); g.rect(x, bas, l - 0.06, haut - bas); g.clip();
      const motif = k % 4;
      g.fillStyle = "rgba(255,255,255,.28)";
      g.strokeStyle = "rgba(20,20,40,.35)";
      g.lineWidth = 0.09;
      if (motif === 0) { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + 0.5 + i * 0.75, bas + 0.55 + (i % 2) * 0.25, 0.32, 0, 7); g.fill(); } }
      else if (motif === 1) { g.beginPath(); g.moveTo(x, bas + 0.3); for (let i = 0; i < 9; i++) g.lineTo(x + i * 0.45, bas + (i % 2 ? 0.95 : 0.3)); g.stroke(); }
      else if (motif === 2) { g.beginPath(); g.ellipse(x + l / 2, bas + 0.58, l * 0.38, 0.36, 0, 0, 7); g.fill(); g.stroke(); }
      else { for (let i = 0; i < 6; i++) { g.fillRect(x + 0.2 + i * 0.6, bas + 0.2, 0.25, 0.75); } }
      g.restore();
      x += l; k++;
    }
  }

  function grillage(g, x0, x1, bas, haut) {
    g.fillStyle = "#2a2f55";
    for (let x = Math.ceil(x0 / 3) * 3; x < x1; x += 3) g.fillRect(x - 0.05, bas, 0.1, haut - bas);
    g.fillRect(x0, haut - 0.08, x1 - x0, 0.1);
    g.strokeStyle = "rgba(170,185,230,.16)";
    g.lineWidth = 0.025;
    g.beginPath();
    const p = 0.32;
    for (let x = x0 - (haut - bas); x < x1; x += p) {
      g.moveTo(x, bas); g.lineTo(x + (haut - bas), haut);
      g.moveTo(x + (haut - bas), bas); g.lineTo(x, haut);
    }
    g.stroke();
  }

  function gazon(g, x0, x1, yBas) {
    // Gazon synthétique : bandes de tonte inclinées (la perspective), lignes blanches.
    const fond = 0.95; // le gazon monte jusqu'à la palissade
    g.fillStyle = COULEURS.gazon;
    g.fillRect(x0, yBas, x1 - x0, fond - yBas);
    g.fillStyle = COULEURS.gazonSombre;
    const pente = 0.55;
    for (let x = Math.floor(x0 / 2) * 2; x < x1 + 6; x += 2) {
      g.beginPath();
      g.moveTo(x, fond); g.lineTo(x + 1, fond);
      g.lineTo(x + 1 + (fond - yBas) * pente * Math.sign(x + 0.5 - T.L / 2) * 0, yBas);
      g.lineTo(x + 0, yBas);
      g.closePath(); g.fill();
    }
    // Lignes : touche du fond, ligne de but, milieu, rond central en perspective.
    g.strokeStyle = COULEURS.ligne;
    g.lineWidth = 0.07;
    g.beginPath();
    g.moveTo(0, 0.75); g.lineTo(T.L, 0.75);
    g.moveTo(T.L / 2, 0.75); g.lineTo(T.L / 2, yBas);
    g.moveTo(0, 0.75); g.lineTo(0, yBas);
    g.moveTo(T.L, 0.75); g.lineTo(T.L, yBas);
    g.stroke();
    g.beginPath(); g.ellipse(T.L / 2, -0.6, 2.4, 1.2, 0, 0, 7); g.stroke();
    g.beginPath(); g.ellipse(T.L / 2, -0.6, 0.08, 0.05, 0, 0, 7); g.fillStyle = COULEURS.ligne; g.fill();
    // Surfaces de réparation.
    for (const [a, s] of [[0, 1], [T.L, -1]]) {
      g.beginPath(); g.moveTo(a, 0.6); g.lineTo(a + s * 3.2, 0.6); g.lineTo(a + s * 3.2, -2.2); g.lineTo(a, -2.2); g.stroke();
    }
    // Ombre douce sous la palissade, et le gazon qui fonce vers le bas de l'écran.
    const gr = g.createLinearGradient(0, fond, 0, yBas);
    gr.addColorStop(0, "rgba(10,20,40,.35)"); gr.addColorStop(0.12, "rgba(10,20,40,0)");
    gr.addColorStop(0.55, "rgba(10,20,40,0)"); gr.addColorStop(1, "rgba(10,20,40,.5)");
    g.fillStyle = gr;
    g.fillRect(x0, yBas, x1 - x0, fond - yBas);
  }

  // Les cages : le filet du fond (derrière les joueurs).
  function filet(g, cote) {
    const a = cote < 0 ? 0 : T.L, b = a + cote * T.PROF, h = T.BUT;
    const dx = 0.35, dy = 0.45; // la profondeur : le fond de la cage, un peu plus haut et plus loin
    g.fillStyle = "rgba(230,240,255,.06)";
    g.beginPath(); g.moveTo(a + dx, dy); g.lineTo(b + dx, dy); g.lineTo(b + dx, h + dy); g.lineTo(a + dx, h + dy); g.fill();
    g.strokeStyle = "rgba(235,240,255,.38)";
    g.lineWidth = 0.025;
    g.beginPath();
    const p = 0.22, x0 = Math.min(a, b) + dx, x1 = Math.max(a, b) + dx;
    for (let y = dy; y <= h + dy; y += p) { g.moveTo(x0, y); g.lineTo(x1, y); }
    for (let x = x0; x <= x1 + 0.01; x += p) { g.moveTo(x, dy); g.lineTo(x, h + dy); }
    // Côté et toit de la cage, en biais.
    for (let k = 0; k <= 6; k++) { const t = k / 6; g.moveTo(b, t * h); g.lineTo(b + dx, t * h + dy); g.moveTo(a + (b - a) * t, h); g.lineTo(a + (b - a) * t + dx, h + dy); }
    g.stroke();
    g.strokeStyle = "#c9d2e6";
    g.lineWidth = 0.09;
    g.beginPath(); g.moveTo(a + dx, dy); g.lineTo(a + dx, h + dy); g.lineTo(b + dx, h + dy); g.lineTo(b + dx, dy); g.stroke();
    g.beginPath(); g.moveTo(b, 0); g.lineTo(b, h); g.lineTo(b + dx, h + dy); g.stroke();
  }

  // Le devant des cages (par-dessus les joueurs et le ballon) : poteau, barre et filet du côté.
  function devantCage(g, cote) {
    const a = cote < 0 ? 0 : T.L, b = a + cote * T.PROF, h = T.BUT;
    g.strokeStyle = "rgba(235,240,255,.22)";
    g.lineWidth = 0.022;
    g.beginPath();
    for (let y = 0.22; y < h; y += 0.22) { g.moveTo(a, y); g.lineTo(b, y); }
    g.stroke();
    g.strokeStyle = "#eef2fb";
    g.lineWidth = 0.12;
    g.lineCap = "round";
    g.beginPath(); g.moveTo(a, 0); g.lineTo(a, h); g.lineTo(b, h); g.lineTo(b, 0); g.stroke();
    g.strokeStyle = "rgba(40,50,90,.35)";
    g.lineWidth = 0.04;
    g.beginPath(); g.moveTo(a + cote * 0.04, 0.05); g.lineTo(a + cote * 0.04, h - 0.05); g.stroke();
  }

  let caches = null;

  // vue : { l, h (pixels css), ppu, sol (pixel du sol), cx (centre caméra), dpr, xMin, xMax (centre caméra possible) }
  function preparer(vue) {
    const demi = vue.l / vue.ppu / 2, bas = -(vue.h - vue.sol) / vue.ppu - 0.2, haut = vue.sol / vue.ppu + 0.2;
    const span = (p) => [p * vue.xMin - demi - 1, p * vue.xMax + demi + 1];
    const [l0, l1] = span(0.25), [p0, p1] = span(0.5), [t0, t1] = span(1);
    caches = {
      loin: plan(l0, l1, 1.5, Math.max(14, haut), vue.ppu, (g) => barres(g, l0, l1, 3, COULEURS.barreLoin, 5, 11, 1.5, true)),
      pres: plan(p0, p1, 1.5, Math.max(10, haut), vue.ppu, (g) => barres(g, p0, p1, 11, COULEURS.barrePres, 3, 7.5, 1.5, true)),
      terrain: plan(t0, t1, bas, Math.max(haut, 12), vue.ppu * vue.dpr, (g) => {
        mat(g, -3.2, 10.5); mat(g, T.L + 3.2, 10.5);
        grillage(g, t0, t1, 0.95, 7.2);
        palissade(g, t0, t1);
        gazon(g, t0, t1, bas);
        filet(g, -1); filet(g, 1);
      }),
      vue,
      etoiles: Array.from({ length: 60 }, (_, i) => { const r = hasardFixe(100 + i); return [r(), r() * 0.55, 0.4 + r() * 1.2]; }),
    };
    return caches;
  }

  function poser(ctx, cache, p, vue) {
    const x = (cache.x0 - p * vue.cx) * vue.ppu + vue.l / 2, y = vue.sol - cache.y1 * vue.ppu;
    ctx.drawImage(cache.c, x, y, cache.c.width * (vue.ppu / cache.ppu), cache.c.height * (vue.ppu / cache.ppu));
  }

  // Le fond, dessiné à chaque image sous les figurines.
  function fond(ctx, vue, t) {
    const g = ctx.createLinearGradient(0, 0, 0, vue.sol);
    g.addColorStop(0, COULEURS.ciel[0]); g.addColorStop(0.6, COULEURS.ciel[1]); g.addColorStop(1, COULEURS.ciel[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, vue.l, vue.h);
    for (const [x, y, s] of caches.etoiles) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.3 + x * 40);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x * vue.l, y * vue.sol, s, s);
    }
    ctx.globalAlpha = 1;
    // La lune.
    const lx = vue.l * 0.8 - vue.cx * vue.ppu * 0.08, ly = vue.sol * 0.16;
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(14, vue.ppu * 0.55), 0, 7); ctx.fill();
    ctx.fillStyle = COULEURS.ciel[0];
    ctx.beginPath(); ctx.arc(lx + vue.ppu * 0.22, ly - vue.ppu * 0.12, Math.max(13, vue.ppu * 0.5), 0, 7); ctx.fill();
    poser(ctx, caches.loin, 0.25, vue);
    ctx.fillStyle = "rgba(60,40,110,.18)";
    ctx.fillRect(0, 0, vue.l, vue.sol);
    poser(ctx, caches.pres, 0.5, vue);
    poser(ctx, caches.terrain, 1, vue);
    // Les faisceaux des projecteurs, très doux.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const mx of [-3.2, T.L + 3.2]) {
      const x = (mx - vue.cx) * vue.ppu + vue.l / 2, y = vue.sol - 10.9 * vue.ppu;
      const cible = (T.L / 2 - vue.cx) * vue.ppu + vue.l / 2;
      const gr = ctx.createLinearGradient(x, y, cible, vue.sol);
      gr.addColorStop(0, "rgba(255,240,200,.16)"); gr.addColorStop(1, "rgba(255,240,200,0)");
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.lineTo(cible + 6 * vue.ppu, vue.sol); ctx.lineTo(cible - 6 * vue.ppu, vue.sol); ctx.fill();
    }
    ctx.restore();
  }

  window.Decor = { preparer, fond, devantCage, hasardFixe, COULEURS };
})();

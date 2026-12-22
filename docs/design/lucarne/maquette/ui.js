// La lucarne : la scène (fond, figurines 3D, devant), les écrans, les commandes, la progression.
"use strict";
{
  const T = window.TERRAIN, J = window.Jeu;
  const $ = (id) => document.getElementById(id);
  const racine = $("jeu");
  const toileFond = $("fond"), toileGL = $("gl"), toileDevant = $("devant");
  const cf = toileFond.getContext("2d"), cd = toileDevant.getContext("2d");
  const tactile = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const test = new URLSearchParams(location.search).has("test");

  const portrait = (id) => window.MODELES[id].portrait;
  const fig = (id) => J.PAR_ID[id];

  // --- La progression, gardée sur l'appareil -----------------------------------------------------
  const ORDRE = ["ours", "parrain", "chat", "nain", "durag", "randonneur", "coureur", "gorille", "gobelin"];
  let progres = { figurine: "nain", tour: 0, points: 0, meilleur: 0, coupes: 0, compteurs: {}, debloques: [] };
  try { Object.assign(progres, JSON.parse(localStorage.getItem("lucarne:progres") || "{}")); } catch { /* rien */ }
  const sauver = () => { try { localStorage.setItem("lucarne:progres", JSON.stringify(progres)); } catch { /* rien */ } };

  // --- Les personnages à débloquer ------------------------------------------------------------------
  // Un objectif atteint débloque le personnage pour de bon. Le Père Noël ne se gagne que pendant les fêtes (1er décembre - 2 janvier).
  const enFetes = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 2);
  const joursDeFetes = (d = new Date()) => { const fin = new Date(d.getMonth() === 0 ? d.getFullYear() : d.getFullYear() + 1, 0, 3); return Math.ceil((fin - d) / 864e5); };
  const OBJECTIFS = {
    rat: { texte: "Marque 5 buts de la tête", total: 5, valeur: (c) => c.tetes || 0 },
    controleur: { texte: "Gagne 3 matchs sans encaisser", total: 3, valeur: (c) => c.propres || 0 },
    troll: { texte: "Gagne 10 matchs", total: 10, valeur: (c) => c.victoires || 0 },
    livreur: { texte: "Gagne un duel contre un ami", total: 1, valeur: (c) => c.duels || 0 },
    arbitre: { texte: "Gagne le tournoi", total: 1, valeur: () => progres.coupes },
    dore: { texte: "Débloque les 5 autres", total: 5, valeur: () => ["rat", "controleur", "troll", "livreur", "arbitre"].filter((i) => progres.debloques.includes(i)).length, secret: true },
    "pere-noel": { texte: "Gagne 3 matchs pendant les fêtes", total: 3, valeur: (c) => c.noel || 0, fetes: true },
  };
  const debloque = (id) => !OBJECTIFS[id] || progres.debloques.includes(id);
  const visible = (id) => !OBJECTIFS[id]?.fetes || debloque(id) || enFetes();
  /** Débloque ce qui vient d'être atteint ; renvoie les nouveaux, dans l'ordre. */
  function verifier() {
    const nouveaux = [];
    for (let tour = 0; tour < 2; tour++) // la Figurine d'or suit les autres
      for (const [id, o] of Object.entries(OBJECTIFS)) {
        if (progres.debloques.includes(id) || (o.fetes && !enFetes())) continue;
        if (o.valeur(progres.compteurs) >= o.total) { progres.debloques.push(id); nouveaux.push(id); }
      }
    if (nouveaux.length) sauver();
    return nouveaux;
  }
  if (new URLSearchParams(location.search).has("tout")) progres.debloques = Object.keys(OBJECTIFS);
  const adversaires = () => ORDRE.filter((i) => i !== progres.figurine).slice(0, 8);
  const niveauDuTour = (i) => 0.12 + i * 0.125;

  // --- La scène --------------------------------------------------------------------------------------
  let rendu = null, modeles = {}, vue = null, match = null, mode = "aucun", vitrine = null, enPause = false;
  const outils = { reglages: window.REGLAGES, modeles };

  function mesurer() {
    const l = racine.clientWidth, h = racine.clientHeight;
    const enHauteur = h > l * 1.1;
    racine.classList.toggle("paysage", !enHauteur);
    const bas = tactile && mode === "match" ? (enHauteur ? Math.min(230, h * 0.3) : 0) : 0;
    const haut = 66;
    const pied = enHauteur ? 0.55 : tactile && mode === "match" ? 2.6 : 1.25;
    const largeur = enHauteur ? T.L + 1.6 : T.L + 2 * T.PROF + 1;
    let ppu = Math.min(l / largeur, (h - bas - haut) / (8.9 + pied));
    let sol = h - bas - pied * ppu;
    // Hors du match, au téléphone debout : la scène se place entre le titre et les boutons.
    if (mode !== "match" && enHauteur) {
      ppu = l / 8.6; sol = h * 0.58;
      // La figurine reste au-dessus des panneaux du bas (fiche et grille au choix de la figurine).
      const bas = document.querySelector(".ecran.actif .bas");
      if (bas && mode === "vitrine") { sol = Math.min(sol, bas.getBoundingClientRect().top - 6); ppu = Math.min(ppu, Math.max(20, (sol - 60) / 4.4)); }
    }
    const demi = l / ppu / 2;
    let xMin = demi - T.PROF - 0.7, xMax = T.L - xMin;
    if (enHauteur && mode === "match") { xMin = T.L + 0.3 - demi; xMax = demi - 0.3; }
    if (xMin > xMax) xMin = xMax = T.L / 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    vue = { l, h, ppu, sol, dpr, xMin, xMax, cx: vue ? Math.max(xMin, Math.min(xMax, vue.cx)) : T.L / 2, enHauteur };
    for (const c of [toileFond, toileDevant]) { c.width = Math.round(l * dpr); c.height = Math.round(h * dpr); }
    Decor.preparer(vue);
  }

  async function charger() {
    rendu = Rendu3D.creer(toileGL);
    if (!rendu) { $("chargement").textContent = "Ce navigateur ne sait pas afficher la 3D."; return false; }
    for (const id of Object.keys(window.MODELES)) modeles[id] = await rendu.charger(window.MODELES[id].corps);
    return true;
  }

  // --- Dessin --------------------------------------------------------------------------------------------
  const monde = (c, sx = 0, sy = 0) => c.setTransform(vue.dpr * vue.ppu, 0, 0, -vue.dpr * vue.ppu, vue.dpr * (vue.l / 2 - vue.cx * vue.ppu + sx), vue.dpr * (vue.sol + sy));
  const ecranX = (x) => (x - vue.cx) * vue.ppu + vue.l / 2, ecranY = (y) => vue.sol - y * vue.ppu;

  function ballon(c, b, t) {
    c.save();
    c.translate(b.x, b.y);
    if (b.mode === "fee" || b.traine.length) {
      for (let i = b.traine.length - 1; i > 0; i--) {
        const q = b.traine[i];
        c.globalAlpha = (1 - i / b.traine.length) * (b.mode === "fee" ? 0.6 : 0.2);
        c.fillStyle = b.mode === "fee" ? "#8ff0ff" : "#ffffff";
        c.beginPath(); c.arc(q.x - b.x, q.y - b.y, b.r * (1 - i / b.traine.length * 0.6), 0, 7); c.fill();
      }
      c.globalAlpha = 1;
    }
    c.rotate(-b.rot);
    const r = b.r;
    const g = c.createRadialGradient(-r * 0.35, r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#c9cfe6");
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.save();
    c.clip();
    c.fillStyle = "#1c2150";
    const penta = (x, y, s, a) => { c.beginPath(); for (let k = 0; k < 5; k++) { const u = a + (k * Math.PI * 2) / 5; c.lineTo(x + Math.cos(u) * s, y + Math.sin(u) * s); } c.fill(); };
    penta(0, 0, r * 0.36, -Math.PI / 2);
    for (let k = 0; k < 5; k++) { const u = -Math.PI / 2 + (k * Math.PI * 2) / 5 + Math.PI / 5; penta(Math.cos(u) * r * 0.95, Math.sin(u) * r * 0.95, r * 0.34, u); }
    c.restore();
    c.strokeStyle = "rgba(10,14,40,.5)"; c.lineWidth = 0.025;
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
    c.restore();
    void t;
  }

  function ombre(c, x, y, l) {
    const a = Math.max(0.05, 0.38 - y * 0.05);
    c.fillStyle = `rgba(5,15,25,${a})`;
    c.beginPath(); c.ellipse(x, 0.02, l * (1 - Math.min(0.5, y * 0.06)), 0.12, 0, 0, 7); c.fill();
  }

  function tour(c, tr) {
    if (tr.troll) return brasDeTroll(c, tr);
    const monte = Math.min(1, tr.t / 0.4) * (tr.t > tr.duree - 0.4 ? (tr.duree - tr.t) / 0.4 : 1);
    const h = tr.h * monte, x0 = tr.x - tr.l / 2;
    c.save();
    c.beginPath(); c.rect(x0 - 0.3, 0, tr.l + 0.6, h + 0.5); c.clip();
    c.fillStyle = "#8a8fa6"; c.fillRect(x0, 0, tr.l, h);
    c.strokeStyle = "#5d627a"; c.lineWidth = 0.035;
    for (let y = 0.32, k = 0; y < h; y += 0.32, k++) {
      c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + tr.l, y); c.stroke();
      for (let x = x0 + (k % 2 ? 0.17 : 0.34); x < x0 + tr.l; x += 0.34) { c.beginPath(); c.moveTo(x, y - 0.32); c.lineTo(x, y); c.stroke(); }
    }
    c.fillStyle = "#8a8fa6";
    for (let k = 0; k < 3; k++) c.fillRect(x0 - 0.08 + k * (tr.l / 2.5), h, tr.l / 4.2, 0.28);
    c.fillStyle = "#2b2140"; c.fillRect(tr.x - 0.12, h * 0.55, 0.24, 0.42);
    c.fillStyle = "#4b3a2a"; c.fillRect(tr.x - 0.02, h, 0.04, 0.9);
    c.fillStyle = "#3fa34d"; c.beginPath(); c.moveTo(tr.x + 0.02, h + 0.9); c.lineTo(tr.x + 0.02 - tr.cote * 0.5, h + 0.75 + Math.sin(tr.t * 8) * 0.05); c.lineTo(tr.x + 0.02, h + 0.58); c.fill();
    c.restore();
  }

  // Le bras du Troll : il sort du sol devant le but, poing serré, et y retourne.
  function brasDeTroll(c, tr) {
    const monte = Math.min(1, tr.t / 0.3) * (tr.t > tr.duree - 0.35 ? Math.max(0, (tr.duree - tr.t) / 0.35) : 1);
    const h = tr.h * monte, l = tr.l;
    c.save(); c.beginPath(); c.rect(tr.x - 1.5, 0, 3, h + 1.2); c.clip();
    c.fillStyle = "#56704a"; c.beginPath(); c.moveTo(tr.x - l * 0.42, 0); c.lineTo(tr.x - l * 0.36, h - 0.35); c.lineTo(tr.x + l * 0.36, h - 0.35); c.lineTo(tr.x + l * 0.48, 0); c.fill();
    c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(tr.x + l * 0.12, 0, l * 0.3, h - 0.4);
    c.fillStyle = "#c9a227"; c.fillRect(tr.x - l * 0.4, h * 0.42, l * 0.84, 0.16);
    c.fillStyle = "#5f7b52"; c.beginPath(); c.ellipse(tr.x, h - 0.05, l * 0.52, 0.42, 0, 0, 7); c.fill();
    c.fillStyle = "#6f8c60"; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(tr.x - l * 0.36 + k * l * 0.24, h + 0.26, 0.15, 0, 7); c.fill(); }
    c.strokeStyle = "#3d5233"; c.lineWidth = 0.035; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(tr.x - l * 0.48 + k * l * 0.24, h + 0.38); c.lineTo(tr.x - l * 0.48 + k * l * 0.24, h + 0.05); c.stroke(); }
    c.restore();
    if (monte > 0 && monte < 1) { c.fillStyle = "#7a5a3a"; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(tr.x - 0.6 + k * 0.3, 0.06 + Math.abs(Math.sin(k * 7 + tr.t * 20)) * 0.25, 0.08, 0, 7); c.fill(); } }
  }

  function colis(c, k, t) {
    c.save(); c.translate(k.x, k.y);
    if (!k.pose) c.rotate(Math.sin(t * 9) * 0.25);
    c.fillStyle = "#b88a52"; c.fillRect(-0.4, -0.3, 0.8, 0.6);
    c.fillStyle = "#e3cf9a"; c.fillRect(-0.4, -0.05, 0.8, 0.1); c.fillRect(-0.05, -0.3, 0.1, 0.6);
    c.strokeStyle = "#7d5a30"; c.lineWidth = 0.04; c.strokeRect(-0.4, -0.3, 0.8, 0.6);
    c.restore();
  }

  function ticket(c, x, y, a) {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = "#fbf6e8"; c.fillRect(-0.32, -0.2, 0.64, 0.4);
    c.fillStyle = "#c22"; c.fillRect(-0.32, 0.12, 0.64, 0.08);
    c.fillStyle = "#555"; for (let k = 0; k < 3; k++) c.fillRect(-0.24, 0.02 - k * 0.09, k === 2 ? 0.26 : 0.46, 0.035);
    c.restore();
  }

  function carton(c, x, y, n) {
    c.save(); c.translate(x, y); c.rotate(-0.12);
    c.fillStyle = "#e02424"; c.fillRect(-0.28, -0.4, 0.56, 0.8);
    c.restore();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); texteEcran(c, String(n), ecranX(x), ecranY(y) + 2, Math.max(16, vue.ppu * 0.42), "#ffffff"); c.restore();
  }

  function glace(c, p, t) {
    c.fillStyle = "rgba(190,230,255,.55)"; c.beginPath(); c.ellipse(p.x, 0.03, 1.4, 0.2, 0, 0, 7); c.fill();
    c.strokeStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(t * 5)})`; c.lineWidth = 0.04; c.beginPath(); c.moveTo(p.x - 0.8, 0.05); c.lineTo(p.x - 0.2, 0.1); c.stroke();
  }

  function neige(c, m, t) {
    const a = Math.min(1, m.neige * 1.5, (5 - m.neige) * 3) * (calme.matches ? 0.5 : 1);
    c.fillStyle = `rgba(255,255,255,${0.85 * a})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 7.31) % (T.L + 4) - 2 + Math.sin(t * 1.3 + i) * 0.3, y = T.PLAFOND - ((t * (0.9 + (i % 5) * 0.15) + i * 0.37) % T.PLAFOND);
      c.beginPath(); c.arc(x, y, 0.04 + (i % 3) * 0.025, 0, 7); c.fill();
    }
  }

  function valise(c, v, t) {
    c.save(); c.translate(v.x, v.y);
    if (!v.posee) c.rotate(t * 8);
    c.fillStyle = "#6b4226"; c.fillRect(-0.36, -0.24, 0.72, 0.48);
    c.fillStyle = "#c79a3a"; c.fillRect(-0.36, -0.03, 0.72, 0.06); c.fillRect(-0.06, -0.08, 0.12, 0.12);
    c.strokeStyle = "#3b2414"; c.lineWidth = 0.06; c.beginPath(); c.arc(0, 0.26, 0.12, 0, Math.PI); c.stroke();
    c.restore();
    if (v.posee) for (let k = 0; k < 3; k++) {
      const a = t * 2 + k * 2.1, x = v.x + Math.cos(a) * 0.5, y = 0.7 + Math.sin(a * 1.3) * 0.25 + k * 0.15;
      c.save(); c.translate(x, y); c.rotate(Math.sin(a) * 0.6); c.fillStyle = "#7bd389"; c.fillRect(-0.18, -0.09, 0.36, 0.18); c.fillStyle = "#3d8a4c"; c.beginPath(); c.arc(0, 0, 0.05, 0, 7); c.fill(); c.restore();
    }
  }

  // Le chat orange du Chat : en vol (de la tête du Chat à celle de l'adversaire) ou accroché à une tête.
  function petitChat(c, x, y, a, s) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
    c.fillStyle = "#f29a3a";
    c.beginPath(); c.ellipse(0, 0, 0.42, 0.24, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(0.4, 0.14, 0.2, 0, 7); c.fill();
    c.beginPath(); c.moveTo(0.28, 0.28); c.lineTo(0.32, 0.46); c.lineTo(0.42, 0.32); c.moveTo(0.44, 0.32); c.lineTo(0.56, 0.46); c.lineTo(0.58, 0.26); c.fill();
    c.strokeStyle = "#f29a3a"; c.lineWidth = 0.1; c.lineCap = "round";
    c.beginPath(); c.moveTo(-0.4, 0.05); c.quadraticCurveTo(-0.7, 0.2, -0.62, 0.45); c.stroke();
    c.fillStyle = "#fff4e6"; c.beginPath(); c.ellipse(0.3, -0.06, 0.14, 0.12, 0, 0, 7); c.fill();
    c.fillStyle = "#1c1c2c"; c.beginPath(); c.arc(0.46, 0.17, 0.035, 0, 7); c.arc(0.36, 0.17, 0.035, 0, 7); c.fill();
    c.strokeStyle = "#c7712a"; c.lineWidth = 0.05;
    for (const dx of [-0.2, 0, 0.2]) { c.beginPath(); c.moveTo(dx, 0.2); c.lineTo(dx + 0.05, 0.05); c.stroke(); }
    c.restore();
  }

  // La petite IA du Randonneur : tête-écran violette, robe rouge, maillet.
  function petiteFee(c, x, y, s, frappe, cote) {
    c.save(); c.translate(x, y); c.scale(s * cote, s);
    c.fillStyle = "#e4473b"; c.beginPath(); c.moveTo(-0.16, -0.05); c.lineTo(0.16, -0.05); c.lineTo(0.24, -0.4); c.lineTo(-0.24, -0.4); c.fill();
    c.fillStyle = "#7d4fd8"; c.fillRect(-0.24, -0.05, 0.48, 0.38);
    c.fillStyle = "#e9f3ff"; c.fillRect(-0.18, 0.01, 0.36, 0.26);
    c.fillStyle = "#3a2a6a"; c.fillRect(-0.11, 0.1, 0.06, 0.06); c.fillRect(0.05, 0.1, 0.06, 0.06);
    c.fillStyle = "rgba(200,240,255,.7)"; c.beginPath(); c.ellipse(-0.3, -0.05, 0.16, 0.08, -0.5, 0, 7); c.ellipse(0.3, -0.05, 0.16, 0.08, 0.5, 0, 7); c.fill();
    c.save(); c.translate(0.22, -0.15); c.rotate(-1.2 + frappe * 2.2);
    c.fillStyle = "#8a5a2b"; c.fillRect(-0.03, 0, 0.06, 0.5);
    c.fillStyle = "#c9cfe6"; c.fillRect(-0.14, 0.44, 0.28, 0.16);
    c.restore();
    c.restore();
  }

  function etoiles(c, x, y, t) {
    for (let k = 0; k < 3; k++) {
      const a = t * 4 + (k * Math.PI * 2) / 3, px = x + Math.cos(a) * 0.55, py = y + Math.sin(a) * 0.16;
      c.save(); c.translate(px, py); c.rotate(t * 3); c.fillStyle = "#ffd23f";
      c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 0.06 : 0.16, u = (i * Math.PI) / 4; c.lineTo(Math.cos(u) * r, Math.sin(u) * r); } c.fill(); c.restore();
    }
  }

  function texteEcran(c, mot, x, y, taille, couleur, { contour = "#0b1030", alpha = 1, police = "Bungee" } = {}) {
    c.save();
    c.setTransform(vue.dpr, 0, 0, vue.dpr, 0, 0);
    c.globalAlpha = alpha;
    c.font = `${taille}px ${police}, Rubik, sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.lineJoin = "round"; c.lineWidth = Math.max(3, taille / 7); c.strokeStyle = contour;
    c.strokeText(mot, x, y); c.fillStyle = couleur; c.fillText(mot, x, y);
    c.restore();
  }

  function bulle(c, mot, x, y, alpha) {
    c.save();
    c.setTransform(vue.dpr, 0, 0, vue.dpr, 0, 0);
    c.globalAlpha = alpha;
    c.font = `800 ${Math.max(13, Math.min(18, vue.ppu * 0.32))}px Rubik, sans-serif`;
    const l = c.measureText(mot).width + 20, h = 32;
    const bx = Math.max(6, Math.min(vue.l - l - 6, x - l / 2));
    c.fillStyle = "#ffffff";
    c.beginPath(); c.roundRect(bx, y - h, l, h, 12); c.fill();
    c.beginPath(); c.moveTo(x - 7, y - 1); c.lineTo(x + 7, y - 1); c.lineTo(x, y + 9); c.fill();
    c.fillStyle = "#0b1030"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(mot, bx + l / 2, y - h / 2 + 1);
    c.restore();
  }

  function poseFigurine(p, t, b) {
    const ph = 1 - p.frappeT / J.R.dureeFrappe;
    let jA = 0, jB = 0;
    if (p.frappeT > 0) jA = ph < 0.22 ? -0.7 * (ph / 0.22) : ph < 0.5 ? -0.7 + 2.6 * ((ph - 0.22) / 0.28) : 1.9 * (1 - (ph - 0.5) / 0.5);
    else if (!p.sol) { jA = 0.55; jB = -0.35; }
    else if (Math.abs(p.vx) > 0.4) { jA = Math.sin(p.marche) * 0.6; jB = -Math.sin(p.marche) * 0.6; }
    if (p.frappeT > 0 && !p.sol) jB = -0.3;
    let cible = p.cote > 0 ? 0.78 : -0.78;
    let dy = 0, penche = -p.vx * 0.012, regard = 0, ecrase = 0;
    if (p.joie > 0) { cible *= 0.15; dy = Math.abs(Math.sin(t * 9)) * 0.5 * p.joie; jA = Math.sin(t * 18) * 0.5; jB = -jA; }
    if (p.tristesse > 0) { penche = p.cote * 0.2 * p.tristesse; regard = -p.cote * 0.4; }
    if (b && p.joie <= 0 && p.tristesse <= 0) { const derriere = (b.x - p.x) * p.cote < -0.8; regard = derriere ? -p.cote * 1.1 : 0; }
    if (p.sonne > 0) { regard = Math.sin(t * 9) * 0.6; penche = Math.sin(t * 6) * 0.12; }
    p.angle += (cible - p.angle) * 0.18;
    p.regardAff = (p.regardAff || 0) + (regard - (p.regardAff || 0)) * 0.15;
    if (p.ecraseT > 0) ecrase = -0.14 * (p.ecraseT / 0.16);
    else if (!p.sol && p.vy > 2) ecrase = 0.07;
    return {
      modele: p.modele, reglage: p.reglage, x: p.x, y: p.y + dy, angle: p.angle, jA, jB, ecrase, penche, regard: p.regardAff,
      taille: p.taille0 * p.echelle, flash: Math.min(1, p.flash * 0.7 + (p.arme > 0 ? 0.22 + 0.18 * Math.sin(t * 12) : 0)),
    };
  }

  function dessiner(m, t) {
    const sx = m && m.secousse > 0 && !calme.matches ? (Math.random() - 0.5) * 14 * m.secousse : 0;
    const sy = m && m.secousse > 0 && !calme.matches ? (Math.random() - 0.5) * 10 * m.secousse : 0;
    cf.setTransform(vue.dpr, 0, 0, vue.dpr, sx * vue.dpr, sy * vue.dpr);
    Decor.fond(cf, vue, t);
    monde(cf, sx, sy);
    cd.setTransform(1, 0, 0, 1, 0, 0);
    cd.clearRect(0, 0, toileDevant.width, toileDevant.height);
    rendu.effacer(Math.round(vue.l * vue.dpr), Math.round(vue.h * vue.dpr), { x: vue.cx - sx / vue.ppu, y: (vue.sol + sy - vue.h / 2) / vue.ppu, hx: vue.l / 2 / vue.ppu, hy: vue.h / 2 / vue.ppu });

    if (mode === "vitrine" && vitrine) {
      const r = window.REGLAGES[vitrine.id], md = modeles[vitrine.id];
      const haut = (r.cou - md.bas) * r.corps + 2 * r.hr * r.tete, taille = (fig(vitrine.id).gabarit / haut) * 1.25;
      ombre(cf, vitrine.x, 0, 1.0);
      rendu.dessiner({ modele: md, reglage: r, x: vitrine.x, y: 0, angle: Math.sin(t * 0.7) * 0.9 + 0.2, jA: 0, jB: 0, taille, ecrase: Math.sin(t * 3) * 0.015, teinte: debloque(vitrine.id) ? null : [0.015, 0.02, 0.045] });
      monde(cd, sx, sy);
      Decor.devantCage(cd, -1); Decor.devantCage(cd, 1);
      return;
    }
    if (!m) return;
    // Le sol : ombres, tour, valise, galerie du nain, ondes du séisme, traînées de vitesse.
    for (const p of m.joueurs) if (p.glaceT > 0) glace(cf, p, t);
    for (const p of m.joueurs) if (p.exclu <= 0) ombre(cf, p.x, p.y, 0.7 * p.echelle);
    for (const b of m.ballons) if (b.mode !== "galerie") ombre(cf, b.x, b.y, b.r * 1.1);
    if (m.tour) tour(cf, m.tour);
    if (m.valise) valise(cf, m.valise, t);
    for (const b of m.ballons) if (b.mode === "galerie") {
      cf.fillStyle = "#6b4a2e";
      cf.beginPath(); cf.ellipse(b.x, 0.05, 0.55, 0.22, 0, 0, Math.PI); cf.fill();
      cf.strokeStyle = "rgba(60,35,20,.6)"; cf.lineWidth = 0.08;
      cf.beginPath(); cf.moveTo(b.x, 0.02); cf.lineTo(b.x - Math.sign(b.vx) * 2.5, 0.02); cf.stroke();
    }
    for (const a of m.anneaux) {
      cf.strokeStyle = `rgba(255,230,170,${1 - a.t / 0.8})`; cf.lineWidth = 0.12;
      cf.beginPath(); cf.ellipse(a.x, 0.05, a.t * 12, 0.25 + a.t * 0.4, 0, 0, 7); cf.stroke();
    }
    for (const p of m.joueurs) if (p.traine.length) {
      cf.strokeStyle = "rgba(255,225,77,.45)"; cf.lineWidth = 0.06;
      for (let k = 0; k < 4; k++) { const y = 0.5 + k * 0.45; cf.beginPath(); cf.moveTo(p.x - p.cote * 0.5, y); cf.lineTo(p.x - p.cote * (1.4 + k * 0.2), y); cf.stroke(); }
    }
    // Les figurines.
    const b0 = m.ballons.find((b) => !b.leurre);
    for (const p of m.joueurs) if (p.exclu <= 0) rendu.dessiner(poseFigurine(p, t, b0));
    // Le devant : ballons, cages, effets.
    monde(cd, sx, sy);
    for (const b of m.ballons) if (b.mode !== "galerie") ballon(cd, b, t);
    Decor.devantCage(cd, -1); Decor.devantCage(cd, 1);
    for (const q of m.particules) {
      cd.globalAlpha = Math.max(0, 1 - q.t / q.vie);
      cd.fillStyle = q.c;
      if (q.confetti) { cd.save(); cd.translate(q.x, q.y); cd.rotate(q.t * 9); cd.fillRect(-q.r, -q.r / 2, q.r * 2, q.r); cd.restore(); }
      else { cd.beginPath(); cd.arc(q.x, q.y, q.r, 0, 7); cd.fill(); }
    }
    cd.globalAlpha = 1;
    if (m.chatVol) {
      const c = m.chatVol, u = Math.min(1, c.t / c.duree);
      const a = J.cercles(c.de)[0], z = J.cercles(c.vers)[0];
      petitChat(cd, a.x + (z.x - a.x) * u, a.y + (z.y + z.r - a.y) * u + Math.sin(u * Math.PI) * 2.5, (z.x > a.x ? -1 : 1) * u * 6.3 * 0, 1);
    }
    for (const p of m.joueurs) {
      const h = J.cercles(p)[0];
      if (p.chatSurTete > 0) petitChat(cd, h.x, h.y + h.r * 0.95, Math.sin(t * 10) * 0.15, 0.85);
      if (p.sonne > 0) etoiles(cd, h.x, h.y + h.r + (p.chatSurTete > 0 ? 0.5 : 0.15), t);
      if (p.arme > 0) {
        cd.strokeStyle = `rgba(255,210,63,${0.5 + 0.4 * Math.sin(t * 12)})`; cd.lineWidth = 0.07;
        cd.beginPath(); cd.ellipse(p.x, 0.06, 0.9, 0.22, 0, 0, 7); cd.stroke();
      }
    }
    if (m.colis) colis(cd, m.colis, t);
    for (const p of m.joueurs) {
      if (p.amende > 0 && p.exclu <= 0) { const h = J.cercles(p)[0]; ticket(cd, h.x, h.y + h.r * 0.85, Math.sin(t * 7) * 0.12); }
      if (p.exclu > 0) carton(cd, p.cote > 0 ? 1.1 : T.L - 1.1, 6.4 + Math.sin(t * 3) * 0.1, Math.ceil(p.exclu));
    }
    if (m.neige > 0) neige(cd, m, t);
    if (m.fee) { const f = m.fee; petiteFee(cd, f.x, f.y + Math.sin(f.t * 20) * 0.05, 1.1, Math.min(1, f.t / 0.18), f.cote); }
    for (const p of m.joueurs) if (p.f.id === "randonneur" && p.arme > 0) { const h = J.cercles(p)[0]; petiteFee(cd, h.x - p.cote * (h.r + 0.3), h.y + 0.3 + Math.sin(t * 6) * 0.1, 0.8, 0, p.cote); }
    // Textes du monde (« Transfert », « Raté »), bulles, messages.
    for (const x of m.textes) texteEcran(cd, x.mot, ecranX(x.x) + sx, ecranY(x.y + x.t * 0.8) + sy, Math.max(18, vue.ppu * 0.5), x.couleur, { alpha: Math.min(1, (x.vie - x.t) * 3) });
    for (const p of m.joueurs) if (p.bulle) { const h = J.cercles(p)[0]; bulle(cd, p.bulle.mot, ecranX(h.x) + sx, ecranY(h.y + h.r + 0.45) + sy, Math.min(1, (p.bulle.vie - p.bulle.t) * 4)); }
    if (mode === "match") {
      const cx = vue.l / 2, cy = Math.min(vue.sol * 0.42, vue.h * 0.4), gros = Math.min(78, vue.l * 0.16);
      if (m.etat === "depart") texteEcran(cd, m.etatT > 0.5 ? "Prêt ?" : "Allez", cx, cy, gros * 0.8, "#ffffff");
      if (m.etat === "but") {
        const k = Math.min(1, (J.R.pauseBut - m.etatT) * 5), s = calme.matches ? 1 : 1 + (1 - k) * 0.6;
        texteEcran(cd, "But", cx, cy, gros * 1.3 * s, "#ffd23f", { contour: "#b4471d" });
        texteEcran(cd, m.dernierBut.f.nom, cx, cy + gros * 0.95, gros * 0.36, "#ffffff", { police: "Rubik" });
      }
      if (m.butEnOr && m.etat === "jeu" && m.temps === 0 && (t % 1.2) < 0.9 && m.t - (m.debutOr ?? (m.debutOr = m.t)) < 2.5) texteEcran(cd, "But en or", cx, cy, gros * 0.7, "#ffd23f");
    }
  }

  // --- Boucle ---------------------------------------------------------------------------------------------
  let derniere = 0, reste = 0;
  const PAS = 1 / 120;
  function image(maintenant) {
    requestAnimationFrame(image);
    const t = maintenant / 1000;
    let dt = Math.min(0.05, t - (derniere || t));
    derniere = t;
    if (!vue || !rendu) return;
    if (match && !enPause) {
      reste += dt;
      while (reste >= PAS) { J.pas(match, PAS); reste -= PAS; }
      for (const e of match.evenements) evenement(e);
      match.evenements.length = 0;
      // La caméra suit le jeu (au téléphone debout, le terrain ne tient pas en entier).
      const b = match.ballons.find((x) => !x.leurre) || match.ballons[0];
      const [a, c] = match.joueurs;
      const vise = Math.max(vue.xMin, Math.min(vue.xMax, b.x * 0.55 + ((a.x + c.x) / 2) * 0.45));
      if (mode !== "vitrine") vue.cx += (vise - vue.cx) * Math.min(1, dt * 4);
      if (mode === "match") hud();
      if (match.fini && mode === "match") finDeMatch();
      if (match.fini && mode === "demo") demo();
    }
    if (mode === "vitrine" && vitrine) { vitrine.x += (vitrine.cible - vitrine.x) * Math.min(1, dt * 6); vue.cx += (vitrine.camera - vue.cx) * Math.min(1, dt * 4); }
    dessiner(match && mode !== "vitrine" ? match : null, t);
  }

  function evenement(e) {
    if (mode === "demo") return;
    if (e.type === "but" && e.tete && enCours && match && e.cote === match.joueurs[0].cote) enCours.tetes++;
    const nom = { elan: "elan", saut: "saut" }[e.type] || e.type;
    Son.effet(nom, e);
    if (e.type === "but") {
      const moi = match.joueurs[0];
      Son.effet(e.cote === moi.cote ? "but" : "perdu");
      if (navigator.vibrate && tactile) try { navigator.vibrate(e.cote === moi.cote ? [40, 40, 80] : 60); } catch { /* rien */ }
    }
  }

  // --- HUD ----------------------------------------------------------------------------------------------
  let hudAvant = "";
  function hud() {
    const [a, b] = match.joueurs;
    const s = Math.ceil(match.temps);
    const etat = `${a.buts}|${b.buts}|${s}|${Math.round(a.jauge * 50)}|${Math.round(b.jauge * 50)}|${match.butEnOr}`;
    if (etat === hudAvant) return;
    hudAvant = etat;
    $("h-score").textContent = `${a.buts} - ${b.buts}`;
    const tp = $("h-temps");
    tp.textContent = match.butEnOr ? "But en or" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    tp.classList.toggle("or", match.butEnOr);
    $("h-ja").firstElementChild.style.width = `${a.jauge * 100}%`;
    $("h-jb").firstElementChild.style.width = `${b.jauge * 100}%`;
    $("h-ja").classList.toggle("pleine", a.jauge >= 1);
    $("h-jb").classList.toggle("pleine", b.jauge >= 1);
    $("c-anneau").style.strokeDashoffset = String(94.2 * (1 - a.jauge));
    document.querySelector(".touche.pouvoir").classList.toggle("pret", a.jauge >= 1);
  }

  // --- Écrans --------------------------------------------------------------------------------------------
  function montrer(id) {
    document.querySelectorAll(".ecran").forEach((e) => e.classList.toggle("actif", e.id === id));
    const enMatch = id === null;
    $("hud").classList.toggle("actif", enMatch);
    $("pause").classList.toggle("actif", enMatch);
    $("commandes").classList.toggle("actif", enMatch && tactile);
    $("aide").classList.toggle("actif", enMatch && !tactile);
    racine.classList.toggle("en-match", enMatch);
  }

  function demo() {
    mode = "demo";
    const ids = ORDRE.filter((i) => i !== progres.figurine);
    const autre = ids[(Math.random() * ids.length) | 0];
    match = J.creerMatch(progres.figurine, autre, outils, { duree: 9999 });
    match.joueurs[0].ia = J.creerIA(0.55);
    match.joueurs[1].ia = J.creerIA(0.55);
    match.etatT = 0.3;
    mesurer();
  }

  function accueil() {
    Son.musique("lucarne");
    const f = fig(progres.figurine);
    $("a-portrait").src = portrait(f.id);
    $("a-nom").textContent = f.nom;
    $("a-pouvoir").textContent = f.pouvoir;
    $("a-jouer").textContent = progres.tour > 0 ? `Tournoi : tour ${progres.tour + 1}` : "Jouer le tournoi";
    if (mode !== "demo") demo();
    montrer("e-accueil");
  }

  function choix() {
    mode = "vitrine";
    verifier();
    vitrine = { id: progres.figurine, x: T.L / 2, cible: T.L / 2, camera: T.L / 2 };
    mesurer();
    // La figurine se tient à droite de l'écran, à côté de la fiche (en bas au téléphone).
    const decale = vue.enHauteur ? 0 : (vue.l * 0.2) / vue.ppu;
    vitrine.cible = vitrine.x = T.L / 2 + decale * 0.5; vitrine.camera = T.L / 2 - decale * 0.5; vue.cx = vitrine.camera;
    const g = $("c-grille");
    g.innerHTML = J.FIGURINES.filter((f) => visible(f.id)).map((f) => {
      const ok = debloque(f.id), nom = !ok && OBJECTIFS[f.id].secret ? "Personnage secret" : f.nom;
      return `<button type="button" data-id="${f.id}" class="${ok ? "" : "verrou"}${OBJECTIFS[f.id] ? " bonus" : ""}" aria-pressed="${f.id === progres.figurine}" aria-label="${nom}${ok ? "" : ", verrouillé"}"><img src="${portrait(f.id)}" alt=""></button>`;
    }).join("");
    fiche(progres.figurine);
    montrer("e-choix");
    mesurer();
  }

  function fiche(id) {
    const f = fig(id), o = OBJECTIFS[id], ok = debloque(id);
    const barre = (v) => `<i style="--v:${Math.round(((v - 0.85) / 0.4) * 100)}%"></i>`;
    if (ok) $("c-fiche").innerHTML = `<b>${f.nom}</b><span class="pv">${f.pouvoir}</span><p>${f.texte}</p><div class="stats"><span>Vitesse</span>${barre(f.v)}<span>Saut</span>${barre(f.s)}<span>Frappe</span>${barre(f.f)}</div>`;
    else {
      const v = Math.min(o.total, o.valeur(progres.compteurs));
      $("c-fiche").innerHTML = `<b>${o.secret ? "Personnage secret" : f.nom}</b>${o.secret ? "" : `<span class="pv">${f.pouvoir}</span><p>${f.texte}</p>`}
        <div class="objectif"><span class="cadenas" aria-hidden="true"></span><div><strong>${o.texte}</strong>${o.fetes ? `<small>Seulement pendant les fêtes : encore ${joursDeFetes()} jours</small>` : ""}</div><em>${v}/${o.total}</em><i style="--v:${Math.round((v / o.total) * 100)}%"></i></div>`;
    }
    $("c-ok").disabled = !ok;
    $("c-ok").textContent = ok ? "C'est parti" : "Verrouillé";
    document.querySelectorAll("#c-grille button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
    if (vitrine) { vitrine.id = id; if (mode === "vitrine" && vue && vue.enHauteur) mesurer(); }
  }

  function tournoi() {
    const adv = adversaires();
    $("t-echelle").innerHTML = adv.map((id, i) => `<div class="${i < progres.tour ? "battu" : i === progres.tour ? "suivant" : ""}"><img src="${portrait(id)}" alt="${fig(id).nom}"><span>${i === 7 ? "Finale" : i + 1}</span></div>`).join("");
    const id = adv[progres.tour];
    const f = fig(id);
    $("t-adv").innerHTML = `<img class="portrait" src="${portrait(id)}" alt=""><div><span class="petit">${progres.tour === 7 ? "Finale" : `Tour ${progres.tour + 1} sur 8`}</span><b>${f.nom}</b><span class="petit">${f.pouvoir}</span></div><div class="points" style="margin-left:auto">${progres.points}</div>`;
    montrer("e-tournoi");
  }

  let enCours = null; // { type: "tournoi" | "rapide", adversaire, niveau }
  function lancer(adv, niveau, type) {
    enCours = { type, adversaire: adv, niveau, tetes: 0 };
    mode = "match";
    match = J.creerMatch(progres.figurine, adv, outils);
    match.joueurs[1].ia = J.creerIA(niveau);
    if (test && window.__ia) match.joueurs[0].ia = J.creerIA(0.6);
    entree = match.joueurs[0].entree;
    const [a, b] = match.joueurs;
    $("h-pa").src = portrait(a.id); $("h-pb").src = portrait(b.id);
    $("h-na").textContent = a.f.nom; $("h-nb").textContent = b.f.nom;
    $("c-pouvoir").src = portrait(a.id);
    hudAvant = "";
    enPause = false;
    montrer(null);
    mesurer();
    vue.cx = T.L / 2;
  }

  function finDeMatch() {
    mode = "fin";
    const [a, b] = match.joueurs;
    const gagne = a.buts > b.buts;
    Son.effet(gagne ? "gagne" : "perdu");
    $("f-titre").textContent = gagne ? "Gagné" : "Perdu";
    $("f-titre").className = gagne ? "gagne" : "perdu";
    $("f-duo").innerHTML = `<img class="portrait" src="${portrait(a.id)}" alt=""><span>${a.buts} - ${b.buts}</span><img class="portrait" src="${portrait(b.id)}" alt="">`;
    let suite = "Rejouer", pts = "";
    if (enCours.type === "tournoi") {
      if (gagne) {
        const gain = 100 + 40 * progres.tour + 25 * (a.buts - b.buts);
        progres.points += gain;
        pts = `+${gain} points`;
        if (progres.tour === 7) {
          progres.coupes++; progres.meilleur = Math.max(progres.meilleur, progres.points);
          $("f-titre").textContent = "Champion du city";
          pts = `${progres.points} points`;
          progres.tour = 0; progres.points = 0; suite = "Nouveau tournoi";
        } else { progres.tour++; suite = "Tour suivant"; }
        progres.meilleur = Math.max(progres.meilleur, progres.points);
        sauver();
      } else suite = "Rejouer ce tour";
    }
    // Les objectifs des personnages à débloquer.
    const c = progres.compteurs;
    c.tetes = (c.tetes || 0) + enCours.tetes;
    if (gagne) { c.victoires = (c.victoires || 0) + 1; if (b.buts === 0) c.propres = (c.propres || 0) + 1; if (enFetes()) c.noel = (c.noel || 0) + 1; }
    sauver();
    const nouveaux = verifier();
    const nv = $("f-nouveau");
    nv.hidden = !nouveaux.length;
    if (nouveaux.length) {
      nv.innerHTML = `<span>${nouveaux.length > 1 ? "Nouveaux personnages" : "Nouveau personnage"}</span><div>${nouveaux.map((id) => `<figure><img class="portrait" src="${portrait(id)}" alt=""><figcaption>${fig(id).nom}</figcaption></figure>`).join("")}</div>`;
      setTimeout(() => Son.effet("debloque"), 700);
    }
    // Le prochain objectif, le plus avancé.
    const reste = Object.entries(OBJECTIFS).filter(([id, o]) => !debloque(id) && visible(id) && !o.secret && (!o.fetes || enFetes())).map(([id, o]) => ({ id, o, v: Math.min(o.total, o.valeur(c)) })).sort((x, y) => y.v / y.o.total - x.v / x.o.total);
    const pr = reste[0];
    $("f-objectif").innerHTML = !nouveaux.length && pr && pr.v > 0 ? `<img class="portrait" src="${portrait(pr.id)}" alt=""><span>${pr.o.texte}</span><em>${pr.v}/${pr.o.total}</em>` : "";
    $("f-points").textContent = pts;
    $("f-suite").textContent = suite;
    montrer("e-fin");
  }

  function classement() {
    const exemple = [["gobelin", 3480], ["gorille", 3120], ["chat", 2650], ["nain", 2410], ["durag", 1980], ["ours", 1540], ["parrain", 1210], ["coureur", 860]];
    const lignes = exemple.map(([id, p]) => ({ id, nom: fig(id).nom, p }));
    lignes.push({ id: progres.figurine, nom: "Toi", p: Math.max(progres.meilleur, progres.points), toi: true });
    lignes.sort((x, y) => y.p - x.p);
    $("l-liste").innerHTML = lignes.slice(0, 9).map((l, i) => `<div class="${l.toi ? "toi" : ""}"><em>${i + 1}</em><img src="${portrait(l.id)}" alt=""><span>${l.nom}</span><strong>${l.p}</strong></div>`).join("");
    montrer("e-classement");
  }

  function duel() {
    $("d-moi").src = portrait(progres.figurine);
    montrer("e-duel");
  }

  // --- Commandes -------------------------------------------------------------------------------------------
  let entree = { g: false, d: false, saut: false, frappe: false, pouvoir: false };
  const TOUCHES = { ArrowLeft: "g", KeyA: "g", KeyQ: "g", ArrowRight: "d", KeyD: "d", ArrowUp: "saut", KeyW: "saut", KeyZ: "saut", Space: "frappe", KeyK: "frappe", Enter: "pouvoir", KeyE: "pouvoir", ShiftLeft: "pouvoir" };
  addEventListener("keydown", (e) => {
    Son.deverrouiller();
    if (mode !== "match") return;
    if (e.code === "Escape" || e.code === "KeyP") { basculerPause(); return; }
    const k = TOUCHES[e.code];
    if (k) { entree[k] = true; e.preventDefault(); }
  });
  addEventListener("keyup", (e) => { const k = TOUCHES[e.code]; if (k) entree[k] = false; });
  // Au toucher : chaque doigt garde sa touche, plusieurs doigts à la fois.
  const doigts = new Map();
  const zone = $("commandes");
  function toucheSous(x, y) { const el = document.elementFromPoint(x, y); return el && el.closest(".touche"); }
  function relacher(id) { const el = doigts.get(id); if (el) { entree[el.dataset.t] = false; el.classList.remove("appui"); doigts.delete(id); } }
  zone.addEventListener("pointerdown", (e) => {
    Son.deverrouiller();
    const el = toucheSous(e.clientX, e.clientY);
    if (!el) return;
    e.preventDefault();
    doigts.set(e.pointerId, el); entree[el.dataset.t] = true; el.classList.add("appui");
    try { zone.setPointerCapture(e.pointerId); } catch { /* rien */ }
  });
  zone.addEventListener("pointermove", (e) => {
    if (!doigts.has(e.pointerId)) return;
    const el = toucheSous(e.clientX, e.clientY), avant = doigts.get(e.pointerId);
    if (!el || el === avant) return;
    // On glisse d'une flèche à l'autre sans lever le doigt (pas pour les actions).
    if (["g", "d"].includes(avant.dataset.t) && ["g", "d"].includes(el.dataset.t)) { relacher(e.pointerId); doigts.set(e.pointerId, el); entree[el.dataset.t] = true; el.classList.add("appui"); }
  });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) zone.addEventListener(ev, (e) => relacher(e.pointerId));
  zone.addEventListener("contextmenu", (e) => e.preventDefault());

  function basculerPause() {
    if (mode !== "match") return;
    enPause = !enPause;
    $("pause").textContent = enPause ? "Reprendre" : "Pause";
    if (enPause) Object.keys(entree).forEach((k) => (entree[k] = false));
  }

  // --- Boutons ----------------------------------------------------------------------------------------------
  const clic = (id, f) => $(id).addEventListener("click", () => { Son.deverrouiller(); Son.effet("clic"); f(); });
  clic("a-changer", choix);
  clic("a-jouer", tournoi);
  clic("a-rapide", () => { const ids = ORDRE.filter((i) => i !== progres.figurine); lancer(ids[(Math.random() * ids.length) | 0], 0.5, "rapide"); });
  clic("a-duel", duel);
  clic("a-classement", classement);
  $("c-grille").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; Son.deverrouiller(); Son.effet("clic"); fiche(b.dataset.id); });
  clic("c-tout", () => { progres.debloques = Object.keys(OBJECTIFS); sauver(); choix(); });
  clic("c-ok", () => {
    const id = vitrine.id;
    if (!debloque(id)) return;
    if (id !== progres.figurine) { progres.figurine = id; progres.tour = 0; progres.points = 0; sauver(); }
    mode = "demo-a-refaire"; accueil();
  });
  clic("t-jouer", () => lancer(adversaires()[progres.tour], niveauDuTour(progres.tour), "tournoi"));
  clic("t-retour", accueil);
  clic("f-suite", () => (enCours.type === "tournoi" ? tournoi() : lancer(enCours.adversaire, enCours.niveau, "rapide")));
  clic("f-menu", () => { mode = "demo-a-refaire"; accueil(); });
  clic("l-retour", accueil);
  clic("d-retour", accueil);
  clic("pause", basculerPause);
  $("pause").addEventListener("dblclick", () => { if (enPause) { mode = "demo-a-refaire"; accueil(); } });
  const son = $("son");
  const majSon = () => { son.textContent = Son.reglages.musique || Son.reglages.effets ? "Son" : "Sans son"; son.setAttribute("aria-pressed", String(Son.reglages.musique)); };
  son.addEventListener("click", () => { Son.deverrouiller(); const allume = !(Son.reglages.musique || Son.reglages.effets); Son.regler({ musique: allume, effets: allume }); majSon(); });
  majSon();
  addEventListener("pointerdown", () => Son.deverrouiller(), { once: true });
  addEventListener("resize", () => { mesurer(); });

  // --- Départ ----------------------------------------------------------------------------------------------
  (async () => {
    mesurer();
    if (!(await charger())) return;
    try { await document.fonts.load("40px Bungee"); } catch { /* rien */ }
    Decor.preparer(vue);
    $("chargement").hidden = true;
    accueil();
    requestAnimationFrame(image);
    if (test) {
      window.__lucarne = { get match() { return match; }, lancer, accueil, choix, tournoi, classement, duel, get vue() { return vue; }, progres, entree: () => entree, Son, verifier, OBJECTIFS };
      document.title = "pret";
    }
  })();
}

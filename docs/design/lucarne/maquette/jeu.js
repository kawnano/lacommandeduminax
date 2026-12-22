// La lucarne : les règles du match (terrain, joueurs, ballon, pouvoirs) et l'ordinateur qui joue.
// Aucune dépendance à l'écran : ui.js lit l'état et dessine. Réglages en tête (R).
"use strict";
window.TERRAIN = { L: 18, PROF: 1.35, BUT: 3.3, PLAFOND: 9.6 };
(function () {
  const T = window.TERRAIN;
  const R = {
    duree: 60, // secondes de match
    gravite: -32, graviteBallon: -17,
    vitesse: 6.3, saut: 11.6, frappe: 15.5,
    rayonBallon: 0.34, vitesseMaxBallon: 27,
    rebondSol: 0.7, rebondTete: 0.78, rebondCorps: 0.45,
    jaugeParSeconde: 1 / 30, jaugeParFrappe: 0.08, jaugeParTete: 0.04,
    dureeFrappe: 0.28, arme: 6,
    pauseBut: 2.2,
  };

  // Les figurines : surnom (jamais de prénom), pouvoir, et un petit caractère (vitesse, saut, frappe).
  const FIGURINES = [
    { id: "nain", nom: "Le Nain", gabarit: 2.05, v: 1.12, s: 1.14, f: 0.9, pouvoir: "La galerie", tir: true, texte: "Le ballon file sous terre et ressort devant le but." },
    { id: "gobelin", nom: "Le Roi gobelin", gabarit: 2.55, v: 1, s: 1, f: 1, pouvoir: "La tour", texte: "Une tour de pierre garde ton but pendant 6 secondes.", phrase: "Est-ce que tu as une tour ?" },
    { id: "chat", nom: "Le Chat", gabarit: 2.5, v: 1.05, s: 1.02, f: 0.96, pouvoir: "Le chat bondit", texte: "Le chat saute sur la tête de l'adversaire : sonné 3 secondes.", phrase: "Habiboo !" },
    { id: "parrain", nom: "Le Parrain", gabarit: 2.55, v: 0.92, s: 0.92, f: 1.14, pouvoir: "La valise", texte: "Une valise de billets attire l'adversaire loin de son but." },
    { id: "randonneur", nom: "Le Randonneur", gabarit: 2.5, v: 1, s: 1.06, f: 1, pouvoir: "La fée", texte: "L'IA frappe à ta place, en pleine lucarne.", tir: true },
    { id: "coureur", nom: "Le Roi du mercato", gabarit: 2.5, v: 1.2, s: 1, f: 0.92, pouvoir: "Le transfert", texte: "Tu prends la place de l'adversaire, et tu files." },
    { id: "gorille", nom: "Le Gorille", gabarit: 2.5, v: 0.96, s: 1.05, f: 1.2, pouvoir: "Le séisme", texte: "Un coup au sol : l'adversaire et le ballon s'envolent." },
    { id: "ours", nom: "L'Ours", gabarit: 2.65, v: 0.9, s: 0.93, f: 1.1, pouvoir: "Le grizzli", texte: "L'Ours devient géant pendant 6 secondes." },
    { id: "durag", nom: "Le Dealer", gabarit: 2.5, v: 1.05, s: 1, f: 1, pouvoir: "Le bonneteau", texte: "Trois ballons partent, un seul est le vrai.", tir: true },
    // Les personnages à débloquer (objectifs dans ui.js).
    { id: "rat", nom: "Le Rat", gabarit: 2.35, v: 1.15, s: 1.08, f: 0.9, pouvoir: "Le sprint", texte: "Deux fois plus vite pendant 3 secondes, le ballon collé au pied." },
    { id: "controleur", nom: "Le Contrôleur", gabarit: 2.5, v: 0.95, s: 0.95, f: 1.05, pouvoir: "L'amende", texte: "L'adversaire reste figé 2 secondes et perd sa jauge." },
    { id: "troll", nom: "Le Troll", gabarit: 2.75, v: 0.88, s: 0.9, f: 1.22, pouvoir: "Les gros bras", texte: "Un bras de troll sort du sol et bouche ton but 4 secondes." },
    { id: "livreur", nom: "Le Livreur", gabarit: 2.5, v: 1.1, s: 1, f: 1, pouvoir: "La commande", texte: "Un colis tombe du ciel sur l'adversaire : sonné 2 secondes." },
    { id: "arbitre", nom: "L'Arbitre", gabarit: 2.5, v: 1, s: 1, f: 1.05, pouvoir: "Carton rouge", texte: "L'adversaire sort du terrain pendant 3 secondes." },
    { id: "dore", nom: "La Figurine d'or", gabarit: 2.5, v: 1.05, s: 1.05, f: 1.05, pouvoir: "Le trophée", texte: "Elle copie le pouvoir de l'adversaire." },
    { id: "pere-noel", nom: "Le Père Noël", gabarit: 2.55, v: 0.94, s: 0.96, f: 1.1, pouvoir: "La neige", texte: "Il neige : l'adversaire glisse sur la glace 5 secondes." },
  ];
  const PAR_ID = Object.fromEntries(FIGURINES.map((f) => [f.id, f]));

  const signe = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const hasard = (a, b) => a + Math.random() * (b - a);

  function creerJoueur(id, cote, reglage, modele) {
    const f = PAR_ID[id];
    const hautCorps = (reglage.cou - modele.bas) * reglage.corps;
    const hautVisible = hautCorps + 2 * reglage.hr * reglage.tete;
    const taille = f.gabarit / hautVisible;
    return {
      id, f, cote, reglage, modele, taille0: taille,
      cou: hautCorps * taille, rt: reglage.hr * reglage.tete * taille * 0.95,
      x: cote > 0 ? 4.6 : T.L - 4.6, y: 0, vx: 0, vy: 0, sol: true,
      entree: { g: false, d: false, saut: false, frappe: false, pouvoir: false }, avant: {},
      frappeT: 0, frappeTouche: false, jauge: 0, arme: 0, sonne: 0, chatSurTete: 0, attire: 0, cibleAttire: 0,
      vitesseT: 0, sprintT: 0, amende: 0, exclu: 0, glaceT: 0, armeId: null, grandT: 0, echelle: 1, recul: 0, seisme: false,
      flash: 0, ecraseT: 0, marche: 0, angle: cote > 0 ? 0.75 : -0.75, joie: 0, tristesse: 0, bulle: null, traine: [],
      ia: null, buts: 0,
    };
  }

  // Les cercles du corps : la grosse tête et le buste.
  function cercles(p) {
    const e = p.echelle;
    return [
      { x: p.x, y: p.y + (p.cou + p.rt) * e, r: p.rt * e, tete: true },
      { x: p.x, y: p.y + p.cou * 0.5 * e, r: Math.max(0.3, p.cou * 0.5) * e, tete: false },
    ];
  }
  function pied(p) {
    const ph = 1 - p.frappeT / R.dureeFrappe;
    if (p.frappeT <= 0 || ph < 0.08 || ph > 0.75) return null;
    const a = Math.sin(Math.min(1, ph / 0.55) * Math.PI * 0.5), e = p.echelle;
    return { x: p.x + p.cote * (0.2 + 0.6 * a) * e, y: p.y + (0.25 + 0.55 * a) * e, r: 0.42 * e };
  }

  function nouveauBallon(x, y, vx, vy) {
    return { x, y, vx, vy, r: R.rayonBallon, rot: 0, mode: null, leurre: false, vie: 0, traine: [], dernier: null, coince: 0, libre: 0 };
  }

  function creerMatch(idA, idB, outils, options = {}) {
    const m = {
      t: 0, temps: options.duree ?? R.duree, etat: "depart", etatT: 1.6, butEnOr: false, fini: false,
      joueurs: [creerJoueur(idA, 1, outils.reglages[idA], outils.modeles[idA]), creerJoueur(idB, -1, outils.reglages[idB], outils.modeles[idB])],
      ballons: [], tour: null, valise: null, chatVol: null, fee: null, colis: null, neige: 0, anneaux: [], particules: [], textes: [], secousse: 0,
      evenements: [], // pour le son et l'écran : { type, ... }
      dernierBut: null,
    };
    m.ballons.push(nouveauBallon(T.L / 2, 5.5, 0, 0));
    return m;
  }

  function engagement(m, vers) {
    const [a, b] = m.joueurs;
    for (const p of m.joueurs) {
      p.x = p.cote > 0 ? 4.6 : T.L - 4.6; p.y = 0; p.vx = p.vy = 0; p.sol = true;
      p.frappeT = 0; p.sonne = 0; p.amende = 0; p.sprintT = 0; p.glaceT = 0; if (p.exclu > 0) p.exclu = 0; p.chatSurTete = 0; p.attire = 0; p.arme = 0; p.recul = 0; p.seisme = false; p.joie = p.tristesse = 0;
    }
    void a; void b;
    m.ballons = [nouveauBallon(T.L / 2, 5.2, (vers || 0) * 0.8, 0)];
    m.tour = null; m.valise = null; m.chatVol = null; m.fee = null; m.colis = null; m.neige = 0;
  }

  const evt = (m, type, d = {}) => m.evenements.push({ type, ...d });
  function poussiere(m, x, y, n, couleur, force = 3) {
    for (let i = 0; i < n; i++) m.particules.push({ x, y, vx: hasard(-force, force), vy: hasard(0.5, force * 1.2), vie: hasard(0.4, 0.9), t: 0, c: couleur, r: hasard(0.05, 0.13), g: -9 });
  }
  function texte(m, x, y, mot, couleur = "#fff") { m.textes.push({ x, y, mot, couleur, t: 0, vie: 1.3 }); }

  const adversaire = (m, p) => (m.joueurs[0] === p ? m.joueurs[1] : m.joueurs[0]);
  const butDe = (p) => (p.cote > 0 ? 0 : T.L); // le but que p défend
  const butVise = (p) => (p.cote > 0 ? T.L : 0);
  const vrai = (m) => m.ballons.find((b) => !b.leurre);

  // --- Les pouvoirs ------------------------------------------------------------------------------

  function pouvoir(m, p) {
    if (p.jauge < 1 || p.sonne > 0 || m.etat !== "jeu") return false;
    p.jauge = 0;
    p.flash = 1;
    const o = adversaire(m, p), b = vrai(m);
    evt(m, "pouvoir", { id: p.id });
    if (p.f.phrase) p.bulle = { mot: p.f.phrase, t: 0, vie: 2.2 };
    let id = p.id;
    // La Figurine d'or copie le pouvoir de l'adversaire (contre une autre Figurine d'or : un pouvoir au hasard).
    if (id === "dore") {
      id = o.id === "dore" ? FIGURINES[(Math.random() * 9) | 0].id : o.id;
      texte(m, p.x, p.cou * 2 + 1.8, "Copié", "#ffd23f");
      poussiere(m, p.x, p.cou + 0.5, 16, "#ffd23f", 3);
      evt(m, "copie");
    }
    if (PAR_ID[id].tir) {
      const tete = cercles(p)[0];
      const d = Math.min(Math.hypot(b.x - p.x, b.y - 0.6), Math.hypot(b.x - tete.x, b.y - tete.y));
      p.armeId = id;
      if (d < 2.9) tirSpecial(m, p, b); else p.arme = R.arme;
      return true;
    }
    switch (id) {
      case "gobelin":
        m.tour = { cote: p.cote, x: p.cote > 0 ? 0.62 : T.L - 0.62, t: 0, duree: 6, l: 1.05, h: 4.1 };
        evt(m, "tour");
        break;
      case "chat":
        m.chatVol = { de: p, vers: o, t: 0, duree: 0.65 };
        evt(m, "chat");
        break;
      case "parrain": {
        const cible = borne(butDe(o) + o.cote * 9, 2, T.L - 2);
        m.valise = { x: p.x, y: p.y + p.cou * 2, x0: p.x, y0: p.y + p.cou * 2, cible, t: 0, duree: 0.75, posee: false, pour: o, vie: 0 };
        evt(m, "valise");
        break;
      }
      case "coureur": {
        const x = p.x; p.x = o.x; o.x = x;
        p.vx = o.vx = 0;
        o.flash = 1; p.vitesseT = 3.2;
        poussiere(m, p.x, 1.2, 14, "#ffe14d", 4); poussiere(m, o.x, 1.2, 14, "#ffe14d", 4);
        texte(m, p.x, p.cou * 2 + 1.8, "Transfert", "#ffe14d");
        evt(m, "transfert");
        break;
      }
      case "gorille":
        if (p.sol) { p.vy = 13.5; p.sol = false; } else p.vy = -22;
        p.seisme = true;
        evt(m, "saut");
        break;
      case "ours":
        p.grandT = 6;
        evt(m, "grizzli");
        break;
      case "rat":
        p.sprintT = 3; p.vitesseT = 3;
        poussiere(m, p.x, 0.3, 12, "#d8d4cc", 3);
        evt(m, "sprint");
        break;
      case "controleur":
        o.sonne = 2; o.amende = 2; o.jauge = 0; o.flash = 1;
        texte(m, o.x, o.cou * 2 + 1.8, "Amende", "#ffffff");
        evt(m, "amende");
        break;
      case "troll":
        m.tour = { cote: p.cote, x: p.cote > 0 ? 0.55 : T.L - 0.55, t: 0, duree: 4, l: 1.2, h: T.BUT + 0.35, troll: true };
        evt(m, "grosbras");
        break;
      case "livreur":
        m.colis = { x: o.x, y: 11, vy: 0, pour: o, t: 0, pose: 0 };
        evt(m, "colis");
        break;
      case "arbitre":
        poussiere(m, o.x, o.cou, 20, "#ff3b3b", 4);
        texte(m, o.x, o.cou * 2 + 1.8, "Carton rouge", "#ff4a4a");
        o.exclu = 3; o.yAvant = o.y; o.y = -40; o.vx = o.vy = 0; o.frappeT = 0; o.arme = 0;
        evt(m, "carton");
        break;
      case "pere-noel":
        o.glaceT = 5; m.neige = 5;
        evt(m, "neige");
        break;
    }
    return true;
  }

  function tirSpecial(m, p, b) {
    p.arme = 0;
    const vise = butVise(p), id = p.armeId || p.id;
    if (id === "nain") {
      b.mode = "galerie"; b.vx = p.cote * 13; b.vy = 0; b.y = -0.6; b.cible = vise - p.cote * 1.8; b.auteur = p;
      poussiere(m, b.x, 0.1, 18, "#7a5a3a", 3.5);
      evt(m, "galerie");
    } else if (id === "randonneur") {
      const p2 = { x: vise + p.cote * 0.15, y: T.BUT - 0.55 };
      const p0 = { x: b.x, y: Math.max(b.y, 0.4) };
      const d = Math.abs(p2.x - p0.x);
      b.mode = "fee"; b.t = 0; b.p0 = p0; b.p2 = p2; b.p1 = { x: (p0.x + p2.x) / 2, y: Math.max(p0.y, p2.y) + 1.6 + d * 0.18 }; b.duree = borne(d / 17, 0.45, 1.05); b.auteur = p;
      m.fee = { x: b.x - p.cote * 0.5, y: b.y + 0.7, t: 0, cote: p.cote };
      evt(m, "fee");
    } else if (id === "durag") {
      const v = [[17.5, 5.5], [13, 11.5], [20, 2.4]].sort(() => Math.random() - 0.5);
      b.vx = p.cote * v[0][0]; b.vy = v[0][1]; b.mode = null;
      for (let i = 1; i < 3; i++) {
        const l = nouveauBallon(b.x, b.y, p.cote * v[i][0], v[i][1]);
        l.leurre = true; l.vie = 2.4;
        m.ballons.push(l);
      }
      poussiere(m, b.x, b.y, 10, "#ffffff", 3);
      evt(m, "bonneteau");
    }
  }

  // --- Le ballon touche un joueur ------------------------------------------------------------

  function toucher(m, p, b, comment) {
    if (b.leurre) { b.vie = 0; return; }
    b.dernier = p; b.dernierType = comment;
    if (p.arme > 0) tirSpecial(m, p, b);
  }

  function rebondCercle(m, p, b, c, e) {
    const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy), min = b.r + c.r;
    if (d >= min || d === 0) return false;
    const nx = dx / d, ny = dy / d;
    b.x = c.x + nx * min; b.y = c.y + ny * min;
    // Un joueur qui recule vers son but ne pousse presque pas le ballon (sinon trop de buts contre son camp).
    const recule = !c.tete && p.vx * p.cote < 0;
    const vpx = recule ? p.vx * (p.sol ? 0.3 : 0) : p.vx, vpy = p.vy;
    const rx = b.vx - vpx, ry = b.vy - vpy, vn = rx * nx + ry * ny;
    if (vn < 0) {
      b.vx = vpx + rx - (1 + e) * vn * nx;
      b.vy = vpy + ry - (1 + e) * vn * ny;
      if (c.tete && ny > 0.3) b.vy = Math.max(b.vy, 4.5); // une tête relance toujours un peu vers le haut
      if (-vn > 2 && m.t - (p.dernierGain || 0) > 0.4) {
        p.dernierGain = m.t;
        p.jauge = Math.min(1, p.jauge + (c.tete ? R.jaugeParTete : 0.01));
        evt(m, c.tete ? "tete" : "corps", { force: -vn });
      }
      toucher(m, p, b, c.tete ? "tete" : "corps");
    }
    return true;
  }

  function frapper(m, p, b) {
    const fort = R.frappe * p.f.f * (p.grandT > 0 ? 1.15 : 1) * (p.ia ? p.ia.frappe : 1);
    const bas = b.y - p.y < 1.0;
    b.vx = p.cote * fort * hasard(0.92, 1.04) + p.vx * 0.3;
    b.vy = bas ? hasard(6.5, 8.5) : hasard(2.5, 4.5);
    if (!p.sol) b.vy -= 1.5;
    p.frappeTouche = true; p.sprintT = 0;
    if (m.t - (p.dernierGain || 0) > 0.3) { p.dernierGain = m.t; p.jauge = Math.min(1, p.jauge + R.jaugeParFrappe); }
    evt(m, "frappe", { x: b.x });
    poussiere(m, b.x, b.y, 6, "#ffffff", 2.5);
    toucher(m, p, b, "frappe");
  }

  // --- Un pas de simulation --------------------------------------------------------------------

  function pasJoueur(m, p, dt) {
    const e = p.entree, av = p.avant;
    const o = adversaire(m, p);
    p.flash = Math.max(0, p.flash - dt * 3);
    p.ecraseT = Math.max(0, p.ecraseT - dt);
    p.vitesseT = Math.max(0, p.vitesseT - dt);
    p.arme = Math.max(0, p.arme - dt);
    p.chatSurTete = Math.max(0, p.chatSurTete - dt);
    p.sprintT = Math.max(0, p.sprintT - dt); p.amende = Math.max(0, p.amende - dt); p.glaceT = Math.max(0, p.glaceT - dt);
    // Carton rouge : hors du terrain, puis il revient devant son but.
    if (p.exclu > 0) {
      p.exclu -= dt; p.avant = { ...p.entree };
      if (p.exclu <= 0) { p.exclu = 0; p.x = p.cote > 0 ? 3 : T.L - 3; p.y = 0; p.vy = 0; p.sol = true; poussiere(m, p.x, 1, 18, "#ffffff", 3); evt(m, "retour"); }
      return;
    }
    if (p.bulle) { p.bulle.t += dt; if (p.bulle.t > p.bulle.vie) p.bulle = null; }
    if (p.grandT > 0) p.grandT -= dt;
    p.echelle += ((p.grandT > 0 ? 1.6 : 1) - p.echelle) * Math.min(1, dt * 8);
    if (m.etat === "jeu") p.jauge = Math.min(1, p.jauge + dt * R.jaugeParSeconde);

    let dir = (e.d ? 1 : 0) - (e.g ? 1 : 0);
    let peutAgir = m.etat === "jeu";
    if (p.sonne > 0) { p.sonne -= dt; dir = 0; peutAgir = false; }
    if (p.attire > 0) {
      p.attire -= dt; peutAgir = false;
      const v = m.valise;
      dir = Math.abs(p.cibleAttire - p.x) > 0.3 ? signe(p.cibleAttire - p.x) : 0;
      if (v && v.posee && dir === 0) { v.ramasse = true; p.attire = Math.min(p.attire, 0.6); }
      if (p.attire <= 0 && m.valise) { poussiere(m, m.valise.x, 0.5, 20, "#7bd389", 3); m.valise = null; evt(m, "billets"); }
    }
    if (m.etat !== "jeu" && m.etat !== "but") dir = 0;
    if (m.etat === "but") dir = 0;

    const vit = R.vitesse * p.f.v * (p.sprintT > 0 ? 2 : p.vitesseT > 0 ? 1.5 : 1) * (p.glaceT > 0 ? 0.9 : 1) * (p.grandT > 0 ? 0.85 : 1) * (p.ia ? p.ia.vitesse : 1);
    const cible = dir * vit + p.recul;
    p.recul *= Math.pow(0.02, dt);
    p.vx += (cible - p.vx) * Math.min(1, dt * (p.glaceT > 0 && p.sol ? 1.4 : p.sol ? 22 : 9));
    if (peutAgir && e.saut && !av.saut && p.sol) { p.vy = R.saut * p.f.s * (p.grandT > 0 ? 0.92 : 1); p.sol = false; p.ecraseT = -0.15; evt(m, "saut"); }
    if (peutAgir && e.frappe && !av.frappe && p.frappeT <= 0) { p.frappeT = R.dureeFrappe; p.frappeTouche = false; evt(m, "elan"); }
    if (peutAgir && e.pouvoir && !av.pouvoir) pouvoir(m, p);
    p.avant = { ...e };
    p.frappeT = Math.max(0, p.frappeT - dt);

    p.vy += R.gravite * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.y <= 0) {
      if (!p.sol && p.vy < -6) { p.ecraseT = 0.16; evt(m, "atterrit"); }
      p.y = 0; p.vy = 0; p.sol = true;
      if (p.seisme) seisme(m, p);
    } else if (p.y > 0.02) p.sol = false;
    const marge = 0.5 * p.echelle;
    p.x = borne(p.x, marge, T.L - marge);
    if (p.sol && Math.abs(p.vx) > 0.4) p.marche += Math.abs(p.vx) * dt * 2.3;
    if (p.vitesseT > 0) { p.traine.unshift({ x: p.x, y: p.y }); p.traine.length = Math.min(p.traine.length, 6); } else p.traine.length = 0;
    void o;
  }

  function seisme(m, p) {
    p.seisme = false;
    m.secousse = 0.5;
    m.anneaux.push({ x: p.x, t: 0 });
    poussiere(m, p.x, 0.1, 30, "#c9a46a", 6);
    evt(m, "seisme");
    const o = adversaire(m, p);
    if (Math.abs(o.x - p.x) < 10 && o.y < 1) { o.vy = 9; o.sol = false; o.recul = signe(o.x - p.x || o.cote * -1) * 9; o.sonne = 1.5; }
    for (const b of m.ballons) if (b.y < 3 && Math.abs(b.x - p.x) < 10 && !b.mode) { b.vy = 10.5; b.vx += p.cote * 4.5; }
  }

  function separer(m) {
    const [a, b] = m.joueurs;
    if (a.exclu > 0 || b.exclu > 0) return;
    for (const ca of cercles(a)) for (const cb of cercles(b)) {
      const dx = cb.x - ca.x, dy = cb.y - ca.y, d = Math.hypot(dx, dy) || 0.001, min = ca.r + cb.r;
      if (d >= min) continue;
      const nx = dx / d, ny = dy / d, k = (min - d) / 2;
      a.x -= nx * k; b.x += nx * k;
      if (ny > 0.55 && b.vy <= 0) { b.y += ny * k * 2; b.vy = 0; b.sol = true; } // b tient sur la tête de a
      else if (ny < -0.55 && a.vy <= 0) { a.y -= ny * k * 2; a.vy = 0; a.sol = true; }
    }
  }

  function pasBallon(m, b, dt) {
    if (b.leurre) { b.vie -= dt; if (b.vie <= 0) return false; }
    b.traine.unshift({ x: b.x, y: b.y }); b.traine.length = Math.min(b.traine.length, b.mode === "fee" ? 14 : 5);
    if (b.mode === "galerie") {
      b.x += b.vx * dt;
      if (Math.random() < 0.5) poussiere(m, b.x, 0.05, 1, "#7a5a3a", 1.5);
      if ((b.cible - b.x) * signe(b.vx) <= 0) {
        b.mode = null; b.y = 0.45; b.vx = signe(b.vx) * 7.5; b.vy = 7;
        poussiere(m, b.x, 0.2, 24, "#7a5a3a", 4.5);
        evt(m, "surgit");
      }
      return true;
    }
    if (b.mode === "fee") {
      b.t += dt / b.duree;
      const t = Math.min(1, b.t), u = 1 - t;
      const nx = u * u * b.p0.x + 2 * u * t * b.p1.x + t * t * b.p2.x, ny = u * u * b.p0.y + 2 * u * t * b.p1.y + t * t * b.p2.y;
      b.vx = (nx - b.x) / dt; b.vy = (ny - b.y) / dt; b.x = nx; b.y = ny;
      b.rot += 0.5;
      const o = adversaire(m, b.auteur);
      const tete = cercles(o)[0];
      if (o.exclu <= 0 && Math.hypot(b.x - tete.x, b.y - tete.y) < b.r + tete.r) { b.mode = null; rebondCercle(m, o, b, tete, R.rebondTete); return true; }
      if (t >= 1) { b.mode = null; b.vx = signe(b.p2.x - b.p0.x) * 11; b.vy = -2; }
      return true;
    }
    b.vy += R.graviteBallon * dt;
    b.vx *= Math.pow(0.985, dt * 60 * 0.1);
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.rot += (b.vx * dt) / b.r;
    // Sol, plafond, murs du fond des cages.
    if (b.y < b.r) {
      b.y = b.r;
      if (b.vy < 0) { if (b.vy < -3) evt(m, "rebond", { force: -b.vy }); b.vy = -b.vy * R.rebondSol; if (b.vy < 1.4) b.vy = 0; b.vx *= 0.93; }
      if (b.vy === 0) b.vx *= Math.pow(0.35, dt);
    }
    if (b.y > T.PLAFOND - b.r) { b.y = T.PLAFOND - b.r; b.vy = -Math.abs(b.vy) * 0.8; }
    if (b.x < -T.PROF + b.r) { b.x = -T.PROF + b.r; b.vx = Math.abs(b.vx) * 0.5; }
    if (b.x > T.L + T.PROF - b.r) { b.x = T.L + T.PROF - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
    // Le toit des cages et la barre.
    for (const [a, c] of [[-T.PROF, 0], [T.L, T.L + T.PROF]]) {
      const px = borne(b.x, a, c), py = T.BUT, dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy), min = b.r + 0.07;
      if (d < min && d > 0) {
        const nx = dx / d, ny = dy / d;
        b.x = px + nx * min; b.y = py + ny * min;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; if (-vn > 3) evt(m, "barre"); }
        if (ny > 0.6) b.vx += (a < 0 ? 1 : -1) * 9 * dt; // le toit penche vers le terrain
      }
    }
    // La tour du Roi gobelin.
    const tr = m.tour;
    if (tr && tr.t > 0.3) {
      const h = tr.h * Math.min(1, tr.t / 0.4), x0 = tr.x - tr.l / 2, x1 = tr.x + tr.l / 2;
      const px = borne(b.x, x0, x1), py = borne(b.y, 0, h), dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
      if (d < b.r) {
        const nx = d ? dx / d : signe(b.x - tr.x) || 1, ny = d ? dy / d : 0;
        b.x = px + nx * b.r; b.y = py + ny * b.r;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { b.vx -= 1.7 * vn * nx; b.vy -= 1.7 * vn * ny; evt(m, "pierre"); poussiere(m, b.x, b.y, 5, "#9aa0b4", 2); }
      }
    }
    // Le sprint du Rat : le ballon reste collé à son pied tant qu'il est plus près que l'adversaire.
    for (const p of m.joueurs) if (p.sprintT > 0 && !b.leurre && m.etat === "jeu") {
      const o = adversaire(m, p), x = p.x + p.cote * 0.75 * p.echelle;
      if (Math.abs(b.x - x) < 1.3 && b.y < 1.4 && Math.abs(b.x - p.x) < Math.abs(b.x - o.x)) {
        const k = Math.min(1, dt * 16);
        b.x += (x - b.x) * k; b.y += (b.r - b.y) * k; b.vx = p.vx; b.vy = 0;
      }
    }
    // Les joueurs : tête, buste, pied.
    let touches = 0;
    b.libre = Math.max(0, b.libre - dt);
    for (const p of m.joueurs) {
      if (p.exclu > 0 || b.libre > 0) continue;
      const pd = pied(p);
      if (pd && !p.frappeTouche && Math.hypot(b.x - pd.x, b.y - pd.y) < b.r + pd.r) { if (b.leurre) b.vie = 0; else frapper(m, p, b); continue; }
      let touche = false;
      for (const c of cercles(p)) if (rebondCercle(m, p, b, c, c.tete ? R.rebondTete : R.rebondCorps)) touche = true;
      if (touche) touches++;
    }
    // Coincé entre les deux joueurs : il ne reste jamais là, il saute par-dessus les têtes (comme sur le site).
    const [ja, jb] = m.joueurs;
    if (touches === 2 && !b.leurre && (b.x - ja.x) * (b.x - jb.x) <= 0) b.coince += dt; else b.coince = Math.max(0, b.coince - dt * 2);
    if (b.coince > 0.15) {
      b.coince = 0; b.libre = 0.3; b.y += 0.15; b.vy = hasard(10.5, 11.5); b.vx = hasard(-1.5, 1.5); b.dernier = null;
      for (const p of m.joueurs) p.recul = (signe(p.x - b.x) || -p.cote) * 6;
      evt(m, "rebond", { force: 6 });
    }
    const v = Math.hypot(b.vx, b.vy);
    if (v > R.vitesseMaxBallon) { b.vx *= R.vitesseMaxBallon / v; b.vy *= R.vitesseMaxBallon / v; }
    // But ?
    if (b.y < T.BUT - 0.05) {
      if (b.x + b.r < 0) return but(m, b, m.joueurs.find((p) => p.cote < 0));
      if (b.x - b.r > T.L) return but(m, b, m.joueurs.find((p) => p.cote > 0));
    }
    return true;
  }

  function but(m, b, buteur) {
    if (b.leurre) { poussiere(m, b.x, b.y, 12, "#ffffff", 2); texte(m, b.x, b.y + 1, "Raté"); evt(m, "pschitt"); return false; }
    if (m.etat !== "jeu") return true;
    buteur.buts++;
    m.etat = "but"; m.etatT = R.pauseBut;
    m.dernierBut = buteur;
    buteur.joie = 1; adversaire(m, buteur).tristesse = 1;
    for (let i = 0; i < 40; i++) m.particules.push({ x: b.x, y: b.y, vx: hasard(-6, 6), vy: hasard(2, 9), vie: hasard(0.8, 1.6), t: 0, c: ["#ffd23f", "#ff5fa2", "#1fb5a8", "#ffffff"][i % 4], r: hasard(0.07, 0.14), g: -10, confetti: true });
    evt(m, "but", { cote: buteur.cote, csc: b.dernier && b.dernier !== buteur ? b.dernierType : null, tete: b.dernier === buteur && b.dernierType === "tete" });
    m.ballons = m.ballons.filter((x) => !x.leurre);
    return true;
  }

  function pas(m, dt) {
    m.t += dt;
    m.secousse = Math.max(0, m.secousse - dt);
    if (m.etat === "depart") {
      m.etatT -= dt;
      if (m.etatT <= 0) { m.etat = "jeu"; evt(m, "sifflet"); }
    } else if (m.etat === "jeu") {
      m.temps -= dt;
      if (m.temps <= 0 && !m.butEnOr) {
        m.temps = 0;
        const [a, b] = m.joueurs;
        if (a.buts === b.buts) { m.butEnOr = true; evt(m, "butEnOr"); texte(m, T.L / 2, 6.5, "But en or", "#ffd23f"); }
        else { m.etat = "fin"; m.fini = true; evt(m, "finMatch"); }
      }
    } else if (m.etat === "but") {
      m.etatT -= dt;
      if (m.etatT <= 0) {
        if (m.butEnOr) { m.etat = "fin"; m.fini = true; evt(m, "finMatch"); }
        else { engagement(m, -m.dernierBut.cote); m.etat = "depart"; m.etatT = 1.1; }
      }
    }
    for (const p of m.joueurs) {
      if (p.ia && m.etat !== "fin") p.ia.penser(m, p, dt);
      pasJoueur(m, p, dt);
    }
    separer(m);
    if (m.etat === "jeu" || m.etat === "but") m.ballons = m.ballons.filter((b) => pasBallon(m, b, dt) !== false);
    if (!m.ballons.some((b) => !b.leurre)) m.ballons.push(nouveauBallon(T.L / 2, 5.2, 0, 0));
    // Effets des pouvoirs.
    if (m.tour) { m.tour.t += dt; if (m.tour.t > m.tour.duree) m.tour = null; }
    if (m.chatVol) {
      const c = m.chatVol; c.t += dt;
      if (c.t >= c.duree) { c.vers.sonne = 3; c.vers.chatSurTete = 3; m.chatVol = null; evt(m, "miaou"); }
    }
    if (m.valise && !m.valise.posee) {
      const v = m.valise; v.t += dt;
      const t = Math.min(1, v.t / v.duree);
      v.x = v.x0 + (v.cible - v.x0) * t; v.y = v.y0 * (1 - t) + 0.35 * t + Math.sin(t * Math.PI) * 3;
      if (t >= 1) { v.posee = true; v.pour.attire = 3.4; v.pour.cibleAttire = v.cible; poussiere(m, v.x, 0.3, 10, "#7bd389", 2.5); evt(m, "pose"); }
    }
    if (m.fee) { m.fee.t += dt; if (m.fee.t > 0.6) m.fee = null; }
    m.neige = Math.max(0, m.neige - dt);
    if (m.colis) {
      const c = m.colis, o = c.pour; c.t += dt;
      if (c.pose > 0) { c.pose -= dt; if (c.pose <= 0) { poussiere(m, c.x, 0.3, 10, "#c8a06a", 2); m.colis = null; } }
      else {
        const h = cercles(o)[0];
        if (o.exclu <= 0 && c.y > h.y + h.r + 1.6) c.x += (o.x - c.x) * Math.min(1, dt * 10); // il suit l'adversaire, puis tombe droit
        c.vy -= 30 * dt; c.y += c.vy * dt;
        if (o.exclu <= 0 && Math.abs(c.x - o.x) < 0.9 && c.y - 0.4 < h.y + h.r && c.y > h.y - h.r) {
          o.sonne = 2; o.ecraseT = 0.16; o.flash = 1; m.secousse = 0.25;
          poussiere(m, c.x, h.y + h.r, 16, "#c8a06a", 3.5); texte(m, o.x, o.cou * 2 + 1.8, "Livré", "#ffd23f");
          c.y = h.y + h.r + 0.4; c.vy = 6; c.x += o.cote * 0.6; c.touche = true; evt(m, "livre");
        }
        if (c.y < 0.4) { c.y = 0.4; c.vy = 0; c.pose = 0.8; }
      }
    }
    for (const a of m.anneaux) a.t += dt;
    m.anneaux = m.anneaux.filter((a) => a.t < 0.8);
    for (const q of m.particules) { q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y < 0.03 && !q.confetti) { q.y = 0.03; q.vy *= -0.3; q.vx *= 0.6; } }
    m.particules = m.particules.filter((q) => q.t < q.vie);
    for (const x of m.textes) x.t += dt;
    m.textes = m.textes.filter((x) => x.t < x.vie);
    for (const p of m.joueurs) { p.joie = Math.max(0, p.joie - dt * 0.3); p.tristesse = Math.max(0, p.tristesse - dt * 0.3); }
  }

  // --- L'ordinateur ------------------------------------------------------------------------------
  // niveau de 0 (débutant) à 1 (redoutable) : temps de réaction, précision, envie de sauter et de frapper.
  function creerIA(niveau) {
    const ia = {
      niveau, attente: 0, cible: null, pouvoirDans: hasard(0.8, 2.5), choix: null, vitesse: 0.72 + 0.3 * niveau, frappe: 0.82 + 0.22 * niveau,
      penser(m, p, dt) {
        const e = p.entree;
        ia.attente -= dt;
        if (ia.attente > 0) return;
        ia.attente = 0.3 - 0.2 * niveau + hasard(0, 0.05);
        e.saut = e.frappe = e.pouvoir = false;
        if (m.etat !== "jeu") { e.g = e.d = false; return; }
        // Un débutant a des absences : il reste planté un instant.
        if (Math.random() < (1 - niveau) * 0.22) { e.g = e.d = false; ia.attente = 0.35; return; }
        const s = p.cote, mien = butDe(p), o = adversaire(m, p);
        // Avec le bonneteau, il devine un des trois ballons.
        if (!ia.choix || !m.ballons.includes(ia.choix)) ia.choix = m.ballons[(Math.random() * m.ballons.length) | 0];
        const b = ia.choix.mode === "galerie" ? { x: ia.choix.cible, y: 0.5, vx: 0, vy: 0 } : ia.choix;
        const erreur = (1 - niveau) * 0.9;
        const px = b.x + b.vx * (0.18 + 0.1 * niveau) + hasard(-erreur, erreur);
        const derriere = (b.x - p.x) * s < -0.3;
        let cible;
        let attendre = false;
        if (derriere) {
          cible = b.x - s * 1.3;
          // Pour revenir derrière le ballon sans le pousser dans son propre but, il saute par-dessus ; au sol, il attend.
          if (b.y < 1.8 && Math.abs(b.x - p.x) < 2.6) {
            if (p.sol) { attendre = true; if (Math.random() < 0.35 + 0.6 * niveau) e.saut = true; }
          }
        }
        else if ((b.x - mien) * s < T.L * 0.58 || Math.abs(b.x - p.x) < 4) cible = px - s * (0.55 + (1 - niveau) * 0.3);
        else cible = mien + s * (3 + 2 * niveau) * 0.7 + (px - s * 3) * 0.3;
        // Sur un tir qui arrive, il recule entre le ballon et son but.
        if (b.vx * s < -6 && (b.x - mien) * s < 8 && (p.x - mien) * s > 2.6) cible = mien + s * 2.4;
        cible = borne(cible, 0.6, T.L - 0.6);
        const versO = o.x - p.x; // l'adversaire barre le chemin : il saute par-dessus
        if (p.sol && !attendre && Math.abs(versO) < 1.8 && signe(versO) === signe(cible - p.x) && Math.abs(cible - p.x) > Math.abs(versO) && Math.random() < 0.5 + 0.4 * niveau) e.saut = true;
        e.d = !attendre && cible - p.x > 0.25; e.g = !attendre && cible - p.x < -0.25;
        const dx = (b.x - p.x) * s;
        if (dx > -0.2 && dx < 1.8 && b.y < 1.7 && Math.random() < 0.45 + 0.5 * niveau) e.frappe = true;
        const haut = b.y > (p.cou + p.rt) * p.echelle + 0.4 && b.y < 5;
        if (haut && Math.abs(b.x - p.x) < 1.8 && Math.random() < 0.25 + 0.4 * niveau) e.saut = true;
        if (b.vx * s < -5 && b.y > 2 && b.y < 4.2 && Math.abs(b.x - p.x) < 2.6 && Math.random() < 0.3 + 0.5 * niveau) e.saut = true;
        // Les pouvoirs, quand la jauge est pleine et le moment bon.
        if (p.jauge >= 1) {
          ia.pouvoirDans -= 0.2;
          const proche = Math.hypot(b.x - p.x, b.y - 1) < 2.6 && dx > -0.3;
          const danger = b.vx * s < -3 && (b.x - mien) * s < 9;
          const ok = p.f.tir ? proche : p.id === "gobelin" ? danger : p.id === "ours" ? (b.x - mien) * s < 9 : p.id === "coureur" ? (o.x - butDe(o)) * o.cote > 4 : p.id === "troll" ? danger : p.id === "rat" ? proche : true;
          if (ia.pouvoirDans <= 0 && ok) { e.pouvoir = true; ia.pouvoirDans = hasard(0.8, 2.5) * (1.4 - niveau); }
        }
      },
    };
    return ia;
  }

  window.Jeu = { R, FIGURINES, PAR_ID, creerMatch, pas, cercles, pied, creerIA, butDe, adversaire, engagement };
})();

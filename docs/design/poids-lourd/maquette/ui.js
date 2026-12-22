// La boucle, les écrans, les commandes. Les règles sont dans regles.js, le dessin dans scene.js.
"use strict";
(function () {
  const R = window.Regles, Son = window.Son, $ = (i) => document.getElementById(i), jeu = $("jeu"), CLE = "poids-lourd:";
  const calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(CLE + k)) ?? d; } catch { return d; } };
  const garder = (k, v) => { try { localStorage.setItem(CLE + k, JSON.stringify(v)); } catch { /* rien */ } };
  const img = (id, classe = "tete") => `<img class="${classe}" src="${window.MODELES[id].portrait}" alt="${R.FICHES[id].nom}">`;
  const sc = window.Scene.creer($("gl"));
  if (!sc) { $("chargement").innerHTML = "<p>Ce navigateur ne sait pas dessiner le ring (WebGL 2).</p>"; return; }
  sc.S.calme = calme;

  const E = { ecran: "accueil", moi: R.FICHES[lire("moi", "gorille")] ? lire("moi", "gorille") : "gorille", nb: lire("nb", 8), m: null, vitesse: 1, intro: 0, gel: 0, finT: 0, pause: false, objet: "banane", recharge: 0, vise: null, vus: lire("vus", {}), ceintures: {}, attenteDemo: 0 };
  const clavier = { x: 0, z: 0, t: {} }, doigt = { x: 0, z: 0, frappe: false, saisir: false, id: null };

  // --- Écrans ---
  function aller(e) { E.ecran = e; jeu.dataset.ecran = e; jeu.classList.remove("public"); $("indice").hidden = true; if (e !== "match") $("annonce").innerHTML = ""; }
  const neuf = (joueur, nb) => {
    const autres = R.IDS.filter((i) => i !== joueur).sort(() => Math.random() - 0.5).slice(0, nb);
    E.m = R.creer({ ids: joueur ? [joueur, ...autres] : R.IDS.slice().sort(() => Math.random() - 0.5), joueur, niveau: joueur ? 0.45 : 0.6 });
    sc.nouveau(); E.vitesse = 1; E.finT = 0; E.gel = 0; E.stats = { sortis: 0 };
  };
  function accueil() {
    aller("accueil"); neuf(null); E.intro = 0; Son.musique("poids-lourd");
    const F = R.FICHES[E.moi], a = $("a-moi"); a.querySelector("img").src = window.MODELES[E.moi].portrait; a.querySelector("b").textContent = F.nom; a.querySelector("small").textContent = F.kg + " kg";
  }
  function choix() { aller("choix"); neuf(E.moi, 0); E.m.lutteurs[0].x = 0; E.m.lutteurs[0].z = 0; E.m.lutteurs[0].angle = 0; fiche(); }
  function fiche() {
    const F = R.FICHES[E.moi];
    $("c-nom").textContent = F.nom; $("c-kg").textContent = F.kg + " kg";
    $("c-force").style.setProperty("--v", Math.round((F.kg / 128) * 100) + "%");
    $("c-vitesse").style.setProperty("--v", Math.round(((R.vitesseMax({ kg: F.kg }) - 2.2) / 1.6) * 100) + "%");
    for (const b of $("c-grille").children) b.setAttribute("aria-pressed", b.dataset.id === E.moi);
    for (const b of $("c-nombre").children) b.setAttribute("aria-pressed", +b.dataset.n === E.nb);
  }
  function combat() {
    neuf(E.moi, E.nb); aller("match"); jeu.classList.remove("fini"); E.intro = 2.5; E.pause = false; E.recharge = 0; Son.musique("poids-lourd");
    $("rang").innerHTML = E.m.lutteurs.map((f) => `<div data-id="${f.id}" class="${f.id === E.moi ? "toi" : ""}" style="--c:${window.Scene.COULEURS[f.id]}">${img(f.id)}<span>${f.kg}</span></div>`).join("");
    $("fil").innerHTML = ""; annoncer(`${["", "", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf"][E.m.lutteurs.length]} sur le ring`, "", 1.5);
    doigt.x = doigt.z = 0; doigt.frappe = doigt.saisir = false; clavier.t = {};
  }
  let minAnnonce = 0;
  function annoncer(titre, reste = "", duree = 1.4) {
    const a = $("annonce"); a.innerHTML = `<div class="gros">${titre}</div>${reste}`; a.classList.remove("entre"); void a.offsetWidth; a.classList.add("entre");
    clearTimeout(minAnnonce); minAnnonce = setTimeout(() => { a.innerHTML = ""; }, duree * 1000);
  }
  function finir() {
    aller("fin");
    const m = E.m, v = m.vainqueur, moi = m.lutteurs.find((f) => f.id === E.moi), n = m.lutteurs.length;
    E.ceintures[v.id] = (E.ceintures[v.id] || 0) + 1;
    const gagne = v === moi, nom = v.F.nom;
    $("f-titre").textContent = gagne ? "Tu gagnes" : `${nom} gagne`;
    $("f-ordre").innerHTML = [v, ...m.ordre].map((f, i) => `<div class="${f === moi ? "toi" : ""}">${img(f.id)}${i + 1}</div>`).join("");
    $("f-stats").innerHTML = [[moi.place === 1 ? "1er" : moi.place + "e", "sur " + n], [moi.sortis, moi.sortis > 1 ? "sortis par toi" : "sorti par toi"], [moi.kg, "kilos à la fin"]].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join("");
    const c = E.ceintures[E.moi] || 0, combats = Object.values(E.ceintures).reduce((a, b) => a + b, 0);
    $("f-ceintures").textContent = combats > 1 ? `${c} ceinture${c > 1 ? "s" : ""} pour toi en ${combats} combats` : "";
    Son.effet(gagne ? "gagne" : "perdu");
  }

  // --- Ce qui se passe sur le ring : sons, étincelles, messages ---
  const flecheSvg = '<svg viewBox="0 0 24 24"><path d="M4 12h14M13 6l6 6-6 6"/></svg>';
  function filer(f, par) {
    const d = document.createElement("div");
    d.innerHTML = par ? `${img(par.id)}${flecheSvg}${img(f.id, "tete s")}` : img(f.id, "tete s") + "Dehors";
    $("fil").prepend(d); while ($("fil").children.length > 3) $("fil").lastChild.remove(); setTimeout(() => d.remove(), 2600);
  }
  let legendeT = 0;
  function legende(t) { const l = $("legende"); if (sc.S.t < legendeT) return; l.textContent = t; l.classList.remove("cache"); legendeT = sc.S.t + 1.7; }
  function traiter(e) {
    const m = E.m, moi = E.ecran === "match" ? m.lutteurs.find((f) => f.id === E.moi) : null;
    sc.evenement(e, moi && E.moi);
    if (!moi) {
      if (E.ecran === "accueil") { const l = { ruee: e.c > 0.5 && "Charge", prise: "Saisis", jet: "Jette-le dehors", alerte: "Le ring rétrécit", poulet: "Prends du poids", glisse: "Attention aux bananes", dehors: e.par && "Tu sors quelqu'un, tu grossis" }[e.type]; if (l) legende(l); }
      return;
    }
    switch (e.type) {
      case "choc": Son.effet(e.chaise ? "chaiseCoup" : "choc", { k: Math.min(1, e.force / 8) }); if ((e.a === moi || e.b === moi) && e.force > 4.5 && !calme) E.gel = 0.06; if (navigator.vibrate && e.b === moi) navigator.vibrate(30); break;
      case "boule": Son.effet("choc", { k: 0.35 }); break;
      case "ruee": Son.effet("ruee", { c: e.c }); break;
      case "prise": Son.effet("prise"); break;
      case "jet": Son.effet("jet"); break;
      case "tapis": Son.effet("tapis"); break;
      case "corde": Son.effet("corde"); if (!e.reste) annoncer("Côté ouvert", "", 1.1); break;
      case "cordesTouche": if (e.v > 2.5) Son.effet("cordes"); break;
      case "glisse": Son.effet("glisse"); break;
      case "chaise": Son.effet("chaise"); break;
      case "poulet": Son.effet("poulet"); break;
      case "lance": Son.effet("lance"); break;
      case "lutte": if (e.f === moi) Son.effet("lutte"); break;
      case "libere": Son.effet("libere"); break;
      case "tuile": Son.effet("tuile"); break;
      case "cordes": if (e.n) { Son.effet("gong"); annoncer(e.etape < 3 ? "Round " + (e.etape + 1) : "Final", "", 1.3); } break;
      case "alerte": Son.effet("alerte"); if (e.k < 3) annoncer("Au centre", "", 1.3); break;
      case "dehors": {
        Son.effet("dehors"); filer(e.f, e.par);
        const c = $("rang").querySelector(`[data-id=${e.f.id}]`); if (c) c.classList.add("sorti");
        if (e.par && e.gain) { const p = $("rang").querySelector(`[data-id=${e.par.id}]`); if (p) { p.classList.remove("plus"); void p.offsetWidth; p.classList.add("plus"); } }
        if (e.f === moi) { annoncer("Dehors", "", 1.6); if (!m.fini) setTimeout(() => { if (E.ecran === "match" && !E.m.fini && E.m === m) { jeu.classList.add("public"); E.recharge = 0.6; } }, 1500); }
        else if (e.par === moi) { if (e.gain) Son.effet("grossir"); annoncer("Dehors", e.gain ? `<b style="font-size:22px;color:var(--jaune);text-shadow:0 2px 6px #220b2a">+${e.gain} kg</b>` : "", 1.3); }
        break;
      }
      case "fini": Son.effet("fin"); E.finT = 0.0001; jeu.classList.remove("public"); jeu.classList.add("fini"); break;
    }
  }

  // --- Les gestes de la première partie, au moment où ils servent ---
  const estClavier = () => jeu.classList.contains("clavier");
  function indice(m, moi) {
    const i = $("indice");
    let t = "", urgent = false, cle = "";
    if (m.fini || E.intro > 0 || moi.etat === "dehors" || moi.etat === "chute") t = "";
    else if (moi.etat === "leve") { t = estClavier() ? "Débats-toi <kbd>Espace</kbd>" : "Débats-toi, tape vite"; urgent = true; }
    else if (moi.etat === "porte") { if ((E.vus.jeter || 0) < 3) { t = estClavier() ? "Vise le bord <kbd>Entrée</kbd>" : "Vise le bord, puis Jeter"; cle = "jeter"; } }
    else if (!E.vus.bouge) { t = estClavier() ? "<kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> Bouge" : "Glisse à gauche pour bouger"; if (Math.hypot(moi.vx, moi.vz) > 1.5) E.bougeT = (E.bougeT || 0) + 1; if (E.bougeT > 40) { E.vus.bouge = 1; garder("vus", E.vus); } }
    else if (!E.vus.charge) { t = estClavier() ? "Maintiens <kbd>Espace</kbd> puis lâche" : "Maintiens Charger, puis lâche"; }
    else if ((E.vus.saisir || 0) < 1 && m.lutteurs.some((o) => o !== moi && R.enJeu(o) && !o.par && Math.hypot(o.x - moi.x, o.z - moi.z) < moi.r + o.r + 0.6)) t = estClavier() ? "Tout près <kbd>Entrée</kbd> Saisir" : "Tout près : Saisir";
    if (i.dataset.t !== t) { i.dataset.t = t; i.innerHTML = t; i.hidden = !t; i.classList.toggle("urgent", urgent); if (cle) { E.vus[cle] = (E.vus[cle] || 0) + 1; garder("vus", E.vus); } }
  }
  const noter = (e, moi) => { if (e.type === "ruee" && e.f === moi && e.c > 0.35 && !E.vus.charge) { E.vus.charge = 1; garder("vus", E.vus); } if (e.type === "prise" && e.a === moi && !E.vus.saisir) { E.vus.saisir = 1; garder("vus", E.vus); } };

  let hudT = 0, etaitArme = false;
  function hud(m, moi) {
    const c = moi.etat === "arme" ? moi.c : 0;
    $("t-frappe").style.setProperty("--c", c * 100 + "%");
    if (c >= 1 && !etaitArme) { etaitArme = true; Son.effet("pret"); } else if (c < 1) etaitArme = false;
    if (sc.S.t < hudT) return;
    hudT = sc.S.t + 0.12;
    let lourd = null;
    for (const f of m.lutteurs) if (f.etat !== "dehors" && (!lourd || f.kg > lourd.kg)) lourd = f;
    for (const f of m.lutteurs) { const d = $("rang").querySelector(`[data-id=${f.id}]`); if (!d) continue; const s = d.querySelector("span"); if (s.textContent !== String(f.kg)) s.textContent = f.kg; d.classList.toggle("lourd", f === lourd); }
    const alerte = m.tuiles.some((t) => t.alerte && !t.tombe), pro = R.CHUTES.find((t) => t > m.t), z = $("retrecit");
    z.classList.toggle("vite", alerte); z.hidden = !alerte && !pro;
    z.querySelector("span").textContent = alerte ? "Le bord tombe" : pro ? Math.ceil(pro - m.t) + " s" : "";
    const porte = moi.etat === "porte"; $("t-saisir").classList.toggle("jeter", porte);
    const mot = porte ? "Jeter" : moi.etat === "leve" ? "Vite" : "Saisir"; if ($("t-saisir").lastElementChild.textContent !== mot) $("t-saisir").lastElementChild.textContent = mot;
    indice(m, moi);
  }

  // --- La caméra de chaque écran ---
  function camera(m) {
    const l = innerWidth, h = innerHeight, a = l / h, large = a > 1.15, bas = h < 500;
    if (E.ecran === "match" || E.ecran === "accueil") {
      if (E.finT && m.vainqueur) return { x: m.vainqueur.x, y: 0.6, z: m.vainqueur.z, lacet: 0, pente: 0.5, dist: large ? 10 : 13, haut: 0, bas: 0, gauche: E.ecran === "accueil" && large ? 0.3 : 0, vite: 2.6 };
      const w = [5.5, 4.35, 3.5, 3.2][m.anneaux ? (m.tuiles[(m.anneaux - 1) * 9].tombe ? m.anneaux : m.anneaux - 1) : 0], p = large ? 0.76 : 0.92;
      const haut = E.ecran === "accueil" ? (large ? 0.04 : 0.24) : large ? (bas ? 0.02 : 0.1) : 0.15, dessous = E.ecran === "accueil" ? (large ? 0.04 : 0.28) : large ? (jeu.classList.contains("public") && !bas ? 0.26 : 0.02) : 0.27;
      const moi = m.lutteurs.find((f) => f.id === E.moi && E.ecran === "match" && f.etat !== "dehors");
      if (E.intro > 1.1) return { x: 0, y: 0.8, z: 0, lacet: (E.intro - 2.5) * -0.35 - 0.25, pente: 0.24, dist: large ? 13 : 19, haut: 0, bas: 0, net: E.intro > 2.45 };
      return { x: moi ? moi.x * 0.12 : 0, y: 0, z: moi ? moi.z * 0.08 : 0, lacet: 0, pente: p, dist: sc.distance(w, p, haut, dessous) * (E.ecran === "accueil" && large ? 1.12 : 1), haut, bas: dessous, gauche: E.ecran === "accueil" && large ? 0.32 : 0, vite: 3.4 };
    }
    if (E.ecran === "choix") return { x: 0, y: 0.75, z: 0, lacet: 0, pente: 0.2, dist: large ? 6.2 : 8.6, haut: 0, bas: large ? 0 : 0.36, gauche: large ? 0.3 : 0, vite: 5 };
    const v = m.vainqueur, C = Math.sin(sc.S.t * 0.25) * 0.35;
    const H = sc.hauteur(v.id) * v.gros; // la figurine et sa ceinture entières, quelle que soit sa taille
    return { x: v.x, y: H * 0.72, z: v.z, lacet: calme ? 0 : C, pente: 0.17, dist: (H + 1.1) * (large ? 3.1 : 4.3), haut: large ? 0.06 : 0.1, bas: large ? 0 : 0.34, gauche: large ? 0.3 : 0, vite: 2.4 };
  }

  // --- La boucle ---
  let avant = 0, reste = 0, moyenne = 16, mesures = 0, confT = 0;
  function image(t) {
    requestAnimationFrame(image);
    const brut = Math.min(0.1, (t - avant) / 1000 || 0.016); avant = t;
    pas(brut);
    // Un téléphone lent dessine un peu moins fin plutôt que de saccader.
    if (brut < 0.09) { moyenne += (brut * 1000 - moyenne) * 0.03; if (++mesures > 90 && moyenne > 23 && (sc.S.net ?? 2) > 1) { sc.S.net = (sc.S.net ?? 2) - 0.5; mesures = 0; moyenne = 16; } }
  }
  function pas(brut) {
    const m = E.m, moi = E.ecran === "match" ? m.lutteurs.find((f) => f.id === E.moi) : null;
    let dt = E.pause || !$("f-aide").hidden ? 0 : brut;
    if (E.gel > 0) { E.gel -= brut; dt = 0; }
    if (E.finT) { E.finT += brut; if (E.finT < 1) dt *= 0.4; }
    if (E.intro > 0 && dt) { const a = E.intro; E.intro -= dt; dt = 0; if (E.intro <= 0) { annoncer("Au combat", "", 0.9); Son.effet("gong"); } void a; }
    if (moi && !m.fini) {
      const c = clavier.t, kx = (c.d ? 1 : 0) - (c.g ? 1 : 0), kz = (c.b ? 1 : 0) - (c.h ? 1 : 0), l = Math.hypot(kx, kz) || 1;
      moi.ent.x = kx || kz ? kx / l : doigt.x; moi.ent.z = kx || kz ? kz / l : doigt.z;
      moi.ent.frappe = !!c.frappe || doigt.frappe; moi.ent.saisir = !!c.saisir || doigt.saisir;
    }
    if (E.ecran !== "choix") {
      reste += dt * E.vitesse;
      let n = 0;
      while (reste > 1 / 60 && n++ < 28) { reste -= 1 / 60; R.avancer(m, 1 / 60); const ev = m.evts; m.evts = []; for (const e of ev) { traiter(e); if (moi) noter(e, moi); } }
      if (n > 27) reste = 0;
    } else { const f = m.lutteurs[0]; f.angle += dt * 0.9; f.id = E.moi; }
    if (E.recharge > 0) E.recharge -= dt;
    $("p-recharge").style.width = Math.max(0, Math.min(1, 1 - E.recharge / 3)) * 100 + "%";
    if (E.finT > 1.7 && E.ecran === "match") finir();
    if (E.ecran === "accueil" && m.fini && (E.finT = E.finT || 0.001) > 3.4) { neuf(null); E.finT = 0; }
    if (sc.S.t > legendeT) $("legende").classList.add("cache");
    const fin = m.fini && E.finT > 0.5;
    if (fin && !calme && (confT -= brut) < 0) { confT = 0.09; sc.confettis(m.vainqueur.x, m.vainqueur.z, 4); }
    if (moi) hud(m, moi);
    sc.rendre(m, { dt: fin && !dt ? 0 : dt * Math.min(E.vitesse, 2), dtReel: E.pause ? 0 : brut, camera: camera(m), joueur: E.ecran === "match" ? E.moi : null, fin, seul: E.ecran === "choix" ? E.moi : null, joie: fin ? 1 : E.intro > 0 ? 0.8 : 0.22, vise: jeu.classList.contains("public") ? E.vise : null });
  }

  // --- Les commandes ---
  const TOUCHES = { ArrowLeft: "g", ArrowRight: "d", ArrowUp: "h", ArrowDown: "b", KeyA: "g", KeyD: "d", KeyW: "h", KeyS: "b", Space: "frappe", Enter: "saisir", NumpadEnter: "saisir", ShiftRight: "saisir", KeyE: "saisir" };
  addEventListener("keydown", (e) => {
    if (e.code === "Escape") { if (!$("f-aide").hidden) aide(false); else if (E.ecran === "match" && !E.m.fini) mettrePause(!E.pause); return; }
    const k = TOUCHES[e.code]; if (!k || E.ecran !== "match" || E.pause || !$("f-aide").hidden || jeu.classList.contains("public")) return;
    e.preventDefault(); jeu.classList.add("clavier"); clavier.t[k] = true; Son.deverrouiller();
  });
  addEventListener("keyup", (e) => { const k = TOUCHES[e.code]; if (k) { clavier.t[k] = false; if (E.ecran === "match" && !E.pause) e.preventDefault(); } });
  addEventListener("blur", () => { clavier.t = {}; doigt.frappe = doigt.saisir = false; doigt.x = doigt.z = 0; });
  addEventListener("pointerdown", (e) => { Son.deverrouiller(); if (e.pointerType === "touch") jeu.classList.remove("clavier"); if (E.ecran !== "choix") Son.musique("poids-lourd"); }, true);
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) jeu.classList.add("clavier");

  const man = $("manche"), bouton = man.firstElementChild, zone = $("manette");
  const bouge = (e) => { let dx = e.clientX - doigt.x0, dy = e.clientY - doigt.y0; const l = Math.hypot(dx, dy), M = 46; if (l > M) { dx *= M / l; dy *= M / l; } bouton.style.transform = `translate(${dx}px,${dy}px)`; doigt.x = dx / M; doigt.z = dy / M; };
  zone.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".touche") || doigt.id !== null || e.clientX > innerWidth * 0.62) return;
    doigt.id = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch { /* rien */ }
    doigt.x0 = e.clientX; doigt.y0 = e.clientY; man.style.left = e.clientX + "px"; man.style.top = e.clientY + "px"; bouge(e);
  });
  zone.addEventListener("pointermove", (e) => { if (e.pointerId === doigt.id) bouge(e); });
  const lache = (e) => { if (e.pointerId !== doigt.id) return; doigt.id = null; doigt.x = doigt.z = 0; bouton.style.transform = ""; man.style.left = man.style.top = ""; };
  zone.addEventListener("pointerup", lache); zone.addEventListener("pointercancel", lache);
  for (const [id, k] of [["t-frappe", "frappe"], ["t-saisir", "saisir"]]) {
    const b = $(id);
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* rien */ } doigt[k] = true; b.classList.add("appui"); });
    for (const n of ["pointerup", "pointercancel"]) b.addEventListener(n, () => { doigt[k] = false; b.classList.remove("appui"); });
  }
  addEventListener("contextmenu", (e) => e.preventDefault());

  // Éliminé : on vise le tapis et on lance.
  const toile = $("gl");
  const viserTapis = (e) => { const p = sc.viser(e.clientX, e.clientY); return p && Math.max(Math.abs(p.x), Math.abs(p.z)) < 5.4 ? p : null; };
  toile.addEventListener("pointermove", (e) => { if (jeu.classList.contains("public")) E.vise = viserTapis(e); });
  toile.addEventListener("pointerdown", (e) => {
    if (!jeu.classList.contains("public") || E.recharge > 0) return;
    const p = viserTapis(e), moi = E.m.lutteurs.find((f) => f.id === E.moi); if (!p) return;
    E.vise = p; E.recharge = 3; R.lancerObjet(E.m, E.objet, p.x, p.z, moi);
  });

  // --- Boutons ---
  const clic = (id, f) => $(id).addEventListener("click", () => { Son.effet("clic"); f(); });
  function mettrePause(v) { E.pause = v; $("f-pause").hidden = !v; majSon(); if (v) $("pa-reprendre").focus({ preventScroll: true }); }
  const ic = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
  function aide(v) {
    $("f-aide").hidden = !v; if (!v) return;
    const k = estClavier(), I = { charge: ic('<path d="M3 7h6M2 12h6M3 17h6M12 5l8 7-8 7"/>').replace("<svg", '<svg style="background:var(--rouge)"'), saisir: ic('<rect x="3.5" y="3" width="17" height="5" rx="2.5"/><path d="M6 8l2.5 6M18 8l-2.5 6"/><circle cx="12" cy="15.5" r="3.4"/><path d="M7 22c1-2 3-3 5-3s4 1 5 3"/>').replace("<svg", '<svg style="background:var(--jaune);color:var(--nuit)"'), bouge: ic('<circle cx="12" cy="12" r="3"/><path d="M12 5V2M12 22v-3M5 12H2M22 12h-3"/>').replace("<svg", '<svg style="background:#54244f"'), ring: ic('<rect x="8" y="8" width="8" height="8" rx="1"/><path d="M3 3l3 3M21 3l-3 3M3 21l3-3M21 21l-3-3"/>').replace("<svg", '<svg style="background:var(--turquoise);color:var(--nuit)"') };
    $("ai-gestes").innerHTML = [
      [k ? "<kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd>" : I.bouge, "Bouger", ""],
      [k ? "<kbd>Espace</kbd>" : I.charge, "Charger", "Plus tu maintiens, plus ça cogne."],
      [k ? "<kbd>Entrée</kbd>" : I.saisir, "Saisir, puis jeter", "Par-dessus, si une corde a cassé."],
      [I.ring, "Le ring rétrécit", "Tu sors quelqu'un, tu grossis."],
    ].map(([a, b, c]) => `<li><span class="ic">${a}</span><span><b>${b}</b>${c ? `<small>${c}</small>` : ""}</span></li>`).join("");
    $("ai-ok").focus({ preventScroll: true });
  }
  function majSon() {
    const on = Son.reglages.musique || Son.reglages.effets, b = $("b-son");
    b.querySelector(".ondes").style.display = on ? "" : "none"; b.querySelector(".muet").style.display = on ? "none" : ""; b.setAttribute("aria-pressed", on);
    $("pa-son").textContent = on ? "Couper le son" : "Remettre le son";
  }
  const basculeSon = () => { const on = !(Son.reglages.musique || Son.reglages.effets); Son.regler({ musique: on, effets: on }); majSon(); };
  clic("a-jouer", combat); clic("a-moi", choix); clic("c-jouer", combat); clic("f-revanche", combat); clic("f-changer", choix);
  clic("b-son", basculeSon); clic("pa-son", basculeSon); clic("b-aide", () => aide(true)); clic("pa-aide", () => aide(true)); clic("ai-ok", () => aide(false));
  clic("b-pause", () => { if (!E.m.fini) mettrePause(true); }); clic("pa-reprendre", () => mettrePause(false)); clic("pa-quitter", () => { mettrePause(false); accueil(); });
  clic("p-passer", () => { E.vitesse = 8; jeu.classList.remove("public"); });
  $("c-grille").innerHTML = R.IDS.map((i) => `<button type="button" data-id="${i}" aria-label="${R.FICHES[i].nom}">${img(i)}</button>`).join("");
  $("c-grille").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; Son.effet("clic"); E.moi = b.dataset.id; garder("moi", E.moi); neuf(E.moi, 0); Object.assign(E.m.lutteurs[0], { x: 0, z: 0, angle: 0 }); fiche(); });
  $("c-nombre").innerHTML = [3, 5, 8].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join("");
  $("c-nombre").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; Son.effet("clic"); E.nb = +b.dataset.n; garder("nb", E.nb); fiche(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && E.ecran === "match" && !E.m.fini) mettrePause(true); });

  // --- Départ ---
  (async () => {
    majSon();
    let n = 0;
    const barre = $("chargement").querySelector("i");
    try { await Promise.race([document.fonts.load("40px 'Bowlby One'"), new Promise((ok) => setTimeout(ok, 1500))]); } catch { /* police de secours */ }
    sc.peindre();
    for (const id of R.IDS) { await sc.charger(id, window.MODELES[id].corps); barre.style.setProperty("--v", (++n / 9) * 100 + "%"); }
    $("p-objets").innerHTML = [["chaise", "Chaise"], ["banane", "Banane"], ["poulet", "Poulet"]].map(([k, l]) => `<button class="b" type="button" data-o="${k}" aria-pressed="${k === E.objet}"><img alt="" src="${sc.vignette(k, "#3a1440")}">${l}</button>`).join("");
    $("p-objets").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; E.objet = b.dataset.o; for (const x of $("p-objets").children) x.setAttribute("aria-pressed", x === b); });
    accueil();
    $("chargement").style.opacity = 0; setTimeout(() => $("chargement").remove(), 400);
    if (location.search.includes("test")) window.__pl = { E, sc, pas, combat, choix, finir, accueil, aide, mettrePause }; // pour les essais : on avance image par image
    else requestAnimationFrame(image);
  })();
})();

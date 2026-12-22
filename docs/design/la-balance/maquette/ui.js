// La balance, la partie : les écrans, les phases, les joueurs simulés. Le décor est dans scene.js, les règles dans regles.js.
// « ?test » arrête la boucle et donne window.__jeu.avance(secondes) pour dérouler la partie sans attendre.
"use strict";
(function () {
  const $ = (s) => document.getElementById(s), jeu = $("jeu"), IDS = Object.keys(MODELES), TEST = /[?&]test/.test(location.search);
  const NOMS = { nain: "Le Nain", gobelin: "Le Roi gobelin", chat: "Le Chat", parrain: "Le Parrain", randonneur: "Le Randonneur", coureur: "Le Roi du mercato", gorille: "Le Gorille", ours: "L'Ours", durag: "Le Dealer" };
  const COCHE = '<i><svg viewBox="0 0 24 24"><path d="m5 12.5 4.6 4.6L19 7.6"/></svg></i>';
  const sc = Scene.creer($("gl"));
  if (!sc) { $("charge").innerHTML = "<span>Cet appareil ne sait pas afficher la 3D.</span>"; return; }
  const S = sc.S, img = (id) => `<img class="tete" src="${MODELES[id].portrait}" alt="">`;
  S.calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let moi = "nain", nombre = 5, p = null, phase = "accueil", demo = false, finLe = null, duree = 30, tour = 0, geste = false;

  // --- Une petite horloge de jeu : rien ne dépend de l'heure réelle ---
  let T = 0, file = [], anims = [];
  const apres = (s, f) => { const n = tour; file.push({ t: T + s, f: () => n === tour && f() }); };
  const vers = (cle, v, d, fin) => { anims = anims.filter((a) => a.cle !== cle); anims.push({ cle, a: S[cle], v, d, t: 0, fin }); };
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  function horloge(dt) {
    T += dt; for (const a of [...anims]) { a.t += dt; const u = Math.min(1, a.t / a.d); S[a.cle] = a.a + (a.v - a.a) * ease(u); if (u >= 1) { anims = anims.filter((q) => q !== a); a.fin && a.fin(); } }
    const pretes = file.filter((q) => q.t <= T); file = file.filter((q) => q.t > T); pretes.sort((a, b) => a.t - b.t).forEach((q) => q.f());
  }

  // --- Les cadres : la poutre toujours entière, au milieu de la place libre ---
  function cadre(sec) {
    jeu.dataset.phase = phase; const L = S.l, H = S.h, grand = L >= 820 && H >= 520, haut = grand ? 84 : 78, couche = H < 520 && L > H, pied = $("pied").offsetHeight || (phase === "revele" ? (couche ? 40 : 84) : 0), clavier = H < 520;
    let v = { cible: [0, 3, 0], lacet: 0, pente: 0.1, demiL: 4.85, demiH: 6, fov: 0.5, marges: [haut, 0, pied + (phase === "poser" && !geste ? 58 : 8), 0], vite: 3.2 };
    const entre = (a, b) => { v.cible[1] = (a + b) / 2; v.demiH = (b - a) / 2; };
    if (phase === "accueil") { entre(-3.1, sc.fleche() + 0.9); v.marges = grand ? [20, 20, 110, L * 0.34] : couche ? [8, 290, 8, 200] : [$("e-accueil").firstElementChild.offsetHeight + 16, 0, 158, 0]; v.lacet = -0.16; v.demiL = 5.1; v.vite = 4.5; }
    else if (phase === "salon") { v.cible = [0, 1.35, 0]; v.demiL = 2.4; v.demiH = 2.3; v.marges = grand ? [60, 0, 60, 420] : couche ? [20, 380, 20, 0] : [60, 0, 330, 0]; v.lacet = -0.2; }
    else if (phase === "fin") { entre(-0.8, 5.4); v.demiL = 4.2; v.marges = grand ? [40, 20, 60, 440] : couche ? [16, 380, 16, 0] : [150, 0, $("scores").offsetHeight + 130, 0]; v.pente = 0.06; }
    else if (phase === "cabine") { v.cible = [0, S.jib - 2.2, 0]; v.demiL = 2.5; v.demiH = 2.5; v.pente = 0.02; v.lacet = -0.22; v.vite = 4; }
    else if (phase === "indice") { if (clavier || grand) entre(-3, clavier ? 1.2 : 2.6); else entre(-3, 11.3); }
    else if (phase === "poser") { entre(-3, grand || couche ? 5.9 : 11.4); v.lacet = 0; }
    else { const s = Math.max(S.sommet || 0, 2) + 3.7; entre(-3.2, grand || couche ? s : sc.fleche() + 0.2); v.demiL = 5.1; v.pente = 0.07; v.vite = 2.2; }
    sc.viser(v, sec);
  }

  // --- Le haut de l'écran : la manche, les têtes, les points, qui a posé ---
  function joueurs() {
    const m = p.manche; $("manche").textContent = `${m.numero}/${p.total}`; $("manche").setAttribute("aria-label", `Manche ${m.numero} sur ${p.total}`);
    $("joueurs").innerHTML = p.joueurs.map((j) => { const bal = j === m.balance, pose = m.poses[j] !== undefined && phase === "poser" && !m.brouillon?.[j]; return `<li ${bal ? "data-balance" : phase === "poser" && !pose ? "data-attend" : ""} ${j === moi ? "data-moi" : ""} aria-label="${NOMS[j]} : ${p.scores[j]}${bal ? ", la balance" : pose ? ", a posé" : ""}">${img(j)}<b>${p.scores[j]}</b>${pose ? COCHE : ""}</li>`; }).join("");
  }
  const annoncer = (t) => { const a = $("annonce"); a.textContent = t || ""; a.classList.remove("entre"); if (t) { void a.offsetWidth; a.classList.add("entre"); } };
  const pied = (html) => { $("pied").innerHTML = html; };
  const statut = (html) => pied(`<div class="rang">${finLe ? '<div id="temps"><span></span></div>' : ""}<div id="statut">${html}</div></div>`);
  function chrono(s) { duree = s; finLe = s ? T + s : null; }
  function dessinerChrono() { const e = $("temps"); if (!e || !finLe) return; const r = Math.max(0, finLe - T), n = Math.ceil(r); e.style.setProperty("--r", r / duree); if (e.dataset.n !== String(n)) { e.dataset.n = n; e.firstChild.textContent = n; if (n <= 5 && n > 0) { e.dataset.presse = ""; Son.tic(); } } }

  // --- Une manche ---
  function remettre() { sc.vider(); Object.assign(S, { accroche: false, descente: 0, leve: 0, zones: 0, indiceVu: 0, tangue: 0, tangueV: 0, plombs: false, sansBouts: false, confettis: [], mode: "jeu", sommet: 0 }); anims = []; $("pts").innerHTML = ""; annoncer(); chrono(0); for (const g of Object.values(S.gens)) { g.saute = false; g.assisBut = false; } }
  function manche() {
    tour++; remettre(); const m = Regles.manche(p); S.balance = m.balance; S.cible = m.cible; S.moi = demo ? null : moi; S.grand = 1.65; sc.ecrireBouts(m.gauche, m.droite); S.chariot = 0;
    if (demo) { S.grand = 1.25; legende("La balance voit la cible"); vers("zones", 1, 0.4); return apres(2.4, () => { vers("zones", 0, 0.25); montrerIndice(m.prevu); legende("Un indice, rien de plus"); apres(1.9, () => { legende("Chacun se place"); m.devins.forEach((j) => (m.poses[j] = Regles.deviner(m))); reveler(); }); }); }
    if (m.balance === moi) return demanderIndice(m);
    phase = "cabine"; joueurs(); statut(`${img(m.balance)}<span>${NOMS[m.balance]} cherche</span>`); cadre();
    apres(2.3, () => { montrerIndice(m.prevu); apres(0.7, poser); });
  }
  function montrerIndice(t) { p.manche.indice = t; sc.ecrireIndice(t); S.indiceVu = 0; vers("indiceVu", 1, 0.4); if (!demo) Son.indice(); }

  /** Je suis la balance : je vois la cible, je donne un indice. */
  function demanderIndice(m) {
    phase = "indice"; joueurs(); vers("zones", 1, 0.45); let genre = "mot", choisi = null; chrono(60);
    const dessine = () => {
      pied(`<form class="plaque" id="f-indice"><div class="seg" role="group" aria-label="Sorte d'indice">${[["mot", "Un mot"], ["membre", "Un membre"], ["oeuvre", "Une œuvre"]].map(([g, t]) => `<button type="button" data-g="${g}" aria-pressed="${g === genre}">${t}</button>`).join("")}</div>
      ${genre === "membre" ? `<div class="grille">${IDS.map((i) => `<button type="button" data-i="${i}" aria-label="${NOMS[i]}" aria-pressed="${choisi === i}">${img(i)}</button>`).join("")}</div>` : `<input class="champ" id="champ-indice" maxlength="40" autocomplete="off" aria-label="Ton indice" placeholder="${genre === "mot" ? "Ton indice" : "Film, album, jeu"}">`}
      <div class="rang"><div id="temps"><span></span></div><button class="b action" id="b-balancer" disabled>Balancer</button></div></form>`);
      const f = $("f-indice"), champ = $("champ-indice"), ok = $("b-balancer");
      f.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { genre = b.dataset.g; choisi = null; Son.toucher(); dessine(); if (S.l >= 820 && $("champ-indice")) $("champ-indice").focus(); }));
      f.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { choisi = b.dataset.i; Son.toucher(); dessine(); $("b-balancer").disabled = false; }));
      if (champ) champ.oninput = () => (ok.disabled = !champ.value.trim());
      ok.disabled = genre === "membre" ? !choisi : !(champ && champ.value.trim());
      f.onsubmit = (e) => { e.preventDefault(); const t = genre === "membre" ? choisi && NOMS[choisi] : champ.value.trim(); if (!t) return; document.activeElement?.blur(); vers("zones", 0, 0.25); montrerIndice(t); chrono(0); attendreLesAutres(); };
      cadre();
    };
    dessine(); S.passe = () => { chrono(0); annoncer("Temps écoulé"); vers("zones", 0, 0.25); pied(""); apres(1.8, suite); };
  }
  function attendreLesAutres() {
    const m = p.manche; phase = "poser"; const etat = () => { joueurs(); statut(`<span>${m.devins.filter((j) => m.poses[j] !== undefined).length}/${m.devins.length} posés</span>`); };
    etat(); cadre(); m.devins.forEach((j, i) => apres(1.4 + i * 0.7 + Math.random() * 0.8, () => { m.poses[j] = Regles.deviner(m); Son.toucher(); etat(); if (m.devins.every((q) => m.poses[q] !== undefined)) apres(0.7, reveler); }));
  }

  /** Je me place sur la poutre ; les autres restent cachés jusqu'à ce que tout le monde ait posé. */
  function poser() {
    const m = p.manche; phase = "poser"; m.brouillon = {}; S.plombs = true; sc.arriver(moi, 50, true); chrono(30); let v = 50, pose = false;
    const autres = m.devins.filter((j) => j !== moi), fini = () => { if (pose && autres.every((j) => m.poses[j] !== undefined)) apres(0.5, reveler); };
    const bouton = () => { const r = autres.filter((j) => m.poses[j] === undefined).length; const b = $("b-pose"); b.className = pose ? "b" : "b action"; b.style.minHeight = "62px"; b.setAttribute("aria-pressed", pose); b.textContent = pose ? (r ? `Posé · encore ${r}` : "Posé") : "Je pose"; };
    pied('<div class="rang"><div id="temps"><span></span></div><button class="b action" id="b-pose">Je pose</button></div>'); joueurs(); cadre(); if (!geste) $("aide-geste").classList.remove("cache");
    const aller = (x) => { if (pose || phase !== "poser") return; v = Math.max(0, Math.min(100, x)); if (!geste) { geste = true; $("aide-geste").classList.add("cache"); } sc.bouger(moi, v); };
    const poseMoi = (oui) => { if (phase !== "poser") return; pose = oui; if (oui) m.poses[moi] = v; else delete m.poses[moi]; S.gens[moi].assisBut = oui; oui ? Son.pose() : Son.toucher(); if (oui) { sc.secouer(0.03); $("aide-geste").classList.add("cache"); autres.filter((j) => m.poses[j] === undefined).forEach((j, i) => apres(0.5 + i * 0.4, () => autrePose(j))); } joueurs(); bouton(); fini(); };
    const autrePose = (j) => { if (phase !== "poser" || m.poses[j] !== undefined) return; m.poses[j] = Regles.deviner(m); Son.toucher(); joueurs(); bouton(); fini(); };
    $("b-pose").onclick = () => poseMoi(!pose); autres.forEach((j) => apres(5 + Math.random() * 13, () => autrePose(j)));
    S.aller = aller; S.valeur = () => v; S.poseMoi = () => poseMoi(!pose); S.passe = () => { autres.forEach(autrePose); if (!pose) poseMoi(true); };
  }

  /** La grue : tout le monde retombe sur la poutre, le crochet descend sur la cible, et soulève. */
  function reveler() {
    if (phase === "revele") return; tour++; const m = p.manche; phase = "revele"; chrono(0); const pts = Regles.reveler(p); S.plombs = true; $("aide-geste").classList.add("cache");
    if (!demo) { pied(""); const avant = p.scores; p.scores = Object.fromEntries(p.joueurs.map((j) => [j, avant[j] - (pts[j] || 0)])); joueurs(); p.scores = avant; }
    S.grand = m.devins.length > 6 ? 1.1 : 1.25; const moiLa = !demo && m.poses[moi] !== undefined; if (moiLa) { S.gens[moi].assisBut = false; S.gens[moi].rang = -1; }
    const ordre = m.devins.filter((j) => demo || j !== moi); sc.empiler(); ordre.forEach((j, i) => apres(0.15 + i * 0.2, () => { sc.arriver(j, m.poses[j], true); cadre(); if (!demo) apres(0.55, () => Son.atterrit(i)); }));
    const t = 0.15 + ordre.length * 0.2 + 1.0; cadre();
    apres(t, () => { S.accroche = true; cadre(); if (!demo) Son.treuil(1.5); });
    apres(t + 0.9, () => vers("descente", 1, 0.75));
    apres(t + 1.6, () => { if (!demo) Son.accroche(); sc.secouer(0.05); vers("zones", 1, 0.35); });
    apres(t + 2.3, () => { vers("leve", 1, 0.7); cadre(); });
    apres(t + 2.9, () => {
      const mille = m.devins.filter((j) => pts[j] === 4); m.devins.forEach((j, i) => { if (!pts[j]) apres(i * 0.09, () => { sc.tomber(j); if (!demo) { Son.tombe(); apres(0.75, Son.voile); } }); else S.gens[j].saute = true; });
      $("pts").innerHTML = m.devins.filter((j) => pts[j]).map((j) => `<b data-n="${pts[j]}" data-j="${j}"><span>+${pts[j]}</span></b>`).join("");
      if (mille.length) { if (!demo) { annoncer("Dans le mille"); Son.mille(); } sc.confettis(sc.X(m.cible), 3, 110); } else if (!demo && m.devins.every((j) => !pts[j])) annoncer("Tout le monde tombe");
      if (demo) { legende("Trop loin : parachute"); return apres(4.2, () => { p.numero >= p.total ? demarrerDemo() : manche(); }); }
      joueurs();
    });
    if (!demo) apres(t + 4.3, () => { const der = p.numero >= p.total; annoncer(); for (const g of Object.values(S.gens)) g.saute = false; pied(`<button class="b action" id="b-suite" style="width:100%">${der ? "Le podium" : "Manche suivante"}</button>`); $("b-suite").onclick = suite; cadre(); });
  }
  function suite() { Son.toucher(); if (p.numero >= p.total) return finir(); manche(); }

  function finir() {
    tour++; remettre(); phase = "fin"; jeu.dataset.ecran = "fin"; const c = Regles.classement(p); S.mode = "podium"; S.podium = c.slice(0, 3); S.balance = null;
    $("scores").innerHTML = c.map((j) => `<li ${j === moi ? "data-moi" : ""} aria-label="${NOMS[j]} : ${p.scores[j]}">${img(j)}<span>${p.scores[j]}</span></li>`).join("");
    cadre(true); Son.mille(); const f = () => { sc.confettis((Math.random() - 0.5) * 5, 4, 60); apres(1.6, f); }; f();
  }

  // --- Les écrans ---
  const legende = (t) => { const l = $("legende"); l.classList.add("cache"); setTimeout(() => { if (demo) { l.textContent = t; l.classList.remove("cache"); } }, TEST ? 0 : 180); };
  function demarrerDemo() { demo = true; phase = "accueil"; jeu.dataset.ecran = "accueil"; const l = Regles.melanger(IDS).slice(0, 5); sc.installer(l); p = Regles.nouvelle(l, null); manche(); phase = "accueil"; cadre(); }
  function salon() {
    demo = false; tour++; phase = "salon"; jeu.dataset.ecran = "salon"; sc.installer(IDS); remettre(); S.grand = 1.2; S.balance = null; S.sansBouts = true; montrerMoi(); cadre(); $("legende").classList.add("cache");
    $("s-nombre").innerHTML = [3, 5, 7, 9].map((n) => `<button aria-pressed="${n === nombre}">${n}</button>`).join(""); [...$("s-nombre").children].forEach((b) => (b.onclick = () => { nombre = +b.textContent; Son.toucher(); [...$("s-nombre").children].forEach((q) => q.setAttribute("aria-pressed", q === b)); }));
  }
  function montrerMoi() {
    sc.vider(); sc.arriver(moi, 50, true); $("s-nom").textContent = NOMS[moi];
    $("s-grille").innerHTML = IDS.map((i) => `<button data-i="${i}" aria-label="${NOMS[i]}" aria-pressed="${i === moi}">${img(i)}</button>`).join(""); $("s-grille").querySelectorAll("button").forEach((b) => (b.onclick = () => { moi = b.dataset.i; Son.pose(); montrerMoi(); }));
  }
  function lancer() { demo = false; const l = [moi, ...Regles.melanger(IDS.filter((i) => i !== moi)).slice(0, nombre - 1)]; sc.installer(l); p = Regles.nouvelle(l, moi); jeu.dataset.ecran = "partie"; manche(); }

  $("b-jouer").onclick = () => { Son.reveiller(); Son.toucher(); salon(); }; $("b-lancer").onclick = () => { Son.reveiller(); Son.accroche(); lancer(); }; $("b-rejouer").onclick = () => { Son.toucher(); lancer(); };
  $("b-aide").onclick = () => { $("aide").hidden = false; $("b-fermer").focus(); }; $("b-fermer").onclick = () => { $("aide").hidden = true; }; $("aide").onclick = (e) => { if (e.target === $("aide")) $("aide").hidden = true; };
  $("b-son").onclick = () => { const m = $("b-son").classList.toggle("muet"); Son.couper(m); $("b-son").setAttribute("aria-label", m ? "Remettre le son" : "Couper le son"); };

  // --- Se placer : au doigt, à la souris, au clavier ---
  const toile = $("gl"); let tient = false; const jePlace = () => phase === "poser" && p && p.manche.balance !== moi && S.aller;
  toile.addEventListener("pointerdown", (e) => { if (!jePlace()) return; tient = true; try { toile.setPointerCapture(e.pointerId); } catch {} S.aller(sc.versValeur(e.clientX)); });
  toile.addEventListener("pointermove", (e) => { if (tient && jePlace()) S.aller(sc.versValeur(e.clientX)); }); for (const n of ["pointerup", "pointercancel"]) toile.addEventListener(n, () => (tient = false));
  const touches = new Set();
  addEventListener("keydown", (e) => { if (e.key === "Escape") $("aide").hidden = true; if (e.target.tagName === "INPUT") return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") { touches.add(e.key); e.preventDefault(); } if (e.key === "Enter" && jePlace() && e.target.tagName !== "BUTTON") S.poseMoi(); }); addEventListener("keyup", (e) => touches.delete(e.key));

  // --- La boucle ---
  function mesurer() { S.l = jeu.clientWidth; S.h = jeu.clientHeight; cadre(true); }
  addEventListener("resize", mesurer);
  function pas(dt) {
    horloge(dt); if (touches.size && jePlace()) S.aller(S.valeur() + ((touches.has("ArrowRight") ? 1 : 0) - (touches.has("ArrowLeft") ? 1 : 0)) * dt * 42);
    if (finLe && T >= finLe) { finLe = null; S.passe && S.passe(); } sc.avancer(dt);
  }
  function etiquettes() { for (const e of $("pts").children) { const q = sc.tete(e.dataset.j), d = q.serre || q.x + q.cote + 58 > S.l; e.style.transform = `translate(${q.x + (d ? -1 : 1) * q.cote}px,${q.y}px) translate(${d ? -100 : 0}%,-50%)`; } dessinerChrono(); }
  let av = 0, lent = 0, vite = 0; const FIN = Math.min(2, window.devicePixelRatio || 1); S.finesse = FIN;
  function image(t) {
    const brut = (t - av) / 1000; av = t; const dt = Math.min(0.05, brut || 0.016); pas(dt); sc.dessiner(); etiquettes();
    // L'image s'allège seule si l'appareil peine, et revient si tout va bien
    if (brut < 0.5) { if (brut > 1 / 34) { lent++; vite = 0; } else { vite++; lent = Math.max(0, lent - 0.5); } if (lent > 30 && S.finesse > 0.7) { S.finesse = Math.max(0.7, S.finesse * 0.82); lent = 0; } if (vite > 900 && S.finesse < FIN) { S.finesse = Math.min(FIN, S.finesse * 1.15); vite = 0; } }
    requestAnimationFrame(image);
  }
  (async () => {
    let n = 0; await Promise.all([...IDS.map(async (i) => { await sc.charger(i, MODELES[i].corps); $("charge").firstElementChild.style.setProperty("--p", (++n / IDS.length) * 100 + "%"); }), document.fonts ? Promise.race([Promise.all([document.fonts.load('800 40px "Saira"'), document.fonts.load('400 40px "Saira Stencil One"')]), new Promise((r) => setTimeout(r, 2500))]) : 0]);
    sc.peindreZones(); S.l = jeu.clientWidth; S.h = jeu.clientHeight; demarrerDemo(); cadre(true); $("charge").style.opacity = 0; setTimeout(() => $("charge").remove(), 450);
    if (TEST) { window.__jeu = { S, sc, avance(s, d = 1 / 30) { for (let i = 0; i < s; i += d) pas(d); sc.dessiner(); etiquettes(); }, etat: () => ({ phase, T, p }) }; sc.dessiner(); } else requestAnimationFrame((t) => { av = t; image(t); });
  })();
})();

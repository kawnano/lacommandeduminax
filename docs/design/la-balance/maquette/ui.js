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

  // --- Les cadres : le cadran toujours entier, au milieu de la place libre ---
  function cadre(sec) {
    jeu.dataset.phase = phase; const L = S.l, H = S.h, grand = L >= 820 && H >= 520, couche = !grand && L > H, pied = $("pied").offsetHeight || 62, clavier = H < 520 && !couche; S.large = (grand || couche) && phase !== "accueil"; S.court = !S.large && phase === "indice" && H < 700;
    const v = { cible: [0, 4.2, 0], lacet: 0, pente: 0.05, demiL: 5.75, demiH: 5, fov: 0.42, marges: [grand ? 84 : 74, 0, pied + (phase === "poser" && !geste ? 58 : 12), 0], vite: 3.6 }, entre = (a, b) => { v.cible[1] = (a + b) / 2; v.demiH = (b - a) / 2; };
    if (phase === "accueil") { entre(-1.3, 11.8); v.marges = grand ? [20, 20, 70, L * 0.36] : couche ? [6, 300, 6, 200] : [$("e-accueil").firstElementChild.offsetHeight + 14, 0, 142, 0]; }
    else if (phase === "salon") { v.cible = [0, 1.9, 0]; v.demiL = 3.4; v.demiH = 3.5; v.marges = grand ? [60, 0, 60, 420] : couche ? [16, 380, 16, 0] : [60, 0, 330, 0]; }
    else if (phase === "fin") { entre(-1.4, 6.2); v.demiL = 5.2; v.marges = grand ? [60, 20, 60, 440] : couche ? [16, 380, 16, 0] : [150, 0, $("scores").offsetHeight + 130, 0]; }
    else if (S.large) { v.cible[0] = -2.9; v.demiL = 8.9; entre(-1.25, 6.4); if (couche) { v.marges = [phase === "indice" ? 62 : 40, phase === "indice" ? 380 : 0, phase === "indice" ? 10 : pied + 6, 0]; if (phase === "indice") { v.cible[0] = 0; v.demiL = 5.6; } } }
    else entre(-1.25, clavier || S.court ? 6 : 11.9);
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
  function remettre() { sc.vider(); Object.assign(S, { zones: 0, indiceVu: 0, tremble: 0, aigBut: 50, confettis: [], mode: "jeu", alerte: 0 }); anims = []; $("pts").innerHTML = ""; annoncer(); chrono(0); }
  function manche() {
    tour++; remettre(); const m = Regles.manche(p); S.balance = m.balance; S.cible = m.cible; S.moi = demo ? null : moi; sc.ecrireBouts(m.gauche, m.droite); sc.peindreZones(m.cible);
    if (demo) { legende("La balance voit la cible"); S.aigBut = m.cible; vers("zones", 1, 0.4); return apres(2.6, () => { vers("zones", 0, 0.25); S.aigBut = 50; montrerIndice(m.prevu); legende("Un indice, rien de plus"); apres(1.9, () => { legende("Chacun se place"); m.devins.forEach((j, i) => apres(i * 0.35, () => { m.poses[j] = Regles.deviner(m); S.aigBut = m.poses[j]; sc.poser(j, m.poses[j]); })); apres(m.devins.length * 0.35 + 0.7, reveler); }); }); }
    if (m.balance === moi) return demanderIndice(m);
    phase = "cabine"; joueurs(); statut(`${img(m.balance)}<span>${NOMS[m.balance]} cherche</span>`); cadre(); S.tremble = 0.12;
    apres(2.3, () => { S.tremble = 0; montrerIndice(m.prevu); apres(0.7, poser); });
  }
  function montrerIndice(t) { p.manche.indice = t; sc.ecrireIndice(t); S.indiceVu = 0; vers("indiceVu", 1, 0.4); if (!demo) Son.indice(); }

  /** Je suis la balance : je vois la cible, je donne un indice. */
  function demanderIndice(m) {
    phase = "indice"; joueurs(); vers("zones", 1, 0.45); S.aigBut = m.cible; let genre = "mot", choisi = null; chrono(60);
    const dessine = () => {
      pied(`<form class="plaque" id="f-indice"><div class="seg" role="group" aria-label="Sorte d'indice">${[["mot", "Un mot"], ["membre", "Un membre"], ["oeuvre", "Une œuvre"]].map(([g, t]) => `<button type="button" data-g="${g}" aria-pressed="${g === genre}">${t}</button>`).join("")}</div>
      ${genre === "membre" ? `<div class="grille">${IDS.map((i) => `<button type="button" data-i="${i}" aria-label="${NOMS[i]}" aria-pressed="${choisi === i}">${img(i)}</button>`).join("")}</div>` : `<input class="champ" id="champ-indice" maxlength="40" autocomplete="off" aria-label="Ton indice" placeholder="${genre === "mot" ? "Ton indice" : "Film, album, jeu"}">`}
      <div class="rang"><div id="temps"><span></span></div><button class="b action" id="b-balancer" disabled>Balancer</button></div></form>`);
      const f = $("f-indice"), champ = $("champ-indice"), ok = $("b-balancer");
      f.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { genre = b.dataset.g; choisi = null; Son.toucher(); dessine(); if (S.l >= 820 && $("champ-indice")) $("champ-indice").focus(); }));
      f.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { choisi = b.dataset.i; Son.toucher(); dessine(); $("b-balancer").disabled = false; }));
      if (champ) champ.oninput = () => (ok.disabled = !champ.value.trim());
      ok.disabled = genre === "membre" ? !choisi : !(champ && champ.value.trim());
      f.onsubmit = (e) => { e.preventDefault(); const t = genre === "membre" ? choisi && NOMS[choisi] : champ.value.trim(); if (!t) return; document.activeElement?.blur(); vers("zones", 0, 0.25); S.aigBut = 50; montrerIndice(t); chrono(0); attendreLesAutres(); };
      cadre();
    };
    dessine(); S.passe = () => { chrono(0); annoncer("Temps écoulé"); vers("zones", 0, 0.25); pied(""); apres(1.8, suite); };
  }
  function attendreLesAutres() {
    const m = p.manche; phase = "poser"; const etat = () => { joueurs(); statut(`<span>${m.devins.filter((j) => m.poses[j] !== undefined).length}/${m.devins.length} posés</span>`); };
    etat(); cadre(); m.devins.forEach((j, i) => apres(1.4 + i * 0.7 + Math.random() * 0.8, () => { m.poses[j] = Regles.deviner(m); Son.toucher(); etat(); if (m.devins.every((q) => m.poses[q] !== undefined)) apres(0.7, reveler); }));
  }

  /** Je tourne l'aiguille ; les autres restent cachés jusqu'à ce que tout le monde ait posé. */
  function poser() {
    const m = p.manche; phase = "poser"; m.brouillon = {}; sc.poser(moi, 50); S.aigBut = 50; chrono(30); let v = 50, pose = false;
    const autres = m.devins.filter((j) => j !== moi), fini = () => { if (pose && autres.every((j) => m.poses[j] !== undefined)) apres(0.5, reveler); };
    const bouton = () => { const r = autres.filter((j) => m.poses[j] === undefined).length; const b = $("b-pose"); b.className = pose ? "b" : "b action"; b.style.minHeight = "62px"; b.setAttribute("aria-pressed", pose); b.textContent = pose ? (r ? `Posé · encore ${r}` : "Posé") : "Je pose"; };
    pied('<div class="rang"><div id="temps"><span></span></div><button class="b action" id="b-pose">Je pose</button></div>'); joueurs(); if (!geste) $("aide-geste").classList.remove("cache"); cadre();
    let cran = 10; const aller = (x) => { if (pose || phase !== "poser") return; v = Math.max(0, Math.min(100, x)); if (!geste) { geste = true; $("aide-geste").classList.add("cache"); cadre(); } S.aigBut = v; sc.bouger(moi, v); const c = Math.round(v / 5); if (c !== cran) { cran = c; Son.cran(); } };
    const poseMoi = (oui) => { if (phase !== "poser") return; pose = oui; if (oui) m.poses[moi] = v; else delete m.poses[moi]; oui ? Son.pose() : Son.toucher(); if (oui) { S.gens[moi].saute = 0.35; $("aide-geste").classList.add("cache"); autres.filter((j) => m.poses[j] === undefined).forEach((j, i) => apres(0.5 + i * 0.4, () => autrePose(j))); } joueurs(); bouton(); fini(); };
    const autrePose = (j) => { if (phase !== "poser" || m.poses[j] !== undefined) return; m.poses[j] = Regles.deviner(m); Son.toucher(); joueurs(); bouton(); fini(); };
    $("b-pose").onclick = () => poseMoi(!pose); autres.forEach((j) => apres(5 + Math.random() * 13, () => autrePose(j)));
    S.aller = aller; S.valeur = () => v; S.poseMoi = () => poseMoi(!pose); S.passe = () => { autres.forEach(autrePose); if (!pose) poseMoi(true); };
  }

  /** La révélation : toutes les têtes, l'aiguille s'affole, puis s'arrête sur la cible. */
  function reveler() {
    if (phase === "revele") return; tour++; const m = p.manche; if (!demo) phase = "revele"; chrono(0); const pts = Regles.reveler(p); $("aide-geste").classList.add("cache");
    if (!demo) { pied(""); const avant = p.scores; p.scores = Object.fromEntries(p.joueurs.map((j) => [j, avant[j] - (pts[j] || 0)])); joueurs(); p.scores = avant; cadre(); m.devins.filter((j) => j !== moi).forEach((j, i) => apres(0.1 + i * 0.16, () => { sc.poser(j, m.poses[j]); Son.atterrit(i); })); }
    const t = demo ? 0.2 : 0.5 + m.devins.length * 0.16;
    apres(t, () => { S.tremble = 1; if (!demo) Son.affole(1.5); }); apres(t + 1.1, () => { S.aigBut = m.cible; vers("tremble", 0, 0.5); });
    apres(t + 1.7, () => { S.tremble = 0; vers("zones", 1, 0.35); if (!demo) Son.arret(); });
    apres(t + 2.25, () => {
      const mille = m.devins.filter((j) => pts[j] === 4); m.devins.forEach((j) => { if (pts[j]) S.gens[j].saute = 0.7; });
      $("pts").innerHTML = m.devins.map((j) => `<b data-n="${pts[j]}" data-j="${j}"><span>${pts[j] ? "+" + pts[j] : 0}</span></b>`).join("");
      if (mille.length) { S.alerte = 1; if (!demo) { annoncer("Dans le mille"); Son.mille(); } sc.confettis(0, 5, 1, 110); } else if (!demo && m.devins.every((j) => !pts[j])) annoncer("Tous à côté");
      if (demo) { legende("Plus c'est près, plus ça rapporte"); return apres(4.2, () => { p.numero >= p.total ? demarrerDemo() : manche(); }); }
      joueurs();
    });
    if (!demo) apres(t + 3.7, () => { const der = p.numero >= p.total; annoncer(); pied(`<button class="b action" id="b-suite" style="width:100%">${der ? "Le podium" : "Manche suivante"}</button>`); $("b-suite").onclick = suite; cadre(); });
  }
  function suite() { Son.toucher(); if (p.numero >= p.total) return finir(); manche(); }

  function finir() {
    tour++; remettre(); phase = "fin"; jeu.dataset.ecran = "fin"; const c = Regles.classement(p); S.mode = "podium"; S.podium = c.slice(0, 3); S.balance = null;
    $("scores").innerHTML = c.map((j) => `<li ${j === moi ? "data-moi" : ""} aria-label="${NOMS[j]} : ${p.scores[j]}">${img(j)}<span>${p.scores[j]}</span></li>`).join("");
    cadre(true); Son.mille(); const f = () => { sc.confettis((Math.random() - 0.5) * 5, 4, 60); apres(1.6, f); }; f();
  }

  // --- Les écrans ---
  const legende = (t) => { const l = $("legende"); l.classList.add("cache"); setTimeout(() => { if (demo) { l.textContent = t; l.classList.remove("cache"); } }, TEST ? 0 : 180); };
  function demarrerDemo() { demo = true; phase = "accueil"; jeu.dataset.ecran = "accueil"; const l = Regles.melanger(IDS).slice(0, 5); p = Regles.nouvelle(l, null); manche(); cadre(); }
  function salon() {
    demo = false; tour++; phase = "salon"; jeu.dataset.ecran = "salon"; p = null; remettre(); S.mode = "seul"; S.balance = null; montrerMoi(); cadre(); $("legende").classList.add("cache");
    $("s-nombre").innerHTML = [3, 5, 7, 9].map((n) => `<button aria-pressed="${n === nombre}">${n}</button>`).join(""); [...$("s-nombre").children].forEach((b) => (b.onclick = () => { nombre = +b.textContent; Son.toucher(); [...$("s-nombre").children].forEach((q) => q.setAttribute("aria-pressed", q === b)); }));
  }
  function montrerMoi() {
    S.moi = moi; $("s-nom").textContent = NOMS[moi];
    $("s-grille").innerHTML = IDS.map((i) => `<button data-i="${i}" aria-label="${NOMS[i]}" aria-pressed="${i === moi}">${img(i)}</button>`).join(""); $("s-grille").querySelectorAll("button").forEach((b) => (b.onclick = () => { moi = b.dataset.i; Son.pose(); montrerMoi(); }));
  }
  function lancer() { demo = false; const l = [moi, ...Regles.melanger(IDS.filter((i) => i !== moi)).slice(0, nombre - 1)]; p = Regles.nouvelle(l, moi); jeu.dataset.ecran = "partie"; manche(); }

  $("b-jouer").onclick = () => { Son.reveiller(); Son.toucher(); salon(); }; $("b-lancer").onclick = () => { Son.reveiller(); Son.arret(); lancer(); }; $("b-rejouer").onclick = () => { Son.toucher(); lancer(); };
  $("b-aide").onclick = () => { $("aide").hidden = false; $("b-fermer").focus(); }; $("b-fermer").onclick = () => { $("aide").hidden = true; }; $("aide").onclick = (e) => { if (e.target === $("aide")) $("aide").hidden = true; };
  $("b-son").onclick = () => { const m = $("b-son").classList.toggle("muet"); Son.couper(m); $("b-son").setAttribute("aria-label", m ? "Remettre le son" : "Couper le son"); };

  // --- Se placer : au doigt, à la souris, au clavier ---
  const toile = $("gl"); let tient = false; const jePlace = () => phase === "poser" && p && p.manche.balance !== moi && S.aller;
  toile.addEventListener("pointerdown", (e) => { if (!jePlace()) return; tient = true; try { toile.setPointerCapture(e.pointerId); } catch {} S.aller(sc.versValeur(e.clientX, e.clientY)); });
  toile.addEventListener("pointermove", (e) => { if (tient && jePlace()) S.aller(sc.versValeur(e.clientX, e.clientY)); }); for (const n of ["pointerup", "pointercancel"]) toile.addEventListener(n, () => (tient = false));
  const touches = new Set();
  addEventListener("keydown", (e) => { if (e.key === "Escape") $("aide").hidden = true; if (e.target.tagName === "INPUT") return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") { touches.add(e.key); e.preventDefault(); } if (e.key === "Enter" && jePlace() && e.target.tagName !== "BUTTON") S.poseMoi(); }); addEventListener("keyup", (e) => touches.delete(e.key));

  // --- La boucle ---
  function mesurer() { S.l = jeu.clientWidth; S.h = jeu.clientHeight; cadre(true); }
  addEventListener("resize", mesurer);
  function pas(dt) {
    horloge(dt); if (touches.size && jePlace()) S.aller(S.valeur() + ((touches.has("ArrowRight") ? 1 : 0) - (touches.has("ArrowLeft") ? 1 : 0)) * dt * 42);
    if (finLe && T >= finLe) { finLe = null; S.passe && S.passe(); } sc.avancer(dt);
  }
  function etiquettes() { for (const e of $("pts").children) { const q = sc.tete(e.dataset.j); e.style.transform = `translate(${q.x}px,${q.y + q.cote * 1.15}px) translate(-50%,-50%)`; e.style.fontSize = Math.max(15, q.cote * 0.62) + "px"; } dessinerChrono(); }
  let av = 0, lent = 0, vite = 0; const FIN = Math.min(2, window.devicePixelRatio || 1); S.finesse = FIN;
  function image(t) {
    const brut = (t - av) / 1000; av = t; const dt = Math.min(0.05, brut || 0.016); pas(dt); sc.dessiner(); etiquettes();
    // L'image s'allège seule si l'appareil peine, et revient si tout va bien
    if (brut < 0.5) { if (brut > 1 / 34) { lent++; vite = 0; } else { vite++; lent = Math.max(0, lent - 0.5); } if (lent > 30 && S.finesse > 0.7) { S.finesse = Math.max(0.7, S.finesse * 0.82); lent = 0; } if (vite > 900 && S.finesse < FIN) { S.finesse = Math.min(FIN, S.finesse * 1.15); vite = 0; } }
    requestAnimationFrame(image);
  }
  (async () => {
    let n = 0; await Promise.all([...IDS.map(async (i) => { await sc.charger(i, MODELES[i].corps); $("charge").firstElementChild.style.setProperty("--p", (++n / IDS.length) * 100 + "%"); }), document.fonts ? Promise.race([Promise.all([document.fonts.load('800 40px "Archivo"'), document.fonts.load('400 40px "Bowlby One"')]), new Promise((r) => setTimeout(r, 2500))]) : 0]);
    await sc.peindreFixes(Object.fromEntries(IDS.map((i) => [i, MODELES[i].portrait]))); S.l = jeu.clientWidth; S.h = jeu.clientHeight; demarrerDemo(); cadre(true); $("charge").style.opacity = 0; setTimeout(() => $("charge").remove(), 450);
    if (TEST) { window.__jeu = { S, sc, avance(s, d = 1 / 30) { for (let i = 0; i < s; i += d) pas(d); sc.dessiner(); etiquettes(); }, etat: () => ({ phase, T, p }) }; sc.dessiner(); } else requestAnimationFrame((t) => { av = t; image(t); });
  })();
})();

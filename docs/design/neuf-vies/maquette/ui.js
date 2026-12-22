// Les écrans, les commandes et la boucle de la maquette.
"use strict";
(function () {
  const $ = (id) => document.getElementById(id), { Partie } = window.Jeu9, { R, QUARTIERS } = window.Parcours9, son = window.Son9;
  const jeu = $("jeu"), toile = $("toile"), test = new URLSearchParams(location.search).has("test");
  const lire = (k, d) => { try { return JSON.parse(localStorage.getItem("neuf-vies:" + k)) ?? d; } catch { return d; } }, ecrire = (k, v) => { try { localStorage.setItem("neuf-vies:" + k, JSON.stringify(v)); } catch { /* rien */ } };
  // Scores d'exemple : sur le site, ce seront ceux des comptes.
  const AMIS = [{ id: "gorille", nom: "Le Gorille", y: 34 }, { id: "nain", nom: "Le Nain", y: 71 }, { id: "randonneur", nom: "Le Randonneur", y: 104 }, { id: "gobelin", nom: "Le Roi gobelin", y: 146 }, { id: "durag", nom: "Le Dealer", y: 198 }];
  const PHRASES = { ours: ["Y en a qui dorment !", "Chut !"], parrain: ["Tu sais qui je suis ?", "Encore toi ?"], nain: ["Oh, ça va le bruit ?", "File d'ici !"], gobelin: ["Est-ce que tu as une tour ?", "Pas sur mon toit !"] };
  const TETE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3.2 8.6 6a11 11 0 0 1 6.8 0L20 3.2c.8 2.6 1 5 .6 7.2.6 6-3.4 10-8.6 10s-9.200-4-8.600-10C3 8.200 3.200 5.800 4 3.200Z"/><circle cx="8.600" cy="12" r="1.350"/><circle cx="15.400" cy="12" r="1.350"/></svg>';
  $("vies").innerHTML = TETE.repeat(R.vies);

  const scene = window.Scene9.creer(toile);
  if (!scene) { $("panne").hidden = false; return; }
  let partie = null, mode = "accueil", pause = false, dernier = 0, reste = 0, qualite = Math.min(2, devicePixelRatio || 1), lent = 0, bulles = [], passes = new Set(), record = lire("record", 0), vus = new Set(lire("vus", [])), legende = 0;
  const cmd = { x: 0, saut: false }, touches = new Set();

  function mesurer() { const l = jeu.clientWidth, h = jeu.clientHeight; scene.taille(Math.round(l * qualite), Math.round(h * qualite)); jeu.classList.toggle("large", l / h > 0.85); }
  addEventListener("resize", mesurer);

  const montrer = (id) => { for (const e of document.querySelectorAll(".ecran")) e.classList.toggle("actif", e.id === id); jeu.classList.toggle("en-jeu", mode === "jeu"); };
  const marques = () => AMIS.map((a) => ({ ...a }));
  function vitrine() { mode = "accueil"; pause = false; partie = new Partie(3 + Math.floor(Math.random() * 40) * 7919, { demo: true }); scene.nouvelle(partie, []); mesurer(); scene.rendre(0, { fixe: true }); nettoyer(); montrer("e-accueil"); $("record").textContent = record ? `Ton record : ${record} m` : ""; const a = AMIS.find((x) => x.y > record) || AMIS[4]; $("abattre").innerHTML = `<img src="${window.MODELES[a.id].portrait}" alt="" width="34" height="34"><span>À battre : <b>${a.nom}</b>, ${a.y} m</span>`; }
  function jouer() {
    son.deverrouiller(); son.musique(true); son.effet("clic"); mode = "jeu"; pause = false; reste = 0; passes = new Set(); touches.clear(); lireTouches();
    partie = new Partie(test ? 7 : Math.floor(Math.random() * 1e9)); scene.nouvelle(partie, marques()); mesurer(); scene.rendre(0, { fixe: true }); nettoyer(); montrer(""); afficher(true);
    bulle("Habiboo !", () => [partie.c.x, partie.c.y + 2.5, 0], 1.8); if (!vus.has("saut")) indice("saut", 6);
    $("h-reperes").innerHTML = AMIS.map((a) => `<li data-id="${a.id}"><img src="${window.MODELES[a.id].portrait}" alt="" width="30" height="30"><span>${a.nom}<b>${a.y} m</b></span></li>`).join("");
  }
  const nettoyer = () => { for (const b of bulles) b.el.remove(); bulles = []; $("quartier").classList.remove("vu"); $("indice").hidden = true; $("h-reperes").innerHTML = ""; $("legende").classList.remove("vu"); };
  function finir() {
    mode = "fin"; const h = partie.haut, avant = record; son.musique(false); if (h > record) { record = h; ecrire("record", h); }
    $("f-haut").textContent = h; $("f-record").textContent = h > avant ? (avant ? `Nouveau record, ${h - avant} m de plus` : "Ton premier record") : `Ton record : ${record} m`;
    const liste = [...AMIS, { id: "chat", nom: "Toi", y: record, moi: true }].sort((a, b) => b.y - a.y), ap = [...AMIS].sort((a, b) => a.y - b.y).find((a) => a.y > h);
    $("f-suite").textContent = ap ? `Encore ${ap.y - h} m pour passer ${ap.nom.replace(/^Le /, "le ")}.` : "Personne n'est plus haut que toi.";
    $("f-liste").innerHTML = liste.map((a, i) => `<li${a.moi ? ' class="moi"' : ""}><i>${i + 1}</i><img src="${window.MODELES[a.id].portrait}" alt="" width="34" height="34"><span>${a.nom}</span><b>${a.y} m</b></li>`).join("");
    setTimeout(() => { if (mode === "fin") montrer("e-fin"); }, 900);
  }
  const suspendre = (oui) => { if (mode !== "jeu") return; pause = oui; montrer(oui ? "e-pause" : ""); touches.clear(); lireTouches(); };
  function aide(oui) { $("e-aide").classList.toggle("actif", oui); if (oui) { if (mode === "jeu") pause = true; $("aide-ok").focus({ preventScroll: true }); } else if (mode === "jeu" && !$("e-pause").classList.contains("actif")) pause = false; }

  // --- Pendant la partie ------------------------------------------------------------------------------
  let affiche = {};
  const mettre = (k, v, f) => { if (affiche[k] !== v) { affiche[k] = v; f(v); } };
  function afficher(tout) {
    if (tout) affiche = {};
    mettre("h", partie.haut, (v) => { $("haut").textContent = v; });
    mettre("v", partie.vies, (v) => { [...$("vies").children].forEach((e, i) => e.classList.toggle("perdue", i >= v)); $("vies").setAttribute("aria-label", `${v} vies`); });
    mettre("s", partie.sardines, (v) => { $("sardines").style.setProperty("--v", v / 10); $("n-sardines").textContent = v; });
  }
  const bulle = (texte, ou, duree = 1.6) => { const el = document.createElement("div"); el.className = "bulle"; el.textContent = texte; $("bulles").append(el); bulles.push({ el, ou, t: 0, d: duree }); };
  const INDICES = { saut: { doigt: "Les flèches pour courir, le gros bouton pour sauter", clavier: "Flèches pour courir, Espace pour sauter" }, mur: { doigt: "Accroché ! Appuie sur saut : il part en face tout seul", clavier: "Accroché ! Espace : il part en face tout seul" }, fragile: { doigt: "Ça craque : ne reste pas là", clavier: "Ça craque : ne reste pas là" }, savate: { doigt: "La lumière s'allume : une savate arrive", clavier: "La lumière s'allume : une savate arrive" }, perdue: { doigt: "Un chat t'a remonté. Il te reste deux vies", clavier: "Un chat t'a remonté. Il te reste deux vies" } };
  let finIndice = 0;
  function indice(k, d = 3.2) { if (vus.has(k) || mode !== "jeu") return; vus.add(k); ecrire("vus", [...vus]); $("indice").textContent = INDICES[k][matchMedia("(pointer:fine)").matches ? "clavier" : "doigt"]; $("indice").hidden = false; finIndice = performance.now() + d * 1000; }
  const LEGENDES = { saut: "Saute", mur: "Agrippe-toi", store: "Rebondis", fumee: "Vole avec la fumée", sardine: "10 sardines, une vie", allume: "Esquive la savate" };
  function evenements() {
    for (const e of partie.evts) {
      scene.evenement(e);
      if (mode === "accueil") { const l = LEGENDES[e.type]; if (l && legende <= 0 && $("legende").textContent !== l) { $("legende").textContent = l; $("legende").classList.add("vu"); legende = 1.7; } continue; }
      son.effet(e.type, e);
      if (e.type === "griffe") indice("mur"); if (e.type === "craque") indice("fragile");
      if (e.type === "allume") { indice("savate"); const p = PHRASES[["ours", "parrain", "nain", "gobelin"][e.s.qui]]; const s = e.s; bulle(p[Math.floor(Math.random() * p.length)], () => [s.x, s.y + 2.5, -1], 1.7); }
      if (e.type === "perdue") { if (e.vies === R.vies - 1) indice("perdue"); if (navigator.vibrate) navigator.vibrate(60); }
      if (e.type === "vie") bulle("Une vie de plus", () => [partie.c.x, partie.c.y + 2.6, 0], 1.5);
      if (e.type === "quartier") { $("quartier").innerHTML = `<b>${QUARTIERS[e.q].nom}</b>`; $("quartier").classList.remove("vu"); void $("quartier").offsetWidth; $("quartier").classList.add("vu"); }
      if (e.type === "fin") finir();
    }
    partie.evts = [];
  }
  function reperes(l, h) {
    for (const b of bulles) { const [x, y] = scene.projeter(...b.ou(), l, h), w = b.el.offsetWidth / 2 + 8; b.el.style.transform = `translate(${Math.max(w, Math.min(l - w, x))}px,${y}px) translate(-50%,-100%)`; b.el.classList.toggle("parti", b.t > b.d); }
    if (mode !== "jeu") return;
    for (const li of $("h-reperes").children) {
      const a = AMIS.find((k) => k.id === li.dataset.id), y = scene.projeter(0, a.y + 0.3, -1.2, l, h)[1]; li.style.transform = `translateY(${y}px) translateY(-50%)`; li.classList.toggle("gauche", partie.p.savates.some((s) => s.x > 0 && Math.abs(s.y + 1 - a.y) < 3)); li.style.visibility = y < 96 || y > h ? "hidden" : "";
      if (!passes.has(a.id) && partie.haut >= a.y) { passes.add(a.id); li.classList.add("passe"); li.querySelector("b").textContent = "Dépassé"; son.effet("depasse"); }
    }
  }
  function boucle(t) {
    requestAnimationFrame(boucle); if (test && !window.__libre) return; const brut = (t - dernier) / 1000; dernier = t; const dt = Math.min(0.05, brut);
    // La finesse de l'image baisse toute seule si l'appareil peine.
    if (!pause && brut < 0.2) { lent += (brut * 1000 - lent) * 0.04; if (lent > 24 && qualite > 1 && t > 4000) { qualite = Math.max(1, qualite - 0.35); lent = 12; mesurer(); } }
    image(dt);
  }
  function image(dt) {
    if (pause) return;
    reste += dt; while (reste >= 1 / 120) { partie.pas(1 / 120, cmd); reste -= 1 / 120; } evenements();
    if (mode === "accueil") { legende -= dt; if (legende < 0.3) $("legende").classList.remove("vu"); if (partie.t > 55) vitrine(); }
    if (mode === "jeu") { son.tendre(Math.max(0, 1 - (partie.c.y - partie.brume) / 9)); afficher(); if (!$("indice").hidden && performance.now() > finIndice) $("indice").hidden = true; }
    for (const b of bulles) b.t += dt; bulles = bulles.filter((b) => b.t < b.d + 0.25 || (b.el.remove(), false));
    scene.rendre(dt); reperes(jeu.clientWidth, jeu.clientHeight);
  }

  // --- Commandes : clavier, et trois boutons sous les pouces --------------------------------------------
  const CLES = { ArrowLeft: "g", KeyA: "g", ArrowRight: "d", KeyD: "d", ArrowUp: "s", KeyW: "s", Space: "s" };
  function lireTouches() { cmd.x = (touches.has("d") ? 1 : 0) - (touches.has("g") ? 1 : 0); cmd.saut = touches.has("s"); for (const [id, k] of [["b-g", "g"], ["b-d", "d"], ["b-s", "s"]]) $(id).classList.toggle("appuye", touches.has(k)); }
  addEventListener("keydown", (e) => {
    if (e.code === "Escape") { if ($("e-aide").classList.contains("actif")) aide(false); else if (mode === "jeu") suspendre(!pause); return; }
    if (mode === "jeu" && !pause && CLES[e.code]) { e.preventDefault(); jeu.classList.add("clavier"); touches.add(CLES[e.code]); lireTouches(); }
    else if (mode === "accueil" && e.code === "Space" && !e.repeat && e.target === document.body) { e.preventDefault(); jouer(); }
    else if (mode === "fin" && $("e-fin").classList.contains("actif") && e.code === "Space" && !e.repeat && e.target === document.body) { e.preventDefault(); jouer(); }
  });
  addEventListener("keyup", (e) => { if (CLES[e.code]) { touches.delete(CLES[e.code]); lireTouches(); } });
  addEventListener("blur", () => suspendre(true));
  // Le pouce gauche glisse d'une flèche à l'autre sans se lever ; toute la moitié droite saute.
  const doigts = new Map(), zone = (e) => { const r = jeu.getBoundingClientRect(), x = e.clientX - r.left, m = $("b-g").getBoundingClientRect(), d = $("b-d").getBoundingClientRect(); return x > r.width * 0.55 ? "s" : x < (m.right + d.left) / 2 - r.left ? "g" : "d"; };
  const tactile = (e) => { if (mode !== "jeu" || pause || (e.pointerType === "mouse" && !e.target.closest(".pouce"))) return; jeu.classList.remove("clavier"); const k = doigts.get(e.pointerId) === "s" ? "s" : zone(e); doigts.set(e.pointerId, k); touches.clear(); for (const v of doigts.values()) touches.add(v); lireTouches(); };
  $("commandes").addEventListener("pointerdown", (e) => { e.preventDefault(); $("commandes").setPointerCapture?.(e.pointerId); tactile(e); }); $("commandes").addEventListener("pointermove", (e) => { if (doigts.has(e.pointerId)) tactile(e); });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) $("commandes").addEventListener(n, (e) => { if (!doigts.delete(e.pointerId)) return; touches.clear(); for (const v of doigts.values()) touches.add(v); lireTouches(); });
  jeu.addEventListener("contextmenu", (e) => e.preventDefault());

  const clic = (id, f) => $(id).addEventListener("click", () => { son.deverrouiller(); son.effet("clic"); f(); });
  clic("jouer", jouer); clic("rejouer", jouer); clic("f-accueil", vitrine); clic("p-quitter", () => { son.musique(false); vitrine(); }); clic("b-pause", () => suspendre(true)); clic("reprendre", () => suspendre(false));
  clic("a-aide", () => aide(true)); clic("p-aide", () => aide(true)); clic("aide-ok", () => aide(false));
  const direSon = () => { $("p-son").textContent = son.reglages.son ? "Couper le son" : "Remettre le son"; }; clic("p-son", () => { son.regler({ son: !son.reglages.son }); direSon(); }); direSon();

  (async () => {
    await scene.charger("chat"); vitrine(); jeu.classList.add("pret"); requestAnimationFrame((t) => { dernier = t; boucle(t); });
    for (const id of ["nain", "ours", "parrain", "gobelin"]) await scene.charger(id);
    window.__pret = true;
  })();
  if (test) window.__nv = { image, scene, jouer, cmd, touches, finir, suspendre, aide, get partie() { return partie; } };
})();

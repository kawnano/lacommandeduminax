// La file, la partie : les écrans, les phases, les joueurs simulés. Le décor est dans scene.js, les règles dans regles.js.
// « ?test » arrête la boucle et donne window.__jeu.avance(secondes) pour dérouler la partie sans attendre.
"use strict";
(function () {
  const $ = (s) => document.getElementById(s), jeu = $("jeu"), IDS = Object.keys(MODELES).filter((i) => i !== "controleur"), TEST = /[?&]test/.test(location.search);
  const NOMS = { nain: "Le Nain", gobelin: "Le Roi gobelin", chat: "Le Chat", parrain: "Le Parrain", randonneur: "Le Randonneur", coureur: "Le Roi du mercato", gorille: "Le Gorille", ours: "L'Ours", durag: "Le Dealer" };
  const COCHE = '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.6 4.6L19 7.6"/></svg>', BOULON = '<path d="M12 1.8 20.8 6.9v10.2L12 22.2 3.2 17.1V6.9zM12 7.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8z"/>';
  const HAUT = '<svg viewBox="0 0 24 24"><path d="m5 15 7-7 7 7"/></svg>', BAS = '<svg viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg>';
  const sc = Scene.creer($("gl"));
  if (!sc) { $("charge").innerHTML = "<span>Cet appareil ne sait pas afficher la 3D.</span>"; return; }
  const S = sc.S, img = (id) => `<img class="tete" src="${MODELES[id].portrait}" alt="">`;
  S.calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let moi = "nain", nombre = 5, p = null, phase = "accueil", demo = false, finLe = null, duree = 30, tour = 0, vu = false, photo = null, surLaBoucle = false;

  // --- Une petite horloge de jeu : rien ne dépend de l'heure réelle ---
  let T = 0, file = [];
  const apres = (s, f) => { const n = tour; file.push({ t: T + s, f: () => n === tour && f() }); };
  const vers = (cle, v, d) => { const a = S[cle], t0 = T, n = tour, pas = () => { if (n !== tour) return; const u = Math.min(1, (T - t0) / d); S[cle] = a + (v - a) * (1 - Math.pow(1 - u, 3)); if (u < 1) file.push({ t: T + 0.001, f: pas }); }; pas(); };
  function horloge(dt) { T += dt; const pretes = file.filter((q) => q.t <= T); file = file.filter((q) => q.t > T); pretes.sort((a, b) => a.t - b.t).forEach((q) => q.f()); }

  // --- Les cadres : tout le train, du 1 au 100, dans la place libre ---
  function cadre(sec) {
    jeu.dataset.phase = phase; const L = S.l, H = S.h, grand = L >= 820 && H >= 520, couche = !grand && L > H, n = S.ordre.length || 5, pied = $("pied").offsetHeight, carte = $("carte").offsetHeight;
    const v = { cible: [0, 3, 0], lacet: 0, pente: 0.16, demiL: 3.3, demiH: 6, fov: 0.5, marges: [0, 0, 0, 0], vite: 3.2 }, G = grand ? 456 : 0;
    const train = () => { const a = sc.hautPlace(0), b = sc.hautPlace(n - 1); v.cible = [1.42, (a[1] + b[1]) / 2 + 0.68, (a[2] + b[2]) / 2]; v.demiL = 3.62; v.demiH = (b[1] - a[1]) * 0.565 + 2.75; };
    if (surLaBoucle) { v.cible = [sc.BOUCLE.x, 5.9, 8]; v.demiL = grand ? 11 : 7.2; v.demiH = 7.4; v.pente = 0.06; v.lacet = -0.12; v.marges = [phase === "fin" ? 0 : 60, 0, phase === "fin" ? 0 : 90, 0]; if (sec === undefined) sec = false; }
    else if (phase === "descente") { v.cible = [1.4, 5.4, 0]; v.demiL = 4.2; v.demiH = 5.6; v.pente = 0.03; v.lacet = 0.14; v.vite = 2.4; }
    else if (phase === "accueil") { train(); v.marges = grand ? [24, 20, 70, L * 0.36] : couche ? [6, 330, 6, 270] : [$("e-accueil").firstElementChild.offsetHeight + 22, 0, 142, 0]; if (grand) v.lacet = -0.08; }
    else if (phase === "salon") { v.cible = [sc.FORCE[0] - 1.6, 0.6, sc.FORCE[2] + 1]; v.demiL = 2.2; v.demiH = 2.3; v.marges = grand ? [60, 0, 60, 420] : couche ? [20, 380, 20, 0] : [60, 0, 330, 0]; v.lacet = 0.12; v.pente = 0.08; }
    else if (phase === "ecrire") { v.cible = [sc.FORCE[0] + 0.6, 3.55, sc.FORCE[2]]; v.demiL = 4.0; v.demiH = 5.2; v.pente = 0.04; v.lacet = 0.05; v.marges = grand ? [30, 0, 30, G] : couche ? [8, 368, 8, 250] : [carte + 78, 0, pied + 8, 0]; }
    else { train(); v.marges = grand ? [24, 0, 24, G] : couche ? [6, 368, 6, 262] : [carte + 76, 0, Math.max(pied, phase === "appel" ? 84 : 0) + 20, 0]; }
    sc.viser(v, sec);
  }

  // --- Le haut de l'écran ---
  function entete() { const m = p.manche; $("manche").textContent = `${m.numero}/${p.total}`; $("manche").setAttribute("aria-label", `Manche ${m.numero} sur ${p.total}`); $("carte").textContent = m.question; boulons(); }
  function boulons() { const b = $("boulons"); if (b.children.length !== p.depart) b.innerHTML = `<svg viewBox="0 0 24 24">${BOULON}</svg>`.repeat(p.depart); [...b.children].forEach((e, i) => e.toggleAttribute("data-perdu", i >= p.boulons)); b.setAttribute("aria-label", `${p.boulons} boulons sur ${p.depart}`); }
  const annoncer = (t) => { const a = $("annonce"); a.textContent = t || ""; a.classList.remove("entre"); if (t) { void a.offsetWidth; a.classList.add("entre"); } };
  const pied = (html) => { $("pied").innerHTML = html; };
  function chrono(s) { duree = s; finLe = s ? T + s : null; }
  function dessinerChrono() { const e = $("temps"); if (!e || !finLe) return; const r = Math.max(0, finLe - T), n = Math.ceil(r); e.style.setProperty("--r", r / duree); if (e.dataset.n !== String(n)) { e.dataset.n = n; e.firstChild.textContent = n; if (n <= 5 && n > 0) { e.dataset.presse = ""; Son.tic(); } } }
  /** Mon ticket : caché tant que je ne le touche pas (on partage parfois son écran). Le palet du jeu de force montre où il tombe. */
  function montrerTicket(oui) { vu = oui; const n = p.manche.tickets[moi]; for (const b of document.querySelectorAll(".ticket")) { b.setAttribute("aria-pressed", oui); b.setAttribute("aria-label", oui ? `Mon ticket : ${n}. Le cacher` : "Voir mon ticket"); b.innerHTML = oui ? n : b.id === "b-ticket" ? "?" : "<small>Voir mon<br>ticket</small>"; } S.paletBut = oui ? n / 100 : 0; if (oui && phase === "ecrire") Son.palet(); else Son.toucher(); }

  // --- Une manche ---
  function remettre() { sc.installer(p ? p.joueurs : IDS); Object.assign(S, { signes: 0, confettis: [], paletBut: 0, controleur: 1, siffle: false }); surLaBoucle = false; $("prets").innerHTML = ""; annoncer(); pied(""); chrono(0); vu = false; }
  function manche() {
    tour++; const m = Regles.manche(p); remettre(); S.moi = demo ? null : moi; sc.ecrireBouts(m.bas, m.haut); for (const j of p.joueurs) sc.ecrireTicket(j, m.tickets[j]);
    if (demo) return jouerDemo(m); entete(); ecrire(m);
  }

  /** J'écris une réponse qui va avec mon numéro. */
  function ecrire(m) {
    phase = "ecrire"; S.mode = "force"; let genre = "mot", choisi = null; chrono(45);
    const dessine = () => {
      pied(`<form class="plaque" id="f-reponse"><div class="seg" role="group" aria-label="Sorte de réponse">${[["mot", "Un mot"], ["membre", "Un membre"], ["oeuvre", "Une œuvre"]].map(([g, t]) => `<button type="button" data-g="${g}" aria-pressed="${g === genre}">${t}</button>`).join("")}</div>
      ${genre === "membre" ? `<div class="grille">${IDS.map((i) => `<button type="button" data-i="${i}" aria-label="${NOMS[i]}" aria-pressed="${choisi === i}">${img(i)}</button>`).join("")}</div>` : `<input class="champ" id="champ" maxlength="40" autocomplete="off" aria-label="Ta réponse" placeholder="${genre === "mot" ? "Ta réponse" : "Film, album, jeu"}">`}
      <div class="rang"><button type="button" class="ticket"></button><button class="b action" id="b-valider" disabled>Valider</button><div id="temps"><span></span></div></div></form>`);
      const f = $("f-reponse"), champ = $("champ"), ok = $("b-valider"), t = f.querySelector(".ticket"); t.onclick = () => montrerTicket(!vu); t.innerHTML = vu ? m.tickets[moi] : "<small>Voir mon<br>ticket</small>"; t.setAttribute("aria-pressed", vu); t.setAttribute("aria-label", vu ? "Cacher mon ticket" : "Voir mon ticket");
      f.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { genre = b.dataset.g; choisi = null; Son.toucher(); dessine(); }));
      f.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { choisi = b.dataset.i; Son.toucher(); dessine(); }));
      if (champ) champ.oninput = () => (ok.disabled = !champ.value.trim()); ok.disabled = !choisi;
      f.onsubmit = (e) => { e.preventDefault(); const r = genre === "membre" ? choisi && NOMS[choisi] : champ.value.trim(); if (!r) return; document.activeElement?.blur(); repondre(r); }; cadre();
    };
    const repondre = (r) => { m.reponses[moi] = r; Son.valide(); montrerTicket(false); chrono(0); let reste = Math.min(2, p.joueurs.length - 1); const dire = () => pied(`<div id="statut"><span>Encore ${reste}</span></div>`); dire(); cadre(); const f = () => { reste--; Son.toucher(); if (reste) { dire(); apres(0.7, f); } else ranger(m); }; apres(0.9, f); };
    dessine(); S.passe = () => repondre($("champ")?.value.trim() || (choisi ? NOMS[choisi] : "Rien trouvé"));
  }

  /** On se range : chacun ne bouge que sa propre place, en échangeant avec son voisin. */
  function ranger(m) {
    tour++; Regles.ranger(p); phase = "ranger"; S.mode = "train"; sc.installer(m.file); for (const j of m.file) sc.ecrireReponse(j, m.reponses[j]); vers("signes", 1, 0.5); $("prets").innerHTML = m.file.map((j) => `<i data-j="${j}" hidden>${COCHE}</i>`).join("");
    chrono(90); pied(`<div class="rang"><div id="temps"><span></span></div><button class="b fleche" id="b-haut" aria-label="Monter, vers 100">${HAUT}</button><button class="b fleche" id="b-bas" aria-label="Descendre, vers 1">${BAS}</button><button class="b action" id="b-place">Bien placé</button></div>`); montrerTicket(false); cadre(true); Son.cliquet();
    const autres = m.file.filter((j) => j !== moi), pas = {}, maj = () => {
      const i = m.file.indexOf(moi), pret = !!m.prets[moi]; $("b-haut").disabled = pret || i === m.file.length - 1; $("b-bas").disabled = pret || i === 0; const b = $("b-place"); b.className = pret ? "b" : "b action"; b.style.minHeight = "62px"; b.setAttribute("aria-pressed", pret); b.textContent = pret ? "Je rebouge" : "Bien placé";
      for (const e of $("prets").children) e.hidden = !m.prets[e.dataset.j]; if (m.file.every((j) => m.prets[j])) apres(0.6, () => phase === "ranger" && m.file.every((j) => m.prets[j]) && appel(m));
    };
    const bouger = (j, s) => { if (phase !== "ranger" || !Regles.bouger(p, j, s)) return false; sc.ranger(m.file); Son.saute(); maj(); return true; };
    S.bouge = (s) => !m.prets[moi] && bouger(moi, s); S.place = () => { if (phase !== "ranger") return; m.prets[moi] = !m.prets[moi]; m.prets[moi] ? Son.pret() : Son.toucher(); maj(); };
    $("b-haut").onclick = () => S.bouge(1); $("b-bas").onclick = () => S.bouge(-1); $("b-place").onclick = () => S.place();
    // Les joueurs simulés : l'un après l'autre, ils cherchent leur place, puis se disent bien placés.
    const vie = () => { if (phase !== "ranger") return; const veut = Regles.melanger(autres).filter((j) => Regles.envie(p, j) && (pas[j] || 0) < 9), dit = autres.filter((j) => !m.prets[j] && !veut.includes(j)); if (veut.length) { const j = veut[0]; pas[j] = (pas[j] || 0) + 1; bouger(j, Regles.envie(p, j)); } else if (dit.length) { m.prets[dit[0]] = true; Son.pret(); maj(); } apres(0.75 + Math.random() * 0.9, vie); }; apres(2.2, vie);
    S.passe = () => { m.file.forEach((j) => (m.prets[j] = true)); maj(); }; maj();
  }

  /** L'appel : les tickets se retournent un par un, du 1 vers le 100. Puis les nuls, puis le départ. */
  function appel(m) {
    tour++; phase = "appel"; chrono(0); $("prets").innerHTML = ""; if (!demo) { pied(""); cadre(); Son.sifflet(); } S.siffle = true; apres(0.5, () => (S.siffle = false)); const n = m.file.length, avant = p.boulons, nuls = Regles.verdict(p), apresCoup = p.boulons; p.boulons = avant;
    m.file.forEach((j, i) => apres(0.7 + i * 0.9, () => { S.gens[j].tourneBut = 1; if (!demo) Son.appel(i); })); let t = 0.7 + n * 0.9 + 0.3;
    nuls.forEach((j, i) => apres(t + i * 0.35, () => { S.gens[j].nulBut = 1; if (!demo) Son.nul(); }));
    if (nuls.length) apres(t + 0.25, () => { p.boulons = apresCoup; if (!demo) { boulons(); Son.boulon(); } sc.boulons(Math.min(avant, nuls.length)); }); else apres(t, () => { p.boulons = apresCoup; if (!demo) { boulons(); Son.parfait(); } });
    t += nuls.length ? 1.3 + nuls.length * 0.35 : 0.6; apres(t, () => descendre(m, nuls));
  }
  function descendre(m, nuls) {
    phase = demo ? "accueil" : "descente"; if (!demo) Son.cliquet(); vers("signes", 0, 0.35); if (!demo) cadre();
    apres(0.75, () => { S.roule = true; S.vitesse = 3; if (!demo) Son.descente(); });
    apres(1.35, () => { if (!demo) { prendrePhoto(); Son.photo(); } });
    apres(2.35, () => { surLaBoucle = true; cadre(true); });
    let restants = [...nuls]; const guette = () => { restants = restants.filter((j) => { if (sc.sSlot(S.gens[j].place) < sc.S_BOUCLE - 5) return true; sc.eject(j); if (!demo) Son.ejecte(); return false; }); if (restants.length) apres(0.03, guette); }; apres(2, guette);
    if (demo) return apres(6.2, () => demarrerDemo());
    apres(4.0, () => { phase = "verdict"; cadre(); annoncer(nuls.length ? (nuls.length > 1 ? `${nuls.length} nuls` : "1 nul") : "Tour parfait"); if (!nuls.length) { Son.parfait(); sc.confettis(sc.BOUCLE.x, 7, 10, 160); } });
    apres(5.2, () => { const fin = Regles.finie(p); pied(`<button class="b action" id="b-suite" style="width:100%">${fin ? "La photo" : "Manche suivante"}</button>`); $("b-suite").onclick = suite; });
  }
  /** La photo souvenir, prise pour de vrai dans la descente. */
  function prendrePhoto() { const v = S.vue, l = S.l, h = S.h, f = S.finesse, q = sc.hautPlace(0), r = sc.hautPlace(S.ordre.length - 1); S.l = 640; S.h = 480; S.finesse = 1; S.vue = { cible: [q[0] * 0.7 + r[0] * 0.3 + 0.2, q[1] * 0.6 + r[1] * 0.4 + 0.8, q[2]], lacet: 0.42, pente: 0.0, demiL: 3.4, demiH: Math.max(2.6, (r[1] - q[1]) * 0.55 + 1.2), fov: 0.7, marges: [0, 0, 0, 0] }; sc.dessiner(); const c = document.createElement("canvas"); c.width = 640; c.height = 480; c.getContext("2d").drawImage(sc.toile, 0, 0, 640, 480); photo = c.toDataURL("image/jpeg", 0.88); S.vue = v; S.l = l; S.h = h; S.finesse = f; sc.dessiner(); }
  function suite() { Son.toucher(); if (Regles.finie(p)) return finir(); manche(); }
  function finir() {
    tour++; annoncer(); pied(""); phase = "fin"; jeu.dataset.ecran = "fin"; surLaBoucle = true; $("f-titre").textContent = p.boulons > 0 ? "Terminus" : "Manège fermé"; $("f-photo").src = photo; const max = Math.max(0, ...Object.values(p.fois)), pire = p.joueurs.filter((j) => max && p.fois[j] === max).slice(0, 1);
    $("chiffres").innerHTML = `<li><b>${p.parfaits}</b>${p.parfaits > 1 ? "tours parfaits" : "tour parfait"}</li><li><b>${p.nuls}</b>${p.nuls > 1 ? "nuls" : "nul"}</li><li>${pire.length ? img(pire[0]) + "nul de la soirée" : `<b>${p.numero}</b>manches`}</li>`; cadre(true); Son.parfait();
  }

  // --- Les écrans ---
  const legende = (t) => { const l = $("legende"); l.classList.add("cache"); setTimeout(() => { if (demo) { l.textContent = t; l.classList.remove("cache"); } }, TEST ? 0 : 180); };
  function demarrerDemo() { demo = true; phase = "accueil"; jeu.dataset.ecran = "accueil"; const l = Regles.melanger(IDS).slice(0, 5); p = Regles.nouvelle(l, l[0]); manche(); }
  function jouerDemo(m) {
    // La démo : un train presque rangé, deux échanges, un oubli, et un éjecté.
    S.mode = "train"; const [, , , rep] = Regles.CARTES.find((c) => c[0] === m.question); const libre = Object.keys(rep).filter((r) => !Object.values(m.reponses).includes(r)); m.reponses[p.moi] = libre.sort((a, b) => Math.abs(rep[a] - m.tickets[p.moi]) - Math.abs(rep[b] - m.tickets[p.moi]))[0];
    m.file = [...p.joueurs].sort((a, b) => m.tickets[a] - m.tickets[b]); const f = m.file; [f[0], f[1]] = [f[1], f[0]]; [f[1], f[2]] = [f[2], f[1]]; [f[3], f[4]] = [f[4], f[3]]; sc.installer(f); f.forEach((j) => sc.ecrireReponse(j, m.reponses[j])); cadre(true); vers("signes", 1, 0.5); legende("Chacun répond selon son ticket");
    const ech = (i) => { [f[i], f[i + 1]] = [f[i + 1], f[i]]; sc.ranger(f); }; apres(2.6, () => { legende("On se range, du plus petit au plus grand"); ech(1); }); apres(3.6, () => ech(0)); apres(5, () => { legende("Les tickets se retournent"); appel(m); }); apres(5, () => {});
    const n = tour; file.push({ t: T + 10.4, f: () => demo && tour === n + 1 && legende("Mal placé : éjecté") });
  }
  function salon() {
    demo = false; tour++; p = null; phase = "salon"; jeu.dataset.ecran = "salon"; remettre(); S.mode = "seul"; $("legende").classList.add("cache"); montrerMoi(); cadre(true);
    $("s-nombre").innerHTML = [3, 5, 7, 9].map((n) => `<button aria-pressed="${n === nombre}">${n}</button>`).join(""); [...$("s-nombre").children].forEach((b) => (b.onclick = () => { nombre = +b.textContent; Son.toucher(); [...$("s-nombre").children].forEach((q) => q.setAttribute("aria-pressed", q === b)); }));
  }
  function montrerMoi() { S.moi = moi; $("s-nom").textContent = NOMS[moi]; $("s-grille").innerHTML = IDS.map((i) => `<button data-i="${i}" aria-label="${NOMS[i]}" aria-pressed="${i === moi}">${img(i)}</button>`).join(""); $("s-grille").querySelectorAll("button").forEach((b) => (b.onclick = () => { moi = b.dataset.i; Son.saute(); montrerMoi(); })); }
  function lancer() { demo = false; const l = [moi, ...Regles.melanger(IDS.filter((i) => i !== moi)).slice(0, nombre - 1)]; p = Regles.nouvelle(l, moi); jeu.dataset.ecran = "partie"; manche(); }

  $("b-jouer").onclick = () => { Son.reveiller(); Son.toucher(); salon(); }; $("b-lancer").onclick = () => { Son.reveiller(); Son.valide(); lancer(); }; $("b-rejouer").onclick = () => { Son.toucher(); lancer(); }; $("b-ticket").onclick = () => montrerTicket(!vu);
  $("b-aide").onclick = () => { $("aide").hidden = false; $("b-fermer").focus(); }; $("b-fermer").onclick = () => { $("aide").hidden = true; }; $("aide").onclick = (e) => { if (e.target === $("aide")) $("aide").hidden = true; };
  $("b-son").onclick = () => { const m = $("b-son").classList.toggle("muet"); Son.couper(m); $("b-son").setAttribute("aria-label", m ? "Remettre le son" : "Couper le son"); };

  // --- Bouger : les flèches, ou glisser son wagon vers le haut ou le bas ---
  const toile = $("gl"); let tient = null; const range = () => phase === "ranger" && !demo;
  const viserPlace = (y) => { const f = p.manche.file, i = f.indexOf(moi); let k = i, d = 1e9; f.forEach((_, n) => { const e = Math.abs(sc.ecranPlace(n).y - y); if (e < d) { d = e; k = n; } }); if (k !== i) S.bouge(Math.sign(k - i)); };
  toile.addEventListener("pointerdown", (e) => { if (!range()) return; const q = sc.ecranPlace(p.manche.file.indexOf(moi)); if (Math.abs(q.y - e.clientY) > 60) return; tient = 0; try { toile.setPointerCapture(e.pointerId); } catch {} });
  toile.addEventListener("pointermove", (e) => { if (tient === null || !range() || T - tient < 0.16) return; tient = T; viserPlace(e.clientY); }); for (const n of ["pointerup", "pointercancel"]) toile.addEventListener(n, () => (tient = null));
  addEventListener("keydown", (e) => { if (e.key === "Escape") $("aide").hidden = true; if (e.target.tagName === "INPUT" || !range()) return; if (e.key === "ArrowUp") { S.bouge(1); e.preventDefault(); } if (e.key === "ArrowDown") { S.bouge(-1); e.preventDefault(); } if (e.key === "Enter" && e.target.tagName !== "BUTTON") S.place(); });

  // --- La boucle ---
  addEventListener("resize", () => { S.l = jeu.clientWidth; S.h = jeu.clientHeight; cadre(true); });
  function pas(dt) { horloge(dt); if (finLe && T >= finLe) { finLe = null; S.passe && S.passe(); } sc.avancer(dt); }
  function etiquettes() { for (const e of $("prets").children) if (!e.hidden) { const q = sc.ecranPlace(S.gens[e.dataset.j].place); e.style.transform = `translate(${Math.max(4, q.x - 13)}px,${q.y - 22}px)`; } dessinerChrono(); }
  let av = 0, lent = 0, vite = 0; const FIN = Math.min(2, window.devicePixelRatio || 1); S.finesse = FIN;
  function image(t) {
    const brut = (t - av) / 1000; av = t; pas(Math.min(0.05, brut || 0.016)); sc.dessiner(); etiquettes();
    // L'image s'allège seule si l'appareil peine, et revient si tout va bien
    if (brut < 0.5) { if (brut > 1 / 34) { lent++; vite = 0; } else { vite++; lent = Math.max(0, lent - 0.5); } if (lent > 30 && S.finesse > 0.7) { S.finesse = Math.max(0.7, S.finesse * 0.82); lent = 0; } if (vite > 900 && S.finesse < FIN) { S.finesse = Math.min(FIN, S.finesse * 1.15); vite = 0; } }
    requestAnimationFrame(image);
  }
  (async () => {
    const tous = [...IDS, "controleur"]; let n = 0; await Promise.all([...tous.map(async (i) => { await sc.charger(i, MODELES[i].corps); $("charge").firstElementChild.style.setProperty("--p", (++n / tous.length) * 100 + "%"); }), document.fonts ? Promise.race([Promise.all([document.fonts.load('800 40px "Baloo 2"'), document.fonts.load('400 40px "Bungee"')]), new Promise((r) => setTimeout(r, 2500))]) : 0]);
    sc.peindreFixes(); S.l = jeu.clientWidth; S.h = jeu.clientHeight; demarrerDemo(); cadre(true); $("charge").style.opacity = 0; setTimeout(() => $("charge").remove(), 450);
    if (TEST) { window.__jeu = { S, sc, avance(s, d = 1 / 30) { for (let i = 0; i < s; i += d) pas(d); sc.dessiner(); etiquettes(); }, etat: () => ({ phase, T, p }) }; sc.dessiner(); } else requestAnimationFrame((t) => { av = t; image(t); });
  })();
})();

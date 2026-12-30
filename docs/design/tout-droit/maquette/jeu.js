/* Tout droit · le jeu : le doigt, l'horloge, les compteurs, la carte du bivouac, la sortie de la montagne. */
{
  const { R, Partie, Scene, Sons, robot, ICONES } = window; const $ = (id) => document.getElementById(id); const CLE = "tout-droit:partie";
  const lire = () => { try { return R.relire(JSON.parse(localStorage.getItem(CLE))); } catch { /* sans mémoire */ } return R.neuf(); };
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* sans mémoire */ } };
  let etat = lire(); if (!etat.percee && etat.m >= R.fin(etat)) etat.m = R.fin(etat) - 1;
  const sons = new Sons(); const calme = matchMedia("(prefers-reduced-motion: reduce)").matches; const toile = $("scene");
  let scene; try { scene = new Scene(toile, { garder: location.search.includes("essai") }); } catch (e) { console.error(e); $("panne").hidden = false; }
  if (scene) {
    let partie = new Partie(etat); scene.brancher(partie); const images = scene.images();
    let lieu = "mine", tenu = false, doigt = null, clavier = null, fonduA = 0, finesse = 1, der = 0, choisi = "force", montre = {}, tic = 0, avantTenu = false, region = "sentier", trouvee = null;
    const nombre = R.nombre;

    /* ---------- les compteurs ---------- */
    /* On ne montre que ce qui sert encore : les cailloux, les gemmes des pioches à venir, les edelweiss, les étoiles. */
    const imgSac = (i) => (i === "fleur" || i === "etoile" ? images[i] : i === 0 ? images.caillou : images.gemme(i - 1)); const nomSac = (i) => (i === "fleur" ? "Edelweiss" : i === "etoile" ? "Étoiles" : i ? R.minerai(i - 1).nom : "Cailloux");
    const compte = (i) => (i === "fleur" ? etat.fleurs : i === "etoile" ? etat.etoiles : i === 0 ? etat.cailloux : etat.gemmes[i - 1] || 0);
    const cles = () => { const l = [0]; for (let i = Math.max(etat.pioche, etat.vus - 4); i < etat.vus; i++) l.push(i + 1); if (etat.cueillies || etat.fleurs) l.push("fleur"); if (etat.etoiles) l.push("etoile"); return l; }; let sacsVus = "";
    function sacs(force) {
      const z = $("sacs"), l = cles(), k = l.join(); if (sacsVus !== k || force) { sacsVus = k; z.innerHTML = l.map((i) => `<div class="sac" title="${nomSac(i)}"><img alt="${nomSac(i)}" src="${imgSac(i)}"><span></span></div>`).join(""); if (force) montre = {}; placer(); }
      l.forEach((i, o) => { const v = Math.floor(compte(i)); const m = montre[i] ?? v; const w = force || Math.abs(v - m) < 1 ? v : m + (v - m) * 0.22; montre[i] = w; const t = nombre(w > v - 1 && w < v ? v : w); const s = z.children[o].lastChild; if (s.textContent !== t) s.textContent = t; });
    }
    let places = {}; const placer = () => { places = {}; cles().forEach((i, o) => { const r = $("sacs").children[o]?.firstChild.getBoundingClientRect(); if (r) places[i] = [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight]; }); };
    const sauter = (i) => { const e = $("sacs").children[Math.max(0, cles().indexOf(i))]; if (e && !e.classList.contains("saute")) { e.classList.add("saute"); setTimeout(() => e.classList.remove("saute"), 230); } };

    /* La montagne de profil : les couches qu'on traverse, le tunnel, le drapeau de l'autre côté. */
    const COUL = ["#7b4a2b", "#d98a45", "#8593ab", "#9fdcf2", "#8a55c9", "#4a2f31"];
    const teinter = (h, t) => "#" + [1, 3, 5].map((i, k) => Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * Math.pow(t[k], 0.8))).toString(16).padStart(2, "0")).join("");
    /** La silhouette d'une montagne, tirée de son nom : la même à chaque fois. Rend les roches et la crête. */
    function silhouette(mo, k) {
      let g = 7; for (const x of mo.nom) g = (g * 31 + x.charCodeAt(0)) % 9973; const h = () => ((g = (g * 137 + 71) % 9973) / 9973); const P = mo.nom === "Le pic du détour" ? [[0, 40], [16, 31], [32, 27], [50, 15], [64, 19], [84, 3], [100, 9], [118, 6], [136, 17], [152, 14], [170, 28], [184, 30], [200, 40]] : (() => { const s = 70 + h() * 60, haut = 1 + h() * 5; return Array.from({ length: 13 }, (_, i) => { const x = (i / 12) * 200; const u = x < s ? x / s : (200 - x) / (200 - s); return [x, i % 12 === 0 ? 40 : 40 - (40 - haut) * Math.pow(u, 0.85) + (i % 2 ? h() * 8 : 0)]; }); })();
      const a = (x) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [p, q] = P[i - 1], [s, d] = P[i]; return q + ((d - q) * (x - p)) / (s - p); } return 40; }; const L = 200 / R.PAR_MONTAGNE;
      return Array.from({ length: R.PAR_MONTAGNE }, (_, i) => { const ro = R.roche(k * R.PAR_MONTAGNE + i), d = i * L, f = d + L; const p = [[d, 41], [d, a(d)], ...P.filter(([x]) => x > d && x < f), [f, a(f)], [f, 41]]; return `<polygon points="${p.map((q) => q.map((v) => +v.toFixed(1)).join()).join(" ")}" fill="${teinter(COUL[ro.matiere], ro.teinte)}"/>`; }).join("") + `<polyline points="${P.map((q) => q.map((v) => +v.toFixed(1)).join()).join(" ")}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>`;
    }
    function profil() { $("profil").innerHTML = silhouette(etat.mont, etat.k) + `<path d="M0 36H200" stroke="#0008" stroke-width="5"/><path id="tunnel" d="M0 36H0" stroke="#ffcf1a" stroke-width="5"/><circle id="ici" cy="36" r="5" fill="#ffcf1a" stroke="#17130a" stroke-width="2"/>`; mVu = -1; }
    let mVu = -1; const metres = (m) => { if (Math.abs(m - mVu) < 0.01) return; mVu = m; $("metres").textContent = Math.floor(m + 0.02) + " m"; const x = Math.max(0, Math.min(1, (m - etat.base) / R.longueur(etat))) * 200; $("tunnel").setAttribute("d", `M0 36H${x}`); $("ici").setAttribute("cx", x); };
    const annoncer = (t) => { const a = $("annonce"); a.textContent = t; a.classList.remove("va"); void a.offsetWidth; a.classList.add("va"); };

    /* ---------- le doigt et le clavier ---------- */
    const point = (e) => { doigt = [e.clientX / innerWidth, e.clientY / innerHeight]; };
    toile.addEventListener("pointerdown", (e) => { if (e.button) return; sons.ouvrir(); point(e); clavier = null; if (lieu === "mine") { tenu = true; try { toile.setPointerCapture(e.pointerId); } catch { /* déjà parti */ } } });
    toile.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || tenu) { point(e); clavier = null; } });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) toile.addEventListener(n, (e) => { tenu = false; if (e.pointerType !== "mouse") doigt = null; });
    toile.addEventListener("contextmenu", (e) => e.preventDefault()); document.addEventListener("touchmove", (e) => { if (!e.target.closest("dialog, #monde, #choix")) e.preventDefault(); }, { passive: false });
    toile.tabIndex = 0;
    addEventListener("keydown", (e) => {
      if ($("feuille").open || $("tour").open) return; if (!$("globe").hidden) { $("globe").click(); return; } sons.ouvrir(); if (!$("forge").hidden) { fermerForge(); e.preventDefault(); return; }
      if (e.key === "Escape") return ouvrirReglages(); const f = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (lieu === "mine") { if (f) { const n = partie.mur; clavier = clavier || [Math.floor(n / 2), Math.floor(n / 2)]; clavier = [Math.max(0, Math.min(n - 1, clavier[0] + f[0])), Math.max(0, Math.min(n - 1, clavier[1] + f[1]))]; doigt = null; e.preventDefault(); } if (e.key === " ") { tenu = true; if (!doigt && !clavier) clavier = [Math.floor(partie.mur / 2), Math.floor(partie.mur / 2)]; e.preventDefault(); } }
      else if (lieu === "camp" && (e.key === " " || e.key === "Enter") && (document.activeElement === document.body || document.activeElement === toile)) { e.preventDefault(); if (!e.repeat) partir(); }
    });
    addEventListener("keyup", (e) => { if (e.key === " ") tenu = false; }); addEventListener("blur", () => (tenu = false));
    function visee() { if (doigt) return scene.viser(...doigt); if (clavier) { const b = partie.devant(...clavier); if (!b) { const q = scene.viser(...clavierEcran()); return q; } const p = scene.lieu(b); return { b, p: [p[0], p[1], p[2] + 0.5] }; } return null; }
    const clavierEcran = () => { const n = partie.mur; const p = scene.versPage([clavier[0] - (n - 1) / 2, clavier[1], -etat.m + 0.5], 1, 1); return p; };

    /* ---------- l'horloge ---------- */
    function image(t) {
      requestAnimationFrame(image); const brut = Math.min(0.25, (t - der) / 1000 || 0.016); der = t; if (window.gele) return; pas(brut);
      // Un appareil qui peine reçoit une image un peu moins fine, jamais un jeu qui saccade. Si ça ne change rien (30 images par seconde imposées), on rend la finesse.
      if (lieu === "mine" && !document.hidden && brut < 0.2) { mes.t += brut; if (++mes.n === 45) { const m = mes.t / 45; mes.t = mes.n = 0; if (mes.avant && m > mes.avant * 0.93) { finesse = mes.fin; mes.stop = true; } mes.avant = 0; if (!mes.stop && m > 0.0225 && finesse > 0.55) { mes.avant = m; mes.fin = finesse; finesse *= 0.82; } } }
    }
    const mes = { t: 0, n: 0, avant: 0, fin: 1, stop: false };
    let saute = 0;
    function pas(brut) {
      const dt = Math.min(brut, 0.05); if (lieu === "trouve") return sons.musique(); if (lieu === "camp" || lieu === "sortie") { sons.musique(); sacs(); if (lieu === "camp") return; if (saute++ % 4) return; }
      let v = null, etatV = { regard: [0, 0], vise: null, phase: 0, sacs: places };
      if (lieu === "mine") {
        v = visee(); if (tenu && !avantTenu && partie.attente <= 0) partie.attente = 0.07; avantTenu = tenu; const eu = tenu && v; partie.avancer(scene.pause > 0 ? dt * 0.35 : dt, eu ? v.b : null, eu ? scene.surFaible(v) : false);
        for (const ev of partie.evts) { scene.lire(ev); sons.lire(ev, partie.mur); suivre(ev); } partie.evts.length = 0; if (partie.finie && lieu === "mine") finSortie();
        const s = partie.s, per = s.periode / (1 + s.elan * partie.elan); etatV.phase = Math.max(0, Math.min(1, 1 - partie.attente / per)); etatV.vise = tenu ? v : null; if (doigt) etatV.regard = [doigt[0] * 2 - 1, 1 - doigt[1] * 2];
        const u = partie.reste / partie.lampeMax; const presse = partie.partie && partie.reste < 4; $("lampe").firstChild.style.transform = `scaleX(${Math.max(0, u)})`; $("lampe").classList.toggle("presse", presse); etatV.vacille = presse && partie.reste < 2.2; scene.mo.iris = presse ? 0.72 + (partie.reste / 4) * 0.55 : 1.6; if (presse && Math.ceil(partie.reste) !== tic) { tic = Math.ceil(partie.reste); sons.jouer("clic", { f: 0.28, h: 0.75 }); } sons.musique(); if (scene.lampe < 1) scene.lampe = Math.min(1, scene.lampe + dt * 3.5);
      } else if (lieu === "fondu") { fonduA += dt; const q = Math.min(1, fonduA / 0.55); scene.lampe = 1 - q * 0.93; scene.mo.iris = 0.72 * (1 - q * 0.85); if (fonduA > 0.8) camper(); }
      else if (lieu === "perce") { fonduA += dt; const q = Math.min(1, fonduA / 1.5); scene.mo.voile = [q * q * 1.1, q * q * 1.05, q * q * 0.95]; if (fonduA > 1.55) dehors(); }
      scene.arrivees.length = 0; scene.avancer(dt, etatV); for (const a of scene.arrivees) { sauter(a === 999 ? "fleur" : a < 0 ? 0 : a + 1); sons.ramasser(a >= 0, sons.degre); } sacs(); metres(scene.cam);
      const d = Math.min(devicePixelRatio || 1, 2) * finesse; scene.dessiner(innerWidth * d, innerHeight * d, dt, etatV);
    }
    function suivre(ev) {
      if (ev.t === "depart") $("titre").classList.add("parti"); else if (ev.t === "couche") annoncer(R.roche(ev.c).nom);
      else if (ev.t === "porte") { trouvee = ev.arbre; const a = R.ARBRES.find((o) => o.id === ev.arbre); aller("trouve"); tenu = false; setTimeout(() => montrer({ css: a.css, icone: ev.arbre, titre: a.nom, dit: a.dit, note: "Une nouvelle carte t'attend au bivouac", puis: () => { if (lieu === "trouve") aller("mine"); } }), 520); }
      else if (ev.t === "comete") annoncer("Comète");
      else if (ev.t === "boum" && navigator.vibrate) navigator.vibrate(40); else if (ev.t === "casse" && ev.par === "pioche" && navigator.vibrate) navigator.vibrate(9);
    }
    const aller = (l) => { lieu = l; document.body.dataset.lieu = l === "fondu" || l === "perce" || l === "trouve" ? "mine" : l; sons.lieu = l === "camp" ? "camp" : "mine"; };
    let gagnees = 0;
    function finSortie() {
      tenu = false; etat.sorties++; fonduA = 0; $("lampe").classList.remove("presse"); if (etat.m >= partie.fin) { etat.percee = true; const ciel = R.trouve(etat, "ciel"); gagnees = R.percer(etat); if (!ciel) trouvee = "ciel"; etat.choix = R.proposer(etat, Math.random); garder(); aller("perce"); [0, 2, 3, 5, 7, 8, 10].forEach((d, i) => sons.jouer("cloche", { f: 0.4, h: window.degreSon(d), dans: 0.1 + i * 0.12, min: 0, e: 2 })); return; } garder(); aller("fondu");
    }

    /* ---------- le bivouac : une grande carte, une page par arbre ---------- */
    let vus = new Set(); const arbre = (id) => R.ARBRES.find((a) => a.id === id); const noeuds = (a) => R.NOEUDS.filter((n) => n.a === a && R.visible(etat, n));
    const conseil = (a) => { const l = noeuds(a); return (l.filter((n) => R.peut(etat, n.id)).sort((x, y) => R.prix(etat, x.id) - R.prix(etat, y.id))[0] || l.filter((n) => !R.plein(etat, n.id) && !R.ferme(etat, n.id)).sort((x, y) => R.prix(etat, x.id) - R.prix(etat, y.id))[0] || l[0])?.id || null; };
    function camper() {
      aller("camp"); $("camp").hidden = false; sacs(true); metres(etat.m); const g = partie.gains; const lignes = [[0, g.cailloux], ...Array.from(g.gemmes, (n, i) => [i + 1, n || 0]).filter(([i, n]) => n && i > etat.pioche).slice(-3), ["fleur", g.fleurs]].filter(([, n]) => n > 0);
      const b = $("bilan"); b.hidden = !g.casses; b.classList.remove("va"); void b.offsetWidth; b.classList.add("va"); const plus = etat.m - g.m0;
      b.innerHTML = `<span>${plus || !etat.tetu ? `+${plus} m` : `Têtu : force x ${String(Math.round(Math.pow(1.3, etat.tetu) * 10) / 10).replace(".", ",")}`}</span>` + lignes.map(([i, n]) => `<span data-n="${n}">+<em>0</em><img alt="${nomSac(i)}" src="${imgSac(i)}"></span>`).join("");
      const t0 = performance.now(), els = [...b.querySelectorAll("[data-n]")]; let der = -1; if (els.length) (function monte() { const u = calme ? 1 : Math.min(1, (performance.now() - t0) / 620); els.forEach((e) => (e.querySelector("em").textContent = nombre(e.dataset.n * u))); const k = Math.floor(u * 9); if (k !== der && !calme) { der = k; sons.jouer("bois", { f: 0.13, h: 1.4 + k * 0.05, min: 0.03 }); } if (u < 1 && lieu === "camp") requestAnimationFrame(monte); })();
      if (trouvee) { region = trouvee; choisi = conseil(region); } else if (peutForger()) { region = "sentier"; choisi = "pioche"; } else if (etat.tetu === 3 && R.gainEtoiles(etat)) { region = "ciel"; choisi = "tour"; } else if (!choisi || !achetable(choisi)) choisi = conseil(region) || "force"; dessinerMonde(); allerRegion(region, true); trouvee = null;
    }
    const peutForger = () => R.peutForger(etat); const achetable = (id) => (id === "pioche" ? peutForger() : id === "tour" ? false : R.peut(etat, id));
    let grille = null;
    function placerCarte() {
      const r = $("carte").getBoundingClientRect(); const couche = r.width / r.height > 1.25; const nx = couche ? 6 : 5, ny = couche ? 5 : 6; const px = Math.min((r.width - 14) / (nx - 0.1), 150), py = Math.min((r.height - 22) / (ny - 0.1), 122); const x0 = (r.width - px * nx) / 2, y0 = (r.height - py * ny) / 2;
      grille = { t: Math.max(32, Math.min(72, Math.min(px, py) * 0.7)), pos: (n) => { const [a, b] = couche ? [n.y, n.x] : [n.x, n.y]; return [x0 + (a + 0.5) * px, y0 + (b + 0.5) * py]; } };
    }
    const PIOCHE = { id: "pioche", x: 2, y: 2.68 }, TERRE = { id: "tour", x: 2, y: 2.25 }; const aBout = () => etat.tetu >= 3 && R.gainEtoiles(etat) > 0; const chez = (id) => (id === "pioche" ? "sentier" : id === "tour" ? "ciel" : R.PAR_ID[id].a);
    function dessinerMonde() { dessinerPlan(); detail(); placerCarte(); for (const a of R.ARBRES) dessinerRegion(a.id); }
    function dessinerRegion(a, tape) {
      const z = $("monde").querySelector(`[data-a="${a}"]`), g = grille; const connue = R.trouve(etat, a); z.classList.toggle("brume", !connue); if (!connue) { z.querySelector(".arrets").innerHTML = `<div class="inconnue"><b>?</b><span>${arbre(a).ou}</span></div>`; z.querySelector(".sentiers").innerHTML = ""; return; }
      const l = noeuds(a), c = 2 * Math.PI * 24; let s = "", h = ""; const droit = a === "ciel" || a === "grotte";
      const trait = (p, q, cl, i) => { const [x, y] = g.pos(p), [w, v] = g.pos(q); const mx = (x + w) / 2 + (droit ? 0 : (v - y) * (i % 2 ? 0.16 : -0.14)), my = (y + v) / 2 - (droit ? 0 : (w - x) * (i % 2 ? 0.16 : -0.14)); const d = `M${x} ${y}Q${mx} ${my} ${w} ${v}`; return cl === "fait" ? `<path class="fond" d="${d}"/><path class="fait" d="${d}"/>` : `<path class="${cl}" d="${d}"/>`; };
      l.forEach((n, i) => { if (n.de || a === "sentier") s += trait(n.de ? R.PAR_ID[n.de] : PIOCHE, n, R.niv(etat, n.id) > 0 ? "fait" : R.ferme(etat, n.id) ? "coupe" : "afaire", i); });
      for (const n of l) {
        const k = R.niv(etat, n.id), [x, y] = g.pos(n), fin = R.maxi(etat, n.id) < Infinity; const cl = ["arret", k && "pris", R.plein(etat, n.id) && "plein", R.peut(etat, n.id) && "peut", R.ferme(etat, n.id) && "ferme", !fin && "sansfin", choisi === n.id && "la", !vus.has(n.id) && "neuf", tape === n.id && "tape"].filter(Boolean).join(" ");
        h += `<button class="${cl}" data-id="${n.id}" style="left:${x}px;top:${y}px;--t:${g.t}px" aria-label="${n.nom}, niveau ${k}${fin ? " sur " + R.maxi(etat, n.id) : ""}"><svg class="tour" viewBox="0 0 56 56"><circle cx="28" cy="28" r="24" stroke-dasharray="${fin ? (c * k) / R.maxi(etat, n.id) : 0} ${c}"/></svg><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${ICONES[n.id]}"/></svg>${!fin && k ? `<small>${k}</small>` : ""}</button>`; vus.add(n.id);
        if (n.ou && n.id < n.ou) { const [w, v] = g.pos(R.PAR_ID[n.ou]); h += `<i class="ou" style="left:${(x + w) / 2}px;top:${(y + v) / 2}px">ou</i>`; }
      }
      if (a === "sentier") { const p = R.suivante(etat), [x, y] = g.pos(PIOCHE); h += `<button class="arret pioche ${peutForger() ? "peut" : "pris"} ${choisi === "pioche" ? "la" : ""}" data-id="pioche" style="left:${x}px;top:${y}px;--t:${g.t}px" aria-label="${R.pioche(etat.pioche).nom}"><img alt="" src="${images.pioche(etat.pioche)}">${etat.vus > p.prix[0] ? `<small>${Math.min(etat.gemmes[p.prix[0]] || 0, p.prix[1])}/${p.prix[1]}</small>` : ""}</button>`; }
      if (a === "ciel") { const [x, y] = g.pos(TERRE), n = R.gainEtoiles(etat); h += `<button class="arret planete ${aBout() ? "peut" : "pris"} ${choisi === "tour" ? "la" : ""}" data-id="tour" style="left:${x}px;top:${y}px;--t:${g.t}px" aria-label="Le tour de la Terre"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#2f86d6"/><path fill="#5fc267" d="${ICONES.terre.slice(ICONES.terre.indexOf("zM") + 1)}"/></svg>${n ? `<small>+${nombre(n)}</small>` : ""}</button>`; }
      const f = document.activeElement?.dataset?.id; z.querySelector(".sentiers").innerHTML = s; z.querySelector(".arrets").innerHTML = h; if (f) z.querySelector(`[data-id="${f}"]`)?.focus({ preventScroll: true });
    }
    /** Les onglets : cachés tant qu'il n'y a qu'une carte. Un point : quelque chose à acheter. */
    function dessinerPlan() {
      const p = $("plan"); p.hidden = etat.arbres.length < 2; $("monde").classList.toggle("seule", p.hidden);
      p.innerHTML = R.ARBRES.map((a) => { const k = R.trouve(etat, a.id); const du = k && (noeuds(a.id).some((n) => R.peut(etat, n.id)) || (a.id === "sentier" && peutForger()) || (a.id === "ciel" && aBout())); return `<button data-a="${a.id}" class="${[k || "inconnu", region === a.id && "la", du && "du"].filter((x) => typeof x === "string").join(" ")}" aria-label="${k ? a.nom : "Carte à découvrir"}" aria-pressed="${region === a.id}">${k ? `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${ICONES[a.id]}"/></svg>` : "?"}</button>`; }).join("");
    }
    let parNous = 0;
    function allerRegion(a, vite) { region = a; const m = $("monde"), i = R.ARBRES.findIndex((o) => o.id === a); parNous = performance.now(); m.scrollTo({ left: i * m.clientWidth, behavior: vite || calme ? "instant" : "smooth" }); if (!choisi || chez(choisi) !== a) choisi = R.trouve(etat, a) ? conseil(a) : null; for (const o of R.ARBRES) dessinerRegion(o.id); dessinerPlan(); detail(); }
    $("monde").addEventListener("scroll", () => { if (performance.now() - parNous < 700) return; const m = $("monde"), a = R.ARBRES[Math.round(m.scrollLeft / m.clientWidth)]; if (a && a.id !== region) { region = a.id; sons.jouer("papier", { f: 0.25, h: 0.9 }); if (!choisi || chez(choisi) !== region) choisi = R.trouve(etat, region) ? conseil(region) : null; for (const o of R.ARBRES) dessinerRegion(o.id); dessinerPlan(); detail(); } });
    $("plan").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.dataset.a === region) return; sons.ouvrir(); sons.jouer("papier", { f: 0.35, h: 0.9 }); allerRegion(b.dataset.a); });
    function detail() {
      const d = $("detail"); if (!R.trouve(etat, region)) { d.innerHTML = `<h2>Carte inconnue</h2><p>${region === "ciel" ? "Perce deux montagnes pour la voir." : "Une porte la cache dans la roche."}</p>`; return; }
      if (choisi === "pioche") { const p = R.suivante(etat), connu = etat.vus > p.prix[0]; d.innerHTML = connu ? `<h2>${p.nom}</h2><p>${p.dit}</p><button id="acheter" aria-disabled="${!peutForger()}"><img alt="${R.minerai(p.prix[0]).nom}" src="${images.gemme(p.prix[0])}">${etat.gemmes[p.prix[0]] || 0} / ${p.prix[1]}</button>` : `<h2>${R.pioche(etat.pioche).nom}</h2><p>La prochaine demande une gemme que tu n'as pas encore vue.</p>`; return; }
      if (choisi === "tour") { const n = R.gainEtoiles(etat); d.innerHTML = `<h2>Le tour de la Terre</h2>` + (n ? `<p>Repars du début avec des étoiles. Plus tu vas loin avant, plus tu en gagnes.</p><button id="acheter"><img alt="étoiles" src="${images.etoile}">+${nombre(n)}</button>` : `<p>Va jusqu'à <b>${R.metre({ ...etat, k: 2, base: etat.k === 2 ? etat.base : etat.base + R.longueur(etat) }, R.TOUR_DES + 0.01)} m</b> pour gagner des étoiles.</p>`); return; }
      if (!choisi) { d.innerHTML = ""; return; } const n = R.PAR_ID[choisi], k = R.niv(etat, choisi), plein = R.plein(etat, choisi), f = n.dit[1]; if (R.ferme(etat, choisi)) { d.innerHTML = `<h2>${n.nom}</h2><p>Fermé jusqu'au prochain tour de la Terre : tu as pris « ${R.PAR_ID[n.ou].nom} ».</p>`; return; }
      const sou = R.bourse(choisi), cher = sou === "cailloux" ? images.caillou : sou === "fleurs" ? images.fleur : images.etoile, rang = Math.max(etat.k, etat.loin || 0) + 2; d.innerHTML = `<h2>${n.nom}</h2><p>${n.dit[0]} <b>${f(n.val(k))}${plein ? "" : " \u2192 " + f(n.val(k + 1))}</b></p>` + (plein ? `<p>Au maximum${n.plus ? ` jusqu'à la ${rang}<sup>e</sup> montagne` : ""}</p>` : `<button id="acheter" aria-disabled="${!R.peut(etat, choisi)}"><img alt="${sou}" src="${cher}">${nombre(R.prix(etat, choisi))}</button>`);
    }
    function acheter() {
      if (choisi === "tour") return demanderTour();
      if (choisi === "pioche") { if (!R.forger(etat)) return sons.jouer("bois", { f: 0.4, h: 0.6 }); garder(); sacs(); const p = R.pioche(etat.pioche); montrer({ css: R.minerai(p.prix[0]).css, img: images.pioche(etat.pioche), titre: p.nom, dit: p.dit }); dessinerMonde(); return; }
      if (!choisi || !R.acheter(etat, choisi)) return sons.jouer("bois", { f: 0.4, h: 0.6 }); const k = R.niv(etat, choisi); sons.jouer("papier", { f: 0.5 }); sons.jouer("bois", { f: 0.7, h: 0.9 }); [0, 2, 4].forEach((d, i) => sons.jouer("lame", { f: 0.42, h: window.degreSon(((k - 1) % 5) + d + 2), dans: 0.03 + i * 0.06, min: 0 })); garder(); dessinerRegion(region, choisi); dessinerPlan(); detail();
    }
    $("monde").addEventListener("click", (e) => { const b = e.target.closest(".arret"); if (!b) return; sons.ouvrir(); if (choisi === b.dataset.id) return acheter(); choisi = b.dataset.id; sons.jouer("papier", { f: 0.3, h: 1.2 }); dessinerRegion(region); detail(); });
    $("detail").addEventListener("click", (e) => { if (e.target.closest("#acheter")) { sons.ouvrir(); acheter(); } });

    /* En grand : la pioche neuve, la carte trouvée. */
    let forgeA = 0, apres = null;
    function montrer({ css, img, icone, titre, dit, note, puis }) { const z = $("forge"); z.style.setProperty("--c", css + "aa"); z.style.setProperty("--vif", css); z.querySelector(".objet").innerHTML = img ? `<img alt="" src="${img}">` : `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${ICONES[icone]}"/></svg>`; z.classList.toggle("carte", !img); z.querySelector("h2").textContent = titre; z.querySelector("p").textContent = dit; z.querySelector("small").textContent = note || ""; z.hidden = false; apres = puis; forgeA = performance.now(); sons.jouer("fer", { f: 0.9, h: 0.7, e: 2 }); [0, 2, 4, 5, 7, 9].forEach((d, i) => sons.jouer("cloche", { f: 0.4, h: window.degreSon(d), dans: 0.12 + i * 0.075, min: 0, e: 2 })); }
    function fermerForge() { if (performance.now() - forgeA < 450) return; $("forge").hidden = true; const f = apres; apres = null; if (f) f(); } $("forge").addEventListener("click", fermerForge);

    /* Le tour de la Terre : on demande, puis le Randonneur marche sur le globe et on repart. */
    function demanderTour() { const n = R.gainEtoiles(etat); if (!n) return sons.jouer("bois", { f: 0.4, h: 0.6 }); $("t-oui").innerHTML = `Faire le tour <span>+${nombre(n)}<img alt="étoiles" src="${images.etoile}"></span>`; $("tour").showModal(); }
    $("t-non").addEventListener("click", () => $("tour").close());
    $("t-oui").addEventListener("click", () => {
      $("tour").close(); const m = etat.m, g = R.tourner(etat, R.proposer(etat, Math.random)[0]); if (!g) return; etat.mont.trait = "calme"; reprendre(); const z = $("globe"); z.hidden = false; aller("trouve"); $("camp").hidden = true; let pret = false;
      z.querySelector("h2").textContent = "Tour de la Terre"; z.querySelector("p").textContent = "À force d'aller tout droit, on revient au départ."; const b = z.querySelector(".gain"); b.innerHTML = ""; [0, 2, 4, 5, 7, 9, 12, 14].forEach((d, i) => sons.jouer("cloche", { f: 0.36, h: window.degreSon(d), dans: 0.3 + i * 0.22, min: 0, e: 2 })); for (let i = 0; i < 9; i++) sons.jouer("pas", { f: 0.5, dans: 0.2 + i * 0.25, min: 0 });
      setTimeout(() => { pret = true; b.innerHTML = `+${nombre(g)}<img alt="étoiles" src="${images.etoile}"><small>Force et cailloux x ${nombre(R.elanTour(etat))}</small>`; [0, 4, 7].forEach((d, i) => sons.jouer("lame", { f: 0.6, h: window.degreSon(d + 5), dans: i * 0.08, min: 0, e: 2 })); }, calme ? 200 : 2300);
      z.onclick = () => { if (!pret) return; z.hidden = true; z.onclick = null; region = "ciel"; choisi = conseil("ciel"); partie.gains.m0 = 0; $("titre").classList.add("parti"); camper(); }; void m;
    });
    $("globe").querySelector("svg").innerHTML = [0, 200].map((d) => `<g transform="translate(${d})" fill="#5fc267"><path d="M12 40c14-14 40-12 46 4s-14 18-10 34 14 20 6 44-20 30-24 8 4-26-6-40-26-34-12-50z"/><path d="M96 30c20-12 60-10 74 6s-6 26-18 30-6 26-16 44-22 22-26 2 6-28-8-38-22-34-6-44z"/><path d="M150 128c10-6 26-2 28 10s-18 18-26 12-10-16-2-22z"/><path d="M60 180c30-10 90-8 110 4l-10 16H66z" fill="#eef7ff"/><path d="M40 0h120l-20 12c-30 6-60 4-84-2z" fill="#eef7ff"/></g>`).join("");

    /* Le fond de carte : un relief tiré au hasard, ses courbes de niveau, la forêt, un lac. */
    function papier() {
      const c = Object.assign(document.createElement("canvas"), { width: 860, height: 860 }), W = c.width, H = c.height, e = 1; const x = c.getContext("2d"), im = x.createImageData(W, H);
      const h1 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; const br = (a, b) => { const i = Math.floor(a), j = Math.floor(b); let f = a - i, g = b - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h1(i, j) * (1 - f) + h1(i + 1, j) * f) * (1 - g) + (h1(i, j + 1) * (1 - f) + h1(i + 1, j + 1) * f) * g; };
      const k = 1 / (150 * e); const haut = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = i * k, b = j * k; haut[j * W + i] = br(a, b) * 0.62 + br(a * 2.1 + 5, b * 2.1) * 0.25 + br(a * 4.3, b * 4.3 + 9) * 0.1 + br(a * 9, b * 9) * 0.03; }
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = j * W + i, v = haut[o], dx = (i < W - 1 ? haut[o + 1] : v) - (i ? haut[o - 1] : v), dy = (j < H - 1 ? haut[o + W] : v) - (j ? haut[o - W] : v); const pente = Math.hypot(dx, dy) / 2 + 1e-5; const ombre = Math.max(-0.1, Math.min(0.08, (-dx - dy) * 7 * e)); let R_ = 243, V = 241, B = 220; const foret = Math.max(0, Math.min(1, (0.53 - v) * 14)); R_ += (207 - R_) * foret; V += (226 - V) * foret; B += (176 - B) * foret; const lac = v < 0.265 ? 1 : 0; if (lac) { R_ = 160; V = 212; B = 233; }
        if (!lac) { const q = v * 26, d = Math.abs(q - Math.round(q)) / (pente * 26); const gros = Math.round(q) % 5 === 0; const l = Math.max(0, Math.min(1, (gros ? 1.25 : 0.75) * e - d + 0.4)) * (gros ? 0.6 : 0.34); R_ += (178 - R_) * l; V += (112 - V) * l; B += (52 - B) * l; } const s = 1 + ombre; im.data[o * 4] = R_ * s; im.data[o * 4 + 1] = V * s; im.data[o * 4 + 2] = B * s; im.data[o * 4 + 3] = 255; }
      x.putImageData(im, 0, 0); c.toBlob((b) => document.documentElement.style.setProperty("--relief", `url(${URL.createObjectURL(b)})`), "image/jpeg", 0.9);
    }
    $("monde").innerHTML = R.ARBRES.map((a) => `<section class="region" data-a="${a.id}" aria-label="${a.nom}"><div class="fondcarte"></div><svg class="sentiers"></svg><div class="arrets"></div></section>`).join("");
    function partir() { if (lieu !== "camp") return; sons.ouvrir(); $("camp").hidden = true; $("forge").hidden = true; partie.preparer(); scene.brancher(partie); scene.lampe = 0.05; scene.eclats = []; scene.butin = []; scene.mo.iris = 1.6; doigt = null; clavier = null; tenu = false; tic = 0; aller("mine"); sacs(true); sons.jouer("pas", { f: 0.6 }); sons.jouer("pas", { f: 0.6, dans: 0.18, min: 0 }); toile.focus({ preventScroll: true }); garder(); }
    $("partir").addEventListener("click", partir);

    /* ---------- de l'autre côté ---------- */
    function dehors() {
      aller("sortie"); scene.mo.voile = [0, 0, 0]; $("haut").hidden = true; $("sortie").hidden = false; const crete = (g, b, a, n, c) => { let p = `M0 600`; for (let i = 0; i <= n; i++) { const s = Math.sin(i * 12.9 + g * 78.2) * 43758.5; p += `L${(i / n) * 800} ${b - (s - Math.floor(s)) * a}`; } return `<path d="${p}L800 600Z" fill="${c}"/>`; };
      $("vallee").innerHTML = `<defs><linearGradient id="ciel" x2="0" y2="1"><stop stop-color="#54b8f0"/><stop offset=".7" stop-color="#d8f3ff"/></linearGradient></defs><rect width="800" height="600" fill="url(#ciel)"/><circle cx="330" cy="86" r="40" fill="#fff6c8"/><circle cx="330" cy="86" r="74" fill="#fff6c8" opacity=".35"/><path d="M130 470 408 150 452 206 498 172 740 470Z" fill="#8fa3c6"/><path d="M408 150 452 206 470 300 430 380 470 470H740L498 172 452 206Z" fill="#6f84ac"/><path d="M408 150 436 186 424 214 406 198 388 222 366 198Z" fill="#fff"/><path d="M498 172 524 204 508 214 494 200 474 190Z" fill="#fff"/><path d="M408 150 436 186 424 214 414 180Z" fill="#dbe7f7"/><g fill="#fff" opacity=".92"><ellipse cx="520" cy="110" rx="58" ry="13"/><ellipse cx="545" cy="99" rx="30" ry="14"/><ellipse cx="290" cy="196" rx="48" ry="11"/><ellipse cx="272" cy="188" rx="24" ry="11"/></g>${crete(3, 420, 70, 9, "#8fbf8a")}${crete(5, 470, 50, 7, "#5fa765")}${crete(8, 530, 36, 11, "#3c8a4d")}`;
      proposer(); garder(); if (trouvee === "ciel") { const a = arbre("ciel"); setTimeout(() => montrer({ css: a.css, icone: "ciel", titre: a.nom, dit: a.dit, note: "Une nouvelle carte t'attend au bivouac" }), 1500); }
    }
    /** Les montagnes au choix : chacune sa silhouette, son caractère, ce qu'elle rapporte. */
    function proposer() {
      $("chiffres").innerHTML = `<span>${etat.toutes} ${etat.toutes > 1 ? "montagnes" : "montagne"}, ${nombre(etat.total)} m</span>${gagnees ? `<span>+${nombre(gagnees)}<img alt="edelweiss" src="${images.fleur}"></span>` : ""}`; etat.choix = etat.choix || R.proposer(etat, Math.random);
      $("choix").innerHTML = etat.choix.map((m, i) => { const t = R.TRAIT[m.trait]; return `<button class="mont" data-i="${i}"><svg viewBox="0 0 200 42" preserveAspectRatio="none" aria-hidden="true">${silhouette(m, etat.k + 1)}</svg><b>${m.nom}</b><span><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${ICONES[t.id]}"/></svg>${t.dit}</span>${t.fleurs > 1 ? `<em>x ${String(t.fleurs).replace(".", ",")}<img alt="edelweiss" src="${images.fleur}"></em>` : ""}</button>`; }).join("");
    }
    $("choix").addEventListener("click", (e) => { const b = e.target.closest(".mont"); if (!b) return; sons.ouvrir(); sons.jouer("pas", { f: 0.6 }); sons.jouer("papier", { f: 0.5, dans: 0.1, min: 0 }); gagnees = 0; R.partirVers(etat, etat.choix[+b.dataset.i]); const t = trouvee; reprendre(); trouvee = t; choisi = "force"; region = "sentier"; if (t || noeuds("ciel").some((n) => R.peut(etat, n.id))) region = "ciel", choisi = conseil("ciel"); $("titre").classList.add("parti"); camper(); });
    function reprendre() { garder(); vus = new Set(); choisi = "force"; region = "sentier"; trouvee = null; partie = new Partie(etat); scene.brancher(partie); scene.eclats = []; scene.butin = []; scene.lampe = 1; scene.mo.iris = 1.6; scene.panneauM = -1; $("sortie").hidden = true; $("haut").hidden = false; $("camp").hidden = true; $("forge").hidden = true; $("titre").classList.remove("parti"); profil(); aller("mine"); sacs(true); metres(etat.m); if (etat.percee) dehors(); }

    /* ---------- réglages ---------- */
    let vaZero = false; function ouvrirReglages() { sons.ouvrir(); tenu = false; window.gele = true; vaZero = false; $("zero").textContent = "Tout recommencer"; $("zero").classList.remove("sur"); $("r-bruits").value = sons.reglages.vb * 100; $("r-musique").value = sons.reglages.vm * 100; $("feuille").showModal(); }
    $("reglages").addEventListener("click", ouvrirReglages); $("fermer").addEventListener("click", () => $("feuille").close()); $("feuille").addEventListener("close", () => (window.gele = false));
    $("r-bruits").addEventListener("input", (e) => { sons.regler({ vb: e.target.value / 100 }); sons.jouer("coup2", { f: 0.8, min: 0.12 }); }); $("r-musique").addEventListener("input", (e) => sons.regler({ vm: e.target.value / 100 }));
    $("loin").addEventListener("click", () => { if (etat.percee) return $("feuille").close(); const L = R.fin(etat), but = R.metre(etat, R.couche(etat, etat.m) + 1); robot.jusqua(etat, Math.min(but, L - 2)); $("feuille").close(); reprendre(); $("titre").classList.add("parti"); annoncer(R.roche(R.couche(etat, etat.m)).nom); });
    $("zero").addEventListener("click", () => { if (!vaZero) { vaZero = true; $("zero").textContent = "Vraiment ?"; $("zero").classList.add("sur"); return; } etat = R.neuf(); $("feuille").close(); reprendre(); });
    addEventListener("resize", () => { placer(); if (lieu === "camp") { dessinerMonde(); allerRegion(region, true); } });

    profil(); papier(); sacs(true); metres(etat.m); if (etat.sorties) $("titre").querySelector("p").textContent = "Reste appuyé pour reprendre"; document.fonts?.ready.then(() => { placer(); scene.panneauM = -1; }); aller("mine"); if (etat.percee) dehors(); requestAnimationFrame(image);
    if (location.search.includes("essai")) window.__jeu = { pas, partir, get etat() { return etat; }, get partie() { return partie; }, scene, sons, camper, dehors, reprendre, set doigt(d) { doigt = d; }, set tenu(t) { tenu = t; }, poser(e) { etat = Object.assign(R.neuf(), e); reprendre(); }, montrer, allerRegion, proposer, get lieu() { return lieu; } };
  }
}

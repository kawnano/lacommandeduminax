{
  const $ = (id) => document.getElementById(id);
  const pressable = (liste, courant, attribut = "data-v") => liste.map(([v, texte, html]) => `<button class="pastille" ${attribut}="${v}" aria-pressed="${v === courant}"${html ? ` aria-label="${texte}"` : ""}>${html ?? texte}</button>`).join("");

  // ——— Avant, après ———
  let famille = "Tout", paire = 0;
  const visibles = () => PAIRES.filter((p) => famille === "Tout" || p[1] === famille);
  const duo = $("duo"), dims = {};
  function cadrer() {
    const p = visibles()[paire], d = dims[p[0]]; if (!d) return;
    const zone = duo.parentElement, large = zone.clientWidth, haut = innerWidth > 1080 ? zone.clientHeight : Math.min(innerHeight * 0.66, 640);
    const e = Math.min(large / d[0], haut / d[1], d[0] < 500 ? 1.5 : 2);
    duo.style.width = `${d[0] * e}px`; duo.style.height = `${d[1] * e}px`;
  }
  function comparer() {
    const l = visibles(); paire = (paire + l.length) % l.length;
    const p = l[paire];
    $("img-avant").src = `captures/${p[0]}-avant.jpg`; $("img-apres").src = `captures/${p[0]}-apres.jpg`;
    $("img-avant").alt = `${p[2]}, avant`; $("img-apres").alt = `${p[2]}, après`;
    $("img-avant").onload = (e) => { dims[p[0]] = [e.target.naturalWidth, e.target.naturalHeight]; cadrer(); };
    if (dims[p[0]]) cadrer();
    $("legende").innerHTML = `<small>${p[2]}</small>${p[3]}`;
    $("compte").textContent = `${paire + 1} sur ${l.length}`;
    $("familles").innerHTML = pressable(["Tout", ...new Set(PAIRES.map((x) => x[1]))].map((f) => [f, f]), famille);
    $("vignettes").innerHTML = l.map((x, i) => `<button data-i="${i}" aria-pressed="${i === paire}" aria-label="${x[2]}"><img loading="lazy" src="captures/${x[0]}-apres.jpg" alt=""></button>`).join("");
    glisser(50);
  }
  const glisser = (x) => { $("curseur").value = x; duo.style.setProperty("--x", `${x}%`); };
  $("curseur").addEventListener("input", (e) => glisser(e.target.value));
  $("precedent").onclick = () => { paire--; comparer(); };
  $("suivant").onclick = () => { paire++; comparer(); };
  $("familles").onclick = (e) => { const b = e.target.closest("button"); if (b) { famille = b.dataset.v; paire = 0; comparer(); } };
  $("vignettes").onclick = (e) => { const b = e.target.closest("button"); if (b) { paire = Number(b.dataset.i); comparer(); } };

  // ——— Les maquettes ———
  const APPAREILS = { tel: ["Téléphone", 390, 760, 44], couche: ["Couché", 844, 390, 38], ordi: ["Ordinateur", 1280, 760, 16] };
  const VUES = {
    fin: { titre: "Une seule fin de partie", phrase: "Dix jeux, dix univers, les mêmes gestes au même endroit. À plusieurs, touche «\u00a0Autre jeu\u00a0».", liste: Object.keys(JEUX), situations: [["bien", "Record ou victoire"], ["rate", "Raté"], ["sans", "Sans compte"]], capture: (id) => `captures/fin-${id}.jpg`,
      points: ["«\u00a0Rejouer\u00a0» toujours en bas, à gauche, au même mot. Aujourd'hui : Rejouer, Revanche ou Regrimper, à quatre endroits.", "On voit tout de suite qui on peut dépasser.", "«\u00a0Autre jeu\u00a0» : tout le groupe passe au jeu suivant, sans nouveau code.", "Sans compte, une seule ligne, et le score suit vraiment."],
      dessiner: () => fin(etat.fin.id, etat.fin.s) },
    salon: { titre: "Un seul salon", phrase: "Touche une place vide pour faire arriver un ami, puis lance la partie.", liste: Object.keys(JEUX).filter((k) => JEUX[k].places), situations: [["hote", "J'ouvre le salon"], ["invite", "Je suis invité"]], capture: (id) => `captures/salon-${id}.jpg`,
      points: ["Les figurines arrivent dans le décor du jeu.", "Le code entier se touche pour être copié.", "Le bouton dit ce qui manque, ou qui va lancer."],
      dessiner: () => salon(etat.salon.id, etat.salon.s) },
    "sans-compte": { titre: "Sans compte, une vraie invitation", phrase: "Quatre pages aujourd'hui vides : «\u00a0Connecte-toi pour continuer.\u00a0»", liste: Object.keys(VISITEUR), situations: [], capture: (id) => `captures/visiteur-${id}.jpg`,
      points: ["On touche déjà quelque chose avant de s'inscrire.", "La figurine choisie ici est gardée à l'inscription.", "Créer un compte d'abord, se connecter ensuite."],
      dessiner: () => visiteur(etat["sans-compte"].id) },
  };
  const etat = { fin: { id: innerWidth < 700 ? "course" : "poids", s: "bien" }, salon: { id: "file", s: "hote" }, "sans-compte": { id: "profil", s: "" }, appareil: innerWidth < 700 ? "tel" : "ordi", actuel: false };
  let vue = "fin", ensemble = false;

  function tailler() {
    const [, w, h, r] = APPAREILS[etat.actuel ? "tel" : etat.appareil];
    const large = $("plateau").clientWidth - 24, haut = innerWidth > 1080 ? Math.max(480, innerHeight - 190) : Math.max(500, innerHeight * 0.66);
    const e = Math.min(1.1, large / w, haut / h);
    Object.assign($("boite").style, { width: `${w * e}px`, height: `${h * e}px`, borderRadius: `${r * e}px` });
    Object.assign($("ecran").style, { width: `${w}px`, height: `${h}px`, transform: `scale(${e})` });
  }
  // Les figurines se posent juste au-dessus du panneau, quelle que soit sa hauteur.
  function poser() {
    const e = $("ecran").querySelector(".e");
    if (e) e.style.setProperty("--h", `${e.querySelector(".panneau").offsetHeight}px`);
  }
  function dessiner() {
    const v = VUES[vue], c = etat[vue];
    $("ecran").innerHTML = etat.actuel ? `<img class="capture" src="${v.capture(c.id)}" alt="L'écran d'aujourd'hui">` : v.dessiner();
    poser();
    if (vue === "fin" && !etat.actuel) animerScore($("ecran"));
    tailler();
  }
  function reglages() {
    const v = VUES[vue], c = etat[vue], larges = vue === "sans-compte";
    $("t2").textContent = v.titre; $("phrase").textContent = v.phrase;
    $("liste").className = `mini-affiches${larges ? " larges" : ""}`;
    $("liste").setAttribute("aria-label", larges ? "Page" : "Jeu");
    $("liste").innerHTML = v.liste.map((id) => larges ? `<button data-v="${id}" aria-pressed="${id === c.id}">${VISITEUR[id].nom}</button>` : `<button data-v="${id}" aria-pressed="${id === c.id}" aria-label="${JEUX[id].nom}"><img src="img/mini-${id}.webp" alt=""></button>`).join("");
    $("situations").innerHTML = pressable(v.situations, c.s);
    $("appareils").innerHTML = pressable(Object.entries(APPAREILS).map(([k, a]) => [k, a[0]]), etat.actuel ? "" : etat.appareil);
    $("aujourdhui").setAttribute("aria-pressed", etat.actuel);
    $("points").innerHTML = v.points.map((p) => `<li>${p}</li>`).join("");
  }
  const tout = () => { reglages(); dessiner(); };
  // Un réglage touché plus bas que l'écran : on remonte voir ce qu'il change.
  const montrer = () => { if ($("boite").getBoundingClientRect().top < 0) $("boite").scrollIntoView({ block: "start", behavior: calme() ? "auto" : "smooth" }); };
  const choisir = (zone, agir) => $(zone).addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { agir(b.dataset.v); const v = b.dataset.v; tout(); $(zone).querySelector(`[data-v="${v}"]`)?.focus({ preventScroll: true }); montrer(); } });
  choisir("liste", (v) => (etat[vue].id = v));
  choisir("situations", (v) => { etat[vue].s = v; etat.actuel = false; });
  choisir("appareils", (v) => { etat.appareil = v; etat.actuel = false; });
  $("aujourdhui").onclick = () => { etat.actuel = !etat.actuel; tout(); montrer(); };
  $("ecran").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.rejouer !== undefined) dessiner();
    else if (b.dataset.autres !== undefined) { const t = $("ecran").querySelector(".tiroir"); t.hidden = !t.hidden; $("ecran").querySelector(".boutons [data-autres]").setAttribute("aria-expanded", !t.hidden); (t.hidden ? $("ecran").querySelector(".boutons [data-autres]") : t.querySelector(".affiches button")).focus({ preventScroll: true }); }
    // Le même groupe continue : du classement au salon du jeu choisi, puis du salon à la fin de partie.
    else if (b.dataset.ensemble) { etat.salon = { id: b.dataset.ensemble, s: "hote" }; ensemble = true; location.hash = "salon"; }
    else if (b.dataset.lancer !== undefined) { etat.fin = { id: etat.salon.id, s: "bien" }; ensemble = true; location.hash = "fin"; }
    else if (b.dataset.arrive !== undefined) { presents++; dessiner(); $("ecran").querySelectorAll(".fig").forEach((f, i, t) => { if (i < t.length - 1) f.classList.remove("saute"); }); }
    else if (b.dataset.code !== undefined) { navigator.clipboard?.writeText("KPMZ").catch(() => {}); b.classList.remove("fait"); void b.offsetWidth; b.classList.add("fait"); const u = b.querySelector("use"); u.setAttribute("href", "#i-coche"); setTimeout(() => u.setAttribute("href", "#i-copier"), 1400); }
    else if (b.dataset.figurine) { figurine = b.dataset.figurine; dessiner(); $("ecran").querySelector(`[data-figurine="${figurine}"]`).focus({ preventScroll: true }); }
    else if (b.dataset.dossier !== undefined) { ouvert = !ouvert; b.setAttribute("aria-pressed", ouvert); $("ecran").querySelector(".panneau p").textContent = ouvert ? "Crée ton compte pour recevoir la tienne." : VISITEUR.contrat.texte; }
  });

  function aller() {
    const h = location.hash.slice(1); vue = VUES[h] || h === "avant-apres" ? h : "fin";
    $("onglets").querySelectorAll("a").forEach((a) => (a.hash.slice(1) === vue ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    $("vue-avant-apres").hidden = vue !== "avant-apres"; $("vue-maquette").hidden = vue === "avant-apres";
    etat.actuel = false; presents = ensemble ? 3 : 1; ouvert = false;
    if (vue === "avant-apres") comparer(); else tout();
    if (!ensemble) scrollTo(0, 0);
    ensemble = false;
  }
  addEventListener("hashchange", aller);
  addEventListener("resize", () => (vue === "avant-apres" ? cadrer() : tailler()));
  // Une police ou une image qui arrive change la hauteur du panneau : on le suit.
  const suivi = new ResizeObserver(poser);
  new MutationObserver(() => { suivi.disconnect(); const p = $("ecran").querySelector(".panneau"); if (p) suivi.observe(p); }).observe($("ecran"), { childList: true });
  aller();
}

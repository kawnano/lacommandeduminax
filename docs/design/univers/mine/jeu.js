// La partie : mêmes règles que sur le site (src/lib/nain.ts). L'adversaire est joué par l'ordinateur.
"use strict";
(async function () {
  const { $, $$, essai, calme, melange, nombre, horloge, attendre, son } = window.UI;
  const R = { temps: 15000, questions: 5, max: 1000, min: 500, pause: 800, revele: 3500, justesse: 0.66 };
  const app = $("#app"), LETTRES = "ABCD", COULEURS = { toi: "#f2b02e", adv: "#2fa7a0" }, NOMS = { gobelin: "Roi gobelin", chat: "Chat", parrain: "Parrain", ours: "Ours", gorille: "Gorille" }, EN_LIGNE = ["gobelin", "chat", "parrain", "ours"];
  const SURNOMS = { gobelin: "Le Roi gobelin", chat: "Le Chat", parrain: "Le Parrain", ours: "L'Ours", gorille: "Le Gorille" };
  // Les répliques du site (src/components/nain/lignes.ts), et quelques-unes pour la mine.
  const DIT = {
    question: ["Première galerie. On s'échauffe.", "Deuxième. Restez concentrés.", "Troisième. Ça se corse.", "Quatrième. Plus le droit de traîner.", "La dernière. Elle compte double."],
    attend: ["Verrouillé. On attend {adv}.", "C'est noté. {adv}, on t'attend."], advPremier: ["{adv} a déjà tapé. Tic, tac.", "{adv} a tapé. Et toi ?"], trop: ["Trop tard. Le temps, c'est des gemmes."],
    deuxToiVite: ["Deux bonnes réponses. Mais toi, plus vite.", "Juste tous les deux. Toi, avec du panache."], deuxAdvVite: ["Juste, mais {adv} a dégainé avant toi.", "Bien. {adv} était plus rapide, par contre."],
    toiSeul: ["{adv}, sérieusement ?", "Bien vu. {adv}, on en reparle."], advSeul: ["Non. Même {adv} savait.", "Raté. Garde le caillou, c'est cadeau."], aucun: ["Personne ? Magnifique.", "Deux cailloux. Belle équipe."],
    gagne: ["Bravo. {adv} va devoir réviser."], perd: ["{adv} gagne. Je ne dirai rien. Presque."], egal: ["Égalité. Aussi forts l'un que l'autre. Ou aussi nuls."], accueil: ["Choisis ta victime. Je m'occupe de la mèche.", "Casque conseillé.", "En bas, il y a de quoi remplir un wagonnet."],
  };
  const au = (l) => l[Math.floor(Math.random() * l.length)];

  const scene = window.Mine.creer($("#toile"));
  if (!scene) { $("#charge").innerHTML = "<span>Cet appareil ne sait pas afficher la 3D.</span>"; return; }
  const membres = $(".membres"); let choisi = null, partie = 0, adv = "parrain";
  for (const id of EN_LIGNE) { const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false"); b.innerHTML = `<img alt="" src="${window.MODELES[id].portrait}"><span>${NOMS[id].replace("Roi g", "G")}</span>`; b.onclick = () => { choisi = id; $$("button", membres).forEach((x) => x.setAttribute("aria-checked", x === b)); $("#defier").textContent = `Défier ${SURNOMS[id]}`; tinte(1); }; membres.append(b); }
  $("#jeu .dalles").innerHTML = [0, 1, 2, 3].map((i) => `<button type="button" data-i="${i}"><kbd>${LETTRES[i]}</kbd><em></em><span class="qui"></span></button>`).join("");
  $(".etages").innerHTML = Array.from({ length: R.questions }, () => "<li></li>").join("");

  // --- Le son de la mine ---
  const tinte = (n = 4) => { for (let i = 0; i < n; i++) son.note(1200 + Math.random() * 1500, { d: 0.22, g: 0.06, dans: i * 0.05, type: "triangle" }); };
  const boum = () => { son.souffle({ d: 1.1, g: 0.9, f: 900, vers: 60, type: "lowpass" }); son.note(110, { d: 0.7, g: 0.6, vers: 32 }); son.souffle({ d: 0.7, g: 0.2, f: 2400, vers: 500, dans: 0.12 }); };
  const clang = () => { son.note(2100, { d: 0.28, g: 0.12, type: "triangle" }); son.note(3170, { d: 0.2, g: 0.07 }); son.souffle({ d: 0.09, g: 0.35, f: 1800 }); };
  const chute = () => { son.souffle({ d: 0.95, g: 0.3, f: 300, vers: 1600 }); son.souffle({ d: 0.5, g: 0.5, f: 500, vers: 120, type: "lowpass" }); son.souffle({ d: 0.5, g: 0.8, f: 260, vers: 50, type: "lowpass", dans: 0.92 }); son.note(80, { d: 0.35, g: 0.5, vers: 38, dans: 0.92 }); };

  // --- Les places : mesurées sur la page, données à la scène ---
  const rect = (s) => { const r = (typeof s === "string" ? $(s) : s).getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
  function placer() {
    scene.planifier(0, { galerie: rect("#accueil .galerie"), panneau: rect("#accueil .panneau"), dalles: $$("#accueil .dalles span").map(rect) });
    const p = { galerie: rect("#jeu .galerie"), panneau: rect("#jeu .panneau"), dalles: $$("#jeu .dalles button").map(rect) };
    for (let k = 1; k <= 5; k++) scene.planifier(k, p);
    scene.planifier(6, { galerie: rect("#fin .galerie"), tresor: true });
  }

  // --- Le Nain parle, les scores suivent les wagonnets ---
  const bulle = $("#bulle"); let tait = 0;
  function dire(t, ms = 2600) { bulle.textContent = t.replace(/\{adv\}/g, SURNOMS[adv]).replace(/^./, (c) => c.toUpperCase()); bulle.classList.add("dit"); bulle.classList.remove("surgit"); void bulle.offsetWidth; bulle.classList.add("surgit"); tait = horloge.t + ms; scene.parler(Math.min(1500, t.length * 45)); }
  const S = { toi: 0, adv: 0 }, vu = { toi: 0, adv: 0 };
  function suivre(dt) {
    if (tait && horloge.t > tait) { bulle.classList.remove("dit"); tait = 0; }
    const n = scene.ancre("nain"), l = bulle.offsetWidth, h = bulle.offsetHeight;
    if (n) { const x = Math.min(innerWidth - l - 8, Math.max(8, n[0] - l / 2)), y = Math.max(58, n[1] - h - 12); bulle.style.transform = `translate(${x}px,${y}px)`; bulle.style.setProperty("--queue", `${Math.min(l - 18, Math.max(18, n[0] - x))}px`); }
    const montre = app.dataset.ecran !== "accueil" || true;
    for (const q of ["toi", "adv"]) {
      const e = $(`#s-${q}`), a = scene.ancre(q); vu[q] += (S[q] - vu[q]) * (1 - Math.exp(-7 * dt)); if (Math.abs(S[q] - vu[q]) < 1) vu[q] = S[q];
      if (!a || !montre) { e.style.opacity = 0; continue; } e.style.opacity = 1; e.style.transform = `translate(${a[0] - e.offsetWidth / 2}px,${a[1] - e.offsetHeight / 2}px)`; const t = nombre(vu[q]); if (e.lastChild.textContent !== t) e.lastChild.textContent = t;
      const g = $(`#g-${q}`); if (!g.classList.contains("monte") || !g.dataset.pose) { g.style.transform = `translate(${a[0] - g.offsetWidth / 2}px,${a[1] - innerHeight * 0.2}px)`; }
    }
  }
  const gain = (q, n) => { const g = $(`#g-${q}`); g.textContent = n ? `+${nombre(n)}` : "Caillou"; g.toggleAttribute("data-rate", !n); g.classList.remove("monte"); void g.offsetWidth; g.classList.add("monte"); };
  const nommer = () => { $("#s-adv small").textContent = NOMS[adv]; };

  // --- L'accueil : un duel se joue tout seul ---
  const DEMO = [["Quelle planète est la plus proche du Soleil ?", ["Vénus", "Mercure", "Mars", "Jupiter"], 1, 2], ["Quel est le plus long fleuve de France ?", ["La Loire", "Le Rhône", "La Seine", "La Garonne"], 0, 0], ["Combien de cœurs a une pieuvre ?", ["1", "2", "3", "8"], 2, 1]];
  async function demo() {
    const ici = ++partie; let n = 0; S.toi = S.adv = vu.toi = vu.adv = 0; scene.vider(); const D = $$("#accueil .dalles span"), P = $("#accueil .panneau p"); await attendre(300); if (ici === partie) dire(DIT.accueil[0], 3200);
    while (ici === partie) {
      const [q, c, juste, faux] = DEMO[n % DEMO.length]; scene.refaire(0); P.textContent = q; D.forEach((d, i) => { d.textContent = c[i]; d.removeAttribute("data-e"); }); scene.allumer(true);
      const t0 = horloge.t, d = 4200; let a = false, b = false;
      while (horloge.t - t0 < d && ici === partie) { const u = (horloge.t - t0) / d; scene.etat.meche = 1 - u * 0.86; if (u > 0.36 && !a) { a = true; scene.piocher("toi", juste); scene.marquer(juste, "choisi"); } if (u > 0.74 && !b) { b = true; scene.piocher("adv", faux); if (faux !== juste) scene.marquer(faux, "choisi"); } await attendre(16); }
      if (ici !== partie) return; scene.exploser(juste, [faux]); D.forEach((x, i) => (x.dataset.e = i === juste ? "juste" : i === faux ? "faux" : "eteint")); D[juste].innerHTML = `<em>${c[juste]}</em>`;
      await attendre(260); if (ici !== partie) return; scene.verser("toi", juste, 9); S.toi += 870; scene.humeur("toi", "victoire", { duree: 1800 }); scene.feter("toi"); if (faux === juste) { scene.verser("adv", juste, 6); S.adv += 610; scene.humeur("adv", "sourire", { duree: 1800 }); } else { scene.plomber("adv"); scene.humeur("adv", "decu", { duree: 2000 }); }
      if (n % 2) dire(DIT.accueil[1 + (n >> 1) % 2], 2600); await attendre(3000); if (++n % 6 === 0) { scene.vider(); S.toi = S.adv = 0; }
    }
  }
  async function accueil() { app.dataset.ecran = "accueil"; scene.etat.niveau = 0; scene.etat.y = scene.cam.y = 0; await scene.installer("adv", "parrain", COULEURS.adv); adv = "parrain"; nommer(); demo(); }

  // --- La partie ---
  let repondre = null;
  function peindre(q, avant) { $("#question").textContent = avant ? "" : q.q; $$("#jeu .dalles button").forEach((b, i) => { b.removeAttribute("data-e"); $("em", b).textContent = avant ? "" : q.c[i]; $(".qui", b).innerHTML = ""; b.disabled = avant; b.setAttribute("aria-label", avant ? LETTRES[i] : `${LETTRES[i]}, ${q.c[i]}`); }); }
  const points = (juste, ms, double) => (juste ? Math.round(R.max - (R.max - R.min) * Math.min(1, ms / R.temps)) * (double ? 2 : 1) : 0);
  async function descendre(k, ecran) { app.dataset.chute = ""; scene.humeur("toi", "peur", { duree: 1100 }); scene.humeur("adv", "choque", { duree: 1100 }); scene.humeur("nain", "emerveille", { duree: 1100 }); chute(); const ms = scene.tomber(k); await attendre(ms * 0.35); app.dataset.ecran = ecran; await attendre(ms * 0.65); delete app.dataset.chute; }

  async function jouer(id) {
    const ici = ++partie, fini = () => ici !== partie; adv = id; nommer(); S.toi = S.adv = vu.toi = vu.adv = 0; bulle.classList.remove("dit"); await scene.installer("adv", id, COULEURS.adv); scene.vider(); for (let k = 1; k <= 5; k++) scene.refaire(k);
    if (scene.etat.niveau > 0) { scene.etat.niveau = 0; scene.etat.y = scene.cam.y = 0; scene.planifier(0, { galerie: rect("#accueil .galerie"), panneau: rect("#accueil .panneau"), dalles: $$("#accueil .dalles span").map(rect) }); }
    placer(); // chaque étage repart à neuf
    const liste = melange(window.QUESTIONS).slice(0, R.questions).map(([q, bonne, ...faux]) => { const c = melange([bonne, ...faux]); return { q, c, juste: c.indexOf(bonne) }; }), bilan = { toi: [], adv: [] };
    $$(".etages li").forEach((l) => { l.removeAttribute("data-e"); l.style.removeProperty("--c"); });
    for (let n = 0; n < R.questions; n++) {
      const q = liste[n], double = n === R.questions - 1, puce = $$(".etages li")[n]; puce.dataset.e = "ici"; $("#double").hidden = !double; $("#secondes").textContent = ""; peindre(q, true);
      await descendre(n + 1, "jeu"); if (fini()) return; dire(DIT.question[n]); await attendre(R.pause); if (fini()) return;
      // La question s'ouvre : la mèche s'allume.
      peindre(q, false); scene.allumer(true); son.souffle({ d: 0.35, g: 0.3, f: 3000, vers: 6000 }); const feu = son.tenir({ f: 5200, g: 0.035 }), t0 = horloge.t, moi = { i: null, ms: 0 }, lui = { i: Math.random() < R.justesse ? q.juste : melange([0, 1, 2, 3].filter((i) => i !== q.juste))[0], ms: 2600 + Math.random() * 7500, dit: false };
      let tic = 99; repondre = (i) => { if (moi.i !== null || fini()) return; moi.i = i; moi.ms = horloge.t - t0; repondre = null; scene.piocher("toi", i); setTimeout(clang, essai ? 0 : 150); $$("#jeu .dalles button").forEach((b, z) => { b.disabled = true; if (z === i) b.dataset.e = "choisi"; scene.marquer(z, z === i ? "choisi" : null); }); scene.humeur("toi", "defi"); if (!lui.dit) dire(au(DIT.attend), 9000); };
      while (horloge.t - t0 < R.temps && !(moi.i !== null && lui.dit)) { const e = horloge.t - t0, r = R.temps - e; scene.etat.meche = Math.max(0.02, r / R.temps); const s = Math.ceil(r / 1000); if (s !== tic) { tic = s; $("#secondes").textContent = s; $("#secondes").toggleAttribute("data-vite", s <= 4); if (s <= 4) { son.note(s === 1 ? 1250 : 950, { d: 0.08, g: 0.12, type: "square" }); feu.force(0.07); if (s === 4) for (const p of ["toi", "adv"]) scene.humeur(p, "inquiet"); } } if (!lui.dit && e >= lui.ms) { lui.dit = true; clang(); scene.humeur("adv", "malicieux", { duree: 2200 }); if (moi.i === null) dire(au(DIT.advPremier)); } await attendre(16); if (fini()) { feu.stop(); scene.allumer(false); return; } }
      repondre = null; $$("#jeu .dalles button").forEach((b) => (b.disabled = true)); if (!lui.dit) lui.i = null;
      // L'étincelle file au bout, et ça saute.
      const m0 = scene.etat.meche, t1 = horloge.t; feu.force(0.12); while (horloge.t - t1 < 420) { scene.etat.meche = m0 * (1 - (horloge.t - t1) / 420); await attendre(16); } feu.stop(); if (fini()) return;
      $("#secondes").textContent = ""; $("#secondes").removeAttribute("data-vite"); boum(); if (lui.i !== null) scene.piocher("adv", lui.i); scene.exploser(q.juste, [moi.i, lui.i].filter((i) => i !== null && i !== q.juste)); if (navigator.vibrate && !essai) navigator.vibrate(60);
      $$("#jeu .dalles button").forEach((b, i) => { b.dataset.e = i === q.juste ? "juste" : i === moi.i || i === lui.i ? "faux" : "eteint"; $(".qui", b).innerHTML = [[moi.i, "base", "Toi"], [lui.i, id, SURNOMS[id]]].filter(([x]) => x === i).map(([, f, nom]) => `<img alt="${nom}" src="${window.MODELES[f].portrait}">`).join(""); });
      const jt = moi.i === q.juste, ja = lui.i === q.juste, pt = points(jt, moi.ms, double), pa = points(ja, lui.ms, double); bilan.toi.push([jt, moi.ms]); bilan.adv.push([ja, lui.ms]); puce.dataset.e = jt ? "juste" : "faux"; puce.style.setProperty("--c", window.Mine.NIVEAUX[n + 1].cristal);
      await attendre(330); if (fini()) return;
      for (const [p, ok, pts] of [["toi", jt, pt], ["adv", ja, pa]]) { S[p] += pts; gain(p, pts); if (ok) { scene.verser(p, q.juste, Math.round(pts / 90), (i) => i % 3 === 0 && tinte(2)); scene.humeur(p, "victoire", { duree: 2300 }); scene.feter(p); } else { scene.plomber(p, () => { son.souffle({ d: 0.16, g: 0.5, f: 420, vers: 160 }); son.note(150, { d: 0.16, g: 0.3, vers: 70 }); }); scene.humeur(p, p === "toi" ? "decu" : "boude", { duree: 2500 }); } }
      dire(au(DIT[jt && ja ? (moi.ms <= lui.ms ? "deuxToiVite" : "deuxAdvVite") : jt ? "toiSeul" : ja ? (moi.i === null ? "trop" : "advSeul") : "aucun"]), 2900); scene.humeur("nain", jt ? "rire" : ja ? "malicieux" : "fourire", { duree: 2300 }); if (jt && (!ja || moi.ms <= lui.ms)) scene.feter("nain");
      await attendre(R.revele - 330); if (fini()) return;
    }
    const g = Math.sign(S.toi - S.adv); $(".verdict").textContent = g > 0 ? "Gagné" : g < 0 ? "Perdu" : "Égalité";
    const ligne = (p, nom, f) => { const b = bilan[p], j = b.filter((x) => x[0]); return `<div ${g === 0 || (p === "toi") === g > 0 ? "data-1" : ""}><img alt="" src="${window.MODELES[f].portrait}"><span><strong>${nom}</strong><small>${j.length} bonne${j.length > 1 ? "s" : ""} réponse${j.length > 1 ? "s" : ""}${j.length ? `, ${(j.reduce((s, x) => s + x[1], 0) / j.length / 1000).toFixed(1).replace(".", ",")} s` : ""}</small></span><b>${nombre(S[p])}</b></div>`; };
    $(".lignes").innerHTML = [["toi", "Toi", "base"], ["adv", SURNOMS[id], id]].sort((a, b) => S[b[0]] - S[a[0]]).map((x) => ligne(...x)).join("");
    scene.planifier(6, { galerie: rect("#fin .galerie"), tresor: true }); // les lignes sont écrites : la place est juste
    await descendre(6, "fin"); if (fini()) return; dire(au(DIT[g > 0 ? "gagne" : g < 0 ? "perd" : "egal"]), 6000);
    scene.humeur("toi", g >= 0 ? "victoire" : "triste"); scene.humeur("adv", g <= 0 ? "victoire" : "larmes"); if (g >= 0) { scene.feter("toi", 2.6); [523, 659, 784, 1047].forEach((f, i) => son.note(f, { d: 0.5, g: 0.16, type: "triangle", dans: i * 0.11 })); tinte(10); } else { scene.feter("adv", 2.6); [392, 349, 311].forEach((f, i) => son.note(f, { d: 0.5, g: 0.16, type: "triangle", dans: i * 0.18 })); } scene.feter("nain");
    if (!calme && g >= 0) for (let i = 0; i < 40; i++) scene.poudre(1, (Math.random() - 0.5) * scene.cam.demiL * 1.6, scene.cam.y + scene.cam.demiH * Math.random(), 1.5, { v: 0.6, r: 0.09, c: [1, 0.8, 0.3], a: 0, d: 2.6, g: -1.6, dur: 0.6 });
  }

  $("#jeu .dalles").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && repondre && !b.disabled) repondre(+b.dataset.i); });
  addEventListener("keydown", (e) => { if (!repondre || $("dialog[open]")) return; let i = "1234".indexOf(e.key); if (i < 0) i = "abcd".indexOf(e.key.toLowerCase()); if (i >= 0 && e.key.length === 1) repondre(i); });
  $("#defier").onclick = () => { if (!choisi) choisi = "parrain"; jouer(choisi); }; $("#revanche").onclick = () => jouer(adv);
  for (const s of ["#quitter", "#sortir", "#autre"]) $(s).onclick = () => { scene.allumer(false); placer(); accueil(); };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || calme) return; scene.etat.vx = (e.clientX / innerWidth) * 2 - 1; });

  // --- Départ ---
  await document.fonts.ready; const avance = (n) => $("#charge i").style.setProperty("--fait", `${n}%`); avance(15);
  await scene.installer("toi", "base", COULEURS.toi); avance(40); await scene.personnage("nain"); avance(65); await scene.installer("adv", "parrain", COULEURS.adv); avance(90);
  $("#defier").textContent = "Défier Le Parrain"; choisi = "parrain"; $$("button", membres)[2].setAttribute("aria-checked", "true");
  const image = (dt) => { const e = scene.etat; e.regardX += ((e.vx || 0) - e.regardX) * (1 - Math.exp(-3 * dt)); const r = scene.rendre(dt); suivre(dt); return r; };
  const b = window.UI.boucle($("#toile"), (l, h) => { scene.taille(l, h); placer(); }, image);
  accueil(); $("#charge").classList.add("fini");
  // Pour les essais (?test) : dérouler la partie sans attendre. avance(ms, pas) ; image() dessine.
  window.__mine = { scene, jouer, S, image, b, repondre: (i) => repondre && repondre(i), async avance(ms, pas = 33) { for (let t = 0; t < ms; t += pas) { window.UI.avancer(pas); await Promise.resolve(); await new Promise((ok) => setTimeout(ok, 0)); if (this.leger) this.leger(pas / 1000); } } };
})();

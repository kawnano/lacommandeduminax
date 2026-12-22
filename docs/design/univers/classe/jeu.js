// La tierlist : mêmes gestes et mêmes règles que sur le site (src/components/tierlist/Jeu.tsx). Les classements des autres sont inventés.
"use strict";
(async function () {
  const { $, $$, essai, calme, hasard, melange, horloge, attendre, son } = window.UI, { LIGNES } = window.Classe, app = $("#app");
  const NOMS = { nain: "Le Nain", gobelin: "Le Roi gobelin", chat: "Le Chat", parrain: "Le Parrain", randonneur: "Le Randonneur", coureur: "Le Coureur", gorille: "Le Gorille", ours: "L'Ours", durag: "Le Durag" }, MEMBRES = Object.keys(NOMS);
  const SUJETS = [
    { id: "zombies", titre: "Face aux|zombies", membres: true, cartes: MEMBRES.map((id) => ({ id, nom: NOMS[id] })) },
    { id: "matin", titre: "Au petit|déjeuner", cartes: ["Croissant", "Pain|au chocolat", "Tartine", "Céréales", "Œufs", "Pizza froide", "Msemen", "Rien"].map((m, i) => ({ id: "m" + i, mot: m, nom: m.replace("|", " ") })) },
  ];
  const DIT = {
    accueil: ["Asseyez-vous. On classe.", "Silence au fond.", "Qui passe au tableau ?"], debut: ["Au tableau."], aveugle: ["Contrôle surprise."], change: ["On corrige sa copie ?", "Tu changes d'avis."], passe: ["Absent. C'est noté."], efface: ["On efface."],
    rang: [["S ? Respect.", "Félicitations du jury.", "S ? Mérité."], ["A ? Bien vu.", "Tableau d'honneur."], ["B ? Ça se défend.", "Dans la moyenne."], ["C ? Peut mieux faire.", "Des efforts à fournir."], ["D ? Aïe.", "Sévère.", "Convocation des parents."]],
    fin: ["Copies ramassées."], tous: ["La moyenne."], photo: ["On ne bouge plus."],
  };
  const au = (l) => l[Math.floor(Math.random() * l.length)];
  const S = { ecran: "accueil", sujet: SUJETS[0], aveugle: false, places: {}, file: [], histo: [], prise: null, qui: "tous", ordre: {} }; let tic = 0;
  const scene = window.Classe.creer($("#toile")); if (!scene) { $("#charge").innerHTML = "<span>Cet appareil ne sait pas afficher la 3D.</span>"; return; }

  // --- Les sons de la classe ---
  const clac = () => { son.note(190, { d: 0.09, g: 0.4, vers: 90 }); son.souffle({ d: 0.05, g: 0.5, f: 2600 }); }, gratte = (n) => { for (let i = 0; i < n; i++) son.souffle({ d: 0.07, g: 0.1 + Math.random() * 0.06, f: 3200 + Math.random() * 1400, q: 2.5, dans: i * 0.085 }); }, frotte = () => { for (let i = 0; i < 4; i++) son.souffle({ d: 0.13, g: 0.16, f: 700 + 200 * (i % 2), dans: i * 0.13, att: 0.04 }); };
  const cloche = () => { for (let i = 0; i < 16; i++) { son.note(1480, { d: 0.12, g: 0.09, type: "triangle", dans: i * 0.055 }); son.note(2210, { d: 0.1, g: 0.05, dans: i * 0.055 + 0.02 }); } }, carillon = (r) => [[659, 784, 1047], [587, 784], [523], [392, 370], [330, 262]][r].forEach((f, i) => son.note(f, { d: 0.32, g: 0.12, type: "triangle", dans: 0.32 + i * 0.09 }));

  // --- La bulle du Contrôleur ---
  const bulle = $("#bulle"); let tait = 0;
  function dire(t, ms = 2400) { bulle.textContent = t; bulle.classList.add("dit"); bulle.classList.remove("surgit"); void bulle.offsetWidth; bulle.classList.add("surgit"); tait = horloge.t + ms; scene.parler(Math.min(1400, t.length * 50)); }
  function suivre() { if (tait && horloge.t > tait) { bulle.classList.remove("dit"); tait = 0; } const a = scene.ancre(); if (!a) return; const l = bulle.offsetWidth, h = bulle.offsetHeight, x = Math.min(innerWidth - l - 8, Math.max(8, a[0] - l / 2)), y = a[1] - h - 9; bulle.style.transform = `translate(${x}px,${y}px)`; bulle.style.setProperty("--queue", `${Math.min(l - 18, Math.max(18, a[0] - x))}px`); }

  // --- Les places ---
  const rect = (e) => { const r = (typeof e === "string" ? $(e) : e).getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
  $(".rangs").innerHTML = LIGNES.map((l, i) => `<button type="button" data-rang="${i}" aria-label="Ligne ${l.nom}"></button>`).join("");
  $(".sujets").innerHTML = SUJETS.map((s, i) => `<button type="button" role="radio" aria-checked="${!i}" data-i="${i}">${s.titre.replace("|", " ")}</button>`).join("");
  const gauche = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--rang"));
  function construire() {
    const jeu = S.ecran !== "accueil", rs = jeu ? $$(".rangs button").map(rect) : null, z = rect(".zone"), tel = innerWidth < 760;
    scene.planifier({ tableau: rect(".tableau"), classe: rect(".classe"), rangs: rs, gauche: gauche(), trait: jeu ? (tel ? [z.left + 6, z.top + z.height, z.left + z.width - 6, z.top + z.height] : [z.left + z.width, z.top + 12, z.left + z.width, z.top + z.height - 12]) : null });
  }
  /** Où tombe chaque carte d'une ligne : { id: { x, y, r } }. */
  function ranger(places) {
    const rs = $$(".rangs button").map(rect), out = {}, g = gauche(), tel = innerWidth < 760;
    rs.forEach((r, n) => {
      const ids = Object.keys(places).filter((id) => places[id] === n).sort((a, b) => (S.ordre[a] ?? 0) - (S.ordre[b] ?? 0)), nb = ids.length; if (!nb) return; const x0 = r.left + g + (S.sujet.membres ? (tel ? 9 : 16) : 5), w = r.width + r.left - x0 - 5;
      if (S.sujet.membres) { const d = Math.min(r.height * 0.9, tel ? 58 : 84, (w / nb) * 1.14), pas = Math.min(d * 1.1, nb > 1 ? (w - d) / (nb - 1) : 0 || d); ids.forEach((id, i) => (out[id] = { x: x0 + d / 2 + i * pas, y: r.top + r.height / 2, r: d / 2 })); return; }
      let mieux = null; for (const k of [1, 2]) { const col = Math.ceil(nb / k), hc = Math.min((r.height * 0.9) / k, (w / col - 5) / 2, tel ? 40 : 62); if (!mieux || hc > mieux.hc + 1) mieux = { k, col, hc }; } const { k, col, hc } = mieux; ids.forEach((id, i) => (out[id] = { x: x0 + hc + (i % col) * (hc * 2 + 6), y: r.top + r.height / 2 + (Math.floor(i / col) - (k - 1) / 2) * (hc + 3), r: hc / 2 }));
    });
    return out;
  }
  const enMain = () => { const c = rect(".carte"), d = Math.min(c.width, c.height); return S.sujet.membres ? { x: c.left + c.width / 2, y: c.top + c.height / 2, r: Math.min(d * 0.44, 92), haut: true } : { x: c.left + c.width / 2, y: c.top + c.height / 2, r: Math.min(c.width * 0.245, d * 0.4, 66), haut: true }; };
  const carte = (id) => S.sujet.cartes.find((c) => c.id === id), actuelle = () => S.prise ?? S.file[0] ?? null;

  // --- Tout remettre à sa place ---
  let glisse = null;
  /** vol : la carte qui part en arc ; entre : la carte en main arrive. */
  function placer({ vol = null, entre = false } = {}) {
    const jeu = S.ecran !== "accueil", P = S.ecran === "comparer" ? classementDe(S.qui) : S.places, slots = jeu ? ranger(S.prise ? Object.fromEntries(Object.entries(P).filter(([id]) => id !== S.prise)) : P) : {}, main = S.ecran === "jeu" ? actuelle() : null;
    for (const c of S.sujet.cartes) { const s = slots[c.id]; if (glisse && glisse.id === c.id && glisse.actif) continue; if (s) scene.mettre(c.id, { ...s, rang: P[c.id], mode: vol === c.id ? "vol" : "", coin: S.ecran === "comparer" && S.qui !== "toi" && S.places[c.id] !== undefined && S.places[c.id] !== P[c.id] ? S.places[c.id] : null }); else if (c.id === main) scene.mettre(c.id, { ...enMain(), mode: entre ? "entre" : vol === c.id ? "vol" : "" }); else scene.mettre(c.id, null); }
    // Les vrais boutons, posés sur les cartes.
    const B = $(".posees"), libre = (S.ecran === "jeu" && !S.aveugle) || (S.ecran === "fin" && !S.aveugle); B.innerHTML = ""; for (const [id, s] of Object.entries(slots)) { const b = document.createElement("button"); b.type = "button"; b.dataset.id = id; b.disabled = !libre; b.setAttribute("aria-label", `${carte(id).nom}, ligne ${LIGNES[P[id]].nom}`); const l = S.sujet.membres ? s.r * 2 : s.r * 4, h = s.r * 2; b.style.cssText = `width:${l}px;height:${h}px;transform:translate(${s.x - l / 2}px,${s.y - h / 2}px)`; if (libre) B.append(b); }
    $$(".rangs button").forEach((b) => (b.disabled = S.ecran !== "jeu" && !S.prise));
    ecrire();
  }
  /** Ce qui est écrit à la craie. */
  function ecrire() {
    const tel = innerWidth < 760, n = rect(S.photo ? ".zone" : ".nom"), jeu = S.ecran === "jeu"; let t = "", c = null; if (S.photo) t = S.sujet.titre.replace("|", " ");
    if (t); else if (jeu) { const id = actuelle(); t = id ? carte(id).nom : ""; } else if (S.ecran === "fin") t = S.prise ? carte(S.prise).nom : "Ta tierlist"; else if (S.ecran === "comparer") { [t, c] = verdict(); }
    scene.craie("nom", t ? { texte: t, x: n.left, y: n.top, l: n.width, h: n.height, taille: (tel ? 21 : 30) * (S.photo ? 1.7 : 1), aligne: tel && jeu ? "gauche" : "centre", lignes: tel && jeu ? 1 : 2, c } : null);
    const co = rect(".compte"), total = S.sujet.cartes.length; scene.craie("compte", jeu && !S.prise ? { texte: `${Math.min(total - S.file.length + 1, total)} / ${total}`, x: co.left, y: co.top, l: co.width, h: co.height, taille: tel ? 17 : 22, aligne: "centre", c: LIGNES[0].c } : null);
    const ti = rect(".titre"); scene.craie("titre", S.ecran === "accueil" ? { texte: "Tierlist", x: ti.left, y: ti.top, l: ti.width, h: ti.height, taille: Math.min(ti.height * 0.62, tel ? 48 : 84), aligne: "centre" } : null);
    $$(".sujets button").forEach((b, i) => scene.feuille("s" + i, S.ecran === "accueil" ? { r: rect(b), titre: SUJETS[i].titre, choisie: SUJETS[i] === S.sujet } : null));
    const fait = S.sujet.cartes.length - S.file.length; scene.etat.avance = S.ecran === "accueil" ? 0 : fait / S.sujet.cartes.length; const id = actuelle(); if (jeu && id) $("#annonce").textContent = `${carte(id).nom}, carte ${Math.min(fait + 1, S.sujet.cartes.length)} sur ${S.sujet.cartes.length}`;
    $("#passer").textContent = S.prise ? `Laisser en ${LIGNES[S.places[S.prise]].nom}` : S.sujet.membres ? "Passer" : "Je connais pas"; $("#annuler").disabled = !S.histo.length && !S.prise; scene.lever(jeu && S.sujet.membres ? id : null);
  }
  function aller(e) { scene.surligner(-1); const avant = S.ecran; S.ecran = app.dataset.ecran = e; app.toggleAttribute("data-aveugle", S.aveugle); scene.etat.ambiance = S.aveugle && e === "jeu" ? 1 : 0; if ((avant === "accueil") !== (e === "accueil") || e === "accueil") construire(); }

  // --- Jouer ---
  function commencer() {
    S.places = {}; S.histo = []; S.prise = null; S.ordre = {}; S.file = S.sujet.cartes.map((c) => c.id); if (S.aveugle) S.file = melange(S.file); scene.sujet(S.sujet.cartes.map((c) => ({ id: c.id, mot: c.mot }))); aller("jeu"); placer({ entre: true }); gratte(4); dire(au(S.aveugle ? DIT.aveugle : DIT.debut));
  }
  function poser(n) {
    const id = actuelle(); if (!id || (S.ecran !== "jeu" && !S.prise)) return; const de = S.prise ? S.places[id] : null;
    if (S.prise) { S.prise = null; if (de !== n) S.histo.push({ id, de }); } else { S.file.shift(); S.histo.push({ id, de: null }); }
    S.places[id] = n; if (de !== n) S.ordre[id] = ++tic; placer({ vol: id }); if (de === n) return; if (essai) scene.quandPose(id);
    carillon(n); if (navigator.vibrate && !essai) navigator.vibrate(18); const p = rect($$(".rangs button")[n]); scene.montrer(p.left + p.width * 0.4, p.top + p.height / 2); dire(de !== null && Math.random() < 0.5 ? au(DIT.change) : au(DIT.rang[n]));
    if (S.sujet.membres) scene.reagir(id, n); else for (const [k, m] of melange(MEMBRES).slice(0, 2).entries()) { scene.tourner(m, 1.6 + k * 0.3); scene.humeur(m, au([["victoire", "content", "waouh"], ["sourire", "content"], ["neutre", "sceptique"], ["decu", "sceptique"], ["choque", "boude", "colere"]][n]), 1.9); }
    if (S.ecran === "jeu" && !S.file.length) finir(); else if (S.ecran === "jeu") gratte(3);
  }
  scene.quandPose = clac;
  async function finir() {
    const ici = ++tic; $("#passer").disabled = true; await attendre(900); $("#passer").disabled = false; if (S.file.length || S.ecran !== "jeu") return; S.prise = null; aller("fin"); placer(); cloche(); gratte(4); dire(au(DIT.fin), 3000);
    for (const m of MEMBRES) { scene.tourner(m, 2.6); scene.humeur(m, S.sujet.membres && S.places[m] !== undefined ? ["victoire", "content", "neutre", "gene", "boude"][S.places[m]] : au(["content", "rire", "sourire"]), 2.6); } for (let i = 0; i < 4; i++) { await attendre(320); if (S.ecran !== "fin" || ici > tic) return; scene.lancer(); }
  }
  function prendre(id) { if (S.aveugle || S.places[id] === undefined) return; if (S.prise === id) return reposer(); S.prise = id; son.souffle({ d: 0.09, g: 0.25, f: 1800 }); placer({ vol: id }); if (S.ecran === "fin") app.dataset.ecran = S.ecran = "jeu"; placer({ vol: id }); }
  function reposer() { const id = S.prise; if (!id) return; S.prise = null; if (!S.file.length) { S.ecran = app.dataset.ecran = "fin"; } placer({ vol: id }); }
  function passer() { if (S.prise) return reposer(); const id = S.file.shift(); if (!id) return; S.histo.push({ id, de: null, passe: true }); placer({ entre: true }); dire(S.sujet.membres ? au(DIT.passe) : "Hors programme."); if (!S.file.length) finir(); else gratte(3); }
  function annuler() {
    if (S.prise) return reposer(); const g = S.histo.pop(); if (!g) return; const s = ranger(S.places)[g.id]; if (s) scene.effacer(s.x, s.y); frotte(); if (g.de === null) { delete S.places[g.id]; S.file.unshift(g.id); scene.noter(g.id, -1); } else { S.places[g.id] = g.de; scene.noter(g.id, g.de); } S.ordre[g.id] = ++tic; placer({ vol: g.id }); dire(au(DIT.efface), 1500);
  }

  // --- Comparer : neuf élèves, neuf tableaux ---
  const copies = {}; // les classements inventés, toujours les mêmes
  for (const s of SUJETS) { const fond = Object.fromEntries(s.cartes.map((c, i) => [c.id, hasard(i * 31 + 7)() * 4])); copies[s.id] = Object.fromEntries(MEMBRES.map((m, k) => { const h = hasard(k * 97 + s.id.length * 13), p = {}; for (const c of s.cartes) p[c.id] = c.id === m ? (k % 3 ? 0 : 1) : Math.min(4, Math.max(0, Math.round(fond[c.id] + (h() - 0.5) * 4.4))); return [m, p]; })); }
  const pareil = (a, b) => { const c = Object.keys(a).filter((id) => b[id] !== undefined); return c.length ? Math.round(100 * (1 - c.reduce((x, id) => x + Math.abs(a[id] - b[id]), 0) / c.length / 4)) : 0; };
  function classementDe(q) { if (q === "toi") return S.places; const C = copies[S.sujet.id]; if (q !== "tous") return C[q]; const tous = [...Object.values(C), S.places], m = {}; for (const c of S.sujet.cartes) { const v = tous.map((p) => p[c.id]).filter((x) => x !== undefined); m[c.id] = Math.round(v.reduce((a, b) => a + b, 0) / v.length); } return m; }
  function verdict() {
    if (S.qui === "toi") return ["Ta tierlist", null]; const C = copies[S.sujet.id];
    if (S.qui === "tous") { let d = null, e = -1; for (const c of S.sujet.cartes) { const v = [...Object.values(C), S.places].map((p) => p[c.id]).filter((x) => x !== undefined), m = v.reduce((a, b) => a + b, 0) / v.length, s = Math.max(...v) - Math.min(...v) + Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) / 10; if (s > e) { e = s; d = c; } } return [`Plus gros débat\u00a0: ${d.nom}`, LIGNES[1].c]; }
    const pc = MEMBRES.map((m) => [m, pareil(S.places, C[m])]).sort((a, b) => b[1] - a[1]), mien = pc.find((x) => x[0] === S.qui)[1]; return [`${NOMS[S.qui]}\u00a0: ${mien}\u00a0%\u00a0pareil${pc[0][0] === S.qui ? ", ton jumeau" : pc.at(-1)[0] === S.qui ? ", ton opposé" : ""}`, pc[0][0] === S.qui ? LIGNES[0].c : null];
  }
  function voir(q) {
    S.qui = q; if (S.ecran !== "comparer") aller("comparer"); frotte(); const P = classementDe(q); for (const c of S.sujet.cartes) if (c.id in NOMS) scene.noter(c.id, P[c.id] ?? -1); placer(); $$("#en-comparant button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.qui === q)); $$(".bancs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === q)); scene.lever(q in NOMS ? q : null);
    if (q === "tous") dire(au(DIT.tous)); else if (q in NOMS) { scene.tourner(q, 2.2); scene.humeur(q, pareil(S.places, P) > 74 ? "clin" : "sceptique", 2.2); }
  }
  function bancs() { const B = $(".bancs"); if (S.ecran !== "comparer") return; const t = scene.tetes(); if (B.children.length !== t.length) B.innerHTML = t.map((x) => `<button type="button" data-id="${x.id}" aria-label="Voir le tableau de ${NOMS[x.id]}"></button>`).join(""); t.forEach((x, i) => { const r = Math.max(22, x.r); B.children[i].style.cssText = `width:${r * 2}px;height:${r * 2}px;transform:translate(${x.x - r}px,${x.y - r}px)`; }); }

  // --- La photo de classe ---
  async function photo() {
    S.photo = true; app.dataset.photo = ""; ecrire(); scene.classer(true); for (const m of MEMBRES) scene.humeur(m, au(["sourire", "clin", "fier", "content", "victoire", "boude"]), 2.6); scene.humeur("maitre", "content", 2.6); dire(au(DIT.photo), 1000); await attendre(1150); bulle.classList.remove("dit"); image(0.001);
    // On garde le tableau et la classe, sans le haut de la page. (L'image se copie juste après avoir été dessinée.)
    { const t = $("#toile"), k = t.width / innerWidth, r = rect(".tableau"), large = Math.min(innerWidth, r.width + (innerWidth < 760 ? 60 : 260)), x = (innerWidth - large) / 2, y = Math.max(0, r.top - 24), c = document.createElement("canvas"); c.width = large * k; c.height = (innerHeight - y) * k; c.getContext("2d").drawImage(t, x * k, y * k, c.width, c.height, 0, 0, c.width, c.height); $("#photo").src = c.toDataURL("image/jpeg", 0.9); }
    scene.flash(); son.note(2600, { d: 0.05, g: 0.2, type: "square" }); son.souffle({ d: 0.3, g: 0.3, f: 5000, vers: 1500 }); await attendre(550); $('dialog[data-feuille="photo"]').showModal(); scene.classer(false); S.photo = false; delete app.dataset.photo; ecrire();
  }

  // --- Les gestes : taper, ou glisser ---
  const rangSous = (x, y) => $$(".rangs button").findIndex((b) => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
  addEventListener("pointerdown", (e) => { if (S.ecran !== "jeu" && S.ecran !== "fin") return; const b = e.target.closest(".posees button"), m = e.target.closest(".carte"); const id = b ? b.dataset.id : m ? actuelle() : null; if (id) glisse = { id, x: e.clientX, y: e.clientY, actif: false, main: !!m }; });
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && !calme) scene.etat.vx = (e.clientX / innerWidth) * 2 - 1; if (!glisse) { if (e.pointerType === "mouse" && S.ecran === "jeu") scene.surligner(rangSous(e.clientX, e.clientY)); return; }
    if (!glisse.actif && Math.hypot(e.clientX - glisse.x, e.clientY - glisse.y) > 8) { glisse.actif = true; app.dataset.glisse = ""; } if (!glisse.actif) return; const r = enMain().r * (innerWidth < 760 ? 0.72 : 0.6); scene.mettre(glisse.id, { x: e.clientX, y: e.clientY - (e.pointerType === "mouse" ? 0 : 22), r, haut: true, mode: "suit" }); scene.surligner(rangSous(e.clientX, e.clientY));
  });
  const lacher = (e) => {
    const g = glisse; glisse = null; delete app.dataset.glisse; if (!g) return; if (!g.actif) { if (!g.main && e.type === "pointerup") prendre(g.id); return; } scene.surligner(-1); avale = true; setTimeout(() => (avale = false), 0); const n = e.type === "pointerup" ? rangSous(e.clientX, e.clientY) : -1; if (n < 0) return placer({ vol: g.id });
    if (!g.main) { if (S.places[g.id] === n) return placer({ vol: g.id }); const avant = S.prise, ec = S.ecran; S.prise = g.id; poser(n); S.prise = avant === g.id ? null : avant; S.ecran = app.dataset.ecran = ec === "jeu" && !S.file.length && !S.prise ? "fin" : ec; placer({ vol: g.id }); } else jouerRang(n);
  };
  let avale = false; addEventListener("pointerup", lacher); addEventListener("pointercancel", lacher);
  /** Poser la carte en main ; si on corrigeait une tierlist finie, on y revient. */
  function jouerRang(n) { const reprise = S.prise && !S.file.length; if (S.ecran === "jeu" && !actuelle()) return; if (reprise) { S.ecran = app.dataset.ecran = "fin"; } poser(n); }
  $(".rangs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !avale) jouerRang(+b.dataset.rang); });
  $(".posees").addEventListener("click", (e) => { if (e.detail === 0) { const b = e.target.closest("button"); if (b) prendre(b.dataset.id); } }); // au clavier
  addEventListener("keydown", (e) => { if (S.ecran !== "jeu" || $("dialog[open]") || e.key.length !== 1 || e.metaKey || e.ctrlKey) return; let i = "12345".indexOf(e.key); if (i < 0) i = "sabcd".indexOf(e.key.toLowerCase()); if (i >= 0) jouerRang(i); });

  $(".sujets").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.sujet = SUJETS[+b.dataset.i]; $$(".sujets button").forEach((x) => x.setAttribute("aria-checked", x === b)); son.souffle({ d: 0.08, g: 0.25, f: 2200 }); ecrire(); });
  const mode = () => ($(".mode-dit").textContent = S.aveugle ? "Une carte à la fois, pas de retour" : "Tu vois tout, tu changes d'avis quand tu veux");
  $(".modes").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.aveugle = b.dataset.mode === "aveugle"; $$(".modes button").forEach((x) => x.setAttribute("aria-checked", x === b)); mode(); });
  function accueil() { S.places = {}; S.file = []; S.prise = null; S.histo = []; for (const m of MEMBRES) scene.noter(m, -1); scene.lever(null); aller("accueil"); placer(); }
  $("#commencer").onclick = commencer; $("#refaire").onclick = () => { for (const m of MEMBRES) scene.noter(m, -1); commencer(); }; $("#passer").onclick = passer; $("#annuler").onclick = annuler; $("#comparer").onclick = () => voir("tous"); $("#partager").onclick = photo;
  $("#en-comparant").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) voir(b.dataset.qui); }); $(".bancs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) voir(b.dataset.id); });
  $("#retour").onclick = () => { if (S.ecran === "accueil") $('dialog[data-feuille="sortie"]').showModal(); else if (S.ecran === "comparer") { for (const m of MEMBRES) scene.noter(m, S.sujet.membres ? S.places[m] ?? -1 : -1); scene.lever(null); aller("fin"); placer(); } else accueil(); };

  // --- Départ ---
  await Promise.all([document.fonts.load("400 30px Playwrite", "Tierlist"), document.fonts.load("600 30px Geologica", "Pain")]); $("#charge i").style.setProperty("--fait", "30%"); await scene.inscrire(MEMBRES); $("#charge i").style.setProperty("--fait", "90%"); mode();
  let ennui = 3; const image = (dt) => { const e = scene.etat; e.regardX += ((e.vx || 0) - e.regardX) * (1 - Math.exp(-3 * dt)); const r = scene.rendre(dt); suivre(); bancs(); ennui -= dt; if (ennui < 0) { ennui = 4 + Math.random() * 4; if (S.ecran === "accueil") { const m = au(MEMBRES); scene.tourner(m, 1.5); scene.humeur(m, au(["clin", "rire", "malicieux", "baille", "siffle"]), 1.6); if (Math.random() < 0.6) scene.lancer(); if (!tait) dire(au(DIT.accueil)); } else if (S.ecran === "jeu" && !S.aveugle && Math.random() < 0.3) scene.lancer(); } return r; };
  const b = window.UI.boucle($("#toile"), (l, h) => { scene.taille(l, h); construire(); placer(); }, image); scene.sujet(S.sujet.cartes.map((c) => ({ id: c.id, mot: c.mot }))); accueil(); $("#charge").classList.add("fini"); dire(DIT.accueil[0], 3000);
  // Pour les essais (?test) : dérouler sans attendre.
  window.__classe = { scene, S, image, b, poser: jouerRang, voir, photo, async avance(ms, pas = 33) { for (let t = 0; t < ms; t += pas) { window.UI.avancer(pas); await Promise.resolve(); await new Promise((ok) => setTimeout(ok, 0)); if (this.leger) this.leger(pas / 1000); } } };
})();

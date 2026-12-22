// Le déroulé de la partie et l'écran. Les règles sont dans regles.js, la 3D dans scene.js, le son dans son.js.
"use strict";
(function () {
  const $ = (id) => document.getElementById(id), R = window.Regles, Son = window.Son, jeu = $("jeu");
  const NOMS = { nain: "Le Nain", gobelin: "Le Roi gobelin", chat: "Le Chat", parrain: "Le Parrain", randonneur: "Le Randonneur", coureur: "Le Roi du mercato", gorille: "Le Gorille", ours: "L'Ours", durag: "Le Dealer" };
  const bas = (id) => NOMS[id].replace(/^L/, "l"), court = (id) => NOMS[id].replace(/^(Le |L')/, ""), au = (id) => (NOMS[id].startsWith("Le ") ? "au " + NOMS[id].slice(3) : "à " + bas(id));
  const ROLES = { invite: "Un invité", intrus: "L'intrus", blanc: "Le carton blanc" };
  const TEST = location.search.includes("test"), calme = matchMedia("(prefers-reduced-motion: reduce)").matches, tactile = matchMedia("(hover: none)").matches;
  const image = (id, plus = "") => `<img class="tete ${plus}" src="${window.MODELES[id].portrait}" alt="${NOMS[id]}">`;
  const net = (t) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const reglages = { moi: "chat", n: 7, valse: true, blanc: true, vus: [] };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem("bal-masque:partie") || "{}")); } catch { /* rien */ }
  if (!R.IDS.includes(reglages.moi)) reglages.moi = "chat";
  const garder = () => { try { localStorage.setItem("bal-masque:partie", JSON.stringify(reglages)); } catch { /* rien */ } };

  const sc = window.Scene.creer($("gl"));
  if (!sc) { $("chargement").innerHTML = '<div class="titre">Le bal masqué</div><p>Cet appareil ne sait pas afficher la 3D.</p>'; return; }
  sc.S.calme = calme;

  // --- Le temps du jeu : on attend, on met en pause, on passe -----------------------------------------
  let fil = 0, pause = false, vitesse = 1, attentes = [];
  const STOP = Symbol("stop");
  const attendre = (s) => { const f = fil; return new Promise((ok, non) => attentes.push({ s, f, ok, non })); };
  const tic = (dt) => { for (const a of attentes.slice()) { if (a.f !== fil) { attentes.splice(attentes.indexOf(a), 1); a.non(STOP); } else if ((a.s -= dt) <= 0) { attentes.splice(attentes.indexOf(a), 1); a.ok(); } } };
  const lancer = (f) => { fil++; pause = false; vitesse = 1; tic(0); f().catch((e) => { if (e !== STOP) throw e; }); };

  // --- La caméra ----------------------------------------------------------------------------------------
  let vue = { nom: "tous" };
  function zone() {
    const W = innerWidth, H = jeu.clientHeight, e = jeu.dataset.ecran, large = W >= 820 && W / H >= 1.1 || H <= 480 && W >= 560;
    if (e === "partie") { const r = $("feuillet").getBoundingClientRect(); return large ? { large, gauche: Math.min(0.5, r.right / W), haut: 0.06, bas: 0.03 } : { large, haut: 0.09, bas: Math.min(0.72, 1 - r.top / H) }; }
    if (e === "salon") return large ? { large, gauche: 0.34, haut: 0.02, bas: 0.02 } : { large, haut: 0.08, bas: Math.min(0.66, 1 - $("s-nom").getBoundingClientRect().top / H) };
    if (e === "fin") return large ? { large, gauche: 0.34, haut: 0.02, bas: 0.02 } : { large, haut: 0.2, bas: Math.min(0.62, 1 - $("f-mots").getBoundingClientRect().top / H) };
    return large ? { large, gauche: 0.32, haut: 0.02, bas: 0.02 } : { large, haut: 0.27, bas: 0.17 };
  }
  function camera() {
    const z = zone(), T = sc.S.t, g = vue.id && sc.S.gens[vue.id], cadre = (w, v, c) => ({ gauche: 0, ...z, ...c, dist: sc.distance(w, v, z) + (c.recul || 0), vite: c.vite || 3 });
    switch (vue.nom) {
      case "un": return cadre(z.large ? 4.6 : 3, vue.v || 3.1, { x: g.x * 0.85, y: 0.95, z: g.z, lacet: g.x * -0.05 + Math.sin(T * 0.3) * 0.03, pente: 0.14 });
      case "revele": return cadre(z.large ? 4.8 : 3.1, z.large ? 3.7 : 3.8, { x: g.x * 0.9, y: z.large ? 1.2 : 1.3, z: g.z, lacet: Math.sin(T * 0.3) * 0.04, pente: 0.17 });
      case "valse": return cadre(z.large ? 7.4 : 4.2, 4, { x: 0, y: 0.85, z: 0, lacet: Math.sin(T * 0.16) * 0.22, pente: 0.3 });
      case "couple": return cadre(z.large ? 5.4 : 3.6, 3.2, { x: 0, y: 0.95, z: 0.4, lacet: Math.sin(T * 0.2) * 0.12, pente: 0.2 });
      case "seul": return cadre(2.6, 2.9, { x: 0, y: 1, z: 0, lacet: 0, pente: 0.1 });
      case "accueil": return cadre(z.large ? 8.6 : 5.3, z.large ? 5.6 : 5.4, { x: 0, y: z.large ? 1.5 : 1.35, z: -0.3, lacet: Math.sin(T * 0.13) * 0.2, pente: 0.2, vite: 2 });
      default: return cadre(z.large ? 7.8 : 4.9, z.large ? 4.2 : 3.6, { x: 0, y: 0.8, z: -0.35, lacet: Math.sin(T * 0.2) * 0.04, pente: z.large ? 0.27 : 0.42 });
    }
  }
  const voir = (nom, plus = {}) => (vue = { nom, ...plus });
  const enCercle = (ids, sec) => { const l = zone().large; sc.cercle(ids, sec, l ? { rx: 3.2, rz: 2.1 } : { rx: 1.72, rz: 2.1, z: 0, ouvre: 1.9 }); };

  // --- La bulle suit celui qui parle ---------------------------------------------------------------------
  let bulle = null;
  function parler(id, texte, genre = "") { bulle = { id }; const b = $("bulle"); b.className = genre; b.textContent = texte; suivre(); }
  const taire = () => { bulle = null; $("bulle").classList.add("vide"); };
  function suivre() {
    if (!bulle) return;
    const t = sc.tete(bulle.id), b = $("bulle"); if (!t) return;
    const l = b.offsetWidth, h = b.offsetHeight, m = 10, z = zone(), g0 = z.large ? innerWidth * (z.gauche || 0) + 8 : m, x = Math.max(g0, Math.min(innerWidth - l - m, t.x - l / 2)), y = Math.max(z.large ? 64 : 74, t.y - h - 14);
    b.style.transform = `translate(${x}px,${y}px)`; b.style.setProperty("--dx", Math.max(-l / 2 + 24, Math.min(l / 2 - 24, t.x - x - l / 2)) + "px");
  }
  function annoncer(titre, texte = "") { const a = $("annonce"); jeu.classList.toggle("annonce", !!titre); a.innerHTML = titre ? `<div class="titre">${net(titre)}</div>${texte ? `<p>${net(texte)}</p>` : ""}` : ""; a.classList.remove("entre"); if (titre) { void a.offsetWidth; a.classList.add("entre"); } }

  // --- Le carnet de bal : qui a dit quoi --------------------------------------------------------------
  let m = null, choisi = null, choisir = null, voix = null;
  const moi = () => R.de(m, reglages.moi);
  function carnet(parle) {
    const jeSais = !moi().vivant;
    $("carnet").className = choisir ? "vote" : "";
    $("carnet").innerHTML = m.gens.map((g) => {
      const secrets = moi().secrets.filter((s) => s.de === g.id), dits = g.indices.map((i) => net(i)).concat(secrets.map((s) => `<i>«\u00a0${net(s.mot).replace(/ /g, "\u00a0")}\u00a0»</i>`));
      const role = (!g.vivant && g.tombe !== "attente") || (jeSais && g.role !== "invite") ? `<em class="${g.role}">${{ invite: "Invité", intrus: "Intrus", blanc: "Carton blanc" }[g.role]}</em> ` : "";
      const v = voix ? Object.keys(voix).filter((q) => voix[q] === g.id).map((q) => `<img src="${window.MODELES[q].portrait}" alt="${NOMS[q]}">`).join("") : "";
      return `<button type="button" data-id="${g.id}" class="qui${g.id === m.joueur ? " toi" : ""}${g.vivant ? "" : " sorti"}${parle === g.id ? " parle" : ""}${choisi === g.id ? " choisi" : ""}" ${choisir && g.vivant && g.id !== m.joueur ? "" : 'tabindex="-1"'}>${image(g.id)}<div><b>${g.id === m.joueur ? "Toi" : court(g.id)}</b><span>${role}${dits.join(", ") || (role ? "" : "&nbsp;")}</span></div><div class="voix">${v}</div></button>`;
    }).join("");
  }
  $("carnet").addEventListener("click", (e) => { const q = e.target.closest(".qui"); if (q) designer(q.dataset.id); });
  function designer(id) { if (!choisir || !id || id === m.joueur || !R.de(m, id).vivant) return; choisi = id; Son.effet("choix"); choisir(); }
  function etape(nom) { $("etapes").querySelector("b").textContent = "Tour " + m.tour; for (const s of $("etapes").querySelectorAll("span")) { s.className = s.dataset.e === nom ? "ici" : ""; s.hidden = s.dataset.e === "valse" && !reglages.valse; } }
  const dire = (html) => { $("action").innerHTML = html ? `<p>${html}</p>` : ""; };

  /** Demande un mot au joueur ; `verifier` rend la raison d'un refus, ou null. */
  function demander(question, bouton, verifier, idee) {
    const f = fil;
    $("action").innerHTML = `<form autocomplete="off"><label for="champ"><span>${net(question)}</span>${idee ? '<button type="button" id="idee">Une idée ?</button>' : ""}</label><input id="champ" name="indice" type="text" maxlength="24" enterkeyhint="send" autocapitalize="sentences" autocorrect="off" spellcheck="false" placeholder="Un seul mot"><button class="b action" type="submit">${net(bouton)}</button></form>`;
    const form = $("action").firstChild, champ = $("champ"), label = form.querySelector("label");
    if (!tactile) champ.focus();
    if (idee) $("idee").onclick = () => { champ.value = idee(); if (!tactile) champ.focus(); };
    champ.oninput = () => { label.classList.remove("non"); label.firstChild.textContent = question; };
    return new Promise((ok, non) => {
      form.onsubmit = (e) => { e.preventDefault(); if (f !== fil) return non(STOP); const pb = verifier(champ.value); if (pb) { label.classList.add("non"); label.firstChild.textContent = pb; champ.focus(); return; } champ.blur(); ok(champ.value.trim()); };
      attentes.push({ s: 1e9, f, ok: () => {}, non });
    });
  }

  // --- La partie ----------------------------------------------------------------------------------------
  const ecran = (e) => { jeu.dataset.ecran = e; taire(); annoncer(""); $("carton").hidden = true; };
  const vivants = () => R.vivants(m).map((g) => g.id);

  async function partie(options = {}) {
    const autres = R.melanger(R.IDS.filter((i) => i !== reglages.moi), Math.random).slice(0, reglages.n - 1);
    m = R.creer({ ids: [reglages.moi, ...autres], joueur: reglages.moi, blanc: reglages.blanc, ...options });
    choisi = choisir = voix = null; sc.nuit(0); sc.projo({ k: 0 });
    ecran("partie"); sc.installer(m.gens.map((g) => g.id)); enCercle(ordreScene(), true); voir("tous"); etape("indices"); carnet(); dire("");
    $("mot").hidden = true; $("mot").classList.remove("cache"); $("mot").querySelector("b").textContent = moi().mot || "Rien";
    await carton(); $("mot").hidden = false;
    for (;;) {
      await indices();
      if (reglages.valse) await valse();
      await vote();
      if (R.issue(m)) break;
      R.tourSuivant(m);
    }
    await fin();
  }
  /** Le joueur au milieu du cercle, au fond : il est toujours face à nous. */
  function ordreScene() { const v = vivants().filter((i) => i !== m.joueur); if (moi().vivant) v.splice(Math.floor(v.length / 2), 0, m.joueur); return v; }

  async function carton() {
    const g = moi(), blanc = !g.mot, f = fil;
    $("c-petit").textContent = blanc ? "Ton carton est blanc" : "Ton mot"; $("c-mot").textContent = g.mot || "Rien"; $("c-texte").textContent = blanc ? "Écoute les autres et fais semblant." : "Quelqu'un a un mot proche. Peut-être toi.";
    $("carton").hidden = false; $("c-carte").classList.remove("vu"); $("c-ok").style.opacity = 0; $("c-ok").disabled = true;
    await new Promise((ok, non) => {
      attentes.push({ s: 1e9, f, ok: () => {}, non });
      $("c-carte").onclick = () => { if ($("c-carte").classList.contains("vu")) return; $("c-carte").classList.add("vu"); $("c-ok").style.opacity = 1; $("c-ok").disabled = false; Son.effet("carton"); };
      $("c-ok").onclick = () => { Son.effet("clic"); ok(); };
    });
    $("carton").hidden = true;
  }

  async function indices() {
    etape("indices"); enCercle(ordreScene());
    for (const [k, id] of m.passage.entries()) {
      const g = R.de(m, id), a = sc.S.gens[id], ici = { ...a.but }, toi = id === m.joueur;
      sc.placer(id, ici.x * 0.45, Math.min(1.1, ici.z + 1.7), 0); voir("un", { id }); carnet(id);
      let mot;
      if (toi) { dire(""); await attendre(0.5); mot = await demander(g.mot ? "Ton indice" : "Fais semblant", "Dire", (t) => R.refus(m, id, t), () => R.idee(m, id)); }
      else { dire(`${NOMS[id]} réfléchit`); await attendre(0.75 + Math.random() * 0.5); mot = R.idee(m, id); }
      dire(""); R.dire(m, id, mot); sc.humeur(id, "parle"); parler(id, mot); Son.effet("mot", { k: k % 7 }); carnet(id);
      await attendre(1.55); taire(); sc.humeur(id, ""); sc.placer(id, ici.x, ici.z, ici.lac);
    }
    carnet(); voir("tous");
  }

  async function valse() {
    const groupes = R.valse(m), v = moi().vivant, i = groupes.findIndex((g) => g.includes(m.joueur)), l = zone().large;
    etape("valse"); dire(""); annoncer("La valse"); sc.valser(groupes); Object.assign(sc.S.valse, { vedette: i, moi: v ? groupes[i].indexOf(m.joueur) : 0, centre: v, rayon: l ? 2.6 : 2 }); voir(v ? "couple" : "valse");
    for (const g of groupes) for (const id of g) if (id !== m.joueur) R.chuchoter(m, id, R.oreille(g, id), R.idee(m, id, true));
    await attendre(1.5); annoncer("");
    if (v) {
      const g = groupes[i], a = R.oreille(g, m.joueur), de = g.find((id) => id !== m.joueur && R.oreille(g, id) === m.joueur), recu = moi().secrets.pop();
      carnet();
      const mot = await demander(`Chuchote un mot ${au(a)}`, "Chuchoter", (t) => R.refus(m, m.joueur, t, true), () => R.idee(m, m.joueur, true));
      R.chuchoter(m, m.joueur, a, mot); Son.effet("secret"); parler(m.joueur, mot, "petit secret"); dire(`Seul ${bas(a)} t'entend`);
      await attendre(1.5); moi().secrets.push(recu); Son.effet("secret"); parler(de, recu.mot, "secret"); dire(`${NOMS[de]} te répond à l'oreille`); carnet(de);
      await attendre(2.6);
    } else await attendre(2.6);
    taire(); dire(""); sc.valser(null); enCercle(ordreScene()); voir("tous"); carnet();
    await attendre(0.7);
  }

  async function discuter(f) {
    for (let k = 0; k < 2; k++) {
      await attendre(k ? 2.2 : 1); if (f.fini) return;
      const r = R.remarque(m); if (!r || (k && r.de === f.dernier)) return;
      f.dernier = r.de; const s = r.sur === m.joueur;
      parler(r.de, R.melanger([`«\u00a0${r.mot}\u00a0», sérieusement ?`, `«\u00a0${r.mot}\u00a0» ? ${s ? "Explique-toi" : "Bizarre"}.`, `${s ? "Toi, avec" : NOMS[r.sur] + ", avec"} «\u00a0${r.mot}\u00a0»…`], Math.random)[0], "petit");
      Son.effet("choix"); await attendre(2.6); if (f.fini) return; taire();
    }
  }

  async function vote() {
    etape("vote"); choisi = null; const v = moi().vivant, f = { fini: false };
    voir("tous");
    if (v) {
      const bavardage = discuter(f).catch(() => {});
      await new Promise((ok, non) => {
        const h = fil; attentes.push({ s: 1e9, f: h, ok: () => {}, non });
        choisir = () => {
          carnet(); $("action").innerHTML = `<p>Qui n'a pas le même mot ?</p><button class="b action" type="button" ${choisi ? "" : "disabled"}>${choisi ? "Démasquer " + bas(choisi) : "Choisis quelqu'un"}</button>`;
          if (choisi) { const q = sc.S.gens[choisi]; sc.projo({ x: q.x, z: q.z, r: 0.95, k: 0.5 }); $("action").querySelector("button").onclick = () => ok(); }
        };
        choisir();
      });
      f.fini = true; void bavardage; taire();
    } else await attendre(0.8);
    const votes = {}; if (v) votes[m.joueur] = choisi;
    for (const g of R.vivants(m)) if (g.id !== m.joueur) votes[g.id] = R.vote(m, g.id);
    choisir = null; choisi = null; voix = {}; dire("Les votes tombent"); sc.projo({ k: 0 });
    let k = 0; for (const q of R.melanger(Object.keys(votes), Math.random)) { voix[q] = votes[q]; const a = sc.S.gens[q], b = sc.S.gens[votes[q]]; a.regVers = Math.max(-0.7, Math.min(0.7, Math.atan2(b.x - a.x, b.z - a.z + 2.2) - a.lac)); Son.effet("jeton", { k: k++ }); carnet(); await attendre(0.24); }
    const { tete, cible } = R.depouiller(m, votes);
    await attendre(0.6);

    // Le noir, le projecteur qui cherche, et le masque qui tombe.
    dire(tete.length > 1 ? "Égalité : le projecteur choisit" : ""); Son.silence(true); Son.effet("noir"); sc.nuit(1);
    const passe = tete.length > 1 ? [...tete, ...tete, ...tete].slice(0, 6) : R.melanger(vivants().filter((i) => i !== cible), Math.random).slice(0, 4);
    if (passe[passe.length - 1] === cible) passe.pop();
    Son.effet("roulement", { duree: 0.5 + passe.length * 0.42 + 0.8 });
    const p0 = sc.S.gens[passe[0]]; Object.assign(sc.S.projo, { x: p0.x, z: p0.z }); await attendre(0.45);
    for (const [i, id] of [...passe, cible].entries()) { const q = sc.S.gens[id]; sc.projo({ x: q.x, z: q.z, r: 1.05, k: 1, vite: 9 }); Son.effet("projo"); await attendre(0.26 + i * 0.06); }
    const c = sc.S.gens[cible]; for (const a in sc.S.gens) sc.S.gens[a].regVers = 0;
    sc.placer(cible, c.x * 0.3, 1.5, 0); const suivi = setInterval(() => sc.projo({ x: c.x, z: c.z, r: 1.15, k: 1 }), 30);
    voir("revele", { id: cible }); await attendre(0.75).finally(() => clearInterval(suivi)); sc.projo({ x: c.x, z: c.z }); sc.humeur(cible, "tremble"); await attendre(0.55);
    const role = R.demasquer(m, cible); sc.humeur(cible, "choque"); sc.tomber(cible); Son.effet("masque");
    await attendre(0.75);
    const moiCible = cible === m.joueur, pluriel = m.gens.filter((g) => g.role === "intrus").length > 1;
    Son.effet(role === "invite" ? "invite" : "intrus"); voix = null; carnet(); dire("");
    annoncer(role === "intrus" && pluriel ? "Un intrus" : ROLES[role], moiCible ? "C'était toi" : NOMS[cible]);
    await attendre(1.9);
    if (role !== "invite") {
      // La dernière chance : trouver le mot des invités.
      annoncer(""); let essai;
      if (moiCible) essai = await demander("Dernière chance : le mot des invités ?", "Tenter", (t) => (t.trim() ? null : "Écris un mot."));
      else { dire(`Dernière chance : ${bas(cible)} cherche votre mot`); await attendre(1.6); essai = R.devineIA(m, cible); }
      dire(""); const juste = R.deviner(m, cible, essai); sc.humeur(cible, "parle"); parler(cible, essai + " ?"); Son.effet("mot"); await attendre(1.4); taire();
      annoncer(juste ? "Exact" : "Raté"); Son.effet(juste ? "gagne" : "perdu"); sc.humeur(cible, juste ? "fete" : "boude"); await attendre(1.6); taire();
    }
    annoncer(""); sc.ramasser(cible); sc.nuit(0); sc.projo({ k: 0 }); Son.silence(false); if (!m.fin) sc.humeur(cible, "");
    if (!R.issue(m)) { const n = m.gens.filter((g) => !g.vivant).length - 1, a = [0, -0.55, 0.55, -1.05, 1.05, -0.28, 0.28][n % 7]; sc.placer(cible, Math.sin(a) * 2.35, -8.2 + Math.cos(a) * 2.35, a * 0.6, false, 0.4); }
    enCercle(ordreScene()); voir("tous"); await attendre(m.fin ? 0.2 : 1);
    if (moiCible && !m.fin) { vitesse = 1.5; dire("Tu vois tout, maintenant"); carnet(); await attendre(1.6); }
  }

  async function fin() {
    const f = m.fin, gagne = f.qui.includes(m.joueur), un = f.qui.length === 1;
    vitesse = 1; ecran("fin"); sc.nuit(0); sc.projo({ k: 0 }); Son.silence(false); Son.effet(gagne ? "gagne" : "perdu");
    $("f-titre").textContent = f.gagne === "invites" ? (gagne ? "Les invités gagnent" : "Les invités t'ont eu") : f.gagne === "vol" ? (gagne ? "Tu voles la victoire" : `${NOMS[f.qui[0]]} vole la victoire`) : un ? (gagne ? "Personne ne t'a eu" : `${NOMS[f.qui[0]]} vous a bien eus`) : gagne ? "Vous les avez bien eus" : "Les intrus gagnent";
    const bloc = (role, titre, mot) => { const q = m.gens.filter((g) => g.role === role); return q.length ? `<div><small>${titre}</small><span class="titre${Math.max(...mot.split(" ").map((x) => x.length)) > 8 ? " long" : ""}">${net(mot)}</span><p>${q.map((g) => image(g.id, g.id === m.joueur ? "toi" : "")).join("")}</p></div>` : ""; };
    $("f-mots").innerHTML = bloc("invite", "Invités", m.mot) + bloc("intrus", m.gens.filter((g) => g.role === "intrus").length > 1 ? "Intrus" : "L'intrus", m.motIntrus) + bloc("blanc", "Carton blanc", "Rien");
    const perdants = m.gens.map((g) => g.id).filter((i) => !f.qui.includes(i)), l = zone().large;
    f.qui.forEach((id, i) => { const n = f.qui.length, u = n < 2 ? 0 : i / (n - 1) - 0.5; sc.placer(id, u * Math.min(l ? 5.2 : 3.1, n * 1.15), 0.7 - Math.abs(u) * 1.2 - (i % 2) * (l ? 0 : 0.8), -u * 0.5); sc.humeur(id, "fete"); });
    perdants.forEach((id, i) => { const n = perdants.length, u = n < 2 ? 0.3 : i / (n - 1) - 0.5; sc.placer(id, u * Math.min(l ? 6.5 : 4, n * 1.2), -3.1 + Math.abs(u) * 0.6, -u * 0.5); sc.humeur(id, "boude"); });
    voir("fin"); sc.confettis(110); await attendre(0.8);
    for (const g of m.gens) if (g.role !== "invite" && sc.S.gens[g.id].masque.pose) { sc.tomber(g.id); Son.effet("masque"); await attendre(0.35); }
    await attendre(2.2); for (const g of m.gens) sc.ramasser(g.id);
    for (;;) { await attendre(1.6); sc.confettis(26); }
  }

  // --- L'accueil joue tout seul ------------------------------------------------------------------------
  async function accueil() {
    ecran("accueil"); sc.nuit(0); sc.projo({ k: 0 }); Son.silence(false); voir("accueil"); garder();
    const L = $("legende"), legende = (t) => { if (!t) return L.classList.add("cache"); L.textContent = t; L.classList.remove("cache"); };
    const ids = R.melanger(R.IDS, Math.random).slice(0, 8), couples = [ids.slice(0, 2), ids.slice(2, 4), ids.slice(4, 6), ids.slice(6, 8)];
    const enValse = () => { sc.valser(couples); sc.S.valse.rayon = zone().large ? 2.7 : 1.9; };
    for (let k = 0; ; k++) {
      sc.installer(ids); enValse(); sc.S.valse.t = 3; for (const g of couples) for (const id of g) sc.placer(id, 0, 0, 0, true);
      const c = ids[k % 8]; legende(""); await attendre(2.6);
      legende("Chuchote pendant la valse"); parler(ids[(k + 3) % 8], "Broche", "secret"); await attendre(3); taire(); legende("");
      sc.valser(null); enCercle(ids); await attendre(1.5);
      legende("Donne un indice"); for (const [i, t] of [["Sauce"], ["Pain"], ["Fromage"]].map((x, j) => [ids[(k + 5 + j) % 8] === c ? ids[(k + 4) % 8] : ids[(k + 5 + j) % 8], x[0]])) { sc.humeur(i, "parle"); parler(i, t); await attendre(1.3); sc.humeur(i, ""); }
      taire(); legende("Démasque l'intrus"); sc.nuit(0.85); const q = sc.S.gens[c]; sc.projo({ x: q.x, z: q.z, r: 1.1, k: 1 }); sc.humeur(c, "tremble"); await attendre(1.5); sc.humeur(c, "choque"); sc.tomber(c); await attendre(2.6);
      sc.nuit(0); sc.projo({ k: 0 }); legende(""); await attendre(0.8);
    }
  }

  // --- Le salon -------------------------------------------------------------------------------------------
  function salon() {
    lancer(async () => { ecran("salon"); taire(); sc.nuit(0.25); montrer(); voir("seul"); for (;;) { sc.humeur(reglages.moi, "parle"); await attendre(3.4); } });
  }
  function montrer() { sc.installer([reglages.moi]); sc.placer(reglages.moi, 0, 0, 0, true); sc.projo({ x: 0, z: 0, r: 1.5, k: 0.55 }); peindre(); }
  function peindre() {
    $("s-nom").textContent = NOMS[reglages.moi];
    $("s-grille").innerHTML = R.IDS.map((i) => `<button type="button" data-id="${i}" aria-label="${NOMS[i]}" aria-pressed="${i === reglages.moi}">${image(i)}</button>`).join("");
    $("s-nombre").innerHTML = [4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-n="${n}" aria-pressed="${n === reglages.n}">${n}</button>`).join("");
    $("s-valse").setAttribute("aria-checked", reglages.valse); $("s-blanc").setAttribute("aria-checked", reglages.blanc);
  }
  $("s-grille").onclick = (e) => { const b = e.target.closest("button"); if (b && b.dataset.id !== reglages.moi) { reglages.moi = b.dataset.id; Son.effet("choix"); montrer(); sc.humeur(reglages.moi, "parle"); garder(); } };
  $("s-nombre").onclick = (e) => { const b = e.target.closest("button"); if (b) { reglages.n = +b.dataset.n; Son.effet("clic"); peindre(); garder(); } };
  for (const q of ["valse", "blanc"]) $("s-" + q).onclick = () => { reglages[q] = !reglages[q]; Son.effet("clic"); peindre(); garder(); };

  // --- Boutons ---------------------------------------------------------------------------------------------
  const clic = (id, f) => $(id).addEventListener("click", () => { Son.effet("clic"); f(); });
  addEventListener("pointerdown", () => { Son.deverrouiller(); Son.musique(); }, { capture: true });
  addEventListener("keydown", () => { Son.deverrouiller(); Son.musique(); }, { capture: true, once: true });
  clic("a-jouer", salon); clic("s-jouer", () => { garder(); lancer(partie); }); clic("f-rejouer", () => lancer(partie)); clic("f-changer", salon);
  $("mot").onclick = () => $("mot").classList.toggle("cache");
  const peindreSon = () => { const s = Son.reglages.musique || Son.reglages.effets; $("b-son").classList.toggle("muet", !s); $("b-son").setAttribute("aria-label", s ? "Couper le son" : "Remettre le son"); $("p-son").textContent = s ? "Couper le son" : "Remettre le son"; };
  const basculerSon = () => { const s = !(Son.reglages.musique || Son.reglages.effets); Son.regler({ musique: s, effets: s }); peindreSon(); };
  clic("b-son", basculerSon); clic("p-son", basculerSon); peindreSon();
  clic("b-pause", () => { pause = true; $("f-pause").hidden = false; $("p-reprendre").focus(); });
  clic("p-reprendre", () => { pause = false; $("f-pause").hidden = true; });
  clic("p-quitter", () => { $("f-pause").hidden = true; lancer(accueil); });
  const aide = () => { $("f-aide").hidden = false; $("ai-ok").focus(); }; clic("b-aide", aide); clic("p-aide", aide); clic("ai-ok", () => ($("f-aide").hidden = true));
  addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (!$("f-aide").hidden) $("f-aide").hidden = true; else if (jeu.dataset.ecran === "partie") $(pause ? "p-reprendre" : "b-pause").click(); });
  $("hud").addEventListener("click", (e) => { if (e.target === $("hud")) designer(sc.toucher(e.clientX, e.clientY)); });
  $("gl").addEventListener("click", (e) => { if (choisir) designer(sc.toucher(e.clientX, e.clientY)); });
  // Le clavier du téléphone prend la moitié de l'écran : le jeu se serre au-dessus.
  if (window.visualViewport) { const serrer = () => { const h = visualViewport.height, k = visualViewport.scale > 1.01 ? 0 : innerHeight - h; jeu.style.height = k > 80 ? h + "px" : ""; jeu.classList.toggle("serre", (k > 80 ? h : innerHeight) < 560 && innerWidth < 560); if (k > 80) scrollTo(0, 0); }; visualViewport.addEventListener("resize", serrer); serrer(); }

  // --- La boucle, qui s'allège si l'appareil peine -------------------------------------------------------
  let avant = 0, lent = 0, images = 0, resserre = 0;
  function pas(dt, muet) { const d = pause ? 0 : dt * vitesse; tic(d); sc.rendre({ dt: d, camera, muet }); suivre(); }
  function boucle(t) {
    requestAnimationFrame(boucle);
    const dt = Math.min(0.1, (t - avant) / 1000 || 0.016); avant = t; pas(Math.min(0.05, dt));
    if (!document.hidden) { lent += dt; if (++images === 50) { if (lent / images > 1 / 28 && resserre < 3) { resserre++; if (resserre === 1) sc.S.net = 1.4; else if (resserre === 2) sc.S.reflet = false; else sc.S.net = 1; } lent = images = 0; } }
  }

  (async () => {
    let n = 0; const total = R.IDS.length;
    for (const id of R.IDS) { await sc.charger(id, window.MODELES[id].corps); $("chargement").querySelector("i").style.setProperty("--v", (100 * ++n) / total + "%"); }
    lancer(accueil);
    if (TEST) {
      const souffler = () => new Promise((ok) => setTimeout(ok, 0));
      window.__bal = { sc, R, reglages, partie: (o) => lancer(() => partie(o)), salon, etat: () => ({ m, choisi, vue, ecran: jeu.dataset.ecran }), avance: async (s, fin = true) => { sc.S.l = innerWidth; sc.S.h = innerHeight; for (let t = 0; t < s; t += 0.05) { pas(0.05, true); sc.vieillir(0.05); await souffler(); } if (fin) pas(0.001, false); } };
    } else requestAnimationFrame(boucle);
    $("chargement").style.opacity = 0; setTimeout(() => $("chargement").remove(), 450);
  })();
})();

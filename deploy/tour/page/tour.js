"use strict";
// Tour de contrôle iPhone. La page affiche et demande ; c'est le garde (deploy/tour/garde.py) qui vérifie et qui lance.
// Tout ce qui vient du serveur (pseudos, titres) passe par ech() avant d'entrer dans la page.
{
const $ = (s) => document.querySelector(s);
const ech = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const trait = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  fermer: trait('<path d="M6 6l12 12M18 6L6 18"/>'),
  fleche: trait('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  attention: trait('<path d="M12 4l9 16H3zM12 10v4M12 17v.01"/>'),
  visage: trait('<path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2M8 9v1.500M16 9v1.500M12.500 9v4h-1M8.500 16c2 1.700 5 1.700 7 0"/>'),
  colis: trait('<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>'),
  livre: trait('<path d="M5 4h14v16H5zM9 9h6M9 13h6"/>'),
  retirer: trait('<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M3 3l18 18"/>'),
  telephone: trait('<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18h2"/>'),
  ouvrir: trait('<path d="M7 17L17 7M9 7h8v8"/>'),
  tourner: trait('<path d="M20 11a8 8 0 1 0-2.300 5.700"/><path d="M20 4v7h-7"/>'),
  partager: trait('<path d="M8 10H6v11h12V10h-2M12 14V3M8 7l4-4 4 4"/>'),
};
const JEUX = { contrat: "Le contrat", balance: "La balance", tierlist: "Tierlist", file: "La file", nain: "Le nain et les 5 questions", etage: "Dernier étage", course: "La course du rat", lucarne: "La lucarne", plus: "Plus ou moins", neuf: "Les neuf vies", tour: "La tour du Roi gobelin", poids: "Le poids lourd", bal: "Le bal masqué" };
const TETES = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee"];
const PHASES = { preparation: "en préparation", propositions: "propositions ouvertes", nominations: "nominations", vote: "vote ouvert", coulisses: "coulisses", ceremonie: "cérémonie", terminee: "terminée", archivee: "archivée" };
const SERVICES = { app_production: "Site en ligne", app_preprod: "Préproduction", postgres: "Base de données", caddy: "Accès web" };
const ONGLETS = [["versions", "Versions", "liste"], ["usage", "Usage", "manette"], ["serveur", "Serveur", "reglages"], ["historique", "Historique", "recents"]];
const DOMAINE = location.hostname.replace(/^tour\./, "");

const e = { onglet: "versions", d: null, versions: null, le: 0, hors: null, tout: false, jour: null, suivi: false, prete: false };

/* ----- Demandes au serveur ----- */
class Refus extends Error { constructor(message, code) { super(message); this.code = code; } }
async function demander(c, corps = {}) {
  let r;
  try { r = await fetch("/api/" + c, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps), signal: AbortSignal.timeout(50000) }); }
  catch { throw new Refus("Pas de connexion.", 0); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Refus(d.erreur || "Le serveur ne répond pas.", r.status);
  return d;
}

/* ----- Face ID (clé d'accès) ----- */
const enB64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function signer(defi, cle) {
  let k;
  try {
    k = await navigator.credentials.get({ publicKey: { challenge: deB64(defi), rpId: location.hostname, userVerification: "required", timeout: 90000,
      allowCredentials: cle ? [{ type: "public-key", id: deB64(cle) }] : [] } });
  } catch { throw new Refus("Face ID annulé. Rien n'a changé.", 0); }
  return { cle: enB64(k.rawId), client: enB64(k.response.clientDataJSON), donnees: enB64(k.response.authenticatorData), signature: enB64(k.response.signature) };
}
async function creerCle(defi) {
  let k;
  try {
    const moi = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("tour-de-controle"));
    k = await navigator.credentials.create({ publicKey: { challenge: deB64(defi), rp: { id: location.hostname, name: "Tour de contrôle" },
      user: { id: new Uint8Array(moi), name: "Tour de contrôle", displayName: "Tour de contrôle" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }],
      authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "required", requireResidentKey: true, userVerification: "required" }, attestation: "none", timeout: 90000 } });
  } catch { throw new Refus("Face ID annulé. Rien n'a changé.", 0); }
  const r = k.response;
  return { cle: enB64(k.rawId), client: enB64(r.clientDataJSON), donnees: enB64(r.getAuthenticatorData()), publique: enB64(r.getPublicKey()) };
}

/* ----- Mots et nombres ----- */
const nf = new Intl.NumberFormat("fr-FR");
const nombre = (n) => (typeof n === "number" && Number.isFinite(n) ? nf.format(n) : "–");
const date = (d, o) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", ...o }).format(d);
const heure = (d) => { const [h, m] = date(d, { hour: "numeric", minute: "2-digit", hourCycle: "h23" }).split(":"); return `${+h} h${m === "00" ? "" : " " + m}`; };
const quand = (d) => `${date(d, { day: "numeric", month: "short" })}, ${heure(d)}`;
const jourCle = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);
function duree(s) {
  const j = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return j ? `${j} j${h ? ` ${h} h` : ""}` : h ? `${h} h${m ? " " + String(m).padStart(2, "0") : ""}` : `${Math.max(1, m)} min`;
}
const ilYa = (d) => duree(Math.max(0, (Date.now() - d) / 1000));
const go = (n) => `${(n / 2 ** 30).toLocaleString("fr-FR", { maximumFractionDigits: n < 10 * 2 ** 30 ? 1 : 0 })} Go`;
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

/* ----- Versions : même lecture que la Tour du Mac (deploy/mac/tour/index.html) ----- */
function lireVersions(texte) {
  texte = texte.slice(0, 400000);
  const total = parseInt((/^total (\d+)/m.exec(texte) || [0, "0"])[1], 10);
  const parSha = new Map();
  texte.replace(/^total \d+\n/, "").split("\x1e").map((r) => r.replace(/^\n+/, "")).filter((r) => r.includes("\x1f")).forEach((r, i) => {
    const [sha, , long, corps] = r.split("\x1f"), sujet = long.slice(0, 200);
    let titre = /^Merge pull request #\d+ from/.test(sujet) ? (corps || "").trim().split("\n")[0].slice(0, 200) || sujet : sujet;
    titre = titre.replace(/^Merge pull request #\d+\s*:?\s*/, "").replace(/\s*\(#\d+\)$/, "");
    parSha.set(sha.trim(), { sha: sha.trim(), titre: titre.charAt(0).toUpperCase() + titre.slice(1), numero: total - i });
  });
  return parSha;
}
const version = (sha) => (sha ? e.versions.get(sha) || { sha, titre: "", numero: null } : null);
const nom = (v) => (v ? v.numero || v.sha.slice(0, 7) : "–");
const enLigne = () => version(e.d.tableau.versions?.production?.version);
const prete = () => version(e.d.possibles.avancer);
const avant = () => version(e.d.possibles.revenir);
const panne = () => e.d.sites.production.code !== 200;
function nouveautes() {
  const de = enLigne(), a = prete();
  if (!a) return [];
  const l = de?.numero && a.numero ? [...e.versions.values()].filter((v) => v.numero > de.numero && v.numero <= a.numero) : [];
  return l.length ? l : [a];
}

/* ----- Les quatre pages ----- */
const pages = {
  versions() {
    const v = enLigne(), p = panne(), n = nouveautes(), depuis = Date.parse(e.d.tableau.versions?.production?.depuis);
    const mesures = e.d.tableau.serveur?.mesures || [];
    let k = mesures.length; while (k > 0 && mesures[k - 1][5] < 0) k--;
    const chute = k < mesures.length ? new Date(mesures[k][0] * 1000) : null;
    const vues = e.tout ? n : n.slice(0, 3);
    return `<section class="enseigne ${p ? "panne" : ""}" aria-label="Version en ligne"><img src="/img/nain.webp" alt=""><span class="etat ${p ? "ko" : ""}">${p ? "Ne répond plus" : "En ligne"}</span>
      <div><div class="grand num" ${v && !v.numero ? 'style="font-size:34px"' : ""}><small>Version</small>${ech(nom(v))}</div>
      <p>${p ? (chute ? `Depuis ${heure(chute)}, il y a ${ilYa(chute)}` : "Depuis un instant") : `Répond en ${nombre(e.d.sites.production.ms)} ms${depuis ? `<br>Depuis ${ilYa(depuis)}` : ""}`}</p></div></section>` +
    (n.length ? `<section class="ticket" aria-label="Ce qui partira"><div class="ticket-tete"><div><b>${n.length > 1 ? `${n.length} nouveautés prêtes` : "1 nouveauté prête"}</b><span class="petit doux">En préproduction, Version ${ech(nom(prete()))}</span></div>
      <a class="bouton court teinte" href="https://preprod.${DOMAINE}" target="_blank" rel="noopener">Voir ${I.ouvrir}</a></div>
      <ul>${vues.map((x) => `<li><span class="n num">${ech(nom(x))}</span><span>${ech(x.titre)}</span></li>`).join("")}</ul>
      ${n.length > vues.length ? `<button class="tout" data-tout>Voir ${n.length - vues.length > 1 ? `les ${n.length - vues.length} autres` : "la dernière"}</button>` : ""}</section>`
    : e.d.possibles.a_verifier ? `<section class="ticket vide"><img src="/img/liste.webp" alt=""><div><b>Version ${ech(nom(version(e.d.possibles.a_verifier)))} à vérifier</b><br><span class="petit doux">Pas encore reconnue dans le projet. Réessaie dans une minute.</span></div></section>`
    : `<section class="ticket vide"><img src="/img/liste.webp" alt=""><div><b>Rien à lancer</b><br><span class="petit doux">Aucune nouveauté en préproduction.</span></div></section>`);
  },
  usage() {
    const u = e.d.tableau.usage || {}, a = u.activite, p = u.parties, j = u.jungles;
    if (!a) return vide("Les chiffres d'usage sont illisibles pour l'instant.");
    const jours = derniersJours(a.par_jour || []), max = Math.max(1, ...jours.map((x) => x.actifs));
    const jeux = (p?.par_jeu || []).filter((x) => x.p7j > 0).sort((x, y) => y.p7j - x.p7j).slice(0, 6), gens = a.plus_actifs || [];
    return `<section class="chiffres num"><div><b>${nombre(a.aujourdhui)}</b><span>actifs aujourd'hui</span></div><div><b>${nombre(a.actifs_7j)}</b><span>actifs cette semaine</span></div><div><b>${nombre(p?.p7j)}</b><span>parties cette semaine</span></div></section>
    <section class="bloc"><div class="lu" id="lu"></div><div class="jours">${jours.map((x, i) => `<button data-jour="${i}" aria-label="${ech(leJour(x, i))} : ${x.actifs}"><i style="height:${Math.max(2, (x.actifs / max) * 100)}%"></i></button>`).join("")}</div><div class="bornes"><span>${ech(leJour(jours[0], 0))}</span><span>aujourd'hui</span></div></section>
    ${jeux.length ? `<section class="bloc"><h2>Les jeux de la semaine</h2><ul class="rangs">${jeux.map((x) => `<li>${JEUX[x.jeu] ? `<img src="/img/jeu-${x.jeu}.webp" alt="">` : '<span class="lettre"></span>'}<div><b>${ech(JEUX[x.jeu] || x.jeu)}</b><div class="fil"><i style="width:${pct(x.p7j, jeux[0].p7j)}%"></i></div></div><span class="v num">${nombre(x.p7j)}</span></li>`).join("")}</ul></section>` : ""}
    ${gens.length ? `<section class="bloc"><h2>Les plus présents</h2><ul class="rangs">${gens.map((x) => `<li class="ronde">${TETES.includes(x.figurine) ? `<img src="/img/tete-${x.figurine}.webp" alt="">` : `<span class="lettre">${ech([...String(x.nom || "?")][0].toUpperCase())}</span>`}<b>${ech(x.nom)}</b><span class="v num">${duree(x.secondes)}</span></li>`).join("")}</ul></section>` : ""}
    ${j ? `<section class="bloc edition"><h2>${ech(j.nom)}, ${ech(PHASES[j.phase] || j.phase)}</h2><div class="chiffres num"><div><b>${nombre(j.participants)}</b><span>participants</span></div><div><b>${nombre(j.propositions)}</b><span>propositions</span></div><div><b>${nombre(j.votes_secrets)}</b><span>votes</span></div></div></section>` : ""}`;
  },
  serveur() {
    const s = e.d.tableau.serveur || {}, y = s.systeme;
    if (!y) return vide("L'état du serveur est illisible pour l'instant.");
    const cpu = s.mesures?.length ? s.mesures.at(-1)[1] : pct(y.charge[0], y.coeurs), mem = y.memoire.total - y.memoire.disponible;
    const jauges = [["Processeur", cpu, `${cpu} %`], ["Mémoire", pct(mem, y.memoire.total), `${go(mem)} sur ${go(y.memoire.total)}`], ["Disque", pct(y.disque.utilise, y.disque.utilise + y.disque.libre), `${go(y.disque.libre)} libres`]];
    const services = (s.conteneurs || []).filter((c) => SERVICES[c.service]).map((c) => [SERVICES[c.service], c.etat === "running" && !/unhealthy/.test(c.statut || "")]);
    const plein = jauges.find((x) => x[1] >= 85), arret = services.find((x) => !x[1]);
    const titre = panne() ? "Le site ne répond plus" : arret ? `${arret[0]} : arrêt` : plein ? `${plein[0]} presque au bout` : "Tout va bien";
    const sauvegarde = (s.sauvegardes || []).at(-1);
    return `<section class="sante"><img src="/img/reglages.webp" alt=""><div><b>${ech(titre)}</b><span class="doux petit">Allumé depuis ${duree(y.depuis_secondes)}</span></div></section>
    <section class="bloc jauges">${jauges.map(([t, v, x]) => `<div><span><b>${t}</b><span class="doux petit num">${x}</span></span><div class="fil"><i style="width:${Math.min(100, v)}%${v >= 85 ? ";background:var(--alerte)" : ""}"></i></div></div>`).join("")}</section>
    ${serie().length > 1 ? `<section class="bloc"><div class="lu" id="lu-ms"></div><svg class="courbe" id="courbe" role="img" aria-label="Temps de réponse du site sur 24 heures"></svg><div class="bornes"><span>${quand(new Date(serie()[0].t))}</span><span>maintenant</span></div></section>` : ""}
    <section class="bloc"><ul class="services">${services.map(([t, ok]) => `<li><span>${t}</span><span class="etat" ${ok ? "" : 'style="color:var(--alerte)"'}>${ok ? "en marche" : "arrêté"}</span></li>`).join("")}<li><span>Dernière sauvegarde</span><span class="doux petit">${sauvegarde ? ech(date(new Date(sauvegarde.jour + "T12:00:00Z"), { weekday: "short", day: "numeric", month: "short" })) : "aucune"}</span></li></ul></section>`;
  },
  historique() {
    const prod = e.d.tableau.versions?.production?.version, a = avant();
    const l = (e.d.tableau.versions?.historique || []).filter((h) => h.env === "production").reverse().slice(0, 12);
    if (!l.length) return vide("Aucune mise en ligne pour l'instant.");
    let ici = false, remise = false;
    return `<h2 style="font-size:26px;letter-spacing:-.04em;margin:6px 0 8px">Mises en ligne</h2><ul class="passe">${l.map((h) => {
      const v = version(h.version), ok = h.statut === "ok", actuelle = ok && !ici && h.version === prod, bouton = ok && !remise && a && h.version === a.sha;
      if (actuelle) ici = true; if (bouton) remise = true;
      return `<li class="${actuelle ? "ici" : ""}"><div class="l"><b class="num">Version ${ech(nom(v))}</b>${actuelle ? '<span class="etat petit">en ligne</span>' : !ok ? '<span class="etat petit" style="color:var(--alerte)">ratée</span>' : bouton ? `<button class="bouton second court" data-lancer="revenir">Remettre</button>` : ""}</div><p>${v.titre ? ech(v.titre) + "<br>" : ""}${quand(new Date(h.le))}</p></li>`;
    }).join("")}</ul>`;
  },
};
const vide = (t) => `<section class="bloc" style="text-align:center"><p class="doux">${ech(t)}</p></section>`;
function derniersJours(liste) {
  const par = new Map(liste.map((x) => [x.jour, x]));
  return Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 86400000); return { d, actifs: par.get(jourCle(d))?.actifs || 0 }; });
}
const leJour = (x, i) => (i === 13 ? "aujourd'hui" : date(x.d, { weekday: "short", day: "numeric", month: "short" }));
function lireJour(i) {
  e.jour = i;
  const x = derniersJours(e.d.tableau.usage.activite.par_jour || [])[i];
  $("#lu").innerHTML = `<b class="num">${nombre(x.actifs)} ${x.actifs > 1 ? "personnes" : "personne"}</b><span class="doux petit">${ech(leJour(x, i))}</span>`;
  document.querySelectorAll("[data-jour]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.jour === i)));
}
const serie = () => (e.d.tableau.serveur?.mesures || []).filter((m) => m[0] > Date.now() / 1000 - 86400).map((m) => ({ t: m[0] * 1000, v: m[5] }));
function courbe() {
  const s = $("#courbe"); if (!s) return;
  const pts = serie(), L = s.clientWidth, H = 120, max = Math.max(200, ...pts.map((p) => p.v)) * 1.1, t0 = pts[0].t, t1 = pts.at(-1).t;
  const X = (t) => 7 + ((t - t0) / Math.max(1, t1 - t0)) * (L - 14), Y = (v) => H - 4 - (Math.max(0, v) / max) * (H - 12);
  let d = "", trou = true;
  for (const p of pts) { if (p.v < 0) { trou = true; continue; } d += `${trou ? "M" : "L"}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`; trou = false; }
  const poser = (p) => {
    s.innerHTML = `<path d="${d}" fill="none" stroke="var(--donnee)" stroke-width="2.500" stroke-linejoin="round"/><path d="M${X(p.t)} 0V${H}" stroke="var(--trait)"/>${p.v < 0 ? "" : `<circle cx="${X(p.t)}" cy="${Y(p.v)}" r="6" fill="var(--donnee)" stroke="var(--carte)" stroke-width="3"/>`}`;
    $("#lu-ms").innerHTML = `<b class="num">${p.v < 0 ? "Pas de réponse" : nombre(p.v) + " ms"}</b><span class="doux petit">${p === pts.at(-1) ? "temps de réponse" : heure(new Date(p.t))}</span>`;
  };
  poser(pts.at(-1));
  s.onpointerdown = s.onpointermove = (ev) => { const r = s.getBoundingClientRect(), t = t0 + ((ev.clientX - r.left - 7) / (r.width - 14)) * (t1 - t0); poser(pts.reduce((m, p) => (Math.abs(p.t - t) < Math.abs(m.t - t) ? p : m))); };
}

/* ----- Dessin ----- */
function cadre() {
  $("#tel").innerHTML = `<header class="haut"><h1>Tour de contrôle<small id="maj" aria-live="polite"></small></h1>
    <button class="rond" id="b-garde" aria-label="Qui peut lancer"><img src="/img/cle.webp" alt=""></button>
    <button class="rond" id="b-maj" aria-label="Actualiser">${I.tourner}</button></header>
    <div id="bandeau"></div><main id="page"><div class="attente" role="status" aria-label="Chargement"></div></main>
    <div class="fondu bas" id="fondu"></div>
    <div class="lancer" id="lancer" hidden><button class="bouton" id="b-lancer"></button><img src="/img/sonnette.webp" alt=""></div>
    <nav class="barre" id="barre" aria-label="Parties">${ONGLETS.map(([k, t, i]) => `<button data-onglet="${k}"><img src="/img/${i}.webp" alt="">${t}</button>`).join("")}</nav>`;
  $("#b-garde").onclick = garde;
  $("#b-maj").onclick = () => charger(true);
}
function dessiner() {
  $("#maj").textContent = e.le ? `À jour, ${Date.now() - e.le < 60000 ? "à l'instant" : "il y a " + ilYa(e.le)}` : "";
  $("#bandeau").innerHTML = e.hors ? `<div class="bandeau" role="status">${I.attention}<span>${ech(e.hors)}</span></div>` : "";
  document.querySelectorAll("[data-onglet]").forEach((b) => (b.dataset.onglet === e.onglet ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  if (!e.d) return;
  $("#page").innerHTML = pages[e.onglet]();
  const sens = panne() && avant() ? "revenir" : prete() ? "avancer" : null, montre = e.onglet === "versions" && sens;
  $("#lancer").hidden = !montre;
  $("#fondu").className = "fondu" + (montre ? "" : " bas");
  if (montre) { $("#b-lancer").textContent = sens === "revenir" ? `Remettre la ${nom(avant())}` : `Mettre en ligne la ${nom(prete())}`; $("#b-lancer").dataset.lancer = sens; }
  if (e.onglet === "usage" && $("#lu")) lireJour(e.jour ?? 13);
  if (e.onglet === "serveur") courbe();
}
let charge = null;
function charger(visible) {
  if (charge) return charge;
  if (visible) $("#b-maj")?.setAttribute("aria-busy", "true");
  charge = (async () => {
    try {
      const d = await demander("tableau");
      e.d = d; e.versions = lireVersions(d.versions || ""); e.le = Date.now(); e.hors = null;
      if (d.lancement && !d.lancement.fini && !e.suivi) suivre(d.lancement);
    } catch (x) {
      if (x.code === 401) return seuil();
      e.hors = x.message;
      if (!e.d && $("#page")) $("#page").innerHTML = vide("Réessaie dans un instant.");
    }
    if ($("#page")) dessiner();
  })().finally(() => { charge = null; $("#b-maj")?.removeAttribute("aria-busy"); });
  return charge;
}

/* ----- Entrer, relier ----- */
function seuil(message) {
  if (F.open) F.close();
  e.prete = false; e.d = null; e.suivi = false;
  $("#tel").innerHTML = `<main class="seuil"><img src="/img/nain.webp" alt=""><h1>Tour de contrôle</h1><p class="erreur" role="alert" ${message ? "" : "hidden"}>${ech(message)}</p>
    <button class="bouton" id="b-entrer">${I.visage} Entrer avec Face ID</button><p class="petit">Pour relier un iPhone, ouvre la Tour sur ton Mac.</p></main>`;
  $("#b-entrer").onclick = avecBouton(async () => {
    const { defi } = await demander("defi-entrer");
    await demander("entrer", await signer(defi));
    entrer();
  });
}
function relier(code) {
  $("#tel").innerHTML = `<main class="seuil"><img src="/img/nain.webp" alt=""><h1>Relier cet iPhone</h1><p>Il pourra voir la Tour et lancer les mises en ligne.</p><p class="erreur" role="alert" hidden></p>
    <button class="bouton" id="b-relier">${I.visage} Relier avec Face ID</button></main>`;
  $("#b-relier").onclick = avecBouton(async () => {
    const { defi } = await demander("defi-relier", { code });
    const appareil = /iPhone/.test(navigator.userAgent) ? "iPhone" : /iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 ? "iPad" : "Appareil";
    await demander("relier", { ...(await creerCle(defi)), code, appareil });
    if (navigator.standalone) return entrer();
    $("#tel").innerHTML = `<main class="seuil"><h1>C'est relié</h1><p>Garde-la sur ton écran d'accueil :</p><ol class="relier" style="text-align:left">
      <li><span class="vue">${I.partager}</span><b>Touche Partager</b></li><li><span class="vue"><img src="/img/icone-180.png" alt="" style="width:60px;border-radius:14px;margin:0"></span><b>Puis « Sur l'écran d'accueil »</b></li></ol>
      <button class="bouton teinte" id="b-suite">Plus tard</button></main>`;
    $("#b-suite").onclick = entrer;
  });
}
function avecBouton(action) {
  return async (ev) => {
    const b = ev.currentTarget, erreur = b.parentElement.querySelector(".erreur");
    b.disabled = true; if (erreur) erreur.hidden = true;
    try { await action(); }
    catch (x) { if (x.code === 401 && e.prete) return seuil(x.message); if (erreur) { erreur.textContent = x instanceof Refus ? x.message : "Ça n'a pas marché. Réessaie."; erreur.hidden = false; } b.disabled = false; }
  };
}
function entrer() { e.prete = true; e.onglet = "versions"; cadre(); dessiner(); charger(); }

/* ----- Feuilles ----- */
const F = $("#feuille");
const entete = (t) => `<header><h2>${t}</h2><button class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>`;
function ouvrir(h) { F.innerHTML = h; F.scrollTop = 0; if (!F.open) F.showModal(); }

function confirmer(sens) {
  const de = enLigne(), a = sens === "revenir" ? avant() : prete();
  if (!a) return charger(true);
  const n = nouveautes().length, recule = sens === "revenir" && !(a.numero > de?.numero);
  ouvrir(`${entete(recule ? "Revenir en arrière" : "Mettre en ligne")}
    <div class="passage"><div class="de"><b class="num">${ech(nom(de))}</b><span>${panne() ? "ne répond plus" : "en ligne"}</span></div>${I.fleche}<div class="vers"><b class="num">${ech(nom(a))}</b><span>${recule ? "déjà testée" : n > 1 ? n + " nouveautés" : "1 nouveauté"}</span></div></div>
    ${recule ? `<p class="note garde">${I.attention}<span>Le site retrouve l'ancienne version. Ce que tes amis ont écrit entre-temps est gardé.</span></p>`
      : `<p class="note">${I.attention}<span>Le site peut s'arrêter quelques secondes. Si la nouvelle version ne démarre pas, l'ancienne revient toute seule.</span></p>`}
    <p class="erreur" role="alert" hidden></p><button class="bouton" id="b-face">${I.visage} Confirmer avec Face ID</button>`);
  $("#b-face").onclick = avecBouton(async () => {
    const { defi, cle } = await demander("defi-lancer", { version: a.sha });
    const { lancement } = await demander("lancer", { ...(await signer(defi, cle)), version: a.sha });
    suivre(lancement);
  });
}

const ETAPES = [
  ["Face ID vérifié", /^Versions en service/m],
  ["Préparation du serveur", /configuration du serveur/],
  ["Mise à jour de la base", /migrations de la base/],
  ["Démarrage de la nouvelle version", /démarrage de app_/],
  ["Vérification du site", /version [0-9a-f]{40} en service/],
];
async function suivre(l) {
  if (e.suivi) return;
  e.suivi = true;
  const a = version(l.version);
  ouvrir(`<header><h2>La ${ech(nom(a))} part en ligne</h2></header><ol class="etapes" aria-live="polite">${ETAPES.map(([t]) => `<li>${t}</li>`).join("")}</ol><p class="note">${I.telephone}<span>Tu peux verrouiller ton iPhone, ça continue sur le serveur.</span></p>`);
  const li = [...F.querySelectorAll(".etapes li")];
  while (true) {
    // Comme sur le Mac : une ligne du déroulé dit que l'étape est faite ; « migrations » et « démarrage » disent qu'elle commence.
    const j = l.journal; let derniere = 0;
    if (ETAPES[1][1].test(j)) derniere = 2;
    if (ETAPES[3][1].test(j)) derniere = 3;
    if (ETAPES[4][1].test(j)) derniere = 4;
    if (derniere === 0) derniere = 1;
    li.forEach((x, i) => { x.className = i < derniere ? "fait" : i === derniere ? "cours" : ""; });
    if (l.fini) break;
    await attendre(1200);
    try { l = (await demander("suivi")).lancement || l; }
    catch (x) { if (x.code === 401) return seuil(); } // réseau coupé : on redemande, la mise en ligne continue
    if (!e.suivi) return;
  }
  const bon = l.code === 0;
  if (bon) li.forEach((x) => { x.className = "fait"; });
  await attendre(500);
  await charge; await charger();
  if (!e.d) return;
  const reste = enLigne();
  const alertes = l.journal.split("\n").filter((x) => /^\s*attention\s*:/i.test(x));
  const copier = !bon || alertes.length;
  ouvrir(bon
    ? `<div class="fin sonne"><img src="/img/sonnette.webp" alt=""><h2>C'est en ligne</h2><p>La Version ${ech(nom(a))} répond sur ${ech(DOMAINE)}.</p>${alertes.length ? `<pre>${ech(alertes.join("\n"))}</pre>` : ""}<div class="pile">${copier ? '<button class="bouton second" id="b-copie">Copier pour Claude</button>' : `<a class="bouton second" href="https://${ech(DOMAINE)}" target="_blank" rel="noopener">Ouvrir le site ${I.ouvrir}</a>`}<button class="bouton teinte" data-fermer>Fermer</button></div></div>`
    : `<div class="fin"><img src="/img/sonnette.webp" alt="" style="filter:grayscale(1)"><h2>${panne() ? "Le site ne répond pas" : reste?.sha === l.version ? `La ${ech(nom(a))} est en ligne, à vérifier` : `La ${ech(nom(reste))} est toujours en ligne`}</h2><p>${reste?.sha === l.version ? "Le site n'a pas répondu comme prévu." : `La ${ech(nom(a))} n'a pas pu partir.`} Préviens Claude.</p><pre>${ech(l.journal.trim().split("\n").slice(-6).join("\n"))}</pre><div class="pile"><button class="bouton" id="b-copie">Copier pour Claude</button><button class="bouton teinte" data-fermer>Fermer</button></div></div>`);
  if ($("#b-copie")) $("#b-copie").onclick = async (ev) => { const b = ev.currentTarget; try { await navigator.clipboard.writeText(l.journal); b.textContent = "Copié"; } catch { b.textContent = "Copie impossible"; } };
  e.suivi = false;
}
function garde() {
  ouvrir(`${entete("Qui peut lancer")}<ul class="garanties">
    <li>${I.visage}<div><b>Toi, sur cet iPhone</b><span class="petit doux">Face ID à chaque lancement</span></div></li>
    <li>${I.colis}<div><b>Seulement une version déjà testée</b><span class="petit doux">Elle doit avoir marché en préproduction</span></div></li>
    <li>${I.livre}<div><b>Tout est noté</b><span class="petit doux">Chaque lancement reste dans l'historique</span></div></li>
    <li>${I.retirer}<div><b>iPhone perdu</b><span class="petit doux">Tu le retires depuis ton Mac, il ne peut plus rien</span></div></li></ul>
    <p class="erreur" role="alert" hidden></p><button class="bouton teinte" style="margin-top:12px" id="b-retirer">Retirer cet iPhone</button>`);
  let sur = false;
  $("#b-retirer").onclick = (ev) => {
    if (!sur) { sur = true; ev.currentTarget.textContent = "Toucher encore pour retirer"; return; }
    avecBouton(async () => { await demander("retirer"); seuil(); })(ev);
  };
}

/* ----- Gestes ----- */
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.onglet) { e.onglet = d.onglet; e.jour = null; dessiner(); scrollTo(0, 0); }
  else if ("tout" in d) { e.tout = true; dessiner(); }
  else if (d.jour) lireJour(+d.jour);
  else if (d.lancer) confirmer(d.lancer);
  else if ("fermer" in d) F.close();
});
F.addEventListener("cancel", (ev) => { if (e.suivi) ev.preventDefault(); });
F.addEventListener("click", (ev) => { if (ev.target === F && !e.suivi && ev.clientY < F.getBoundingClientRect().top) F.close(); });
const actualiser = () => { if (e.prete && document.visibilityState === "visible" && !e.suivi && !F.open) charger(); };
setInterval(actualiser, 30000);
document.addEventListener("visibilitychange", actualiser);
new ResizeObserver(() => { if (e.onglet === "serveur" && e.d) courbe(); }).observe(document.body);

const code = /^#relier=([A-Za-z0-9_-]{20,64})$/.exec(location.hash);
if (code) { history.replaceState(null, "", "/"); relier(code[1]); }
else if (location.hash.startsWith("#relier")) { history.replaceState(null, "", "/"); seuil("Ce code est incomplet. Fais-en un autre sur ton Mac."); }
else entrer();
}

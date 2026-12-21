// Navigation et progression · maquette. Tout est simulé : aucun compte, aucun serveur. Les chiffres sont des exemples.
// Base : l'exploration de Codex (menu illustré, carte jaune, ticket, cartes d'objets). Ordinateur et téléphone ont chacun leurs écrans.
{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const trait = (d) => `<svg class="m-ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  inviter: trait('<circle cx="9" cy="8" r="4"/><path d="M2 21v-1q0-5 7-5t7 5v1M19 7v6m-3-3h6"/>'),
  coche: trait('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), suite: trait('<path d="M9.500 5l7 7-7 7"/>'), retour: trait('<path d="M15 5l-7 7 7 7"/>'),
  plus: trait('<path d="M12 5v14M5 12h14"/>'), crayon: trait('<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'),
  fermer: trait('<path d="M6 6l12 12M18 6L6 18"/>'), cadenas: trait('<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/>'),
};
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
const attendre = (ms) => new Promise((r) => setTimeout(r, reduit ? 0 : ms));
const ordi = () => innerWidth >= 1100;

// --- Les dessins d'objets de Codex ---
const ballon = (or) => `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="b${or}" cx=".32" cy=".23" r=".8"><stop stop-color="#fff"/><stop offset=".55" stop-color="${or ? "#ffdd6b" : "#f5f5f5"}"/><stop offset="1" stop-color="${or ? "#bc6806" : "#a1adbb"}"/></radialGradient></defs><circle cx="50" cy="50" r="45" fill="url(#b${or})"/><g fill="${or ? "#b16a0b" : "#222932"}"><path d="M48 30l18 12-6 20H38l-6-20zM22 15Q37 3 61 7L48 16 33 14zM6 43l9-11 5 17L8 61zM81 25l9 5 5 23-12-5-5-15zM19 82l4-11 16 8 4 15zM64 92l2-13 15-12 7 7z"/><path fill="none" stroke="${or ? "#bf8412" : "#525863"}" stroke-width="1.5" d="M48 30V16M32 42l-15 3M38 62L27 74M59 60l12 17M66 42l15-8M15 33l9-18M57 8l24 18M86 45l-5 23M39 86l28-1M9 58l14 16"/></g></svg>`;
const verres = (monture, bord, verre) => `<svg viewBox="0 0 150 63" aria-hidden="true"><path d="M2 8Q40-3 75 9Q111-3 148 8V20L142 23Q137 61 108 59Q85 59 80 31Q75 21 70 31Q64 59 42 59Q12 60 8 23L2 19Z" fill="${monture}" stroke="${bord}" stroke-width="2"/><path fill="${verre}" d="M15 15Q38 8 62 16Q62 49 40 51Q20 51 15 15M88 16Q112 8 135 15Q130 51 110 51Q88 49 88 16"/><path stroke="#8191a3" stroke-width="6" d="M23 36l21-21M96 36l21-21"/><path stroke="#bacada" stroke-width="2.500" d="M31 40l23-23M104 40l23-23"/><path stroke="#f3cf7b" stroke-width="3" d="M4 14h6M140 14h6"/></svg>`;
const eclat = (c) => `<svg viewBox="0 0 110 110" fill="none" stroke="${c}" aria-hidden="true"><circle cx="55" cy="55" r="36" stroke-width="12" opacity=".28"/><circle cx="55" cy="55" r="36" stroke-width="4"/><path fill="${c}" d="M83 2l4 19 16 4-16 4-4 16-5-16-14-4 14-4zM23 63l4 13 12 3-12 3-4 14-4-14-12-3 12-3z"/></svg>`;
const icone = (n) => `<img class="m-jouet" src="icones/${n}.webp" alt="">`;
const piece = '<span class="m-piece" aria-hidden="true">M</span>', minax = (n) => `<span class="m-prix">${piece}${n}</span>`;
const entier = (n, c = "") => `<img class="${c}" src="bande/entiere/${n}.webp" alt="">`, tete = (n) => `<img src="bande/tetes/${n}.webp" alt="">`;

const OBJETS = [
  { id: "fumees", nom: "Les fumées", rayon: "Lunettes", prix: 100, teinte: "#f6cf79", dessin: verres("#151923", "#080d15", "#354355") },
  { id: "ours", nom: "Mini-ours", rayon: "Compagnon", prix: 75, teinte: "#f9c9b9", dessin: entier("ours") },
  { id: "solaire", nom: "Éclat solaire", rayon: "Aura", prix: 140, teinte: "#8194c5", dessin: eclat("#fff8d6") },
  { id: "boreale", nom: "Boréale", rayon: "Aura", prix: 120, teinte: "#488982", dessin: eclat("#a5fff4") },
  { id: "ia", nom: "L’IA", rayon: "Compagnon", prix: 200, teinte: "#d6c5ed", dessin: entier("fee") },
  { id: "cerise", nom: "Cerise", rayon: "Lunettes", prix: 85, teinte: "#f8d1d4", dessin: verres("#c42a26", "#7c1814", "#582b3b") },
  { id: "frime", nom: "La frime", rayon: "Pose", teinte: "#c5d6f8", dessin: '<img class="m-en-pied" src="figurine/frime.webp" alt="">' },
  ...[["nain", "Le Nain", "#e3cebc"], ["gobelin", "Le Roi gobelin", "#bee0ad"], ["chat", "Le Chat", "#f8dc9a"], ["parrain", "Le Parrain", "#b9c4dc"], ["randonneur", "Le Randonneur", "#c9dfb8"], ["coureur", "Le Roi du mercato", "#f3e19b"], ["gorille", "Le Gorille", "#ecb9ae"], ["ours", "L’Ours", "#dcc09c"], ["durag", "Le Dealer", "#b8d3ee"], ["fee", "L’IA", "#d6c5ed"], ["base", "La figurine neutre", "#d5dadd"]]
    .map(([id, nom, teinte]) => ({ id: `f-${id}`, qui: id, nom, rayon: "Figurine", teinte, dessin: entier(id, id === "nain" ? "m-en-pied" : "") })),
];
const FIGURINES = OBJETS.filter((o) => o.qui).map((o) => o.id);
// Où tombent les yeux sur l'image entière (centre et largeur, en %) : dans la maquette, les lunettes y sont posées à plat.
const YEUX = { gobelin: [42, 42, 38], chat: [43, 40, 34], parrain: [45, 41, 34], randonneur: [44, 40, 36], coureur: [42, 37, 32], gorille: [42, 39, 27], ours: [41, 38, 30], durag: [43, 40, 34], fee: [46, 50, 32], base: [44, 42, 32] };
// Ce que l'on porte : cinq emplacements autour de la figurine.
const TENUE = [["Figurine", "Figurine"], ["Pose", "Pose"], ["Lunettes", "Lunettes"], ["Compagnon", "Compagnon"], ["Aura", "Aura"]];
const objet = (id) => OBJETS.find((o) => o.id === id);
const RAYONS = [["", "Tout"], ["Lunettes", "Lunettes"], ["Compagnon", "Compagnons"], ["Aura", "Auras"]];
const NIVEAUX = [
  { n: 8, nom: "20 Minax", teinte: "#f8e5aa", dessin: '<span class="m-piece m-grande">M</span>' },
  { n: 9, nom: "25 Minax", teinte: "#f8e5aa", dessin: '<span class="m-piece m-grande">M</span>' },
  { n: 10, nom: "La frime", teinte: "#c5d6f8", dessin: '<img class="m-en-pied" src="figurine/frime.webp" alt="">' },
  { n: 11, nom: "30 Minax", teinte: "#f8e5aa", dessin: '<span class="m-piece m-grande">M</span>' },
  { n: 12, nom: "35 Minax", teinte: "#f8e5aa", dessin: '<span class="m-piece m-grande">M</span>' },
  { n: 15, nom: "Nouveau titre", teinte: "#d6c5ed", dessin: "<b class='m-enseigne'>Le client douteux</b>" },
];
const DEFIS = [
  { nom: "Jouer à La balance", court: "La balance", detail: "1 partie", xp: 30, teinte: "#f8e5aa", dessin: tete("chat") },
  { nom: "Classer une Tierlist", court: "Tierlist", detail: "1 classement", xp: 20, teinte: "#c5d7f2", dessin: tete("gobelin") },
  { nom: "Marquer 3 buts", court: "3 buts", detail: "La lucarne", xp: 50, teinte: "#b3deca", dessin: ballon(false) },
];

let e, page, essai, survol = null, rayon = "", auto = true, deplie = false, place = "Figurine", vue = "", compte = true, garde = false, tourne; // compte : avec ou sans ; garde : un visiteur a des gains à garder
const neuf = () => ({ niveau: 9, xp: 460, palier: 500, solde: 125, fini: false, a: [...FIGURINES], porte: { Figurine: "f-nain" }, neuf: null });
e = neuf(); page = "accueil"; essai = null;
const titre = () => (e.niveau > 9 ? "Le pilier du comptoir" : "L’habitué");
const buts = () => (e.fini ? 38 : 37);
const sombre = () => document.documentElement.dataset.theme === "sombre";
const annoncer = () => parent !== window && parent.postMessage({ etat: { compte, sombre: sombre() } }, "*");
function nuit(oui) { if (oui) document.documentElement.dataset.theme = "sombre"; else delete document.documentElement.dataset.theme; annoncer(); }

// --- La figurine sur son socle ---
const porte = () => { const o = objet(survol ?? essai); return o ? { ...e.porte, [o.rayon]: o.id } : e.porte; };
function scene(p = e.porte) {
  const f = objet(p.Figurine).qui, nain = f === "nain", l = p.Lunettes, [x, y, w] = YEUX[f] ?? [];
  const src = !nain ? `bande/entiere/${f}.webp` : l ? `figurine/${p.Pose ? "frime" : "nain"}-${l}.webp` : p.Pose ? "figurine/frime.webp" : "bande/entiere/nain.webp";
  return `<div class="m-scene"><i class="m-etoile e1"></i><i class="m-etoile e2"></i><i class="m-etoile e3"></i><div class="m-socle"></div>${p.Aura ? `<div class="m-aura" data-aura="${p.Aura}"></div>` : ""}
    <div class="m-modele ${nain ? "" : "grand"}"><img src="${src}" alt="">${!nain && l ? `<span class="m-verres" style="left:${x}%;top:${y}%;width:${w}%">${objet(l).dessin}</span>` : ""}</div>${p.Compagnon ? `<img class="m-ami" src="bande/entiere/${p.Compagnon === "ours" ? "ours" : "fee"}.webp" alt="">` : ""}</div>`;
}
const jauge = () => `<div class="m-jauge"><i style="width:${(e.xp / e.palier) * 100}%"></i></div>`;
const identite = (plus = "") => `<div class="m-info"><span class="m-sur">Ton titre</span><h2>${titre()}</h2><div class="m-ligne"><b>${e.xp} / ${e.palier} XP</b><span>Niv. ${e.niveau + 1}</span></div>${jauge()}<small>Plus que ${e.palier - e.xp} XP pour ${e.niveau === 9 ? "la pose La frime" : "30 Minax"}</small>${plus}</div>`;

// Ce que l'on peut faire d'un objet : un seul bouton, toujours au même endroit.
function achat(o) {
  const a = e.a.includes(o.id), sur = e.porte[o.rayon] === o.id;
  const b = sur ? (o.rayon === "Figurine" ? '<button class="m-btn m-gris" disabled>C’est toi</button>' : '<button class="m-btn m-sombre" data-porter>Retirer</button>')
    : a ? `<button class="m-btn m-rouge" data-porter>${o.rayon === "Figurine" ? "Choisir" : "Équiper"}</button>`
    : e.solde >= o.prix ? `<button class="m-btn m-rouge" data-acheter>Acheter ${minax(o.prix)}</button>`
    : e.fini ? `<button class="m-btn m-gris" disabled>Il manque ${o.prix - e.solde} Minax</button>`
    : '<button class="m-btn m-sombre" data-va="match">Marquer un but : +25 Minax</button>';
  const mot = sur ? "Sur ta figurine" : a ? "À toi" : e.solde >= o.prix ? `Il te restera ${e.solde - o.prix} Minax` : `Il te manque ${o.prix - e.solde} Minax`;
  return `<span class="m-sur">${o.rayon}</span><h2>${o.nom}</h2><small>${mot}</small>${b}`;
}
function heros() {
  const o = ordi() ? objet(essai) : null, vu = objet(survol); // au téléphone, l'essai se passe dans la feuille
  const pastille = vu && e.porte[vu.rayon] !== vu.id || o && e.porte[o.rayon] !== o.id ? '<span class="m-essai">Essayage</span>' : "";
  return `<section class="m-heros" aria-label="Ma figurine"><span class="m-niv">Niv. ${e.niveau}</span>${pastille}${scene(ordi() ? porte() : e.porte)}${o ? `<div class="m-info m-achat">${achat(o)}<button class="m-rond" data-objet="${o.id}" aria-label="Reposer">${IC.fermer}</button></div>`
    : identite()}</section>`;
}
// Le profil est une loge : la figurine et le nom, rien d'autre. Chaque porte ouvre un seul sujet, à la même place, sans quitter la figurine.
const VUES = { tenue: "Ma tenue", niveaux: "Mes niveaux", exploits: "Mes exploits", souvenirs: "Mes souvenirs" };
const cadeau = () => NIVEAUX.find((n) => n.n === e.niveau + 1);
function presentation() {
  const c = cadeau(), porteVers = (v, t, art) => `<button class="m-porte ${v === "tenue" ? "m-rouge" : ""}" data-vue="${v}"><span>${art}</span><b>${t}</b></button>`;
  return `<div class="m-identite"><button class="m-nom" data-nom aria-label="Changer mon nom ou mon titre"><h1>Momo</h1>${IC.crayon}</button><p>${titre()}</p>
    <button class="m-palier" data-vue="niveaux" title="${c.nom}, au niveau ${c.n}" aria-label="Niveau ${e.niveau}. Plus que ${e.palier - e.xp} XP pour ${c.nom}. Voir mes niveaux"><span class="m-ligne"><b class="m-niv">Niv. ${e.niveau}</b><span>Plus que ${e.palier - e.xp} XP</span></span>${jauge()}<span class="m-etape" style="--teinte:${c.teinte}">${c.dessin}</span></button>
    <div class="m-portes">${porteVers("tenue", "Ma tenue", objet("fumees").dessin)}${porteVers("exploits", "Exploits", ballon(true))}${porteVers("souvenirs", "Souvenirs", '<i class="m-mini"><i></i><i></i><i></i></i>')}</div></div>`;
}
const loge = () => `<section class="m-loge" ${vue ? "data-ouverte" : ""} aria-label="Mon profil"><div class="m-estrade">${scene(porte())}</div>${vue
  ? `<div class="m-tiroir"><header><button class="m-rond" data-vue="" aria-label="Retour au profil">${IC.retour}</button><h1>${VUES[vue]}</h1>${vue === "tenue" ? `<span id="quoi">${nomRayon()}</span>` : ""}</header>${{ tenue, niveaux, exploits, souvenirs }[vue]()}</div>` : presentation()}</section>`;

// --- La commande du jour vit sur l'accueil : tout ouverte sous les jeux sur ordinateur, repliée sur le prochain défi au téléphone ---
const fait = `<span class="m-fait">${IC.coche}</span>`;
const vignette = (d) => `<span class="m-vignette" style="--teinte:${d.teinte}">${d.dessin}</span>`;
const points = () => `<span class="m-buts" aria-label="${e.fini ? 3 : 2} buts sur 3">${[0, 1, 2].map((i) => `<i ${i < 2 || e.fini ? "data-ok" : ""}>${ballon(false)}</i>`).join("")}</span>`;
const bonus = () => `<div class="m-bonus"><b>${e.fini ? "Bonus reçu" : "Commande complète"}</b>${minax("+25 Minax")}</div>`;
// Une fois la commande finie, le même emplacement montre ce que les Minax permettent déjà.
const portee = () => { const l = OBJETS.filter((o) => o.prix && o.prix <= e.solde && !e.a.includes(o.id)); return l.find((o) => o.id === "fumees") ?? l[0]; };
const faits = () => DEFIS.slice(0, e.fini ? 3 : 2);
// Sans compte, on joue quand même : les gains attendent que le compte soit créé.
function ticketVisiteur() {
  const suivant = garde ? `${vignette({ teinte: "#f8e5aa", dessin: tete("nain") })}<span><b>50 XP à garder</b><small>Avec ton compte</small></span>` : `${vignette(DEFIS[2])}<span><b>Marque 3 buts</b><small>Sans compte · +50 XP</small></span>`;
  const agir = garde ? '<button class="m-btn m-sombre" data-creer>Garder</button>' : '<button class="m-btn m-sombre" data-va="match">Jouer</button>';
  if (!ordi()) return `<section class="m-ticket" aria-label="La commande du jour"><div class="m-suivant"><span class="m-fixe">${suivant}</span>${agir}</div></section>`;
  return `<section class="m-ticket" aria-label="La commande du jour"><header>${icone("liste")}<h2>La commande du jour</h2></header>
    <ul>${DEFIS.slice(0, 2).map((d) => `<li title="${d.nom}">${vignette(d)}<span><b>${d.court}</b><small>+${d.xp} XP</small></span></li>`).join("")}</ul><div class="m-suivant">${suivant}${agir}</div>${bonus()}</section>`;
}
function ticket() {
  if (!compte) return ticketVisiteur();
  const o = e.fini ? portee() : null, grand = ordi();
  const tampon = `<span class="m-tampon ${e.neuf ? "tombe" : ""}">${e.fini ? 3 : 2} / 3</span>`;
  const agir = o ? `<button class="m-btn m-sombre" data-objet="${o.id}" data-aller="bazar">Essayer</button>` : e.fini ? "" : '<button class="m-btn m-sombre" data-va="match">Jouer</button>';
  const nom = o ? o.nom : e.fini ? "Tout est fait" : "Encore un but !", quoi = vignette(o ?? DEFIS[2]);
  if (grand) return `<section class="m-ticket" aria-label="La commande du jour"><header>${icone("liste")}<h2>La commande du jour</h2>${tampon}</header>
    <ul>${faits().map((d) => `<li title="${d.nom}">${vignette(d)}${fait}<span><b>${d.court}</b><small>+${d.xp} XP</small></span></li>`).join("")}</ul>
    ${e.fini && !o ? "" : `<div class="m-suivant">${quoi}<span><b>${nom}</b>${o ? "<small>À ta portée</small>" : points()}</span><strong>${o ? minax(o.prix) : "+50 XP"}</strong>${agir}</div>`}${bonus()}</section>`;
  return `<section class="m-ticket" aria-label="La commande du jour" ${deplie ? "data-ouvert" : ""}><div class="m-suivant"><button data-deplier aria-expanded="${deplie}" aria-controls="reste">${quoi}<span><small>${o ? "3/3 · À ta portée" : `Commande du jour · ${e.fini ? 3 : 2}/3`}</small><b>${nom}</b></span>${IC.suite}</button>${agir}</div>
    <div class="m-reste" id="reste" ${deplie ? "" : "inert"}><div><ul>${DEFIS.map((d, i) => `<li>${vignette(d)}<span><b>${d.nom}</b><small>${d.detail} · +${d.xp} XP</small></span>${i < 2 || e.fini ? fait : points()}</li>`).join("")}</ul>${bonus()}</div></div></section>`;
}
// Le chemin part du niveau où l'on est : ce qui est passé n'aide pas à décider.
const niveaux = () => `<ol class="m-chemin">${NIVEAUX.filter((n) => n.n >= e.niveau).map((n) => {
  const etat = n.n === e.niveau ? "pris" : n.n === e.niveau + 1 ? "ici" : "apres";
  return `<li data-etat="${etat}" style="--p:${(e.xp / e.palier) * 100}%"><span class="m-etape" style="--teinte:${n.teinte}">${n.dessin}${etat === "pris" ? `<i>${IC.coche}</i>` : ""}</span><span><small>Niveau ${n.n}</small><b>${n.nom}</b>${etat === "ici" ? `<em>Plus que ${e.palier - e.xp} XP</em>` : ""}</span></li>`;
}).join("")}</ol>`;
const cadran = '<svg viewBox="0 0 112 64" aria-hidden="true"><path d="M4 58a52 52 0 0 1 104 0z" fill="#3b0c16" stroke="#d6ad57" stroke-width="5"/><path d="M56 56 82 22" stroke="#f2d690" stroke-width="5" stroke-linecap="round"/><circle cx="56" cy="56" r="6" fill="#d6ad57"/></svg>';
const EXPLOITS = () => [["Ballon d’or", "La lucarne", buts(), 100, "buts", "#b2dbc7", ballon(true)], ["Le grand patron", "Le contrat", 4, 10, "contrats", "#b9c4dc", tete("parrain")], ["Tout en haut", "Dernier étage", 11, 15, "étages", "#e9c0c4", cadran]];
const exploits = () => `<ul class="m-exploits">${EXPLOITS().map(([nom, jeu, n, sur, quoi, teinte, dessin]) => `<li><span class="m-medaille" style="--p:${n / sur};--teinte:${teinte}"><span>${dessin}</span></span><span><b>${nom}</b><small>${n} / ${sur} ${quoi}</small><small class="m-jeu">${jeu}</small></span></li>`).join("")}</ul>`;

// --- Ma tenue : cinq emplacements, et le rayon de celui que l'on a choisi. Survoler essaie, toucher équipe. ---
const nomRayon = () => { const o = objet(survol) ?? objet(e.porte[place]); return o ? o.nom : ""; };
function tenue() {
  const l = OBJETS.filter((o) => o.rayon === place && (o.prix || e.a.includes(o.id))).sort((a, b) => e.a.includes(b.id) - e.a.includes(a.id)); // ce que l'on a, puis ce qui se gagne au Bazar
  const bout = place === "Figurine" ? '<li><button class="m-case m-bout" data-dit="L’atelier de la figurine, déjà sur le site"><span class="m-crayon">' + IC.crayon + "</span><b>Créer la mienne</b></button></li>"
    : place === "Pose" ? (e.a.includes("frime") ? "" : `<li><span class="m-case m-bout" data-ferme><span class="m-art" style="--teinte:#c5d6f8">${objet("frime").dessin}</span><b>${IC.cadenas}Niv. 10</b></span></li>`)
    : `<li><button class="m-case m-bout" data-va="bazar" data-vers="${place}">${icone("bazar")}<b>Au Bazar</b></button></li>`;
  const p = porte(), emplacement = ([id, nom]) => { const o = objet(p[id]); return `<button class="m-place" data-place="${id}" aria-pressed="${place === id}" aria-label="${nom} : ${o?.nom ?? "rien"}"><span ${o ? `style="--teinte:${o.teinte}"` : "data-vide"}>${o ? o.dessin : IC.plus}</span><small>${nom}</small></button>`; };
  return `<div class="m-places" role="group" aria-label="Ce que je porte">${TENUE.map(emplacement).join("")}</div>
    <ul class="m-casier ${place === "Figurine" ? "" : "large"}">${l.map((o) => `<li><button class="m-case" data-objet="${o.id}" aria-pressed="${e.porte[o.rayon] === o.id}" aria-label="${o.nom}${e.a.includes(o.id) ? "" : `, ${o.prix} Minax`}" title="${o.nom}"><span class="m-art" style="--teinte:${o.teinte}">${o.dessin}</span>${e.porte[o.rayon] === o.id ? `<i>${IC.coche}</i>` : e.a.includes(o.id) ? "" : `<em>${minax(o.prix)}</em>`}</button></li>`).join("")}${bout}</ul>`;
}
const souvenirs = () => `<ul class="m-souvenirs">
  <li><a class="m-ardoise" href="/tierlist/1"><span><b>S</b>${tete("gobelin")}</span><span><b>A</b>${tete("chat")}${tete("nain")}</span><span><b>B</b>${tete("ours")}</span><small>Qui arrive en retard</small></a></li>
  <li><span class="m-affichette"><b>The Jungles</b><i>2026</i><small>Récap après la cérémonie</small></span></li>
  <li><a class="m-ardoise m-creer" href="/tierlist/creer">${IC.plus}<small>Créer une Tierlist</small></a></li></ul>`;

// --- Le Bazar ---
function etal() {
  return `<ul class="m-etal">${OBJETS.filter((o) => o.prix && (!rayon || o.rayon === rayon)).map((o) => {
    const a = e.a.includes(o.id), sur = e.porte[o.rayon] === o.id;
    return `<li><button class="m-carte" data-objet="${o.id}" aria-pressed="${essai === o.id}"><span class="m-art" style="--teinte:${o.teinte}">${o.dessin}</span>${sur ? `<span class="m-etiq">${IC.coche}Équipé</span>` : ""}<b>${o.nom}</b>${a ? "<small>À toi</small>" : `<span class="${o.prix > e.solde ? "m-cher" : ""}">${minax(o.prix)}</span>`}</button></li>`;
  }).join("")}</ul>`;
}
const enseigne = () => `<header class="m-enseigne-bazar">${icone("bazar")}<h1>Le Bazar</h1><button class="m-solde" data-compte aria-label="${e.solde} Minax, voir le détail">${minax(e.solde)}</button></header>`;
const rayons = () => `<div class="m-rayons" role="group" aria-label="Rayons">${RAYONS.map(([id, t]) => `<button data-rayon="${id}" aria-pressed="${rayon === id}">${t}</button>`).join("")}</div>`;

// --- Les écrans ---
const modele = (n) => $(`#p-${n}`).innerHTML;
const deux = (droite) => `<div class="m-deux">${heros()}<div class="m-droite">${droite}</div></div>`;
const ECRANS = {
  accueil: () => modele("accueil"), jungles: () => modele("jungles"), jeux: () => modele("jeux"),
  bazar: () => ordi() ? deux(enseigne() + rayons() + etal()) : `<div class="m-pile">${enseigne()}${rayons()}${etal()}</div>`,
  profil: loge,
};

// --- Le menu : une colonne sur ordinateur, au pouce sur téléphone ---
const ENTREES = [["accueil", "Accueil", "maison"], ["jungles", "The Jungles", "trophee"], ["jeux", "Jeux", "manette"], ["bazar", "Bazar", "bazar"]];
const portrait = () => { const f = objet(e.porte.Figurine).qui; return f === "nain" ? "bande/portraits/nain-128.webp" : f === "base" ? "bande/portraits/base-128.webp" : `bande/tetes/${f}.webp`; };
function menu() {
  const ici = (p) => (page === p ? 'aria-current="page"' : "");
  // Le rappel ne s'affiche que s'il reste un défi et que l'on n'est pas déjà devant le ticket.
  const b = ([p, t, i]) => `<button data-va="${p}" ${ici(p)}>${icone(i)}<span>${t}</span>${p === "accueil" && page !== p && compte && !e.fini ? '<em aria-label="2 défis sur 3">2/3</em>' : ""}</button>`;
  const logo = '<button class="m-logo" data-va="accueil"><img src="bande/tetes/randonneur.webp" alt=""><span>La Commande<br>du Minax</span></button>';
  const moi = `<button class="m-moi" data-va="profil" ${ici("profil")} aria-label="Mon profil, niveau ${e.niveau}"><span class="m-portrait"><img src="${portrait()}" alt=""><b>${e.niveau}</b></span>${ordi() ? `<span class="m-moi-txt"><b>Mon profil</b>${page === "profil" ? "" : `<small>${e.xp} / ${e.palier} XP</small>${jauge()}`}</span>` : ""}</button>`;
  const inviter = `<button class="m-rond" data-inviter aria-label="Inviter" title="Inviter">${IC.inviter}</button>`, reglages = `<button class="m-rond" data-reglages aria-label="Réglages" title="Réglages">${icone("reglages")}</button>`;
  if (!compte) {
    const l = ENTREES.slice(0, 3).map(b).join("");
    $("#menu").innerHTML = ordi()
      ? `<div class="m-colonne">${logo}<nav aria-label="Navigation principale">${l}</nav><div class="m-pied"><div class="m-bienvenue"><span class="m-tetes">${["gobelin", "nain", "chat", "ours"].map(tete).join("")}</span><button class="m-btn m-sombre" data-creer>Choisir ma figurine</button></div><div class="m-outils"><button class="m-lien" data-dit="La connexion, déjà sur le site">Connexion</button>${inviter}${reglages}</div></div></div>`
      : `<header class="m-haut">${logo}${inviter}${reglages}<button class="m-btn m-sombre" data-dit="La connexion, déjà sur le site">Connexion</button></header><i class="m-voile"></i><nav class="m-pouce" style="--n:3" aria-label="Navigation principale">${l}</nav>`;
    return;
  }
  const solde = `<button class="m-solde" data-va="bazar" aria-label="${e.solde} Minax, ouvrir le Bazar">${minax(e.solde)}</button>`;
  $("#menu").innerHTML = ordi()
    ? `<div class="m-colonne">${logo}<nav aria-label="Navigation principale">${ENTREES.map(b).join("")}</nav><div class="m-pied">${moi}<div class="m-outils">${solde}${inviter}${reglages}</div></div></div>`
    : `<header class="m-haut">${logo}${page === "profil" ? reglages : inviter}${solde}${moi}</header><i class="m-voile"></i><nav class="m-pouce" aria-label="Navigation principale">${ENTREES.map(b).join("")}</nav>`;
}
function dessiner() {
  document.body.dataset.page = page; $("#page").innerHTML = ECRANS[page](); menu();
  if (!compte) {
    $$('#page [data-jeu="contrat"]').forEach((c) => (c.closest("li") ?? c).remove()); $$("#page .carte-edition, #page .avance").forEach((c) => c.remove());
    $$("#page .affiche-actions > .bouton").forEach((a) => (a.outerHTML = '<div class="affiche-entree"><button class="bouton large" data-creer>Créer mon compte</button><button class="bouton texte" data-dit="La connexion, déjà sur le site">Se connecter</button></div>'));
  }
  if (page === "accueil") {
    const b = $(".perso-bouton"); b.innerHTML = '<img src="bande/entiere/gobelin.webp" alt="" style="inset:0;width:100%;height:100%;border-radius:0;object-fit:contain;background:none">';
    b.onclick = () => { const g = $("img", b), chat = g.src.includes("gobelin"); g.src = `bande/entiere/${chat ? "chat" : "gobelin"}.webp`; $(".phrase span").textContent = chat ? "Habiboo" : "Est-ce que t'as une tour ?"; };
    $(".rangee-jeux").insertAdjacentHTML(ordi() ? "beforeend" : "beforebegin", ticket());
    cercle();
  }
  if (page === "jungles" && ordi()) { $(".editions .affiche").insertAdjacentHTML("beforeend", entier("gobelin", "m-roi")); $(".carte-edition .nom-edition")?.insertAdjacentHTML("afterend", icone("trophee")); }
  if (page === "jeux" && compte && !e.fini) $(".jeux-barre").insertAdjacentHTML(ordi() ? "beforeend" : "beforebegin", `<button class="m-rappel" data-va="match">${vignette(DEFIS[2])}<span><b>Encore un but !</b>${ordi() ? "<small>La lucarne · +50 XP</small>" : points()}</span>${ordi() ? "" : "<strong>+50 XP</strong>"}</button>`);
  if ((page === "accueil" || page === "jeux") && !e.fini && !garde) $$('#page [data-jeu="lucarne"]').forEach((c) => c.insertAdjacentHTML("beforeend", `<span class="m-pastille">${compte ? "Défi · 2/3 buts" : "Défi · 3 buts"}</span>`));
  e.neuf = null;
}
function aller(p, noter = true) {
  if (p === "match") return match();
  if (!compte && (p === "bazar" || p === "profil")) p = "accueil";
  if (noter && p !== page) history.pushState({ p }, "");
  if (p !== page) vue = "";
  page = p; survol = essai = null; $("#feuille").close(); $("#msg").hidden = true; dessiner(); scrollTo(0, 0);
}
// Au survol, seule la figurine change : la grille ne bouge pas.
const rhabiller = () => { const h = $(page === "profil" ? ".m-loge .m-scene" : ".m-heros"); if (h) h.outerHTML = page === "profil" ? scene(porte()) : heros(); if ($("#quoi")) $("#quoi").textContent = nomRayon(); };

// --- Le cercle des jeux, comme sur le site ---
function cercle() {
  const u = $(".carrousel-jeux"), els = [...u.children], n = els.length;
  let pos = els.findIndex((x) => $('[data-jeu="lucarne"]', x)), repos = 0, x0 = null, glisse = false;
  const poser = (pas) => {
    pos = (pos + pas + n) % n;
    els.forEach((el, i) => {
      let d = (i - pos + n) % n; if (d > n / 2) d -= n;
      const a = Math.min(1, Math.abs(d)), s = Math.sign(d), loin = Math.abs(d) > 1;
      el.style.cssText = `transform:translateX(${s * (ordi() ? 50 : 72)}%) rotateY(${-s * 16}deg) scale(${a ? 0.8 : 1});filter:blur(${a * 3}px) brightness(${1 - a * 0.18});opacity:${loin ? 0 : 1};visibility:${loin ? "hidden" : "visible"};z-index:${10 - Math.abs(d)}`;
      el.dataset.pas = d; if (d) delete el.dataset.centre; else el.dataset.centre = "true";
    });
  };
  const tourner = (p) => { repos = Date.now() + 4000; poser(p); };
  u.onpointerdown = (v) => (x0 = v.clientX, glisse = false);
  u.onpointerup = (v) => { if (x0 !== null && Math.abs(v.clientX - x0) > 25) { glisse = true; tourner(Math.sign(x0 - v.clientX)); } x0 = null; };
  u.ondragstart = (v) => v.preventDefault();
  u.addEventListener("click", (v) => { const p = Number(v.target.closest("li")?.dataset.pas); if (glisse || p) { v.preventDefault(); v.stopPropagation(); if (!glisse) tourner(p); glisse = false; } }, true);
  u.onkeydown = (v) => { const p = { ArrowRight: 1, ArrowLeft: -1 }[v.key]; if (p) { v.preventDefault(); tourner(p); $("a", els[pos]).focus(); } };
  poser(0); clearInterval(tourne);
  tourne = setInterval(() => { if (auto && !reduit && u.isConnected && !document.hidden && Date.now() > repos && !u.matches(":hover,:focus-within")) poser(1); }, 3200);
}

// --- Le match, puis le gain ---
function match() {
  const m = $("#plein"), deja = compte ? e.fini : garde;
  const score = (a) => `<div class="m-score">${tete("nain")}${a} – 2${tete("parrain")}</div>`;
  $("#feuille").close();
  m.innerHTML = `<div class="m-match"><button class="m-rond m-quitter" data-quitter aria-label="Quitter">${IC.retour}</button><small>La lucarne</small><h1>Dernière action</h1>${score(2)}<button class="m-btn m-jaune" data-but>Marquer le but</button></div>`;
  $("[data-but]", m).focus();
  $("[data-but]", m).onclick = async () => {
    const z = $(".m-match", m); $("[data-but]", z).disabled = true;
    z.insertAdjacentHTML("beforeend", `<span class="m-vole">${ballon(false)}</span>`); await attendre(700);
    z.innerHTML = `<small>La lucarne · Fin du match</small><h1>Victoire !</h1>${score(3)}<div class="m-resultat">${vignette(DEFIS[2])}<span><b>Marquer 3 buts</b><small>${deja ? "Déjà récompensé" : "Défi terminé"}</small></span><strong>${deja ? "3/3" : "+50 XP"}</strong></div><button class="m-btn m-jaune" data-suite>${deja ? "Continuer" : "Voir mes récompenses"}</button>`;
    $("[data-suite]", z).focus();
    $("[data-suite]", z).onclick = () => { m.innerHTML = ""; aller("accueil"); if (deja) return; if (compte) gain(); else garder(); };
  };
}
function garder() {
  garde = true; dessiner();
  feuille(`<div class="m-gain-scene">${scene({ Figurine: "f-nain", Pose: "frime" })}</div><div class="m-gain-txt"><span class="m-sur">Bien joué</span><h2>50 XP à garder</h2><p>Ils t’attendent sur ton compte, avec ta figurine.</p><div class="m-actions"><button class="m-btn m-rouge" data-creer>Créer mon compte</button><button class="m-btn m-gris" data-fermer>Plus tard</button></div></div>`, "50 XP à garder", "m-gain");
}
function entrer(oui) { compte = oui; garde = false; deplie = false; $("#plein").innerHTML = ""; annoncer(); aller("accueil", false); }
async function gain() {
  const f = $("#feuille");
  f.className = "m-feuille m-gain"; f.setAttribute("aria-label", "Tes récompenses");
  f.innerHTML = `<div class="m-gain-scene">${scene()}</div><div class="m-gain-txt"><span class="m-sur">Commande terminée</span><h2>Niveau 9</h2><div class="m-gain-xp"><div class="m-ligne"><b>+50 XP</b><span>Niv. 10</span></div><div class="m-jauge"><i style="width:92%"></i></div></div><ul class="m-recus"></ul><div class="m-actions"></div></div>`;
  f.showModal();
  await attendre(500); $(".m-jauge i", f).style.width = "100%"; await attendre(750);
  Object.assign(e, { niveau: 10, xp: 10, palier: 550, solde: e.solde + 25, fini: true, neuf: true }); e.a.push("frime");
  if (!f.open) return aller("accueil");
  f.classList.add("pop"); $("h2", f).textContent = "Niveau 10 !"; $(".m-ligne span", f).textContent = "Niv. 11"; const j = $(".m-jauge i", f); j.style.transition = "none"; j.style.width = "2%";
  $(".m-gain-scene", f).innerHTML = scene({ ...e.porte, Pose: "frime" });
  $(".m-recus", f).innerHTML = `<li>${vignette(objet("frime"))}<span><b>La frime</b><small>Nouvelle pose</small></span></li><li><span class="m-vignette" style="--teinte:#f8e5aa">${piece}</span><span><b>+25 Minax</b><small>Tu en as ${e.solde}</small></span></li><li><span class="m-vignette" style="--teinte:#d6c5ed">${tete("nain")}</span><span><b>${titre()}</b><small>Nouveau titre</small></span></li>`;
  if (!reduit) f.insertAdjacentHTML("beforeend", Array.from({ length: 36 }, (_, i) => `<i class="m-confetti" style="left:${(i * 37) % 100}%;background:${["#c62a1b", "#f5c742", "#1f7f7a", "#2d62b8", "#f08db0"][i % 5]};--d:${1.8 + (i % 7) * 0.22}s;--r:${(i % 11) * 0.06}s;--t:${(i * 97) % 900}deg"></i>`).join(""));
  await attendre(450);
  $(".m-actions", f).innerHTML = '<button class="m-btn m-rouge" data-pose>Équiper la pose</button><button class="m-btn m-gris" data-fermer>Plus tard</button>'; $("[data-pose]", f).focus();
  menu();
}

// --- Les feuilles : au téléphone, un objet s'essaie en grand, au pouce ---
function feuille(html, nom, c = "") { const f = $("#feuille"); f.className = `m-feuille ${c}`; f.setAttribute("aria-label", nom); f.innerHTML = `<button class="m-rond m-fermer" data-fermer aria-label="Fermer">${IC.fermer}</button>${html}`; if (!f.open) f.showModal(); }
const essayer = () => feuille(`<div class="m-gain-scene">${scene(porte())}</div><div class="m-gain-txt m-achat">${achat(objet(essai))}</div>`, objet(essai).nom, "m-essayage");
let fin; const dire = (t) => { const s = $("#msg"); s.textContent = t; s.hidden = false; clearTimeout(fin); fin = setTimeout(() => (s.hidden = true), 2200); };
function ouvrir(v) {
  const avant = vue; vue = v; place = "Figurine"; survol = null; dessiner(); viser(); $(v ? ".m-tiroir" : ".m-identite").classList.add("entre");
  (v ? $(".m-tiroir .m-rond") : $(`.m-portes [data-vue="${avant}"]`) ?? $(".m-palier")).focus({ preventScroll: true });
}
const viser = () => { const l = $(".m-casier"), c = l && $('[aria-pressed="true"]', l); if (c) l.scrollLeft = c.offsetLeft - (l.clientWidth - c.offsetWidth) / 2; };
const rester = () => { const y = scrollY, x = $(".m-casier")?.scrollLeft ?? 0; dessiner(); scrollTo(0, y); if ($(".m-casier")) $(".m-casier").scrollLeft = x; }; // la rangée ne bouge pas quand on s'équipe
function porter(o) {
  const mis = e.porte[o.rayon] !== o.id; if (mis) e.porte[o.rayon] = o.id; else delete e.porte[o.rayon];
  $("#feuille").close(); essai = survol = null; rester(); $(".m-modele")?.classList.add("saute"); if (!$(".m-heros,.m-loge")) dire(mis ? `Équipé : ${o.nom}` : `Retiré : ${o.nom}`);
}

document.addEventListener("click", (v) => {
  const b = v.target.closest("button,a"); if (!b) { if (v.target === $("#feuille") && !$(".m-gain")) $("#feuille").close(); return; }
  if (b.tagName === "A") v.preventDefault();
  const d = b.dataset;
  if (b.onclick) return;
  if ("quitter" in d) return ($("#plein").innerHTML = "");
  if ("sortir" in d) return entrer(false);
  if ("entrer" in d) return entrer(true);
  if ("creer" in d) return feuille('<div class="m-gain-txt"><h2>Créer mon compte</h2><p>L’écran d’inscription du site s’ouvre ici : un pseudo, une figurine, et c’est tout.</p><button class="m-btn m-rouge" data-entrer>Voir avec un compte</button></div>', "Créer mon compte");
  if ("fermer" in d) { $("#feuille").close(); return; }
  if ("pose" in d) { e.neuf = null; place = "Pose"; aller("profil"); vue = "tenue"; return porter(objet("frime")); }
  if ("deplier" in d) { deplie = !deplie; const t = $(".m-ticket"); t.toggleAttribute("data-ouvert", deplie); b.setAttribute("aria-expanded", deplie); $("#reste").inert = !deplie; return; }
  if ("acheter" in d) { const o = objet(essai); if (e.a.includes(o.id) || e.solde < o.prix) return; e.solde -= o.prix; e.a.push(o.id); return porter(o); }
  if ("porter" in d) return porter(objet(essai));
  if (d.place) { place = d.place; survol = null; rester(); viser(); return $(`[data-place="${place}"]`).focus({ preventScroll: true }); }
  if ("vue" in d) return ouvrir(d.vue);
  if (d.vers) rayon = d.vers;
  if ("nom" in d) return feuille(`<div class="m-gain-txt"><h2>Mon nom</h2><input class="m-champ" value="Momo" aria-label="Mon nom"><b>Mon titre</b><div class="m-rayons">${["Le nouveau", "L’habitué", ...(e.niveau > 9 ? ["Le pilier du comptoir"] : [])].map((t) => `<button data-titre aria-pressed="${t === titre()}">${t}</button>`).join("")}</div><button class="m-btn m-rouge" data-fermer>Enregistrer</button></div>`, "Mon nom");
  if ("titre" in d) return $$("[data-titre]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  if (d.objet && page === "profil") { // déjà à soi : un seul geste. La figurine se change, elle ne s'enlève pas.
    const o = objet(d.objet); if (o.qui && e.porte.Figurine === o.id) return;
    if (!e.a.includes(o.id)) { rayon = o.rayon; aller("bazar"); essai = o.id; rester(); if (!ordi()) essayer(); return; }
    porter(o); return $(`.m-casier [data-objet="${o.id}"]`)?.focus({ preventScroll: true });
  }
  if (d.objet) {
    if (d.aller) aller(d.aller);
    essai = essai === d.objet && ordi() ? null : d.objet; survol = null; rester(); if (!ordi()) essayer(); else $(`.m-etal [data-objet="${d.objet}"]`)?.focus({ preventScroll: true });
    return;
  }
  if ("rayon" in d) { rayon = d.rayon; return rester(); }
  if ("compte" in d) return feuille(`<div class="m-gain-txt"><h2>Mes Minax</h2><ul class="m-recus">${[["Solde de départ", "+120"], ["Première partie", "+5"], ...(e.fini ? [["Commande du jour", "+25"]] : []), ...OBJETS.filter((o) => o.prix && e.a.includes(o.id)).map((o) => [o.nom, "−" + o.prix])].reverse().map(([n, x]) => `<li><b>${n}</b>${minax(x)}</li>`).join("")}</ul></div>`, "Mes Minax");
  if ("inviter" in d) return feuille('<div class="m-gain-txt"><h2>Inviter</h2><p>Le lien d’invitation du site s’ouvre ici.</p></div>', "Inviter");
  if ("reglages" in d) { feuille(`<div class="m-gain-txt"><h2>Réglages</h2><label class="m-option">Défilement des jeux<input type="checkbox" ${auto ? "checked" : ""}></label><label class="m-option">Mode sombre<input type="checkbox" ${sombre() ? "checked" : ""}></label>${compte ? `<ul class="m-lignes">${[["Connexion", "Passkey et mot de passe"], ["Admin", "Étapes, comptes"]].map(([n, t]) => `<li><button data-dit="${n}, déjà sur le site"><span><b>${n}</b><small>${t}</small></span>${IC.suite}</button></li>`).join("")}<li><button data-sortir><b>Se déconnecter</b></button></li></ul>` : ""}</div>`, "Réglages"); const [a, n] = $$("#feuille input"); a.onchange = () => (auto = a.checked); n.onchange = () => nuit(n.checked); return; }
  if (d.dit) return dire(d.dit);
  if (d.va) return aller(d.va);
  const h = b.getAttribute("href"); if (!h) return;
  if (h === "/jeux/lucarne") return match(); if (h === "/jeux") return aller("jeux"); if (h.startsWith("/jungles?")) return dire("Les questions des Jungles, déjà sur le site");
  dire("Déjà sur le site, hors de cette maquette");
});
document.addEventListener("keydown", (v) => { if (v.key === "Escape" && page === "profil" && vue && !$("#feuille").open) ouvrir(""); });
document.addEventListener("submit", (v) => v.preventDefault());
document.addEventListener("pointerover", (v) => {
  if (v.pointerType !== "mouse" || !ordi()) return;
  const id = v.target.closest?.(".m-etal [data-objet],.m-casier [data-objet]")?.dataset.objet ?? null;
  if (id !== survol && (page === "bazar" || page === "profil")) { survol = id; rhabiller(); }
});
$("#feuille").addEventListener("close", () => { if (page === "accueil" && e.neuf) { deplie = true; dessiner(); } if (!ordi() && essai) { essai = null; rester(); } });
addEventListener("popstate", (v) => { $("#plein").innerHTML = ""; aller(v.state?.p ?? "accueil", false); });
let large = ordi(); addEventListener("resize", () => { if (ordi() !== large) { large = ordi(); $("#feuille").close(); dessiner(); } });
addEventListener("message", (v) => { if (v.source !== parent || !v.data) return; if ("sombre" in v.data) nuit(v.data.sombre); if ("compte" in v.data && v.data.compte !== compte) entrer(v.data.compte); if (v.data.zero) { garde = false; e = neuf(); $("#plein").innerHTML = ""; rayon = ""; place = "Figurine"; vue = ""; deplie = false; aller("accueil", false); } });
dessiner();
}

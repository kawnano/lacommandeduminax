// Navigation et progression · maquette. Tout est simulé : aucun compte, aucun serveur. Les chiffres sont des exemples.
{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const trait = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  inviter: trait('<circle cx="9" cy="8" r="4"/><path d="M2 21v-1q0-5 7-5t7 5v1M19 7v6m-3-3h6"/>'),
  reglages: trait('<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>'),
  habiller: trait('<path d="M12 9V8a2.500 2.500 0 1 1 2.300-3.500M12 9 2.500 16.500q-.8 1.500 1 1.500h17q1.800 0 1-1.500z"/>'),
  coche: trait('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
  retour: trait('<path d="M15 5l-7 7 7 7"/>'),
  fermer: trait('<path d="M6 6l12 12M18 6L6 18"/>'),
  cadenas: trait('<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/>'),
};
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
const attendre = (ms) => new Promise((r) => setTimeout(r, reduit ? 0 : ms));
const ordi = () => innerWidth >= 1100;

// --- Le Bazar : une seule chose à la fois par place (tête, ami, mur, pose) ---
const LOTS = [
  { id: "etoiles", nom: "Lunettes étoiles", place: "tete", img: "etoiles", prix: 100, teinte: "#f3b7c6" },
  { id: "casque", nom: "Casque du DJ", place: "tete", img: "casque", prix: 120, teinte: "#f6d7a2" },
  { id: "chapeau", nom: "Haut-de-forme", place: "tete", img: "chapeau", prix: 180, teinte: "#c3cfe6" },
  { id: "frime", nom: "La frime", place: "pose", niveau: 10, teinte: "#bfe0d4" },
  { id: "canard", nom: "Le canard", place: "ami", img: "canard", prix: 75, teinte: "#a9d4ea" },
  { id: "cactus", nom: "Le cactus", place: "ami", img: "cactus", prix: 60, teinte: "#f2cfb4" },
  { id: "rideau", nom: "Le rideau", place: "mur", prix: 90, teinte: "#64101a" },
  { id: "neon", nom: "Le néon", place: "mur", prix: 140, teinte: "#191c3f" },
  { id: "pluie", nom: "Pluie de Minax", place: "mur", niveau: 15, teinte: "#e6bf53" },
  { id: "trophee", nom: "Le trophée", place: "ami", img: "trophee", exploit: "Gagner un trophée aux Jungles", teinte: "#dcd3f0" },
];
const lot = (id) => LOTS.find((l) => l.id === id);
const RAYONS = [["", "Tout"], ["tete", "Tête"], ["ami", "Compagnon"], ["mur", "Mur"], ["pose", "Pose"], ["moi", "À moi"]];
const NIVEAUX = [
  { n: 8, nom: "Le cactus", img: "cactus" }, { n: 9, nom: "Titre", mot: "L’habitué" }, { n: 10, nom: "La frime", lot: "frime" },
  { n: 11, nom: "30 Minax", img: "minax" }, { n: 12, nom: "Titre", mot: "Le pilier" }, { n: 15, nom: "Pluie de Minax", lot: "pluie" },
];

let e, page, rayon = "", essai = null, survol = null, visiteur = false, auto = true, tourne = null;
const neuf = () => ({ niveau: 9, xp: 460, palier: 500, solde: 125, servi: false, a: ["cactus"], porte: { tete: null, ami: "cactus", mur: null, pose: null } });
e = neuf();

// --- La scène ---
const mur = (id) => id === "neon" ? '<div class="mur mur-neon"><b>MINAX</b></div>' : id === "rideau" ? '<div class="mur mur-rideau"></div>'
  : id === "pluie" ? `<div class="mur mur-pluie">${[[8, 12, 9], [80, 8, -20], [22, 36, 30], [88, 40, 12], [6, 62, -14], [70, 24, 25], [40, 5, -8]].map(([x, y, r]) => `<i style="left:${x}%;top:${y}%;rotate:${r}deg"></i>`).join("")}</div>`
  : '<div class="mur mur-carreaux"></div>';
const corps = (p) => visiteur ? "figurine/neutre.webp" : `figurine/${p.pose ? "frime" : "nu"}-${p.tete ?? "rien"}.webp`;
const vu = () => { const l = lot(survol ?? essai); return l ? { ...e.porte, [l.place]: l.id } : e.porte; };
const scene = (p, plus = "") => `<div class="scene">${mur(p.mur)}<div class="planche"></div><button class="corps" data-fig aria-label="Ma figurine"><img src="${corps(p)}" alt=""></button>${p.ami && !visiteur ? `<img class="ami" src="objets/${p.ami}.webp" alt="">` : ""}${plus}</div>`;

// --- Les morceaux partagés ---
const minax = (n) => `<img src="objets/minax.webp" alt="">${n}`;
const solde = () => `<button class="n-solde" data-va="bazar" aria-label="${e.solde} Minax, ouvrir le Bazar">${minax(e.solde)}</button>`;
const titre = () => "L’habitué";
const niveau = () => {
  const l = NIVEAUX.find((x) => x.n === e.niveau + 1);
  return `<div class="niveau"><span class="mon-rang" aria-label="Niveau ${e.niveau}">${e.niveau}</span><span class="titre-joueur">${titre()}</span>
  <span class="ma-jauge" style="--xp:${(e.xp / e.palier) * 100}%"><i></i></span>
  <span class="prochain" aria-hidden="true"><i>${l.lot ? `<img src="figurine/frime-rien.webp" alt="">` : `<img class="objet" src="objets/${l.img}.webp" alt="">`}</i><b>${l.n}</b></span>
  <small>Plus que ${e.palier - e.xp} XP pour ${l.lot ? "la pose « La frime »" : l.nom}</small></div>`;
};
const LIGNES = [["Jouer à La balance", "", 30], ["Classer une Tierlist", "", 20], ["Marquer 3 buts", "La lucarne", 50]];
const ticket = (o = {}) => {
  const fait = o.fait ?? e.servi;
  return `<section class="ticket ${o.tombe ? "tombe" : ""}" aria-label="La commande du jour"><h2>La commande du jour <span>${fait ? 3 : 2}/3</span></h2><ul>
  ${LIGNES.map(([t, s, xp], i) => {
    const ok = i < 2 || fait;
    return `<li ${ok ? "data-fait" : ""}><span class="case">${IC.coche}</span><span><b>${t}</b>${s ? `<small>${s} · ${fait ? "3/3" : "2/3"}</small>` : ""}</span>${!ok && !o.muet ? '<button class="jouer" data-va="match">Jouer</button>' : `<span class="xp">+${xp} XP</span>`}</li>`;
  }).join("")}</ul><p class="total">${fait ? "La prochaine demain" : "Commande complète"}<span>${minax("+25")}</span></p>${fait ? '<b class="servi">Servi</b>' : ""}</section>`;
};
const accueillir = () => `<section class="accueillir"><h2>Il te manque une tête</h2><p>Crée ta figurine pour gagner des niveaux et des Minax.</p><div class="rangee"><button class="n-btn plein" data-dit="L’atelier de la figurine, déjà sur le site">Créer ma figurine</button><button class="n-btn fin" data-dit="La page de connexion du site">Connexion</button></div></section>`;
const caisse = () => {
  const l = lot(essai); if (!l) return "";
  const a = e.a.includes(l.id), sur = e.porte[l.place] === l.id;
  const [mot, bouton] = sur ? ["C’est sur toi", '<button class="bouton second" data-porter>Enlever</button>']
    : a ? ["À toi", '<button class="bouton" data-porter>Mettre</button>']
    : l.exploit ? [l.exploit, '<button class="bouton second" data-va="jungles">The Jungles</button>']
    : l.niveau ? [`Au niveau ${l.niveau}`, '<button class="bouton second" data-va="moi">Mes niveaux</button>']
    : e.solde >= l.prix ? [`Il te restera ${e.solde - l.prix} Minax`, `<button class="bouton" data-acheter>${minax(l.prix)} Acheter</button>`]
    : [`Il te manque ${l.prix - e.solde} Minax`, e.servi ? '<button class="bouton" disabled>Pas encore</button>' : '<button class="bouton second" data-va="match">En gagner 25</button>'];
  return `<div><b>${l.nom}</b><small>${mot}</small></div>${bouton}<button class="n-rond laisser" data-lot="${l.id}" aria-label="Reposer">${IC.fermer}</button>`;
};

// --- Le menu ---
const ONGLETS = [["accueil", "Accueil", "sonnette"], ["jungles", "The Jungles", "trophee"], ["jeux", "Jeux", "manette"]];
function coque() {
  const ici = (p) => (page === p || (p === "moi" && page === "bazar" && !ordi()) ? 'aria-current="page"' : "");
  $("#haut").innerHTML = `<button class="n-logo" data-va="accueil"><img src="bande/tetes/randonneur.webp" alt=""><span>La Commande<br>du Minax</span></button>
    <nav class="menu-ordi" aria-label="Navigation principale">${ONGLETS.map(([p, t, o]) => `<button data-va="${p}" ${ici(p)}><img class="objet" src="objets/${o}.webp" alt="">${t}</button>`).join("")}</nav>
    <div class="n-outils">${ordi() ? `<button class="n-pilule" data-inviter>${IC.inviter}Inviter</button>` : `<button class="n-rond" data-inviter aria-label="Inviter">${IC.inviter}</button>`}${ordi() || visiteur ? `<button class="n-rond" data-reglages aria-label="Réglages">${IC.reglages}</button>` : ""}${visiteur ? "" : solde()}</div>`;
  $("#comptoir").innerHTML = ONGLETS.map(([p, t, o]) => `<button data-va="${p}" ${ici(p)}><img class="objet" src="objets/${o}.webp" alt=""><span>${t}</span></button>`).join("")
    + `<button data-va="moi" ${ici("moi")}><i class="moi-boite"><img class="objet moi-tete" src="bande/portraits/${visiteur ? "base" : "nain"}-128.webp" alt=""></i>${visiteur || e.servi ? "" : '<b class="n-reste" aria-label="1 ligne à finir">1</b>'}<span>Moi</span></button>`;
  place();
}
function place() {
  const achat = page === "bazar" && essai && !visiteur, l = lot(survol);
  $("#place").innerHTML = scene(vu(), `<button class="n-logo" data-va="accueil"><img src="bande/tetes/randonneur.webp" alt=""><span>La Commande<br>du Minax</span></button>${visiteur ? "" : solde() + (page === "bazar" ? (l && e.porte[l.place] !== l.id ? `<span class="essai">Essayage</span>` : "") : `<button class="n-btn habiller" data-va="bazar">${IC.habiller}Habiller</button>`)}`)
    + `<div class="sous">${visiteur ? accueillir() : achat ? `<div class="caisse">${caisse()}</div>` : `<button class="qui-suis-je" data-va="moi" aria-label="Ma page" ${page === "moi" ? 'aria-current="page"' : ""}>${niveau()}</button>${ticket()}`}</div>`;
}

// --- Les pages ---
const modele = (n) => $(`#p-${n}`).innerHTML;
const PAGES = {
  accueil: () => modele("accueil"), jungles: () => modele("jungles"), jeux: () => modele("jeux"),
  moi: () => visiteur
    ? `<div class="moi">${scene(e.porte)}<div class="moi-corps"><div class="large">${ordi() ? "" : accueillir()}</div></div></div>`
    : `<div class="moi">${scene(e.porte, `<button class="n-btn habiller" data-va="bazar">${IC.habiller}Habiller</button>`)}<div class="moi-corps"><div>${niveau()}</div>${ticket()}
      <section class="large" style="display:grid;gap:12px;min-width:0"><h2 class="partie">Mes niveaux</h2><ol class="chemin">${NIVEAUX.map((n) => {
        const l = lot(n.lot), etat = n.n <= e.niveau ? "pris" : n.n === e.niveau + 1 ? "ici" : "apres";
        const dessin = l?.place === "pose" ? '<img class="buste" src="figurine/frime-rien.webp" alt="">' : l ? mur(l.id) : n.mot ? `<b class="enseigne" style="font-size:18px;line-height:1.05;padding:0 6px">${n.mot}</b>` : `<img class="objet" src="objets/${n.img}.webp" alt="">`;
        return `<li data-etat="${etat}"><span class="rond-lot">${dessin}</span><em>${n.n}</em>${n.nom}</li>`;
      }).join("")}</ol></section><div class="large">${modele("profil")}</div></div></div>`,
  bazar: () => `<div class="bazar">${scene(vu())}<div class="bazar-tete"><h1 class="cache">Le Bazar</h1><div class="rayons" role="group" aria-label="Rayons">${RAYONS.map(([id, t]) => `<button data-rayon="${id}" aria-pressed="${rayon === id}">${t}</button>`).join("")}</div></div>
    <div class="etal">${LOTS.filter((l) => !rayon || (rayon === "moi" ? e.a.includes(l.id) : l.place === rayon)).map((l) => {
      const a = e.a.includes(l.id), sur = e.porte[l.place] === l.id;
      const dessin = l.place === "mur" ? mur(l.id) : l.place === "pose" ? '<img class="buste" src="figurine/frime-rien.webp" alt="">' : `<img class="objet" src="objets/${l.img}.webp" alt="">`;
      return `<button class="lot" data-lot="${l.id}" aria-pressed="${essai === l.id}"><span class="vitre" style="--teinte:${l.teinte}">${dessin}</span>${sur ? `<i class="porte" aria-label="Sur toi">${IC.coche}</i>` : ""}<b>${l.nom}</b>${a ? "<small>À toi</small>" : l.prix ? `<span class="prix ${l.prix > e.solde ? "non" : ""}">${minax(l.prix)}</span>` : `<small>${l.niveau ? "Niveau " + l.niveau : "Exploit"}</small>`}</button>`;
    }).join("")}</div>${essai && !ordi() ? `<div class="caisse caisse-tel">${caisse()}</div>` : ""}</div>`,
};
function dessiner() {
  if (visiteur && page === "bazar") page = "moi";
  if (visiteur && page === "moi" && ordi()) page = "accueil";
  $("#page").innerHTML = PAGES[page]();
  coque();
  if (page === "accueil") {
    const b = $(".perso-bouton"); b.innerHTML = '<img src="bande/entiere/gobelin.webp" alt="" style="inset:0;width:100%;height:100%;border-radius:0;object-fit:contain;background:none">';
    b.onclick = () => { const g = $("img", b), chat = g.src.includes("gobelin"); g.src = `bande/entiere/${chat ? "chat" : "gobelin"}.webp`; $(".phrase span").textContent = chat ? "Habiboo" : "Est-ce que t'as une tour ?"; };
    if (!visiteur && !e.servi) $(".rangee-jeux").insertAdjacentHTML("beforeend", '<button class="rappel" data-va="moi"><img src="objets/ticket.webp" alt=""><span><b>Plus qu’un but</b><small>La commande du jour · 2/3</small></span><span class="xp">+50 XP</span></button>');
    cercle();
  }
  if ((page === "accueil" || page === "jeux") && !visiteur && !e.servi) $$('#page [data-jeu="lucarne"]').forEach((c) => c.insertAdjacentHTML("beforeend", '<span class="pastille-defi">2/3 buts</span>'));
  if (page === "moi") $$("#page .pf-suite .ligne").forEach((l) => { if (l.textContent.includes("Réglages")) l.dataset.reglages = ""; });
}
function aller(p, noter = true) {
  if (p === "match") return match();
  if (noter && p !== page) history.pushState({ p }, "");
  page = p; survol = null; if (p !== "bazar") essai = null;
  dessiner(); scrollTo(0, 0);
}

// --- Le cercle des jeux, comme sur le site ---
function cercle() {
  const u = $(".carrousel-jeux"), els = [...u.children], n = els.length;
  let pos = els.findIndex((x) => $('[data-jeu="lucarne"]', x)), repos = 0, x0 = null, glisse = false;
  const poser = (pas) => {
    pos = (pos + pas + n) % n;
    els.forEach((el, i) => {
      let d = (i - pos + n) % n; if (d > n / 2) d -= n;
      const a = Math.min(1, Math.abs(d)), s = Math.sign(d), loin = Math.abs(d) > 1;
      el.style.cssText = `transform:translateX(${s * (ordi() ? 42 : 72)}%) rotateY(${-s * 16}deg) scale(${a ? 0.8 : 1});filter:blur(${a * 3}px) brightness(${1 - a * 0.18});opacity:${loin ? 0 : 1};visibility:${loin ? "hidden" : "visible"};z-index:${10 - Math.abs(d)}`;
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

// --- Le match, puis la fête ---
async function match() {
  const m = $("#plein");
  const score = (a) => `<div class="score"><img src="bande/tetes/nain.webp" alt="Le Nain">${a} – 2<img src="bande/tetes/parrain.webp" alt="Le Parrain"></div>`;
  m.innerHTML = `<div class="match"><button class="n-rond quitter" data-quitter aria-label="Quitter">${IC.retour}</button><h1>Dernière action</h1>${score(2)}<button class="bouton" data-but>Marquer le but</button></div>`;
  $("[data-but]", m).focus();
  $("[data-but]", m).onclick = async () => {
    const z = $(".match", m); $("[data-but]", z).disabled = true;
    z.insertAdjacentHTML("beforeend", '<img class="ballon-vole" src="objets/ballon.svg" alt="">'); await attendre(700);
    const deja = e.servi;
    z.innerHTML = `<h1>Victoire !</h1>${score(3)}${ticket({ fait: deja, muet: true })}<button class="bouton" data-suite ${deja ? "" : "disabled"}>${deja ? "Continuer" : "Voir ma figurine"}</button>`;
    if (!deja) { await attendre(1100); $(".ticket", z).outerHTML = ticket({ fait: true, tombe: true }).replace('class="ticket', 'style="animation:none" class="ticket'); await attendre(350); $("[data-suite]", z).disabled = false; }
    $("[data-suite]", z).focus();
    $("[data-suite]", z).onclick = () => { if (deja) { m.innerHTML = ""; aller("accueil"); } else fete(); };
  };
}
async function fete() {
  const m = $("#plein"), avant = { ...e, porte: { ...e.porte } };
  Object.assign(e, { niveau: 10, xp: 10, palier: 550, solde: e.solde + 25, servi: true }); e.a.push("frime");
  const apres = { ...e }; Object.assign(e, avant);
  m.innerHTML = `<div class="fete">${scene(e.porte)}<div class="cri"><h1>Servi !</h1><p></p></div><div class="gain-solde">${solde()}</div><div class="bas-fete"><div class="panneau">${niveau()}</div><div class="actions attend"><button class="bouton" data-pose>Garder la pose</button><button class="n-btn" data-sans>Plus tard</button></div></div></div>`;
  const f = $(".fete", m); const montrer = (o) => { Object.assign(e, o); };
  await attendre(600);
  // 1. la barre se remplit, les Minax rejoignent la bourse
  $(".ma-jauge", f).style.setProperty("--xp", "100%");
  if (!reduit) for (let i = 0; i < 5; i++) {
    const p = document.createElement("img"); p.src = "objets/minax.webp"; p.className = "piece-vole"; f.append(p);
    const b = $(".n-solde", f).getBoundingClientRect(), x = f.clientWidth / 2 + (i - 2) * 26, y = f.clientHeight * 0.62;
    p.animate([{ transform: `translate(${x}px,${y}px) scale(.3)` }, { transform: `translate(${x + (i - 2) * 24}px,${y - 90}px) scale(1.2)`, offset: 0.35 }, { transform: `translate(${b.left}px,${b.top}px) scale(.7)` }], { duration: 850, delay: i * 80, easing: "cubic-bezier(.4,0,.5,1)", fill: "both" }).onfinish = () => p.remove();
  }
  await attendre(950);
  $(".n-solde", f).innerHTML = minax(apres.solde); $(".n-solde", f).classList.add("gagne");
  await attendre(250);
  // 2. le niveau passe, la figurine prend la pose
  montrer(apres);
  $(".scene", f).outerHTML = scene({ ...e.porte, pose: "frime" }); $(".corps", f).classList.add("saute");
  $(".cri h1", f).textContent = "Niveau 10"; $(".cri p", f).textContent = "Nouvelle pose : La frime"; f.classList.add("pop");
  $(".panneau", f).innerHTML = niveau();
  if (!reduit) f.insertAdjacentHTML("beforeend", Array.from({ length: 60 }, (_, i) => `<i class="confetti" style="left:${(i * 37) % 100}%;background:${["#c62a1b", "#f5c742", "#1f7f7a", "#2d62b8", "#f08db0"][i % 5]};--d:${2 + (i % 7) * 0.25}s;--r:${(i % 11) * 0.07}s;--x:${((i * 53) % 120) - 60}px;--t:${(i * 97) % 900}deg"></i>`).join(""));
  await attendre(700);
  $(".actions", f).classList.add("la"); $("[data-pose]", f).focus();
  // 3. la fête retourne à sa place : la colonne sur ordinateur, l'onglet Moi au téléphone
  const fin = async (garder) => {
    if (garder) e.porte.pose = "frime";
    page = ordi() ? "accueil" : "moi"; history.pushState({ p: page }, ""); dessiner(); scrollTo(0, 0);
    $$(".cri,.bas-fete,.gain-solde,.confetti", f).forEach((x) => x.remove());
    if (ordi()) f.style.width = $("#place").offsetWidth + "px"; else { f.style.opacity = 0; }
    await attendre(ordi() ? 620 : 400); m.innerHTML = "";
    $$(".corps").forEach((c) => c.classList.add("saute"));
  };
  $("[data-pose]", f).onclick = () => fin(true); $("[data-sans]", f).onclick = () => fin(false);
}

// --- Messages et feuilles ---
let minuteur;
function dire(t) { const n = $("#msg"); n.textContent = t; n.hidden = false; clearTimeout(minuteur); minuteur = setTimeout(() => (n.hidden = true), 2400); }
function feuille(html) { const d = $("#feuille"); d.innerHTML = html; if (!d.open) d.showModal(); }
const entete = (t) => `<header><h2>${t}</h2><button class="rond" data-fermer aria-label="Fermer">${IC.fermer}</button></header>`;
function reglages() {
  const nuit = document.documentElement.dataset.theme === "sombre";
  feuille(`${entete("Réglages")}<ul class="lignes"><li><button data-nuit>Apparence<small>${nuit ? "Sombre" : "Claire"}</small></button></li><li><button data-auto>Les jeux tournent tout seuls<small>${auto ? "Oui" : "Non"}</small></button></li><li><button data-visiteur>Maquette : voir le site<small>${visiteur ? "Sans compte" : "Avec un compte"}</small></button></li><li><button data-zero>Maquette : recommencer</button></li></ul>`);
}
const theme = (n) => { if (n) document.documentElement.dataset.theme = "sombre"; else delete document.documentElement.dataset.theme; };
function recommencer() { e = neuf(); essai = survol = null; rayon = ""; $("#plein").innerHTML = ""; $("#feuille").close(); aller("accueil", false); }

function porter(l) { e.porte[l.place] = e.porte[l.place] === l.id ? null : l.id; }
function essayer(id) {
  const y = scrollY; essai = essai === id ? null : id; survol = null; $("#page").innerHTML = PAGES.bazar(); place(); scrollTo(0, y); $(`[data-lot="${id}"]`)?.focus({ preventScroll: true });
}
const sauter = () => $$(".corps").forEach((c) => { c.classList.remove("saute"); void c.offsetWidth; c.classList.add("saute"); });

document.addEventListener("click", (v) => {
  const b = v.target.closest("button,a"); if (!b) return;
  if (b.tagName === "A") v.preventDefault();
  const d = b.dataset;
  if ("fig" in d) { b.classList.remove("saute"); void b.offsetWidth; b.classList.add("saute"); return; }
  if (d.va) return aller(d.va);
  if (d.dit) return dire(d.dit);
  if (d.rayon !== undefined) { rayon = d.rayon; essai = null; return dessiner(); }
  if (d.lot) return essayer(d.lot);
  if ("acheter" in d) { const l = lot(essai); if (!l || e.a.includes(l.id) || e.solde < l.prix) return; e.solde -= l.prix; e.a.push(l.id); porter(l); essai = null; dessiner(); sauter(); $$(".n-solde").forEach((x) => x.classList.add("gagne")); return dire(`${l.nom} : c’est à toi`); }
  if ("porter" in d) { porter(lot(essai)); essai = null; dessiner(); return sauter(); }
  if ("inviter" in d) return feuille(`${entete("Inviter")}<p>La feuille d’invitation du site, inchangée.</p>`);
  if ("reglages" in d) return reglages();
  if ("fermer" in d) return $("#feuille").close();
  if ("quitter" in d) return ($("#plein").innerHTML = "");
  if ("nuit" in d) { theme(document.documentElement.dataset.theme !== "sombre"); return reglages(); }
  if ("auto" in d) { auto = !auto; return reglages(); }
  if ("visiteur" in d) { visiteur = !visiteur; $("#feuille").close(); return dessiner(); }
  if ("zero" in d) return recommencer();
  const lien = { "/": "accueil", "/jungles": "jungles", "/jeux": "jeux", "/jeux/lucarne": "match" }[b.getAttribute("href")];
  if (lien) return aller(lien);
  if (b.closest("#page")) dire("Cet écran existe déjà sur le site, il ne change pas");
});
document.addEventListener("submit", (v) => v.preventDefault());
// Ordinateur : survoler un objet l'essaie tout de suite sur la figurine
const survoler = (id) => { if (page !== "bazar" || !ordi() || id === survol) return; survol = id; place(); };
document.addEventListener("pointerover", (v) => { if (v.pointerType === "mouse") survoler(v.target.closest("[data-lot]")?.dataset.lot ?? (v.target.closest("#page") ? null : survol)); });
addEventListener("popstate", (v) => { $("#plein").innerHTML = ""; aller(v.state?.p ?? "accueil", false); });
let large = ordi(); addEventListener("resize", () => { if (ordi() !== large) { large = ordi(); dessiner(); } });
addEventListener("message", (v) => { if (v.source !== parent) return; const o = v.data ?? {}; if (o.nuit !== undefined) theme(o.nuit); if (o.visiteur !== undefined) { visiteur = o.visiteur; $("#plein").innerHTML = ""; dessiner(); } if (o.zero) recommencer(); });
aller("accueil", false);
}

/** Une année en une minute : la vraie simulation, jouée jour par jour. Une étagère qui se remplit, un tas de pièces qui monte. */
import { $, $$, calme, etat, ICONES, minax, nombre, segments, site, tete } from "./commun.js";
import { OBJETS } from "./catalogue.js";
import { FIGURINES } from "./donnees.js";
import { bilan, GROUPE, REGLES_PROPOSEES, RYTHMES, scenarios, vivre } from "./moteur.js";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const T0 = Date.UTC(2027, 0, 4);
const jourDe = (j) => new Date(T0 + (j - 1) * 86_400_000);
const enDate = (j) => `${jourDe(j).getUTCDate() === 1 ? "1er" : jourDe(j).getUTCDate()} ${MOIS[jourDe(j).getUTCMonth()]}`;
const GRAINE = 11;
const AUTRES = { quotidien: "gobelin", habitue: "chat", weekend: "gorille", passage: "randonneur", pause: "parrain", nouveau: "coureur" };

const moi = { regles: "aujourdhui", rythme: "quotidien", jour: 1, joue: false, horizon: "365" };
const ANNEES = [["aujourdhui", "Aujourd'hui"], ["objets", "Plus d'objets"], ["proposition", "Proposition"]];
const TROIS = scenarios(OBJETS);
/** Le catalogue mélangé une fois pour toutes : « objets au départ » en prend les premiers, les autres arrivent le vendredi. */
const MELANGE = [...OBJETS].sort((a, b) => ((a.nom.length * 31 + a.prix * 7 + a.id.length * 13) % 101) - ((b.nom.length * 31 + b.prix * 7 + b.id.length * 13) % 101));
const DEPART = { ...REGLES_PROPOSEES, depart: TROIS.proposition.ajouts.length };
const reglages = { ...DEPART };
const REGLABLES = [
  { id: "depart", nom: "Objets de plus au départ", min: 0, max: 180, pas: 4, lire: String },
  { id: "arrivages", nom: "Nouveaux objets par semaine", min: 0, max: 3, pas: 0.5, lire: (v) => String(v).replace(".", ",") },
  { id: "prix", nom: "Prix du Bazar", min: 0.5, max: 2, pas: 0.25, lire: (v) => `× ${String(v).replace(".", ",")}` },
  { id: "tickets", nom: "Tickets gardés en ton absence", min: 0, max: 7, pas: 1, lire: String },
  { id: "caisse", nom: "Minax d'une grande commande", min: 0, max: 80, pas: 5, lire: String },
];
const memoire = new Map();
function annee(regles) {
  if (!memoire.has(regles)) memoire.set(regles, vivre({ site, ...TROIS[regles], graine: GRAINE }));
  return memoire.get(regles);
}

const PAR_ID = new Map(OBJETS.map((o) => [o.id, o]));
/** L'image d'un objet du catalogue : un compagnon ou une aura du site, une vignette du Bazar ou des loges, ou un geste (la figurine sur sa couleur). */
function dessin(id) {
  const o = PAR_ID.get(id);
  if (!o) return site.OBJETS.find((x) => x.id === id).rayon === "aura" ? `<i class="anneau" data-aura="${id}"></i>` : `<img src="site/compagnons/${id}.webp" alt="">`;
  if (o.n >= 0) return `<i class="vignette" style="--x:${o.n % 16};--y:${Math.floor(o.n / 16)}"></i>`;
  if (o.famille === "auras") return `<i class="anneau" style="--a:color-mix(in srgb,${o.teinte} 60%,#fff)"></i>`;
  if (o.famille === "decors") return `<i class="teinte" style="--t:${o.teinte}"></i>`;
  return `<i class="teinte" style="--t:${o.teinte}"><img src="site/portraits/${etat.moi}-256.webp" alt=""></i>`;
}
const nomObjet = (id) => (PAR_ID.get(id) ?? site.OBJETS.find((o) => o.id === id)).nom;

/** Le tas : les places sont calculées une fois, on n'en montre que le nombre voulu. */
const VALEUR = 15;
function creerTas(toile) {
  const images = Array.from({ length: 8 }, (_, i) => Object.assign(new Image(), { src: `images/objets/piece-${i}.webp` }));
  let places = [], L = 0, H = 0, vu = -1, demande = 0;
  const poser = () => {
    const r = toile.getBoundingClientRect();
    if (!r.width) return;
    const d = Math.min(2, devicePixelRatio);
    L = r.width; H = r.height;
    toile.width = L * d; toile.height = H * d;
    const t = Math.max(22, Math.min(38, L * 0.062)), col = Math.ceil(L / 3), h = new Float32Array(col);
    let g = 5;
    const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647);
    places = [];
    for (let i = 0; i < 520; i++) {
      let mieux = null;
      for (let k = 0; k < 4; k++) {
        // Deux bosses, à gauche et à droite de la figurine, qui finissent par se rejoindre.
        const c = i < 60 ? (i % 2 ? 0.2 : 0.8) : i % 5 ? (i % 2 ? 0.27 : 0.73) : 0.5;
        const x = Math.max(t / 2, Math.min(L - t / 2, (c + (alea() + alea() + alea() - 1.5) * 0.3) * L));
        const m = Math.round(x / 3), w = Math.round(t / 7);
        let s = 0, n = 0;
        for (let q = Math.max(0, m - w); q <= Math.min(col - 1, m + w); q++) (s += h[q]), n++;
        if (!mieux || s / n < mieux.y) mieux = { x, y: s / n, m };
      }
      for (let q = -8; q <= 8; q++) if (h[mieux.m + q] !== undefined) h[mieux.m + q] += t * 0.21 * Math.exp((-q * q) / 26) * (H / 420);
      places.push({ x: mieux.x, y: mieux.y, f: [4, 7, 3, 4, 0, 4, 2, 5, 7, 6, 4, 1][Math.floor(alea() * 12)], t: t * (0.92 + alea() * 0.16), r: (alea() - 0.5) * 0.7 });
    }
    vu = -1;
    dessiner(demande);
  };
  const dessiner = (n) => {
    demande = n;
    if (n === vu || !places.length || !images.every((i) => i.complete)) return;
    vu = n;
    const c = toile.getContext("2d"), d = toile.width / L;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, L, H);
    for (const p of places.slice(0, n)) {
      c.save();
      c.translate(p.x, H - p.y - p.t * 0.42);
      c.rotate(p.r);
      c.drawImage(images[p.f], -p.t / 2, -p.t / 2, p.t, p.t);
      c.restore();
    }
  };
  for (const i of images) i.onload = () => { vu = -1; dessiner(demande); };
  const guet = new ResizeObserver(poser);
  guet.observe(toile);
  return { montrer: (m) => dessiner(m < 8 ? 0 : Math.min(520, Math.ceil(m / VALEUR))), finir: () => guet.disconnect() };
}

export function vueAnnee(ou) {
  ou.innerHTML = `
  <section class="an">
    <header class="tete-vue"><h1>Une année en une minute</h1>${segments("regles", ANNEES, moi.regles)}</header>
    <div class="an-rythmes" role="group" aria-label="Il joue">${Object.entries(RYTHMES).map(([id, r]) => `<button data-rythme="${id}">${r.nom}</button>`).join("")}</div>
    <div class="an-scene">
      <div class="scene"><b class="plaque an-niveau"></b><span class="an-solde solde"></span>
        <span class="scene-socle"></span><img class="scene-figurine" src="site/entiere/${etat.moi}-2x.webp" alt="${FIGURINES[etat.moi]}"><img class="scene-ami" alt="" hidden><canvas class="an-tas"></canvas></div>
      <div class="an-droite">
      <div class="an-change" hidden><a href="#saisons"><i class="arrivage" style="--x:2;--y:1"></i><b>Un objet chaque vendredi</b></a><a href="#tickets"><span class="mini-ticket"><i></i><i></i><i></i></span><b>Tes défis t'attendent</b></a><a href="#caisse"><img src="images/menu-caisse.webp" alt=""><b>La caisse du dimanche</b></a></div>
      <div class="an-etagere"><p class="an-compte"></p><div class="an-objets"></div><p class="pancarte">Plus rien<br>à acheter</p></div></div>
    </div>
    <div class="an-dit"><b class="an-date"></b><p class="an-phrase" aria-live="off"></p></div>
    <div class="an-temps">
      <button class="rond rouge an-lire" aria-label="Lire"></button>
      <div class="an-frise"><div class="an-marques"></div><input type="range" id="an-jour" min="1" max="365" value="${moi.jour}" aria-label="Le jour"><div class="an-mois">${MOIS.map((m) => `<span>${m[0].toUpperCase()}</span>`).join("")}</div></div>
    </div>
  </section>
  <section class="six"><header class="tete-vue"><h2>Et les autres ?</h2>${segments("horizon", [["30", "1 mois"], ["90", "3 mois"], ["365", "1 an"]], moi.horizon)}</header><div class="six-lignes"></div></section>
  <section class="regler"><header class="tete-vue"><h2>À toi de régler</h2><button class="bouton second" id="regler-remettre">Remettre</button></header>
    <div class="regler-corps"><div class="regler-boutons">${REGLABLES.map((r) => `<label for="r-${r.id}"><span>${r.nom}</span><output></output><input type="range" id="r-${r.id}" min="${r.min}" max="${r.max}" step="${r.pas}"></label>`).join("")}</div><div class="regler-effet"></div></div></section>`;

  const tas = creerTas($(".an-tas", ou));
  let montres = -1, image = 0, dernier = 0;

  const monterEtagere = () => {
    const p = joueur();
    // Une case par objet de l'année, dans l'ordre où il les achète : la grille ne bouge pas, elle se remplit.
    const achats = p.moments.filter((m) => m.quoi === "objet");
    const n = Math.max(12, achats.length);
    const colonnes = n <= 15 ? 5 : n <= 28 ? 7 : n <= 54 ? 9 : 11;
    const o = $(".an-objets", ou);
    o.style.setProperty("--c", colonnes);
    o.style.setProperty("--l", Math.ceil(n / colonnes));
    o.innerHTML = achats.map((m) => `<span class="case" data-jour="${m.jour}" title="${nomObjet(m.objet)} · ${m.prix} Minax">${dessin(m.objet)}</span>`).join("") + '<span class="case"></span>'.repeat(n - achats.length);
    $(".an-change", ou).hidden = moi.regles !== "proposition";
    $(".an-marques", ou).innerHTML = p.moments.filter((m) => m.quoi !== "arrivee").map((m) => `<i data-quoi="${m.quoi}" style="left:${(m.jour / 364) * 100}%"></i>`).join("");
    montres = -1;
  };
  const joueur = () => annee(moi.regles).joueurs[GROUPE.indexOf(moi.rythme)];

  const phrase = (p, b) => {
    const j = moi.jour - 1, arrivee = p.r.arrivee ?? 0;
    if (j < arrivee) return "Pas encore arrivé.";
    const absence = p.r.absences?.find(([x, y]) => j >= x && j < y);
    const passes = p.moments.filter((m) => m.jour <= j && m.quoi !== "vide" && m.quoi !== "arrivee");
    if (absence) return `Absent. Rien ne se perd${moi.regles === "aujourdhui" ? "." : " : ses tickets l'attendent."}`;
    if (b.vide) {
      const s = Math.round((moi.jour - b.vide) / 7);
      return `Il a tout acheté le ${enDate(b.vide)}.${s > 1 ? ` Depuis ${s} semaines, ses Minax ne servent à rien.` : ""}`;
    }
    const m = passes.at(-1);
    if (!m) return "Cent Minax en poche, tout le Bazar devant lui.";
    const depuis = j - m.jour;
    if (depuis > 34) return `Rien de neuf depuis ${Math.round(depuis / 7)} semaines.`;
    if (m.quoi === "titre") return `Niveau ${m.niveau}, un nouveau titre.`;
    if (m.quoi === "statue") return "La statue du groupe est terminée.";
    return `${nomObjet(m.objet)}, pour ${m.prix} Minax.`;
  };

  const montrer = () => {
    const a = annee(moi.regles), p = joueur(), j = moi.jour, b = bilan(p, a, j);
    const la = j > (p.r.arrivee ?? 0);
    $(".scene", ou).classList.toggle("pas-la", !la || !!p.r.absences?.some(([x, y]) => j - 1 >= x && j - 1 < y));
    $(".an-niveau", ou).textContent = `Niv. ${site.niveauDe(b.xp).niveau}`;
    $(".an-solde", ou).innerHTML = `<i class="piece">M</i>${nombre(b.minax)}`;
    $(".an-date", ou).textContent = enDate(j);
    $(".an-phrase", ou).textContent = phrase(p, b);
    $("#an-jour", ou).value = j;
    $("#an-jour", ou).style.setProperty("--part", `${((j - 1) / 364) * 100}%`);
    tas.montrer(b.minax);
    if (montres !== j) {
      for (const c of $$(".case", ou)) c.dataset.etat = Number(c.dataset.jour ?? 999) < j ? "a-moi" : "bientot";
      $(".an-compte", ou).innerHTML = `<b>${b.objets}</b> ${b.objets > 1 ? "objets" : "objet"} sur ${b.disponibles}`;
      const ami = p.moments.filter((m) => m.quoi === "objet" && m.jour < j && site.OBJETS.find((o) => o.id === m.objet)?.rayon === "compagnon").at(-1);
      const i = $(".scene-ami", ou);
      i.hidden = !ami;
      if (ami) {
        const src = `site/compagnons/${ami.objet}-2x.webp`;
        if (!i.src.endsWith(src)) i.src = src;
      }
      $(".an-etagere", ou).toggleAttribute("data-vide", !!b.vide);
      montres = j;
    }
    $(".an-lire", ou).innerHTML = moi.joue ? ICONES.pause : ICONES.jouer;
    $(".an-lire", ou).setAttribute("aria-label", moi.joue ? "Pause" : "Lire");
  };

  const avancer = (t) => {
    if (!moi.joue || !ou.isConnected) return;
    // Une minute pour une année ; en mouvements réduits, une semaine à la fois.
    const pas = calme() ? 700 : 110;
    if (t - dernier > pas) {
      dernier = t;
      moi.jour = Math.min(365, moi.jour + (calme() ? 7 : 1));
      if (moi.jour >= 365) moi.joue = false;
      montrer();
    }
    if (moi.joue) image = requestAnimationFrame(avancer);
  };
  const lire = (oui) => {
    moi.joue = oui;
    if (oui && moi.jour >= 365) moi.jour = 1;
    cancelAnimationFrame(image);
    if (oui) image = requestAnimationFrame(avancer);
    montrer();
  };

  const choisir = () => {
    $$("[data-regles]", ou).forEach((b) => b.tagName === "BUTTON" && b.setAttribute("aria-pressed", b.dataset.regles === moi.regles));
    $$("[data-rythme]", ou).forEach((b) => b.setAttribute("aria-pressed", b.dataset.rythme === moi.rythme));
    monterEtagere();
    montrer();
  };

  // ——— Les six rythmes ———
  let resultats = null;
  const six = () => {
    $$("[data-horizon]", ou).forEach((b) => b.setAttribute("aria-pressed", b.dataset.horizon === moi.horizon));
    if (!resultats) return;
    const lignes = Object.keys(RYTHMES).filter((r) => moi.horizon === "365" || r !== "nouveau");
    const max = Math.max(...ANNEES.map(([k]) => resultats[k].lignes.quotidien[moi.horizon].objets));
    $(".six-lignes", ou).innerHTML = lignes.map((r) => {
      const v = (k) => resultats[k].lignes[r][moi.horizon];
      const barre = (k, nom) => {
        const x = v(k);
        return `<div class="six-barre" data-k="${k}"><small>${nom}</small><span class="six-objets" style="--n:${x.objets};--max:${max}"><b>${x.objets}${k === "aujourdhui" ? ` objet${x.objets > 1 ? "s" : ""}` : ""}</b></span>${x.minax > 400 ? `<em>${minax(x.minax)} qui dorment</em>` : ""}</div>`;
      };
      return `<article>${tete(AUTRES[r])}<h3>${RYTHMES[r].nom}</h3>${ANNEES.map(([k, nom]) => barre(k, nom)).join("")}</article>`;
    }).join("") + `<p class="note">Objets achetés. Le résultat du milieu, sur ${resultats.annees} années tirées au sort.</p>`;
  };
  fetch("resultats.json").then((r) => r.json()).then((r) => ((resultats = r), six(), effet()));

  // ——— Les réglages ———
  let attente;
  const effet = () => {
    const R = { ...reglages };
    // Réglages d'origine : les chiffres des 300 années, les mêmes que plus haut. Sinon, sept années calculées ici.
    const origine = resultats && Object.keys(DEPART).every((k) => JSON.stringify(DEPART[k]) === JSON.stringify(R[k]));
    const ans = origine ? [] : Array.from({ length: 7 }, (_, g) => vivre({ site, regles: R, ajouts: MELANGE.slice(0, R.depart), file: MELANGE.slice(R.depart), graine: 100 + g }));
    const milieu = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
    const l = Object.keys(RYTHMES).filter((r) => r !== "nouveau").map((r) => {
      if (origine) {
        const x = resultats.proposition.lignes[r];
        return { r, objets: x[365].objets, vide: x.vide ?? 999, dispo: x[365].disponibles };
      }
      const i = GROUPE.indexOf(r), b = ans.map((a) => bilan(a.joueurs[i], a, 365));
      return { r, objets: milieu(b.map((x) => x.objets)), vide: milieu(b.map((x) => x.vide ?? 999)), dispo: b[0].disponibles };
    });
    const q = l[0], rare = l.find((x) => x.r === "passage");
    const verdict = q.vide < 366 ? { ok: false, t: `Le Bazar est vide le ${enDate(q.vide)}`, d: "Pour qui vient tous les jours." }
      : rare.objets < 12 ? { ok: false, t: "Trop dur quand on vient peu", d: `${rare.objets} objets en un an, à une visite par semaine.` }
      : q.objets < 60 && q.dispo > 80 ? { ok: false, t: "Trop cher pour tout le monde", d: "Même en venant tous les jours, un objet par semaine, pas plus." }
      : { ok: true, t: "Ça tient l'année", d: "Il reste toujours quelque chose à vouloir." };
    $(".regler-effet", ou).innerHTML = `<div class="verdict" data-ok="${verdict.ok}"><b>${verdict.t}</b><span>${verdict.d}</span></div><ul>${l.map((x) => `<li>${tete(AUTRES[x.r])}<span>${RYTHMES[x.r].nom}</span><i style="--part:${(x.objets / x.dispo) * 100}%"></i><b>${x.objets}<small> / ${x.dispo}</small></b></li>`).join("")}</ul>`;
  };
  const lireReglages = () =>
    REGLABLES.forEach((r) => {
      const i = $(`#r-${r.id}`, ou), v = r.id === "caisse" ? reglages.grande.reduce((a, b) => a + b, 0) : reglages[r.id];
      i.value = v;
      i.style.setProperty("--part", `${((v - r.min) / (r.max - r.min)) * 100}%`);
      i.previousElementSibling.textContent = r.lire(v);
    });
  $(".regler-boutons", ou).oninput = (e) => {
    const id = e.target.id.slice(2), v = Number(e.target.value);
    if (id === "caisse") reglages.grande = [v * 0.3, v * 0.3, v * 0.4];
    else reglages[id] = v;
    lireReglages();
    clearTimeout(attente);
    attente = setTimeout(effet, 60);
  };
  $("#regler-remettre", ou).onclick = () => {
    Object.assign(reglages, DEPART);
    lireReglages();
    effet();
  };

  ou.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.regles) {
      moi.regles = b.dataset.regles;
      choisir();
      // On comprend en regardant : l'année repart de janvier toute seule.
      if (moi.regles !== "aujourdhui") (moi.jour = 1), lire(true);
      else lire(false), (moi.jour = 73), montrer();
    }
    if (b.dataset.rythme) (moi.rythme = b.dataset.rythme), choisir();
    if (b.dataset.horizon) (moi.horizon = b.dataset.horizon), six();
    if (b.classList.contains("an-lire")) lire(!moi.joue);
  };
  $("#an-jour", ou).oninput = (e) => {
    moi.joue = false;
    moi.jour = Number(e.target.value);
    montrer();
  };
  if (moi.jour === 1) moi.jour = 73;
  choisir();
  lireReglages();
  setTimeout(effet, 250);
  return () => {
    cancelAnimationFrame(image);
    moi.joue = false;
    tas.finir();
  };
}

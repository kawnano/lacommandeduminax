/**
 * Fouilles 3026 : on déterre un objet de notre vie sur le site, L'IA l'explique de travers mille ans plus tard, il rejoint sa vitrine.
 * Ce fichier tient le déroulé et l'interface ; la terre est dans chantier.ts, la salle dans musee.ts, les mots dans textes.ts.
 */
import { $, attendre, calme } from "../commun/kit";
import { creerPlateau } from "../commun/plateau";
import { boutonSon, dureeVoix, parler } from "../commun/son";
import type { NomExpression } from "@/lib/expressions";
import type { P3 } from "@/components/jeux/ville3d/briques";
import * as bruits from "./bruits";
import { CADRES, creerChantier, PLACES_IA, SOIR, type Format } from "./chantier";
import { creerIA } from "./ia";
import { creerMusee, NB, SALLE, type Expose } from "./musee";
import { ACCUEILS, FLATTEES, INTEGRALE, PATIENCES, REFUS, TOUS, TROP_TARD, TROUVAILLES, VERNISSAGE, VEXEES, type NomObjet } from "./textes";

declare global {
  interface Window {
    __pret?: boolean;
    __jeu?: unknown;
  }
}
window.__pret = false;

const page = $("#page");
const toile = $<HTMLCanvasElement>("#toile");
type Ecran = "creuse" | "expert" | "musee" | "finale";
let ecran: Ecran = "creuse";

// --- Ce qui se garde d'une visite à l'autre ---
const CLE = "fouilles-3026";
type Garde = { salle: Expose[]; conclu: number };
function lire(): Garde {
  try {
    const g = JSON.parse(localStorage.getItem(CLE) ?? "") as Garde;
    const salle = g.salle.filter((e, i) => TOUS.includes(e.nom) && e.v >= 0 && e.v < 4 && g.salle.findIndex((f) => f.nom === e.nom) === i);
    return { salle, conclu: Number(g.conclu) || 0 };
  } catch {
    return { salle: [], conclu: 0 };
  }
}
const garde = lire();
const ranger = () => {
  try {
    localStorage.setItem(CLE, JSON.stringify(garde));
  } catch {
    // Pas de mémoire ici : le musée dure le temps de la visite.
  }
};

const format = (): Format => (innerWidth >= innerHeight ? "large" : "haut");
const plateau = creerPlateau(toile, { hauteur: 2, cadre: { cible: [0, 0, 0], lacet: 0, pente: 1, demiL: 3, demiH: 4, fov: 0.5 }, image });
if (!plateau) {
  page.innerHTML = '<p class="geste">Il faut la 3D pour creuser ici.</p>';
  throw new Error("Pas de 3D");
}
const p = plateau;
const gl = toile.getContext("webgl2")!;
const chantier = creerChantier(p.moteur, gl);
const musee = creerMusee(p.moteur, gl);
const ia = creerIA();
p.charger("fee");
boutonSon();

const dansMusee = () => ecran === "musee" || ecran === "finale";
let vueChantier = { lacet: 0, pente: 1 };

function image(t: number, dt: number) {
  if (dansMusee()) {
    musee.pas(dt);
    const place = musee.placeIA(format());
    ia.aller(place.p, place.lacet, { incline: 0 });
    ia.pas(dt, ecran === "musee" ? centreVitrine() : null);
    p.viser({ ...musee.cadre(format()), marges: marges() }, true);
    return { ...musee.dessin(t, format()), acteurs: [...musee.acteurs(t), ia.acteur(t, format() === "haut" ? 1 : 1.06)], pieces: confettis.pas(dt), ambiance: SALLE, ombre: { centre: [0, 2, 0] as P3, rayon: 12.5 } };
  }
  const fait = chantier.pas(dt, t);
  if (ecran === "creuse") {
    if (fait === "contact") volante(TROUVAILLES[nom].contact, "surpris", "concentre");
    if (fait === "degage") void expertise();
    if (fait === "cherche") volante(`${chantier.indice()} Mon antenne me gratte.`, "pensif", "sourire");
    if (!patience && chantier.degage() > 0.42) {
      patience = true;
      volante(PATIENCES[garde.salle.length % PATIENCES.length], "sceptique", "concentre");
    }
  }
  ia.pas(dt, chantier.vers());
  const s = chantier.secousse();
  toile.style.transform = s > 0.01 ? `translate(${(Math.sin(t * 91) * s * 5).toFixed(1)}px,${(Math.cos(t * 77) * s * 6).toFixed(1)}px)` : "";
  suivreVolante();
  return { ...chantier.dessin(t, vueChantier), acteurs: [ia.acteur(t, format() === "haut" ? 1.02 : 1.15)], ambiance: SOIR, ombre: { centre: [0, 0.5, -0.5] as P3, rayon: 9.5 } };
}
const centreVitrine = () => {
  const [x, , z] = musee.ou(musee.rang(), "objet");
  return { x, z };
};

/** Les papiers dorés de l'inauguration : ils tombent du ciel de la salle, lentement. */
const confettis = (() => {
  type Papier = { x: number; y: number; z: number; e: number; a: number; b: number; c: P3; vx: number; vy: number; vz: number; va: number; vb: number; vie: number };
  let liste: Papier[] = [];
  const C: P3[] = [[0.9, 0.55, 0.1], [0.62, 0.1, 0.06], [0.95, 0.88, 0.72], [0.22, 0.4, 0.32]];
  return {
    vider: () => void (liste = []),
    lancer(n: number) {
      if (calme) return;
      for (let i = 0; i < n; i++) {
        const [a, r] = [Math.random() * 6.28, 2 + Math.random() * 8];
        liste.push({ x: Math.sin(a) * r, y: 8.5 + Math.random() * 7, z: Math.cos(a) * r, e: 0.2 + Math.random() * 0.16, a: Math.random() * 6, b: Math.random() * 6, c: C[i % 4], vx: 0, vy: -0.9 - Math.random() * 0.8, vz: 0, va: (Math.random() - 0.5) * 5, vb: 2 + Math.random() * 4, vie: 1 });
      }
    },
    pas(dt: number) {
      for (const c of liste) {
        const pose = c.y < 0.03;
        if (!pose) {
          c.y += c.vy * dt;
          c.x += Math.sin(c.a + c.b) * dt * 0.6;
          c.a += c.va * dt;
          c.b += c.vb * dt;
        } else c.vie -= dt * 0.12;
      }
      if (liste.length) liste = liste.filter((c) => c.vie > 0);
      return liste;
    },
  };
})();

// --- L'interface ---
const E = {
  geste: $(".geste"), vol: $(".vol"), etiquette: $(".etiquette"), expert: $("#expert"), cartel: $("#cartel"), finale: $("#finale"), voile: $(".voile"), versMusee: $<HTMLButtonElement>(".vers-musee"),
};
const montrer = (e: HTMLElement, oui: boolean) => void (e.hidden = !oui);
/** Chaque nouvelle scène annule la suite de la précédente. */
let fil = 0;

/** La place que l'interface prend, pour que la scène se cale dans le reste. */
let gabarit: [number, number, number, number] = [0, 0, 0, 0];
function mesurer() {
  const [L, H] = [innerWidth, innerHeight];
  const large = L >= 760 && L >= H;
  const boite = (e: Element | null) => e?.getBoundingClientRect();
  if (ecran === "creuse") gabarit = format() === "haut" ? [H < 700 ? 56 : 74, 0, 10, 0] : [H < 480 ? 6 : 24, 0, 8, 0];
  else if (ecran === "finale") {
    const b = boite($("#finale .panneau"));
    const h = boite($("#finale h2"));
    gabarit = [Math.max(60, (h?.bottom ?? 60) - (H < 480 ? 20 : 0)), 0, Math.max(0, H - (b?.top ?? H)), 0];
  } else {
    const b = boite(ecran === "expert" ? E.expert : E.cartel);
    if (large) gabarit = [0, b && b.width ? L - b.left : 0, 0, 0];
    else gabarit = [ecran === "expert" ? 118 : 44, 0, b && b.height ? H - b.top : 0, 0];
  }
}
const marges = () => gabarit;
function aller(e: Ecran) {
  ecran = e;
  page.dataset.ecran = e;
  montrer(E.expert, e === "expert");
  montrer(E.cartel, e === "musee");
  montrer(E.finale, e === "finale");
  if (e !== "creuse") montrer(E.geste, false);
  if (e !== "expert") montrer(E.etiquette, false);
  montrer(E.versMusee, e === "creuse" && garde.salle.length > 0);
  E.versMusee.querySelector("b")!.textContent = `${garde.salle.length}/${NB}`;
  if (e !== "creuse") taireVolante();
  mesurer();
}
async function voiler(faire: () => void) {
  E.voile.classList.add("la");
  await attendre(430);
  faire();
  await attendre(90);
  E.voile.classList.remove("la");
}
/** Écrit une réplique mot à mot, à l'allure de la voix. */
function ecrireMots(ou: HTMLElement, texte: string, duree: number) {
  const mots = texte.split(" ");
  const ligne = document.createElement("span");
  let lettres = 0;
  mots.forEach((mot, i) => {
    const m = document.createElement("i");
    m.className = "m";
    m.textContent = mot;
    m.style.animationDelay = `${((lettres / texte.length) * duree * 0.92).toFixed(2)}s`;
    lettres += mot.length + 1;
    ligne.append(m, i < mots.length - 1 ? " " : "");
  });
  ou.replaceChildren(ligne);
}

// La petite bulle qui flotte près de L'IA pendant qu'on creuse.
let finVolante = 0;
function volante(texte: string, tete: NomExpression, ensuite: NomExpression) {
  const d = ia.dire(texte, tete, ensuite);
  E.vol.textContent = texte;
  montrer(E.vol, true);
  finVolante = p.temps() + d + 1.7;
  suivreVolante();
}
const taireVolante = () => montrer(E.vol, false);
function suivreVolante() {
  if (E.vol.hidden) return;
  if (p.temps() > finVolante) return taireVolante();
  const [x, y, z] = ia.place();
  const h = format() === "haut" ? 1.35 : 1.5;
  const q = p.projeter([x, y + h, z]);
  const cote = format() === "haut" ? 46 : Math.min(74, innerHeight * 0.1);
  E.vol.style.maxWidth = `${Math.max(150, Math.min(270, q.x - cote - 12)).toFixed(0)}px`;
  const [l, k] = [E.vol.offsetWidth, E.vol.offsetHeight];
  E.vol.style.transform = `translate(${Math.max(12, Math.min(innerWidth - l - 12, q.x - l - cote)).toFixed(0)}px,${Math.max(62, q.y - k / 2).toFixed(0)}px)`;
}

// --- 1. On creuse ---
let nom: NomObjet = "ballon";
let patience = false;
function tirerObjet(): NomObjet {
  const reste = TOUS.filter((n) => !garde.salle.some((e) => e.nom === n));
  const force = new URLSearchParams(location.search).get("objet") as NomObjet | null;
  if (force && reste.includes(force)) return force;
  // Le premier trou commence par une valeur sûre.
  if (!garde.salle.length) return (["ballon", "sonnette", "barre"] as const)[Math.floor(Math.random() * 3)];
  return reste[Math.floor(Math.random() * reste.length)];
}
const court = () => format() === "haut" && innerHeight < 720;
function cadrerChantier(quoi: "creuse" | "expert" | "arrivee", sec = false) {
  const c = CADRES[format()][quoi];
  vueChantier = { lacet: c.lacet!, pente: c.pente! };
  // Sur un téléphone court, on recule un peu pour garder L'IA à l'écran.
  p.viser({ ...c, ...(quoi === "creuse" && court() ? { cible: [0, 0, -0.5] as P3, demiH: 4.75 } : {}), marges: marges() }, sec);
}
function placerIA(quoi: "creuse" | "expert", sec = false) {
  const f = format();
  const [x, y, z] = PLACES_IA[f][quoi];
  // Sur un écran court, elle passe devant la corde, sous le bouton du son.
  ia.aller(quoi === "creuse" && court() ? [x + 0.25, y - 0.15, z + 0.75] : [x, y, z], quoi === "expert" ? -0.32 : f === "haut" ? -0.22 : -0.5, { sec, incline: quoi === "expert" ? 0 : -0.42 });
}
async function creuser() {
  const moi = ++fil;
  nom = tirerObjet();
  const montage = () => {
    toile.setAttribute("aria-label", "Le chantier. Frotte pour creuser, ou utilise les flèches du clavier.");
    patience = false;
    aller("creuse");
    chantier.ouvrir(nom, format());
    cadrerChantier("arrivee", true);
    placerIA("creuse", true);
    bruits.ambiance("chantier");
  };
  if (dansMusee()) await voiler(montage);
  else montage();
  if (moi !== fil) return;
  cadrerChantier("creuse");
  await attendre(700);
  if (moi !== fil || ecran !== "creuse") return;
  volante(ACCUEILS[Math.min(garde.salle.length, ACCUEILS.length - 1)], "fier", "sourire");
  if (!aFrotte) montrer(E.geste, true);
}

// --- 2. L'expertise ---
const dit = $("#expert .dit");
const savant = $("#expert .savant");
const raye = $("#expert .raye");
const actions = $("#expert .actions");
const bulle = $("#expert .bulle-ia");
let repondre: ((exact: boolean) => void) | null = null;
let presse = false;
async function patienter(s: number) {
  presse = false;
  for (let t = 0; t < s && !presse; t += 0.05) await attendre(50);
}
/** Elle parle dans la grande bulle ; toucher l'écran fait venir la suite. */
async function declarer(texte: string, tete: NomExpression, ensuite: NomExpression, apres = 0.35, titre = "") {
  savant.textContent = "";
  void savant.offsetWidth;
  savant.textContent = titre;
  if (titre) {
    // Le nom savant d'abord, seul, avec aplomb.
    dit.replaceChildren();
    await patienter(ia.dire(`${titre}.`, "fier", "fier") + 0.25);
  }
  const d = ia.dire(texte, tete, ensuite);
  ecrireMots(dit, texte, d);
  await patienter(d + apres);
  dit.querySelectorAll<HTMLElement>(".m").forEach((m) => (m.style.animation = "none", (m.style.opacity = "1")));
}
async function expertise() {
  const moi = ++fil;
  const f = TROUVAILLES[nom];
  taireVolante();
  montrer(E.geste, false);
  bulle.classList.remove("tamponne");
  actions.classList.add("attend");
  dit.replaceChildren();
  savant.textContent = "";
  raye.hidden = true;
  aller("expert");
  E.expert.style.visibility = "hidden";
  ia.faire("emerveille", 3, "emerveille");
  cadrerChantier("expert");
  placerIA("expert");
  await attendre(1700);
  if (moi !== fil) return;
  E.etiquette.querySelector("b")!.textContent = f.vrai;
  E.etiquette.querySelector("span")!.textContent = f.enterre;
  montrer(E.etiquette, true);
  await attendre(900);
  E.expert.style.visibility = "";
  for (let v = 0; ; v++) {
    const { nom: titre, dit: texte, tete } = f.versions[v];
    // Ses versions d'avant restent là, rayées : on voit jusqu'où elle s'enfonce.
    raye.hidden = !v;
    raye.textContent = f.versions.slice(0, v).map((x) => x.nom).join(", ");
    $(".faux").textContent = REFUS[v];
    await declarer(texte, "concentre", tete, 0.35, titre);
    if (moi !== fil) return;
    ia.faire(tete, 99, tete);
    actions.classList.remove("attend");
    const exact = await new Promise<boolean>((r) => (repondre = r));
    repondre = null;
    actions.classList.add("attend");
    if (exact) {
      const [mot, t] = FLATTEES[(garde.salle.length + v) % FLATTEES.length];
      ia.marteau();
      bulle.classList.add("tamponne");
      await attendre(230);
      bruits.tampon();
      page.classList.remove("fache");
      await attendre(520);
      ia.dire(mot, t, t);
      flatterie(mot);
      await patienter(dureeVoix("fee", mot) + 0.7);
      return void exposer(v);
    }
    bruits.refus();
    ia.sursauter();
    page.classList.remove("fache");
    void page.offsetWidth;
    page.classList.add("fache");
    if (v === 3) {
      await declarer(TROP_TARD, "blase", "fier", 0.9);
      return void exposer(v);
    }
    const [mot, t] = VEXEES[(garde.salle.length * 3 + v) % VEXEES.length];
    await declarer(mot, t, t, 0.5);
    if (moi !== fil) return;
  }
}
/** Un mot de contentement, dans la petite bulle, pour laisser le tampon sur la grande. */
function flatterie(mot: string) {
  E.etiquette.querySelector("b")!.textContent = mot;
  E.etiquette.querySelector("span")!.textContent = "L'IA, 1 003 ans";
  E.etiquette.style.animation = "none";
  void E.etiquette.offsetWidth;
  E.etiquette.style.animation = "";
}

// --- 3. Le musée ---
const lireCartel = { fiche: $(".fiche"), date: $(".lire .date"), nom: $(".lire .nom"), texte: $(".lire .texte"), suite: $<HTMLButtonElement>("#cartel .suite"), autre: $<HTMLButtonElement>("#cartel .autre") };
let dejaDit = new Set<NomObjet>();
function cartel(texte?: string) {
  const k = musee.rang();
  const e = garde.salle[k];
  const c = lireCartel;
  if (e) {
    const v = TROUVAILLES[e.nom].versions[e.v];
    c.date.textContent = `Nº ${k + 1}, vers 2026`;
    c.nom.textContent = v.nom;
    c.texte.textContent = texte ?? v.dit;
  } else {
    c.date.textContent = `Nº ${k + 1}`;
    c.nom.textContent = "Vitrine vide";
    c.texte.textContent = "Réservée à une découverte majeure. Ou à un caillou.";
  }
  c.fiche.classList.remove("change");
  void c.fiche.offsetWidth;
  c.fiche.classList.add("change");
  mesurer();
}
/** Ce qu'on peut faire ici : une chose évidente, et parfois une autre. */
function boutons() {
  const n = garde.salle.length;
  const { suite, autre } = lireCartel;
  if (n >= NB && garde.conclu >= NB) {
    // Tout est trouvé et conclu : on réécoute, ou on remet tout en terre.
    suite.textContent = "Réécouter la fin";
    suite.dataset.fait = "conclure";
    autre.textContent = "Tout réenterrer";
    autre.dataset.fait = "vider";
    autre.hidden = false;
    return;
  }
  const aConclure = (n >= NB && garde.conclu < NB) || (n >= 6 && garde.conclu < 6);
  suite.textContent = aConclure ? "Conclure" : "Creuser encore";
  suite.dataset.fait = aConclure ? "conclure" : "creuser";
  autre.hidden = !(aConclure && n < NB) && n < 6;
  autre.textContent = aConclure ? "Creuser" : "Conclusion";
  autre.dataset.fait = aConclure ? "creuser" : "conclure";
  if (aConclure && n >= NB) autre.hidden = true;
}
function chargerSpecimens(tous = false) {
  p.charger("dore");
  const k = musee.rang();
  garde.salle.forEach((e, i) => {
    if (tous || Math.abs(i - k) <= 1 || Math.abs(i - k) === NB - 1) p.charger(TROUVAILLES[e.nom].specimen);
  });
}
async function exposer(v: number) {
  const moi = ++fil;
  garde.salle.push({ nom, v });
  ranger();
  const k = garde.salle.length - 1;
  await voiler(() => {
    chantier.emporter();
    entrerMusee(k);
    musee.arriver(k);
  });
  await attendre(2500);
  if (moi !== fil || ecran !== "musee") return;
  await plainte(k);
}
function entrerMusee(k: number) {
  toile.style.transform = "";
  toile.setAttribute("aria-label", "La salle du musée. Glisse pour passer d'une vitrine à l'autre.");
  musee.remplir(garde.salle);
  musee.finale(false);
  musee.normal();
  confettis.vider();
  musee.poserA(k);
  chargerSpecimens();
  bruits.ambiance("musee");
  ia.faire("fier", 1, "fier");
  aller("musee");
  cartel();
  boutons();
  mesurer();
  const place = musee.placeIA(format());
  ia.aller(place.p, place.lacet, { sec: true });
}
/** Le spécimen d'époque proteste ; L'IA traduit. */
async function plainte(k: number) {
  const e = garde.salle[k];
  if (!e) return;
  const moi = ++fil;
  dejaDit.add(e.nom);
  const f = TROUVAILLES[e.nom];
  const d = dureeVoix(f.specimen, f.proteste);
  parler(f.specimen, f.proteste, 1.2);
  musee.protester(k, d);
  ia.faire("suspicieux", d, "suspicieux");
  await patienter(d + 0.25);
  if (moi !== fil || ecran !== "musee" || musee.rang() !== k) return;
  cartel(f.plainte);
  await patienter(ia.dire(f.plainte, "blase", "fier") + 2.6);
  if (moi !== fil || ecran !== "musee" || musee.rang() !== k) return;
  cartel();
}
/** On touche l'objet : elle réexplique, puis ajoute n'importe quoi. */
let redit = 0;
async function reecouter() {
  const k = musee.rang();
  const e = garde.salle[k];
  const moi = ++fil;
  if (!e) return void ia.dire("Le vide. Très belle pièce.", "blase", "fier");
  const f = TROUVAILLES[e.nom];
  const v = f.versions[e.v];
  const texte = redit++ % 2 ? f.encore : v.dit;
  cartel(texte);
  await patienter(ia.dire(texte, "concentre", v.tete) + 2.2);
  if (moi === fil && ecran === "musee") cartel();
}
function changer(d: number) {
  if (ecran !== "musee") return;
  fil++;
  redit = 0;
  musee.tourner(d);
  arrivee();
}
function arrivee() {
  chargerSpecimens();
  ia.taire();
  cartel();
  const k = musee.rang();
  const e = garde.salle[k];
  if (!e) return;
  const moi = fil;
  if (!dejaDit.has(e.nom)) void attendre(900).then(() => {
    if (moi === fil && ecran === "musee") void plainte(k);
  });
}

// --- 4. La conclusion ---
const finale = { titre: $("#finale h2 b"), sous: $("#finale h2 span"), dit: $("#finale .dit"), actions: $("#finale .actions"), suite: $<HTMLButtonElement>("#finale .suite"), autre: $<HTMLButtonElement>("#finale .autre") };
async function conclure() {
  const moi = ++fil;
  const tout = garde.salle.length >= NB;
  const c = tout ? INTEGRALE : VERNISSAGE;
  garde.conclu = tout ? NB : 6;
  ranger();
  chargerSpecimens(true);
  finale.titre.textContent = c.titre;
  finale.sous.textContent = c.sous;
  finale.suite.textContent = tout ? "Revoir la salle" : "Creuser encore";
  finale.suite.dataset.fait = tout ? "salle" : "creuser";
  finale.autre.textContent = tout ? "Tout réenterrer" : "Revoir la salle";
  finale.autre.dataset.fait = tout ? "vider" : "salle";
  finale.actions.classList.add("attend");
  finale.dit.replaceChildren();
  aller("finale");
  musee.finale(true);
  bruits.sacre();
  confettis.lancer(130);
  await attendre(1500);
  const nombre = ["Six", "Sept", "Huit", "Neuf", "Dix"][garde.salle.length - 6] ?? "Six";
  for (const { texte: modele, tete } of c.dit) {
    if (moi !== fil) return;
    const texte = modele.replace("{nombre}", nombre);
    const d = ia.dire(texte, tete);
    ecrireMots(finale.dit, texte, d);
    await patienter(d + 1.1);
  }
  if (moi !== fil) return;
  musee.saluer();
  confettis.lancer(130);
  bruits.sacre();
  finale.actions.classList.remove("attend");
}

/** Tout remettre en terre : on demande deux fois. */
function reenterrer(b: HTMLButtonElement) {
  if (b.dataset.sur !== "oui") {
    b.dataset.sur = "oui";
    b.textContent = "Vraiment tout ?";
    ia.dire("Mille ans de travail !", "choque", "inquiet");
    return;
  }
  delete b.dataset.sur;
  garde.salle = [];
  garde.conclu = 0;
  dejaDit = new Set();
  ranger();
  void creuser();
}
function faire(b: HTMLButtonElement) {
  const quoi = b.dataset.fait;
  if (quoi !== "vider") delete b.dataset.sur;
  if (quoi === "creuser") void creuser();
  if (quoi === "conclure") void conclure();
  if (quoi === "vider") reenterrer(b);
  if (quoi === "salle") {
    fil++;
    musee.finale(false);
    musee.normal();
    aller("musee");
    boutons();
    cartel();
    ia.faire("fier", 1, "fier");
  }
}

// --- Les gestes ---
let aFrotte = false;
let doigt: { id: number; x: number; y: number; t: number; dernierX: number; elan: number; loin: number } | null = null;
toile.addEventListener("pointerdown", (e) => {
  presse = true;
  if (doigt) return;
  doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), dernierX: e.clientX, elan: 0, loin: 0 };
  try {
    toile.setPointerCapture(e.pointerId);
  } catch {
    // Un geste simulé n'a pas de doigt à suivre.
  }
  if (ecran === "creuse") {
    chantier.frotter(e.clientX, e.clientY, true);
    if (!aFrotte) {
      aFrotte = true;
      window.setTimeout(() => montrer(E.geste, false), 600);
    }
  }
});
toile.addEventListener("pointermove", (e) => {
  if (ecran === "creuse" && !doigt && e.pointerType === "mouse") return chantier.survoler(e.clientX, e.clientY);
  if (!doigt || e.pointerId !== doigt.id) return;
  if (ecran === "creuse") chantier.frotter(e.clientX, e.clientY);
  if (ecran === "musee") {
    doigt.loin = Math.max(doigt.loin, Math.abs(e.clientX - doigt.x));
    doigt.elan = doigt.elan * 0.7 + (e.clientX - doigt.dernierX) * 0.3;
    doigt.dernierX = e.clientX;
    if (doigt.loin > 8) musee.tirer((e.clientX - doigt.x) / Math.min(420, innerWidth * 0.8));
  }
});
const lever = (e: PointerEvent) => {
  if (!doigt || e.pointerId !== doigt.id) return;
  const d = doigt;
  doigt = null;
  if (ecran === "creuse") chantier.lacher();
  if (ecran !== "musee") return;
  if (d.loin > 8) {
    const avant = lireCartel.date.textContent;
    musee.lacher(d.elan * 0.06);
    bruits.tourner();
    if (`Nº ${musee.rang() + 1}` !== avant?.split(",")[0]) {
      fil++;
      redit = 0;
      arrivee();
    }
    return;
  }
  // Un simple toucher : le spécimen, une vitrine voisine, ou l'objet.
  const k = musee.rang();
  const loin = (q: { x: number; y: number }) => Math.hypot(q.x - e.clientX, q.y - e.clientY);
  const s = p.projeter(musee.ou(k, "specimen"));
  const o = p.projeter(musee.ou(k, "objet"));
  if (garde.salle[k] && loin(s) < loin(o)) void plainte(k);
  else if (loin(o) < innerHeight * 0.24) void reecouter();
};
toile.addEventListener("pointerup", lever);
toile.addEventListener("pointercancel", lever);
bulle.addEventListener("pointerdown", () => (presse = true));
$("#finale .bulle-ia").addEventListener("pointerdown", () => (presse = true));

$(".exact").addEventListener("click", () => repondre?.(true));
$(".faux").addEventListener("click", () => repondre?.(false));
$(".avant").addEventListener("click", () => changer(-1));
$(".apres").addEventListener("click", () => changer(1));
$(".lire").addEventListener("click", () => void reecouter());
for (const b of [lireCartel.suite, lireCartel.autre, finale.suite, finale.autre]) b.addEventListener("click", () => faire(b));
E.versMusee.addEventListener("click", () => {
  fil++;
  void voiler(() => entrerMusee(garde.salle.length - 1));
});
addEventListener("keydown", (e) => {
  const pas: Record<string, [number, number]> = { ArrowLeft: [-0.45, 0], ArrowRight: [0.45, 0], ArrowUp: [0, -0.45], ArrowDown: [0, 0.45] };
  const d = pas[e.key];
  if (!d) return;
  if (ecran === "creuse") {
    e.preventDefault();
    chantier.pousser(...d);
    montrer(E.geste, false);
  }
  if (ecran === "musee" && d[0] && !e.repeat) changer(Math.sign(d[0]));
});
addEventListener("keyup", (e) => e.key.startsWith("Arrow") && ecran === "creuse" && chantier.lacher());

let formatVu = format();
addEventListener("resize", () => {
  mesurer();
  const f = format();
  if (ecran === "creuse") {
    // Le carré de terre change de forme : on repart du même objet.
    if (f !== formatVu) {
      chantier.ouvrir(nom, f);
      placerIA("creuse", true);
    }
    cadrerChantier("creuse", true);
  }
  if (ecran === "expert") {
    chantier.reglerFormat(f);
    cadrerChantier("expert");
    placerIA("expert");
  }
  formatVu = f;
});

/** Pour les essais : frotte en zigzag entre deux points de l'écran, sans attendre le dessin. */
function frotterVite(x0: number, y0: number, x1: number, y1: number, passages = 8) {
  chantier.frotter(x0, y0, true);
  for (let i = 0; i <= passages; i++)
    for (let k = 0; k < 14 && ecran === "creuse"; k++) {
      const u = i % 2 ? 1 - k / 13 : k / 13;
      chantier.frotter(x0 + (x1 - x0) * u, y0 + ((y1 - y0) * (i + k / 14)) / (passages + 1));
      image(p.temps(), 1 / 60);
    }
  chantier.lacher();
  return chantier.degage();
}
/** Pour les essais : fait passer `s` secondes sans dessiner, en laissant les répliques s'enchaîner. */
async function passer(s: number) {
  const { rendre } = p.moteur;
  p.moteur.rendre = () => {};
  for (let t = 0; t < s; t += 1 / 30) {
    window.__avance?.(1 / 30);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  }
  p.moteur.rendre = rendre;
  window.__avance?.(1 / 30);
}
/** Pour les essais : remplit la salle de `n` objets et y entre. */
function salle(n: number) {
  garde.salle = TOUS.slice(0, n).map((o, i) => ({ nom: o, v: i % 4 }));
  entrerMusee(0);
}
/** Pour les essais : cet objet-là, dans un trou neuf. */
const enterrer = (n: NomObjet) => ((nom = n), chantier.ouvrir(n, format()));
window.__jeu = { salle, enterrer, chantier, musee, garde, ia, frotterVite, passer, image: (dt: number) => void image(p.temps(), dt), etat: () => ({ ecran, nom, degage: chantier.degage(), salle: garde.salle, conclu: garde.conclu }) };
if (garde.salle.length < NB) void creuser();
else entrerMusee(0);
p.lancer();
const attente = window.setInterval(() => {
  if (!p.prete("fee")) return;
  window.clearInterval(attente);
  window.__pret = true;
}, 60);

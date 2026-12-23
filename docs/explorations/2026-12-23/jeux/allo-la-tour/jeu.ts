/** Allô la tour : l'accueil, le tableau de bord du pilote, le carnet de la tour, la note des passagers. */
import { SURNOMS } from "@/lib/bande";
import { annoncer, boutonsSon, el, garder, q, rond, tete } from "../socle/page";
import { preparerSon } from "../socle/sons";
import { CALME, ESSAI, monter } from "../socle/toile";
import { creerCarnet, OBJET_DIT, objet, TEMOIN_DIT, temoin } from "./carnet";
import { BLANCHE, creerPartie, creerVol, FRAYEURS_MAX, LENT_A_DEUX, NUITS, noteDe, OBJETS, pas as avancer, PISTE, pousser, tirer, utiliser, volSuivant, type Cap, type Evenement, type Humeur, type Objet, type Partie } from "./regles";
import { creerScene, PILOTE, type Scene } from "./scene";
import { bruit, musique } from "./sons";

type Mode = "seul" | "deux";
const choix = garder<{ nuit: number; mode: Mode }>("tour.choix", { nuit: 1, mode: "seul" });
const records = garder<Record<string, number>>("tour.records", {});
const vus = garder<{ carnet?: boolean; manche?: boolean; balise?: boolean; passager?: boolean; panne?: boolean }>("tour.vus", {});
let { nuit, mode } = choix.lire();
let ecran: "accueil" | "code" | "tour" | "jeu" | "fin" = "accueil";
let partie: Partie | null = null;
let scene: Scene | null = null;
let carnet: ReturnType<typeof creerCarnet> | null = null;
let numero = 100;
let apres = 0;
const page = q(".jeu");
const tirage = () => Math.floor(Math.random() * 100);

/** Ce que dit un passager : assez pour qu'on devine son humeur, jamais ce qu'il lui faut. */
const DIT: Record<Humeur, readonly string[]> = {
  rage: ["C'est un scandale !", "Remboursez-moi !", "Ça suffit, maintenant !"],
  baille: ["C'est encore long ?", "Je ferme juste un œil.", "Réveillez-moi en bas."],
  larmes: ["Je veux rentrer.", "J'ai rien demandé, moi.", "Personne ne m'écoute."],
  peur: ["On va tomber !", "C'était quoi, ce bruit ?", "L'aile a bougé, non ?"],
};

// — La page —
preparerSon();
const plaque = el("div", { class: "plaque" });
const sortir = rond("sortir", "Quitter", () => accueillir());
const haut = el("div", { class: "haut" }, sortir, plaque, el("div", { class: "groupe" }, ...boutonsSon()));
const bulle = el("div", { class: "bulle", hidden: true, role: "status" });
const conseil = el("p", { class: "conseil", hidden: true, role: "status" });
const cible = el("div", { class: "arrondi", hidden: true, "aria-hidden": "true" }, el("i"), el("b"));
const accueil = el("section", { class: "panneau accueil" });
const fin = el("section", { class: "panneau fin", hidden: true });
const livre = el("div", { class: "livre", hidden: true });

// — Le tableau de bord —
const boule = el("i", { class: "boule" });
const manche = el("div", { class: "manche", role: "group", "aria-label": "Manche" }, ...(["haut", "gauche", "droite", "bas"] as const).map((c) => el("span", { class: `vers ${c}` })), boule);
const voyant = el("div", { class: "voyant" });
const boutonCarnet = el("button", { class: "ouvrir", type: "button", click: () => ouvrirCarnet() }, "Carnet");
const boutons = OBJETS.map((o) => el("button", { type: "button", "aria-label": OBJET_DIT[o], click: () => servir(o) }, objet(o)));
const bord = el("div", { class: "bord", hidden: true }, el("div", { class: "rang" }, voyant, boutonCarnet), manche, el("div", { class: "objets" }, ...boutons));
page.append(cible, bulle, livre, conseil, bord, haut, accueil, fin);

// — L'accueil —
const titre = () => el("h1", { class: "titre-jeu" }, el("span", {}, "Allô"), el("span", {}, "la tour"));
const pastille = (texte: string, ici: boolean, click: () => void) => el("button", { class: `pastille ${ici ? "ici" : ""}`, type: "button", "aria-pressed": String(ici), click }, texte);
function dessinerAccueil() {
  choix.ecrire({ nuit, mode });
  const r = records.lire();
  const nuits = Array.from({ length: BLANCHE }, (_, i) => i + 1).map((n) => {
    const meilleur = r[n];
    return el(
      "button",
      {
        class: `nuit ${n === nuit ? "ici" : ""}`,
        type: "button",
        "aria-pressed": String(n === nuit),
        "aria-label": n === BLANCHE ? "Nuit blanche, sans fin" : `Nuit ${n}`,
        click: () => {
          nuit = n;
          bruit("touche");
          dessinerAccueil();
        },
      },
      el("b", {}, n === BLANCHE ? "∞" : String(n)),
      el("small", {}, meilleur === undefined ? "" : n === BLANCHE ? String(meilleur) : `${meilleur}/20`),
    );
  });
  const changer = (m: Mode) => () => {
    mode = m;
    bruit("touche");
    dessinerAccueil();
  };
  accueil.replaceChildren(
    titre(),
    el(
      "div",
      { class: "reglages" },
      el("div", { class: "nuits", role: "group", "aria-label": "Nuit" }, ...nuits),
      el("div", { class: "modes", role: "group", "aria-label": "Joueurs" }, pastille("Seul", mode === "seul", changer("seul")), pastille("À deux", mode === "deux", changer("deux"))),
      mode === "seul"
        ? el("button", { class: "bouton", type: "button", click: () => lancer(nuit * 100 + tirage()) }, "Décoller")
        : el("div", { class: "roles" }, el("button", { class: "bouton", type: "button", click: () => montrerNumero() }, "Je pilote"), el("button", { class: "bouton second", type: "button", click: () => demanderNumero() }, "Je suis la tour")),
    ),
  );
}
const chiffres = (n: number) => el("p", { class: "numero" }, ...String(n).split("").map((c) => el("b", {}, c)));
/** À deux : le pilote dit son numéro de vol, la tour le tape, et les deux écrans ont le même vol. */
function montrerNumero(n = nuit * 100 + tirage()) {
  numero = n;
  nuit = Math.floor(n / 100);
  montrerEcran("code");
  accueil.replaceChildren(titre(), el("div", { class: "reglages" }, el("p", { class: "dis" }, "Dis ton numéro de vol à la tour"), chiffres(numero), el("button", { class: "bouton", type: "button", click: () => lancer(numero) }, "Décoller")));
}
function demanderNumero() {
  montrerEcran("code");
  const v = [nuit, 0, 0];
  const roues = v.map((_, i) => {
    const b = el("b", {}, String(v[i]));
    const tourner = (d: number) => () => {
      const [bas, n] = i ? [0, 10] : [1, BLANCHE];
      v[i] = ((v[i] - bas + d + n) % n) + bas;
      b.textContent = String(v[i]);
      bruit("touche");
    };
    return el("div", { class: "roue" }, el("button", { type: "button", "aria-label": "Plus", click: tourner(1) }, el("i", { class: "chevron" })), b, el("button", { type: "button", "aria-label": "Moins", click: tourner(-1) }, el("i", { class: "chevron descend" })));
  });
  accueil.replaceChildren(titre(), el("div", { class: "reglages" }, el("p", { class: "dis" }, "Le numéro de vol de ton pilote"), el("div", { class: "roues" }, ...roues), el("button", { class: "bouton", type: "button", click: () => ouvrirTour(v[0] * 100 + v[1] * 10 + v[2]) }, "Ouvrir le carnet")));
}
const nomNuit = (n: number) => (n === BLANCHE ? "Nuit blanche" : `Nuit ${n}`);
/** Les vols qui peuvent suivre : le pilote et la tour lisent les deux mêmes boutons, il suffit de toucher le même. */
const suites = (n: number, aller: (n: number) => void) => {
  const ici = Math.floor(n / 100);
  return [ici, ...(ici < BLANCHE ? [ici + 1] : [])].map((k, i) => {
    const vol = volSuivant(n, k);
    return el("button", { class: `bouton suite ${i ? "" : "second"}`, type: "button", click: () => aller(vol) }, nomNuit(k), el("small", {}, `Vol ${vol}`));
  });
};
function ouvrirTour(n: number) {
  nuit = Math.floor(n / 100);
  montrerEcran("tour");
  bruit("annonce");
  carnet = creerCarnet(creerVol(n).carnet, () => bruit("page"));
  plaque.replaceChildren(el("b", {}, `Vol ${n}`));
  const pied = el("div", { class: "pied" });
  const fermer = () => pied.replaceChildren(el("button", { class: "bouton second", type: "button", click: () => (bruit("touche"), pied.replaceChildren(...suites(n, ouvrirTour))) }, "Vol terminé"));
  fermer();
  livre.replaceChildren(carnet.page, pied);
  livre.hidden = false;
}

function montrerEcran(e: typeof ecran) {
  ecran = e;
  page.dataset.ecran = e;
  accueil.hidden = e !== "accueil" && e !== "code";
  fin.hidden = e !== "fin";
  bord.hidden = e !== "jeu";
  livre.hidden = true;
  page.classList.remove("lit");
  livre.classList.remove("plein");
  if (e === "tour") livre.classList.add("plein");
  if (e !== "jeu") bulle.hidden = cible.hidden = conseil.hidden = true;
  marger();
}
function accueillir() {
  document.querySelector(".annonce")?.remove();
  partie = null;
  montrerEcran("accueil");
  scene?.accueil();
  dessinerAccueil();
}
function marger() {
  const l = page.clientWidth;
  const h = page.clientHeight;
  const debout = h > l;
  if (ecran === "jeu") page.style.setProperty("--hbord", `${bord.offsetHeight}px`);
  const p = accueil.hidden ? fin : accueil;
  const carte = p.querySelector<HTMLElement>(".reglages");
  if (ecran === "jeu") scene?.marger([debout ? 74 : 10, 0, bord.offsetHeight, 0]);
  else if (debout) scene?.marger([h * 0.24, 0, (carte?.offsetHeight ?? 260) + 12, 0]);
  else scene?.marger([h * 0.08, l * 0.42, h * 0.08, 0]);
}
new ResizeObserver(marger).observe(page);

// — Le vol —
function lancer(n: number) {
  if (!scene) return;
  numero = n;
  const vol = creerVol(n);
  void scene.charger(vol.passagers).then(() => {
    partie = creerPartie(vol, mode === "deux");
    apres = 0;
    montrerEcran("jeu");
    scene!.commencer(partie);
    boutonCarnet.hidden = mode === "deux";
    bord.classList.toggle("deux", mode === "deux");
    carnet = mode === "seul" ? creerCarnet(vol.carnet, () => bruit("page")) : null;
    if (carnet) livre.replaceChildren(carnet.page);
    dessinerBord();
    ecrire();
    bruit("annonce");
    annoncer(vol.nuit === BLANCHE ? "Nuit blanche" : `Nuit ${vol.nuit}`, `Vol ${n}`, 1500);
  });
}
function ouvrirCarnet(oui = livre.hidden) {
  if (!carnet || ecran !== "jeu" || !partie || partie.fin || livre.hidden === !oui) return;
  livre.hidden = !oui;
  page.classList.toggle("lit", oui);
  boutonCarnet.setAttribute("aria-expanded", String(oui));
  bruit("page");
  conseiller();
  if (oui && !vus.lire().carnet) vus.ecrire({ ...vus.lire(), carnet: true });
}
function ecrire() {
  if (!partie) return;
  const p = partie;
  plaque.replaceChildren(
    el("span", { class: "etapes", "aria-label": `${p.faites} étapes passées` }, ...(p.vol.nuit === BLANCHE ? [el("b", {}, String(p.faites))] : p.vol.etapes.map((_, i) => el("i", { class: i < p.faites ? "fait" : "" })))),
    el("span", { class: "frayeurs", role: "status", "aria-label": `${p.frayeurs} frayeurs sur ${FRAYEURS_MAX}` }, ...Array.from({ length: FRAYEURS_MAX }, (_, i) => el("i", { class: i < p.frayeurs ? "prise" : "" }))),
  );
}
let capVu = "";
/** Le voyant et le manche suivent la partie. */
function dessinerBord() {
  if (!partie) return;
  const p = partie;
  const panne = p.encours.find((c) => c.e.quoi === "panne")?.e;
  const cle = `${p.cap}/${panne?.quoi === "panne" ? panne.temoin : ""}/${p.phase}`;
  if (cle === capVu) return;
  capVu = cle;
  boule.dataset.cap = p.phase === "vol" ? (p.cap ?? "") : "";
  manche.classList.toggle("couche", p.phase !== "vol");
  if (panne?.quoi === "panne") voyant.replaceChildren(temoin(panne.temoin));
  else voyant.replaceChildren();
  voyant.classList.toggle("allume", !!panne);
  voyant.setAttribute("aria-label", panne?.quoi === "panne" ? `Voyant : ${TEMOIN_DIT[panne.temoin]}` : "Voyant éteint");
  for (const b of boutons) b.toggleAttribute("disabled", p.phase !== "vol");
}
function servir(o: Objet) {
  if (!partie || partie.fin) return;
  const b = boutons[OBJETS.indexOf(o)];
  b.classList.remove("presse");
  void b.offsetWidth;
  b.classList.add("presse");
  bruit(o === "klaxon" ? "klaxon" : "touche");
  utiliser(partie, o);
}
function diriger(c: Cap | null) {
  if (!partie || partie.fin) return;
  if (partie.phase === "arrondi") return tirer(partie);
  if (partie.phase === "piste" && c !== "gauche" && c !== "droite") return;
  if (c && c !== partie.cap) bruit("manche");
  pousser(partie, c);
  if (c && !vus.lire().manche) vus.ecrire({ ...vus.lire(), manche: true });
}

// Le manche : on le tire, ou on touche un bord.
let prise: { id: number; cap: Cap | null } | null = null;
function capDe(e: PointerEvent): Cap | null {
  const r = manche.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  if (Math.hypot(x, y) < 0.16) return null;
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? "gauche" : "droite") : y < 0 ? "haut" : "bas";
}
manche.addEventListener("pointerdown", (e) => {
  if (e.isTrusted) manche.setPointerCapture(e.pointerId);
  prise = { id: e.pointerId, cap: capDe(e) };
  diriger(prise.cap);
});
manche.addEventListener("pointermove", (e) => {
  if (!prise || prise.id !== e.pointerId) return;
  const c = capDe(e);
  if (!c || c === prise.cap) return;
  prise.cap = c;
  diriger(c);
});
for (const n of ["pointerup", "pointercancel"] as const) manche.addEventListener(n, () => (prise = null));
page.addEventListener("pointerdown", (e) => {
  if (ecran !== "jeu" || !partie || (e.target as Element).closest("button,.livre,.manche")) return;
  if (partie.phase === "arrondi") tirer(partie);
});
addEventListener("keydown", (e) => {
  if (ecran !== "jeu" || !partie || e.repeat) return;
  const cap = ({ ArrowLeft: "gauche", ArrowRight: "droite", ArrowUp: "haut", ArrowDown: "bas" } as const)[e.key as "ArrowUp"];
  if (e.key === "Escape") return livre.hidden ? accueillir() : ouvrirCarnet(false);
  if (cap || (partie.phase === "arrondi" && e.key === " ")) {
    e.preventDefault();
    return diriger(cap ?? "haut");
  }
  if (e.key.toLowerCase() === "c") return ouvrirCarnet();
  const o = OBJETS[Number(e.key) - 1];
  if (o) servir(o);
});

const PEUR = { cap: "Mauvais cap", objet: "Pas ça", "trop tard": "Trop tard", piste: "Pas la bonne" } as const;
function entendre(ev: Evenement) {
  scene!.evenement(ev);
  if (ev.quoi === "etape") bruit(ev.e.quoi);
  else if (ev.quoi === "bon") {
    bruit("bon");
    if (mode === "deux") vus.ecrire({ ...vus.lire(), [ev.e.quoi]: true });
  } else if (ev.quoi === "frayeur") {
    bruit("frayeur");
    annoncer(PEUR[ev.pourquoi], "", 900);
    if (!CALME) navigator.vibrate?.(120);
  } else if (ev.quoi === "piste") {
    ouvrirCarnet(false);
    annoncer("La piste", "", 1100);
    bruit("annonce");
  } else if (ev.quoi === "tire") {
    ouvrirCarnet(false);
    bruit("tire");
  } else if (ev.quoi === "pose") bruit(ev.pose === "plume" || ev.pose === "correct" ? "pose" : "patates");
  ecrire();
}
const A_DIRE = { balise: "Décris l'enseigne à la tour", passager: "Dis qui parle, et son humeur", panne: "Dis la fumée et le voyant" } as const;
function conseiller() {
  const p = partie!;
  const v = vus.lire();
  const c = p.encours[0];
  const b = c?.e;
  let texte = "";
  if (p.phase === "arrondi") texte = "Touche quand le cercle est plein";
  else if (p.phase === "piste") texte = mode === "deux" ? "Quelle couleur ? Demande à la tour" : "";
  else if (!b || !livre.hidden) texte = "";
  else if (mode === "seul" && !v.carnet) texte = "Regarde dans le carnet";
  else if (mode === "deux" && !v[b.quoi] && c.t < 7) texte = A_DIRE[b.quoi];
  else if (b.quoi === "balise" && !v.manche && !p.cap) texte = "Pousse le manche";
  if (conseil.textContent !== texte) conseil.textContent = texte;
  conseil.hidden = !texte;
  boutonCarnet.classList.toggle("appelle", !!b && mode === "seul" && !v.carnet);
}

function terminer() {
  document.querySelector(".annonce")?.remove();
  const p = partie!;
  const blanche = p.vol.nuit === BLANCHE;
  const foin = p.fin === "foin";
  const score = blanche ? p.faites : noteDe(p);
  const r = records.lire();
  const avant = r[p.vol.nuit];
  const neuf = (!foin || blanche) && (avant === undefined || score > avant);
  if (neuf) records.ecrire({ ...r, [p.vol.nuit]: score });
  const mot = foin ? "Dans le foin" : p.pose === "ailleurs" ? "À côté de la piste" : p.pose === "plume" ? "Une plume" : p.pose === "correct" ? "Bien posé" : "Quel choc";
  // Chacun donne sa note ; la moyenne fait celle du vol.
  const ecarts = [1, -2, 1].map((d, i) => Math.max(0, Math.min(20, score + (score > 18 || score < 2 ? 0 : d * (((p.vol.numero + i) % 2) + 1)))));
  const suivante = !foin && p.vol.nuit < NUITS;
  const encore = () => lancer(p.vol.nuit * 100 + tirage());
  const monter = () => {
    nuit = p.vol.nuit + 1;
    choix.ecrire({ nuit, mode });
    lancer(nuit * 100 + tirage());
  };
  const repartir = (n: number) => {
    scene?.accueil();
    montrerNumero(n);
  };
  const actions =
    mode === "deux"
      ? suites(p.vol.numero, repartir)
      : [
          el("button", { class: "bouton second", type: "button", click: suivante ? encore : () => accueillir() }, suivante ? "Rejouer" : "Accueil"),
          el("button", { class: "bouton", type: "button", click: suivante ? monter : encore }, suivante ? nomNuit(p.vol.nuit + 1) : "Rejouer"),
        ];
  fin.replaceChildren(
    el("h2", { class: "titre-jeu" }, mot),
    el(
      "div",
      { class: "reglages" },
      el("p", { class: "note" }, el("b", {}, String(foin && !blanche ? 0 : score)), blanche ? `étape${score > 1 ? "s" : ""}` : "/20", neuf && avant !== undefined ? el("em", {}, "Record") : null),
      blanche ? null : el("ul", { class: "avis" }, ...p.vol.passagers.map((id, i) => el("li", { "aria-label": SURNOMS[id] }, tete(id), el("b", {}, String(foin ? 0 : ecarts[i]))))),
      el("div", { class: "roles" }, ...actions),
    ),
  );
  montrerEcran("fin");
}

function pas(dt: number) {
  scene!.pas(dt);
  if (!partie || ecran !== "jeu") return;
  if (!partie.fin) for (const ev of avancer(partie, dt)) entendre(ev);
  dessinerBord();
  conseiller();
  // La bulle de celui qui demande
  const demande = partie.encours.find((c) => c.e.quoi === "passager");
  if (demande?.e.quoi === "passager" && !partie.fin) {
    const o = scene!.ou(demande.e.qui);
    const texte = DIT[demande.e.humeur][(partie.vol.numero + partie.vol.passagers[demande.e.qui].length + demande.e.qui) % 3];
    if (bulle.textContent !== texte) bulle.textContent = texte;
    bulle.hidden = false;
    const l = bulle.offsetWidth / 2 + 10;
    const x = Math.max(l, Math.min(page.clientWidth - l, o.x));
    bulle.style.translate = `calc(${x}px - 50%) calc(${Math.max(130, o.y)}px - 100%)`;
    bulle.style.setProperty("--p", `${o.x - x}px`);
  } else bulle.hidden = true;
  const arrondi = partie.phase === "arrondi" && !partie.fin;
  cible.hidden = !arrondi;
  if (arrondi) cible.style.setProperty("--u", String(Math.max(0, (PISTE.arrondi - partie.tPhase) / PISTE.arrondi)));
  if (!partie.fin) return;
  if (!apres) {
    livre.hidden = true;
    if (partie.fin === "foin") bruit("foin");
    if (partie.pose === "ailleurs" && partie.fin === "pose") bruit("patates");
  }
  const avant = apres;
  apres += dt;
  if (avant < 0.9 && apres >= 0.9) scene!.finir(partie.fin === "foin");
  if (apres > 2.4) terminer();
}

const monte = monter(page, (moteur, taille) => {
  scene = creerScene(moteur, taille);
  return { pas, dessiner: () => scene!.dessiner() };
});
if (!monte) {
  accueil.replaceChildren(titre(), el("p", { class: "conseil" }, "Cet appareil n'affiche pas la 3D."));
} else {
  accueillir();
  musique();
  void scene!.charger([PILOTE, "ours", "gorille", "chat"]);
  if (ESSAI)
    Object.assign(window.__jeu!, {
      lancer: (n: number, m: Mode = "seul") => {
        mode = m;
        lancer(n);
      },
      partie: () => partie,
      ecran: () => ecran,
      servir,
      diriger,
      carnet: (n: number) => {
        carnet?.aller(n);
        ouvrirCarnet(true);
      },
      fermer: () => ouvrirCarnet(false),
      LENT_A_DEUX,
    });
}

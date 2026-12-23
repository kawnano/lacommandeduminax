/** La page de « La série » : l'accueil et ses affiches, l'épisode qui se joue, la table du scénariste, la copie d'un épisode. */
import { $, calme } from "../commun/kit";
import { boutonSon } from "../commun/son";
import { auHasard, brouillon, COMEDIENS, DECORS, enTexte, EPISODES, insecable, JEUX, lireTexte, MAX_CASES, nomDe, type Case, type Decor, type Episode, type Jeu, type Public } from "./episode";
import { placer } from "./comediens";
import { entrees } from "./monteur";
import * as son from "./sons";
import { creerStudio, type Studio } from "./studio";
import { creerTournage } from "./tournage";

declare global {
  interface Window {
    __pret?: boolean;
    __serie?: unknown;
  }
}
window.__pret = false;

const page = $(".page");
const studio = creerStudio($<HTMLCanvasElement>("#toile")) as Studio;
if (!studio) page.textContent = "Cet appareil n'affiche pas la 3D.";
boutonSon();

type Ecran = "accueil" | "lecture" | "fin" | "table";
let ecran: Ecran = "accueil";
let choisi = 0;
let enCours: Episode = EPISODES[0];
let sien = false;
let projet: Episode = brouillon();
try {
  const garde = localStorage.getItem("la-serie");
  if (garde) projet = lireTexte(garde) ?? projet;
} catch {
  // Un cadre fermé n'a pas de mémoire : le brouillon vit le temps de la visite.
}
const garder = () => {
  try {
    localStorage.setItem("la-serie", enTexte(projet));
  } catch {
    // Même chose.
  }
};

/* ---------- Des photos, une par image, pour ne rien faire sauter ---------- */
const labo: { cle: string; faire: () => void }[] = [];
const developper = (cle: string, faire: () => void) => {
  const deja = labo.findIndex((x) => x.cle === cle);
  if (deja >= 0) labo.splice(deja, 1);
  labo.push({ cle, faire });
};
/** Une réplique, en photo : celui qui parle, sa tête, son décor. */
function photoCase(toile: HTMLCanvasElement, e: Episode, i: number) {
  const c = e.cases[i];
  if (!c) return;
  const { presents, entrent } = entrees(e.cases);
  const p = placer(e.decor, presents, entrent).get(c.qui)!;
  const y = p.assis ? studio.assise() : 0;
  studio.photo(toile, { decor: e.decor, vue: { cible: [p.x, y + studio.hauteurTete(c.qui) - 0.05, p.z], lacet: 0.22, pente: 0.04, demiL: 1.18, demiH: 0.885 }, acteurs: [{ qui: c.qui, humeur: JEUX[c.jeu].visage, pose: { x: p.x, y, z: p.z, lacet: p.lacet * 0.4 + 0.1, jA: p.assis ? -1.45 : 0, jB: p.assis ? -1.45 : 0 } }] });
}
function photoAffiche(toile: HTMLCanvasElement, e: Episode) {
  const { presents, entrent } = entrees(e.cases);
  const places = placer(e.decor, presents, entrent);
  const vedette = [...presents, ...entrent].slice(0, 4);
  // L'affiche serre tout le monde : les assis, et le retardataire debout derrière l'épaule
  studio.photo(toile, {
    decor: e.decor,
    vue: { cible: [0, 1.62, -0.6], lacet: 0, pente: 0.05, demiL: 1.86, demiH: 2.48 },
    acteurs: vedette.map((qui) => {
      const c = e.cases.find((x) => x.qui === qui && x.public) ?? e.cases.find((x) => x.qui === qui)!;
      const p = places.get(qui)!;
      const retard = entrent.includes(qui);
      return { qui, humeur: JEUX[c.jeu].visage, pose: retard ? { x: 0.72, y: 0.98, z: -1.95, lacet: -0.1, roulis: -0.06 } : { x: p.x * 0.8, y: studio.assise(), z: p.z + (p.x ? 0 : 0.2), lacet: p.x * -0.12, jA: -1.45, jB: -1.45 } };
    }),
  });
}

/* ---------- L'accueil ---------- */
const affiches = $(".affiches");
EPISODES.forEach((e, i) => {
  const b = document.createElement("button");
  b.className = "affiche";
  b.setAttribute("role", "radio");
  b.innerHTML = `<canvas width="300" height="400"></canvas><span></span>`;
  b.lastElementChild!.textContent = e.titre;
  b.addEventListener("click", () => {
    if (choisi === i) return void regarder();
    son.toc();
    choisir(i);
  });
  affiches.append(b);
});
function montrer(quoi: Ecran) {
  ecran = quoi;
  page.dataset.ecran = quoi;
  $(".accueil").hidden = quoi !== "accueil";
  $(".lecture").hidden = quoi !== "lecture";
  $(".fin").hidden = quoi !== "fin";
  $(".table").hidden = quoi !== "table";
  cadrerPage();
}
/** La place laissée à la scène par l'interface de chaque écran. */
function cadrerPage() {
  const [L, H] = [innerWidth, innerHeight];
  const debout = H > L * 1.05;
  const couche = !debout && H < 521;
  studio.S.accueil = ecran === "accueil";
  if (ecran === "table") {
    // Au téléphone, le plateau s'arrête où commence la pellicule
    const haut = $(".pellicule").getBoundingClientRect().top;
    page.style.setProperty("--sous-ecran", `${Math.max(120, H - haut)}px`);
    studio.margesA(debout ? (H < 700 ? [26, 0, 22, 0] : [54, 0, 46, 0]) : couche ? [30, 0, 30, 0] : [50, 0, 40, 0]);
  } else if (ecran === "accueil") {
    const bas = $(".accueil").offsetHeight - 70;
    studio.margesA(debout ? [66, 0, bas, 0] : couche ? [8, 330, 0, 0] : [20, 0, 130, 0]);
  } else studio.margesA(debout ? [H * 0.04, 0, H * 0.2, 0] : [0, 0, H * (couche ? 0.12 : 0.08), 0]);
}
function choisir(i: number) {
  choisi = i;
  const e = EPISODES[i];
  [...affiches.children].forEach((b, k) => b.setAttribute("aria-checked", String(k === i)));
  const { presents, entrent } = entrees(e.cases);
  studio.regler(e.decor, presents, entrent, presents);
  studio.comediens.presents().forEach((c, k) => Object.assign(c, { humeur: (["sourire", "blase", "neutre"] as const)[k % 3], regarde: k ? presents[0] : presents[1] }));
  studio.filmer({ type: "large" }, 1);
}
/** En attendant qu'on les regarde, ils se jettent des coups d'œil et changent d'humeur. */
const AIRS = ["sourire", "blase", "neutre", "malicieux", "sceptique", "content", "pensif", "baille"] as const;
let flaner = 2;
function patienter(dt: number) {
  if ((flaner -= dt) > 0) return;
  flaner = 1.1 + Math.random() * 1.6;
  const l = studio.comediens.presents();
  const c = l[Math.floor(Math.random() * l.length)];
  const autre = l[Math.floor(Math.random() * l.length)];
  Object.assign(c, { humeur: AIRS[Math.floor(Math.random() * AIRS.length)], regarde: autre === c ? "public" : autre.qui });
}
function accueillir() {
  tournage.arreter();
  montrer("accueil");
  choisir(choisi);
  studio.lettresA(true);
}
const regarder = () => jouer(EPISODES[choisi], false);

/* ---------- L'épisode ---------- */
const surgir = (el: HTMLElement) => {
  el.hidden = false;
  el.classList.remove("neuf");
  void el.offsetWidth;
  el.classList.add("neuf");
};
const SALLE: Record<Public, string> = { rires: "Rires", applaudissements: "Applaudissements", oooh: "Oooooh", silence: "Un grillon" };
const tournage = creerTournage(studio, {
  replique(c) {
    const el = $(".replique");
    if (!c) return void (el.hidden = true);
    el.children[0].textContent = nomDe(c.qui);
    el.children[1].textContent = insecable(c.texte.trim());
    surgir(el);
  },
  titre(t) {
    const el = $(".carton-titre");
    el.hidden = !t;
    el.textContent = t && insecable(t);
  },
  suite(t) {
    const el = $(".carton-suite");
    el.hidden = !t;
    el.children[1].textContent = t && insecable(t);
  },
  role(qui, role) {
    const el = $(".role");
    if (!qui) return void (el.hidden = true);
    el.children[0].textContent = nomDe(qui);
    el.children[1].textContent = role ?? "";
    surgir(el);
  },
  salle(p) {
    const el = $(".salle");
    const muet = $(".son").getAttribute("aria-pressed") !== "true";
    el.hidden = !p || !muet;
    if (p) el.textContent = SALLE[p];
  },
  fini: conclure,
});
function jouer(e: Episode, aSoi: boolean) {
  enCours = e;
  sien = aSoi;
  montrer("lecture");
  tournage.jouer(e, aSoi);
}
const bouton = (texte: string, classe: string, agir: () => void) => {
  const b = document.createElement("button");
  b.className = classe;
  b.innerHTML = texte;
  b.addEventListener("click", agir);
  return b;
};
const ICONES = {
  rejouer: `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.300-5.200L4.500 9.200M4.500 4.500v4.700h4.700"/></svg>`,
  retour: `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="m14.500 5-7 7 7 7"/></svg>`,
};
function conclure() {
  montrer("fin");
  $(".carton-fin").textContent = enCours.titre || "Sans titre";
  const rejouer = bouton(ICONES.rejouer, "rond", () => jouer(enCours, sien));
  rejouer.setAttribute("aria-label", "Revoir l'épisode");
  const retour = bouton(ICONES.retour, "rond", accueillir);
  retour.setAttribute("aria-label", "Revenir aux épisodes");
  const suivant = EPISODES.indexOf(enCours) + 1;
  $(".fin .gestes").replaceChildren(
    retour,
    rejouer,
    ...(sien
      ? [bouton("Retoucher", "bouton second", ecrire), bouton("Copier l'épisode", "bouton", copier)]
      : suivant > 0 && suivant < EPISODES.length
        ? [bouton("Épisode suivant", "bouton second", () => ((choisi = suivant), jouer(EPISODES[suivant], false))), bouton("Écrire le mien", "bouton", ecrire)]
        : [bouton("Écrire le mien", "bouton", ecrire)]),
  );
}

/* ---------- La table du scénariste ---------- */
const pellicule = $(".pellicule");
const texte = $<HTMLTextAreaElement>("#texte");
const titre = $<HTMLInputElement>("#titre");
let ici = 0;
let teteDe = "";
let attente = 0;
const PUB: Record<Public, [string, string]> = {
  rires: ["Rires", `<circle cx="12" cy="12" r="9"/><path d="M7.500 9.800c.6-1.100 1.900-1.100 2.500 0M14 9.800c.6-1.100 1.900-1.100 2.500 0"/><path d="M7 13.200h10a5 5 0 0 1-10 0z" class="plein"/>`],
  applaudissements: ["Applaudissements", `<path d="M8.200 20.200c-2.300-1.300-4-4.600-3.200-7.300l1.500-4.400c.5-1.300 2.200-.9 2 .5l-.6 3 5.600-5.700c1-.9 2.300.3 1.500 1.300l-3.400 3.900 4.300-4c1-.8 2.200.4 1.400 1.400l-4 4.300 3.500-2.800c1-.7 2 .5 1.200 1.400l-5.300 5.800c-1.800 1.900-3.300 3.200-4.500 2.600z"/><path d="M17 4.500l.8-2M20 6.600l1.900-1M20.600 10h2"/>`],
  oooh: ["Oooh", `<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="15" rx="2.300" ry="3" class="plein"/><path d="M8.300 9.700v.6M15.700 9.700v.6M7 6.800l2.300-.8M17 6.800l-2.300-.8"/>`],
  silence: ["Silence gênant", `<ellipse cx="11" cy="14.500" rx="6.500" ry="3"/><circle cx="18" cy="12.500" r="2.200"/><path d="M18.800 10.500c.3-2.600 1.500-4.500 3.200-5.500M17.300 10.400c-.7-2.600-2.200-4.400-4.300-5.200M7 12 3.500 7.500 2 17M9 17.300l-1 3M13 17.300l1 3"/>`],
};
for (const qui of COMEDIENS) {
  const b = bouton(`<img src="" alt="">`, "", () => {
    projet.cases[ici].qui = qui;
    changer(true);
  });
  b.dataset.qui = qui;
  b.setAttribute("role", "radio");
  b.setAttribute("aria-label", nomDe(qui));
  $(".tetes").append(b);
}
for (const jeu of Object.keys(JEUX) as Jeu[]) {
  const b = bouton(`<canvas width="132" height="120"></canvas>`, "", () => {
    projet.cases[ici].jeu = jeu;
    changer(false);
  });
  b.dataset.jeu = jeu;
  b.setAttribute("role", "radio");
  b.setAttribute("aria-label", JEUX[jeu].nom);
  $(".jeux").append(b);
}
for (const p of Object.keys(PUB) as Public[]) {
  const b = bouton(`<svg viewBox="0 0 24 24" aria-hidden="true">${PUB[p][1]}</svg>`, "", () => {
    const c = projet.cases[ici];
    c.public = c.public === p ? undefined : p;
    changer(false);
  });
  b.dataset.public = p;
  b.setAttribute("aria-label", PUB[p][0]);
  b.title = PUB[p][0];
  $(".publics").append(b);
}
/** Remet la pellicule d'accord avec l'épisode ; ne reprend en photo que ce qui a changé. */
const cliches = new Map<Case, string>();
function derouler() {
  const toiles = new Map([...pellicule.querySelectorAll<HTMLElement>(".image")].map((b) => [b.dataset.id, b]));
  const enfants = projet.cases.map((c, i) => {
    const id = identite(c);
    const b = toiles.get(id) ?? bouton(`<canvas width="216" height="162"></canvas><i></i><span class="marque" hidden></span>`, "image", () => {});
    b.dataset.id = id;
    b.onclick = () => aller(projet.cases.indexOf(c));
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(i === ici));
    b.setAttribute("aria-label", `Réplique ${i + 1}, ${nomDe(c.qui)}`);
    b.querySelector("i")!.textContent = String(i + 1);
    const marque = b.querySelector<HTMLElement>(".marque")!;
    marque.hidden = !c.public;
    if (c.public) marque.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" aria-hidden="true">${PUB[c.public][1]}</svg>`;
    const { presents, entrent } = entrees(projet.cases);
    const p = placer(projet.decor, presents, entrent).get(c.qui)!;
    const signe = [c.qui, c.jeu, projet.decor, p.x, p.z].join();
    if (cliches.get(c) !== signe) {
      cliches.set(c, signe);
      developper(`case ${id}`, () => photoCase(b.querySelector("canvas")!, projet, projet.cases.indexOf(c)));
    }
    return b;
  });
  if (projet.cases.length < MAX_CASES) {
    const plus = bouton(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`, "plus", ajouter);
    plus.setAttribute("aria-label", "Ajouter une réplique");
    enfants.push(plus);
  }
  pellicule.replaceChildren(...enfants);
  const b = pellicule.children[ici] as HTMLElement;
  pellicule.scrollTo({ left: b.offsetLeft - pellicule.clientWidth / 2 + b.offsetWidth / 2, behavior: calme ? "auto" : "smooth" });
}
const ids = new Map<Case, string>();
const identite = (c: Case) => ids.get(c) ?? (ids.set(c, String(ids.size + 1)), ids.get(c)!);
/** Montre la case du moment dans les outils. */
function regler() {
  const c = projet.cases[ici];
  if (texte.value !== insecable(c.texte)) texte.value = insecable(c.texte);
  $(".ligne-texte .qui").textContent = `${nomDe(c.qui)}, ${JEUX[c.jeu].nom}`;
  for (const b of $(".tetes").children as HTMLCollectionOf<HTMLElement>) b.setAttribute("aria-checked", String(b.dataset.qui === c.qui));
  for (const b of $(".jeux").children as HTMLCollectionOf<HTMLElement>) b.setAttribute("aria-checked", String(b.dataset.jeu === c.jeu));
  for (const b of $(".publics").children as HTMLCollectionOf<HTMLElement>) b.setAttribute("aria-pressed", String(b.dataset.public === c.public));
  $("#decor span").textContent = DECORS[projet.decor];
  $<HTMLButtonElement>("#gauche").disabled = ici === 0;
  $<HTMLButtonElement>("#droite").disabled = ici === projet.cases.length - 1;
  $<HTMLButtonElement>("#jeter").disabled = projet.cases.length < 3;
  $<HTMLButtonElement>("#action").disabled = !projet.cases.some((x) => x.texte.trim());
  if (teteDe !== c.qui) {
    teteDe = c.qui;
    const haut = studio.hauteurTete(c.qui);
    for (const b of $(".jeux").children as HTMLCollectionOf<HTMLElement>) {
      const jeu = b.dataset.jeu as Jeu;
      developper(`jeu ${jeu}`, () => studio.photo(b.querySelector("canvas")!, { fond: true, vue: { cible: [0, haut - 0.02, 0.3], lacet: 0, pente: 0.02, demiL: 0.7, demiH: 0.64 }, acteurs: [{ qui: teteDe, humeur: JEUX[jeu].visage, pose: { x: 0, y: 0, z: 0 } }] }));
    }
  }
}
function changer(coupe: boolean) {
  garder();
  derouler();
  regler();
  tournage.repeter(projet, ici, coupe);
}
function aller(i: number) {
  if (i === ici && document.activeElement !== texte) son.toc();
  ici = i;
  changer(true);
}
function ajouter() {
  const avant = projet.cases;
  const qui = avant.length > 1 ? avant[avant.length - 2].qui : COMEDIENS.find((q) => q !== avant[0].qui)!;
  avant.push({ qui, texte: "", jeu: "blase" });
  aller(avant.length - 1);
}
function deplacer(d: -1 | 1) {
  const l = projet.cases;
  if (!l[ici + d]) return;
  [l[ici], l[ici + d]] = [l[ici + d], l[ici]];
  ici += d;
  changer(true);
}
function ecrire() {
  montrer("table");
  studio.lettresA(false);
  ici = 0;
  titre.value = projet.titre;
  teteDe = "";
  changer(true);
  cadrerPage();
}
texte.addEventListener("input", () => {
  if (texte.value.includes("\n")) {
    texte.value = texte.value.replace(/\n+/g, " ").trimEnd();
    texte.blur();
  }
  projet.cases[ici].texte = texte.value;
  garder();
  $<HTMLButtonElement>("#action").disabled = !projet.cases.some((x) => x.texte.trim());
  clearTimeout(attente);
  attente = window.setTimeout(() => ecran === "table" && tournage.repeter(projet, ici, false), 650);
});
// Une réplique de départ se remplace d'un coup
texte.addEventListener("focus", () => brouillon().cases.some((c) => insecable(c.texte) === texte.value) && texte.select());
titre.addEventListener("focus", () => titre.select());
titre.addEventListener("input", () => ((projet.titre = titre.value), garder()));
titre.addEventListener("keydown", (e) => e.key === "Enter" && titre.blur());
$("#hasard").addEventListener("click", () => {
  const c = projet.cases[ici];
  Object.assign(c, { public: undefined }, auHasard(ici, projet.cases.length, projet.cases.map((x) => x.texte)));
  changer(false);
});
$("#gauche").addEventListener("click", () => deplacer(-1));
$("#droite").addEventListener("click", () => deplacer(1));
$("#jeter").addEventListener("click", () => {
  projet.cases.splice(ici, 1);
  aller(Math.min(ici, projet.cases.length - 1));
});
$("#decor").addEventListener("click", () => {
  const l = Object.keys(DECORS) as Decor[];
  projet.decor = l[(l.indexOf(projet.decor) + 1) % l.length];
  son.virgule(l.indexOf(projet.decor));
  changer(true);
});
$("#action").addEventListener("click", () => {
  clearTimeout(attente);
  jouer(structuredClone(projet), true);
});
$("#sortir").addEventListener("click", accueillir);
$("#ecrire").addEventListener("click", ecrire);
$("#regarder").addEventListener("click", regarder);
$("#passer").addEventListener("click", () => tournage.finir());
addEventListener("keydown", (e) => e.key === "Escape" && ecran === "lecture" && tournage.finir());

/* ---------- Copier, ouvrir ---------- */
const feuille = $<HTMLDialogElement>("#feuille");
const collage = $<HTMLTextAreaElement>("#collage");
const erreur = $(".erreur");
let valider = () => {};
function dire(t: string) {
  const el = $(".toast");
  el.textContent = t;
  el.hidden = false;
  setTimeout(() => (el.hidden = true), 2400);
}
/** Dans un cadre fermé, le presse-papiers peut être refusé : on passe alors par la vieille méthode, puis par la main. */
async function versPresse(t: string) {
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch {
    const z = document.createElement("textarea");
    z.value = t;
    z.style.cssText = "position:fixed;opacity:0";
    document.body.append(z);
    z.select();
    let oui = false;
    try {
      oui = document.execCommand("copy");
    } catch {
      oui = false;
    }
    z.remove();
    return oui;
  }
}
async function copier() {
  const t = enTexte(enCours);
  if (await versPresse(t)) return dire("Copié. À coller aux autres.");
  ouvrirFeuille("L'épisode", t, "Tout sélectionner", () => (collage.focus(), collage.select()));
}
function ouvrirFeuille(nom: string, contenu: string, geste: string, agir: () => void) {
  feuille.querySelector("h2")!.textContent = nom;
  collage.value = contenu;
  erreur.hidden = true;
  $("#valider").textContent = geste;
  valider = agir;
  feuille.showModal();
}
$("#ouvrir").addEventListener("click", () =>
  ouvrirFeuille("Ouvrir un épisode", "", "Regarder", () => {
    const e = lireTexte(collage.value);
    erreur.hidden = !!e;
    if (!e) return void (erreur.textContent = collage.value.trim() ? "Ça, c'est un message. Pas un épisode." : "Il manque l'épisode.");
    feuille.close();
    projet = structuredClone(e);
    jouer(e, true);
  }),
);
$("#valider").addEventListener("click", () => valider());
$("#fermer").addEventListener("click", () => feuille.close());
feuille.addEventListener("click", (e) => e.target === feuille && feuille.close());

/* ---------- En route ---------- */
addEventListener("resize", () => {
  cadrerPage();
  if (ecran === "accueil" || ecran === "fin") studio.filmer({ type: "large" }, 1);
});
for (const img of document.querySelectorAll<HTMLImageElement>(".tetes img")) img.src = $<HTMLImageElement>(`.reserve [data-tete="${img.parentElement!.dataset.qui}"]`).src;
let pret = false;
accueillir();
studio.lancer((dt) => {
  if (!pret && studio.prete()) {
    pret = true;
    EPISODES.forEach((e, i) => developper(`affiche ${i}`, () => photoAffiche(affiches.children[i].querySelector("canvas")!, e)));
    window.__pret = true;
  }
  if (pret) labo.shift()?.faire();
  if (ecran === "accueil") patienter(dt);
  tournage.avancer(dt);
});
// Sans boucle (captures), on attend les figurines ici
const guetter = () => (studio.prete() ? (window.__pret = true) : setTimeout(guetter, 60));
guetter();
window.__serie = { studio, tournage, son, etat: () => ({ ecran, phase: tournage.phase(), choisi, ici, projet }) };

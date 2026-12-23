/**
 * Le pigeon, en trois rôles : j'envoie, j'intercepte, je reçois. Puis mon message revient dans l'état où les autres l'ont mis.
 */
import { $, attendre, borne, boucle, calme, doux, fichier, PAS_A_PAS } from "../commun/kit";
import { boutonSon, dureeVoix, parler } from "../commun/son";
import { surnomDe } from "@/lib/bande";
import type { NomExpression } from "@/lib/expressions";
import { creerCalque, type Chute, type Plume } from "./calque";
import { AMIS, couper, DIT, ENVOIS, FIERS, PASSAGES, PRIS, RECUS, REPONSES, trafiquer, type Courrier } from "./messages";
import { Papier, poserGrain } from "./papier";
import { Pigeon } from "./pigeon";
import { creerScene } from "./scene";
import * as voix from "./voix";

// Sans carte graphique, le site prend des figurines au visage fixe, absentes de cette page : on garde ici celles qui sont embarquées.
try {
  if (!new URLSearchParams(location.search).has("visages")) history.replaceState(null, "", `${location.pathname}${location.search ? `${location.search}&` : "?"}visages${location.hash}`);
} catch {
  // Un cadre fermé peut refuser de changer l'adresse ; la page marche quand même avec une carte graphique.
}

const scene = creerScene($<HTMLCanvasElement>("#toile"))!;
const calque = creerCalque($<HTMLCanvasElement>("#calque"))!;
const { pigeon } = scene;
boutonSon();
poserGrain();

const portrait = (qui: string) => fichier(`/bande/portraits/${qui}-256.webp`);
/** Une ligne parmi plusieurs, jamais deux fois la même de suite. */
const dernier = new Map<readonly unknown[], number>();
function varier<T>(l: readonly T[]): T {
  let i = Math.floor(Math.random() * l.length);
  if (l.length > 1 && dernier.get(l) === i) i = (i + 1) % l.length;
  dernier.set(l, i);
  return l[i];
}
/** Le tour de chaque liste : on ne revoit rien avant d'avoir tout vu. */
const tours = new Map<readonly unknown[], number>();
function suivant<T>(l: readonly T[]): T {
  const i = tours.get(l) ?? 0;
  tours.set(l, i + 1);
  return l[i % l.length];
}

/* ------------------------------------------------------------------ La mise en page */
type Etape = "qui" | "ecrire" | "part" | "recu" | "fin";
let etape: Etape = "qui";
const couche = () => innerWidth >= innerHeight;
function cadrer(e: Etape, sec = false) {
  etape = e;
  const large = couche();
  const petit = innerHeight < 700;
  const part = { qui: petit ? 0.42 : 0.36, ecrire: petit ? 0.56 : 0.52, part: 0.1, recu: petit ? 0.48 : 0.45, fin: petit ? 0.48 : 0.45 }[e];
  document.body.style.setProperty("--panneau", `${Math.round(innerHeight * part)}px`);
  const droite = Math.round(innerWidth * (innerWidth > 1100 ? 0.46 : 0.5));
  document.body.style.setProperty("--panneau-l", `${droite}px`);
  const allege = e === "part";
  scene.marges(large ? [innerHeight < 500 ? 6 : 40, allege ? 0 : droite, 0, 0] : [e === "recu" || e === "fin" ? 74 : 18, 0, allege ? 0 : Math.round(innerHeight * part) - 14, 0], sec);
  const vues = {
    qui: { cible: [0.05, 2.18, 0], demiL: 2.45, demiH: 2.6, pente: 0.03, lacet: -0.06 },
    ecrire: { cible: [0.2, 1.5, 0], demiL: 2.3, demiH: 1.7, pente: 0.06, lacet: 0.08 },
    part: { cible: [0.9, 3.5, 0], demiL: 2.5, demiH: 3.4, pente: 0.04, lacet: 0.14 },
    recu: { cible: [0.12, 1.5, 0], demiL: 2.72, demiH: 1.68, pente: 0.05, lacet: 0 },
    fin: { cible: [0.1, 1.6, 0], demiL: 2.35, demiH: 1.75, pente: 0.05, lacet: -0.08 },
  } as const;
  // Sur un grand téléphone, l'enseigne tient entière au-dessus du papier.
  const v = e === "ecrire" && !large && !petit ? { ...vues.ecrire, cible: [0.12, 2.06, 0], demiL: 2.45 } : e === "part" && large ? { ...vues.part, cible: [1.0, 2.35, 0], demiH: 2.85 } : vues[e];
  scene.viser({ ...v, cible: [...v.cible] as [number, number, number] }, { sec, allure: 3.2 });
}
/** Montre un panneau et range l'autre. */
let ouvert: HTMLElement | null = null;
async function montrer(id: string | null) {
  if (ouvert) {
    const p = ouvert;
    p.classList.add("sort");
    await attendre(calme ? 20 : 240);
    p.hidden = true;
    p.classList.remove("sort");
  }
  ouvert = id ? $(id) : null;
  if (ouvert) ouvert.hidden = false;
}
async function rideau(pendant: () => void) {
  $("#rideau").classList.remove("leve");
  await attendre(calme ? 60 : 420);
  pendant();
  await attendre(120);
  $("#rideau").classList.add("leve");
}
const bouton = (texte: string, classe: string, faire: () => void) => {
  const b = document.createElement("button");
  b.className = `bouton ${classe}`;
  b.textContent = texte;
  b.addEventListener("click", faire);
  return b;
};

/* ------------------------------------------------------------------ Parler */
/** Le pigeon dit quelque chose ; attend la fin. */
function ditPigeon(texte: string, plus = 0.9) {
  const s = voix.dureeRoucoule(texte);
  voix.roucouler(texte);
  pigeon.parler(s);
  return scene.bulle(texte, s + plus);
}
function ditAmi(qui: string, texte: string, plus = 1.1) {
  const s = dureeVoix(qui, texte);
  parler(qui, texte);
  const a = scene.acteur(qui);
  if (a) a.parle = s;
  return scene.bulle(texte, s + plus, qui, surnomDe(qui));
}
/** Le message roulé vole d'un point à l'autre de l'écran. */
async function voler(de: { x: number; y: number }, vers: { x: number; y: number }, k0: number, k1: number) {
  if (calme) return;
  const r = document.createElement("i");
  r.className = "vol";
  document.body.append(r);
  const place = (p: { x: number; y: number }, k: number, a: number, h = 0) => `translate(${p.x}px,${p.y - h}px) translate(-50%,-50%) rotate(${a}deg) scale(${k})`;
  r.animate([{ transform: place(de, k0, 0) }, { transform: place({ x: (de.x + vers.x) / 2, y: (de.y + vers.y) / 2 }, (k0 + k1) / 2, 200, 70) }, { transform: place(vers, k1, 440) }], { duration: 460, easing: "cubic-bezier(.4,0,.5,1)", fill: "both" });
  await attendre(460);
  r.remove();
}
const patte = () => scene.moteur.projeter([pigeon.x + 0.35, 0.3, 0.2]);

/* ------------------------------------------------------------------ 1. J'envoie */
type MonMessage = { a: string; mots: string[]; modifs: { i: number; mot: string }[]; reponse: string; humeur: NomExpression };
let mien: MonMessage | null = null;

$(".immeuble").append(
  ...AMIS.map((qui) => {
    const b = document.createElement("button");
    b.className = "fenetre";
    b.dataset.qui = qui;
    b.setAttribute("aria-label", surnomDe(qui));
    b.innerHTML = `<span><img src="${portrait(qui)}" alt=""></span>`;
    b.addEventListener("click", () => void choisir(qui));
    return b;
  }),
);

async function etapeQui() {
  scene.heure("matin");
  scene.vider();
  pigeon.papier = false;
  pigeon.mine = "blase";
  pigeon.x = -4.2;
  pigeon.lacet = pigeon.butLacet = 1.15;
  cadrer("qui", true);
  void montrer("#qui");
  await pigeon.aller(-0.2, 1.05);
  if (etape !== "qui") return;
  pigeon.butLacet = 0.32;
  pigeon.sursauter();
  await ditPigeon(DIT.attend[0], 2.4);
}
let occupe = false;
async function choisir(qui: string) {
  if (occupe) return;
  occupe = true;
  pigeon.arreter();
  scene.taire();
  void montrer(null);
  cadrer("ecrire");
  pigeon.butLacet = 1;
  void pigeon.aller(-0.72, 1.3);
  await attendre(calme ? 30 : 260);
  voix.jaillir();
  scene.sortir(qui, 1.22, "content").saute = 1;
  await attendre(420);
  pigeon.butLacet = 0.55;
  pigeon.mine = "vexe";
  await ditPigeon(varier(qui === "fee" ? DIT.amie : DIT.ami), 0.7);
  pigeon.butLacet = 0.3;
  pigeon.mine = "blase";
  await etapeEcrire(qui);
  occupe = false;
}

let papier: Papier;
async function etapeEcrire(a: string) {
  mien = { a, ...ENVOIS[0] };
  $("#ecrire .pour").innerHTML = `<img src="${portrait(a)}" alt=""><span>Pour ${surnomDe(a)}</span>`;
  await montrer("#ecrire");
  papier = new Papier($("#ecrire .place-pli"));
  ecrireLeMien();
  await papier.derouler();
}
function prendre() {
  $("#mien").hidden = false;
  $("#autre span").textContent = "Une autre";
  $("#ecrire textarea")?.remove();
  $("#ecrire .compte")?.remove();
  const e = suivant(ENVOIS);
  Object.assign(mien!, e);
  papier.ecrire(e.mots);
  $<HTMLButtonElement>("#confier").disabled = false;
}
$("#autre").addEventListener("click", () => {
  voix.froisser(0.25);
  prendre();
});
$("#mien").addEventListener("click", () => {
  ecrireLeMien();
  $("#ecrire textarea").focus();
});
/** La feuille blanche, d'abord : le meilleur message est le sien. */
function ecrireLeMien() {
  $("#mien").hidden = true;
  $("#autre span").textContent = "Une idée";
  papier.ecrire([]);
  const z = document.createElement("textarea");
  z.maxLength = 90;
  z.placeholder = "Écris-lui…";
  z.setAttribute("aria-label", "Ton message, 12 mots au plus");
  z.enterKeyHint = "done";
  const c = Object.assign(document.createElement("span"), { className: "compte" });
  const suivre = () => {
    const mots = couper(z.value);
    c.textContent = `${mots.length} / 12`;
    c.style.color = mots.length > 12 ? "#c62a1b" : "";
    $<HTMLButtonElement>("#confier").disabled = mots.length < 3 || mots.length > 12;
    z.style.fontSize = `${z.value.length > 60 ? 24 : 30}px`;
  };
  z.addEventListener("input", suivre);
  z.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      z.blur();
    }
  });
  suivre();
  papier.el.querySelector(".pli-feuille")!.append(z, c);
}
$("#confier").addEventListener("click", async () => {
  if (occupe || !mien) return;
  occupe = true;
  const z = $<HTMLTextAreaElement>("#ecrire textarea");
  if (z) {
    const mots = couper(z.value);
    const [reponse, humeur] = varier(REPONSES);
    Object.assign(mien, { mots, modifs: trafiquer(mots), reponse, humeur });
    z.blur();
  }
  await papier.rouler();
  const de = papier.milieu();
  void montrer(null);
  await voler(de, patte(), 1, 0.42);
  papier.retirer();
  pigeon.papier = true;
  pigeon.sursauter();
  pigeon.mine = "vexe";
  voix.grogner();
  cadrer("part");
  scene.survol();
  await attendre(500);
  const a = scene.acteur(mien.a);
  if (a) a.humeur = "clin";
  pigeon.regard = [0.2, -0.35];
  await ditPigeon(varier(DIT.part), 0.9);
  pigeon.regard = [0, 0];
  scene.rentrer();
  pigeon.butLacet = 1.3;
  pigeon.mine = "fier";
  void pigeon.aller(9, 1.25);
  await attendre(2600);
  occupe = false;
  await etapeSite();
});

/* ------------------------------------------------------------------ 2. J'intercepte */
const marcheur = new Pigeon(calme);
let surSite = false;
let pris = false;
/** Il en faut trois : la casquette, les plumes, puis lui. */
let prises = 0;
let esquive = false;
let chutes: (Chute & { vx: number; vy: number; vr: number })[] = [];
let py = 0;
let bord = 0;
let plumes: (Plume & { vx: number; vy: number; vr: number; vie: number })[] = [];
let main: { x: number; y: number } | null = null;
let perche: { x: number; y: number; e: number } | null = null;
let ditMarcheur: { el: HTMLElement; reste: number } | null = null;

const tailleMarcheur = () => (innerHeight < 500 ? 54 : couche() ? borne(innerHeight * 0.092, 62, 104) : borne(innerWidth * 0.165, 50, 72));
function parlerMarcheur(texte: string, plus = 1.3) {
  ditMarcheur?.el.remove();
  const el = document.createElement("div");
  el.className = "dit pigeon";
  el.append(Object.assign(document.createElement("span"), { textContent: texte }));
  $("#bulles").append(el);
  const s = voix.dureeRoucoule(texte);
  voix.roucouler(texte);
  marcheur.parler(s);
  ditMarcheur = { el, reste: s + plus };
}
/** Les rebords où il peut marcher : le haut de chaque rangée d'affiches qui laisse la place au-dessus. */
function rebords() {
  const hauts = new Set<number>();
  for (const a of document.querySelectorAll("#site article")) hauts.add(Math.round(a.getBoundingClientRect().top));
  const bas = innerHeight - 60;
  return [...hauts].filter((h) => h > tailleMarcheur() * 2.1 && h < bas);
}
async function etapeSite() {
  const site = $("#site");
  site.hidden = false;
  site.classList.remove("voile");
  await attendre(calme ? 30 : 560);
  scene.veille(true);
  scene.vider();
  $("#calque").hidden = false;
  $("#attraper").hidden = false;
  taillerCalque();
  surSite = true;
  pris = false;
  perche = null;
  main = null;
  prises = 0;
  chutes = [];
  Object.assign(marcheur, { papier: true, nue: false, tenu: false, mine: "fier", roulis: 0, tangage: 0 });
  // Sur un grand écran, il sort de derrière la carte de gauche.
  const voisin = $("#site [data-voisin]");
  bord = couche() ? voisin.offsetLeft + voisin.offsetWidth - 4 : 0;
  $("#calque").style.clipPath = `inset(0 0 0 ${bord}px)`;
  let sens = 1;
  let passage = 0;
  const lignes = rebords();
  while (!pris) {
    const e = (marcheur.e = tailleMarcheur());
    py = lignes[Math.floor(passage / 2) % lignes.length] + 5;
    const [gauche, droite] = [bord - e * 1.25, innerWidth + e * 1.25];
    marcheur.x = sens > 0 ? gauche : droite;
    marcheur.lacet = marcheur.butLacet = sens * 1.02;
    marcheur.mine = "fier";
    const marche = marcheur.aller(sens > 0 ? droite : gauche, passage ? 0.95 : 1.05);
    if (!passage) void attendre(1900).then(() => !pris && surSite && parlerMarcheur(DIT.regarde[0]));
    await marche;
    if (pris) return;
    // Il est passé : il repasse la tête pour s'en moquer.
    await attendre(350);
    marcheur.butLacet = marcheur.lacet = -sens * 0.75;
    marcheur.mine = "moqueur";
    void marcheur.aller(sens > 0 ? innerWidth - e * 0.55 : bord + e * 0.55, 1.6);
    await attendre(900);
    if (pris) return;
    voix.rire();
    parlerMarcheur(suivant(DIT.passe), 1);
    await attendre(1900);
    if (pris) return;
    marcheur.arreter();
    sens = -sens;
    passage++;
    // Il repart dans l'autre sens, sans se presser.
    marcheur.mine = "fier";
    marcheur.butLacet = sens * 1.02;
    const fin = sens > 0 ? droite : gauche;
    await marcheur.aller(fin, 0.9);
    if (pris) return;
    sens = -sens;
    passage++;
  }
}
const attrape = $("#attraper");
/** On l'a touché, il se dégage : il y laisse sa casquette, puis des plumes, et il presse le pas. */
function echapper() {
  esquive = true;
  const e = marcheur.e;
  marcheur.mine = "panique";
  marcheur.sursauter();
  marcheur.changerAllure(1.45 + prises * 0.3);
  voix.crier();
  if (prises === 1) {
    marcheur.nue = true;
    chutes.push({ partie: "casquette", x: marcheur.x, y: py - e * 1.9, r: 0, e, vx: -Math.sign(marcheur.lacet) * 90, vy: -330, vr: 5 });
  }
  eclater(prises === 1 ? 4 : 22);
  parlerMarcheur(DIT.esquive[prises - 1], 0.6);
  void attendre(850).then(() => {
    esquive = false;
    if (!pris) marcheur.mine = "vexe";
  });
}
async function attraper(e: { clientX: number; clientY: number } | null) {
  if (pris || esquive || !surSite) return;
  if (++prises < 3) return echapper();
  pris = true;
  marcheur.arreter();
  marcheur.tenu = true;
  marcheur.mine = "panique";
  marcheur.butLacet = 0.35;
  $("#calque").style.clipPath = "";
  attrape.classList.add("tenu");
  main = e ? { x: e.clientX, y: e.clientY } : { x: marcheur.x, y: py - marcheur.e * 1.6 };
  voix.crier();
  eclater(10);
  parlerMarcheur(varier(DIT.pris), 0.8);
  let leve = !e;
  const lacher = () => (leve = true);
  addEventListener("pointerup", lacher, { once: true });
  addEventListener("pointercancel", lacher, { once: true });
  for (let t = 0; t < 2300 && (t < 1000 || !leve); t += 100) {
    await attendre(100);
    if (t % 500 === 400) {
      eclater(3);
      voix.crier();
    }
  }
  attrape.classList.remove("tenu");
  main = null;
  marcheur.tenu = false;
  void etapeTrafic();
}
attrape.addEventListener("pointerdown", (e) => {
  // Au clavier, le bouton suffit ; au doigt, on l'emporte.
  if (attrape.hasPointerCapture(e.pointerId)) attrape.releasePointerCapture(e.pointerId);
  void attraper(e);
});
attrape.addEventListener("click", (e) => e.detail === 0 && void attraper(null));
addEventListener("pointermove", (e) => main && (main = { x: e.clientX, y: e.clientY }));
$("#site").addEventListener("pointerdown", () => {
  if (pris || esquive || !surSite || ditMarcheur) return;
  marcheur.mine = "moqueur";
  parlerMarcheur(varier(DIT.rate), 0.7);
  void attendre(1300).then(() => !pris && (marcheur.mine = "fier"));
});
function eclater(n: number) {
  for (let i = 0; i < n; i++) plumes.push({ x: marcheur.x + (Math.random() - 0.5) * marcheur.e, y: py - marcheur.e * (0.7 + Math.random() * 0.8), r: Math.random() * 6, b: Math.random() * 1.2 - 0.6, e: marcheur.e * (0.5 + Math.random() * 0.35), o: 1, vx: (Math.random() - 0.5) * 520, vy: -160 - Math.random() * 300, vr: (Math.random() - 0.5) * 7, vie: 2.6 });
}

let passage = PASSAGES[0];
let choix: { i: number; mot: string } | null = null;
async function etapeTrafic() {
  passage = suivant(PASSAGES);
  choix = null;
  $("#site").classList.add("voile");
  $("#attraper").hidden = true;
  const t = $("#trafic");
  $("#trafic .pour").innerHTML = `<img src="${portrait(passage.de)}" alt="De"><span>${surnomDe(passage.de)}</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg><img src="${portrait(passage.a)}" alt="pour"><span>${surnomDe(passage.a)}</span>`;
  $(".choix-mots").replaceChildren(Object.assign(document.createElement("p"), { className: "consigne", textContent: "Change un seul mot" }));
  const b = $<HTMLButtonElement>("#relacher");
  b.disabled = true;
  const e = tailleMarcheur() * 0.92;
  t.style.setProperty("--place-pigeon", `${Math.round(innerHeight < 500 ? 0 : e * 1.55)}px`);
  t.hidden = false;
  papier = new Papier($("#trafic .place-pli"));
  papier.ecrire(passage.mots.map(([m]) => m), toucher);
  const r = $("#trafic .place-pli").getBoundingClientRect();
  marcheur.papier = false;
  marcheur.mine = "vexe";
  marcheur.butLacet = -0.42;
  perche = innerHeight < 500 ? { x: r.left - e * 1.2, y: innerHeight - 30, e: e * 1.1 } : { x: r.right - e * 1.15, y: r.top + 7, e };
  await papier.derouler();
  parlerMarcheur(varier(DIT.lit), 1.2);
}
function toucher(i: number) {
  const [mot, options] = passage.mots[i];
  voix.soulever();
  papier.lever(i);
  marcheur.regard = [-0.25, 0.25];
  const liste = options.map((o, n) => {
    const b = document.createElement("button");
    b.className = "bout";
    b.textContent = o;
    b.style.setProperty("--n", String(n));
    b.style.setProperty("--bx", `${n * 27}%`);
    b.setAttribute("aria-pressed", String(choix?.i === i && choix.mot === o));
    b.addEventListener("click", () => void remplacer(i, o, b));
    return b;
  });
  const l = document.createElement("label");
  l.className = "bout";
  l.style.setProperty("--n", "4");
  l.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 1-5L16 4l4 4L9 19zM14 6l4 4"/></svg><input maxlength="18" placeholder="ou le tien" aria-label="Remplacer « ${mot} » par ton mot" enterkeyhint="done">`;
  const champ = l.querySelector("input")!;
  const fini = () => champ.value.trim() && void remplacer(i, champ.value.trim() + (mot.match(/[\s\u00a0]?[?!.,;:]+$/)?.[0] ?? ""), l);
  champ.addEventListener("change", fini);
  champ.addEventListener("keydown", (e) => e.key === "Enter" && champ.blur());
  $(".choix-mots").replaceChildren(...liste, l);
}
let bascule = false;
async function remplacer(i: number, mot: string, b: HTMLElement) {
  if (bascule || (choix?.i === i && choix.mot === mot)) return;
  bascule = true;
  // Un seul mot : l'ancien redevient ce qu'il était.
  if (choix && choix.i !== i) {
    papier.mots[choix.i].classList.remove("change");
    papier.lettres(choix.i, passage.mots[choix.i][0]);
  }
  const premier = !choix;
  choix = { i, mot };
  document.querySelectorAll(".bout").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  papier.lever(null);
  await papier.basculer(i, mot, "change");
  const r = $<HTMLButtonElement>("#relacher");
  r.disabled = false;
  marcheur.regard = [0, 0];
  marcheur.mine = premier ? "curieux" : "moqueur";
  marcheur.sursauter();
  parlerMarcheur(suivant(DIT.change), 0.8);
  bascule = false;
}
$("#relacher").addEventListener("click", async () => {
  if (!choix || bascule || occupe) return;
  occupe = true;
  await papier.rouler();
  const de = papier.milieu();
  papier.retirer();
  $("#trafic").hidden = true;
  await voler(de, { x: marcheur.x + marcheur.e * 0.3, y: py - marcheur.e * 0.3 }, 0.9, 0.3);
  marcheur.papier = true;
  marcheur.sursauter();
  marcheur.mine = "fier";
  $("#site").classList.remove("voile");
  const lignes = rebords();
  perche = { x: Math.min(marcheur.x, innerWidth - marcheur.e * 1.6), y: lignes[0] + 5, e: tailleMarcheur() };
  await attendre(calme ? 30 : 420);
  perche = null;
  marcheur.butLacet = 1.02;
  parlerMarcheur(varier(DIT.repart), 0.9);
  await marcheur.aller(innerWidth + marcheur.e * 1.3, 1.55);
  // Et le destinataire lit ça
  const n = $("#nouvelle");
  n.innerHTML = `<img src="${portrait(passage.a)}" alt=""><span><small>${surnomDe(passage.a)}</small>${passage.reponse}</span>`;
  n.classList.add("la");
  parler(passage.a, passage.reponse);
  await attendre(dureeVoix(passage.a, passage.reponse) * 1000 + 1700);
  n.classList.remove("la");
  surSite = false;
  await rideau(() => {
    $("#site").hidden = true;
    $("#calque").hidden = true;
    $("#attraper").hidden = true;
    scene.veille(false);
    scene.heure("soir");
    scene.vider();
    cadrer("recu", true);
    pigeon.x = -5;
  });
  occupe = false;
  await etapeRecu(suivant(RECUS), true);
});

/* ------------------------------------------------------------------ 3. Je reçois */
let chuteVue = false;
let soupcons: number[] = [];
const titre = $("#recu h2");
const actions = $("#recu .actions");
async function etapeRecu(c: Courrier, arrive: boolean) {
  cadrer("recu");
  pigeon.papier = true;
  pigeon.mine = "blase";
  if (arrive) {
    pigeon.x = -4.6;
    pigeon.lacet = pigeon.butLacet = 1.2;
    await pigeon.aller(-1.72, 1.35);
  }
  pigeon.butLacet = 0.45;
  await attendre(260);
  await ditPigeon(varier(DIT.arrive), 0.5);
  soupcons = [];
  titre.textContent = "Trois mots ont été trafiqués. Lesquels ?";
  const j = bouton("Encore 3 mots", "large", () => void accuser(c, j));
  j.disabled = true;
  actions.className = "actions";
  actions.replaceChildren(j);
  const de = patte();
  pigeon.papier = false;
  await montrer("#recu");
  papier = new Papier($("#recu .place-pli"));
  papier.el.classList.add("roule");
  // Ce qui est arrivé : l'original, plus toutes les modifications.
  const recu = [...c.mots];
  for (const m of c.modifs) recu[m.i] = m.mot;
  papier.ecrire(
    recu,
    (i) => {
      if (soupcons.includes(i)) soupcons.splice(soupcons.indexOf(i), 1);
      else {
        if (soupcons.length === 3) papier.cerner(soupcons.shift()!, false);
        soupcons.push(i);
      }
      papier.cerner(i, soupcons.includes(i));
      const reste = 3 - soupcons.length;
      j.disabled = reste > 0;
      j.textContent = reste ? `Encore ${reste} mot${reste > 1 ? "s" : ""}` : "J'accuse";
    },
    surnomDe(c.de),
  );
  await voler(de, papier.milieu(), 0.42, 1);
  await papier.derouler();
}
async function accuser(c: Courrier, j: HTMLButtonElement) {
  j.hidden = true;
  papier.mots.forEach((m) => (m.disabled = true));
  // Le compte d'abord, la vérité ensuite : on sait qu'on s'est trompé avant de savoir où.
  const justes = c.modifs.filter((m) => soupcons.includes(m.i)).length;
  titre.textContent = ["Aucun bon", "Un seul bon", "Deux bons sur trois", "Les trois !"][justes];
  pigeon.mine = justes === 3 ? "vexe" : "moqueur";
  pigeon.sursauter();
  await attendre(calme ? 700 : 1500);
  titre.textContent = "La vérité";
  const places = [-0.42, 0.86, 2.12];
  // De la dernière modification à la première, jusqu'à l'original
  for (const [n, m] of [...c.modifs].reverse().entries()) {
    const trouve = soupcons.includes(m.i);
    papier.lever(m.i);
    await attendre(420);
    const [excuse, honte] = PRIS[m.qui];
    voix.jaillir();
    scene.sortir(m.qui, places[n], trouve ? honte : FIERS[n]).saute = 1;
    pigeon.regard = [0.35 + n * 0.12, 0];
    await attendre(300);
    papier.lever(null);
    papier.mots[m.i].classList.add(trouve ? "trouve" : "manque");
    (trouve ? voix.juste : voix.faux)();
    void papier.basculer(m.i, c.mots[m.i], "rendu");
    await ditAmi(m.qui, trouve ? excuse : m.dit, 1.25);
    await attendre(120);
  }
  soupcons.filter((i) => !c.modifs.some((m) => m.i === i)).forEach((i) => papier.mots[i].classList.add("innocent"));
  pigeon.regard = [0, 0];
  titre.textContent = `${justes} mot${justes > 1 ? "s" : ""} démasqué${justes > 1 ? "s" : ""} sur 3`;
  pigeon.mine = justes === 3 ? "fier" : "moqueur";
  pigeon.sursauter();
  if (justes === 3) {
    voix.juste();
    scene.lacherPlumes(40, 0.4, 1.6);
  } else if (!justes) voix.rire();
  const encore = () => void rejouer();
  actions.className = "actions deux";
  if (chuteVue) actions.replaceChildren(bouton("Renvoyer", "second", () => void renvoyer()), bouton("Encore un", "", encore));
  else actions.replaceChildren(bouton("Encore un", "second", encore), bouton("Et mon message ?", "", () => void etapeFin()));
  await ditPigeon(DIT.score[justes], 1.8);
}
async function rejouer() {
  if (occupe) return;
  occupe = true;
  scene.taire();
  scene.rentrer();
  await montrer(null);
  papier.retirer();
  occupe = false;
  pigeon.butLacet = 0.45;
  await etapeRecu(suivant(RECUS), false);
}
async function renvoyer() {
  if (occupe) return;
  occupe = true;
  scene.taire();
  await montrer(null);
  papier.retirer();
  await rideau(() => void etapeQui());
  occupe = false;
}

/* ------------------------------------------------------------------ La chute : mon message, à l'arrivée */
async function etapeFin() {
  if (occupe || !mien) return;
  occupe = true;
  chuteVue = true;
  scene.taire();
  await montrer(null);
  papier.retirer();
  const m = mien;
  await rideau(() => {
    scene.vider();
    scene.heure("nuit");
    cadrer("fin", true);
    pigeon.x = -0.95;
    pigeon.mine = "blase";
    pigeon.lacet = pigeon.butLacet = 0.5;
  });
  titre.textContent = "Ton message, au départ";
  actions.replaceChildren();
  await montrer("#recu");
  papier = new Papier($("#recu .place-pli"));
  papier.el.classList.add("epingles");
  papier.ecrire(m.mots, undefined, "Toi");
  await papier.derouler();
  await attendre(calme ? 900 : 1500);
  const coupables = AMIS.filter((q) => q !== m.a).sort(() => Math.random() - 0.5);
  titre.textContent = "Pendant le trajet";
  for (const [n, { i, mot }] of m.modifs.entries()) {
    papier.lever(i);
    await attendre(330);
    papier.lever(null);
    await papier.basculer(i, mot, "change");
    papier.epingler(i, portrait(coupables[n]), surnomDe(coupables[n]));
    pigeon.mine = (["curieux", "moqueur", "coupable"] as const)[n];
    pigeon.sursauter();
    await attendre(calme ? 700 : 950);
  }
  titre.textContent = `${surnomDe(m.a)} a reçu ça`;
  voix.jaillir();
  const a = scene.sortir(m.a, 1.05, "concentre");
  await attendre(1250);
  a.humeur = "choque";
  a.saute = 1;
  voix.chute();
  await attendre(900);
  a.humeur = m.humeur;
  await ditAmi(m.a, m.reponse, 1.5);
  actions.className = "actions deux";
  actions.replaceChildren(bouton("Recevoir", "second", () => void recevoir()), bouton("En renvoyer un", "", () => void renvoyer()));
  occupe = false;
  pigeon.mine = "coupable";
  await ditPigeon(varier(DIT.fin), 1.4);
}
async function recevoir() {
  if (occupe) return;
  occupe = true;
  scene.taire();
  await montrer(null);
  papier.retirer();
  await rideau(() => {
    scene.vider();
    scene.heure("soir");
    cadrer("recu", true);
    pigeon.x = -5;
  });
  occupe = false;
  await etapeRecu(suivant(RECUS), true);
}

/* ------------------------------------------------------------------ La vie de la page */
// Toucher la scène fait taire celui qui parle : on passe à la suite.
$("#scene").addEventListener("pointerdown", () => scene.taire());
pigeon.auPas = () => voix.griffe(false);
let pas = 0;
marcheur.auPas = () => {
  voix.griffe(true);
  // Ses pattes marquent la neige, seulement là où il y en a.
  if (perche || ![...document.querySelectorAll("#site article")].some((a) => a.getBoundingClientRect().left < marcheur.x && a.getBoundingClientRect().right > marcheur.x)) return;
  const i = document.createElement("i");
  i.style.left = `${marcheur.x}px`;
  i.style.top = `${py + (pas = 1 - pas) * 4}px`;
  $(".s-traces").append(i);
  setTimeout(() => i.remove(), 5000);
};
function taillerCalque() {
  calque.taille(innerWidth, innerHeight, PAS_A_PAS ? Number(new URLSearchParams(location.search).get("nettete") ?? 1) : Math.min(2, devicePixelRatio || 1));
}
addEventListener("resize", () => {
  cadrer(etape, true);
  taillerCalque();
});

function avancerSite(dt: number) {
  marcheur.avancer(dt);
  const m = marcheur;
  if (main) {
    const [ax, ay] = [m.x, py];
    m.x = doux(m.x, main.x, dt, 16);
    py = doux(py, main.y + m.e * 1.05, dt, 16);
    m.e = doux(m.e, tailleMarcheur() * 1.3, dt, 9);
    m.roulis = doux(m.roulis, borne((ax - m.x) * 0.03, -0.7, 0.7), dt, 9);
    m.tangage = doux(m.tangage, borne((ay - py) * 0.015, -0.4, 0.4), dt, 9);
  } else {
    m.roulis = doux(m.roulis, 0, dt, 8);
    m.tangage = doux(m.tangage, 0, dt, 8);
    if (perche) {
      m.x = doux(m.x, perche.x, dt, 9);
      py = doux(py, perche.y, dt, 9);
      m.e = doux(m.e, perche.e, dt, 9);
    }
  }
  for (const q of plumes) {
    q.vy += 260 * dt;
    q.vx *= 1 - dt * 1.8;
    q.vy *= 1 - dt * 2.2;
    q.x += (q.vx + Math.sin(q.vie * 5 + q.e) * 46) * dt;
    q.y += q.vy * dt;
    q.r += q.vr * dt;
    q.vr *= 1 - dt;
    q.vie -= dt;
    if (q.vie < 0.4) q.e *= 1 - dt * 6;
  }
  plumes = plumes.filter((q) => q.vie > 0);
  for (const q of chutes) {
    q.vy += 1150 * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.r += q.vr * dt;
  }
  chutes = chutes.filter((q) => q.y < innerHeight + 90);
  attrape.style.width = `${m.e * 2.3}px`;
  attrape.style.height = `${m.e * 2.4}px`;
  attrape.style.transform = `translate(${m.x - m.e * 1.15}px,${py - m.e * 2.2}px)`;
  if (ditMarcheur) {
    if ((ditMarcheur.reste -= dt) <= 0) {
      const { el } = ditMarcheur;
      el.classList.add("part");
      setTimeout(() => el.remove(), 180);
      ditMarcheur = null;
    } else {
      const { el } = ditMarcheur;
      const [l, h] = [el.offsetWidth, el.offsetHeight];
      const haut = Math.max(8, py - m.e * 2.26 - h - 10);
      const x = borne(m.x, l / 2 + 10 + bord * Number(!pris), innerWidth - l / 2 - (haut < 62 ? 64 : 10));
      el.style.transform = `translate(${Math.round(x - l / 2)}px,${Math.round(haut)}px)`;
      el.style.setProperty("--pointe", `${Math.round(borne(m.x - x + l / 2, 18, l - 18))}px`);
    }
  }
}
boucle(
  (dt) => {
    scene.avancer(dt);
    if (surSite) avancerSite(dt);
  },
  () => {
    if ((window as unknown as { __aveugle?: boolean }).__aveugle) return; // les essais avancent sans dessiner
    scene.dessiner();
    if (surSite) calque.dessiner(marcheur.pose(), py, marcheur.e, plumes, chutes);
  },
);

(window as unknown as { __pret: boolean }).__pret = false;
scene.charger(...AMIS);
void document.fonts.ready.then(() => {
  void etapeQui();
  requestAnimationFrame(() => $("#rideau").classList.add("leve"));
});
const guet = setInterval(() => {
  if (!scene.prete(...AMIS)) return;
  clearInterval(guet);
  (window as unknown as { __pret: boolean }).__pret = true;
}, 100);

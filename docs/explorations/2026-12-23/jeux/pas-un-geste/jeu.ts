/** Pas un geste : l'accueil, la partie de voleur, la ronde du gardien, la fin. */
import type { NomExpression } from "@/lib/expressions";
import { SURNOMS } from "@/lib/bande";
import { annoncer, boutonsSon, el, garder, q, rond, tete } from "../socle/page";
import { preparerSon } from "../socle/sons";
import { CALME, ESSAI, monter } from "../socle/toile";
import { FIGURINES, type Figurine } from "../socle/troupe";
import * as Gardien from "./gardien";
import type { IdOeuvre, Point } from "./plans";
import { avancer, creerPartie, OEUVRES, R, score, type Partie } from "./regles";
import { creerRobot } from "./robot";
import { creerScene, type Scene } from "./scene";
import { bruit, musique } from "./sons";

type Role = "voleur" | "gardien";
const choix = garder<{ moi: Figurine; role: Role }>("pasungeste.choix", { moi: "chat", role: "voleur" });
const records = garder<Record<Role, Record<string, number>>>("pasungeste.records", { voleur: {}, gardien: {} });
let { moi, role } = choix.lire();
let nuit = 1;
let ecran: "accueil" | "jeu" | "fin" = "accueil";
let partie: Partie = creerPartie(1, 4);
let robot = creerRobot(0.9, 3, 1);
let ronde: Gardien.Ronde = Gardien.creerRonde(1, 5, FIGURINES);
let scene: Scene | null = null;
let graine = ESSAI ? 7 : Math.floor(Math.random() * 1e9);
const page = q(".jeu");
const nombre = (n: number) => n.toLocaleString("fr-FR");
const pouce = matchMedia("(pointer: coarse)").matches;
const TITRES: Record<IdOeuvre, string> = { vase: "Le vase", gemme: "La gemme", tableau: "Le portrait" };

// — Les dessins —
const FORMES: Record<string, string> = {
  vase: "M9 3h6v2.4c0 1.2 3 3 3 7 0 3.6-2 6-3 7.2V21H9v-1.4c-1-1.2-3-3.6-3-7.2 0-4 3-5.8 3-7z",
  gemme: "M7.2 4h9.6L21 9.6 12 21 3 9.6z",
  tableau: "M4 3h16v18H4zM7.5 6.5v11h9v-11zM12 8a2.3 2.3 0 0 1 0 4.6A2.3 2.3 0 0 1 12 8zM8.4 17.5c.2-2.4 1.6-3.8 3.6-3.8s3.4 1.4 3.6 3.8z",
  horloge: "M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM10.700 6.500h2.600v5l3.400 2.200-1.400 2.100-4.600-3z",
  masque: "M2.5 8.5C6 7 9 7.4 12 9c3-1.6 6-2 9.5-.5.4 4-1.2 8-5 8-2.400 0-3.300-2-4.500-2s-2.100 2-4.500 2c-3.800 0-5.400-4-5-8zM7.800 10.200a1.900 1.900 0 1 0 0 3.800 1.900 1.900 0 0 0 0-3.800zM16.200 10.200a1.900 1.900 0 1 0 0 3.800 1.900 1.900 0 0 0 0-3.800z",
  sifflet: "M3 7.500h12.500V10H21v3.500h-3.600A5.800 5.800 0 1 1 6.300 11.500H3zM11.800 11.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400z",
  oeil: "M1.500 12C4 7.500 7.800 5.200 12 5.200S20 7.500 22.500 12C20 16.500 16.200 18.800 12 18.800S4 16.500 1.500 12zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 10.200a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600z",
};
function forme(nom: string) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("class", "forme");
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", FORMES[nom]);
  p.setAttribute("fill-rule", "evenodd");
  s.append(p);
  return s;
}
/** Un anneau qui se remplit, posé sur la scène. */
function jauge(classe: string, dedans: string | null) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 48 48");
  const cercles = [0, 1].map((i) => {
    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    for (const [k, v] of [["cx", "24"], ["cy", "24"], ["r", "19"], ["pathLength", "100"], ["class", i ? "plein" : "vide"]]) c.setAttribute(k, v);
    s.append(c);
    return c;
  });
  const e = el("div", { class: `jauge ${classe}`, hidden: true }, s, dedans ? forme(dedans) : null);
  scenique.append(e);
  return {
    e,
    mettre(u: number, x: number, y: number) {
      e.hidden = u <= 0.02;
      if (e.hidden) return;
      cercles[1].style.strokeDasharray = `${Math.min(1, u) * 100} 200`;
      e.style.translate = `${x}px ${y}px`;
      e.style.setProperty("--u", String(u));
    },
  };
}

// — Ce qui est posé sur la scène —
const scenique = el("div", { class: "scenique", "aria-hidden": "true" });
const alarme = el("div", { class: "alarme", "aria-hidden": "true" });
const nuitNoire = el("div", { class: "noir", hidden: true, "aria-hidden": "true" });
const doute = jauge("doute", "oeil");
const enlever = jauge("enlever", null);
/** Côté gardien, au-dessus de chaque œuvre : le voleur qui la vise, et combien il lui reste à faire. */
const convoites = Object.fromEntries(OEUVRES.map((o) => [o, jauge("convoite", "masque")])) as Record<IdOeuvre, ReturnType<typeof jauge>>;
/** Côté voleur, quand le gardien se méfie : ce que vaut encore la dernière œuvre. */
const prix = el("b", { class: "prix", hidden: true });
scenique.append(prix);
const sueur = el("div", { class: "sueur", hidden: true }, el("i"), el("i"), el("i"));
const bulles = [0, 1].map(() => ({ e: el("div", { class: "bulle", hidden: true }), t: 0 }));
scenique.append(sueur, ...bulles.map((b) => b.e));
const manette = el("div", { class: "manette", hidden: true, "aria-hidden": "true" }, el("i"));
const conseil = el("p", { class: "conseil", hidden: true, role: "status" });
const haut = el("div", { class: "haut" });
const accueil = el("section", { class: "panneau accueil" });
const fin = el("section", { class: "panneau fin", hidden: true });
const statues = el("div", { class: "statues", hidden: true });
const poste = el("div", { class: "bas poste", hidden: true });
const rideau = el("div", { class: "rideau", "aria-hidden": "true" });
page.append(rideau, alarme, scenique, nuitNoire, statues, manette, conseil, haut, poste, accueil, fin);

function dire(i: number, texte: string, duree = 1.7, fort = false) {
  const b = bulles[i] ?? bulles[0];
  b.e.textContent = texte;
  b.e.classList.toggle("fort", fort);
  b.e.hidden = false;
  b.t = duree;
  if (!CALME) b.e.animate([{ scale: 0.4, opacity: 0 }, { scale: 1.08, opacity: 1, offset: 0.7 }, { scale: 1 }], { duration: 220 });
}
let conseilVu = "";
function conseiller(texte: string) {
  if (texte === conseilVu) return;
  conseilVu = texte;
  conseil.hidden = !texte;
  conseil.textContent = texte;
}

// — La barre du haut —
const oeuvresVues = Object.fromEntries(OEUVRES.map((o) => [o, el("span", { class: "oeuvre", title: TITRES[o] }, forme(o))])) as Record<IdOeuvre, HTMLElement>;
const heure = el("span", { class: "heure" });
const masques = [0, 1, 2].map(() => el("span", { class: "oeuvre masque" }, forme("masque")));
const cartel = el("div", { class: "cartel" });
preparerSon();
const [son, notes] = boutonsSon();
const sortir = rond("sortir", "Quitter", () => allerAccueil());
haut.append(sortir, cartel, el("div", { class: "groupe" }, son, notes));

// — L'accueil —
const titre = el("h1", { class: "titre-jeu" }, el("span", {}, "Pas un"), " ", el("span", {}, "geste"));
const visage = el("div", { class: "visage" });
const roles = el("div", { class: "roles", role: "group", "aria-label": "Rôle" });
const nuits = el("div", { class: "nuits", role: "group", "aria-label": "Nuit" });
const record = el("p", { class: "record" });
const jouerBouton = el("button", { class: "bouton", type: "button", click: () => lancer() }, "Jouer");
accueil.append(titre, el("div", { class: "reglages" }, roles, visage, nuits, record, jouerBouton));
function changerMoi(d: number) {
  moi = FIGURINES[(FIGURINES.indexOf(moi) + d + FIGURINES.length) % FIGURINES.length];
  choix.ecrire({ moi, role });
  dessinerAccueil();
}
function dessinerAccueil() {
  roles.replaceChildren(
    ...(["voleur", "gardien"] as const).map((r) =>
      el("button", { class: `pastille${role === r ? " ici" : ""}`, type: "button", "aria-pressed": String(role === r), click: () => { role = r; choix.ecrire({ moi, role }); vitrine(); dessinerAccueil(); } }, forme(r === "voleur" ? "masque" : "sifflet"), r === "voleur" ? "Voleur" : "Gardien"),
    ),
  );
  visage.replaceChildren(
    rondFleche(-1),
    ...(role === "voleur" ? [tete(moi), el("b", {}, SURNOMS[moi])] : [tete("controleur"), el("b", {}, "Le gardien")]),
    rondFleche(1),
  );
  visage.classList.toggle("seul", role === "gardien");
  const mes = records.lire()[role];
  nuits.replaceChildren(
    el("span", {}, "Nuit"),
    ...[1, 2, 3, 4, 5].map((n) => el("button", { class: `rond nuit${n === nuit ? " ici" : ""}${mes[n] ? " faite" : ""}`, type: "button", "aria-label": `Nuit ${n}${mes[n] ? ", réussie" : ""}`, "aria-pressed": String(n === nuit), click: () => { nuit = n; vitrine(); dessinerAccueil(); } }, String(n))),
  );
  record.textContent = mes[nuit] ? `Record ${nombre(mes[nuit])}` : "";
}
const rondFleche = (d: number) => el("button", { class: `rond fleche${d < 0 ? " avant" : ""}`, type: "button", "aria-label": d < 0 ? "Figurine précédente" : "Figurine suivante", click: () => changerMoi(d) }, el("i"));

function vitrine() {
  scene?.neuve();
  if (role === "voleur") {
    partie = creerPartie(nuit, graine++);
    robot = creerRobot(0.9, 3, graine);
  } else ronde = Gardien.creerRonde(nuit, graine++, FIGURINES);
}
function allerAccueil() {
  ecran = "accueil";
  nettoyer();
  accueil.hidden = false;
  fin.hidden = true;
  page.dataset.ecran = "accueil";
  vitrine();
  dessinerAccueil();
}
function nettoyer() {
  for (const e of [manette, statues, poste, nuitNoire, sueur, prix, doute.e, enlever.e, ...OEUVRES.map((o) => convoites[o].e), ...bulles.map((b) => b.e)]) e.hidden = true;
  conseiller("");
  tire = { x: 0, y: 0 };
  touches.clear();
  alarme.style.opacity = "0";
  secoue.clear();
  vise = null;
  regard = null;
  for (const e of document.querySelectorAll(".annonce,.mot")) e.remove();
}

// — Une partie —
let attente = 0;
let apprenti = false;
let apprend = { marche: 0, lache: false, lent: 0 };
function lancer() {
  nettoyer();
  accueil.hidden = true;
  fin.hidden = true;
  ecran = "jeu";
  page.dataset.ecran = role;
  attente = 0;
  graine++;
  const novice = !Object.keys(records.lire()[role]).length && nuit === 1;
  if (role === "voleur") {
    scene?.neuve();
    partie = creerPartie(nuit, graine);
    apprenti = novice;
    apprend = { marche: novice ? 0 : 9, lache: !novice, lent: 0 };
    cartel.replaceChildren(...OEUVRES.map((o) => oeuvresVues[o]), heure);
    if (novice) conseiller(pouce ? "Glisse pour marcher" : "Les flèches pour marcher");
    else annoncer(`Nuit ${nuit}`, partie.plan.nom, 1100);
  } else {
    scene?.neuve(Gardien.reglagesRonde(nuit).poussiere);
    ronde = Gardien.creerRonde(nuit, graine, FIGURINES);
    // Le premier regard est court : le jeu commence quand la lumière s'éteint.
    ronde.t = Gardien.dureeLumiere(ronde) - 4.2;
    cartel.replaceChildren(...OEUVRES.map((o) => oeuvresVues[o]));
    statues.hidden = false;
    poste.hidden = false;
    annoncer("Regarde bien", "Trois voleurs font la statue", 2200);
    dessinerStatues();
  }
  majCartel();
}
function majCartel() {
  for (const o of OEUVRES) {
    const pris = role === "voleur" ? partie.prises[o].prise : ronde.oeuvres[o] === "la";
    oeuvresVues[o].classList.toggle("eue", pris);
    oeuvresVues[o].classList.toggle("partie", role === "gardien" && ronde.oeuvres[o] === "partie");
  }
  if (role === "gardien") {
    const pris = ronde.statues.filter((s) => s.pris).length;
    masques.forEach((m, i) => m.classList.toggle("eue", i < pris));
    sifflets.replaceChildren(...Array.from({ length: Gardien.reglagesRonde(ronde.nuit).sifflets }, (_, i) => el("span", { class: i < ronde.sifflets ? "eue" : "" }, forme("sifflet"))));
    sifflets.setAttribute("aria-label", `${ronde.sifflets} coups de sifflet`);
  }
}
function finir() {
  ecran = "fin";
  page.dataset.ecran = "fin";
  nettoyer();
  const v = role === "voleur";
  const s = v ? score(partie) : null;
  const g = v ? null : Gardien.scoreRonde(ronde);
  const total = s?.total ?? g?.total ?? 0;
  const gagne = v ? partie.fin === "sorti" : ronde.fin === "gagne";
  const mes = records.lire();
  const avant = mes[role][nuit] ?? 0;
  const mieux = gagne && total > avant;
  if (mieux) records.ecrire({ ...mes, [role]: { ...mes[role], [nuit]: total } });
  const mot = v ? (partie.fin === "sorti" ? "Envolé !" : partie.fin === "attrape" ? "Attrapé !" : "Le jour se lève") : ronde.fin === "gagne" ? "Musée sauvé !" : ronde.fin === "sifflets" ? "Plus de souffle" : "Cambriolé !";
  const lignes: [string, string, number][] = [];
  if (s && gagne) {
    for (const o of OEUVRES) if (partie.prises[o].prise) lignes.push([o, TITRES[o], R.points[o]]);
    if (s.temps) lignes.push(["horloge", "Temps restant", s.temps]);
    if (s.razzia) lignes.push(["masque", "Les trois œuvres", s.razzia]);
    if (s.discret) lignes.push(["oeil", "Comme une ombre", s.discret]);
  }
  if (g) {
    lignes.push(["masque", `Voleurs trouvés : ${g.pris} sur 3`, gagne ? g.pris * 200 : 0]);
    if (gagne) lignes.push(["gemme", `Œuvres sauvées : ${g.sauvees}`, g.sauvees * 100], ["sifflet", `Coups de sifflet : ${ronde.sifflets}`, ronde.sifflets * 100]);
  }
  const suite = gagne ? el("button", { class: "bouton", type: "button", click: () => { nuit++; lancer(); } }, "Nuit suivante") : null;
  const rejouer = el("button", { class: `bouton${gagne ? " second" : ""}`, type: "button", click: lancer }, "Rejouer");
  fin.replaceChildren(
    el("h2", { class: "titre-jeu" }, mot.replace(" !", "\u00a0!")),
    el("div", { class: "reglages" },
      lignes.length ? el("ul", {}, ...lignes.map(([f, t, n]) => el("li", {}, f ? forme(f) : el("span", { class: "forme" }), el("span", {}, t), n ? el("b", {}, `+${nombre(n)}`) : null))) : el("p", { class: "vide" }, v ? "Le butin reste au musée" : ""),
      gagne ? el("p", { class: "total" }, el("b", {}, nombre(total)), mieux ? el("span", { class: "neuf" }, "Record") : el("span", {}, `Record ${nombre(avant)}`)) : null,
      suite,
      rejouer,
    ),
  );
  fin.hidden = false;
  if (!pouce) (suite ?? rejouer).focus({ preventScroll: true });
}

// — Le voleur —
let humeur: NomExpression = "malicieux";
let coeur = 0;
let pieds = 0;
const souliers = [0, 0];
let bougeait = false;
const DIRES: Partial<Record<string, string[]>> = {
  doute: ["Hm ?", "Y a quelqu'un ?", "Qui est là ?"],
  inspecte: ["Tiens, une statue.", "Drôle de statue…", "C'est de l'antique ?"],
  rassure: ["Joli travail.", "Beau marbre.", "Bon. J'ai rêvé."],
  dejaVu: ["Elle était pas là, celle-là…", "Encore elle ?"],
  cherche: ["Il est où ?", "Je l'ai vu !"],
};
let bavard = 0;
function lireEvenements() {
  for (const e of partie.evenements.splice(0)) {
    const i = "g" in e ? (e.g ?? 0) : 0;
    const mots = DIRES[e.quoi];
    if (mots) dire(i, mots[bavard++ % mots.length], e.quoi === "dejaVu" ? 2.4 : 1.7);
    if (ecran !== "jeu") continue;
    if (e.quoi === "doute" || e.quoi === "inspecte" || e.quoi === "dejaVu") bruit("hum");
    if (e.quoi === "rassure") bruit("ouf");
    if (e.quoi === "sifflet") {
      bruit("sifflet");
      dire(i, "Au voleur !", 1.6, true);
      scene?.secouer(0.12);
      navigator.vibrate?.(120);
      conseiller("");
    }
    if (e.quoi === "disparu") {
      bruit("siffletCourt");
      dire(i, `${TITRES[e.oeuvre]} ! Volé !`, 2, true);
    }
    if (e.quoi === "prise") {
      bruit("prise");
      scene?.eclats(partie.plan.oeuvres[e.oeuvre], 1.1, 16, true);
      navigator.vibrate?.(30);
      majCartel();
      const el2 = oeuvresVues[e.oeuvre];
      if (!CALME) el2.animate([{ scale: 1 }, { scale: 1.7 }, { scale: 1 }], { duration: 420, easing: "cubic-bezier(.2,1.6,.4,1)" });
    }
    if (e.quoi === "corde") {
      bruit("corde");
      annoncer("La corde !", "File, ou continue ta razzia", 1500);
      if (apprenti) {
        apprenti = false;
        conseiller("Sur un socle vide, tu es invisible");
        setTimeout(() => conseilVu.startsWith("Sur un socle") && conseiller(""), 4500);
      }
    }
    if (e.quoi === "alerte") {
      bruit("alerte");
      dire(i, "Deux de moins ?!", 2, true);
      annoncer("Il se méfie", "Il surveille la corde", 1900);
      const o = OEUVRES.find((k) => !partie.prises[k].prise);
      if (o) prix.textContent = `+${R.points[o] + R.razzia}`;
    }
    if (e.quoi === "socle") bruit("socle");
    if (e.quoi === "sorti") {
      bruit("gagne");
      scene?.eclats(partie.plan.corde, 1.5, 40, true);
    }
    if (e.quoi === "attrape") {
      bruit("attrape");
      scene?.secouer(0.25);
      scene?.eclats(partie.voleur, 0.8, 24);
      navigator.vibrate?.([60, 40, 160]);
    }
  }
}
const touches = new Set<string>();
let tire = { x: 0, y: 0 };
function commande(): Point {
  let x = tire.x;
  let y = tire.y;
  if (touches.has("g")) x -= 1;
  if (touches.has("d")) x += 1;
  if (touches.has("h")) y -= 1;
  if (touches.has("b")) y += 1;
  const n = Math.hypot(x, y);
  if (n > 1) {
    x /= n;
    y /= n;
  }
  return scene ? scene.manette(x, y) : { x: 0, z: 0 };
}
function pasVoleur(dt: number) {
  const demo = ecran === "accueil";
  const p = partie;
  if (!p.fin) {
    const m = demo ? robot(p) : commande();
    // La première fois que la lampe le touche en marche, le temps ralentit : c'est là que le jeu s'apprend.
    let n = 1;
    if (!demo && !apprend.lache && p.eclaire && Math.hypot(m.x, m.z) > 0.1 && apprend.lent < 2.2) {
      apprend.lent += dt;
      conseiller(pouce ? "Lâche !" : "Lâche les touches !");
      conseil.classList.add("urgent");
      n = Math.floor(apprend.lent * 60) % 5 === 0 ? 1 : 0;
    } else if (apprend.lent && !apprend.lache) {
      apprend.lache = true;
      conseil.classList.remove("urgent");
      conseiller("Plus un geste…");
      setTimeout(() => conseilVu === "Plus un geste…" && conseiller(""), 2200);
    }
    if (n) avancer(p, m);
    if (!demo && apprend.marche < 1 && p.voleur.bouge) {
      apprend.marche += dt;
      if (apprend.marche >= 1) conseiller("Prends une œuvre");
    }
    if (conseilVu === "Prends une œuvre" && p.sortie === 0 && OEUVRES.some((o) => p.prises[o].u > 0.3 || p.prises[o].prise)) conseiller("");
  } else {
    attente += dt;
    if (demo && attente > 2.6) {
      attente = 0;
      vitrine();
    } else if (!demo && ecran === "jeu" && attente > (p.fin === "sorti" ? 1.7 : 1.5)) finir();
  }
  lireEvenements();
  if (ecran === "jeu" && !p.fin) {
    if (bougeait && !p.voleur.bouge) bruit("pierre");
    bougeait = p.voleur.bouge;
    if (p.voleur.bouge && (pieds += dt) > 0.26) {
      pieds = 0;
      bruit("pointe");
    }
    p.gardiens.forEach((g, i) => {
      const k = Math.floor(g.marche * 1.15);
      if (k !== souliers[i] && Math.hypot(g.x - p.voleur.x, g.z - p.voleur.z) < 7) bruit(g.mode === "poursuite" ? "galop" : "soulier");
      souliers[i] = k;
    });
    if (p.doute > 0.35 || p.poursuivi) {
      if ((coeur -= dt) <= 0) {
        bruit("coeur");
        coeur = p.poursuivi ? 0.42 : 1.05 - p.doute * 0.55;
      }
    }
    const reste = Math.max(0, Math.ceil(p.duree - p.t));
    const h = `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, "0")}`;
    if (heure.textContent !== h) heure.textContent = h;
    heure.classList.toggle("presse", reste <= 15);
  }
  const prend = OEUVRES.some((o) => !p.prises[o].prise && p.prises[o].u > 0.05);
  humeur = p.fin === "sorti" ? "victoire" : p.fin ? "larmes" : p.poursuivi ? (p.voleur.bouge ? "crie" : "choque") : p.voleur.bouge ? (prend ? "malicieux" : p.eclaire ? "peur" : "concentre") : p.doute > 0.62 ? "peur" : p.doute > 0.25 ? "gene" : prend ? "malicieux" : "neutre";
}

// — Le gardien —
let vise: number | null = null;
let regard: Point | null = null;
let voile = 0;
const secoue = new Map<number, number>();
const yeux = [0, 1, 2, 3, 4].map((i) => el("span", { class: "yeux", style: `--d:${i * 0.23}s` }, el("i"), el("i")));
nuitNoire.append(...yeux);
const sifflets = el("div", { class: "sifflets", role: "img" });
const siffler = el("button", { class: "bouton", type: "button", click: () => coup() }, "Siffler");
const eteindre = el("button", { class: "bouton second", type: "button", click: () => { ronde.t = 99; } }, "Éteindre");
const mecheDe = el("div", { class: "meche", "aria-hidden": "true" }, el("i"));
poste.append(el("div", { class: "comptes" }, el("div", { class: "prises" }, ...masques), sifflets), mecheDe, el("div", { class: "actions" }, eteindre, siffler));
const boutonsStatues = new Map<number, HTMLButtonElement>();
function dessinerStatues() {
  boutonsStatues.clear();
  statues.replaceChildren(
    ...ronde.statues.map((s) => {
      const b = el("button", { type: "button", class: "statue", "aria-label": `Éclairer ${SURNOMS[s.figurine as Figurine]}`, focus: () => viser(s.id), click: () => viser(s.id), dblclick: () => { viser(s.id); coup(); } });
      boutonsStatues.set(s.id, b);
      return b;
    }),
  );
  viser(null);
}
function viser(id: number | null) {
  const s = id === null ? null : ronde.statues[id];
  vise = s && !s.pris && !s.parti && !s.accusee ? id : null;
  if (s) regard = { x: s.x, z: s.z };
  siffler.disabled = vise === null || ronde.phase === "noir";
}
function coup() {
  if (vise === null) return;
  const id = vise;
  const s = ronde.statues[id];
  const r = Gardien.accuser(ronde, id);
  if (!r) return;
  bruit("siffletCourt");
  const p = scene?.ecran(s, 1.9);
  if (r === "voleur") {
    bruit("prise");
    scene?.eclats(s, 1, 30, true);
    if (p) mot(p[0], p[1], ["Pris !", "Grillé !", "Je te tiens !"][ronde.statues.filter((o) => o.pris).length - 1], true);
  } else {
    bruit("vraie");
    secoue.set(id, 1);
    scene?.eclats(s, 1.2, 16);
    if (p) mot(p[0], p[1], ["C'est du marbre", "Une vraie…", "Aïe"][2 - ronde.sifflets], false);
  }
  viser(null);
  majCartel();
  if (ronde.fin === "gagne") bruit("gagne");
}
function mot(x: number, y: number, texte: string, bon: boolean) {
  const e = el("b", { class: `mot${bon ? " bon" : ""}`, role: "status" }, texte);
  e.style.left = `${Math.max(80, Math.min(page.clientWidth - 80, x))}px`;
  e.style.top = `${y}px`;
  page.append(e);
  setTimeout(() => e.remove(), bon ? 2300 : 1500);
}
/** Un voleur à un pas d'une œuvre : le cœur bat, de plus en plus vite. */
let battement = 0;
let craint = "";
function trembler(dt: number, duree: number) {
  const peur = ronde.phase === "lumiere" && !ronde.fin && ronde.tour > 0 ? Gardien.menacees(ronde) : [];
  for (const o of OEUVRES) oeuvresVues[o].classList.toggle("menace", peur.includes(o));
  battement = Math.max(0, battement - dt);
  if (!peur.length) {
    craint = "";
    alarme.style.opacity = "0";
    return;
  }
  const cle = peur.join();
  if (cle !== craint) {
    // Après « Volé ! » ou « Qui a bougé ? », l'alerte attend son tour.
    if (!document.querySelector(".annonce")) {
      craint = cle;
      annoncer(peur.length > 1 ? "Ils y sont !" : `${TITRES[peur[0]]} !`, "Un voleur est à un pas", 1300);
    }
  }
  if (battement <= 0) {
    bruit("coeur");
    navigator.vibrate?.(20);
    battement = 1.05 - 0.6 * Math.min(1, ronde.t / duree);
  }
  alarme.style.opacity = CALME ? "0.5" : String(0.25 + 0.6 * Math.max(0, battement - 0.2));
}
function pasGardien(dt: number) {
  const demo = ecran === "accueil";
  for (const [k, v] of secoue) secoue.set(k, Math.max(0, v - dt * 1.6));
  if (demo) return;
  const r = Gardien.passer(ronde, dt);
  if (r === "noir") {
    bruit("interrupteur");
    viser(null);
    nuitNoire.hidden = false;
    for (const y of yeux) {
      y.style.left = `${14 + Math.random() * 70}%`;
      y.style.top = `${20 + Math.random() * 52}%`;
    }
    for (let i = 0; i < 6; i++) setTimeout(() => bruit("pointe"), 250 + i * 210);
  }
  if (r === "lumiere") {
    bruit("interrupteur");
    nuitNoire.hidden = true;
    majCartel();
    if (ronde.tour === 1) annoncer("Qui a bougé ?", "", 1300);
    const vides = OEUVRES.filter((o) => ronde.oeuvres[o] !== "la").length;
    if (vides > vus) annoncer("Volé !", "", 1000);
    vus = vides;
  }
  if (ronde.phase === "lumiere" && ronde.tour === 0) vus = 0;
  voile = ronde.phase === "noir" && !ronde.fin ? 1 : Math.max(0, voile - dt * 7);
  const duree = Gardien.dureeLumiere(ronde);
  trembler(dt, duree);
  mecheDe.style.setProperty("--u", String(ronde.phase === "noir" ? 0 : Math.max(0, 1 - ronde.t / duree)));
  eteindre.disabled = ronde.phase === "noir" || Boolean(ronde.fin);
  if (ronde.fin && ecran === "jeu") {
    nuitNoire.hidden = true;
    voile = 0;
    if (ronde.fin === "gagne" && attente === 0) for (const o of OEUVRES) scene?.eclats(Gardien.SALLE.oeuvres[o], 1.4, 18, true);
    if (attente === 0 && ronde.fin !== "gagne") bruit("attrape");
    attente += dt;
    if (attente > 2.4) finir();
  }
}
let vus = 0;

// — Les gestes —
let doigt: { id: number; x: number; y: number } | null = null;
const COURSE = 46;
page.addEventListener("pointerdown", (e) => {
  if (ecran !== "jeu" || (e.target as Element).closest("button")) return;
  if (role === "gardien") {
    regard = auPlan(e.clientX, e.clientY);
    viser(null);
    return;
  }
  doigt = { id: e.pointerId, x: e.clientX, y: e.clientY };
  manette.hidden = false;
  manette.style.translate = `${e.clientX}px ${e.clientY}px`;
  manette.style.setProperty("--x", "0px");
  manette.style.setProperty("--y", "0px");
});
addEventListener("pointermove", (e) => {
  if (ecran === "jeu" && role === "gardien" && vise === null && ronde.phase === "lumiere") regard = auPlan(e.clientX, e.clientY);
  if (!doigt || e.pointerId !== doigt.id) return;
  let x = e.clientX - doigt.x;
  let y = e.clientY - doigt.y;
  const n = Math.hypot(x, y);
  // La base suit le pouce : on ne sort jamais de la manette.
  if (n > COURSE) {
    doigt.x += x * (1 - COURSE / n);
    doigt.y += y * (1 - COURSE / n);
    x *= COURSE / n;
    y *= COURSE / n;
    manette.style.translate = `${doigt.x}px ${doigt.y}px`;
  }
  manette.style.setProperty("--x", `${x}px`);
  manette.style.setProperty("--y", `${y}px`);
  tire = n < 9 ? { x: 0, y: 0 } : { x: x / Math.min(n, COURSE), y: y / Math.min(n, COURSE) };
});
for (const nom of ["pointerup", "pointercancel"])
  addEventListener(nom, (e) => {
    if (!doigt || (e as PointerEvent).pointerId !== doigt.id) return;
    doigt = null;
    tire = { x: 0, y: 0 };
    manette.hidden = true;
  });
const TOUCHES: Record<string, string> = { ArrowLeft: "g", KeyA: "g", ArrowRight: "d", KeyD: "d", ArrowUp: "h", KeyW: "h", ArrowDown: "b", KeyS: "b" };
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && ecran !== "accueil") return allerAccueil();
  const k = TOUCHES[e.code];
  if (!k || ecran === "fin") return;
  if (ecran === "accueil") {
    if (role === "voleur" && (k === "g" || k === "d")) changerMoi(k === "g" ? -1 : 1);
    return;
  }
  e.preventDefault();
  if (role === "voleur") return void touches.add(k);
  // Le gardien passe d'une statue à l'autre.
  const l = ronde.statues.filter((s) => !s.pris && !s.parti && !s.accusee).sort((a, b) => a.x - b.x || a.z - b.z);
  if (!l.length) return;
  const i = l.findIndex((s) => s.id === vise);
  const s = l[(i + (k === "g" || k === "h" ? -1 : 1) + l.length) % l.length];
  viser(s.id);
  siffler.focus({ preventScroll: true });
});
addEventListener("keyup", (e) => void touches.delete(TOUCHES[e.code] ?? ""));
addEventListener("blur", () => touches.clear());
addEventListener("contextmenu", (e) => e.preventDefault());

/** Le point du sol sous le doigt, trouvé en quelques essais. */
function auPlan(x: number, y: number): Point | null {
  if (!scene) return null;
  const s = scene;
  const p = { x: 0, z: 0 };
  const e = 0.2;
  for (let i = 0; i < 6; i++) {
    const [a, b] = s.ecran(p, 0);
    const [ax, bx] = s.ecran({ x: p.x + e, z: p.z }, 0);
    const [az, bz] = s.ecran({ x: p.x, z: p.z + e }, 0);
    const [m, n, o, r] = [(ax - a) / e, (az - a) / e, (bx - b) / e, (bz - b) / e];
    const d = m * r - n * o || 1;
    p.x += (r * (x - a) - n * (y - b)) / d;
    p.z += (m * (y - b) - o * (x - a)) / d;
  }
  return { x: Math.max(-4.2, Math.min(4.2, p.x)), z: Math.max(-6.6, Math.min(5.4, p.z)) };
}

// — L'image —
/** Ce que les panneaux couvrent : la salle se range à côté. */
function marges(): [number, number, number, number] {
  const l = page.clientWidth;
  const h = page.clientHeight;
  if (ecran === "jeu") return role === "gardien" ? (l > h ? [14, 14, h > 560 ? 176 : 14, h > 560 ? 14 : 200] : [62, 0, 138, 0]) : l > h ? [h > 560 ? 58 : 8, 10, 10, 10] : [60, 0, h > 620 ? 44 : 6, 0];
  if (l > h) return [0, 0, 0, Math.min(l * 0.42, 460)];
  const e = ecran === "accueil" ? accueil : fin;
  const bas = (e.lastElementChild as HTMLElement).offsetHeight;
  return ecran === "accueil" ? [h * 0.12, 0, bas * 0.9, 0] : [h * 0.1, 0, Math.min(bas * 0.8, h * 0.42), 0];
}
let unPas = () => {};
monter(page, (moteur, taille) => {
  const s = creerScene(moteur, taille);
  scene = s;
  for (const f of FIGURINES) s.troupe.charger(f);
  s.troupe.charger("controleur");
  // L'affiche attend devant le rideau, le temps que les figurines arrivent.
  void s.troupe.pretes().then(() => {
    rideau.classList.add("leve");
    setTimeout(() => rideau.remove(), 500);
  });
  musique();
  const jeu = {
    pas(dt: number) {
      s.avancer(dt, Boolean(partie.fin) && role === "voleur");
      if (role === "voleur") pasVoleur(dt);
      else pasGardien(dt);
      for (const b of bulles) if (b.t > 0 && (b.t -= dt) <= 0) b.e.hidden = true;
    },
    dessiner() {
      const zoom = ecran === "jeu" ? (role === "voleur" && partie.fin ? 1.35 : 1) : page.clientWidth > page.clientHeight ? 1.25 : role === "voleur" ? 1.55 : 1.15;
      if (role === "gardien") {
        s.gardien({ r: ronde, marge: marges(), vise: regard, choisie: vise, noir: voile, secoue, zoom });
        if (ecran === "jeu")
          for (const q of ronde.statues) {
            const b = boutonsStatues.get(q.id)!;
            const [x, y] = s.ecran(q, 0.15);
            const [, y2] = s.ecran(q, 1.95);
            b.hidden = q.parti;
            b.style.cssText = `left:${x}px;top:${(y + y2) / 2}px;height:${Math.max(48, y - y2 + 14)}px;width:${Math.max(44, (y - y2) * 0.85)}px`;
          }
        for (const o of OEUVRES) {
          const u = ecran === "jeu" && ronde.phase === "lumiere" && ronde.tour > 0 && !ronde.fin ? Gardien.convoitise(ronde, o) : null;
          const [x, y] = s.ecran(Gardien.SALLE.oeuvres[o], 2.05);
          convoites[o].mettre(u === null ? 0 : Math.max(0.06, u), x, y);
          convoites[o].e.classList.toggle("alerte", u === 1);
        }
        return;
      }
      const autres = FIGURINES.filter((f) => f !== moi);
      s.voleur({ p: partie, moi, humeur, statues: autres, marge: marges(), zoom });
      const v = partie.voleur;
      const [x, y] = s.ecran(v, 2.15 + (v.socle >= 0 ? 0.42 : 0));
      const actif = !partie.fin && ecran !== "fin";
      doute.mettre(actif ? (partie.poursuivi ? 1 : partie.doute) : 0, x, y - 8);
      doute.e.classList.toggle("alerte", partie.poursuivi);
      sueur.hidden = !actif || partie.doute < 0.4;
      sueur.style.translate = `${x}px ${y + 24}px`;
      const o = OEUVRES.find((k) => !partie.prises[k].prise && partie.prises[k].u > 0);
      if (o && actif) {
        const [a, b] = s.ecran(partie.plan.oeuvres[o], 1.1);
        enlever.mettre(partie.prises[o].u, a, b);
      } else if (partie.sortie > 0 && actif) {
        const [a, b] = s.ecran(partie.plan.corde, 0.6);
        enlever.mettre(partie.sortie, a, b);
      } else enlever.mettre(0, 0, 0);
      const derniere = partie.alerte && actif && ecran === "jeu" ? OEUVRES.find((k) => !partie.prises[k].prise) : undefined;
      prix.hidden = !derniere || partie.prises[derniere].u > 0;
      if (derniere) {
        const [a, b] = s.ecran(partie.plan.oeuvres[derniere], 1.75);
        prix.style.translate = `calc(${a}px - 50%) calc(${b}px - 50%)`;
      }
      partie.gardiens.forEach((g, i) => {
        const b = bulles[i];
        if (b.e.hidden) return;
        const [a, haut2] = s.ecran(g, 2.35);
        // Quand la « statue » est derrière lui, il parle par en dessous : on voit toujours sa tête à elle.
        const [mx, my] = s.ecran(v, 1.3);
        const dessous = Math.abs(mx - a) < b.e.offsetWidth / 2 + 24 && my < haut2 + 30 && my > haut2 - 90;
        const c = dessous ? s.ecran(g, 0)[1] + 12 : haut2;
        b.e.classList.toggle("dessous", dessous);
        const demi = b.e.offsetWidth / 2 + 8;
        b.e.style.left = `${Math.max(demi, Math.min(page.clientWidth - demi, a))}px`;
        b.e.style.top = `${Math.max(100, c)}px`;
      });
      alarme.style.opacity = ecran === "jeu" ? String(partie.poursuivi ? 1 : Math.max(0, partie.doute - 0.3) * 0.9) : "0";
    },
  };
  unPas = () => jeu.pas(1 / 60);
  return jeu;
});
allerAccueil();
if (ESSAI) Object.assign(window.__jeu ?? {}, { partie: () => partie, ronde: () => ronde, lancer: (n: number, r: Role, g = 7) => { nuit = n; role = r; graine = g; lancer(); }, robot: (soin = 0.9) => { const b = creerRobot(soin); return b; }, pilote: (soin: number) => { const b = creerRobot(soin); return () => b(partie); }, pousser: (p: Point) => { tire = scene!.couche() ? { x: -p.z, y: p.x } : { x: p.x, y: p.z }; }, menace: () => Gardien.menacees(ronde).length, viser, coup, pasSeul: () => unPas() });

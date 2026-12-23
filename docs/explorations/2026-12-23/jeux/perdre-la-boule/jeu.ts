/** Perdre la boule : l'accueil, le geste de visée, la partie, la carte de score. */
import { SURNOMS } from "@/lib/bande";
import { annoncer, boutonsSon, el, garder, q, rond, tete } from "../socle/page";
import { preparerSon } from "../socle/sons";
import { CALME, ESSAI, monter } from "../socle/toile";
import { FIGURINES, type Figurine } from "../socle/troupe";
import { GATEAUX, PAR_TOTAL } from "./gateaux";
import { COUPS_MAX, creerPartie, type Partie } from "./partie";
import type { V2 } from "./physique";
import { creerScene, REVISSE, type Scene } from "./scene";
import { bruit, musique } from "./sons";

type Mode = "seul" | "quatre";
const choix = garder<{ moi: Figurine; mode: Mode }>("boule.choix", { moi: "ours", mode: "seul" });
const record = garder<number>("boule.record", 0);
const vus = garder<{ tir: boolean; saut: boolean }>("boule.vus", { tir: false, saut: false });
let { moi, mode } = choix.lire();
let ecran: "accueil" | "jeu" | "fin" = "accueil";
let partie: Partie | null = null;
let scene: Scene | null = null;
/** Le temps depuis que tout le monde a fini ce gâteau. */
let apres = 0;
let graine = ESSAI ? 7 : Math.floor(Math.random() * 1e9);
const page = q(".jeu");
const signe = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

// — La page —
preparerSon();
const plaque = el("div", { class: "plaque" });
const sortir = rond("sortir", "Quitter", () => accueillir());
const haut = el("div", { class: "haut" }, sortir, plaque, el("div", { class: "groupe" }, ...boutonsSon()));
const rangs = el("div", { class: "rangs", hidden: true });
const geste = el("div", { class: "geste", hidden: true, "aria-hidden": "true" }, el("i"), el("b"));
/** La force, autour de la tête : l'anneau se remplit et rougit. */
const force = el("div", { class: "force", hidden: true, "aria-hidden": "true" });
/** Le trou est hors de vue : une cerise montre par où. */
const cap = el("div", { class: "cap", hidden: true, "aria-hidden": "true" }, el("i"), el("b"));
const conseil = el("p", { class: "conseil", hidden: true, role: "status" });
const accueil = el("section", { class: "panneau accueil" });
const fin = el("section", { class: "panneau fin", hidden: true });
page.append(force, cap, geste, rangs, conseil, haut, accueil, fin);

// — L'accueil —
const visage = el("div", { class: "visage" });
const modes = el("div", { class: "modes", role: "group", "aria-label": "Partie" });
const leRecord = el("p", { class: "record" });
const boutonJouer = el("button", { class: "bouton", type: "button", click: () => lancer() }, "Jouer");
accueil.append(el("h1", { class: "titre-jeu", "aria-label": "Perdre la boule" }, ...lettres("Perdre", 0), el("br"), ...lettres("la boule", 6)), el("div", { class: "reglages" }, visage, modes, leRecord, boutonJouer));
/** Le titre lettre par lettre : chacune son parfum, un peu de travers. */
function lettres(mot: string, d: number) {
  return [...mot].map((l, i) => (l === " " ? el("span", { class: "vide" }, " ") : el("span", { "aria-hidden": "true", class: `l${(i + d) % 4}` }, l)));
}
const fleche = (sens: number, titre: string) => el("button", { class: `rond fleche ${sens < 0 ? "avant" : ""}`, type: "button", "aria-label": titre, click: () => changer(sens) }, el("i"));
function changer(d: number) {
  moi = FIGURINES[(FIGURINES.indexOf(moi) + d + FIGURINES.length) % FIGURINES.length];
  bruit("saut");
  dessinerAccueil();
}
function dessinerAccueil() {
  choix.ecrire({ moi, mode });
  scene?.accueil(moi);
  scene?.charger([moi]);
  visage.replaceChildren(fleche(-1, "Figurine d'avant"), el("b", {}, SURNOMS[moi]), fleche(1, "Figurine d'après"));
  modes.replaceChildren(
    ...(["seul", "quatre"] as const).map((m) =>
      el(
        "button",
        {
          class: `pastille ${m === mode ? "ici" : ""}`,
          type: "button",
          "aria-pressed": String(m === mode),
          click: () => {
            mode = m;
            dessinerAccueil();
          },
        },
        m === "seul" ? "Seul" : "Contre trois",
      ),
    ),
  );
  const r = record.lire();
  leRecord.textContent = mode === "seul" && r ? `Record : ${r} coups` : "Neuf gâteaux";
}
function montrerEcran(e: typeof ecran) {
  ecran = e;
  page.dataset.ecran = e;
  accueil.hidden = e !== "accueil";
  fin.hidden = e !== "fin";
  rangs.hidden = e !== "jeu" || mode === "seul";
  if (e !== "jeu") {
    conseiller("");
    geste.hidden = force.hidden = cap.hidden = true;
  }
}
function accueillir() {
  document.querySelector(".annonce")?.remove();
  partie = null;
  montrerEcran("accueil");
  dessinerAccueil();
}
let conseilVu = "";
function conseiller(texte: string) {
  if (texte === conseilVu) return;
  conseilVu = texte;
  conseil.hidden = !texte;
  conseil.textContent = texte;
}

// — La partie —
function lancer(n = 0) {
  if (!scene) return;
  const autres = FIGURINES.filter((f) => f !== moi)
    .map((f, i) => ({ f, k: ((graine * 31 + i * 7919) % 97) / 97 }))
    .sort((a, b) => a.k - b.k)
    .slice(0, 3)
    .map((x) => x.f);
  const qui = mode === "seul" ? [moi] : [moi, ...autres];
  boutonJouer.setAttribute("aria-busy", "true");
  void scene.charger(qui).then(() => {
    boutonJouer.removeAttribute("aria-busy");
    partie = creerPartie(qui, n, graine++);
    montrerEcran("jeu");
    ouvrirGateau();
  });
}
function ouvrirGateau() {
  if (!partie || !scene) return;
  apres = 0;
  scene.commencer(partie);
  annoncer(partie.g.nom, `Par ${partie.g.par}`, 1700);
  document.querySelector(".annonce")?.classList.add("nom");
  ecrire();
}
const total = (s: number[]) => s.reduce((a, b) => a + (b ?? 0), 0);
function ecrire() {
  if (!partie) return;
  const j = partie.joueurs[0];
  plaque.replaceChildren(
    el("span", { class: "no" }, el("b", {}, String(partie.n + 1)), "/9"),
    el("span", { class: "coups", role: "status", "aria-label": `${j.coups} coups, par ${partie.g.par}` }, ...Array.from({ length: Math.max(partie.g.par, j.coups) }, (_, i) => el("i", { class: `${i < j.coups ? "fait" : ""} ${i >= partie!.g.par ? "trop" : ""}` }))),
  );
  if (mode === "quatre")
    rangs.replaceChildren(
      ...partie.joueurs.map((k) =>
        el("span", { class: `rang ${k.etat === "finie" ? "fini" : ""}`, title: SURNOMS[k.id] }, tete(k.id), el("b", {}, String(total(k.scores.filter((_, i) => i !== partie!.n)) + k.coups))),
      ),
    );
}
const MOTS = (coups: number, par: number, dedans: boolean) => {
  if (!dedans) return "Tant pis";
  if (coups === 1) return "Du premier coup";
  const d = coups - par;
  return d <= -2 ? "Magistral" : d === -1 ? "Exquis" : d === 0 ? "Bien cuit" : d === 1 ? "Un peu sec" : "Aïe";
};

function terminer() {
  if (!partie || !scene) return;
  const p = partie;
  const classes = [...p.joueurs].sort((a, b) => total(a.scores) - total(b.scores));
  const t = total(p.joueurs[0].scores);
  const avant = record.lire();
  const complet = p.joueurs[0].scores.filter((s) => s !== undefined).length === GATEAUX.length;
  const neuf = mode === "seul" && complet && (!avant || t < avant);
  if (neuf) record.ecrire(t);
  scene.finir(classes.map((j) => j.id));
  montrerEcran("fin");
  bruit("fin");
  const rejouer = el("button", { class: "bouton", type: "button", click: () => lancer() }, "Rejouer");
  const retour = el("button", { class: "bouton second", type: "button", click: () => accueillir() }, "Accueil");
  if (mode === "seul") {
    const d = t - PAR_TOTAL;
    fin.replaceChildren(
      el("h2", { class: "titre-jeu" }, d < 0 ? "Quel chef" : d === 0 ? "Bien cuit" : d < 9 ? "Tête en place" : "Tête en compote"),
      el(
        "div",
        { class: "reglages" },
        el(
          "ol",
          { class: "carte" },
          ...GATEAUX.map((g, i) => {
            const s = p.joueurs[0].scores[i] ?? 0;
            return el("li", { class: s < g.par ? "mieux" : s === g.par ? "juste" : "plus", title: g.nom }, el("small", {}, String(i + 1)), el("b", {}, String(s)));
          }),
        ),
        el("p", { class: "total" }, el("b", {}, String(t)), el("span", {}, d === 0 ? "coups, pile le par" : `coups, ${signe(d)} sur le par`), neuf ? el("em", { class: "neuf" }, "Record") : null),
        el("div", { class: "deux" }, retour, rejouer),
      ),
    );
  } else {
    const place = classes.indexOf(p.joueurs[0]);
    fin.replaceChildren(
      el("h2", { class: "titre-jeu" }, place === 0 ? "Gagné" : place === 3 ? "Bon dernier" : `${place + 1}e`),
      el(
        "div",
        { class: "reglages" },
        el("ol", { class: "classement" }, ...classes.map((j, i) => el("li", { class: j.moi ? "moi" : "" }, el("span", {}, String(i + 1)), tete(j.id), SURNOMS[j.id], el("b", {}, String(total(j.scores)))))),
        el("div", { class: "deux" }, retour, rejouer),
      ),
    );
  }
}

// — Viser : tirer en arrière n'importe où, lâcher —
let prise: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
let cran = 0;
const clavier = { angle: 0, force: 0.5, actif: false };
const course = () => Math.min(190, Math.min(page.clientWidth, page.clientHeight) * 0.42);
/** Le tir que dessine le doigt : à l'opposé de là où il tire. */
function lire(dx: number, dy: number): { dir: V2; force: number } | null {
  const l = Math.hypot(dx, dy);
  if (l < 16 || !scene) return null;
  const a = scene.lacet();
  const x = -(Math.cos(a) * dx + Math.sin(a) * dy) / l;
  const z = -(-Math.sin(a) * dx + Math.cos(a) * dy) / l;
  return { dir: [x, z], force: Math.min(1, (l - 16) / (course() - 16)) };
}
const viseClavier = (): { dir: V2; force: number } => {
  const a = (scene?.lacet() ?? 0) + clavier.angle;
  return { dir: [-Math.sin(a), -Math.cos(a)], force: clavier.force };
};
const jePeux = () => ecran === "jeu" && partie?.joueurs[0].etat === "vise" && !scene?.enVol();
function tirer(v: { dir: V2; force: number } | null) {
  scene?.viser(null);
  if (!v || !partie || !partie.tir(0, v.dir, v.force)) return;
  bruit("tir", v.force);
  if (!vus.lire().tir) vus.ecrire({ ...vus.lire(), tir: true });
  clavier.actif = false;
  ecrire();
}
function toucher() {
  if (scene?.enVol()) return scene.passer();
  if (!partie) return;
  if (partie.saute(0)) {
    bruit("saut");
    if (!vus.lire().saut) vus.ecrire({ ...vus.lire(), saut: true });
  } else if (partie.fini() && apres > REVISSE + 0.4) apres = 99;
}
page.addEventListener("pointerdown", (e) => {
  if (ecran !== "jeu" || (e.target as Element).closest("button")) return;
  if (!jePeux()) return toucher();
  if (prise) return;
  prise = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  cran = 0;
  if (e.isTrusted) page.setPointerCapture(e.pointerId);
});
page.addEventListener("pointermove", (e) => {
  if (!prise || e.pointerId !== prise.id) return;
  prise.dx = e.clientX - prise.x;
  prise.dy = e.clientY - prise.y;
  const v = lire(prise.dx, prise.dy);
  scene?.viser(v);
  const c = v ? Math.floor(v.force * 12) : 0;
  if (c !== cran) bruit("cran", (cran = c) / 12);
});
page.addEventListener("pointerup", (e) => {
  if (!prise || e.pointerId !== prise.id) return;
  const v = lire(prise.dx, prise.dy);
  prise = null;
  if (jePeux()) tirer(v);
  else scene?.viser(null);
});
page.addEventListener("pointercancel", () => {
  prise = null;
  scene?.viser(null);
});
addEventListener("keydown", (e) => {
  if (ecran !== "jeu" || e.target instanceof HTMLButtonElement) return;
  if (e.key === "Escape") return accueillir();
  if ([" ", "Enter"].includes(e.key)) {
    e.preventDefault();
    if (e.repeat) return;
    if (jePeux()) tirer(viseClavier());
    else toucher();
    return;
  }
  const pas = { ArrowLeft: [0.05, 0], ArrowRight: [-0.05, 0], ArrowUp: [0, 0.04], ArrowDown: [0, -0.04] }[e.key];
  if (!pas || !jePeux()) return;
  e.preventDefault();
  if (!clavier.actif) Object.assign(clavier, { actif: true, angle: 0, force: 0.5 });
  clavier.angle += pas[0];
  clavier.force = Math.max(0.03, Math.min(1, clavier.force + pas[1]));
  scene?.viser(viseClavier());
});

// — Le temps —
const revisses = new Set<number>();
function pas(dt: number) {
  scene?.pas(dt);
  if (!partie || !scene || ecran !== "jeu") return;
  if (scene.enVol()) return;
  const { faits, nouvelles } = partie.pas(dt);
  for (const f of faits) {
    scene.montrer(f);
    if (f.quoi === "arret") continue;
    const loin = f.qui === 0 ? 1 : 0.45;
    if (f.quoi === "trou" || f.quoi === "chocolat") bruit(f.quoi);
    else if (f.quoi === "gelee" || f.quoi === "fouet") bruit(f.quoi);
    else if (f.quoi === "tombe" || f.quoi === "mur" || f.quoi === "tete") bruit(f.quoi, f.force * loin);
  }
  if (nouvelles.length) ecrire();
  for (const n of nouvelles) {
    if (n.quoi !== "finie") continue;
    const j = partie.joueurs[n.qui];
    if (n.qui === 0) {
      prise = null;
      scene.viser(null);
      if (!j.dedans) bruit("rate");
    }
    if (n.qui === 0) revisses.add(n.qui);
  }
  const m = partie.joueurs[0];
  if (m.etat === "finie" && m.depuis > (m.dedans ? REVISSE : 0.3) && revisses.has(0)) {
    revisses.clear();
    if (m.dedans) bruit("revisse");
    annoncer(MOTS(m.coups, partie.g.par, m.dedans), m.dedans ? `${m.coups} coup${m.coups > 1 ? "s" : ""}` : `${COUPS_MAX} coups, au suivant`, 1500);
  }
  // Les conseils : le geste au premier coup, le saut au premier trajet.
  const v = vus.lire();
  const attend = jePeux() && !prise && !clavier.actif;
  conseiller(attend && !v.tir ? "Tire en arrière, lâche" : m.etat === "roule" && m.expres && !m.b.saute && !v.saut && v.tir && partie.n > 0 ? "Touche pour sauter" : "");
  geste.hidden = !(attend && !v.tir);
  if (!geste.hidden) {
    const o = scene.ou(0, 0);
    geste.style.translate = `${o.x}px ${o.y}px`;
  }
  reperer();
  if (partie.fini()) {
    apres += dt;
    if (apres > REVISSE + 2.6 && m.depuis > 2) {
      if (partie.suivant()) ouvrirGateau();
      else terminer();
    }
  }
}

function reperer() {
  if (!scene || !partie) return;
  const v = prise ? lire(prise.dx, prise.dy) : clavier.actif && jePeux() ? viseClavier() : null;
  force.hidden = !v;
  if (v) {
    const o = scene.ou(0, 0);
    force.style.translate = `${o.x}px ${o.y}px`;
    force.style.setProperty("--f", String(v.force));
    force.classList.toggle("plein", v.force >= 1);
  }
  const t = scene.trou();
  const [l, h] = [page.clientWidth, page.clientHeight];
  const hautLibre = (rangs.hidden ? 66 : 118) + 8;
  const loin = partie.joueurs[0].etat === "vise" && !scene.enVol() && (t.x < 0 || t.x > l || t.y < 36 || t.y > h);
  cap.hidden = !loin;
  if (!loin) return;
  const x = Math.max(46, Math.min(l - 46, t.x));
  const y = Math.max(hautLibre + 30, Math.min(h - 60, t.y));
  cap.style.translate = `${x}px ${y}px`;
  cap.style.setProperty("--a", `${Math.atan2(t.y - y || -1, t.x - x)}rad`);
}

const monte = monter(page, (moteur, taille) => {
  scene = creerScene(moteur, taille);
  return { pas, dessiner: () => scene!.dessiner() };
});
if (!monte) {
  accueil.replaceChildren(el("h1", { class: "titre-jeu" }, "Perdre la boule"), el("p", { class: "conseil" }, "Cet appareil n'affiche pas la 3D."));
} else {
  accueillir();
  musique();
  // Les autres têtes arrivent ensuite, sans retarder le premier écran.
  void scene!.charger([moi]).then(() => setTimeout(() => scene!.chargerTout(), 1500));
  if (ESSAI)
    Object.assign(window.__jeu!, {
      lancer: (m: Mode, n = 0) => {
        mode = m;
        lancer(n);
      },
      partie: () => partie,
      scene: () => scene,
      tirer: (x: number, z: number, f: number) => tirer({ dir: [x, z], force: f }),
      viser: (x: number, z: number, f: number) => scene!.viser({ dir: [x, z], force: f }),
      sauter: toucher,
      terminer,
      ecran: () => ecran,
      calme: CALME,
    });
}

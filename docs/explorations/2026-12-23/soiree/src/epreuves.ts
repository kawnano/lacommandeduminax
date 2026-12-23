/**
 * Les épreuves, sans dessin : chacune reçoit les gestes des téléphones, avance avec le temps de la soirée, dit ce que montrent le
 * grand écran et chaque téléphone, et rend ses points. Les joueurs fictifs passent par les mêmes gestes que les autres.
 */
import { points as pointsCadran } from "@/lib/balance";
import { emballer } from "@/lib/poids-lourd/melee";
import { avancer, creer as creerMelee, estLutteur, lancerObjet, OBJETS, PAS, piloter, type Entree, type Evenement, type IdLutteur } from "@/lib/poids-lourd/regles";
import { CARTES_CLASSIQUES } from "@/server/salons/cartes-classiques";
import { QUESTIONS_ETAGE } from "@/server/salons/etage/questions";
import { butinA, POINTS_PLACES, type Geste, type IdEpreuve, type ImageControle, type PriveManette, type VueEpreuve } from "./commun";
import { magot } from "./magot/epreuve";
import { CARTES_ROBOT, piocher, QUI_DE_NOUS, type Moment } from "./textes";

export type Participant = { id: string; nom: string; figurine: string; robot: boolean; force: number; enLigne: boolean };
/** Ce que la soirée retient d'une épreuve pour ses trophées. */
export type Faits = { rapide?: number; bonnes?: number; pris?: number; voix?: number; butin?: number; coince?: number; premierDehors?: number; sortis?: number; cadran?: number; menti?: number; vole?: number; planche?: number };
export type Contexte = {
  joueurs: Participant[];
  hasard: () => number;
  /** Les questions et cartes déjà vues, ce soir et les soirs d'avant. */
  vus: string[];
  /** Le temps de la soirée (ms) : il s'arrête quand elle est en pause. */
  t: () => number;
  /** L'heure réelle, pour dater les images : elle, ne s'arrête jamais. */
  heure: () => number;
  /** Faire quelque chose plus tard, si l'épreuve tourne encore. */
  dans: (ms: number, f: () => void) => void;
  /** Le minuteur montré à tous. */
  minuteur: (ms: number | null) => void;
  /** Quelque chose a changé à l'écran. */
  changer: () => void;
  dire: (moment: Moment, n?: { a?: string; b?: string; n?: number }) => void;
  noter: (id: string, f: Faits) => void;
};
export type Epreuve = {
  id: IdEpreuve;
  vue: () => VueEpreuve;
  prive: (id: string) => PriveManette | null;
  geste: (id: string, g: Geste) => void;
  tic?: (dt: number) => void;
  /** Une image à envoyer au grand écran, en texte. */
  image?: () => string | null;
  /** Un joueur part ou revient. */
  presence?: (id: string, la: boolean) => void;
  /** null tant que ce n'est pas fini. */
  gains: () => Map<string, number> | null;
};

const melanger = <T>(l: readonly T[], h: () => number) => {
  const r = [...l];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(h() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};
const borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const parPlace = (ordre: string[]) => new Map(ordre.map((id, i) => [id, POINTS_PLACES[Math.min(i, POINTS_PLACES.length - 1)]]));
const nouveau = <T>(l: readonly T[], cle: (x: T) => string, c: Contexte): T => piocher(l, cle, c.vus, c.hasard);
const objet = <T>(m: Map<string, T>): Record<string, T> => Object.fromEntries(m);
const enJeu = (c: Contexte) => c.joueurs.filter((j) => j.enLigne);

// --- Quiz express --------------------------------------------------------------------------------
const TEMPS_QUIZ = 13_000;
const LECTURE = 1_400;
function quiz(c: Contexte): Epreuve {
  const total = 5;
  const niveaux = [1, 1, 2, 2, 3] as const;
  const somme = new Map(c.joueurs.map((j) => [j.id, 0]));
  let n = 0;
  let etape: "question" | "revele" = "question";
  let q = { question: "", choix: [] as string[], bonne: 0 };
  let debut = 0;
  let reps = new Map<string, { c: number; ms: number }>();
  let gains = new Map<string, number>();
  let fini = false;

  function poser() {
    const niveau = niveaux[n];
    const [question, ...r] = nouveau(QUESTIONS_ETAGE[niveau], (x) => x[0], c);
    const choix = melanger(r, c.hasard);
    q = { question, choix, bonne: choix.indexOf(r[0]) };
    n++;
    etape = "question";
    reps = new Map();
    debut = c.t();
    c.minuteur(TEMPS_QUIZ);
    const cette = n;
    c.dans(TEMPS_QUIZ, () => etape === "question" && n === cette && reveler());
    for (const j of c.joueurs)
      if (j.robot) {
        const sait = c.hasard() < j.force * (1.05 - niveau * 0.17);
        const choisi = sait ? q.bonne : Math.floor(c.hasard() * 4);
        c.dans(LECTURE + 1200 + c.hasard() * 6500 * (1.25 - j.force * 0.6), () => n === cette && repondre(j.id, choisi));
      }
    c.changer();
  }
  function repondre(id: string, choix: number) {
    if (etape !== "question" || reps.has(id) || !(choix >= 0 && choix < 4)) return;
    reps.set(id, { c: choix, ms: c.t() - debut });
    c.changer();
    if (enJeu(c).every((j) => reps.has(j.id))) c.dans(500, () => etape === "question" && reveler());
  }
  function reveler() {
    etape = "revele";
    c.minuteur(null);
    gains = new Map();
    const bons = [...reps].filter(([, r]) => r.c === q.bonne).sort((a, b) => a[1].ms - b[1].ms);
    for (const [id, r] of bons) {
      const g = 10 + Math.round(10 * borne(1 - Math.max(0, r.ms - LECTURE) / (TEMPS_QUIZ - LECTURE), 0, 1));
      gains.set(id, g);
      somme.set(id, somme.get(id)! + g);
      c.noter(id, { bonnes: 1, rapide: r.ms });
    }
    const nom = (id: string) => c.joueurs.find((j) => j.id === id)!.nom;
    if (!bons.length) c.dire("quizPersonne");
    else if (bons.length === c.joueurs.length) c.dire("quizTous");
    else if (bons.length === 1) c.dire("quizSeul", { a: nom(bons[0][0]) });
    else if (bons[0][1].ms < LECTURE + 1900) c.dire("quizVite", { a: nom(bons[0][0]), n: Math.round(bons[0][1].ms / 100) });
    c.changer();
    c.dans(4200, () => (n < total ? poser() : ((fini = true), c.changer())));
  }
  poser();
  return {
    id: "quiz",
    vue: () => ({ id: "quiz", etape, n, total, question: q.question, choix: q.choix, ont: [...reps.keys()], bonne: etape === "revele" ? q.bonne : null, gains: etape === "revele" ? objet(gains) : null, reponses: etape === "revele" ? Object.fromEntries([...reps].map(([id, r]) => [id, r.c])) : null }),
    prive: (id) => ({ id: "quiz", mien: reps.get(id)?.c ?? null }),
    geste: (id, g) => g.type === "reponse" && repondre(id, g.choix),
    gains: () => (fini ? somme : null),
  };
}

// --- La balance ----------------------------------------------------------------------------------
const POINTS_CADRAN = { 4: 50, 3: 36, 2: 22, 0: 0 } as const;
function balance(c: Contexte): Epreuve {
  // Deux donneurs, un humain d'abord s'il y en a : l'indice d'un vrai ami est plus drôle que celui d'un joueur fictif.
  const donneurs = melanger(enJeu(c), c.hasard).sort((a, b) => Number(a.robot) - Number(b.robot));
  const total = Math.min(2, donneurs.length);
  const somme = new Map(c.joueurs.map((j) => [j.id, 0]));
  let n = 0;
  let etape: "indice" | "poser" | "revele" = "indice";
  let carte = { gauche: "", droite: "" };
  let cible = 50;
  let donneur = donneurs[0];
  let indice: string | null = null;
  let places = new Map<string, number>();
  let valides = new Set<string>();
  let gains = new Map<string, number>();
  let fini = false;

  function manche() {
    donneur = donneurs[n];
    n++;
    const cette = n;
    etape = "indice";
    indice = null;
    places = new Map();
    valides = new Set();
    c.dire("balanceTour", { a: donneur.nom });
    if (donneur.robot) {
      const k = nouveau(CARTES_ROBOT, (x) => x.gauche + "|robot", c);
      carte = { gauche: k.gauche, droite: k.droite };
      const [ou, mot] = k.indices[Math.floor(c.hasard() * k.indices.length)];
      cible = borne(ou + (c.hasard() - 0.5) * 8, 6, 94);
      c.dans(3800, () => n === cette && donner(mot));
    } else {
      carte = nouveau(CARTES_CLASSIQUES, (x) => `${x.gauche}|${x.droite}`, c);
      cible = 8 + c.hasard() * 84;
    }
    c.minuteur(40_000);
    c.dans(40_000, () => {
      if (n !== cette || etape !== "indice") return;
      // Pas d'indice : la manche passe, chacun garde un petit quelque chose.
      gains = new Map(c.joueurs.filter((j) => j !== donneur).map((j) => [j.id, 20]));
      reveler(false);
    });
    c.changer();
  }
  function donner(mot: string) {
    if (etape !== "indice") return;
    indice = mot;
    etape = "poser";
    const cette = n;
    c.minuteur(22_000);
    c.dans(22_000, () => n === cette && etape === "poser" && reveler());
    for (const j of c.joueurs)
      if (j.robot && j !== donneur) {
        const ecart = (c.hasard() + c.hasard() + c.hasard() - 1.5) * 34 * (1.3 - j.force);
        const but = borne(cible + ecart, 2, 98);
        c.dans(2500 + c.hasard() * 8000, () => n === cette && placer(j.id, but, true));
      }
    c.changer();
  }
  function placer(id: string, position: number, valide: boolean) {
    if (etape !== "poser" || id === donneur.id || valides.has(id) || !Number.isFinite(position)) return;
    places.set(id, borne(position, 0, 100));
    if (!valide) return;
    valides.add(id);
    c.changer();
    if (enJeu(c).every((j) => j === donneur || valides.has(j.id))) c.dans(600, () => etape === "poser" && reveler());
  }
  function reveler(compter = true) {
    etape = "revele";
    c.minuteur(null);
    if (compter) {
      gains = new Map([...places].map(([id, p]) => [id, POINTS_CADRAN[pointsCadran(p, cible)]]));
      const autres = [...gains.values()];
      const moyenne = autres.length ? Math.round(autres.reduce((a, b) => a + b, 0) / autres.length) : 0;
      gains.set(donneur.id, moyenne);
      for (const [id, g] of gains) c.noter(id, { cadran: g });
      if (moyenne >= 26) c.dire("balanceBien", { a: donneur.nom });
      else if (moyenne <= 13) c.dire("balanceMal", { a: donneur.nom });
    }
    for (const [id, g] of gains) somme.set(id, somme.get(id)! + g);
    c.changer();
    c.dans(6000, () => (n < total ? manche() : ((fini = true), c.changer())));
  }
  manche();
  return {
    id: "balance",
    vue: () => ({ id: "balance", etape, n, total, ...carte, donneur: donneur.id, indice, ont: [...valides], cible: etape === "revele" ? cible : null, positions: etape === "revele" ? objet(places) : null, gains: etape === "revele" ? objet(gains) : null }),
    prive: (id) => ({ id: "balance", donneur: id === donneur.id, cible: id === donneur.id || etape === "revele" ? cible : null, mien: places.get(id) ?? null, valide: valides.has(id) }),
    geste: (id, g) => {
      if (g.type === "indice" && id === donneur.id) {
        const t = String(g.texte ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
        if (t) donner(t);
      } else if (g.type === "aiguille") placer(id, g.position, g.valide);
    },
    presence: (id, la) => {
      if (la || etape === "revele") return;
      if (id === donneur.id && etape === "indice") {
        gains = new Map(c.joueurs.filter((j) => j !== donneur).map((j) => [j.id, 20]));
        reveler(false);
      }
    },
    gains: () => (fini ? somme : null),
  };
}

// --- Le poids lourd ------------------------------------------------------------------------------
/** Le même combat que sur le site, avec un ring qui rétrécit plus vite : une minute au plus. */
const HATE = 0.75;
const INTRO_POIDS = 2.5;
export const RECHARGE_POIDS = 3000;
function poids(c: Contexte): Epreuve {
  const ordre = melanger(c.joueurs, c.hasard);
  const m = creerMelee({ ids: ordre.map((j) => (estLutteur(j.figurine) ? j.figurine : "chat") as IdLutteur), joueurs: ordre.flatMap((j, k) => (j.robot || !j.enLigne ? [] : [k])), niveau: 0.45, hasard: c.hasard });
  const tenus = new Map<string, Entree>();
  const appuis = new Map<string, { n: number; a: [number, number]; att: [boolean, boolean] }>();
  const recharge = new Map<string, number>();
  let intro = INTRO_POIDS;
  let reste = 0;
  let evts: Evenement[] = [];
  let etape: "entree" | "combat" | "fini" = "entree";
  let gains: Map<string, number> | null = null;
  const lutteur = (id: string) => m.lutteurs[ordre.findIndex((j) => j.id === id)];
  c.minuteur(null);
  c.dans(5000, viser);
  /** Les joueurs fictifs sortis lancent aussi depuis le public. */
  function viser() {
    if (etape === "fini") return;
    const debout = m.lutteurs.filter((f) => f.etat !== "dehors" && f.etat !== "chute");
    for (const j of ordre) {
      if (!j.robot || lutteur(j.id).etat !== "dehors" || (recharge.get(j.id) ?? 0) > c.t() || c.hasard() < 0.6) continue;
      const f = debout[Math.floor(c.hasard() * debout.length)];
      if (f) jeter(j.id, f.x, f.z);
    }
    c.dans(1500, viser);
  }
  function jeter(id: string, x: number, z: number) {
    const f = lutteur(id);
    if (etape !== "combat" || f.etat !== "dehors" || (recharge.get(id) ?? 0) > c.t()) return;
    recharge.set(id, c.t() + RECHARGE_POIDS);
    lancerObjet(m, OBJETS[Math.floor(c.hasard() * OBJETS.length)], x + (c.hasard() - 0.5) * 0.8, z + (c.hasard() - 0.5) * 0.8, f);
    c.changer();
  }
  function entendre(e: Evenement) {
    if (e.type === "prise" || e.type === "jet" || e.type === "libere") c.changer();
    if (e.type !== "dehors") return;
    const nom = ordre[e.f.k].nom;
    if (m.ordre.length === 1) c.noter(ordre[e.f.k].id, { premierDehors: 1 });
    if (e.par && e.par !== e.f) {
      c.noter(ordre[e.par.k].id, { sortis: 1 });
      c.dire("sorti", { a: nom, b: ordre[e.par.k].nom });
    } else c.dire("sortiSeul", { a: nom });
    c.changer();
  }
  return {
    id: "poids",
    vue: () => ({ id: "poids", etape, ring: ordre.map((j, k) => ({ id: j.id, perso: m.lutteurs[k].id })), sortis: m.ordre.map((f) => ordre[f.k].id) }),
    prive: (id) => {
      const f = lutteur(id);
      return { id: "poids", etat: f.etat === "dehors" || f.etat === "chute" ? "dehors" : f.etat === "porte" ? "porte" : f.etat === "leve" ? "leve" : "debout", recharge: Math.max(0, (recharge.get(id) ?? 0) - c.t()), cibles: m.lutteurs.filter((x) => x.etat !== "dehors" && x.etat !== "chute").map((x) => ordre[x.k].id) };
    },
    geste: (id, g) => {
      if (g.type === "lancerSur") {
        const f = lutteur(g.id);
        if (f) jeter(id, f.x, f.z);
      }
      if (g.type !== "entree" || ![g.x, g.z].every(Number.isFinite)) return;
      const p = appuis.get(id) ?? { n: 0, a: [0, 0], att: [false, false] };
      appuis.set(id, p);
      const recharge = g.n < p.n - 100 || (g.n <= 3 && p.n > 20);
      if (!recharge && g.n <= p.n) return;
      p.n = g.n;
      g.appuis.forEach((k, i) => {
        if (k > p.a[i] && !recharge) p.att[i] = true;
        p.a[i] = k;
      });
      const l = Math.max(1, Math.hypot(g.x, g.z));
      tenus.set(id, { x: g.x / l, z: g.z / l, frappe: !!g.frappe, saisir: !!g.saisir });
    },
    presence: (id, la) => {
      tenus.delete(id);
      piloter(m, lutteur(id), !la);
    },
    tic: (dt) => {
      let s = dt / 1000;
      if (intro > 0) {
        intro -= s;
        s = 0;
        if (intro <= 0) {
          etape = "combat";
          c.changer();
        }
      }
      // Plus aucun vrai joueur sur le ring : la fin passe deux fois plus vite.
      const humains = ordre.some((j, k) => !j.robot && j.enLigne && m.lutteurs[k].etat !== "dehors");
      reste += s * (humains || m.fini ? 1 : 2);
      while (reste >= PAS) {
        ordre.forEach((j, k) => {
          const f = m.lutteurs[k];
          if (f.ia) return;
          const p = appuis.get(j.id);
          Object.assign(f.ent, tenus.get(j.id) ?? { x: 0, z: 0, frappe: false, saisir: false });
          if (p?.att[0]) f.ent.frappe = true;
          if (p?.att[1]) f.ent.saisir = true;
          if (p) p.att = [false, false];
        });
        avancer(m, PAS);
        if (!m.fini) m.t += PAS * HATE;
        reste -= PAS;
        for (const e of m.evts) entendre(e);
        evts.push(...m.evts);
        m.evts.length = 0;
      }
      if (m.fini && etape === "combat" && m.vainqueur) {
        etape = "fini";
        const place = [m.vainqueur, ...m.ordre].map((f) => ordre[f.k].id);
        c.changer();
        c.dans(3600, () => {
          gains = parPlace(place);
          c.changer();
        });
      }
    },
    image: () => {
      const t = emballer(m, c.heure(), m.fini ? 0 : intro, evts);
      evts = [];
      return t;
    },
    gains: () => gains,
  };
}

// --- Un, deux, trois, contrôle -------------------------------------------------------------------
/** La course entière en tenant le bouton, sans s'arrêter (ms) ; ce qu'on perd quand on est pris ; la tolérance quand il regarde. */
export const COURSE = 11_500;
const RECUL = 0.2;
export const TOLERANCE = 260;
const TOURNE = 620;
const TEMPS_COURSE = 55_000;
/** Qui a passé la barrière peut siffler : le contrôleur se retourne tout de suite. Une fois toutes les 6 secondes chacun. */
export const SIFFLET = 6_000;
function controle(c: Contexte): Epreuve {
  type Coureur = { j: Participant; p: number; tenu: boolean; n: number; pris: number; arrive: number; siffle: number };
  const l: Coureur[] = c.joueurs.map((j) => ({ j, p: 0, tenu: false, n: 0, pris: 0, arrive: 0, siffle: 0 }));
  const arrives: string[] = [];
  const pris = new Map<string, number>();
  let etape: "depart" | "course" | "fini" = "depart";
  let etat: 0 | 1 | 2 = 0;
  let regardeDepuis = 0;
  let dosDepuis = 0;
  let tour = 0;
  let gains: Map<string, number> | null = null;
  const trouve = (id: string) => l.find((x) => x.j.id === id);
  c.minuteur(null);
  c.dans(2600, () => {
    etape = "course";
    c.minuteur(TEMPS_COURSE);
    c.dans(TEMPS_COURSE, finir);
    dos();
    c.changer();
  });
  function robots(tenir: boolean) {
    for (const x of l) {
      if (!x.j.robot || x.arrive) continue;
      const delai = tenir ? 160 + c.hasard() * 700 : 180 + c.hasard() * 420 + (c.hasard() < 0.24 * (1.25 - x.j.force) ? 900 : 0);
      c.dans(delai, () => {
        if (tenir === (etat === 0)) x.tenu = tenir;
        else if (!tenir) x.tenu = false;
      });
    }
  }
  function dos() {
    if (etape !== "course") return;
    etat = 0;
    dosDepuis = c.t();
    const ce = ++tour;
    robots(true);
    c.dans(1500 + c.hasard() * 2900, () => ce === tour && tourner());
    for (const x of l) if (x.j.robot && x.arrive && c.hasard() < 0.3) c.dans(900 + c.hasard() * 1500, () => ce === tour && siffler(x));
  }
  function tourner() {
    if (etape !== "course" || etat) return;
    tour++;
    etat = 1;
    robots(false);
    c.dans(TOURNE, () => {
      etat = 2;
      regardeDepuis = c.t();
      c.dans(1300 + c.hasard() * 1000, dos);
    });
  }
  /** Jamais juste après qu'il a tourné le dos : chacun a le temps de faire un pas. */
  function siffler(x: Coureur) {
    if (etape !== "course" || !x.arrive || etat || c.t() < x.siffle || c.t() - dosDepuis < 800) return;
    x.siffle = c.t() + SIFFLET;
    c.dire("siffle", { a: x.j.nom });
    tourner();
    c.dans(SIFFLET, c.changer);
  }
  function finir() {
    if (etape !== "course") return;
    etape = "fini";
    c.minuteur(null);
    const reste = l.filter((x) => !x.arrive).sort((a, b) => b.p - a.p);
    c.changer();
    c.dans(2600, () => {
      gains = parPlace([...arrives, ...reste.map((x) => x.j.id)]);
      c.changer();
    });
  }
  return {
    id: "controle",
    vue: () => ({ id: "controle", etape, arrives, pris: objet(pris) }),
    prive: (id) => {
      const x = trouve(id)!;
      return { id: "controle", etat: x.arrive ? "arrive" : x.pris > c.t() ? "pris" : etape === "course" ? "court" : "attend", avance: Math.round(x.p * 100) / 100, siffle: Math.max(0, x.siffle - c.t()) };
    },
    geste: (id, g) => {
      const x = trouve(id);
      if (g.type === "siffler" && x) return siffler(x);
      if (g.type !== "avancer" || !x || x.j.robot) return;
      if (g.n <= x.n && !(g.n <= 2 && x.n > 8)) return;
      x.n = g.n;
      x.tenu = g.tenu;
    },
    presence: (id, la) => {
      const x = trouve(id);
      if (x && !la) x.tenu = false; // le doigt d'un téléphone éteint n'appuie plus
    },
    tic: (dt) => {
      if (etape !== "course") return;
      const t = c.t();
      for (const x of l) {
        if (x.arrive || x.pris > t || !x.tenu) continue;
        if (etat === 2 && t - regardeDepuis > TOLERANCE) {
          x.p = Math.max(0, x.p - RECUL);
          x.pris = t + 1300;
          x.tenu = false;
          pris.set(x.j.id, (pris.get(x.j.id) ?? 0) + 1);
          c.noter(x.j.id, { pris: 1 });
          if (c.hasard() < 0.55) c.dire("pris", { a: x.j.nom });
          c.changer();
          c.dans(1320, c.changer);
          continue;
        }
        x.p += (dt / COURSE) * (x.j.robot ? 0.58 + x.j.force * 0.5 : 1);
        if (x.p >= 1) {
          x.p = 1;
          x.tenu = false;
          x.arrive = t;
          arrives.push(x.j.id);
          if (arrives.length === 1) c.dire("arriveeCourse", { a: x.j.nom });
          c.changer();
          if (enJeu(c).every((j) => trouve(j.id)?.arrive)) c.dans(300, finir);
        }
      }
    },
    image: () => {
      const t = c.t();
      const i: ImageControle = { k: "c", ms: c.heure(), c: etape === "course" ? etat : 0, l: l.map((x) => [Math.round(x.p * 1000) / 1000, x.arrive ? 3 : x.pris > t ? 2 : x.tenu && etape === "course" ? 1 : 0]) };
      return JSON.stringify(i);
    },
    gains: () => gains,
  };
}

// --- Qui de nous ---------------------------------------------------------------------------------
function qui(c: Contexte): Epreuve {
  const total = 4;
  const somme = new Map(c.joueurs.map((j) => [j.id, 0]));
  let n = 0;
  let etape: "vote" | "revele" = "vote";
  let q = QUI_DE_NOUS[0];
  let votes = new Map<string, string>();
  let elus: string[] = [];
  let gains = new Map<string, number>();
  let fini = false;
  function poser() {
    q = nouveau(QUI_DE_NOUS, (x) => x.q, c);
    n++;
    const cette = n;
    etape = "vote";
    votes = new Map();
    elus = [];
    c.minuteur(16_000);
    c.dans(16_000, () => n === cette && etape === "vote" && reveler());
    for (const j of c.joueurs)
      if (j.robot) {
        const poids = c.joueurs.map((x) => (q.plutot?.includes(x.figurine) ? 6 : 1));
        let r = c.hasard() * poids.reduce((a, b) => a + b, 0);
        const k = poids.findIndex((p) => (r -= p) < 0);
        c.dans(2200 + c.hasard() * 6500, () => n === cette && voter(j.id, c.joueurs[Math.max(0, k)].id));
      }
    c.changer();
  }
  function voter(id: string, pour: string) {
    if (etape !== "vote" || votes.has(id) || !c.joueurs.some((j) => j.id === pour)) return;
    votes.set(id, pour);
    c.changer();
    if (enJeu(c).every((j) => votes.has(j.id))) c.dans(500, () => etape === "vote" && reveler());
  }
  function reveler() {
    etape = "revele";
    c.minuteur(null);
    gains = new Map();
    const compte = new Map<string, number>();
    for (const v of votes.values()) compte.set(v, (compte.get(v) ?? 0) + 1);
    const max = Math.max(0, ...compte.values());
    elus = max > 1 ? [...compte].filter(([, k]) => k === max).map(([id]) => id) : [];
    for (const [id, v] of votes) if (elus.includes(v)) gains.set(id, 20);
    for (const id of elus) {
      gains.set(id, (gains.get(id) ?? 0) + 5);
      c.noter(id, { voix: max });
    }
    for (const [id, g] of gains) somme.set(id, somme.get(id)! + g);
    const nom = (id: string) => c.joueurs.find((j) => j.id === id)!.nom;
    if (!elus.length) c.dire("quiPersonne");
    else if (elus.length > 1) c.dire("egalite");
    else c.dire("elu", { a: nom(elus[0]) });
    c.changer();
    c.dans(5600, () => (n < total ? poser() : ((fini = true), c.changer())));
  }
  poser();
  return {
    id: "qui",
    vue: () => {
      const voix: Record<string, string[]> = {};
      if (etape === "revele") for (const [id, v] of votes) (voix[v] ??= []).push(id);
      return { id: "qui", etape, n, total, question: q.q, ont: [...votes.keys()], voix: etape === "revele" ? voix : null, elus, gains: etape === "revele" ? objet(gains) : null };
    },
    prive: (id) => ({ id: "qui", mien: votes.get(id) ?? null }),
    geste: (id, g) => g.type === "voter" && voter(id, g.id),
    gains: () => (fini ? somme : null),
  };
}

// --- Le coffre -----------------------------------------------------------------------------------
/** L'alarme sonne entre 3 et 13 secondes, sans prévenir : l'heure ne sort jamais d'ici. */
export const ALARME = [3_000, 13_000] as const;
/** Un doigt déjà parti quand l'alarme sonne compte encore : le temps d'un aller-retour. */
const GRACE_ALARME = 180;
const MANCHES_COFFRE = 3;
function coffre(c: Contexte): Epreuve {
  const total = MANCHES_COFFRE;
  const somme = new Map(c.joueurs.map((j) => [j.id, 0]));
  let n = 0;
  let etape: "attente" | "monte" | "fini" = "attente";
  let debut = 0;
  let alarme = 0;
  let sonne = false;
  let sortis: [string, number][] = [];
  let issue: "alarme" | "vide" | null = null;
  let coinces: string[] = [];
  let termine = false;
  const dehors = (id: string) => sortis.some(([x]) => x === id);
  function manche() {
    n++;
    const cette = n;
    etape = "attente";
    issue = null;
    sonne = false;
    sortis = [];
    coinces = [];
    if (n > 1) c.dire("coffreTour");
    c.minuteur(null);
    c.dans(2600, () => {
      etape = "monte";
      debut = c.t();
      alarme = ALARME[0] + c.hasard() * (ALARME[1] - ALARME[0]);
      c.dans(alarme, () => {
        if (n !== cette || etape !== "monte") return;
        sonne = true;
        c.dans(GRACE_ALARME, () => n === cette && etape === "monte" && finir());
      });
      // Un joueur fictif se fixe une limite : les plus forts la mettent au bon endroit, les autres un peu partout.
      for (const j of c.joueurs) if (j.robot) c.dans(3200 + c.hasard() * (9500 - j.force * 3000), () => n === cette && sortir(j.id));
      // Qui est absent au départ n'entre pas dans le coffre.
      for (const j of c.joueurs) if (!j.enLigne) sortis.push([j.id, 0]);
      c.changer();
    });
    c.changer();
  }
  function sortir(id: string) {
    if (etape !== "monte" || dehors(id) || !somme.has(id)) return;
    sortis.push([id, butinA(Math.min(alarme, c.t() - debut))]);
    c.changer();
    if (sortis.length === c.joueurs.length) finir();
  }
  function finir() {
    etape = "fini";
    coinces = c.joueurs.filter((j) => !dehors(j.id)).map((j) => j.id);
    issue = coinces.length || sonne ? "alarme" : "vide";
    const nom = (id: string) => c.joueurs.find((j) => j.id === id)!.nom;
    for (const [id, g] of sortis) {
      somme.set(id, somme.get(id)! + g);
      c.noter(id, { butin: g });
    }
    for (const id of coinces) c.noter(id, { coince: 1 });
    if (coinces.length === 1) c.dire("alarmeUn", { a: nom(coinces[0]) });
    else if (coinces.length) c.dire("alarme", { n: coinces.length });
    else c.dire("vide", { n: Math.max(1, Math.round((alarme - (c.t() - debut)) / 1000)) });
    c.changer();
    c.dans(4800, () => (n < total ? manche() : ((termine = true), c.changer())));
  }
  manche();
  return {
    id: "coffre",
    vue: () => ({ id: "coffre", etape, n, total, depuis: etape === "monte" ? c.t() - debut : 0, sortis: [...sortis], ont: sortis.map(([id]) => id), issue, coinces, gains: etape === "fini" ? Object.fromEntries(sortis) : null }),
    prive: (id) => {
      const s = sortis.find(([x]) => x === id);
      return { id: "coffre", etat: etape === "attente" ? "attend" : s ? "sorti" : etape === "monte" ? "dedans" : "coince", mien: s?.[1] ?? 0 };
    },
    geste: (id, g) => g.type === "sortir" && sortir(id),
    presence: (id, la) => !la && sortir(id), // un téléphone qui s'éteint sort avec ce qu'il a
    gains: () => (termine ? somme : null),
  };
}

export const creerEpreuve: Record<IdEpreuve, (c: Contexte) => Epreuve> = { quiz, balance, poids, controle, qui, coffre, magot };

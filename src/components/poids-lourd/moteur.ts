/**
 * Le moteur du Poids lourd dans le navigateur : la boucle d'images, le combat (contre l'ordinateur, ou suivi d'un salon arbitré par
 * le serveur), la caméra, les commandes, les sons. Il ne connaît pas React : la page lui dit quoi montrer, il la prévient quand
 * le tableau change, quand quelqu'un sort, et quand le combat est fini.
 */
import { adresseVisage } from "@/components/figurines/visage-jeu";
import { dejaVu, marquerVu } from "@/components/jeux/aide";
import { habitDeSaison } from "@/components/site/periode";
import { INTRO, RECHARGE } from "@/lib/poids-lourd/melee";
import { avancer, CHUTES, creer, enJeu, IDS, lancerObjet, OBJETS, PAS, type Entree, type EtatLutteur, type Evenement, type IdLutteur, type Lutteur, type Melee, type TypeObjet } from "@/lib/poids-lourd/regles";
import { creerScene, type Camera } from "./scene";
import { jouerSon } from "./sons";

type Mode = "menu" | "choix" | "combat" | "fin";
export type Bouton = "frappe" | "saisir";
export type Sens = "gauche" | "droite" | "haut" | "bas";
/** Le geste utile maintenant : les premiers combats seulement (sauf « débats-toi »). */
export type Conseil = "bouger" | "charger" | "saisir" | "jeter" | "debattre";

/** Ce que montre la page pendant le combat ; un nouvel objet seulement quand quelque chose change. */
export type Tableau = {
  /** `k` : le numéro du lutteur (la même figurine peut être là deux fois). */
  rang: { k: number; id: IdLutteur; kg: number; dehors: boolean }[];
  lourd: number | null;
  /** Secondes avant que le bord tombe ; null : plus rien ne tombe. */
  secondes: number | null;
  alerte: boolean;
  /** Ce qui arrive à ma figurine (null : je regarde). */
  moi: EtatLutteur | null;
  /** Sorti du ring, je lance des objets. */
  public: boolean;
  conseil: Conseil | null;
};
export type Annonce = { titre: string; detail?: string; duree: number };
/** Un combat suivi : ce que le serveur envoie, déjà lissé (`creerSuivi`). */
export type Source = { melee: () => { m: Melee; intro: number } | null; evenements: () => Evenement[] };

type Envoyer = { entree: (e: Entree) => void; objet: (type: TypeObjet, x: number, z: number) => void };

export type Moteur = {
  /** Derrière les menus : un combat se joue tout seul, sans son. */
  menu: () => void;
  /** Le choix : la figurine tourne sur elle-même au milieu du ring. */
  vitrine: (id: IdLutteur) => void;
  /** Un combat contre l'ordinateur. */
  lancer: (moi: IdLutteur, adversaires: number) => void;
  /** Un combat à distance ; `moi` : mon numéro, null si on regarde. `couleurs` : celle de chaque lutteur, null pour l'ordinateur. */
  suivre: (source: Source, moi: number | null, envoyer: Envoyer, couleurs: (string | null)[]) => void;
  /** Le gagnant du dernier combat et sa ceinture, derrière l'écran de fin. */
  fete: () => void;
  /** Le manche au doigt, de -1 à 1. */
  diriger: (x: number, z: number) => void;
  tourner: (s: Sens, oui: boolean) => void;
  appuyer: (b: Bouton, oui: boolean) => void;
  relacher: () => void;
  choisirObjet: (t: TypeObjet) => void;
  /** Sorti du ring : l'ordinateur finit en accéléré (seulement contre lui). */
  passer: () => void;
  pause: (oui: boolean) => void;
  melee: () => Melee | null;
  arreter: () => void;
};

type Options = {
  toile: HTMLCanvasElement;
  racine: HTMLElement;
  /** Prêt à montrer ; `vignettes` : l'image de chaque objet à lancer. */
  surPret: (vignettes: Record<TypeObjet, string>) => void;
  surEchec: () => void;
  surTableau: (t: Tableau) => void;
  surAnnonce: (a: Annonce) => void;
  surSortie: (f: Lutteur, par: Lutteur | null) => void;
  /** Le combat contre l'ordinateur est fini (le gagnant a eu le temps de fêter). */
  surFin: (m: Melee) => void;
  surLegende: (texte: string) => void;
};

const COMBIEN = ["", "", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf"];
/** Le niveau de l'ordinateur : contre quelqu'un, et entre lui dans la démo. */
const NIVEAU = 0.45;
const NIVEAU_DEMO = 0.6;
/** Le côté du ring qui reste, selon le nombre de bords tombés, pour cadrer. */
const DEMI_VUE = [5.5, 4.35, 3.5, 3.2];

const melanger = (ids: readonly IdLutteur[]) =>
  ids
    .map((id) => ({ id, h: Math.random() }))
    .sort((a, b) => a.h - b.h)
    .map((x) => x.id);

export function demarrerMoteur(o: Options): Moteur | null {
  const premiere = creerScene(o.toile);
  if (!premiere) return null;
  let sc = premiere;
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const arret = new AbortController();
  const habit = habitDeSaison();

  let mode: Mode = "menu";
  let melee: Melee | null = null;
  /** Combien de combats ont été montés sur cette scène : une image fixe se refait quand il change. */
  let montes = 0;
  let source: Source | null = null;
  let envoyer: Envoyer | null = null;
  let couleurs: (string | null)[] | null = null;
  let moiK: number | null = null;
  let vitesse = 1;
  let intro = 0;
  let gel = 0;
  let finT = 0;
  let finSignalee = false;
  let enPause = false;
  let sortiT = 0;
  let recharge = 0;
  let objet: TypeObjet = "banane";
  let vise: { x: number; z: number } | null = null;
  let pretAvant = false;
  let pret = false;
  let image = 0;
  let derniere = 0;
  let reste = 0;
  let confettisT = 0;
  let tableauT = 0;
  let tableauAvant = "";
  let legendeT = 0;
  let bougeT = 0;
  let conseil: Conseil | null = null;

  const sens = { gauche: false, droite: false, haut: false, bas: false };
  const manche = { x: 0, z: 0 };
  const boutons = { frappe: false, saisir: false };
  // Un appui plus court qu'une image compte quand même.
  const brefs = { frappe: false, saisir: false };

  const moi = () => (moiK === null ? null : (melee?.lutteurs[moiK] ?? null));

  // --- Les figurines : deux pour le premier écran, les autres juste après ---
  const demandees = new Map<IdLutteur, Promise<void>>();
  const adresses = (id: IdLutteur) => [habit && adresseVisage(id, habit), adresseVisage(id)].filter(Boolean) as string[];
  function besoin(ids: readonly IdLutteur[]) {
    return Promise.all(
      ids.map((id) => {
        const p = demandees.get(id) ?? sc.charger(id, adresses(id), arret.signal);
        demandees.set(id, p);
        p.catch(() => demandees.delete(id));
        return p;
      }),
    );
  }
  const chargees = (m: Melee) => m.lutteurs.every((f) => sc.S.modeles[f.id]);

  function neuf(m: Melee | null) {
    melee = m;
    montes++;
    sc.nouveau();
    vitesse = 1;
    intro = gel = finT = reste = sortiT = recharge = 0;
    finSignalee = false;
    enPause = false;
    pretAvant = false;
    vise = null;
    conseil = null;
    tableauAvant = "";
    relacher();
  }
  function demo() {
    const pretes = IDS.filter((i) => sc.S.modeles[i]);
    moiK = null;
    source = null;
    neuf(creer({ ids: melanger(pretes.length >= 2 ? pretes : IDS), niveau: NIVEAU_DEMO }));
  }

  // --- Ce qui se passe sur le ring : sons, étincelles, messages ---
  function legende(texte: string) {
    if (sc.S.t < legendeT) return;
    legendeT = sc.S.t + 1.7;
    o.surLegende(texte);
  }
  const LEGENDES: Partial<Record<Evenement["type"], string>> = { prise: "Saisis", jet: "Jette-le dehors", alerte: "Le ring rétrécit", poulet: "Prends du poids", glisse: "Attention aux bananes" };

  function evenement(e: Evenement, m: Melee) {
    sc.evenement(e, moiK);
    if (mode === "menu") {
      if (e.type === "ruee" && (e.c ?? 0) > 0.5) legende("Charge");
      else if (e.type === "dehors" && e.par) legende("Sors quelqu'un, tu grossis");
      else if (LEGENDES[e.type]) legende(LEGENDES[e.type]!);
      return;
    }
    if (mode !== "combat") return;
    const je = moi();
    switch (e.type) {
      case "choc":
        jouerSon(e.chaise ? "chaiseCoup" : "choc", Math.min(1, e.force / 8));
        if (!source && !calme.matches && e.force > 4.5 && (e.a === je || e.b === je)) gel = 0.06;
        if (e.b === je) vibrer(30);
        break;
      case "boule":
        jouerSon("choc", 0.35);
        break;
      case "ruee":
        jouerSon("ruee", e.c ?? 0);
        if (e.f === je && (e.c ?? 0) > 0.35) marquerVu("poids:charger");
        break;
      case "prise":
        jouerSon("prise");
        if (e.a === je) marquerVu("poids:saisir");
        break;
      case "jet":
        jouerSon("jet");
        if (e.a === je) marquerVu("poids:jeter");
        break;
      case "corde":
        jouerSon("corde");
        if (!e.reste) o.surAnnonce({ titre: "Côté ouvert", duree: 1.1 });
        break;
      case "cordesTouche":
        if (e.v > 2.5) jouerSon("cordes");
        break;
      case "tapis":
      case "glisse":
      case "chaise":
      case "poulet":
      case "lance":
      case "libere":
      case "tuile":
        jouerSon(e.type);
        break;
      case "lutte":
        if (e.f === je) jouerSon("lutte");
        break;
      case "cordes":
        if (!e.n) break;
        jouerSon("gong");
        o.surAnnonce({ titre: e.etape < 3 ? `Round ${e.etape + 1}` : "Final", duree: 1.3 });
        break;
      case "alerte":
        jouerSon("alerte");
        if (e.k < 3) o.surAnnonce({ titre: "Au centre", duree: 1.3 });
        break;
      case "dehors":
        jouerSon("dehors");
        o.surSortie(e.f, e.par);
        if (e.f === je) {
          vibrer(80);
          o.surAnnonce({ titre: "Dehors", duree: 1.6 });
        } else if (e.par && e.par === je) {
          if (e.gain) jouerSon("grossir");
          o.surAnnonce({ titre: "Dehors", detail: e.gain ? `+${e.gain} kg` : undefined, duree: 1.3 });
        }
        break;
      case "fini":
        jouerSon("fin");
        if (m.vainqueur && !finT) finT = 0.0001;
        break;
    }
  }
  function vibrer(ms: number) {
    try {
      navigator.vibrate?.(ms);
    } catch {
      /* pas de vibreur : tant pis */
    }
  }

  // --- Ce que la page affiche ---
  /** Le geste à montrer : chacun jusqu'à ce qu'il ait servi une fois sur cet appareil ; se débattre, toujours. */
  function conseiller(m: Melee, f: Lutteur): Conseil | null {
    if (m.fini || intro > 0 || f.etat === "dehors" || f.etat === "chute") return null;
    if (f.etat === "leve") return "debattre";
    if (f.etat === "porte") return dejaVu("poids:jeter") ? null : "jeter";
    if (!dejaVu("poids:bouger")) {
      if (Math.hypot(f.vx, f.vz) > 1.5 && ++bougeT > 5) marquerVu("poids:bouger");
      return "bouger";
    }
    if (!dejaVu("poids:charger")) return "charger";
    const pres = m.lutteurs.some((x) => x !== f && enJeu(x) && !x.par && Math.hypot(x.x - f.x, x.z - f.z) < f.r + x.r + 0.6);
    return pres && !dejaVu("poids:saisir") ? "saisir" : null;
  }
  function tableau(m: Melee) {
    if (sc.S.t < tableauT) return;
    tableauT = sc.S.t + 0.12;
    const f = moi();
    const debout = m.lutteurs.filter((x) => x.etat !== "dehors");
    const lourd = debout.reduce<Lutteur | null>((a, x) => (!a || x.kg > a.kg ? x : a), null);
    const alerte = m.tuiles.some((t) => t.alerte && !t.tombe);
    const chute = CHUTES.find((t) => t > m.t);
    conseil = f ? conseiller(m, f) : null;
    const t: Tableau = {
      rang: m.lutteurs.map((x) => ({ k: x.k, id: x.id, kg: x.kg, dehors: x.etat === "dehors" })),
      lourd: lourd?.k ?? null,
      secondes: chute ? Math.ceil(chute - m.t) : null,
      alerte,
      moi: f?.etat ?? null,
      public: auPublic(m),
      conseil,
    };
    const cle = JSON.stringify(t);
    if (cle === tableauAvant) return;
    tableauAvant = cle;
    o.surTableau(t);
  }
  const auPublic = (m: Melee) => mode === "combat" && !m.fini && vitesse === 1 && sortiT > 1.5;

  // --- La caméra de chaque écran ---
  function camera(m: Melee): Camera {
    const l = o.racine.clientWidth || 1;
    const h = o.racine.clientHeight || 1;
    const large = l / h > 1.15;
    const court = h < 500;
    const cote = large && mode !== "combat" ? 0.3 : 0;
    const v = m.vainqueur;
    if (mode === "choix") return { x: 0, y: 0.75, z: 0, lacet: 0, pente: 0.2, dist: large ? 6.2 : 8.6, bas: large ? 0 : 0.36, gauche: cote, vite: 5 };
    if (mode === "fin" && v) {
      // La figurine et sa ceinture entières, quelle que soit sa taille.
      const H = sc.hauteur(v.id) * v.gros;
      return { x: v.x, y: H * 0.72, z: v.z, lacet: calme.matches ? 0 : Math.sin(sc.S.t * 0.25) * 0.35, pente: 0.17, dist: (H + 1.1) * (large ? 3.1 : 4.3), haut: large ? 0.06 : 0.1, bas: large ? 0 : 0.34, gauche: cote, vite: 2.4 };
    }
    if (finT && v) return { x: v.x, y: 0.6, z: v.z, lacet: 0, pente: 0.5, dist: large ? 10 : 13, gauche: cote, vite: 2.6 };
    if (mode === "combat" && intro > 1.1) return { x: 0, y: 0.8, z: 0, lacet: (intro - INTRO) * -0.35 - 0.25, pente: 0.24, dist: large ? 13 : 19, net: intro > INTRO - 0.05 };
    const tombes = m.anneaux ? (m.tuiles[(m.anneaux - 1) * 9].tombe ? m.anneaux : m.anneaux - 1) : 0;
    const pente = large ? 0.76 : 0.92;
    const menu = mode === "menu";
    const haut = menu ? (large ? 0.04 : 0.24) : large ? (court ? 0.02 : 0.1) : 0.15;
    const bas = menu ? (large ? 0.04 : 0.28) : large ? (auPublic(m) && !court ? 0.26 : 0.02) : 0.27;
    const f = moi();
    const suivi = f && f.etat !== "dehors" ? f : null;
    return {
      x: suivi ? suivi.x * 0.12 : 0,
      y: 0,
      z: suivi ? suivi.z * 0.08 : 0,
      lacet: 0,
      pente,
      dist: sc.distance(DEMI_VUE[tombes], pente, haut, bas) * (menu && large ? 1.12 : 1),
      haut,
      bas,
      gauche: menu && large ? 0.32 : 0,
      vite: 3.4,
    };
  }

  // --- Les commandes ---
  function entree(): Entree {
    const x = (sens.droite ? 1 : 0) - (sens.gauche ? 1 : 0);
    const z = (sens.bas ? 1 : 0) - (sens.haut ? 1 : 0);
    const l = Math.hypot(x, z) || 1;
    const e = { x: x || z ? x / l : manche.x, z: x || z ? z / l : manche.z, frappe: boutons.frappe || brefs.frappe, saisir: boutons.saisir || brefs.saisir };
    brefs.frappe = brefs.saisir = false;
    return e;
  }
  function relacher() {
    sens.gauche = sens.droite = sens.haut = sens.bas = false;
    manche.x = manche.z = 0;
    boutons.frappe = boutons.saisir = brefs.frappe = brefs.saisir = false;
  }

  // --- Une image ---
  function pas(ecoule: number) {
    const m = melee;
    if (!m) return;
    const reel = Math.min(0.1, ecoule);
    let dt = enPause ? 0 : reel;
    if (gel > 0) {
      gel -= reel;
      dt = 0;
    }
    if (finT) {
      finT += reel;
      if (finT < 1 && !source) dt *= 0.4;
    }
    const f = moi();
    if (mode === "combat" && f && !m.fini) {
      const e = entree();
      if (source) {
        // Pendant l'entrée en scène aussi : la charge tenue part au premier coup de cloche.
        if (f.etat !== "dehors") envoyer?.entree(e);
      } else if (dt) Object.assign(f.ent, e);
      if (f.etat === "dehors") sortiT += reel;
    }
    if (source) {
      const vu = source.melee();
      if (vu) {
        const avant = intro;
        intro = vu.intro;
        if (avant > 0 && intro <= 0 && m.t < 2) cloche();
      }
      for (const e of source.evenements()) evenement(e, m);
      // Une image perdue a pu emporter la fin : le combat, lui, dit qu'il est fini.
      if (m.fini && !finT) finT = 0.0001;
    } else if (intro > 0) {
      // Le combat attend que toutes les figurines soient là.
      if (dt && chargees(m)) {
        intro -= dt;
        if (intro <= 0) cloche();
      }
      dt = 0;
    }
    if (mode === "choix") m.lutteurs[0].angle += dt * 0.9;
    else if (!source && intro <= 0 && mode !== "fin") {
      reste += (mode === "combat" && !m.fini ? Math.min(0.25, dt && ecoule) : dt) * vitesse;
      let n = 0;
      while (reste > PAS && n++ < 28) {
        reste -= PAS;
        avancer(m, PAS);
        const evts = m.evts;
        m.evts = [];
        for (const e of evts) evenement(e, m);
      }
      if (n > 27) reste = 0;
    }
    if (recharge > 0) recharge -= reel;
    if (mode === "menu" && m.fini) {
      finT = finT || 0.001;
      if (finT > 3.4) demo();
    }
    if (mode === "combat") {
      tableau(m);
      if (finT > 1.7 && !finSignalee) {
        finSignalee = true;
        if (!source) o.surFin(m);
      }
    }
    dessiner(m, dt, reel);
  }
  function cloche() {
    o.surAnnonce({ titre: "Au combat", duree: 0.9 });
    jouerSon("gong");
  }

  function dessiner(m: Melee, dt: number, reel: number) {
    const fin = m.fini && (finT > 0.5 || mode === "fin");
    if (fin && m.vainqueur && !calme.matches && (confettisT -= reel) < 0) {
      confettisT = 0.09;
      sc.confettis(m.vainqueur.x, m.vainqueur.z, 4);
    }
    sc.S.calme = calme.matches;
    sc.rendre(m, {
      dt: mode === "fin" ? reel : dt * Math.min(vitesse, 2),
      dtReel: enPause ? 0 : reel,
      camera: enPause || !fixee ? camera(m) : { ...camera(m), net: true },
      joueur: mode === "combat" ? moiK : null,
      couleurs: source ? couleurs : null,
      fin,
      seul: mode === "choix" ? m.lutteurs[0].id : null,
      joie: fin ? 1 : intro > 0 ? 0.8 : 0.22,
      vise: auPublic(m) ? vise : null,
    });
    // La jauge de charge, la recharge et les pseudos suivent l'image, sans passer par la page.
    const f = moi();
    const c = mode === "combat" && f?.etat === "arme" ? f.c : 0;
    if (c >= 1 !== pretAvant) {
      pretAvant = c >= 1;
      if (pretAvant) jouerSon("pret");
    }
    o.racine.style.setProperty("--charge", `${Math.round(c * 100)}%`);
    o.racine.style.setProperty("--recharge", `${Math.round((1 - Math.max(0, recharge) / RECHARGE) * 100)}%`);
    if (mode === "combat")
      for (const n of o.racine.querySelectorAll<HTMLElement>("[data-pseudo]")) {
        const x = m.lutteurs[Number(n.dataset.pseudo)];
        if (!x) continue;
        const p = sc.dessus(x);
        n.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`;
        n.style.opacity = x.etat === "chute" ? "0" : "1";
      }
  }

  /** La finesse du dessin (points par point d'écran), du plus net au plus léger. */
  const FINESSES = [2, 1.5, 1, 0.75, 0.5];
  let moyenne = 16;
  let mesures = 0;
  function boucle(ms: number) {
    image = requestAnimationFrame(boucle);
    if (sc.logiciel) {
      // Sans carte graphique, le dessin prendrait tout l'appareil : huit images par seconde, plus légères, et le reste de la page répond.
      sc.S.leger = mode === "combat";
      sc.S.net = sc.S.leger ? 0.5 : 1;
      if (sc.S.leger && ms - derniere < 120) return;
    }
    const ecoule = Math.min(1, (ms - (derniere || ms)) / 1000);
    derniere = ms;
    if (!pret || sc.perdue()) return;
    if (enPause || (mode !== "combat" && !anime && (sc.logiciel || (moyenne > 60 && !plusLeger())))) return fixe();
    fixee = "";
    pas(ecoule);
    if (!sc.logiciel) mesurer(ecoule * 1000);
  }
  /** `?ring3d` garde les menus animés, même sans carte graphique (captures). */
  const anime = new URLSearchParams(location.search).has("ring3d");
  let fixee = "";
  /**
   * Rien ne bouge (pause, ou menu d'un appareil qui ne suivrait pas) : une seule image, refaite si l'écran change
   * de taille, si une figurine arrive ou si l'on montre autre chose. Les boutons répondent tout de suite.
   */
  function fixe() {
    if (!melee) return;
    const cle = [mode, enPause, montes, o.racine.clientWidth, o.racine.clientHeight, sc.S.net, Object.keys(sc.S.modeles).length].join();
    if (cle === fixee) return;
    fixee = cle;
    // La démo s'arrête en pleine bagarre plutôt qu'au coup de cloche.
    if (mode === "menu") while (melee.t < 5 && !melee.fini) avancer(melee, PAS);
    melee.evts = [];
    dessiner(melee, 0, 0);
  }
  const plusLeger = () => FINESSES.find((f) => f < Math.min(sc.S.net, window.devicePixelRatio || 1));
  /** Un appareil lent dessine moins fin plutôt que de saccader : tout de suite s'il est très lent, après un moment sinon. */
  function mesurer(duree: number) {
    // Revenir sur l'onglet laisse un grand trou : il ne dit rien de l'appareil.
    if (duree >= 1000) return;
    moyenne += (duree - moyenne) * (duree > 60 ? 0.2 : 0.03);
    const suivante = plusLeger();
    if (!suivante || ++mesures < (moyenne > 60 ? 8 : 90) || moyenne < 23) return;
    sc.S.net = suivante;
    mesures = 0;
    moyenne = 16;
  }

  // --- Sorti du ring : on vise le tapis et on lance ---
  function viser(e: PointerEvent) {
    const r = o.toile.getBoundingClientRect();
    const p = sc.viser(e.clientX - r.left, e.clientY - r.top);
    return p && Math.max(Math.abs(p.x), Math.abs(p.z)) < 5.4 ? p : null;
  }
  o.toile.addEventListener("pointermove", (e) => melee && auPublic(melee) && (vise = viser(e)), { signal: arret.signal });
  o.toile.addEventListener(
    "pointerdown",
    (e) => {
      const m = melee;
      const f = moi();
      if (!m || !f || !auPublic(m) || recharge > 0) return;
      const p = viser(e);
      if (!p) return;
      vise = p;
      recharge = RECHARGE;
      if (source) envoyer?.objet(objet, p.x, p.z);
      else lancerObjet(m, objet, p.x, p.z, f);
    },
    { signal: arret.signal },
  );
  // Le téléphone a repris la carte graphique (application quittée longtemps) : on refait la scène au retour.
  o.toile.addEventListener("webglcontextlost", (e) => e.preventDefault(), { signal: arret.signal });
  o.toile.addEventListener(
    "webglcontextrestored",
    () => {
      const s = creerScene(o.toile);
      if (!s) return o.surEchec();
      s.S.net = sc.S.net;
      sc = s;
      fixee = "";
      demandees.clear();
      if (melee) sc.reprendre(melee);
      void besoin(IDS).catch(() => {});
    },
    { signal: arret.signal },
  );

  const moteur: Moteur = {
    menu() {
      if (mode === "menu" && melee && !source) return;
      mode = "menu";
      demo();
    },
    vitrine(id) {
      void besoin([id]).catch(() => {});
      mode = "choix";
      source = null;
      moiK = 0;
      neuf(creer({ ids: [id], joueurs: [0] }));
      Object.assign(melee!.lutteurs[0], { x: 0, z: 0, angle: 0 });
    },
    lancer(id, adversaires) {
      const ids = [id, ...melanger(IDS.filter((i) => i !== id)).slice(0, adversaires)];
      void besoin(ids).catch(() => {});
      mode = "combat";
      source = null;
      moiK = 0;
      neuf(creer({ ids, joueurs: [0], niveau: NIVEAU }));
      intro = INTRO;
      bougeT = 0;
      o.surAnnonce({ titre: `${COMBIEN[ids.length]} sur le ring`, duree: 1.5 });
    },
    suivre(s, k, e, teintes) {
      void besoin(IDS).catch(() => {});
      mode = "combat";
      moiK = k;
      envoyer = e;
      couleurs = teintes;
      source = s;
      const vu = s.melee();
      neuf(vu?.m ?? null);
      if (!vu) return attendre(s);
      intro = vu.intro;
      sc.reprendre(vu.m);
      if (intro > 1) o.surAnnonce({ titre: `${COMBIEN[vu.m.lutteurs.length]} sur le ring`, duree: 1.5 });
    },
    fete() {
      if (!melee?.vainqueur) return moteur.menu();
      mode = "fin";
      source = null;
      moiK = null;
      finT = finT || 1;
    },
    diriger(x, z) {
      manche.x = x;
      manche.z = z;
    },
    tourner(s, oui) {
      sens[s] = oui;
    },
    appuyer(b, oui) {
      boutons[b] = oui;
      if (oui) brefs[b] = true;
    },
    relacher,
    choisirObjet(t) {
      objet = t;
    },
    passer() {
      vitesse = 8;
      tableauT = 0;
    },
    pause(oui) {
      enPause = oui;
      if (oui) relacher();
    },
    melee: () => melee,
    arreter() {
      arret.abort();
      cancelAnimationFrame(image);
      cancelAnimationFrame(attente);
    },
  };
  /** La première image du serveur n'est pas encore là : on commence dès qu'elle arrive. */
  let attente = 0;
  function attendre(s: Source) {
    attente = requestAnimationFrame(() => {
      if (source !== s) return;
      if (s.melee() && envoyer) moteur.suivre(s, moiK, envoyer, couleurs ?? []);
      else attendre(s);
    });
  }

  const premieres = melanger(IDS).slice(0, 2);
  void Promise.all([besoin(premieres), Promise.race([document.fonts.load('40px "Bowlby One"').catch(() => {}), new Promise((ok) => setTimeout(ok, 1500))])]).then(
    () => {
      if (arret.signal.aborted) return;
      sc.peindre();
      const vignettes = Object.fromEntries(OBJETS.map((t) => [t, sc.vignette(t, "#3a1440")])) as Record<TypeObjet, string>;
      pret = true;
      o.surPret(vignettes);
      // Les autres un peu après : la page s'affiche vite même en 4G lente. Une fois là, la démo repart à neuf.
      const t = setTimeout(() => {
        void besoin(IDS).then(
          () => mode === "menu" && !source && !arret.signal.aborted && demo(),
          () => {},
        );
      }, 1500);
      arret.signal.addEventListener("abort", () => clearTimeout(t));
    },
    () => {
      if (!arret.signal.aborted) o.surEchec();
    },
  );
  image = requestAnimationFrame(boucle);
  return moteur;
}

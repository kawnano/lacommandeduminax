/**
 * Le moteur de La lucarne dans le navigateur : la boucle d'images, le match (solo contre l'ordinateur, ou suivi d'un duel
 * arbitré par le serveur), la caméra, les sons. Il ne connaît pas React : la page lui dit quoi montrer, il la prévient
 * quand le tableau change (`surTableau`) et quand le match est fini (`surFin`).
 */
import { creerIA, creerMatch, ENTREE_VIDE, IDS_DE_BASE, PAS, pas, TERRAIN as T, type Entree, type Evenement, type IdFigurine, type Match } from "@/lib/lucarne/regles";
import { habitDeSaison } from "@/components/site/periode";
import { sansHabit } from "@/lib/figurines";
import { adresseVisage } from "@/components/figurines/visage-jeu";
import { creerScene, type Marque, type ModeScene, type Toiles } from "./scene";
import { jouerSon } from "./sons";

export type Tableau = { buts: [number, number]; secondes: number; butEnOr: boolean; jauges: [number, number] };

/** Un duel suivi : le match tel que le serveur l'envoie (déjà interpolé), et les événements reçus depuis la dernière image. */
export type Source = { match: (maintenant: number) => Match | null; evenements: () => Evenement[] };

export type Touche = "g" | "d" | "saut" | "frappe" | "pouvoir";

/** Les gestes clés que la démo de l'accueil montre en deux ou trois mots, au moment où ils arrivent. */
export type GesteDemo = "but" | "tete" | "frappe" | "pouvoir";
/** Les gestes de la première partie, montrés juste avant qu'ils servent. */
export type GesteIndice = "frappe" | "saut" | "pouvoir";

export type Moteur = {
  /** Derrière les menus : deux figurines jouent seules, sans son. */
  menu: () => void;
  /** Le choix de la figurine : elle tourne sur elle-même au milieu du terrain (en ombre si elle n'est pas encore gagnée). */
  vitrine: (id: IdFigurine, verrou?: boolean) => void;
  /** Un match contre l'ordinateur, de ce niveau (0 à 1). */
  lancer: (moi: IdFigurine, autre: IdFigurine, niveau: number) => void;
  /** Un duel : la source donne le match, `moi` dit quel joueur je suis, `envoyer` part au serveur à chaque appui. */
  suivre: (source: Source, moi: 0 | 1, envoyer: (e: Entree) => void, marques: [Marque, Marque]) => void;
  appuyer: (t: Touche, oui: boolean) => void;
  pause: (oui: boolean) => void;
  /** Le match en cours (solo), pour l'écran de fin et les tests. */
  match: () => Match | null;
  /** L'écran a changé de taille, ou les boutons tactiles sont apparus. */
  mesurer: () => void;
  arreter: () => void;
};

type Options = {
  toiles: Toiles;
  racine: HTMLElement;
  tactile: () => boolean;
  surPret: () => void;
  surEchec: () => void;
  surTableau: (t: Tableau) => void;
  surFin: (m: Match) => void;
  surDemo?: (g: GesteDemo) => void;
  surIndice?: (g: GesteIndice) => void;
};

/** Les figurines chargées d'avance (celles de départ) ; les autres se chargent quand on les choisit ou qu'on les affronte. */
const TOUTES = IDS_DE_BASE;

export function demarrerMoteur(o: Options): Moteur | null {
  const premiere = creerScene(o.toiles);
  if (!premiere) return null;
  let sc = premiere;
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const arret = new AbortController();
  let mode: ModeScene = "menu";
  let match: Match | null = null;
  let solo = false;
  let source: Source | null = null;
  let moi: 0 | 1 = 0;
  let envoyer: ((e: Entree) => void) | null = null;
  let marques: [Marque, Marque] | null = null;
  let entree: Entree = { ...ENTREE_VIDE };
  let enPause = false;
  /** En pause, une seule image, refaite si quelque chose change : le téléphone ne chauffe pas derrière le menu. */
  let figee = false;
  let finSignalee = false;
  let vitrine: { id: IdFigurine; x: number; verrou: boolean } | null = null;
  let tableauAvant = "";
  let pret = false;
  let image = 0;
  let derniere = 0;
  let reste = 0;
  let derniereLegende = -10;
  let indicesVus = new Set<GesteIndice>();

  const habit = habitDeSaison();
  const adresses = (id: IdFigurine) => [habit && !sansHabit(id) && adresseVisage(id, habit), adresseVisage(id)].filter(Boolean) as string[];

  function mesurer() {
    figee = false;
    const panneau = o.racine.querySelector(".lu-bas");
    const limite = panneau ? panneau.getBoundingClientRect().top - o.racine.getBoundingClientRect().top : undefined;
    sc.mesurer(o.racine.clientWidth, o.racine.clientHeight, mode, o.tactile(), limite);
  }

  let ordreDemo: IdFigurine[] | null = null;
  const premiers: IdFigurine[] = [...TOUTES].sort(() => Math.random() - 0.5).slice(0, 2);
  const demandees = new Set<IdFigurine>();
  function besoin(ids: IdFigurine[]) {
    const neuves = ids.filter((i) => !demandees.has(i) && !sc.aLeModele(i));
    if (!neuves.length) return;
    neuves.forEach((i) => demandees.add(i));
    void sc.charger(neuves, adresses, arret.signal, calme.matches).then(
      () => void (figee = false),
      () => neuves.forEach((i) => demandees.delete(i)),
    );
  }
  function demo() {
    // Le premier match de démonstration se joue avec les deux figurines chargées en premier.
    // Ensuite, deux figurines au hasard parmi celles déjà chargées.
    const pretes = TOUTES.filter((i) => sc.aLeModele(i)).sort(() => Math.random() - 0.5);
    const ids = ordreDemo ?? (pretes.length >= 2 ? pretes : premiers);
    ordreDemo = null;
    match = creerMatch(ids[0], ids[1], { duree: 9999 });
    match.joueurs[0].ia = creerIA(0.55);
    match.joueurs[1].ia = creerIA(0.55);
    match.etat = "jeu";
    solo = true;
    source = null;
  }

  function signalerTableau(m: Match) {
    const [a, b] = m.joueurs;
    const t: Tableau = { buts: [a.buts, b.buts], secondes: Math.ceil(m.temps), butEnOr: m.butEnOr, jauges: [Math.round(a.jauge * 50) / 50, Math.round(b.jauge * 50) / 50] };
    const cle = JSON.stringify(t);
    if (cle === tableauAvant) return;
    tableauAvant = cle;
    o.surTableau(t);
  }

  // La démo de l'accueil dit ce qui se passe : un but passe toujours, le reste pas plus d'une fois toutes les 2,5 s.
  const LEGENDES: Partial<Record<Evenement["type"], GesteDemo>> = { but: "but", tete: "tete", frappe: "frappe", pouvoir: "pouvoir" };
  function legende(e: Evenement, t: number) {
    const g = LEGENDES[e.type];
    if (!g || !o.surDemo || (g !== "but" && t - derniereLegende < 2.5)) return;
    derniereLegende = t;
    o.surDemo(g);
  }

  /** La première partie : le geste à faire, quand le moment arrive (une fois par match ; la page sait s'il a déjà été vu). */
  function indices(m: Match) {
    if (!o.surIndice || m.etat !== "jeu") return;
    const p = m.joueurs[0];
    const b = m.ballons.find((x) => !x.leurre);
    const signaler = (g: GesteIndice) => {
      if (indicesVus.has(g)) return;
      indicesVus.add(g);
      o.surIndice?.(g);
    };
    if (p.jauge >= 1) signaler("pouvoir");
    if (!b) return;
    const dx = (b.x - p.x) * p.cote;
    if (dx > -0.3 && dx < 2.2 && b.y < 1.4) signaler("frappe");
    else if (Math.abs(b.x - p.x) < 2 && b.y > (p.cou + p.rt) * p.echelle + 0.5 && b.y < 5 && b.vy < 0) signaler("saut");
  }

  function evenement(e: Evenement) {
    sc.effet(e);
    if (mode === "menu") legende(e, performance.now() / 1000);
    if (mode !== "match") return;
    jouerSon(e.type, e);
    if (e.type === "but" && match) {
      const mien = match.joueurs[moi].cote === e.cote;
      jouerSon(mien ? "but" : "encaisse");
      if (o.tactile() && "vibrate" in navigator) {
        try {
          navigator.vibrate(mien ? [40, 40, 80] : 60);
        } catch {
          /* pas de vibreur : tant pis */
        }
      }
    }
  }

  function boucle(ms: number) {
    image = requestAnimationFrame(boucle);
    const t = ms / 1000;
    const ecoule = t - (derniere || t);
    // Les effets avancent d'au plus 1/20 s par image ; le match, lui, garde l'heure même quand les images se font rares
    // (téléphone lent) : il rattrape jusqu'à 1/4 s d'un coup.
    const dt = Math.min(0.05, ecoule);
    const dtMatch = Math.min(0.25, ecoule);
    derniere = t;
    // La carte graphique reprise par le téléphone : le match attend la scène neuve (webglcontextrestored) au lieu de se jouer sans joueurs.
    if (!pret || sc.perdue()) return;
    if (enPause && figee) return;
    figee = enPause;
    if (source) {
      const m = source.match(Date.now());
      if (m) {
        besoin([m.joueurs[0].id, m.joueurs[1].id]);
        match = m;
        for (const e of source.evenements()) evenement(e);
        sc.avancer(m, dt, true);
        signalerTableau(m);
      }
    } else if (match && solo && !enPause && !(calme.matches && mode === "menu")) {
      reste += dtMatch;
      while (reste >= PAS) {
        pas(match, PAS);
        reste -= PAS;
      }
      for (const e of match.evenements) evenement(e);
      match.evenements.length = 0;
      sc.avancer(match, dt, mode !== "vitrine");
      if (mode === "match") {
        signalerTableau(match);
        indices(match);
        if (match.fini && !finSignalee) {
          finSignalee = true;
          o.surFin(match);
        }
      } else if (match.fini) demo();
    } else sc.avancer(null, dt, false);
    if (vitrine) sc.centrer(vitrine.x, dt);
    sc.dessiner(mode === "vitrine" ? null : match, t, { annonces: mode === "match", calme: calme.matches, vitrine: mode === "vitrine" ? vitrine : null, marques: source ? marques : null });
  }

  function poserEntree(e: Entree) {
    entree = e;
    if (source) envoyer?.(e);
    else if (match && mode === "match") Object.assign(match.joueurs[0].entree, e);
  }

  // Le téléphone a repris la carte graphique (application quittée longtemps) : on refait la scène au retour.
  o.toiles.gl.addEventListener("webglcontextlost", (e) => e.preventDefault(), { signal: arret.signal });
  o.toiles.gl.addEventListener(
    "webglcontextrestored",
    () => {
      const neuve = creerScene(o.toiles);
      if (!neuve) return o.surEchec();
      sc = neuve;
      demandees.clear();
      mesurer();
      if (match) besoin([match.joueurs[0].id, match.joueurs[1].id]);
      if (vitrine) besoin([vitrine.id]);
      besoin([...TOUTES]);
    },
    { signal: arret.signal },
  );

  const moteur: Moteur = {
    menu() {
      mode = "menu";
      vitrine = null;
      source = null;
      enPause = false;
      demo();
      mesurer();
    },
    vitrine(id, verrou = false) {
      besoin([id]);
      mode = "vitrine";
      vitrine = { id, x: T.L / 2, verrou };
      mesurer();
    },
    lancer(a, b, niveau) {
      besoin([a, b]);
      mode = "match";
      vitrine = null;
      source = null;
      solo = true;
      moi = 0;
      enPause = false;
      finSignalee = false;
      tableauAvant = "";
      indicesVus = new Set();
      sc.vider();
      match = creerMatch(a, b);
      match.joueurs[1].ia = creerIA(niveau);
      poserEntree({ ...ENTREE_VIDE });
      mesurer();
      sc.centrer(T.L / 2, null);
    },
    suivre(s, qui, f, noms) {
      mode = "match";
      vitrine = null;
      source = s;
      solo = false;
      moi = qui;
      envoyer = f;
      marques = noms;
      enPause = false;
      tableauAvant = "";
      sc.vider();
      entree = { ...ENTREE_VIDE };
      mesurer();
      sc.centrer(T.L / 2, null);
    },
    appuyer(t, oui) {
      if (entree[t] === oui) return;
      poserEntree({ ...entree, [t]: oui });
    },
    pause(oui) {
      enPause = oui;
      figee = false;
      if (oui) poserEntree({ ...ENTREE_VIDE });
    },
    match: () => match,
    mesurer,
    arreter() {
      arret.abort();
      cancelAnimationFrame(image);
      sc.detruire();
    },
  };

  // Les deux figurines du premier écran d'abord (la page est prête), puis les autres un peu plus tard, sans se presser :
  // la page s'affiche vite même en 4G lente. Une figurine qu'on choisit ou qu'on affronte se charge tout de suite.
  ordreDemo = premiers;
  void sc.charger(premiers, adresses, arret.signal, calme.matches).then(
    () => {
      if (arret.signal.aborted) return;
      pret = true;
      o.surPret();
      const t = setTimeout(() => besoin([...TOUTES]), 4000);
      arret.signal.addEventListener("abort", () => clearTimeout(t));
    },
    () => {
      if (!arret.signal.aborted) o.surEchec();
    },
  );
  image = requestAnimationFrame(boucle);
  return moteur;
}

import { dejaVu, marquerVu } from "@/components/jeux/aide";
import { jouerEffet } from "@/components/son/effets";
import { reglages } from "@/components/son/reglages";
import { MESURES, REGLES, SUJETS, type ClassementPlus, type IdSujet, type Poids, type ReponseDTO, type TourDemo, type TourDTO } from "@/lib/plus-ou-moins";
import type { Resultat } from "@/lib/types";
import { arreterPlus, commencerPlus, repondrePlus } from "@/server/plus-ou-moins/actions";

/**
 * Le meneur de jeu : l'enchaînement d'une partie (et de la démo) dans le temps, hors de React. L'écran lit `vue()` et se redessine
 * à chaque changement ; le chrono, lui, s'écrit à chaque image par `surTemps`.
 */

/* ---------- Gardé sur l'appareil : le sujet choisi, et le record de qui joue sans compte ---------- */
const MEMOIRE = "plus-ou-moins";
const INDICE = "plus:repondre";
type Memo = { sujet: IdSujet; record: number };
function lireMemo(): Memo {
  try {
    const m = JSON.parse(localStorage.getItem(MEMOIRE) ?? "{}") as Partial<Memo>;
    return { sujet: SUJETS.find((s) => s.id === m.sujet)?.id ?? "tout", record: typeof m.record === "number" ? m.record : 0 };
  } catch {
    return { sujet: "tout", record: 0 };
  }
}
function garderMemo(suite: Partial<Memo>) {
  try {
    localStorage.setItem(MEMOIRE, JSON.stringify({ ...lireMemo(), ...suite }));
  } catch {
    /* navigation privée : tant pis */
  }
}

export type Choix = "plus" | "moins";
export type Fin = {
  /** La comparaison perdue. */
  tour: TourDTO;
  valeur: number;
  tard: boolean;
  kilos: number;
  record: boolean;
  classement: ClassementPlus | null;
};
export type Vue = {
  phase: "accueil" | "jeu" | "fin";
  sujet: IdSujet;
  /** Le record de cet appareil, sans compte. */
  record: number;
  /** Change à chaque nouvelle paire de cartes. */
  paire: number;
  tour: TourDTO | null;
  /** La carte de gauche est celle qui était à droite. */
  glisse: boolean;
  /** On peut répondre. */
  ouvert: boolean;
  choix: Choix | null;
  /** La valeur de la seconde carte, une fois connue ; `juge` : le compteur a fini de monter. */
  verdict: { juste: boolean; valeur: number } | null;
  juge: boolean;
  kilos: number;
  disques: Poids[];
  pose: "tient" | "force" | "lache";
  /** Le temps presse. */
  presse: boolean;
  bulle: string | null;
  message: string | null;
  /** Une partie se prépare. */
  attente: boolean;
  /** À la toute première partie sur l'appareil : quoi faire, jusqu'à la première réponse. */
  indice: boolean;
  fin: Fin | null;
};

const REPLIQUES = {
  debut: ["Charge.", "Vas-y.", "On chauffe."],
  bien: ["Encore.", "Léger.", "Ça passe.", "Rajoute.", "Facile."],
  lourd: ["Ah, ça pèse.", "Ça brûle.", "Serré."],
  vite: ["Vite.", "Mes bras."],
  rate: ["Mon dos.", "Aïe.", "Pas mes orteils."],
  tard: ["Trop long."],
  record: ["Quel homme."],
};
const dire = (liste: keyof typeof REPLIQUES) => REPLIQUES[liste][Math.floor(Math.random() * REPLIQUES[liste].length)];

/** Le compteur monte jusqu'à la bonne valeur. */
export const MONTEE_MS = 850;
const ESSAIS = 3;

/** Ce qui repart de zéro à chaque écran. */
const VIDE: Omit<Vue, "sujet" | "record"> = {
  phase: "accueil",
  paire: 0,
  tour: null,
  glisse: false,
  ouvert: false,
  choix: null,
  verdict: null,
  juge: false,
  kilos: REGLES.barreVide,
  disques: [],
  pose: "tient",
  presse: false,
  bulle: null,
  message: null,
  attente: false,
  indice: false,
  fin: null,
};

export type Meneur = ReturnType<typeof creerMeneur>;

/** `monRecord` : celui de mon compte, au classement ; 0 sans compte ou sans partie. */
export function creerMeneur(demos: Record<IdSujet, TourDemo[]>, monRecord = 0) {
  // Mon record avant la partie : « Record » se mérite, la première barre n'en bat aucun.
  let aBattre = monRecord;
  let vue: Vue = { ...VIDE, sujet: "tout", record: 0, tour: demos.tout[0] };
  let partie: string | null = null;
  let reste: number = REGLES.temps;
  /** Annule les suites prévues quand on change d'écran. */
  let acte = 0;
  let calme = false;
  /** On a touché la flèche en pleine partie : la barre se pose, et on montre le résultat. */
  let rendu = false;
  const abonnes = new Set<() => void>();
  let ecrireTemps: ((reste: number) => void) | null = null;

  const changer = (suite: Partial<Vue>) => {
    vue = { ...vue, ...suite };
    abonnes.forEach((f) => f());
  };
  const plusTard = (ms: number, f: () => void) => {
    const a = acte;
    setTimeout(() => a === acte && f(), ms);
  };
  const vibrer = (x: number | number[]) => {
    if (reglages().effets) navigator.vibrate?.(x);
  };

  function montrer(tour: TourDTO) {
    reste = REGLES.temps;
    changer({ tour, glisse: vue.tour?.b.id === tour.a.id, paire: vue.paire + 1, ouvert: true, choix: null, verdict: null, juge: false, presse: false, pose: "tient", message: null });
    ecrireTemps?.(reste);
    if (rendu) void repondre(null);
  }

  // ——— La démo de l'accueil : le vrai jeu, qui répond tout seul ———

  function demo() {
    acte++;
    partie = null;
    rendu = false;
    const tours = demos[vue.sujet];
    changer({ ...VIDE, paire: vue.paire, tour: null });
    if (calme) return changer({ tour: tours[0], paire: vue.paire + 1, disques: [10, 20, 20, 30], kilos: 180 });
    const jouer = (i: number) => {
      const t = tours[i];
      montrer(t);
      changer({ ouvert: false });
      const vrai = t.reponse > t.valeur;
      const juste = i < tours.length - 1;
      plusTard(1250, () => changer({ choix: vrai === juste ? "plus" : "moins" }));
      plusTard(1750, () => changer({ verdict: { juste, valeur: t.reponse } }));
      plusTard(1750 + MONTEE_MS, () => {
        if (!juste) {
          changer({ juge: true, pose: "lache" });
          return plusTard(2400, demo);
        }
        changer({ juge: true, disques: [...vue.disques, t.poids], kilos: vue.kilos + t.poids });
        plusTard(1050, () => jouer(i + 1));
      });
    };
    jouer(0);
  }

  // ——— La partie ———

  async function lancer() {
    if (vue.attente) return;
    changer({ attente: true, message: null });
    const r = await commencerPlus(vue.sujet).catch(() => null);
    if (!r?.ok) return changer({ attente: false, message: r?.message ?? "Pas de réseau. Réessaie." });
    acte++;
    rendu = false;
    partie = r.donnees.partie;
    changer({ ...VIDE, phase: "jeu", paire: vue.paire, tour: null, bulle: dire("debut"), indice: !dejaVu(INDICE) });
    montrer(r.donnees.tour);
  }

  /** Envoie la réponse, en insistant un peu si le réseau tousse : le serveur redonne le même verdict. */
  async function demander(n: number, choix: Choix | null): Promise<Resultat<ReponseDTO> | null> {
    for (let essai = 1; ; essai++) {
      const r = await repondrePlus({ partie: partie!, n, reponse: choix }).catch(() => null);
      if (r || essai === ESSAIS) return r;
      await new Promise((f) => setTimeout(f, 700));
    }
  }

  async function repondre(choix: Choix | null) {
    const { tour } = vue;
    if (vue.phase !== "jeu" || !vue.ouvert || !tour) return;
    const a = acte;
    if (vue.indice) marquerVu(INDICE);
    changer({ ouvert: false, choix, message: null, presse: false, indice: false });
    const r = await demander(tour.n, choix);
    if (a !== acte) return;
    if (!r?.ok) {
      // Le serveur a redémarré : la partie n'existe plus. Sinon, le réseau est tombé : on garde la carte et on réessaie.
      if (r?.erreur === "INTROUVABLE") return changer({ message: "La partie s'est perdue. Quitte et relance." });
      reste = Math.max(reste, 3);
      return changer({ ouvert: true, choix: null, message: "Pas de réseau. Réessaie." });
    }
    const { juste, valeur, kilos, suite, fin } = r.donnees;
    // Les images d'après, pendant que le compteur monte.
    for (const c of suite ? [suite.a, suite.b] : []) if (c.image) new Image().src = c.image;
    changer({ verdict: { juste, valeur } });
    plusTard(calme ? 0 : MONTEE_MS, () => {
      if (juste && suite) {
        changer({ juge: true, pose: "tient", kilos, disques: [...vue.disques, tour.poids], bulle: tour.poids >= 30 ? dire("lourd") : tour.n % 2 ? null : dire("bien") });
        jouerEffet("disque");
        vibrer(18);
        return plusTard(calme ? 900 : 1050, () => montrer(suite));
      }
      changer({ juge: true, pose: "lache", bulle: rendu ? null : dire(choix ? "rate" : "tard") });
      plusTard(330, () => {
        jouerEffet("fracas");
        vibrer([60, 60, 120]);
      });
      plusTard(calme || rendu ? 1200 : 2100, () => {
        acte++;
        partie = null;
        // Sans compte, le record reste sur l'appareil.
        const sansCompte = !fin?.classement.connecte;
        const record = sansCompte ? tour.n > 0 && kilos > vue.record : fin.record === true;
        if (sansCompte && record) garderMemo({ record: kilos });
        const avant = sansCompte ? vue.record : aBattre;
        if (record) aBattre = kilos;
        changer({ phase: "fin", bulle: record && avant > 0 && kilos > 200 ? dire("record") : null, record: sansCompte && record ? kilos : vue.record, fin: { tour, valeur, tard: !choix && !rendu, kilos, record: record && avant > 0, classement: fin?.classement ?? null } });
      });
    });
  }

  // ——— Le temps : arrêté tant qu'une feuille est ouverte (réglages) ou que l'onglet est caché ———

  let image = 0;
  let avant = 0;
  function battre(m: number) {
    const dt = Math.min(0.1, (m - avant) / 1000);
    avant = m;
    if (vue.phase === "jeu" && vue.ouvert && !document.hidden && !document.querySelector("dialog[open]")) {
      const seconde = Math.ceil(reste);
      reste = Math.max(0, reste - dt);
      ecrireTemps?.(reste);
      if (reste <= 3 && !vue.presse) changer({ presse: true, pose: "force", bulle: dire("vite") });
      if (reste <= 3 && Math.ceil(reste) < seconde && reste > 0) jouerEffet("tic");
      if (reste === 0) void repondre(null);
    }
    image = requestAnimationFrame(battre);
  }

  return {
    vue: () => vue,
    abonner(f: () => void) {
      abonnes.add(f);
      return () => {
        abonnes.delete(f);
      };
    },
    /** Écrit le temps qui reste, à chaque image. */
    surTemps(f: ((reste: number) => void) | null) {
      ecrireTemps = f;
      f?.(reste);
    },
    /** À l'arrivée sur la page ; rend de quoi tout arrêter. */
    demarrer() {
      calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
      image = requestAnimationFrame(battre);
      vue = { ...vue, ...lireMemo() };
      demo();
      return () => {
        acte++;
        cancelAnimationFrame(image);
        if (partie) void arreterPlus(partie).catch(() => {});
        partie = null;
      };
    },
    choisirSujet(s: IdSujet) {
      garderMemo({ sujet: s });
      changer({ sujet: s });
      demo();
    },
    lancer,
    repondre,
    /**
     * Retour à l'accueil. En pleine partie, dès qu'un disque est chargé : la barre se pose et le résultat s'affiche (les kilos
     * comptent) ; un second appui, si le réseau ne répond pas, ramène à l'accueil.
     */
    quitter() {
      if (vue.phase === "jeu" && partie && !rendu && vue.disques.length) {
        rendu = true;
        if (vue.ouvert) void repondre(null);
        return;
      }
      if (partie) void arreterPlus(partie).catch(() => {});
      demo();
    },
  };
}

/** « Plus vieux », « Plus long »… : le mot du bouton pour cette question. */
export const motDe = (tour: TourDTO, choix: Choix) => MESURES[tour.mesure][choix];

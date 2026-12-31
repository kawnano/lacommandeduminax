import "server-only";
import { randomInt } from "node:crypto";
import {
  CHOIX_RYTHME,
  CHUTE_MS,
  DESCENDRE,
  JOKERS,
  LECTURE_MS,
  MAX_JOUEURS_ETAGE,
  NB_ETAGES,
  REGLAGES_ETAGE_DEFAUT,
  SECURITE,
  SERVICE_MS,
  SUSPENSE_MS,
  TOUS_ONT_VOTE_MS,
  TRAJET_MS,
  decision,
  etageSur,
  gainA,
  niveauEtage,
  tempsEtage,
  type AnnonceEtage,
  type FinEtage,
  type Joker,
  type JoueurEtageVue,
  type PhaseEtage,
  type ReglagesEtage,
  type VueEtage,
} from "@/lib/etage";
import { couleurLibre } from "@/lib/joueurs";
import type { CodeErreur } from "@/lib/types";
import { noterPartie, rangs } from "../../activite/service";
import { codeLibre, declarerCodes } from "../codes";
import { declarerParties } from "../parties";
import type { Identite } from "../moteur";
import { choisir } from "../questions/tirage";
import type { NiveauQuestion, Question as QuestionQuiz, ThemeQuestion } from "../questions/types";
import { noterVue, vuesDe } from "../questions/vues";

/**
 * Les cabines de Dernier étage (docs/design/quiz-paliers/README.md), tenues dans la mémoire du serveur comme les salons
 * de La balance : un seul processus arbitre tout (questions, chrono, votes, étages) et pousse à chaque joueur sa vue.
 * Les votes des autres restent cachés jusqu'au verrou, la bonne réponse jusqu'à la révélation. Un redémarrage du site
 * ferme les salons. Ni base ni requête ici (voir service.ts).
 */

export class ErreurEtage extends Error {
  constructor(
    readonly code: CodeErreur,
    message: string,
  ) {
    super(message);
    this.name = "ErreurEtage";
  }
}

type Joueur = Identite & {
  id: string;
  jeton: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  connexions: number;
  enLigne: boolean;
  justes: number;
};

type Question = {
  etage: number;
  texte: string;
  choix: string[];
  juste: number;
  debutLe: number;
  finLe: number;
  service: boolean;
  votes: Map<string, number>;
  /** Au verrou : le choix du groupe, et le vote de chacun, figés. */
  groupe: number | null;
  egalite: boolean;
  figes: Record<string, number | null> | null;
  revelee: boolean;
};

type Salon = {
  code: string;
  creeLe: number;
  actifLe: number;
  hoteId: string;
  joueurs: Map<string, Joueur>;
  phase: PhaseEtage;
  reglages: ReglagesEtage;
  etage: number;
  surs: number[];
  /** Le rang du capitaine : il change à chaque étage. */
  tour: number;
  capitaine: string | null;
  jokers: Record<Joker, boolean>;
  confiance: string | null;
  question: Question | null;
  posees: number;
  unanimes: number;
  /** Les questions posées dans la partie, et leurs thèmes, dans l'ordre. */
  dejaPosees: Set<string>;
  themes: ThemeQuestion[];
  /** Ceux qui ont joué la partie en cours (présents au départ ou qui ont voté), même partis depuis. */
  participants: Map<string, Joueur>;
  jokersUtilises: Joker[];
  debutLe: number | null;
  fin: FinEtage | null;
  annonce: AnnonceEtage | null;
  ecouteurs: Map<string, Set<(vue: VueEtage) => void>>;
  minuteur: ReturnType<typeof setTimeout> | null;
};

export const MAX_SALONS = 50;
const VIDE_APRES_MS = 15 * 60_000;
/** Plus de place pour un nouveau salon : ceux où il n'y a personne ferment plus tôt. */
const VIDE_SI_PLEIN_MS = 60_000;
const DUREE_MAX_MS = 6 * 3600_000;
const GRACE_HORS_LIGNE_MS = 4_000;
const PASSE_LA_MAIN_MS = 20_000;
/** Le temps d'ouvrir son flux après avoir pris sa place. */
const ARRIVEE_MS = 20_000;
/** Marge ajoutée au chrono, pour la latence du réseau. */
const MARGE_MINUTEUR_MS = 400;
/** Personne n'a voté, ou le groupe descend : l'interphone le dit avant la suite. */
const ANNONCE_MS = 1300;
/** Le 15e étage : la bonne réponse, puis la fin. */
const SOMMET_MS = 1400;

const CLE = Symbol.for("minax.salons.etage");
type Etat = { salons: Map<string, Salon>; menage: ReturnType<typeof setInterval> | null };
type AvecEtat = typeof globalThis & { [CLE]?: Etat };

function etat(): Etat {
  const g = globalThis as AvecEtat;
  g[CLE] ??= { salons: new Map(), menage: null };
  const e = g[CLE];
  if (!e.menage) {
    e.menage = setInterval(() => menage(), 60_000);
    e.menage.unref?.();
  }
  return e;
}

function menage(maintenant = Date.now()) {
  const patience = etat().salons.size < MAX_SALONS ? VIDE_APRES_MS : VIDE_SI_PLEIN_MS;
  for (const [code, s] of etat().salons) {
    const connectes = [...s.joueurs.values()].some((j) => j.connexions > 0);
    if ((!connectes && maintenant - s.actifLe > patience) || maintenant - s.creeLe > DUREE_MAX_MS) fermerSalon(code);
  }
}

function fermerSalon(code: string) {
  const s = etat().salons.get(code);
  if (!s) return;
  arreterMinuteur(s);
  etat().salons.delete(code);
}

/** Pour les tests : tout effacer. */
export function _toutFermer() {
  for (const code of [...etat().salons.keys()]) fermerSalon(code);
}

function melanger<T>(liste: readonly T[]): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

const hasard = () => randomInt(1_000_000) / 1_000_000;

function salonDe(code: string): Salon {
  const s = etat().salons.get(code);
  if (!s) throw new ErreurEtage("INTROUVABLE", "Cette cabine est fermée.");
  return s;
}

function joueurDe(s: Salon, jeton: string): Joueur {
  for (const j of s.joueurs.values()) if (j.jeton === jeton) return j;
  throw new ErreurEtage("INTERDIT", "Monte dans la cabine d'abord.");
}

function exigerHote(s: Salon, j: Joueur) {
  if (s.hoteId !== j.id) throw new ErreurEtage("INTERDIT", "Seul celui qui a ouvert le salon peut faire ça.");
}

function exigerPhase(s: Salon, ...phases: PhaseEtage[]) {
  if (!phases.includes(s.phase)) throw new ErreurEtage("MAUVAISE_PHASE", "Ce n'est plus le moment.");
}

const presents = (s: Salon) => [...s.joueurs.values()].filter((j) => j.enLigne);

// --- Vues --------------------------------------------------------------------------------

function vue(s: Salon, pour: Joueur, maintenant = Date.now()): VueEtage {
  const q = s.question;
  const enQuestion = s.phase === "question";
  const joueurs: JoueurEtageVue[] = [...s.joueurs.values()].map((j) => ({
    id: j.id,
    nom: j.nom,
    figurine: j.figurine,
    couleur: j.couleur,
    enLigne: j.enLigne,
    hote: j.id === s.hoteId,
    aVote: !!q && enQuestion && q.votes.has(j.id),
    justes: j.justes,
  }));
  const avant = !!q && maintenant < q.debutLe;
  return {
    code: s.code,
    moi: pour.id,
    phase: s.phase,
    reglages: s.reglages,
    joueurs,
    etage: s.etage,
    surs: s.surs,
    capitaine: s.phase === "attente" ? null : s.capitaine,
    jokers: s.jokers,
    confiance: s.confiance,
    question:
      q && s.phase !== "attente" && s.phase !== "fin"
        ? {
            etage: q.etage,
            // Rien à lire tant que les portes sont fermées : personne ne prend d'avance.
            texte: avant ? "" : q.texte,
            choix: avant ? q.choix.map(() => "") : q.choix,
            debutLe: q.debutLe,
            finLe: q.finLe,
            monVote: q.votes.get(pour.id) ?? q.figes?.[pour.id] ?? null,
            service: q.service,
            groupe: q.figes ? q.groupe : null,
            egalite: !!q.figes && q.egalite,
            votes: q.figes,
            juste: q.revelee ? q.juste : null,
          }
        : null,
    posees: s.posees,
    annonce: s.annonce,
    fin: s.phase === "fin" ? s.fin : null,
    maintenant,
  };
}

function diffuser(s: Salon) {
  s.actifLe = Date.now();
  for (const [id, fonctions] of s.ecouteurs) {
    const j = s.joueurs.get(id);
    if (!j || !fonctions.size) continue;
    const v = vue(s, j);
    for (const f of fonctions) f(v);
  }
}

// --- Les questions -----------------------------------------------------------------------

/** On ne revient pas sur un thème avant autant de questions. */
const THEMES_DE_SUITE = 6;

let questionsFournies: readonly QuestionQuiz[] = [];
/** Les questions (fournies au démarrage par service.ts, remplaçables dans les tests). */
export function fournirQuestions(q: readonly QuestionQuiz[]) {
  questionsFournies = q;
}

/** La prochaine question : de préférence une que personne ici n'a vue, sur un autre thème que les dernières. */
function piocher(s: Salon, niveau: NiveauQuestion): QuestionQuiz {
  const la = presents(s);
  const vues = (la.length ? la : [...s.joueurs.values()]).map(vuesDe);
  const demande = { niveau, vues, themes: s.themes.slice(-THEMES_DE_SUITE), hasard: (n: number) => randomInt(n) };
  // Un niveau épuisé dans une seule partie : impossible avec la vraie réserve (cinq étages et un joker), on repose plutôt que de bloquer.
  const q = choisir(questionsFournies, { ...demande, posees: s.dejaPosees }) ?? choisir(questionsFournies, { ...demande, posees: new Set() })!;
  s.dejaPosees.add(q.id);
  s.themes.push(q.theme);
  return q;
}

// --- Le salon ----------------------------------------------------------------------------

/** Ouvre une cabine vide ; le premier qui la rejoint en devient l'hôte. */
export function creerSalon(maintenant = Date.now()): string {
  menage(maintenant);
  if (etat().salons.size >= MAX_SALONS) throw new ErreurEtage("TROP_DE_TENTATIVES", "Trop de salons ouverts. Réessaie dans un moment.");
  const code = codeLibre();
  if (!code) throw new ErreurEtage("TROP_DE_TENTATIVES", "Trop de salons ouverts. Réessaie dans un moment.");
  etat().salons.set(code, {
    code,
    creeLe: maintenant,
    actifLe: maintenant,
    hoteId: "",
    joueurs: new Map(),
    phase: "attente",
    reglages: { ...REGLAGES_ETAGE_DEFAUT },
    etage: 0,
    surs: [...SECURITE],
    tour: 0,
    capitaine: null,
    jokers: { confiance: true, palier: true, service: true },
    confiance: null,
    question: null,
    posees: 0,
    unanimes: 0,
    dejaPosees: new Set(),
    themes: [],
    participants: new Map(),
    jokersUtilises: [],
    debutLe: null,
    fin: null,
    annonce: null,
    ecouteurs: new Map(),
    minuteur: null,
  });
  return code;
}

export function existe(code: string): boolean {
  return etat().salons.has(code);
}
declarerCodes("etage", existe);
declarerParties("etage", MAX_JOUEURS_ETAGE, () => etat().salons, (s) => ({
  enCours: s.phase !== "attente" && s.phase !== "fin",
  ou: s.question ? `Étage ${s.question.etage}` : undefined,
  accepte: true,
}));

export function joueurPresent(code: string, jeton: string): boolean {
  const s = etat().salons.get(code);
  return !!s && [...s.joueurs.values()].some((j) => j.jeton === jeton);
}

/** Rejoindre (ou revenir) : le même appareil retrouve sa place. On peut monter en cours de partie : on vote dès l'étage en cours. */
export function rejoindre(code: string, jeton: string, identite: Identite): string {
  const s = salonDe(code);
  for (const j of s.joueurs.values()) {
    if (j.jeton === jeton) {
      Object.assign(j, identite);
      diffuser(s);
      return j.id;
    }
  }
  if (s.joueurs.size >= MAX_JOUEURS_ETAGE) throw new ErreurEtage("INTERDIT", "La cabine est pleine.");
  const id = `j${randomInt(1e9).toString(36)}${s.joueurs.size}`;
  s.joueurs.set(id, { ...identite, id, jeton, couleur: couleurLibre([...s.joueurs.values()].map((j) => j.couleur), identite.figurine), connexions: 0, enLigne: true, justes: 0 });
  if (!s.hoteId || !s.joueurs.has(s.hoteId)) s.hoteId = id;
  diffuser(s);
  attendreFlux(code, id);
  return id;
}

/** Quitter pour de bon. La partie continue avec ceux qui restent. */
export function quitter(code: string, jeton: string) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  s.joueurs.delete(j.id);
  s.ecouteurs.delete(j.id);
  s.question?.votes.delete(j.id);
  if (!s.joueurs.size) {
    if (s.debutLe !== null && s.phase !== "fin") noterFin(s, true);
    return fermerSalon(code);
  }
  if (s.hoteId === j.id) s.hoteId = (presents(s)[0] ?? [...s.joueurs.values()][0]).id;
  programmerFermeture(s);
  diffuser(s);
}

/** Le flux d'un joueur s'ouvre : il est en ligne, et reçoit sa vue tout de suite puis à chaque changement. */
export function ecouter(code: string, jeton: string, recevoir: (vue: VueEtage) => void): () => void {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  const liste = s.ecouteurs.get(j.id) ?? new Set();
  s.ecouteurs.set(j.id, liste);
  liste.add(recevoir);
  j.connexions += 1;
  const revient = !j.enLigne;
  j.enLigne = true;
  veillerHote(code, s);
  recevoir(vue(s, j));
  if (revient) diffuser(s);
  return () => {
    liste.delete(recevoir);
    j.connexions = Math.max(0, j.connexions - 1);
    if (j.connexions > 0) return;
    const t = setTimeout(() => horsLigne(code, j.id), GRACE_HORS_LIGNE_MS);
    t.unref?.();
  };
}

/** Une place prise par un écran qui n'ouvre jamais son flux (page fermée aussitôt) : il n'est pas là, personne ne l'attend. */
function attendreFlux(code: string, id: string) {
  const t = setTimeout(() => horsLigne(code, id), ARRIVEE_MS);
  t.unref?.();
}

function horsLigne(code: string, id: string) {
  const s = etat().salons.get(code);
  const j = s?.joueurs.get(id);
  if (!s || !j || j.connexions > 0 || !j.enLigne) return;
  j.enLigne = false;
  // On n'attend pas celui qui est parti : le vote se ferme dès que ceux qui sont là ont voté.
  programmerFermeture(s);
  diffuser(s);
  if (s.hoteId === id) {
    const t = setTimeout(() => passerLaMain(code, id), PASSE_LA_MAIN_MS);
    t.unref?.();
  }
}

/** Quelqu'un arrive et l'hôte n'est pas là (tout le monde était coupé quand il est parti) : s'il ne revient pas, la main passe. */
function veillerHote(code: string, s: Salon) {
  const hote = s.hoteId;
  if (s.joueurs.get(hote)?.enLigne) return;
  const t = setTimeout(() => passerLaMain(code, hote), PASSE_LA_MAIN_MS);
  t.unref?.();
}

function passerLaMain(code: string, ancien: string) {
  const s = etat().salons.get(code);
  if (!s || s.hoteId !== ancien || s.joueurs.get(ancien)?.enLigne) return;
  const suivant = presents(s)[0];
  if (!suivant) return;
  s.hoteId = suivant.id;
  diffuser(s);
}

export function regler(code: string, jeton: string, r: Partial<ReglagesEtage>) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  if (r.rythme !== undefined && (CHOIX_RYTHME as readonly string[]).includes(r.rythme)) s.reglages.rythme = r.rythme;
  if (typeof r.jokers === "boolean") s.reglages.jokers = r.jokers;
  diffuser(s);
}

// --- La partie ---------------------------------------------------------------------------

function arreterMinuteur(s: Salon) {
  if (s.minuteur) clearTimeout(s.minuteur);
  s.minuteur = null;
}

function apres(s: Salon, ms: number, faire: () => void) {
  arreterMinuteur(s);
  s.minuteur = setTimeout(
    () => {
      s.minuteur = null;
      if (etat().salons.get(s.code) !== s) return;
      faire();
      diffuser(s);
    },
    Math.max(0, ms),
  );
  s.minuteur.unref?.();
}

/** Monter (ou remonter) : rez-de-chaussée, trois jokers, deux étages de sécurité ; la cabine part vers le 1er. */
export function lancer(code: string, jeton: string, maintenant = Date.now()) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  const la = presents(s);
  if (!la.length) throw new ErreurEtage("INVALIDE", "Personne dans la cabine.");
  Object.assign(s, {
    dejaPosees: new Set(),
    themes: [],
    etage: 0,
    surs: [...SECURITE],
    tour: 0,
    capitaine: null,
    confiance: null,
    posees: 0,
    unanimes: 0,
    jokers: { confiance: s.reglages.jokers, palier: s.reglages.jokers, service: s.reglages.jokers },
    jokersUtilises: [],
    participants: new Map(la.map((j) => [j.id, j])),
    debutLe: maintenant,
    fin: null,
    annonce: null,
  });
  for (const j of s.joueurs.values()) j.justes = 0;
  poser(s, maintenant + TRAJET_MS);
  diffuser(s);
}

/** Le capitaine de l'étage : chacun son tour, parmi ceux qui sont là. */
function choisirCapitaine(s: Salon) {
  const la = presents(s);
  const liste = la.length ? la : [...s.joueurs.values()];
  s.capitaine = liste.length ? liste[s.tour % liste.length].id : null;
}

function poser(s: Salon, debutLe: number, service = false) {
  const etage = s.etage + 1;
  const { id, texte, bonne, faux } = piocher(s, niveauEtage(etage));
  const choix = melanger([bonne, ...faux]);
  const finLe = debutLe + tempsEtage(etage, s.reglages.rythme) * 1000;
  s.question = { etage, texte, choix, juste: choix.indexOf(bonne), debutLe, finLe, service, votes: new Map(), groupe: null, egalite: false, figes: null, revelee: false };
  if (!service) {
    choisirCapitaine(s);
    s.annonce = null;
  }
  s.confiance = null;
  s.posees += 1;
  s.phase = "question";
  apres(s, finLe - Date.now() + MARGE_MINUTEUR_MS, () => fermerVote(s));
  ouvrirPortes(s, debutLe, id);
}

/** Les portes s'ouvrent : chacun reçoit l'énoncé et les choix. Un minuteur peut sonner une milliseconde trop tôt : on le relance, sinon l'énoncé partirait vide. */
function ouvrirPortes(s: Salon, debutLe: number, id: string) {
  setTimeout(
    () => {
      if (etat().salons.get(s.code) !== s || s.phase !== "question" || s.question?.debutLe !== debutLe) return;
      if (Date.now() < debutLe) return ouvrirPortes(s, debutLe, id);
      noterVue(presents(s), id);
      diffuser(s);
    },
    Math.max(1, debutLe - Date.now()),
  ).unref?.();
}

/** Tous ceux qui sont là ont voté : la cabine verrouille un peu après (on peut encore changer d'avis). Sinon, à la fin du chrono. */
function programmerFermeture(s: Salon) {
  const q = s.question;
  if (s.phase !== "question" || !q) return;
  const finChrono = q.finLe - Date.now() + MARGE_MINUTEUR_MS;
  const la = presents(s);
  const tous = la.length > 0 && la.every((j) => q.votes.has(j.id));
  apres(s, tous ? Math.min(TOUS_ONT_VOTE_MS, finChrono) : finChrono, () => fermerVote(s));
}

/** Voter, changer d'avis, ou retirer son vote (null), tant que le vote est ouvert. DESCENDRE : sortir avec le gain. */
export function voter(code: string, jeton: string, choix: number | null, maintenant = Date.now()) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "question");
  const q = s.question!;
  if (maintenant < q.debutLe) throw new ErreurEtage("MAUVAISE_PHASE", "Les portes sont fermées.");
  if (choix === null) q.votes.delete(j.id);
  else {
    const valide = Number.isInteger(choix) && ((choix >= 0 && choix < q.choix.length) || (choix === DESCENDRE && s.etage > 0));
    if (!valide) throw new ErreurEtage("INVALIDE", "Ce choix n'existe pas.");
    q.votes.set(j.id, choix);
    s.participants.set(j.id, j);
  }
  programmerFermeture(s);
  diffuser(s);
}

/** Un joker : seul le capitaine le joue (ou l'hôte, si le capitaine n'est plus là), portes ouvertes. */
export function jouerJoker(code: string, jeton: string, joker: Joker, cible?: string, maintenant = Date.now()) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "question");
  const q = s.question!;
  if (maintenant < q.debutLe) throw new ErreurEtage("MAUVAISE_PHASE", "Les portes sont fermées.");
  if (!JOKERS.includes(joker) || !s.jokers[joker]) throw new ErreurEtage("INVALIDE", "Ce joker est déjà utilisé.");
  const capitaineLa = !!s.capitaine && !!s.joueurs.get(s.capitaine)?.enLigne;
  if (j.id !== s.capitaine && (capitaineLa || j.id !== s.hoteId)) throw new ErreurEtage("INTERDIT", "Seul le capitaine joue les jokers.");
  let cibleId: string | null = null;
  if (joker === "confiance") {
    if (!cible || !s.joueurs.has(cible)) throw new ErreurEtage("INVALIDE", "Choisis un joueur.");
    s.confiance = cibleId = cible;
  } else if (joker === "palier") {
    if (s.etage === 0 || s.surs.includes(s.etage)) throw new ErreurEtage("INVALIDE", "Cet étage est déjà gardé.");
    s.surs = [...s.surs, s.etage].sort((a, b) => a - b);
  }
  s.jokers = { ...s.jokers, [joker]: false };
  s.jokersUtilises.push(joker);
  s.annonce = { n: (s.annonce?.n ?? 0) + 1, joker, par: j.id, cible: cibleId, etage: s.etage };
  // L'ascenseur de service : les portes se ferment, une autre question arrive au même étage, avec le même capitaine.
  if (joker === "service") poser(s, maintenant + SERVICE_MS, true);
  diffuser(s);
}

/** Le vote se ferme : la décision du groupe, puis le suspense (ou la sortie, ou la chute si personne n'a voté). */
function fermerVote(s: Salon) {
  const q = s.question;
  if (!q || s.phase !== "question") return;
  const d = decision(q.votes, { capitaine: s.capitaine, confiance: s.confiance, hasard });
  q.groupe = d.choix;
  q.egalite = d.egalite;
  q.figes = Object.fromEntries([...s.participants.keys(), ...q.votes.keys()].map((id) => [id, q.votes.get(id) ?? null]));
  s.phase = "verrou";
  if (d.choix === null) return apres(s, ANNONCE_MS, () => chute(s));
  if (d.choix === DESCENDRE) return apres(s, ANNONCE_MS, () => finir(s, "descendu"));
  apres(s, SUSPENSE_MS, () => reveler(s));
}

function reveler(s: Salon) {
  const q = s.question;
  if (!q || s.phase !== "verrou") return;
  q.revelee = true;
  s.phase = "revele";
  for (const [id, v] of q.votes) {
    const j = s.joueurs.get(id) ?? s.participants.get(id);
    if (j && v === q.juste) j.justes += 1;
  }
  if (q.groupe !== q.juste) return apres(s, LECTURE_MS, () => chute(s));
  const la = presents(s);
  if (q.votes.size > 0 && [...q.votes.values()].every((v) => v === q.juste) && la.every((j) => q.votes.has(j.id))) s.unanimes += 1;
  s.etage += 1;
  if (s.etage >= NB_ETAGES) return apres(s, SOMMET_MS, () => finir(s, "sommet"));
  apres(s, LECTURE_MS, () => {
    s.tour += 1;
    poser(s, Date.now() + TRAJET_MS);
  });
}

function chute(s: Salon) {
  s.phase = "chute";
  apres(s, CHUTE_MS, () => finir(s, "chute"));
}

function finir(s: Salon, comment: FinEtage["comment"]) {
  const atteint = s.etage;
  const arrivee = comment === "chute" ? etageSur(atteint, s.surs) : atteint;
  s.fin = { comment, gain: gainA(arrivee), arrivee, atteint, posees: s.posees, unanimes: s.unanimes };
  s.etage = arrivee;
  arreterMinuteur(s);
  s.phase = "fin";
  noterFin(s);
}

/** La partie dans l'historique (src/server/activite/) : une seule écriture, sans faire attendre le salon. Jeu en équipe : gagné si on repart avec un gain. */
function noterFin(s: Salon, abandon = false) {
  if (s.debutLe === null) return;
  const joueurs = [...s.participants.values()];
  const r = rangs(joueurs.map((j) => j.justes));
  const gagne = !abandon && (s.fin?.gain ?? 0) > 0;
  noterPartie({
    jeu: "etage",
    debut: new Date(s.debutLe),
    reglages: { ...s.reglages },
    resultat: {
      fin: abandon ? "abandon" : (s.fin?.comment ?? null),
      gain: s.fin?.gain ?? 0,
      etage: s.fin?.arrivee ?? s.etage,
      questions: s.posees,
      unanimes: s.unanimes,
      jokers: s.jokersUtilises,
    },
    joueurs: joueurs.map((j, i) => ({ compteId: j.compteId, appareil: j.jeton, nom: j.nom, figurine: j.figurine, score: j.justes, rang: r[i], gagnant: gagne })),
  });
  s.debutLe = null;
}

/** Pour les tests : la vue d'un joueur. */
export function _vue(code: string, jeton: string): VueEtage {
  const s = salonDe(code);
  return vue(s, joueurDe(s, jeton));
}

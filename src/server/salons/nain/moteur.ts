import "server-only";
import { randomInt } from "node:crypto";
import {
  AVANT_QUESTION_MS,
  CHOIX_TEMPS,
  DECOMPTE_MS,
  MAX_JOUEURS_NAIN,
  REGLAGES_NAIN_DEFAUT,
  REVELE_MS,
  pointsReponse,
  type DefiRecu,
  type JoueurNainVue,
  type PhaseNain,
  type ReglagesNain,
  type ResultatQuestion,
  type VueNain,
} from "@/lib/nain";
import { couleurLibre } from "@/lib/joueurs";
import type { CodeErreur } from "@/lib/types";
import { noterPartie, rangs } from "../../activite/service";
import { codeLibre, declarerCodes } from "../codes";
import { declarerParties } from "../parties";
import type { Identite } from "../moteur";
import { choisir } from "../questions/tirage";
import type { NiveauQuestion, Question as QuestionQuiz } from "../questions/types";
import { noterVue, vuesDe } from "../questions/vues";

/**
 * Les duels du nain (docs/design/nain-5-questions/README.md), tenus dans la mémoire du serveur comme les salons de La balance :
 * un seul processus arbitre tout (questions, chrono, points) et pousse à chaque joueur sa vue. La bonne réponse ne part
 * vers les écrans qu'à la révélation. Un redémarrage du site ferme les salons. Ni base ni requête ici (voir service.ts).
 */

export class ErreurNain extends Error {
  constructor(
    readonly code: CodeErreur,
    message: string,
  ) {
    super(message);
    this.name = "ErreurNain";
  }
}

type Joueur = Identite & {
  id: string;
  jeton: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  connexions: number;
  enLigne: boolean;
  score: number;
  resultats: ResultatQuestion[];
};

type Tirage = { id: string; texte: string; choix: string[]; juste: number };

type Question = {
  index: number;
  debutLe: number;
  finLe: number;
  reponses: Map<string, { choix: number; ms: number }>;
};

type Invite = { compteId: string; nom: string; figurine: string };

type Salon = {
  code: string;
  creeLe: number;
  actifLe: number;
  hoteId: string;
  joueurs: Map<string, Joueur>;
  phase: PhaseNain;
  reglages: ReglagesNain;
  tirage: Tirage[];
  /** Ceux qui jouent la partie en cours (présents au lancement). */
  duel: string[];
  question: Question | null;
  /** Début de la partie en cours (pour l'historique des parties). */
  debutLe: number | null;
  invite: Invite | null;
  ecouteurs: Map<string, Set<(vue: VueNain) => void>>;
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
/** Un défi reste affiché chez l'invité ce temps-là. */
const DEFI_VALABLE_MS = 3 * 60_000;

const CLE = Symbol.for("minax.salons.nain");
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
    if ((!connectes && maintenant - s.actifLe > patience) || maintenant - s.creeLe > DUREE_MAX_MS) fermer(code);
  }
}

function fermer(code: string) {
  const s = etat().salons.get(code);
  if (!s) return;
  arreterMinuteur(s);
  etat().salons.delete(code);
}

/** Pour les tests : tout effacer. */
export function _toutFermer() {
  for (const code of [...etat().salons.keys()]) fermer(code);
}

function melanger<T>(liste: readonly T[]): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

function salonDe(code: string): Salon {
  const s = etat().salons.get(code);
  if (!s) throw new ErreurNain("INTROUVABLE", "Ce duel est terminé.");
  return s;
}

function joueurDe(s: Salon, jeton: string): Joueur {
  for (const j of s.joueurs.values()) if (j.jeton === jeton) return j;
  throw new ErreurNain("INTERDIT", "Rejoins le duel d'abord.");
}

function exigerHote(s: Salon, j: Joueur) {
  if (s.hoteId !== j.id) throw new ErreurNain("INTERDIT", "Seul celui qui a ouvert le salon peut faire ça.");
}

function exigerPhase(s: Salon, ...phases: PhaseNain[]) {
  if (!phases.includes(s.phase)) throw new ErreurNain("MAUVAISE_PHASE", "Ce n'est plus le moment.");
}

// --- Vues --------------------------------------------------------------------------------

function vue(s: Salon, pour: Joueur, maintenant = Date.now()): VueNain {
  const q = s.question;
  const t = q ? s.tirage[q.index] : null;
  const revele = s.phase === "revele";
  const joueurs: JoueurNainVue[] = [...s.joueurs.values()].map((j) => ({
    id: j.id,
    nom: j.nom,
    figurine: j.figurine,
    couleur: j.couleur,
    enLigne: j.enLigne,
    hote: j.id === s.hoteId,
    score: j.score,
    repondu: !!q && s.phase === "question" && q.reponses.has(j.id),
    resultats: j.resultats,
  }));
  return {
    code: s.code,
    moi: pour.id,
    phase: s.phase,
    reglages: s.reglages,
    joueurs,
    invite: s.invite && s.phase === "attente" ? { nom: s.invite.nom, figurine: s.invite.figurine } : null,
    question:
      q && t && (s.phase === "question" || revele)
        ? {
            numero: q.index + 1,
            total: s.tirage.length,
            // Rien à lire avant l'ouverture : personne ne prend d'avance pendant le compte à rebours.
            texte: maintenant < q.debutLe ? "" : t.texte,
            choix: maintenant < q.debutLe ? t.choix.map(() => "") : t.choix,
            double: s.reglages.double && q.index === s.tirage.length - 1,
            debutLe: q.debutLe,
            finLe: q.finLe,
            monChoix: q.reponses.get(pour.id)?.choix ?? null,
            juste: revele ? t.juste : null,
            choixDe: revele ? Object.fromEntries(s.duel.map((id) => [id, q.reponses.get(id)?.choix ?? null])) : null,
          }
        : null,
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

/** La difficulté monte ; la dernière, qui compte double, est la plus dure. */
const NIVEAUX: readonly NiveauQuestion[] = [1, 1, 2, 2, 3];

let questionsFournies: readonly QuestionQuiz[] = [];
/** Les questions (fournies au démarrage par service.ts, remplaçables dans les tests). */
export function fournirQuestions(q: readonly QuestionQuiz[]) {
  questionsFournies = q;
}

/** Les questions du duel : cinq thèmes différents, et de préférence rien que l'un des deux ait déjà vu. */
function tirer(duel: readonly Joueur[]): Tirage[] {
  const vues = duel.map(vuesDe);
  const tirees: QuestionQuiz[] = [];
  for (const niveau of NIVEAUX) {
    const q = choisir(questionsFournies, { niveau, vues, posees: new Set(tirees.map((t) => t.id)), themes: tirees.map((t) => t.theme), hasard: (n) => randomInt(n) });
    if (q) tirees.push(q);
  }
  return tirees.map(({ id, texte, bonne, faux }) => {
    const choix = melanger([bonne, ...faux]);
    return { id, texte, choix, juste: choix.indexOf(bonne) };
  });
}

// --- Le salon ----------------------------------------------------------------------------

/** Ouvre un salon vide ; le premier qui le rejoint en devient l'hôte. `invite` : le membre défié depuis l'accueil du jeu. */
export function creerSalon(invite: Invite | null = null, maintenant = Date.now()): string {
  menage(maintenant);
  if (etat().salons.size >= MAX_SALONS) throw new ErreurNain("TROP_DE_TENTATIVES", "Trop de salons ouverts. Réessaie dans un moment.");
  const code = codeLibre();
  if (!code) throw new ErreurNain("TROP_DE_TENTATIVES", "Trop de salons ouverts. Réessaie dans un moment.");
  etat().salons.set(code, {
    code,
    creeLe: maintenant,
    actifLe: maintenant,
    hoteId: "",
    joueurs: new Map(),
    phase: "attente",
    reglages: { ...REGLAGES_NAIN_DEFAUT },
    tirage: [],
    duel: [],
    debutLe: null,
    question: null,
    invite,
    ecouteurs: new Map(),
    minuteur: null,
  });
  return code;
}

export function existe(code: string): boolean {
  return etat().salons.has(code);
}
declarerCodes("nain", existe);
declarerParties("nain", MAX_JOUEURS_NAIN, () => etat().salons, (s) => ({
  enCours: s.phase !== "attente" && s.phase !== "fin",
  accepte: s.phase === "attente" || s.phase === "fin",
  reservee: !!s.invite,
}));

export function joueurPresent(code: string, jeton: string): boolean {
  const s = etat().salons.get(code);
  return !!s && [...s.joueurs.values()].some((j) => j.jeton === jeton);
}

/** Rejoindre (ou revenir) : le même appareil retrouve sa place. Deux places, pas plus. */
export function rejoindre(code: string, jeton: string, identite: Identite): string {
  const s = salonDe(code);
  for (const j of s.joueurs.values()) {
    if (j.jeton === jeton) {
      Object.assign(j, identite);
      diffuser(s);
      return j.id;
    }
  }
  if (s.joueurs.size >= MAX_JOUEURS_NAIN) throw new ErreurNain("INTERDIT", "Ce duel est complet.");
  if (s.phase !== "attente" && s.phase !== "fin") throw new ErreurNain("MAUVAISE_PHASE", "Le duel a déjà commencé.");
  const id = `j${randomInt(1e9).toString(36)}${s.joueurs.size}`;
  s.joueurs.set(id, { ...identite, id, jeton, couleur: couleurLibre([...s.joueurs.values()].map((j) => j.couleur), identite.figurine), connexions: 0, enLigne: true, score: 0, resultats: [] });
  if (!s.hoteId || !s.joueurs.has(s.hoteId)) s.hoteId = id;
  // Une place prise par quelqu'un d'autre que l'invité : l'invitation tombe aussi (le duel est complet).
  if (s.invite && (s.invite.compteId === identite.compteId || s.joueurs.size >= MAX_JOUEURS_NAIN)) s.invite = null;
  diffuser(s);
  attendreFlux(code, id);
  return id;
}

/** Quitter pour de bon. Pendant la partie, l'autre gagne par abandon : on passe à la fin. */
export function quitter(code: string, jeton: string) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  // Parti en pleine partie : la partie est notée avant qu'il disparaisse du salon, il la perd.
  if (s.phase === "question" || s.phase === "revele") noterFin(s, j);
  s.joueurs.delete(j.id);
  s.ecouteurs.delete(j.id);
  if (!s.joueurs.size) return fermer(code);
  if (s.hoteId === j.id) s.hoteId = ([...s.joueurs.values()].find((x) => x.enLigne) ?? [...s.joueurs.values()][0]).id;
  if (s.phase === "question" || s.phase === "revele") finir(s);
  diffuser(s);
}

/** Le flux d'un joueur s'ouvre : il est en ligne, et reçoit sa vue tout de suite puis à chaque changement. */
export function ecouter(code: string, jeton: string, recevoir: (vue: VueNain) => void): () => void {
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
  // On n'attend pas celui qui est parti : la question se ferme dès que ceux qui sont là ont répondu.
  verifier(s);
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
  const suivant = [...s.joueurs.values()].find((j) => j.enLigne);
  if (!suivant) return;
  s.hoteId = suivant.id;
  diffuser(s);
}

export function regler(code: string, jeton: string, r: Partial<ReglagesNain>) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  if (r.temps !== undefined && (CHOIX_TEMPS as readonly number[]).includes(r.temps)) s.reglages.temps = r.temps;
  if (typeof r.double === "boolean") s.reglages.double = r.double;
  diffuser(s);
}

/** Les défis en attente pour ce compte : un salon qui l'a invité, où l'hôte attend encore. */
export function defisPour(compteId: string, maintenant = Date.now()): DefiRecu[] {
  const d: DefiRecu[] = [];
  for (const s of etat().salons.values()) {
    if (s.invite?.compteId !== compteId || s.phase !== "attente" || maintenant - s.creeLe > DEFI_VALABLE_MS) continue;
    const hote = s.joueurs.get(s.hoteId);
    if (hote?.enLigne && hote.compteId !== compteId) d.push({ code: s.code, nom: hote.nom, figurine: hote.figurine });
  }
  return d;
}

// --- La partie ---------------------------------------------------------------------------

function arreterMinuteur(s: Salon) {
  if (s.minuteur) clearTimeout(s.minuteur);
  s.minuteur = null;
}

function apres(s: Salon, ms: number, faire: () => void) {
  arreterMinuteur(s);
  s.minuteur = setTimeout(() => {
    s.minuteur = null;
    if (etat().salons.get(s.code) !== s) return;
    faire();
    diffuser(s);
  }, ms);
  s.minuteur.unref?.();
}

/** Lance le duel (ou la revanche) : cinq questions tirées au hasard, scores à zéro, compte à rebours. */
export function lancer(code: string, jeton: string, maintenant = Date.now()) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  const presents = [...s.joueurs.values()].filter((j) => j.enLigne);
  if (presents.length < 2) throw new ErreurNain("INVALIDE", "Il faut un adversaire.");
  s.tirage = tirer(presents);
  s.duel = presents.map((j) => j.id);
  s.debutLe = maintenant;
  s.invite = null;
  for (const j of s.joueurs.values()) {
    j.score = 0;
    j.resultats = [];
  }
  poser(s, 0, maintenant + DECOMPTE_MS);
  diffuser(s);
}

function poser(s: Salon, index: number, debutLe: number) {
  const finLe = debutLe + s.reglages.temps * 1000;
  s.question = { index, debutLe, finLe, reponses: new Map() };
  s.phase = "question";
  apres(s, finLe - Date.now() + MARGE_MINUTEUR_MS, () => reveler(s));
  ouvrirQuestion(s, debutLe);
}

/** À l'ouverture, chacun reçoit l'énoncé et les choix. Un minuteur peut sonner une milliseconde trop tôt : on le relance, sinon l'énoncé partirait vide. */
function ouvrirQuestion(s: Salon, debutLe: number) {
  setTimeout(
    () => {
      if (etat().salons.get(s.code) !== s || s.phase !== "question" || s.question?.debutLe !== debutLe) return;
      if (Date.now() < debutLe) return ouvrirQuestion(s, debutLe);
      noterVue([...s.joueurs.values()].filter((j) => s.duel.includes(j.id)), s.tirage[s.question.index].id);
      diffuser(s);
    },
    Math.max(1, debutLe - Date.now()),
  ).unref?.();
}

/** Répondre : un seul choix, définitif. Le temps compte depuis l'ouverture de la question. */
export function repondre(code: string, jeton: string, choix: number, maintenant = Date.now()) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "question");
  const q = s.question!;
  if (!s.duel.includes(j.id)) throw new ErreurNain("INTERDIT", "Tu joues la prochaine partie.");
  if (maintenant < q.debutLe) throw new ErreurNain("MAUVAISE_PHASE", "Pas encore.");
  if (q.reponses.has(j.id)) return;
  if (!Number.isInteger(choix) || choix < 0 || choix >= s.tirage[q.index].choix.length) throw new ErreurNain("INVALIDE", "Ce choix n'existe pas.");
  q.reponses.set(j.id, { choix, ms: Math.min(maintenant - q.debutLe, s.reglages.temps * 1000) });
  verifier(s);
  diffuser(s);
}

/** Tous ceux qui sont là ont répondu : on révèle sans attendre la fin du chrono. */
function verifier(s: Salon) {
  const q = s.question;
  if (s.phase !== "question" || !q) return;
  const attendus = s.duel.filter((id) => s.joueurs.get(id)?.enLigne);
  if (attendus.length && attendus.every((id) => q.reponses.has(id))) reveler(s);
}

function reveler(s: Salon) {
  const q = s.question;
  if (!q || s.phase !== "question") return;
  const t = s.tirage[q.index];
  const double = s.reglages.double && q.index === s.tirage.length - 1;
  for (const id of s.duel) {
    const j = s.joueurs.get(id);
    if (!j) continue;
    const r = q.reponses.get(id);
    const juste = r?.choix === t.juste;
    const points = pointsReponse(juste, r?.ms ?? 0, s.reglages.temps, double);
    j.score += points;
    j.resultats[q.index] = { choix: r?.choix ?? null, juste, points, ms: r?.ms ?? null };
  }
  s.phase = "revele";
  apres(s, REVELE_MS, () => {
    if (q.index + 1 < s.tirage.length) poser(s, q.index + 1, Date.now() + AVANT_QUESTION_MS);
    else finir(s);
  });
}

function finir(s: Salon) {
  noterFin(s);
  arreterMinuteur(s);
  s.phase = "fin";
}

/** La partie dans l'historique (src/server/activite/) : une seule écriture, sans faire attendre le salon. Jamais les questions ni les réponses. */
function noterFin(s: Salon, parti?: Joueur) {
  if (s.debutLe === null) return;
  const joueurs = s.duel.map((id) => (parti?.id === id ? parti : s.joueurs.get(id))).filter((j): j is Joueur => !!j);
  const restants = joueurs.filter((j) => j !== parti);
  const r = rangs(restants.map((j) => j.score));
  noterPartie({
    jeu: "nain",
    debut: new Date(s.debutLe),
    reglages: { ...s.reglages },
    resultat: {
      questions: s.question ? s.question.index + 1 : 0,
      prevues: s.tirage.length,
      justesParJoueur: joueurs.map((j) => j.resultats.filter((x) => x.juste).length),
      ...(parti ? { abandon: true } : {}),
    },
    joueurs: joueurs.map((j) => {
      if (j === parti) return { compteId: j.compteId, appareil: j.jeton, nom: j.nom, figurine: j.figurine, score: j.score, rang: joueurs.length, gagnant: false };
      const rang = r[restants.indexOf(j)];
      return { compteId: j.compteId, appareil: j.jeton, nom: j.nom, figurine: j.figurine, score: j.score, rang, gagnant: rang === 1 };
    }),
  });
  s.debutLe = null;
}

/** Pour les tests : la vue d'un joueur, et forcer la fin du chrono. */
export function _vue(code: string, jeton: string): VueNain {
  const s = salonDe(code);
  return vue(s, joueurDe(s, jeton));
}
export function _finChrono(code: string) {
  const s = salonDe(code);
  if (s.phase === "question") reveler(s);
  else if (s.phase === "revele" && s.question) {
    if (s.question.index + 1 < s.tirage.length) poser(s, s.question.index + 1, Date.now());
    else finir(s);
  }
  diffuser(s);
}

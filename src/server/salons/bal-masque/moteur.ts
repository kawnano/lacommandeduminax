import "server-only";
import { randomInt } from "node:crypto";
import { carteDe, creer, demasquer, depouiller, dire as direIndice, idee, IDS, estDuBal, GENRES, MAX_TOURS, melanger, refus, remarque, tourSuivant, voteOrdinateur, TOURS, type Bal, type Depouillement, type IdBal, type Remarque, type Voix } from "@/lib/bal-masque/regles";
import { DUREES, MAX_BAL, MIN_BAL, REGLAGES_BAL, type PartieBalVue, type PhaseBal, type ReglagesBal, type VueBal } from "@/lib/bal-masque/salon";
import { couleurLibre } from "@/lib/joueurs";
import type { CodeErreur } from "@/lib/types";
import { noterPartie } from "../../activite/service";
import { codeLibre, declarerCodes } from "../codes";
import type { Identite } from "../moteur";
import { declarerParties } from "../parties";
import { LEXIQUE } from "./mots";

/**
 * Les parties du Bal masqué, tenues dans la mémoire du serveur comme les autres salons : lui seul connaît les mots, les votes et
 * l'intrus, et n'envoie à chacun que ce qu'il a le droit de voir. L'ordinateur prend les places vides, et celle d'un joueur
 * parti en pleine partie : elle va toujours au bout. Jouer seul est un salon que personne d'autre ne peut rejoindre.
 * Un redémarrage du site ferme les salons. Ni base ni requête ici (voir service.ts).
 */

export class ErreurBal extends Error {
  constructor(
    readonly code: CodeErreur,
    message: string,
  ) {
    super(message);
    this.name = "ErreurBal";
  }
}

type Joueur = Identite & { id: string; jeton: string; perso: IdBal; couleur: number; connexions: number; enLigne: boolean; victoires: number };

type Partie = {
  bal: Bal;
  /** Qui joue chaque figurine (absent : l'ordinateur), et son nom au début de la partie. */
  joueurs: Map<IdBal, string>;
  debutLe: number;
  /** Où en est le tour de parole. */
  rang: number;
  dit: boolean;
  prets: Set<IdBal>;
  votes: Partial<Record<IdBal, Voix>>;
  comptes: { de: IdBal; pour: Voix }[] | null;
  issue: Depouillement | null;
  raison: PartieBalVue["raison"];
  remarque: Remarque | null;
  finLe: number | null;
};

type Salon = {
  code: string;
  seul: boolean;
  creeLe: number;
  actifLe: number;
  hoteId: string;
  joueurs: Map<string, Joueur>;
  phase: PhaseBal;
  reglages: ReglagesBal;
  partie: Partie | null;
  numero: number;
  /** Les paires déjà sorties dans ce salon : pas deux fois la même tant qu'il en reste. */
  sorties: number[];
  ecouteurs: Map<string, Set<(vue: VueBal) => void>>;
  minuteur: ReturnType<typeof setTimeout> | null;
  bavard: ReturnType<typeof setTimeout> | null;
};

export const MAX_SALONS = 80;
const VIDE_APRES_MS = 15 * 60_000;
/** Plus de place pour un nouveau salon : ceux où il n'y a personne ferment plus tôt. */
const VIDE_SI_PLEIN_MS = 60_000;
const SEUL_VIDE_APRES_MS = 3 * 60_000;
const DUREE_MAX_MS = 6 * 3600_000;
const GRACE_HORS_LIGNE_MS = 4_000;
const PASSE_LA_MAIN_MS = 20_000;
/** Le temps d'ouvrir son flux après avoir pris sa place. */
const ARRIVEE_MS = 20_000;
/** Le minuteur affiché tombe à zéro un peu avant que le serveur tranche : un mot envoyé au dernier moment arrive. */
const MARGE_MS = 800;
const LIRE_LE_CARTON_MS = 30_000;
/** Le temps que l'ordinateur fait semblant de réfléchir. */
const REFLECHIR_MS = [1100, 2000] as const;

const hasard = () => randomInt(2 ** 32) / 2 ** 32;

const CLE = Symbol.for("minax.salons.bal-masque");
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
  const plein = etat().salons.size >= MAX_SALONS;
  for (const [code, s] of etat().salons) {
    const vide = ![...s.joueurs.values()].some((j) => j.connexions > 0);
    if ((vide && maintenant - s.actifLe > (plein ? VIDE_SI_PLEIN_MS : s.seul ? SEUL_VIDE_APRES_MS : VIDE_APRES_MS)) || maintenant - s.creeLe > DUREE_MAX_MS) fermer(code);
  }
}

function fermer(code: string) {
  const s = etat().salons.get(code);
  if (!s) return;
  arreter(s);
  etat().salons.delete(code);
}

/** Pour les tests : tout effacer. */
export function _toutFermer() {
  for (const code of [...etat().salons.keys()]) fermer(code);
}

function salonDe(code: string): Salon {
  const s = etat().salons.get(code);
  if (!s) throw new ErreurBal("INTROUVABLE", "Ce salon est fermé.");
  return s;
}

function joueurDe(s: Salon, jeton: string): Joueur {
  for (const j of s.joueurs.values()) if (j.jeton === jeton) return j;
  throw new ErreurBal("INTERDIT", "Rejoins le salon d'abord.");
}

function exigerHote(s: Salon, j: Joueur) {
  if (s.hoteId !== j.id) throw new ErreurBal("INTERDIT", "Seul celui qui a ouvert le salon peut faire ça.");
}

function exigerPhase(s: Salon, ...phases: PhaseBal[]) {
  if (!phases.includes(s.phase)) throw new ErreurBal("MAUVAISE_PHASE", "Ce n'est plus le moment.");
}

/** La figurine que joue ce joueur dans la partie en cours. */
const figurineDe = (p: Partie, joueurId: string): IdBal | null => [...p.joueurs].find(([, j]) => j === joueurId)?.[0] ?? null;

function maFigurine(s: Salon, j: Joueur): { p: Partie; moi: IdBal } {
  const p = s.partie;
  const moi = p && figurineDe(p, j.id);
  if (!p || !moi) throw new ErreurBal("INTERDIT", "Tu joues la prochaine partie.");
  return { p, moi };
}

/** Joué par l'ordinateur : une place vide, ou un joueur parti. */
function ordinateur(s: Salon, p: Partie, id: IdBal): boolean {
  const j = s.joueurs.get(p.joueurs.get(id) ?? "");
  return !j?.enLigne;
}

// --- Vues --------------------------------------------------------------------------------

/** Ce qu'un joueur a le droit de voir : son mot seulement ; les votes une fois tous comptés ; les deux mots à la fin. */
function vuePartie(s: Salon, p: Partie, pour: Joueur): PartieBalVue {
  const { bal } = p;
  const moi = figurineDe(p, pour.id);
  const mot = moi && bal.gens.find((g) => g.id === moi)!.mot;
  const intrus = bal.gens.find((g) => g.role === "intrus")!;
  const cible = s.phase === "masque" || s.phase === "fin" ? p.issue?.cible : null;
  return {
    numero: s.numero,
    gens: bal.gens.map((g) => {
      const joueur = p.joueurs.get(g.id) ?? null;
      const j = joueur ? s.joueurs.get(joueur) : undefined;
      return {
        id: g.id,
        joueur,
        nom: j?.nom || null,
        couleur: s.seul ? null : (j?.couleur ?? null),
        indices: g.indices,
        pret: s.phase === "carton" ? p.prets.has(g.id) || ordinateur(s, p, g.id) : s.phase === "vote" && !!p.votes[g.id],
      };
    }),
    tour: bal.tour,
    parle: s.phase === "indices" ? bal.passage[p.rang] : null,
    dit: p.dit,
    moi,
    mot,
    genre: bal.paire.genre,
    carte: carteDe(bal, mot),
    vote: (moi && p.votes[moi]) || null,
    finLe: p.finLe,
    raison: p.raison,
    remarque: s.phase === "vote" ? p.remarque : null,
    votes: s.phase === "votes" || s.phase === "sauve" ? p.comptes : null,
    revele: cible ? { id: cible, role: cible === intrus.id ? "intrus" : "invite" } : null,
    fin: s.phase === "fin" && bal.fin ? { gagne: bal.fin.gagne, intrus: intrus.id, mot: bal.mot, carte: carteDe(bal, bal.mot), motIntrus: bal.motIntrus, carteIntrus: carteDe(bal, bal.motIntrus) } : null,
  };
}

function vue(s: Salon, pour: Joueur, maintenant = Date.now()): VueBal {
  return {
    code: s.code,
    moi: pour.id,
    seul: s.seul,
    phase: s.phase,
    reglages: s.reglages,
    joueurs: [...s.joueurs.values()].map((j) => ({ id: j.id, nom: j.nom, figurine: j.figurine, perso: j.perso, couleur: j.couleur, enLigne: j.enLigne, hote: j.id === s.hoteId, victoires: j.victoires })),
    partie: s.partie && vuePartie(s, s.partie, pour),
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

// --- Le salon ----------------------------------------------------------------------------

/** Ouvre un salon vide ; le premier qui le rejoint en devient l'hôte. `seul` : contre l'ordinateur, personne d'autre n'entre. */
export function creerSalon({ seul = false, reglages = {} }: { seul?: boolean; reglages?: Partial<ReglagesBal> } = {}, maintenant = Date.now()): string {
  menage(maintenant);
  const code = etat().salons.size < MAX_SALONS ? codeLibre() : null;
  if (!code) throw new ErreurBal("TROP_DE_TENTATIVES", "Trop de parties en cours. Réessaie dans un moment.");
  etat().salons.set(code, {
    code,
    seul,
    creeLe: maintenant,
    actifLe: maintenant,
    hoteId: "",
    joueurs: new Map(),
    phase: "attente",
    reglages: { ...REGLAGES_BAL, ...reglages },
    partie: null,
    numero: 0,
    sorties: [],
    ecouteurs: new Map(),
    minuteur: null,
    bavard: null,
  });
  return code;
}

export function existe(code: string): boolean {
  return etat().salons.has(code);
}
declarerCodes("bal", existe);
const EN_COURS: readonly PhaseBal[] = ["carton", "indices", "suite", "vote", "votes", "masque", "sauve"];
// Arrivé en pleine partie, on regarde et on joue la suivante. Une partie contre l'ordinateur ne s'annonce pas.
declarerParties("bal", MAX_BAL, () => etat().salons, (s) => ({
  enCours: EN_COURS.includes(s.phase),
  ou: s.partie ? (["vote", "votes", "masque", "sauve"].includes(s.phase) ? "Le vote" : `Tour ${s.partie.bal.tour}`) : undefined,
  accepte: !s.seul,
  reservee: s.seul,
}));

export function joueurPresent(code: string, jeton: string): boolean {
  const s = etat().salons.get(code);
  return !!s && [...s.joueurs.values()].some((j) => j.jeton === jeton);
}

const prises = (s: Salon, sauf?: Joueur) => [...s.joueurs.values()].filter((j) => j !== sauf).map((j) => j.perso);

/** Rejoindre (ou revenir) : le même appareil retrouve sa place. Chacun sa figurine : un masque chacun, à la couleur du joueur. */
export function rejoindre(code: string, jeton: string, identite: Identite, perso?: IdBal): string {
  const s = salonDe(code);
  for (const j of s.joueurs.values())
    if (j.jeton === jeton) {
      Object.assign(j, identite);
      diffuser(s);
      return j.id;
    }
  if (s.seul && s.joueurs.size) throw new ErreurBal("INTROUVABLE", "Ce salon est fermé.");
  if (s.joueurs.size >= MAX_BAL) throw new ErreurBal("INTERDIT", "Le bal est complet.");
  const p = prises(s);
  const libres = IDS.filter((f) => !p.includes(f));
  const voulu = [perso, identite.figurine].find((f): f is IdBal => estDuBal(f) && !p.includes(f));
  const id = `j${randomInt(1e9).toString(36)}${s.joueurs.size}`;
  const figurine = voulu ?? libres[randomInt(libres.length)];
  const couleur = couleurLibre([...s.joueurs.values()].map((j) => j.couleur), figurine);
  s.joueurs.set(id, { ...identite, id, jeton, perso: figurine, couleur, connexions: 0, enLigne: true, victoires: 0 });
  if (!s.hoteId || !s.joueurs.has(s.hoteId)) s.hoteId = id;
  diffuser(s);
  attendreFlux(code, id);
  return id;
}

/** Changer de figurine, avant la partie ou entre deux. */
export function choisirPerso(code: string, jeton: string, perso: IdBal) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "attente", "fin");
  if (prises(s, j).includes(perso)) throw new ErreurBal("INVALIDE", "Cette figurine est déjà prise.");
  j.perso = perso;
  diffuser(s);
}

export function regler(code: string, jeton: string, reglages: Partial<ReglagesBal>) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  s.reglages = { ...s.reglages, ...reglages };
  diffuser(s);
}

/** Quitter pour de bon. En pleine partie, l'ordinateur prend sa place. */
export function quitter(code: string, jeton: string) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  s.joueurs.delete(j.id);
  s.ecouteurs.delete(j.id);
  if (!s.joueurs.size) return fermer(code);
  const p = s.partie;
  const f = p && figurineDe(p, j.id);
  if (p && f) p.joueurs.delete(f);
  if (s.hoteId === j.id) s.hoteId = ([...s.joueurs.values()].find((x) => x.enLigne) ?? [...s.joueurs.values()][0]).id;
  reprendre(s);
  diffuser(s);
}

/** Le flux d'un joueur s'ouvre : il est en ligne, et reçoit sa vue tout de suite puis à chaque changement. */
export function ecouter(code: string, jeton: string, recevoir: (vue: VueBal) => void): () => void {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  const liste = s.ecouteurs.get(j.id) ?? new Set();
  s.ecouteurs.set(j.id, liste);
  liste.add(recevoir);
  j.connexions += 1;
  const revient = !j.enLigne;
  j.enLigne = true;
  veillerHote(code, s);
  if (revient) reprendre(s);
  if (revient) diffuser(s);
  else recevoir(vue(s, j));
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
  reprendre(s);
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

// --- La partie ---------------------------------------------------------------------------

function arreter(s: Salon) {
  if (s.minuteur) clearTimeout(s.minuteur);
  if (s.bavard) clearTimeout(s.bavard);
  s.minuteur = s.bavard = null;
}

/** Une seule horloge par salon : la suite de la partie, dans `ms`. */
function plusTard(s: Salon, ms: number, suite: () => void) {
  if (s.minuteur) clearTimeout(s.minuteur);
  s.minuteur = setTimeout(() => {
    s.minuteur = null;
    if (etat().salons.get(s.code) !== s) return;
    suite();
    diffuser(s);
  }, ms);
  s.minuteur.unref?.();
}

/** Laisse du temps aux joueurs, avec un minuteur affiché ; sans limite quand on joue seul. */
function laisser(s: Salon, p: Partie, ms: number, suite: () => void) {
  if (s.seul) return void (p.finLe = null);
  // Un joueur qui part ou revient ne remet pas le minuteur à zéro.
  p.finLe ??= Date.now() + ms;
  plusTard(s, Math.max(0, p.finLe - Date.now()) + MARGE_MS, suite);
}

/** Une paire du thème, jamais sortie dans ce salon tant qu'il en reste ; le mélange tire d'abord au sort ce qu'on aura (film, série…). */
function tirerPaire(s: Salon): number {
  const voulus = GENRES[s.reglages.theme];
  const genre = voulus[randomInt(voulus.length)];
  const toutes = LEXIQUE.paires.flatMap((p, i) => (p.genre === genre ? [i] : []));
  let neuves = toutes.filter((i) => !s.sorties.includes(i));
  if (!neuves.length) {
    s.sorties = s.sorties.filter((i) => !toutes.includes(i));
    neuves = toutes;
  }
  const paire = neuves[randomInt(neuves.length)];
  s.sorties.push(paire);
  return paire;
}

/** Lance la partie (ou la suivante) : les joueurs en ligne, et l'ordinateur pour compléter. */
export function lancer(code: string, jeton: string) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  const joueurs = [...s.joueurs.values()].filter((j) => j.enLigne);
  if (!s.seul && joueurs.length < 2) throw new ErreurBal("INVALIDE", "Il faut au moins un ami.");
  const ids = joueurs.map((j) => j.perso);
  const libres = melanger(IDS.filter((f) => !ids.includes(f)), hasard);
  while (ids.length < Math.max(MIN_BAL, s.reglages.taille)) ids.push(libres.pop()!);
  const paire = tirerPaire(s);
  s.numero++;
  s.phase = "carton";
  s.partie = {
    bal: creer({ ids: melanger(ids, hasard), sans: s.reglages.sans, lexique: LEXIQUE, hasard, paire }),
    joueurs: new Map(joueurs.map((j) => [j.perso, j.id])),
    debutLe: Date.now(),
    rang: 0,
    dit: false,
    prets: new Set(),
    votes: {},
    comptes: null,
    issue: null,
    raison: null,
    remarque: null,
    finLe: null,
  };
  reprendre(s);
  diffuser(s);
}

/**
 * (Re)met l'horloge au moment où en est la partie : à chaque étape, et quand quelqu'un part ou revient. Plus personne devant
 * son écran : la partie attend.
 */
function reprendre(s: Salon) {
  const p = s.partie;
  arreter(s);
  if (!p || ![...s.joueurs.values()].some((j) => j.enLigne)) return;
  const { bal } = p;
  const vrais = bal.gens.map((g) => g.id).filter((id) => !ordinateur(s, p, id));
  switch (s.phase) {
    case "carton":
      if (vrais.every((id) => p.prets.has(id))) return parler(s, p, 0);
      return laisser(s, p, LIRE_LE_CARTON_MS, () => parler(s, p, 0));
    case "indices": {
      if (p.dit) return plusTard(s, DUREES.mot, () => (p.rang + 1 < bal.passage.length ? parler(s, p, p.rang + 1) : finDuTour(s, p)));
      const id = bal.passage[p.rang];
      const auto = () => prononcer(s, p, idee(bal, id));
      if (vrais.includes(id)) return laisser(s, p, s.reglages.temps * 1000, auto);
      p.finLe = null;
      return plusTard(s, REFLECHIR_MS[0] + randomInt(REFLECHIR_MS[1] - REFLECHIR_MS[0]), auto);
    }
    case "suite":
      return plusTard(s, p.raison ? DUREES.raison : DUREES.tour, () => parler(s, p, 0));
    case "vote":
      if (vrais.every((id) => p.votes[id])) return compter(s, p);
      bavarder(s, p);
      return laisser(s, p, s.reglages.temps * 1000, () => compter(s, p));
    case "votes":
      return plusTard(s, DUREES.voix * bal.gens.length + DUREES.apresVotes, () => trancher(s, p));
    case "masque":
      return plusTard(s, DUREES.masque, () => finir(s, p));
    case "sauve":
      return plusTard(s, DUREES.sauve, () => finir(s, p));
  }
}

function passerA(s: Salon, p: Partie, phase: PhaseBal) {
  s.phase = phase;
  p.finLe = null;
  p.dit = false;
  reprendre(s);
}

function parler(s: Salon, p: Partie, rang: number) {
  p.rang = rang;
  p.raison = null;
  passerA(s, p, "indices");
}

function prononcer(s: Salon, p: Partie, mot: string) {
  direIndice(p.bal, p.bal.passage[p.rang], mot);
  p.dit = true;
  p.finLe = null;
  reprendre(s);
}

function finDuTour(s: Salon, p: Partie) {
  if (p.bal.tour < TOURS) {
    tourSuivant(p.bal);
    return passerA(s, p, "suite");
  }
  p.votes = {};
  p.comptes = null;
  p.remarque = null;
  passerA(s, p, "vote");
}

/** Pendant le vote, l'un de ceux que joue l'ordinateur s'étonne d'un indice. */
function bavarder(s: Salon, p: Partie) {
  if (p.remarque) return;
  s.bavard = setTimeout(() => {
    s.bavard = null;
    if (etat().salons.get(s.code) !== s || s.phase !== "vote") return;
    p.remarque = remarque(p.bal, p.bal.gens.map((g) => g.id).filter((id) => ordinateur(s, p, id)));
    if (p.remarque) diffuser(s);
  }, 1200);
  s.bavard.unref?.();
}

/** Tout le monde a voté (ou le temps est passé) : l'ordinateur vote pour les places qu'il tient et pour les absents. */
function compter(s: Salon, p: Partie) {
  const { bal } = p;
  for (const g of bal.gens) p.votes[g.id] ??= voteOrdinateur(bal, g.id);
  p.comptes = melanger(bal.gens.map((g) => ({ de: g.id, pour: p.votes[g.id]! })), hasard);
  p.issue = depouiller(bal, p.votes);
  passerA(s, p, "votes");
}

function trancher(s: Salon, p: Partie) {
  const { bal } = p;
  const { cible, encore, egal } = p.issue!;
  if (encore) {
    p.raison = egal ? "egal" : "hesite";
    tourSuivant(bal);
    return passerA(s, p, "suite");
  }
  demasquer(bal, cible);
  passerA(s, p, cible ? "masque" : "sauve");
}

/** La fin : une victoire de plus pour ceux du bon côté, la partie notée dans l'historique. */
function finir(s: Salon, p: Partie) {
  s.phase = "fin";
  p.finLe = null;
  const { bal } = p;
  const { gagne, qui } = bal.fin!;
  const joueurs = [...p.joueurs].flatMap(([f, id]) => {
    const j = s.joueurs.get(id);
    return j ? [{ j, f, gagnant: qui.includes(f) }] : [];
  });
  for (const { j, gagnant } of joueurs) if (gagnant) j.victoires++;
  noterPartie({
    jeu: "bal",
    debut: new Date(p.debutLe),
    reglages: { mode: s.seul ? "seul" : "salon", taille: bal.gens.length, sans: s.reglages.sans, theme: s.reglages.theme },
    resultat: { gagne, tours: bal.tour, sansMot: !bal.motIntrus, joueurs: joueurs.length },
    joueurs: joueurs.map(({ j, f, gagnant }) => ({ compteId: j.compteId, appareil: j.jeton, nom: j.nom, figurine: f, gagnant })),
  });
}

// --- Les gestes --------------------------------------------------------------------------

/** « C'est retenu » : on a lu son carton. */
export function pret(code: string, jeton: string) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "carton");
  const { p, moi } = maFigurine(s, j);
  p.prets.add(moi);
  reprendre(s);
  diffuser(s);
}

function aSonTour(s: Salon, j: Joueur) {
  exigerPhase(s, "indices");
  const { p, moi } = maFigurine(s, j);
  if (p.dit || p.bal.passage[p.rang] !== moi) throw new ErreurBal("MAUVAISE_PHASE", "Ce n'est plus ton tour.");
  return { p, moi };
}

export function dire(code: string, jeton: string, mot: string) {
  const s = salonDe(code);
  const { p, moi } = aSonTour(s, joueurDe(s, jeton));
  const raison = refus(p.bal, moi, mot);
  if (raison) throw new ErreurBal("INVALIDE", raison);
  prononcer(s, p, mot);
  diffuser(s);
}

/** « Une idée ? » : le mot que dirait l'ordinateur. Seulement contre lui, pas entre amis. */
export function suggerer(code: string, jeton: string): string {
  const s = salonDe(code);
  if (!s.seul) throw new ErreurBal("INTERDIT", "Entre amis, à toi de trouver.");
  const { p, moi } = aSonTour(s, joueurDe(s, jeton));
  return idee(p.bal, moi);
}

/** Voter quelqu'un ou un tour de plus ; on peut changer d'avis tant que tout le monde n'a pas voté. */
export function voter(code: string, jeton: string, pour: Voix) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "vote");
  const { p, moi } = maFigurine(s, j);
  const { bal } = p;
  if (pour === moi) throw new ErreurBal("INVALIDE", "Pas toi.");
  if (pour === "encore" ? bal.tour >= MAX_TOURS : !bal.gens.some((g) => g.id === pour)) throw new ErreurBal("INVALIDE", "Choisis quelqu'un.");
  p.votes[moi] = pour;
  reprendre(s);
  diffuser(s);
}

/** Pour les tests : la vue d'un joueur, et la partie telle que le serveur la connaît. */
export function _vue(code: string, jeton: string): VueBal {
  const s = salonDe(code);
  return vue(s, joueurDe(s, jeton));
}
export const _bal = (code: string): Bal => salonDe(code).partie!.bal;

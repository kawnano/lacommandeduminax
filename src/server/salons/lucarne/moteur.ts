import "server-only";
import { randomInt } from "node:crypto";
import { emballer, IMAGES_PAR_SECONDE, MAX_JOUEURS_LUCARNE, type EntreeEnvoyee, type JoueurLucarneVue, type PhaseLucarne, type VueSalonLucarne } from "@/lib/lucarne/duel";
import { ENTREE_VIDE, IDS_DE_BASE, PAS, creerMatch, estIdFigurine, pas, type Entree, type Evenement, type IdFigurine, type Match } from "@/lib/lucarne/regles";
import { couleurLibre } from "@/lib/joueurs";
import type { CodeErreur } from "@/lib/types";
import { noterPartie } from "../../activite/service";
import { noterDuelGagne } from "../../lucarne/service";
import { codeLibre, declarerCodes } from "../codes";
import { declarerParties } from "../parties";
import type { Identite } from "../moteur";

/**
 * Les duels de La lucarne, tenus dans la mémoire du serveur comme les autres salons : le serveur fait tourner le match
 * (les mêmes règles que le solo) et pousse à chacun son image du match ; les écrans n'envoient que leurs touches.
 * Un redémarrage du site ferme les salons. Ni base ni requête ici (voir service.ts).
 */

export class ErreurLucarne extends Error {
  constructor(
    readonly code: CodeErreur,
    message: string,
  ) {
    super(message);
    this.name = "ErreurLucarne";
  }
}

type Joueur = Identite & {
  id: string;
  jeton: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  perso: IdFigurine;
  connexions: number;
  enLigne: boolean;
  /** Combien de fois il est parti : l'abandon ne vaut que pour le dernier départ. */
  departs: number;
  victoires: number;
  /** Numéro du dernier envoi, touches tenues, appuis comptés et appuis pas encore joués (saut, frappe, pouvoir). */
  envoi: number;
  tenu: Entree;
  appuis: [number, number, number];
  enAttente: [boolean, boolean, boolean];
};

type Partie = { match: Match; ids: [string, string]; debutLe: number; dernier: number; reste: number; images: number; evenements: Evenement[] };

type Salon = {
  code: string;
  creeLe: number;
  actifLe: number;
  hoteId: string;
  joueurs: Map<string, Joueur>;
  phase: PhaseLucarne;
  partie: Partie | null;
  duel: [string, string] | null;
  score: [number, number] | null;
  abandon: string | null;
  numero: number;
  ecouteurs: Map<string, Set<(message: string) => void>>;
  horloge: ReturnType<typeof setInterval> | null;
};

export const MAX_SALONS = 30;
const VIDE_APRES_MS = 15 * 60_000;
/** Plus de place pour un nouveau salon : ceux où il n'y a personne ferment plus tôt. */
const VIDE_SI_PLEIN_MS = 60_000;
const DUREE_MAX_MS = 6 * 3600_000;
const GRACE_HORS_LIGNE_MS = 4_000;
const PASSE_LA_MAIN_MS = 20_000;
/** Le temps d'ouvrir son flux après avoir pris sa place. */
const ARRIVEE_MS = 20_000;
/** Parti en plein match et pas revenu après ce temps : il perd par abandon. */
const ABANDON_MS = 15_000;
/** Le serveur avance le match 60 fois par seconde et envoie une image sur deux. */
const BATTEMENT_MS = 1000 / 60;
const BATTEMENTS_PAR_IMAGE = Math.round(60 / IMAGES_PAR_SECONDE);

const CLE = Symbol.for("minax.salons.lucarne");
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
  arreterHorloge(s);
  etat().salons.delete(code);
}

/** Pour les tests : tout effacer. */
export function _toutFermer() {
  for (const code of [...etat().salons.keys()]) fermer(code);
}

function salonDe(code: string): Salon {
  const s = etat().salons.get(code);
  if (!s) throw new ErreurLucarne("INTROUVABLE", "Ce duel est terminé.");
  return s;
}

function joueurDe(s: Salon, jeton: string): Joueur {
  for (const j of s.joueurs.values()) if (j.jeton === jeton) return j;
  throw new ErreurLucarne("INTERDIT", "Rejoins le duel d'abord.");
}

function exigerPhase(s: Salon, ...phases: PhaseLucarne[]) {
  if (!phases.includes(s.phase)) throw new ErreurLucarne("MAUVAISE_PHASE", "Ce n'est plus le moment.");
}

// --- Vues --------------------------------------------------------------------------------

function vue(s: Salon, pour: Joueur, maintenant = Date.now()): VueSalonLucarne {
  const joueurs: JoueurLucarneVue[] = [...s.joueurs.values()].map((j) => ({
    id: j.id,
    nom: j.nom,
    figurine: j.figurine,
    couleur: j.couleur,
    perso: j.perso,
    enLigne: j.enLigne,
    hote: j.id === s.hoteId,
    victoires: j.victoires,
  }));
  return { k: "salon", code: s.code, moi: pour.id, phase: s.phase, joueurs, duel: s.duel, score: s.score, abandon: s.abandon, numero: s.numero, maintenant };
}

function envoyer(s: Salon, message: (j: Joueur) => string) {
  for (const [id, fonctions] of s.ecouteurs) {
    const j = s.joueurs.get(id);
    if (!j || !fonctions.size) continue;
    const m = message(j);
    for (const f of fonctions) f(m);
  }
}

function diffuser(s: Salon) {
  s.actifLe = Date.now();
  envoyer(s, (j) => JSON.stringify(vue(s, j)));
}

// --- Le salon ----------------------------------------------------------------------------

/** Ouvre un salon vide ; le premier qui le rejoint en devient l'hôte. */
export function creerSalon(maintenant = Date.now()): string {
  menage(maintenant);
  if (etat().salons.size >= MAX_SALONS) throw new ErreurLucarne("TROP_DE_TENTATIVES", "Trop de duels en cours. Réessaie dans un moment.");
  const code = codeLibre();
  if (!code) throw new ErreurLucarne("TROP_DE_TENTATIVES", "Trop de duels en cours. Réessaie dans un moment.");
  etat().salons.set(code, {
    code,
    creeLe: maintenant,
    actifLe: maintenant,
    hoteId: "",
    joueurs: new Map(),
    phase: "attente",
    partie: null,
    duel: null,
    score: null,
    abandon: null,
    numero: 0,
    ecouteurs: new Map(),
    horloge: null,
  });
  return code;
}

export function existe(code: string): boolean {
  return etat().salons.has(code);
}
declarerCodes("lucarne", existe);
declarerParties("lucarne", MAX_JOUEURS_LUCARNE, () => etat().salons, (s) => ({ enCours: s.phase === "match", accepte: s.phase !== "match" }));

export function joueurPresent(code: string, jeton: string): boolean {
  const s = etat().salons.get(code);
  return !!s && [...s.joueurs.values()].some((j) => j.jeton === jeton);
}

/**
 * La figurine de jeu par défaut : celle du compte si c'est une figurine de départ de La lucarne, sinon une de départ au hasard, différente de l'autre.
 * Une figurine de compte qui est aussi à gagner dans le jeu (l'IA) ne se prend pas par défaut : elle se gagne.
 */
function persoParDefaut(s: Salon, identite: Identite, voulu?: IdFigurine): IdFigurine {
  if (voulu) return voulu;
  if (estIdFigurine(identite.figurine) && (IDS_DE_BASE as readonly string[]).includes(identite.figurine)) return identite.figurine;
  const pris = new Set([...s.joueurs.values()].map((j) => j.perso));
  const libres = IDS_DE_BASE.filter((i) => !pris.has(i));
  return libres[randomInt(libres.length)];
}

/** Rejoindre (ou revenir) : le même appareil retrouve sa place. Deux places, pas plus. */
export function rejoindre(code: string, jeton: string, identite: Identite, perso?: IdFigurine): string {
  const s = salonDe(code);
  for (const j of s.joueurs.values()) {
    if (j.jeton === jeton) {
      Object.assign(j, identite);
      if (perso && s.phase !== "match") j.perso = perso;
      diffuser(s);
      return j.id;
    }
  }
  if (s.joueurs.size >= MAX_JOUEURS_LUCARNE) throw new ErreurLucarne("INTERDIT", "Ce duel est complet.");
  if (s.phase === "match") throw new ErreurLucarne("MAUVAISE_PHASE", "Le duel a déjà commencé.");
  const id = `j${randomInt(1e9).toString(36)}${s.joueurs.size}`;
  const figurine = persoParDefaut(s, identite, perso);
  s.joueurs.set(id, {
    ...identite,
    id,
    jeton,
    couleur: couleurLibre([...s.joueurs.values()].map((j) => j.couleur), figurine),
    perso: figurine,
    connexions: 0,
    enLigne: true,
    departs: 0,
    victoires: 0,
    envoi: 0,
    tenu: { ...ENTREE_VIDE },
    appuis: [0, 0, 0],
    enAttente: [false, false, false],
  });
  if (!s.hoteId || !s.joueurs.has(s.hoteId)) s.hoteId = id;
  diffuser(s);
  attendreFlux(code, id);
  return id;
}

/** Changer de figurine, avant le match ou entre deux. */
export function choisirPerso(code: string, jeton: string, perso: IdFigurine) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "attente", "fin");
  j.perso = perso;
  diffuser(s);
}

/** Quitter pour de bon. Pendant le match, l'autre gagne par abandon. */
export function quitter(code: string, jeton: string) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  if (s.phase === "match") finir(s, j);
  s.joueurs.delete(j.id);
  s.ecouteurs.delete(j.id);
  if (!s.joueurs.size) return fermer(code);
  if (s.hoteId === j.id) s.hoteId = ([...s.joueurs.values()].find((x) => x.enLigne) ?? [...s.joueurs.values()][0]).id;
  diffuser(s);
}

/** Le flux d'un joueur s'ouvre : il est en ligne, et reçoit sa vue tout de suite puis à chaque changement. */
export function ecouter(code: string, jeton: string, recevoir: (message: string) => void): () => void {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  const liste = s.ecouteurs.get(j.id) ?? new Set();
  s.ecouteurs.set(j.id, liste);
  liste.add(recevoir);
  j.connexions += 1;
  const revient = !j.enLigne;
  j.enLigne = true;
  // Un écran rechargé recompte ses envois depuis zéro.
  j.envoi = 0;
  veillerHote(code, s);
  recevoir(JSON.stringify(vue(s, j)));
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
  // Parti en plein match : sa figurine s'arrête (le match continue, il peut revenir) ; pas revenu à temps, il perd.
  j.tenu = { ...ENTREE_VIDE };
  diffuser(s);
  if (s.phase === "match") {
    const numero = s.numero;
    const depart = ++j.departs;
    const t = setTimeout(() => {
      if (etat().salons.get(code) === s && s.phase === "match" && s.numero === numero && j.departs === depart && !j.enLigne && s.joueurs.get(id) === j) finir(s, j);
    }, ABANDON_MS);
    t.unref?.();
  }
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

// --- Le match ----------------------------------------------------------------------------

function arreterHorloge(s: Salon) {
  if (s.horloge) clearInterval(s.horloge);
  s.horloge = null;
}

/** Lance le match (ou la revanche) : l'hôte à gauche, l'autre à droite. */
export function lancer(code: string, jeton: string, maintenant = Date.now()) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  if (s.hoteId !== j.id) throw new ErreurLucarne("INTERDIT", "Seul celui qui a ouvert le salon peut lancer.");
  exigerPhase(s, "attente", "fin");
  const autre = [...s.joueurs.values()].find((x) => x.id !== j.id && x.enLigne);
  if (!autre) throw new ErreurLucarne("INVALIDE", "Il faut un adversaire.");
  for (const x of [j, autre]) {
    x.tenu = { ...ENTREE_VIDE };
    x.enAttente = [false, false, false];
    x.appuis = [0, 0, 0];
    x.envoi = 0;
  }
  s.duel = [j.id, autre.id];
  s.score = null;
  s.abandon = null;
  s.numero++;
  s.phase = "match";
  s.partie = { match: creerMatch(j.perso, autre.perso), ids: [j.id, autre.id], debutLe: maintenant, dernier: maintenant, reste: 0, images: 0, evenements: [] };
  diffuser(s);
  arreterHorloge(s);
  s.horloge = setInterval(() => {
    try {
      battre(s);
    } catch (erreur) {
      // Le match ne peut plus avancer : retour au salon, au lieu d'un écran figé et d'une erreur soixante fois par seconde.
      console.error("[lucarne] match arrêté", erreur);
      arreterHorloge(s);
      s.partie = null;
      s.phase = "attente";
      diffuser(s);
    }
  }, BATTEMENT_MS);
  s.horloge.unref?.();
}

const ACTIONS = ["saut", "frappe", "pouvoir"] as const;

/** Les touches d'un joueur. Un appui compté mais déjà relâché est joué au prochain pas. */
export function entree(code: string, jeton: string, e: EntreeEnvoyee) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  if (s.phase !== "match" || e.n <= j.envoi) return;
  j.envoi = e.n;
  ACTIONS.forEach((a, k) => {
    // Un écran rechargé recompte depuis zéro : on repart de son compte.
    const plus = e.appuis[k] > j.appuis[k];
    if (plus || e.appuis[k] < j.appuis[k] - 3) {
      if (plus || e[a]) j.enAttente[k] = true;
      j.appuis[k] = e.appuis[k];
    }
  });
  j.tenu = { g: e.g, d: e.d, saut: e.saut, frappe: e.frappe, pouvoir: e.pouvoir };
}

/** Un battement de l'horloge : le match avance du temps écoulé, une image part un battement sur deux. */
function battre(s: Salon, maintenant = Date.now()) {
  const p = s.partie;
  if (etat().salons.get(s.code) !== s || !p) return arreterHorloge(s);
  p.reste += Math.min(0.1, (maintenant - p.dernier) / 1000);
  p.dernier = maintenant;
  const m = p.match;
  while (p.reste >= PAS) {
    p.ids.forEach((id, k) => {
      const j = s.joueurs.get(id);
      const e = m.joueurs[k].entree;
      if (!j) return Object.assign(e, ENTREE_VIDE);
      Object.assign(e, j.tenu);
      ACTIONS.forEach((a, n) => {
        if (j.enAttente[n]) e[a] = true;
      });
    });
    pas(m, PAS);
    // Un appui en attente est joué une fois, au premier pas : ensuite, seule la touche tenue compte.
    for (const id of p.ids) s.joueurs.get(id)?.enAttente.fill(false);
    p.reste -= PAS;
    p.evenements.push(...m.evenements);
    m.evenements.length = 0;
  }
  p.images++;
  if (p.images % BATTEMENTS_PAR_IMAGE === 0 || m.fini) {
    const texte = emballer(m, maintenant, p.evenements);
    p.evenements = [];
    s.actifLe = maintenant;
    envoyer(s, () => texte);
  }
  if (m.fini) finir(s);
}

/** La fin du match (ou un abandon) : le score, une victoire de plus, la partie notée dans l'historique. */
function finir(s: Salon, parti?: Joueur) {
  const p = s.partie;
  arreterHorloge(s);
  if (!p) return;
  const [a, b] = p.match.joueurs;
  const score: [number, number] = [a.buts, b.buts];
  let gagnant: string | null = score[0] > score[1] ? p.ids[0] : score[1] > score[0] ? p.ids[1] : null;
  if (parti) gagnant = p.ids.find((id) => id !== parti.id) ?? null;
  if (gagnant) {
    const g = s.joueurs.get(gagnant);
    if (g) g.victoires++;
    // Objectif de la Livreuse : un vrai match gagné (pas un abandon), contre un autre compte ou un joueur sans compte.
    const k = p.ids.indexOf(gagnant);
    const perdant = s.joueurs.get(p.ids[1 - k]);
    if (g?.compteId && !parti && perdant && perdant.compteId !== g.compteId) noterDuelGagne(g.compteId, score[1 - k]);
  }
  s.score = score;
  s.abandon = parti?.id ?? null;
  s.phase = "fin";
  s.partie = null;
  for (const j of s.joueurs.values()) j.tenu = { ...ENTREE_VIDE };
  noterPartie({
    jeu: "lucarne",
    debut: new Date(p.debutLe),
    reglages: { mode: "duel" },
    resultat: { buts: score, ...(parti ? { abandon: true } : {}) },
    joueurs: p.ids
      .map((id, k) => {
        const j = id === parti?.id ? parti : s.joueurs.get(id);
        if (!j) return null;
        const gagne = id === gagnant;
        return { compteId: j.compteId, appareil: j.jeton, nom: j.nom, figurine: j.figurine, score: score[k], rang: gagne || !gagnant ? 1 : 2, gagnant: gagne };
      })
      .filter((x) => x !== null),
  });
  diffuser(s);
}

/** Pour les tests : la vue d'un joueur, faire avancer le match sans attendre, ou le finir. */
export function _vue(code: string, jeton: string): VueSalonLucarne {
  const s = salonDe(code);
  return vue(s, joueurDe(s, jeton));
}
export function _match(code: string): Match | null {
  return salonDe(code).partie?.match ?? null;
}
export function _avancer(code: string, ms: number) {
  const s = salonDe(code);
  if (s.partie) {
    s.partie.dernier -= ms;
    battre(s);
  }
}
export function _finir(code: string) {
  const s = salonDe(code);
  if (s.partie) {
    s.partie.match.fini = true;
    finir(s);
  }
}

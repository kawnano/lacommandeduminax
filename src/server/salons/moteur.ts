import "server-only";
import { randomInt } from "node:crypto";
import {
  CHOIX_INDICE,
  CHOIX_POSE,
  CHOIX_TOURS,
  MAX_JOUEURS,
  MIN_JOUEURS,
  REGLAGES_DEFAUT,
  points,
  pointsBalance,
  type Carte,
  type CarteAjoutee,
  type Indice,
  type JoueurVue,
  type Phase,
  type Reglages,
  type VueSalon,
} from "@/lib/balance";
import { couleurLibre } from "@/lib/joueurs";
import type { CodeErreur } from "@/lib/types";
import { noterPartie, rangs } from "../activite/service";
import { codeLibre, declarerCodes } from "./codes";
import { declarerParties } from "./parties";

/**
 * Les salons de La balance (docs/briefs/la-balance.md), tenus dans la mémoire du serveur.
 * Un seul processus sert chaque site : il arbitre tout (minuteurs, cible, points) et pousse à chaque joueur sa vue.
 * Rien n'est gardé en base ici : un redémarrage du site ferme les salons (limite connue, dite au PO).
 * Ce module ne touche ni à la base ni à la requête : les routes de src/app/api/salons/ s'en chargent.
 */

export class ErreurSalon extends Error {
  constructor(
    readonly code: CodeErreur,
    message: string,
  ) {
    super(message);
    this.name = "ErreurSalon";
  }
}

/** Qui joue : un compte (son nom et sa figurine) ou un visiteur (pseudo et figurine choisis). */
export type Identite = { nom: string; figurine: string; compteId: string | null; admin: boolean };

type Joueur = Identite & {
  id: string;
  /** Empreinte du jeton de l'appareil (cookie) : c'est lui qui reconnaît le joueur. */
  jeton: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  connexions: number;
  enLigne: boolean;
  horsLigneDepuis: number | null;
  score: number;
};

type Manche = {
  numero: number;
  balanceId: string;
  carte: Carte;
  cible: number;
  indice: Indice | null;
  finLe: number | null;
  devins: string[];
  positions: Map<string, number>;
  poses: Set<string>;
  points: Map<string, number> | null;
  passee: boolean;
};

type Ajoutee = Carte & { id: string; par: string; parJeton: string; dbId: string | null };

type Salon = {
  code: string;
  creeLe: number;
  actifLe: number;
  hoteId: string;
  joueurs: Map<string, Joueur>;
  phase: Phase;
  reglages: Reglages;
  pioche: Carte[];
  ordre: string[];
  manche: Manche | null;
  /** Début de la partie en cours (pour l'historique des parties). */
  debutLe: number | null;
  ajoutees: Ajoutee[];
  nbNosCartes: number;
  ecouteurs: Map<string, Set<(vue: VueSalon) => void>>;
  minuteur: ReturnType<typeof setTimeout> | null;
  diffusion: ReturnType<typeof setTimeout> | null;
};

/** Limites du serveur. */
export const MAX_SALONS = 50;
const VIDE_APRES_MS = 15 * 60_000;
/** Plus de place pour un nouveau salon : ceux où il n'y a personne ferment plus tôt. */
const VIDE_SI_PLEIN_MS = 60_000;
const DUREE_MAX_MS = 6 * 3600_000;
/** Un joueur sans connexion passe hors ligne après ce délai (le flux se reconnecte vite après une veille). */
const GRACE_HORS_LIGNE_MS = 4_000;
/** L'hôte hors ligne depuis ce délai passe la main. */
const PASSE_LA_MAIN_MS = 20_000;
/** Le temps d'ouvrir son flux après avoir pris sa place. */
const ARRIVEE_MS = 20_000;
/** Marge ajoutée aux minuteurs, pour la latence du réseau. */
const MARGE_MINUTEUR_MS = 600;
/** Au plus une diffusion tous les … ms par salon : les têtes qui glissent ne noient pas le réseau. */
const RYTHME_DIFFUSION_MS = 80;
const MAX_AJOUTEES = 40;

const CLE = Symbol.for("minax.salons");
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
  if (s.minuteur) clearTimeout(s.minuteur);
  if (s.diffusion) clearTimeout(s.diffusion);
  etat().salons.delete(code);
}

/** Pour les tests : tout effacer. */
export function _toutFermer() {
  for (const code of [...etat().salons.keys()]) fermer(code);
}

function melanger<T>(liste: T[]): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

function salonDe(code: string): Salon {
  const s = etat().salons.get(code);
  if (!s) throw new ErreurSalon("INTROUVABLE", "Ce salon n'existe plus.");
  return s;
}

function joueurDe(s: Salon, jeton: string): Joueur {
  for (const j of s.joueurs.values()) if (j.jeton === jeton) return j;
  throw new ErreurSalon("INTERDIT", "Rejoins le salon d'abord.");
}

function exigerHote(s: Salon, j: Joueur) {
  if (s.hoteId !== j.id) throw new ErreurSalon("INTERDIT", "Seul celui qui a lancé le salon peut faire ça.");
}

function exigerPhase(s: Salon, ...phases: Phase[]) {
  if (!phases.includes(s.phase)) throw new ErreurSalon("MAUVAISE_PHASE", "Ce n'est plus le moment.");
}

// --- Vues --------------------------------------------------------------------------------

function vue(s: Salon, pour: Joueur, maintenant = Date.now()): VueSalon {
  const m = s.manche;
  const revele = s.phase === "revele" || s.phase === "fin";
  const voitPositions = revele || (s.phase === "poser" && s.reglages.tetes === "visibles");
  const joueurs: JoueurVue[] = [...s.joueurs.values()].map((j) => ({
    id: j.id,
    nom: j.nom,
    figurine: j.figurine,
    couleur: j.couleur,
    enLigne: j.enLigne,
    hote: j.id === s.hoteId,
    score: j.score,
    pose: !!m && s.phase === "poser" && m.poses.has(j.id),
    position: m && (j.id === pour.id || voitPositions) ? (m.positions.get(j.id) ?? null) : null,
    points: m?.points && revele ? (m.points.get(j.id) ?? null) : null,
  }));
  return {
    code: s.code,
    moi: pour.id,
    phase: s.phase,
    reglages: s.reglages,
    joueurs,
    manche:
      m && s.phase !== "attente"
        ? {
            numero: m.numero,
            total: s.ordre.length,
            balanceId: m.balanceId,
            carte: m.carte,
            cible: revele || m.balanceId === pour.id ? m.cible : null,
            indice: m.indice,
            finLe: m.finLe,
            devins: m.devins,
            passee: m.passee,
          }
        : null,
    paquets: { classiques: classiques().length, nosCartes: s.nbNosCartes },
    ajoutees: s.ajoutees.map((a) => ({
      id: a.id,
      gauche: a.gauche,
      droite: a.droite,
      par: a.par,
      gardee: a.dbId !== null,
      peutRetirer: a.parJeton === pour.jeton || pour.admin || pour.id === s.hoteId,
    })) satisfies CarteAjoutee[],
    maintenant,
  };
}

function envoyer(s: Salon) {
  s.diffusion = null;
  for (const [id, fonctions] of s.ecouteurs) {
    const j = s.joueurs.get(id);
    if (!j || !fonctions.size) continue;
    const v = vue(s, j);
    for (const f of fonctions) f(v);
  }
}

/** Pousse l'état à tout le salon ; `vite` attend le rythme commun (têtes qui glissent). */
function diffuser(s: Salon, vite = false) {
  s.actifLe = Date.now();
  if (vite) {
    if (!s.diffusion) {
      s.diffusion = setTimeout(() => envoyer(s), RYTHME_DIFFUSION_MS);
      s.diffusion.unref?.();
    }
    return;
  }
  if (s.diffusion) clearTimeout(s.diffusion);
  envoyer(s);
}

// --- Le salon ----------------------------------------------------------------------------

let paquetClassique: readonly Carte[] = [];
/** Les cartes classiques (fournies au démarrage par cartes-classiques.ts, remplaçables dans les tests). */
export function fournirClassiques(c: readonly Carte[]) {
  paquetClassique = c;
}
const classiques = () => paquetClassique;

function nouveauCode(): string {
  const c = codeLibre();
  if (!c) throw new ErreurSalon("TROP_DE_TENTATIVES", "Trop de salons ouverts. Réessaie dans un moment.");
  return c;
}

/** Ouvre un salon vide ; le premier qui le rejoint en devient l'hôte. */
export function creerSalon(nbNosCartes: number, maintenant = Date.now()): string {
  menage(maintenant);
  if (etat().salons.size >= MAX_SALONS) throw new ErreurSalon("TROP_DE_TENTATIVES", "Trop de salons ouverts. Réessaie dans un moment.");
  const code = nouveauCode();
  etat().salons.set(code, {
    code,
    creeLe: maintenant,
    actifLe: maintenant,
    hoteId: "",
    joueurs: new Map(),
    phase: "attente",
    reglages: { ...REGLAGES_DEFAUT },
    pioche: [],
    ordre: [],
    manche: null,
    debutLe: null,
    ajoutees: [],
    nbNosCartes,
    ecouteurs: new Map(),
    minuteur: null,
    diffusion: null,
  });
  return code;
}

export function existe(code: string): boolean {
  return etat().salons.has(code);
}
declarerCodes("balance", existe);
declarerParties("balance", MAX_JOUEURS, () => etat().salons, (s) => ({
  enCours: s.phase !== "attente" && s.phase !== "fin",
  ou: s.manche ? `Manche ${s.manche.numero}` : undefined,
  accepte: true,
}));

/** Le joueur de cet appareil dans ce salon, s'il l'a déjà rejoint. */
export function joueurPresent(code: string, jeton: string): boolean {
  const s = etat().salons.get(code);
  return !!s && [...s.joueurs.values()].some((j) => j.jeton === jeton);
}

/** Rejoindre (ou revenir) : le même appareil retrouve sa place et ses points. */
export function rejoindre(code: string, jeton: string, identite: Identite): string {
  const s = salonDe(code);
  for (const j of s.joueurs.values()) {
    if (j.jeton === jeton) {
      Object.assign(j, identite);
      diffuser(s);
      return j.id;
    }
  }
  if (s.joueurs.size >= MAX_JOUEURS) throw new ErreurSalon("INTERDIT", `Salon complet (${MAX_JOUEURS} joueurs).`);
  const id = `j${randomInt(1e9).toString(36)}${s.joueurs.size}`;
  s.joueurs.set(id, { ...identite, id, jeton, couleur: couleurLibre([...s.joueurs.values()].map((j) => j.couleur), identite.figurine), connexions: 0, enLigne: true, horsLigneDepuis: null, score: 0 });
  if (!s.hoteId || !s.joueurs.has(s.hoteId)) s.hoteId = id;
  diffuser(s);
  attendreFlux(code, id);
  return id;
}

/** Quitter pour de bon : la place se libère, la manche continue sans lui. */
export function quitter(code: string, jeton: string) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  s.joueurs.delete(j.id);
  s.ecouteurs.delete(j.id);
  if (!s.joueurs.size) return fermer(code);
  if (s.hoteId === j.id) s.hoteId = ([...s.joueurs.values()].find((x) => x.enLigne) ?? [...s.joueurs.values()][0]).id;
  const m = s.manche;
  if (m && (s.phase === "indice" || s.phase === "poser")) {
    m.devins = m.devins.filter((d) => d !== j.id);
    if (m.balanceId === j.id) {
      m.passee = true;
      reveler(s);
      return diffuser(s);
    }
    if (s.phase === "poser") verifierTousPoses(s);
  }
  diffuser(s);
}

/** Le flux d'un joueur s'ouvre : il est en ligne, et reçoit sa vue tout de suite puis à chaque changement. */
export function ecouter(code: string, jeton: string, recevoir: (vue: VueSalon) => void): () => void {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  const liste = s.ecouteurs.get(j.id) ?? new Set();
  s.ecouteurs.set(j.id, liste);
  liste.add(recevoir);
  j.connexions += 1;
  const revient = !j.enLigne;
  j.enLigne = true;
  veillerHote(code, s);
  j.horsLigneDepuis = null;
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

function horsLigne(code: string, id: string, maintenant = Date.now()) {
  const s = etat().salons.get(code);
  const j = s?.joueurs.get(id);
  if (!s || !j || j.connexions > 0 || !j.enLigne) return;
  j.enLigne = false;
  j.horsLigneDepuis = maintenant;
  // On n'attend pas celui qui est parti : la cible apparaît dès que ceux qui sont là ont posé.
  verifierTousPoses(s);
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

// --- Réglages et cartes ------------------------------------------------------------------

export function regler(code: string, jeton: string, r: Partial<Reglages>) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  const n = { ...s.reglages };
  if (r.tours !== undefined && (CHOIX_TOURS as readonly number[]).includes(r.tours)) n.tours = r.tours;
  if (r.tempsIndice !== undefined && (CHOIX_INDICE as readonly number[]).includes(r.tempsIndice)) n.tempsIndice = r.tempsIndice;
  if (r.tempsPose !== undefined && (CHOIX_POSE as readonly number[]).includes(r.tempsPose)) n.tempsPose = r.tempsPose;
  if (r.tetes === "cachees" || r.tetes === "visibles") n.tetes = r.tetes;
  if (typeof r.classiques === "boolean") n.classiques = r.classiques;
  if (typeof r.nosCartes === "boolean") n.nosCartes = r.nosCartes;
  if (!n.classiques && !n.nosCartes && !s.ajoutees.length) n.classiques = true;
  s.reglages = n;
  diffuser(s);
}

/** Une carte perso ajoutée dans le salon ; `dbId` : gardée en base pour les prochaines parties (compte connecté). */
export function ajouterCarte(code: string, jeton: string, carte: Carte, dbId: string | null, nbNosCartes: number) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "attente", "fin");
  if (s.ajoutees.length >= MAX_AJOUTEES) throw new ErreurSalon("INVALIDE", "Assez de cartes pour ce salon.");
  s.ajoutees.unshift({ ...carte, id: `c${randomInt(1e9).toString(36)}`, par: j.nom, parJeton: j.jeton, dbId });
  s.nbNosCartes = nbNosCartes;
  diffuser(s);
}

/** Retirer une carte ajoutée : son auteur, l'hôte ou l'admin du site. Renvoie son id en base à effacer, s'il faut. */
export function retirerCarte(code: string, jeton: string, id: string): string | null {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  const a = s.ajoutees.find((x) => x.id === id);
  if (!a) return null;
  if (a.parJeton !== j.jeton && !j.admin && j.id !== s.hoteId) throw new ErreurSalon("INTERDIT", "Seul son auteur peut la retirer.");
  s.ajoutees = s.ajoutees.filter((x) => x.id !== id);
  diffuser(s);
  return a.dbId;
}

export function mettreAJourNosCartes(code: string, nb: number) {
  const s = etat().salons.get(code);
  if (!s) return;
  s.nbNosCartes = nb;
  diffuser(s);
}

// --- La partie ---------------------------------------------------------------------------

/** Lance la partie ; `nosCartes` : les cartes des membres lues en base par la route. */
export function lancer(code: string, jeton: string, nosCartes: Carte[]) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  const presents = [...s.joueurs.values()].filter((j) => j.enLigne);
  if (presents.length < MIN_JOUEURS) throw new ErreurSalon("INVALIDE", `Il faut au moins ${MIN_JOUEURS} joueurs.`);
  const vues = new Set<string>();
  const cle = (c: Carte) => `${c.gauche.toLowerCase()}|${c.droite.toLowerCase()}`;
  const paquet: Carte[] = [];
  const ajouter = (c: Carte) => {
    if (vues.has(cle(c))) return;
    vues.add(cle(c));
    paquet.push({ gauche: c.gauche, droite: c.droite });
  };
  // Les cartes ajoutées dans ce salon passent en premier : on veut les jouer.
  const perso = melanger(s.ajoutees.map((a) => ({ gauche: a.gauche, droite: a.droite })));
  perso.forEach(ajouter);
  const reste = melanger([...(s.reglages.classiques ? classiques() : []), ...(s.reglages.nosCartes ? nosCartes : [])]);
  reste.forEach(ajouter);
  if (!paquet.length) classiques().forEach(ajouter);
  for (const j of s.joueurs.values()) j.score = 0;
  const tour = melanger(presents.map((j) => j.id));
  s.ordre = Array.from({ length: s.reglages.tours }, () => tour).flat();
  s.pioche = paquet;
  s.manche = null;
  s.debutLe = Date.now();
  nouvelleManche(s, 0);
  diffuser(s);
}

function minuter(s: Salon, secondes: number, fin: () => void): number | null {
  if (s.minuteur) clearTimeout(s.minuteur);
  s.minuteur = null;
  if (!secondes) return null;
  const finLe = Date.now() + secondes * 1000;
  s.minuteur = setTimeout(() => {
    s.minuteur = null;
    fin();
    diffuser(s);
  }, secondes * 1000 + MARGE_MINUTEUR_MS);
  s.minuteur.unref?.();
  return finLe;
}

function nouvelleManche(s: Salon, index: number) {
  // Une balance partie entre-temps : on passe à la suivante qui est encore là.
  let i = index;
  while (i < s.ordre.length && !s.joueurs.has(s.ordre[i])) i++;
  if (i >= s.ordre.length) {
    noterFin(s, false);
    return finir(s);
  }
  const balanceId = s.ordre[i];
  const carte = s.pioche[i % s.pioche.length];
  const devins = [...s.joueurs.values()].filter((j) => j.id !== balanceId && j.enLigne).map((j) => j.id);
  s.manche = {
    numero: i + 1,
    balanceId,
    carte,
    cible: 4 + randomInt(93),
    indice: null,
    finLe: null,
    devins,
    positions: new Map(),
    poses: new Set(),
    points: null,
    passee: false,
  };
  s.phase = "indice";
  s.manche.finLe = minuter(s, s.reglages.tempsIndice, () => {
    if (s.phase !== "indice" || !s.manche) return;
    s.manche.passee = true;
    reveler(s);
  });
}

/** La partie dans l'historique (src/server/activite/) : une seule écriture, sans faire attendre le salon. */
function noterFin(s: Salon, interrompue: boolean) {
  if (s.debutLe === null) return;
  const joueurs = [...s.joueurs.values()];
  const r = rangs(joueurs.map((j) => j.score));
  noterPartie({
    jeu: "balance",
    debut: new Date(s.debutLe),
    reglages: { ...s.reglages },
    resultat: { manches: s.manche?.numero ?? 0, prevues: s.ordre.length, ...(interrompue ? { interrompue } : {}) },
    joueurs: joueurs.map((j, i) => ({ compteId: j.compteId, appareil: j.jeton, nom: j.nom, figurine: j.figurine, score: j.score, rang: r[i], gagnant: r[i] === 1 })),
  });
  s.debutLe = null;
}

function finir(s: Salon) {
  if (s.minuteur) clearTimeout(s.minuteur);
  s.minuteur = null;
  s.phase = "fin";
}

export function donnerIndice(code: string, jeton: string, indice: Indice) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "indice");
  const m = s.manche!;
  if (m.balanceId !== j.id) throw new ErreurSalon("INTERDIT", "Ce n'est pas toi la balance.");
  m.indice = indice;
  s.phase = "poser";
  m.finLe = minuter(s, s.reglages.tempsPose, () => {
    if (s.phase === "poser") reveler(s);
  });
  diffuser(s);
}

const borner = (p: number) => Math.min(100, Math.max(0, Math.round(p * 10) / 10));

function exigerDevin(s: Salon, j: Joueur): Manche {
  exigerPhase(s, "poser");
  const m = s.manche!;
  if (!m.devins.includes(j.id)) throw new ErreurSalon("INTERDIT", "Tu ne poses pas cette manche.");
  return m;
}

/** La tête glisse : gardée, et montrée aux autres seulement si les têtes sont visibles. */
export function bouger(code: string, jeton: string, position: number) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  const m = exigerDevin(s, j);
  if (m.poses.has(j.id)) return;
  m.positions.set(j.id, borner(position));
  if (s.reglages.tetes === "visibles") diffuser(s, true);
}

/** Poser (ou reprendre) sa tête. Quand tous ont posé, la cible apparaît. */
export function poser(code: string, jeton: string, position: number, pose: boolean) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  const m = exigerDevin(s, j);
  if (pose) {
    m.positions.set(j.id, borner(position));
    m.poses.add(j.id);
  } else m.poses.delete(j.id);
  verifierTousPoses(s);
  diffuser(s);
}

function verifierTousPoses(s: Salon) {
  const m = s.manche;
  if (s.phase !== "poser" || !m) return;
  const la = m.devins.filter((d) => s.joueurs.get(d)?.enLigne);
  if (m.devins.every((d) => m.poses.has(d)) || (la.length && la.every((d) => m.poses.has(d)))) reveler(s);
}

function reveler(s: Salon) {
  const m = s.manche;
  if (!m) return;
  if (s.minuteur) clearTimeout(s.minuteur);
  s.minuteur = null;
  m.finLe = null;
  const pts = new Map<string, number>();
  if (!m.passee) {
    for (const d of m.devins) {
      const p = m.positions.get(d);
      pts.set(d, p === undefined ? 0 : points(p, m.cible));
    }
    pts.set(m.balanceId, pointsBalance(m.devins.map((d) => pts.get(d) ?? 0)));
    for (const [id, n] of pts) {
      const j = s.joueurs.get(id);
      if (j) j.score += n;
    }
  }
  m.points = pts;
  s.phase = "revele";
}

/** L'hôte passe : l'indice qui ne vient pas (manche sans points), ou la pose qui traîne (révélation). */
export function passer(code: string, jeton: string) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "indice", "poser");
  if (s.phase === "indice") s.manche!.passee = true;
  reveler(s);
  diffuser(s);
}

export function suivante(code: string, jeton: string) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "revele");
  nouvelleManche(s, s.manche!.numero);
  diffuser(s);
}

/** Retour au salon après la fin : mêmes joueurs, mêmes réglages, scores remis à zéro au lancement. */
export function rejouer(code: string, jeton: string) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "fin", "revele");
  if (s.phase === "revele") noterFin(s, true);
  finir(s);
  s.phase = "attente";
  s.manche = null;
  diffuser(s);
}

/** Pour les tests : la vue d'un joueur. */
export function _vue(code: string, jeton: string): VueSalon {
  const s = salonDe(code);
  return vue(s, joueurDe(s, jeton));
}

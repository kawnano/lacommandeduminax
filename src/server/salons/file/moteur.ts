import "server-only";
import { randomInt } from "node:crypto";
import { noterPartie } from "../../activite/service";
import {
  CHOIX_ECRIRE,
  CHOIX_MANCHES,
  CHOIX_PATIENCE,
  CHOIX_PLAGE,
  CHOIX_RANGER,
  MAX_JOUEURS,
  MIN_JOUEURS,
  PAQUETS,
  REGLAGES_FILE_DEFAUT,
  RYTHME_APPEL_MS,
  positionsNulles,
  type CarteFile,
  type CartePerso,
  type ChangementReglages,
  type JoueurFileVue,
  type Paquet,
  type PhaseFile,
  type ReglagesFile,
  type ReponseFile,
  type VueFile,
} from "@/lib/file";
import { couleurLibre } from "@/lib/joueurs";
import type { CodeErreur } from "@/lib/types";
import { codeLibre, declarerCodes } from "../codes";
import { declarerParties } from "../parties";
import type { Identite } from "../moteur";

/**
 * Les salons de La file (docs/design/la-file/README.md), tenus dans la mémoire du serveur, comme ceux de La balance :
 * un seul processus arbitre tout (tickets, minuteurs, file, nuls, patience) et pousse à chaque joueur sa vue.
 * Un redémarrage du site ferme les salons. Ce module ne touche ni à la base ni à la requête (voir service.ts).
 */

export class ErreurFile extends Error {
  constructor(
    readonly code: CodeErreur,
    message: string,
  ) {
    super(message);
    this.name = "ErreurFile";
  }
}

type Joueur = Identite & {
  id: string;
  jeton: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  connexions: number;
  enLigne: boolean;
  /** Combien de fois « nul » dans la partie. */
  nuls: number;
};

type Manche = {
  numero: number;
  carte: CarteFile;
  /** Ceux qui jouent cette manche (présents au début). */
  joueurs: string[];
  tickets: Map<string, number>;
  reponses: Map<string, ReponseFile | null>;
  valides: Set<string>;
  file: string[];
  prets: Set<string>;
  finLe: number | null;
  nuls: string[] | null;
  appelLe: number | null;
};

type Perso = { id: string; question: string; bas: string; haut: string; par: string; parJeton: string };

type Salon = {
  code: string;
  creeLe: number;
  actifLe: number;
  hoteId: string;
  joueurs: Map<string, Joueur>;
  phase: PhaseFile;
  reglages: ReglagesFile;
  pioche: CarteFile[];
  manche: Manche | null;
  patience: number;
  historique: { numero: number; question: string; nuls: number }[];
  issue: "ferme" | "termine" | null;
  /** Début de la partie en cours (pour l'historique des parties). */
  debutLe: number | null;
  perso: Perso[];
  ecouteurs: Map<string, Set<(vue: VueFile) => void>>;
  minuteur: ReturnType<typeof setTimeout> | null;
  diffusion: ReturnType<typeof setTimeout> | null;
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
const MARGE_MINUTEUR_MS = 600;
const RYTHME_DIFFUSION_MS = 80;
const MAX_PERSO = 40;

const CLE = Symbol.for("minax.salons.file");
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
  if (!s) throw new ErreurFile("INTROUVABLE", "Ce salon n'existe plus.");
  return s;
}

function joueurDe(s: Salon, jeton: string): Joueur {
  for (const j of s.joueurs.values()) if (j.jeton === jeton) return j;
  throw new ErreurFile("INTERDIT", "Rejoins le salon d'abord.");
}

function exigerHote(s: Salon, j: Joueur) {
  if (s.hoteId !== j.id) throw new ErreurFile("INTERDIT", "Seul celui qui a lancé le salon peut faire ça.");
}

function exigerPhase(s: Salon, ...phases: PhaseFile[]) {
  if (!phases.includes(s.phase)) throw new ErreurFile("MAUVAISE_PHASE", "Ce n'est plus le moment.");
}

function exigerJoueurDeLaManche(s: Salon, j: Joueur): Manche {
  const m = s.manche;
  if (!m || !m.joueurs.includes(j.id)) throw new ErreurFile("INTERDIT", "Tu joues à la prochaine manche.");
  return m;
}

// --- Vues --------------------------------------------------------------------------------

function reponsesVisibles(s: Salon, m: Manche, pour: Joueur): Record<string, ReponseFile | null> {
  const r: Record<string, ReponseFile | null> = {};
  for (const id of m.joueurs) {
    const voit = id === pour.id || s.phase !== "ecrire" || (!s.reglages.cachees && m.valides.has(id));
    if (voit) r[id] = m.reponses.get(id) ?? null;
  }
  return r;
}

function vue(s: Salon, pour: Joueur, maintenant = Date.now()): VueFile {
  const m = s.manche;
  const appel = s.phase === "appel";
  const joueurs: JoueurFileVue[] = [...s.joueurs.values()].map((j) => ({
    id: j.id,
    nom: j.nom,
    figurine: j.figurine,
    couleur: j.couleur,
    enLigne: j.enLigne,
    hote: j.id === s.hoteId,
    joue: !!m && m.joueurs.includes(j.id),
    valide: !!m && s.phase === "ecrire" && m.valides.has(j.id),
    pret: !!m && s.phase === "ranger" && m.prets.has(j.id),
  }));
  const nuls = s.historique.reduce((a, h) => a + h.nuls, 0);
  const pire = Math.max(0, ...[...s.joueurs.values()].map((j) => j.nuls));
  return {
    code: s.code,
    moi: pour.id,
    phase: s.phase,
    reglages: s.reglages,
    joueurs,
    manche:
      m && s.phase !== "attente" && s.phase !== "fin"
        ? {
            numero: m.numero,
            total: s.reglages.manches,
            carte: m.carte,
            ticket: m.tickets.get(pour.id) ?? null,
            finLe: m.finLe,
            file: s.phase === "ecrire" ? [] : m.file,
            reponses: reponsesVisibles(s, m, pour),
            tickets: appel ? Object.fromEntries(m.tickets) : null,
            nuls: appel ? m.nuls : null,
            appelLe: appel ? m.appelLe : null,
          }
        : null,
    patience: s.patience,
    historique: s.historique,
    fin:
      s.phase === "fin" && s.issue
        ? {
            issue: s.issue,
            parfaits: s.historique.filter((h) => !h.nuls).length,
            nuls,
            manches: s.historique.length,
            pires: pire ? [...s.joueurs.values()].filter((j) => j.nuls === pire).map((j) => ({ figurine: j.figurine, nom: j.nom, couleur: j.couleur })) : [],
            fois: pire,
          }
        : null,
    paquets: Object.fromEntries(PAQUETS.map((p) => [p, cartesDe(p).length])) as Record<Paquet, number>,
    perso: s.perso.map((c) => ({
      id: c.id,
      question: c.question,
      bas: c.bas,
      haut: c.haut,
      par: c.par,
      peutRetirer: c.parJeton === pour.jeton || pour.admin || pour.id === s.hoteId,
    })) satisfies CartePerso[],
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

/** Pousse l'état à tout le salon ; `vite` attend le rythme commun (têtes qui bougent dans la file). */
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

// --- Les cartes --------------------------------------------------------------------------

let paquetsFournis: readonly CarteFile[] = [];
/** Les cartes des paquets (fournies au démarrage par cartes.ts, remplaçables dans les tests). */
export function fournirCartes(c: readonly CarteFile[]) {
  paquetsFournis = c;
}
const cartesDe = (p: Paquet) => paquetsFournis.filter((c) => c.paquet === p);

function pile(s: Salon): CarteFile[] {
  const r = s.reglages;
  const cartes: CarteFile[] = PAQUETS.flatMap((p) => (r.paquets[p] ? cartesDe(p) : []));
  if (r.perso) cartes.push(...s.perso.map((c) => ({ paquet: "perso" as const, question: c.question, bas: c.bas, haut: c.haut })));
  return cartes.length ? cartes : [...paquetsFournis];
}

// --- Le salon ----------------------------------------------------------------------------

/** Ouvre un salon vide ; le premier qui le rejoint en devient l'hôte. */
export function creerSalon(maintenant = Date.now()): string {
  menage(maintenant);
  if (etat().salons.size >= MAX_SALONS) throw new ErreurFile("TROP_DE_TENTATIVES", "Trop de salons ouverts. Réessaie dans un moment.");
  const code = codeLibre();
  if (!code) throw new ErreurFile("TROP_DE_TENTATIVES", "Trop de salons ouverts. Réessaie dans un moment.");
  etat().salons.set(code, {
    code,
    creeLe: maintenant,
    actifLe: maintenant,
    hoteId: "",
    joueurs: new Map(),
    phase: "attente",
    reglages: structuredClone(REGLAGES_FILE_DEFAUT),
    pioche: [],
    manche: null,
    patience: REGLAGES_FILE_DEFAUT.patience,
    historique: [],
    debutLe: null,
    issue: null,
    perso: [],
    ecouteurs: new Map(),
    minuteur: null,
    diffusion: null,
  });
  return code;
}

export function existe(code: string): boolean {
  return etat().salons.has(code);
}
declarerCodes("file", existe);
declarerParties("file", MAX_JOUEURS, () => etat().salons, (s) => ({
  enCours: s.phase !== "attente" && s.phase !== "fin",
  ou: s.manche ? `Manche ${s.manche.numero}` : undefined,
  accepte: true,
}));

export function joueurPresent(code: string, jeton: string): boolean {
  const s = etat().salons.get(code);
  return !!s && [...s.joueurs.values()].some((j) => j.jeton === jeton);
}

/** Rejoindre (ou revenir) : le même appareil retrouve sa place. Arrivé en pleine manche, on joue la suivante. */
export function rejoindre(code: string, jeton: string, identite: Identite): string {
  const s = salonDe(code);
  for (const j of s.joueurs.values()) {
    if (j.jeton === jeton) {
      Object.assign(j, identite);
      diffuser(s);
      return j.id;
    }
  }
  if (s.joueurs.size >= MAX_JOUEURS) throw new ErreurFile("INTERDIT", `Salon complet (${MAX_JOUEURS} joueurs).`);
  const id = `j${randomInt(1e9).toString(36)}${s.joueurs.size}`;
  s.joueurs.set(id, { ...identite, id, jeton, couleur: couleurLibre([...s.joueurs.values()].map((j) => j.couleur), identite.figurine), connexions: 0, enLigne: true, nuls: 0 });
  if (!s.hoteId || !s.joueurs.has(s.hoteId)) s.hoteId = id;
  diffuser(s);
  attendreFlux(code, id);
  return id;
}

/** Quitter pour de bon : la manche continue sans lui. */
export function quitter(code: string, jeton: string) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  s.joueurs.delete(j.id);
  s.ecouteurs.delete(j.id);
  if (!s.joueurs.size) return fermer(code);
  if (s.hoteId === j.id) s.hoteId = ([...s.joueurs.values()].find((x) => x.enLigne) ?? [...s.joueurs.values()][0]).id;
  const m = s.manche;
  if (m && (s.phase === "ecrire" || s.phase === "ranger") && m.joueurs.includes(j.id)) {
    m.joueurs = m.joueurs.filter((x) => x !== j.id);
    m.file = m.file.filter((x) => x !== j.id);
    m.tickets.delete(j.id);
    m.reponses.delete(j.id);
    m.valides.delete(j.id);
    m.prets.delete(j.id);
    if (m.joueurs.length < MIN_JOUEURS) {
      noterFin(s);
      s.phase = "attente";
      s.manche = null;
      arreterMinuteur(s);
    } else verifier(s);
  }
  diffuser(s);
}

export function ecouter(code: string, jeton: string, recevoir: (vue: VueFile) => void): () => void {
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
  // Celui qui part ne bloque pas les autres : on n'attend que ceux qui sont là.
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

// --- Réglages et cartes perso ------------------------------------------------------------

const parmi = <T>(choix: readonly T[], v: unknown): v is T => (choix as readonly unknown[]).includes(v);

export function regler(code: string, jeton: string, r: ChangementReglages) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  const n = structuredClone(s.reglages);
  if (parmi(CHOIX_PLAGE, r.plage)) n.plage = r.plage;
  if (parmi(CHOIX_MANCHES, r.manches)) n.manches = r.manches;
  if (parmi(CHOIX_PATIENCE, r.patience)) n.patience = r.patience;
  if (parmi(CHOIX_ECRIRE, r.tempsEcrire)) n.tempsEcrire = r.tempsEcrire;
  if (parmi(CHOIX_RANGER, r.tempsRanger)) n.tempsRanger = r.tempsRanger;
  if (typeof r.oral === "boolean") n.oral = r.oral;
  if (typeof r.cachees === "boolean") n.cachees = r.cachees;
  if (typeof r.perso === "boolean") n.perso = r.perso;
  if (r.paquets) for (const p of PAQUETS) if (typeof r.paquets[p] === "boolean") n.paquets[p] = r.paquets[p]!;
  // Toujours au moins un paquet : sans rien, on reprend tout.
  if (!PAQUETS.some((p) => n.paquets[p]) && !(n.perso && s.perso.length)) for (const p of PAQUETS) n.paquets[p] = true;
  s.reglages = n;
  if (s.phase === "attente") s.patience = n.patience;
  diffuser(s);
}

export function ajouterCarte(code: string, jeton: string, carte: { question: string; bas: string; haut: string }) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "attente", "fin");
  if (s.perso.length >= MAX_PERSO) throw new ErreurFile("INVALIDE", "Assez de cartes pour ce salon.");
  s.perso.unshift({ ...carte, id: `c${randomInt(1e9).toString(36)}`, par: j.nom, parJeton: j.jeton });
  s.reglages = { ...s.reglages, perso: true };
  diffuser(s);
}

export function retirerCarte(code: string, jeton: string, id: string) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  const c = s.perso.find((x) => x.id === id);
  if (!c) return;
  if (c.parJeton !== j.jeton && !j.admin && j.id !== s.hoteId) throw new ErreurFile("INTERDIT", "Seul son auteur peut la retirer.");
  s.perso = s.perso.filter((x) => x.id !== id);
  diffuser(s);
}

// --- La partie ---------------------------------------------------------------------------

function arreterMinuteur(s: Salon) {
  if (s.minuteur) clearTimeout(s.minuteur);
  s.minuteur = null;
}

function minuter(s: Salon, secondes: number, fin: () => void): number | null {
  arreterMinuteur(s);
  if (!secondes) return null;
  const finLe = Date.now() + secondes * 1000;
  s.minuteur = setTimeout(() => {
    s.minuteur = null;
    if (etat().salons.get(s.code) !== s) return;
    fin();
    diffuser(s);
  }, secondes * 1000 + MARGE_MINUTEUR_MS);
  s.minuteur.unref?.();
  return finLe;
}

/** Les tickets : tous différents tant que la plage le permet. */
function tirerTickets(joueurs: string[], plage: number): Map<string, number> {
  const t = new Map<string, number>();
  if (joueurs.length <= plage) {
    const pris = new Set<number>();
    for (const id of joueurs) {
      let n: number;
      do n = 1 + randomInt(plage);
      while (pris.has(n));
      pris.add(n);
      t.set(id, n);
    }
  } else for (const id of joueurs) t.set(id, 1 + randomInt(plage));
  return t;
}

export function lancer(code: string, jeton: string) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "attente", "fin");
  if ([...s.joueurs.values()].filter((j) => j.enLigne).length < MIN_JOUEURS) throw new ErreurFile("INVALIDE", `Il faut au moins ${MIN_JOUEURS} joueurs.`);
  s.pioche = melanger(pile(s));
  s.patience = s.reglages.patience;
  s.historique = [];
  s.issue = null;
  for (const j of s.joueurs.values()) j.nuls = 0;
  s.debutLe = Date.now();
  nouvelleManche(s, 1);
  diffuser(s);
}

function nouvelleManche(s: Salon, numero: number) {
  if (!s.pioche.length) s.pioche = melanger(pile(s));
  const carte = s.pioche.shift()!;
  const joueurs = melanger([...s.joueurs.values()].filter((j) => j.enLigne).map((j) => j.id));
  s.manche = {
    numero,
    carte,
    joueurs,
    tickets: tirerTickets(joueurs, s.reglages.plage),
    reponses: new Map(),
    valides: new Set(),
    file: [],
    prets: new Set(),
    finLe: null,
    nuls: null,
    appelLe: null,
  };
  s.phase = "ecrire";
  s.manche.finLe = minuter(s, s.reglages.tempsEcrire, () => versRanger(s));
}

/** Ceux qu'on attend : les joueurs de la manche qui sont là. */
const attendus = (s: Salon, m: Manche) => m.joueurs.filter((id) => s.joueurs.get(id)?.enLigne);

function verifier(s: Salon) {
  const m = s.manche;
  if (!m) return;
  const la = attendus(s, m);
  if (!la.length) return;
  if (s.phase === "ecrire" && la.every((id) => m.valides.has(id))) versRanger(s);
  else if (s.phase === "ranger" && la.every((id) => m.prets.has(id))) versAppel(s);
}

function versRanger(s: Salon) {
  const m = s.manche;
  if (!m || s.phase !== "ecrire") return;
  s.phase = "ranger";
  // La file part dans le désordre.
  m.file = melanger(m.joueurs);
  m.finLe = minuter(s, s.reglages.tempsRanger, () => versAppel(s));
}

function versAppel(s: Salon) {
  const m = s.manche;
  if (!m || s.phase !== "ranger") return;
  arreterMinuteur(s);
  s.phase = "appel";
  m.finLe = null;
  m.appelLe = Date.now();
  const tickets = m.file.map((id) => m.tickets.get(id) ?? 0);
  m.nuls = positionsNulles(tickets).map((i) => m.file[i]);
  for (const id of m.nuls) {
    const j = s.joueurs.get(id);
    if (j) j.nuls += 1;
  }
  // Chaque nul coûte une patience ; un tour parfait en rend une (jamais plus qu'au départ).
  s.patience = m.nuls.length ? Math.max(0, s.patience - m.nuls.length) : Math.min(s.reglages.patience, s.patience + 1);
  s.historique = [...s.historique, { numero: m.numero, question: m.carte.question, nuls: m.nuls.length }];
}

/** Valider (ou dévalider) sa réponse. À l'oral, la réponse est vide : on dit juste qu'on est prêt. */
export function repondre(code: string, jeton: string, reponse: ReponseFile | null, valide: boolean) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "ecrire");
  const m = exigerJoueurDeLaManche(s, j);
  if (valide && !reponse && !s.reglages.oral) throw new ErreurFile("INVALIDE", "Écris ta réponse.");
  if (valide) {
    m.reponses.set(j.id, s.reglages.oral ? null : reponse);
    m.valides.add(j.id);
  } else m.valides.delete(j.id);
  verifier(s);
  diffuser(s);
}

/** Descendre (-1, vers le 1) ou monter (+1, vers le plus grand) d'une place : on échange avec son voisin. */
export function bouger(code: string, jeton: string, sens: -1 | 1) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "ranger");
  const m = exigerJoueurDeLaManche(s, j);
  const i = m.file.indexOf(j.id);
  const k = i + sens;
  if (i < 0 || k < 0 || k >= m.file.length) return;
  [m.file[i], m.file[k]] = [m.file[k], m.file[i]];
  m.prets.delete(j.id);
  diffuser(s, true);
}

export function pret(code: string, jeton: string, estPret: boolean) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "ranger");
  const m = exigerJoueurDeLaManche(s, j);
  if (estPret) m.prets.add(j.id);
  else m.prets.delete(j.id);
  verifier(s);
  diffuser(s);
}

/** L'hôte n'attend plus : on passe à l'étape suivante (quelqu'un est parti faire un café). */
export function passer(code: string, jeton: string, vue?: PhaseFile) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  // Deuxième appui du même doigt : l'étape qu'il voulait passer l'est déjà.
  if (vue && vue !== s.phase) return;
  exigerPhase(s, "ecrire", "ranger");
  if (s.phase === "ecrire") versRanger(s);
  else versAppel(s);
  diffuser(s);
}

/** Après l'appel : la manche suivante, ou la fin (plus de patience, ou toutes les manches jouées). */
export function suivante(code: string, jeton: string, maintenant = Date.now()) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "appel");
  const m = s.manche!;
  // Pas avant la fin de l'appel (les tickets se retournent un par un).
  if (m.appelLe && maintenant < m.appelLe + RYTHME_APPEL_MS * (m.file.length - 1)) throw new ErreurFile("MAUVAISE_PHASE", "L'appel n'est pas fini.");
  if (s.patience <= 0 || m.numero >= s.reglages.manches) {
    s.phase = "fin";
    s.issue = s.patience <= 0 ? "ferme" : "termine";
    s.manche = null;
    noterFin(s);
  } else if ([...s.joueurs.values()].filter((j) => j.enLigne).length < MIN_JOUEURS) {
    noterFin(s);
    s.phase = "attente";
    s.manche = null;
  } else nouvelleManche(s, m.numero + 1);
  diffuser(s);
}

/** La partie dans l'historique (src/server/activite/) : une seule écriture, sans faire attendre le salon. Jeu en équipe : gagné si le manège n'a pas fermé. */
function noterFin(s: Salon) {
  if (s.debutLe === null) return;
  const joueurs = [...s.joueurs.values()];
  const gagne = s.issue === "termine";
  noterPartie({
    jeu: "file",
    debut: new Date(s.debutLe),
    reglages: { ...s.reglages },
    resultat: {
      issue: s.issue ?? "interrompue",
      manches: s.historique.length,
      parfaites: s.historique.filter((h) => !h.nuls).length,
      patience: s.patience,
      nulsParJoueur: joueurs.map((j) => j.nuls),
    },
    joueurs: joueurs.map((j) => ({ compteId: j.compteId, appareil: j.jeton, nom: j.nom, figurine: j.figurine, gagnant: s.issue ? gagne : null })),
  });
  s.debutLe = null;
}

/** Retour au salon (réglages, cartes) après une partie. */
export function salon(code: string, jeton: string) {
  const s = salonDe(code);
  exigerHote(s, joueurDe(s, jeton));
  exigerPhase(s, "fin");
  s.phase = "attente";
  s.patience = s.reglages.patience;
  diffuser(s);
}

/** Pour les tests : la vue d'un joueur. */
export function _vue(code: string, jeton: string): VueFile {
  const s = salonDe(code);
  return vue(s, joueurDe(s, jeton));
}

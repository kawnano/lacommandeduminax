import "server-only";
import { randomInt } from "node:crypto";
import { emballer, IMAGES_PAR_SECONDE, INTRO, libre, MAX_LUTTEURS, RECHARGE, type EntreeEnvoyee, type JoueurPoidsVue, type LigneResultat, type PhasePoids, type PlaceRing, type Taille, type VueSalonPoids } from "@/lib/poids-lourd/melee";
import { avancer, creer, enJeu, estLutteur, lancerObjet, PAS, piloter, type Entree, type Evenement, type IdLutteur, type Melee, type TypeObjet } from "@/lib/poids-lourd/regles";
import { couleurLibre } from "@/lib/joueurs";
import type { CodeErreur } from "@/lib/types";
import { noterPartie } from "../../activite/service";
import { codeLibre, declarerCodes } from "../codes";
import { declarerParties } from "../parties";
import type { Identite } from "../moteur";

/**
 * Les combats à distance du Poids lourd, tenus dans la mémoire du serveur comme les autres salons : le serveur fait tourner le ring
 * (les mêmes règles que le solo) et pousse à chacun son image ; les écrans n'envoient que leurs commandes. Les places vides, et
 * celles des joueurs partis en plein combat, sont jouées par l'ordinateur : un combat va toujours au bout.
 * Un redémarrage du site ferme les salons. Ni base ni requête ici (voir service.ts).
 */

export class ErreurPoids extends Error {
  constructor(
    readonly code: CodeErreur,
    message: string,
  ) {
    super(message);
    this.name = "ErreurPoids";
  }
}

type Joueur = Identite & {
  id: string;
  jeton: string;
  perso: IdLutteur;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  connexions: number;
  enLigne: boolean;
  ceintures: number;
  /** Commandes tenues, numéro du dernier envoi, appuis comptés et appuis pas encore joués (charger, saisir). */
  tenu: Entree;
  envoi: number;
  appuis: [number, number];
  enAttente: [boolean, boolean];
};

/** `ids` : le joueur de chaque lutteur, dans l'ordre du ring (null : l'ordinateur). */
type Partie = { melee: Melee; ids: (string | null)[]; noms: (string | null)[]; couleurs: (number | null)[]; debutLe: number; dernier: number; reste: number; intro: number; images: number; evenements: Evenement[] };

type Salon = {
  code: string;
  creeLe: number;
  actifLe: number;
  hoteId: string;
  joueurs: Map<string, Joueur>;
  phase: PhasePoids;
  taille: Taille;
  partie: Partie | null;
  ring: PlaceRing[] | null;
  resultat: LigneResultat[] | null;
  numero: number;
  ecouteurs: Map<string, Set<(message: string) => void>>;
  horloge: ReturnType<typeof setInterval> | null;
};

const VIDE: Entree = { x: 0, z: 0, frappe: false, saisir: false };
/** Le niveau de l'ordinateur sur le ring d'un salon. */
const NIVEAU = 0.45;
/** Plus aucun joueur debout : la fin passe en accéléré. */
const ACCELERE = 4;
/** Le temps que le gagnant savoure avant l'écran de fin (secondes). */
const SAVOURE = 1.6;

export const MAX_SALONS = 30;
const VIDE_APRES_MS = 15 * 60_000;
/** Plus de place pour un nouveau salon : ceux où il n'y a personne ferment plus tôt. */
const VIDE_SI_PLEIN_MS = 60_000;
const DUREE_MAX_MS = 6 * 3600_000;
const GRACE_HORS_LIGNE_MS = 4_000;
const PASSE_LA_MAIN_MS = 20_000;
/** Le temps d'ouvrir son flux après avoir pris sa place. */
const ARRIVEE_MS = 20_000;
/** Le serveur avance le combat 60 fois par seconde et envoie une image sur deux. */
const BATTEMENT_MS = 1000 / 60;
const BATTEMENTS_PAR_IMAGE = Math.round(60 / IMAGES_PAR_SECONDE);

const CLE = Symbol.for("minax.salons.poids-lourd");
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
  if (!s) throw new ErreurPoids("INTROUVABLE", "Ce salon est fermé.");
  return s;
}

function joueurDe(s: Salon, jeton: string): Joueur {
  for (const j of s.joueurs.values()) if (j.jeton === jeton) return j;
  throw new ErreurPoids("INTERDIT", "Rejoins le salon d'abord.");
}

function exigerPhase(s: Salon, ...phases: PhasePoids[]) {
  if (!phases.includes(s.phase)) throw new ErreurPoids("MAUVAISE_PHASE", "Ce n'est plus le moment.");
}

// --- Vues --------------------------------------------------------------------------------

function vue(s: Salon, pour: Joueur, maintenant = Date.now()): VueSalonPoids {
  const joueurs: JoueurPoidsVue[] = [...s.joueurs.values()].map((j) => ({
    id: j.id,
    nom: j.nom,
    figurine: j.figurine,
    perso: j.perso,
    couleur: j.couleur,
    enLigne: j.enLigne,
    hote: j.id === s.hoteId,
    ceintures: j.ceintures,
  }));
  return { k: "salon", code: s.code, moi: pour.id, phase: s.phase, joueurs, taille: s.taille, ring: s.ring, resultat: s.resultat, numero: s.numero, maintenant };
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
  if (etat().salons.size >= MAX_SALONS) throw new ErreurPoids("TROP_DE_TENTATIVES", "Trop de combats en cours. Réessaie dans un moment.");
  const code = codeLibre();
  if (!code) throw new ErreurPoids("TROP_DE_TENTATIVES", "Trop de combats en cours. Réessaie dans un moment.");
  etat().salons.set(code, {
    code,
    creeLe: maintenant,
    actifLe: maintenant,
    hoteId: "",
    joueurs: new Map(),
    phase: "attente",
    taille: 9,
    partie: null,
    ring: null,
    resultat: null,
    numero: 0,
    ecouteurs: new Map(),
    horloge: null,
  });
  return code;
}

export function existe(code: string): boolean {
  return etat().salons.has(code);
}
declarerCodes("poids", existe);
// Arrivé en plein combat, on regarde et on joue le suivant.
declarerParties("poids", MAX_LUTTEURS, () => etat().salons, (s) => ({
  enCours: s.phase === "combat",
  ou: s.partie ? `${s.partie.melee.lutteurs.filter(enJeu).length} debout` : undefined,
  accepte: true,
}));

export function joueurPresent(code: string, jeton: string): boolean {
  const s = etat().salons.get(code);
  return !!s && [...s.joueurs.values()].some((j) => j.jeton === jeton);
}

/** La figurine demandée, sinon celle du compte, sinon une au hasard que personne n'a. Deux amis peuvent prendre la même : la couleur et le nom les distinguent. */
function persoParDefaut(s: Salon, identite: Identite, voulu?: IdLutteur): IdLutteur {
  for (const f of [voulu, identite.figurine]) if (estLutteur(f)) return f;
  return libre([...s.joueurs.values()].map((j) => j.perso), () => randomInt(1_000_000) / 1_000_000);
}

/** Rejoindre (ou revenir) : le même appareil retrouve sa place. Arrivé en plein combat, on regarde et on joue le suivant. */
export function rejoindre(code: string, jeton: string, identite: Identite, perso?: IdLutteur): string {
  const s = salonDe(code);
  for (const j of s.joueurs.values()) {
    if (j.jeton === jeton) {
      Object.assign(j, identite);
      diffuser(s);
      return j.id;
    }
  }
  if (s.joueurs.size >= MAX_LUTTEURS) throw new ErreurPoids("INTERDIT", "Le ring est complet.");
  const id = `j${randomInt(1e9).toString(36)}${s.joueurs.size}`;
  const figurine = persoParDefaut(s, identite, perso);
  s.joueurs.set(id, {
    ...identite,
    id,
    jeton,
    perso: figurine,
    couleur: couleurLibre([...s.joueurs.values()].map((j) => j.couleur), figurine),
    connexions: 0,
    enLigne: true,
    ceintures: 0,
    tenu: { ...VIDE },
    envoi: 0,
    appuis: [0, 0],
    enAttente: [false, false],
  });
  if (!s.hoteId || !s.joueurs.has(s.hoteId)) s.hoteId = id;
  diffuser(s);
  attendreFlux(code, id);
  return id;
}

/** Changer de figurine, avant le combat ou entre deux. */
export function choisirPerso(code: string, jeton: string, perso: IdLutteur) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  exigerPhase(s, "attente", "fin");
  j.perso = perso;
  diffuser(s);
}

/** Combien on est sur le ring (l'hôte choisit). */
export function choisirTaille(code: string, jeton: string, taille: Taille) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  if (s.hoteId !== j.id) throw new ErreurPoids("INTERDIT", "Seul celui qui a ouvert le salon peut choisir.");
  exigerPhase(s, "attente", "fin");
  s.taille = taille;
  diffuser(s);
}

/** L'ordinateur prend la place d'un joueur parti, ou la lui rend. */
function confier(s: Salon, j: Joueur, ordinateur: boolean) {
  j.tenu = { ...VIDE };
  j.enAttente = [false, false];
  const k = s.partie?.ids.indexOf(j.id) ?? -1;
  if (s.partie && k >= 0) piloter(s.partie.melee, s.partie.melee.lutteurs[k], ordinateur);
}

/** Quitter pour de bon. En plein combat, l'ordinateur prend sa place. */
export function quitter(code: string, jeton: string) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  confier(s, j, true);
  if (s.partie) s.partie.ids = s.partie.ids.map((id) => (id === j.id ? null : id));
  if (s.ring) s.ring = s.ring.map((p) => (p.joueur === j.id ? { ...p, joueur: null, nom: null, couleur: null } : p));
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
  if (revient) confier(s, j, false);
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
  confier(s, j, true);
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

// --- Le combat ----------------------------------------------------------------------------

function arreterHorloge(s: Salon) {
  if (s.horloge) clearInterval(s.horloge);
  s.horloge = null;
}

/** Lance le combat (ou la revanche) : les joueurs en ligne, et l'ordinateur pour compléter. */
export function lancer(code: string, jeton: string, maintenant = Date.now()) {
  const s = salonDe(code);
  const hote = joueurDe(s, jeton);
  if (s.hoteId !== hote.id) throw new ErreurPoids("INTERDIT", "Seul celui qui a ouvert le salon peut lancer.");
  exigerPhase(s, "attente", "fin");
  const joueurs = [...s.joueurs.values()].filter((j) => j.enLigne);
  if (joueurs.length < 2) throw new ErreurPoids("INVALIDE", "Il faut au moins un ami.");
  const persos = joueurs.map((j) => j.perso);
  const ids: (string | null)[] = joueurs.map((j) => j.id);
  while (persos.length < s.taille) {
    persos.push(libre(persos, () => randomInt(1_000_000) / 1_000_000));
    ids.push(null);
  }
  // Les places sont tirées au sort : pas toujours les mêmes voisins.
  const ordre = persos.map((_, k) => ({ k, h: randomInt(1e9) })).sort((a, b) => a.h - b.h).map((x) => x.k);
  const ring = ordre.map((k) => ({ perso: persos[k], joueur: ids[k], nom: joueurs[k]?.nom ?? null, couleur: joueurs[k]?.couleur ?? null }));
  for (const j of joueurs) Object.assign(j, { tenu: { ...VIDE }, envoi: 0, appuis: [0, 0], enAttente: [false, false] });
  s.ring = ring;
  s.resultat = null;
  s.numero++;
  s.phase = "combat";
  s.partie = {
    melee: creer({ ids: ring.map((p) => p.perso), joueurs: ring.flatMap((p, k) => (p.joueur ? [k] : [])), niveau: NIVEAU }),
    ids: ring.map((p) => p.joueur),
    noms: ring.map((p) => p.nom),
    couleurs: ring.map((p) => p.couleur),
    debutLe: maintenant,
    dernier: maintenant,
    reste: 0,
    intro: INTRO,
    images: 0,
    evenements: [],
  };
  diffuser(s);
  arreterHorloge(s);
  s.horloge = setInterval(() => {
    try {
      battre(s);
    } catch (erreur) {
      // Le combat ne peut plus avancer : retour au salon, au lieu d'un écran figé et d'une erreur soixante fois par seconde.
      console.error("[poids-lourd] combat arrêté", erreur);
      arreterHorloge(s);
      s.partie = null;
      s.phase = "attente";
      diffuser(s);
    }
  }, BATTEMENT_MS);
  s.horloge.unref?.();
}

/** Les commandes d'un joueur. Un appui compté mais déjà relâché est joué au prochain pas ; un envoi en retard est ignoré. */
export function entree(code: string, jeton: string, e: EntreeEnvoyee) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  if (s.phase !== "combat") return;
  // Un écran rechargé recompte depuis zéro : on repart de son compte.
  const recharge = e.n < j.envoi - 100 || (e.n <= 3 && j.envoi > 20);
  if (!recharge && e.n <= j.envoi) return;
  j.envoi = e.n;
  e.appuis.forEach((n, k) => {
    if (n > j.appuis[k] && !recharge) j.enAttente[k] = true;
    j.appuis[k] = n;
  });
  const l = Math.max(1, Math.hypot(e.x, e.z));
  j.tenu = { x: e.x / l, z: e.z / l, frappe: e.frappe, saisir: e.saisir };
}

/** Sorti du ring, un joueur lance un objet du public, où il veut, toutes les trois secondes. */
export function objet(code: string, jeton: string, type: TypeObjet, x: number, z: number) {
  const s = salonDe(code);
  const j = joueurDe(s, jeton);
  const p = s.partie;
  const f = p?.melee.lutteurs[p.ids.indexOf(j.id)];
  if (!p || !f || p.melee.fini || f.etat !== "dehors" || f.lance > 0.1) return;
  f.lance = RECHARGE;
  lancerObjet(p.melee, type, x, z, f);
}

/** Un battement de l'horloge : le combat avance du temps écoulé, une image part un battement sur deux. */
function battre(s: Salon, maintenant = Date.now()) {
  const p = s.partie;
  if (etat().salons.get(s.code) !== s || !p) return arreterHorloge(s);
  let ecoule = Math.min(0.1, (maintenant - p.dernier) / 1000);
  p.dernier = maintenant;
  const m = p.melee;
  if (p.intro > 0) {
    p.intro -= ecoule;
    ecoule = 0;
  }
  const debout = p.ids.some((id, k) => id && m.lutteurs[k].etat !== "dehors");
  p.reste += ecoule * (debout || m.fini ? 1 : ACCELERE);
  while (p.reste >= PAS) {
    p.ids.forEach((id, k) => {
      const j = id ? s.joueurs.get(id) : null;
      const f = m.lutteurs[k];
      if (!j || f.ia) return;
      Object.assign(f.ent, j.tenu);
      // Un appui en attente est joué une fois, au premier pas : ensuite, seule la touche tenue compte.
      if (j.enAttente[0]) f.ent.frappe = true;
      if (j.enAttente[1]) f.ent.saisir = true;
      j.enAttente = [false, false];
    });
    avancer(m, PAS);
    p.reste -= PAS;
    p.evenements.push(...m.evts);
    m.evts.length = 0;
    if (m.fini) p.intro -= PAS;
  }
  p.images++;
  if (p.images % BATTEMENTS_PAR_IMAGE === 0) {
    const texte = emballer(m, maintenant, m.fini ? 0 : p.intro, p.evenements);
    p.evenements = [];
    s.actifLe = maintenant;
    envoyer(s, () => texte);
  }
  if (m.fini && p.intro < -SAVOURE) finir(s);
}

/** La fin du combat : l'ordre des sorties, une ceinture de plus, la partie notée dans l'historique. */
function finir(s: Salon) {
  const p = s.partie;
  arreterHorloge(s);
  if (!p?.melee.vainqueur) return;
  const ordre = [p.melee.vainqueur, ...p.melee.ordre];
  s.resultat = ordre.map((f) => ({ perso: f.id, joueur: p.ids[f.k], nom: p.noms[f.k], couleur: p.couleurs[f.k], sortis: f.sortis, kg: f.kg }));
  const gagnant = s.joueurs.get(p.ids[p.melee.vainqueur.k] ?? "");
  if (gagnant) gagnant.ceintures++;
  s.phase = "fin";
  s.partie = null;
  noterPartie({
    jeu: "poids",
    debut: new Date(p.debutLe),
    reglages: { mode: "salon", taille: ordre.length },
    resultat: { gagnant: ordre[0].id, joueurs: p.ids.filter(Boolean).length },
    joueurs: ordre.flatMap((f, place) => {
      const j = s.joueurs.get(p.ids[f.k] ?? "");
      return j ? [{ compteId: j.compteId, appareil: j.jeton, nom: j.nom, figurine: f.id, score: f.sortis, rang: place + 1, gagnant: place === 0 }] : [];
    }),
  });
  diffuser(s);
}

/** Pour les tests : la vue d'un joueur, le combat en cours, et le faire avancer sans attendre. */
export function _vue(code: string, jeton: string): VueSalonPoids {
  const s = salonDe(code);
  return vue(s, joueurDe(s, jeton));
}
export function _melee(code: string): Melee | null {
  return salonDe(code).partie?.melee ?? null;
}
export function _avancer(code: string, ms: number) {
  const s = salonDe(code);
  for (let reste = ms; reste > 0 && s.partie; reste -= 100) {
    s.partie.dernier -= Math.min(100, reste);
    battre(s, Math.max(Date.now(), s.partie.dernier));
  }
}

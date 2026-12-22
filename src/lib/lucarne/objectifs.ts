import { IDS_A_GAGNER, type IdFigurine } from "./regles";

/**
 * Les personnages de La lucarne qu'on gagne avec un objectif (le PO, 19/12) : un objectif atteint le donne pour de bon.
 * Le Père Noël ne se gagne que pendant les fêtes (1er décembre - 2 janvier, heure de Paris), et se garde ensuite.
 * Tout se déduit des compteurs : sur le compte (src/server/lucarne/), sinon sur l'appareil.
 */

export type IdAGagner = (typeof IDS_A_GAGNER)[number];

export type Compteurs = {
  /** Buts de la tête. */
  tetes: number;
  /** Matchs gagnés sans encaisser de but. */
  propres: number;
  victoires: number;
  /** Duels gagnés contre un ami (comptés par le serveur du duel). */
  duels: number;
  /** Matchs gagnés pendant les fêtes. */
  noel: number;
  /** Tournois gagnés. */
  coupes: number;
};
export const COMPTEURS_VIDES: Compteurs = { tetes: 0, propres: 0, victoires: 0, duels: 0, noel: 0, coupes: 0 };
const CLES = Object.keys(COMPTEURS_VIDES) as (keyof Compteurs)[];

/** Lit des compteurs venus d'ailleurs (l'appareil) : tout ce qui n'est pas un entier positif vaut 0. */
export function lireCompteurs(x: unknown): Compteurs {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(1_000_000, Math.floor(v)) : 0);
  return Object.fromEntries(CLES.map((k) => [k, n(o[k])])) as Compteurs;
}

export type Objectif = { texte: string; total: number; valeur: (c: Compteurs) => number; secret?: boolean; fetes?: boolean };

const SANS_OR = IDS_A_GAGNER.filter((i) => i !== "dore" && i !== "pere-noel");

export const OBJECTIFS: Record<IdAGagner, Objectif> = {
  rat: { texte: "Marque 5 buts de la tête", total: 5, valeur: (c) => c.tetes },
  controleur: { texte: "Gagne 3 matchs sans encaisser", total: 3, valeur: (c) => c.propres },
  fee: { texte: "Gagne 5 matchs", total: 5, valeur: (c) => c.victoires },
  troll: { texte: "Gagne 10 matchs", total: 10, valeur: (c) => c.victoires },
  livreur: { texte: "Gagne un duel contre un ami", total: 1, valeur: (c) => c.duels },
  arbitre: { texte: "Gagne le tournoi", total: 1, valeur: (c) => c.coupes },
  dore: { texte: `Débloque les ${SANS_OR.length} autres`, total: SANS_OR.length, valeur: (c) => SANS_OR.filter((i) => atteint(i, c)).length, secret: true },
  "pere-noel": { texte: "Gagne 3 matchs pendant les fêtes", total: 3, valeur: (c) => c.noel, fetes: true },
};

export const estAGagner = (id: string): id is IdAGagner => (IDS_A_GAGNER as readonly string[]).includes(id);
const atteint = (id: IdAGagner, c: Compteurs): boolean => OBJECTIFS[id].valeur(c) >= OBJECTIFS[id].total;

/** La figurine est jouable : de départ, ou son objectif est atteint. */
export const estDebloque = (id: IdFigurine, c: Compteurs) => !estAGagner(id) || atteint(id, c);

/** Le jour et le mois à Paris. */
function jourDeParis(d: Date): { mois: number; jour: number } {
  const p = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", month: "numeric", day: "numeric" }).formatToParts(d);
  return { mois: Number(p.find((x) => x.type === "month")?.value), jour: Number(p.find((x) => x.type === "day")?.value) };
}

/** Les fêtes : du 1er décembre au 2 janvier, heure de Paris. */
export function enFetes(d = new Date()): boolean {
  const { mois, jour } = jourDeParis(d);
  return mois === 12 || (mois === 1 && jour <= 2);
}

/** Les jours qui restent avant la fin des fêtes (aujourd'hui compris). */
export function joursDeFetes(d = new Date()): number {
  const { mois, jour } = jourDeParis(d);
  if (mois === 1) return Math.max(0, 3 - jour);
  if (mois !== 12) return 0;
  return 31 - jour + 3;
}

/** Montrée dans le choix : toutes, sauf le Père Noël hors des fêtes tant qu'on ne l'a pas gagné. */
export const estVisible = (id: IdFigurine, c: Compteurs, d = new Date()) => id !== "pere-noel" || atteint(id, c) || enFetes(d);

/** Ce qu'un match fini ajoute aux compteurs (le duel compte à part, sur le serveur). */
export type MatchCompte = { gagne: boolean; encaisses: number; tetes: number };
export function compter(c: Compteurs, m: MatchCompte, d = new Date()): Compteurs {
  return {
    ...c,
    tetes: c.tetes + Math.max(0, Math.min(99, Math.floor(m.tetes))),
    victoires: c.victoires + (m.gagne ? 1 : 0),
    propres: c.propres + (m.gagne && m.encaisses === 0 ? 1 : 0),
    noel: c.noel + (m.gagne && enFetes(d) ? 1 : 0),
  };
}

/** Les personnages gagnés entre deux états des compteurs, la Figurine d'or en dernier. */
export const nouveaux = (avant: Compteurs, apres: Compteurs): IdAGagner[] => IDS_A_GAGNER.filter((i) => !atteint(i, avant) && atteint(i, apres));

/** L'objectif le plus proche d'être atteint (part faite), parmi ceux qu'on peut viser maintenant ; null si tout est gagné. */
export function plusProche(c: Compteurs, d = new Date()): { id: IdAGagner; valeur: number; total: number } | null {
  let mieux: { id: IdAGagner; valeur: number; total: number } | null = null;
  for (const id of IDS_A_GAGNER) {
    const o = OBJECTIFS[id];
    if (atteint(id, c) || o.secret || (o.fetes && !enFetes(d))) continue;
    const valeur = Math.min(o.total, o.valeur(c));
    if (!mieux || valeur / o.total > mieux.valeur / mieux.total) mieux = { id, valeur, total: o.total };
  }
  return mieux;
}

import "server-only";
import { sql } from "drizzle-orm";
import { MAX_SECONDES_PAR_ENVOI, type Zone } from "@/lib/activite";
import { jourParis } from "@/lib/jour";
import { partie, partieJoueur, tempsPasse } from "../../../db/schema";
import { db } from "../db";
import { modeSimulation } from "../mode";
import { noterProgres } from "../progression/service";

/**
 * Historique des parties et du temps passé (db/schema/activite.ts), gardé pour la progression (src/server/progression/) et les récaps.
 * Règle : ne jamais ralentir ni casser un jeu ou une page.
 * - une partie finie = une seule écriture (la partie et ses joueurs ensemble), lancée sans être attendue ;
 * - le temps passé est additionné en mémoire et écrit d'un coup chaque minute (une seule requête pour tout le monde).
 * Une erreur de base est notée dans le journal du serveur et n'arrête rien.
 */

export const JEUX = ["balance", "file", "course", "nain", "etage", "lucarne", "plus", "neuf", "poids", "bal", "tour"] as const;
export type Jeu = (typeof JEUX)[number];

export type JoueurPartie = {
  compteId: string | null;
  /** L'empreinte de l'appareil (src/server/salons/joueur.ts) ; gardée seulement pour qui joue sans compte. */
  appareil?: string | null;
  nom: string;
  figurine?: string | null;
  score?: number | null;
  rang?: number | null;
  gagnant?: boolean | null;
};

export type PartieFinie = {
  jeu: Jeu;
  debut: Date;
  fin?: Date;
  reglages?: Record<string, unknown> | null;
  /** Résumé propre au jeu. Jamais de réponse secrète. */
  resultat?: Record<string, unknown> | null;
  joueurs: JoueurPartie[];
};

/** Le rang de chaque score, du plus grand au plus petit ; ex æquo : même rang (10, 7, 7, 3 → 1, 2, 2, 4). */
export function rangs(scores: readonly number[]): number[] {
  return scores.map((s) => 1 + scores.filter((x) => x > s).length);
}

/** Écrit une partie finie et ses joueurs (une transaction). Rend son id. */
export async function enregistrerPartie(p: PartieFinie): Promise<string> {
  const fin = p.fin ?? new Date();
  const duree = Math.max(0, Math.round((fin.getTime() - p.debut.getTime()) / 1000));
  return db().transaction(async (tx) => {
    const [{ id }] = await tx
      .insert(partie)
      .values({ jeu: p.jeu, debutLe: p.debut, finLe: fin, duree, reglages: p.reglages ?? null, resultat: p.resultat ?? null })
      .returning({ id: partie.id });
    if (p.joueurs.length) {
      await tx.insert(partieJoueur).values(
        p.joueurs.map((j, place) => ({
          partieId: id,
          place,
          compteId: j.compteId,
          appareil: j.compteId ? null : (j.appareil ?? null),
          nom: j.nom.slice(0, 60),
          figurine: j.figurine ?? null,
          score: j.score ?? null,
          rang: j.rang ?? null,
          gagnant: j.gagnant ?? null,
        })),
      );
    }
    return id;
  });
}

/** Note une partie finie sans faire attendre le jeu, puis compte les défis du jour de ses joueurs. Rien en mode simulation (pas de base). */
export function noterPartie(p: PartieFinie): void {
  if (modeSimulation()) return;
  enregistrerPartie(p).then(
    () => noterProgres(p.joueurs.map((j) => j.compteId), p.fin),
    (e) => console.error("[activite] partie non enregistrée", e),
  );
}

// ——— Temps passé ———

const CLE = Symbol.for("minax.tempsPasse");
type Etat = { enAttente: Map<string, number>; minuterie: ReturnType<typeof setInterval> | null };
type AvecEtat = typeof globalThis & { [CLE]?: Etat };
const MAX_LIGNES_EN_ATTENTE = 20_000;
export const INTERVALLE_ECRITURE_MS = 60_000;

function etat(): Etat {
  const g = globalThis as AvecEtat;
  g[CLE] ??= { enAttente: new Map(), minuterie: null };
  return g[CLE];
}

/** Ajoute du temps passé (en secondes, par partie du site), au plus `max` ; écrit en base à la prochaine minute. */
export function ajouterTemps(compteId: string, zones: Partial<Record<Zone, number>>, maintenant = new Date(), max = MAX_SECONDES_PAR_ENVOI): number {
  const e = etat();
  const jour = jourParis(maintenant);
  const plafond = Math.min(MAX_SECONDES_PAR_ENVOI, max);
  let reste = plafond;
  for (const [zone, brut] of Object.entries(zones)) {
    const s = Math.min(reste, Math.max(0, Math.round(brut ?? 0)));
    if (!s) continue;
    reste -= s;
    const cle = `${compteId}|${jour}|${zone}`;
    if (!e.enAttente.has(cle) && e.enAttente.size >= MAX_LIGNES_EN_ATTENTE) continue;
    e.enAttente.set(cle, (e.enAttente.get(cle) ?? 0) + s);
  }
  if (!e.minuterie && !modeSimulation() && e.enAttente.size) {
    e.minuterie = setInterval(() => void ecrireTemps(), INTERVALLE_ECRITURE_MS);
    e.minuterie.unref?.();
  }
  return plafond - reste;
}

/** Écrit tout le temps en attente, en une requête. En cas d'erreur, il est gardé pour la minute suivante. */
export async function ecrireTemps(): Promise<number> {
  const e = etat();
  if (!e.enAttente.size) return 0;
  const lot = e.enAttente;
  e.enAttente = new Map();
  const lignes = [...lot].map(([cle, secondes]) => {
    const [compteId, jour, zone] = cle.split("|");
    return { compteId, jour, zone, secondes };
  });
  const ecrire = (l: typeof lignes) =>
    db()
      .insert(tempsPasse)
      .values(l)
      .onConflictDoUpdate({ target: [tempsPasse.compteId, tempsPasse.jour, tempsPasse.zone], set: { secondes: sql`${tempsPasse.secondes} + excluded.secondes` } });
  try {
    await ecrire(lignes);
    return lignes.length;
  } catch (err) {
    // Un compte supprimé entre-temps : on écrit les autres une par une, et on oublie la sienne.
    if (codeErreur(err) === "23503") {
      let n = 0;
      for (const l of lignes) n += await ecrire([l]).then(() => 1, () => 0);
      return n;
    }
    console.error("[activite] temps passé non écrit", err);
    for (const [cle, s] of lot) if (e.enAttente.size < MAX_LIGNES_EN_ATTENTE || e.enAttente.has(cle)) e.enAttente.set(cle, (e.enAttente.get(cle) ?? 0) + s);
    return 0;
  }
}

function codeErreur(err: unknown): string | undefined {
  for (let e = err as { code?: unknown; cause?: unknown } | undefined, i = 0; e && i < 3; e = e.cause as typeof e, i++) {
    if (typeof e.code === "string") return e.code;
  }
  return undefined;
}

/** Pour les tests : ce qui attend d'être écrit. */
export function _enAttente(): ReadonlyMap<string, number> {
  return etat().enAttente;
}

import "server-only";
import { statfs } from "node:fs/promises";
import { and, eq, inArray, isNotNull, lt, sql } from "drizzle-orm";
import type { Id, Resultat } from "@/lib/types";
import { compte, contrat, edition, fichier, oeuvre, question, reco, reponseSignee } from "../../../db/schema";
import { db } from "../db";
import { modeSimulation } from "../mode";
import { echec, ok } from "../resultat";
import { dossierFichiers, preparerDossiers, supprimer, TAILLE_MAX } from "./stockage";

/**
 * Limites des envois de photos et vidéos, pour qu'aucun compte ne puisse remplir le disque du serveur
 * (partagé avec la base et les sauvegardes) : docs/securite/2026-12-16-avant-production.md, P2.
 * - place libre minimale sur le disque des fichiers : en dessous, plus aucun envoi ;
 * - quota par compte (tout ce qu'il a envoyé, vidéos en attente comprises) ;
 * - ménage des envois jamais utilisés, au bout de 24 heures.
 */

const MO = 1024 * 1024;
const enMo = (variable: string, defaut: number) => {
  const v = Number(process.env[variable]);
  return (Number.isFinite(v) && v >= 0 && process.env[variable] !== "" ? v : defaut) * MO;
};
/** 5 Go par défaut ; `FICHIERS_PLACE_MIN_MO` pour un autre seuil (tests). */
export const placeMinimale = () => enMo("FICHIERS_PLACE_MIN_MO", 5 * 1024);
/** 2 Go par compte par défaut ; `FICHIERS_QUOTA_MO` pour un autre quota (tests). */
export const quotaCompte = () => enMo("FICHIERS_QUOTA_MO", 2 * 1024);
export const ENVOIS_PAR_HEURE = 20;
const DELAI_ABANDON_MS = 24 * 3600_000;

/** Octets disponibles sur le disque des fichiers. */
export async function placeLibre(): Promise<number> {
  await preparerDossiers();
  const s = await statfs(dossierFichiers());
  return Number(s.bavail) * Number(s.bsize);
}

/** Ce qu'un compte a déjà envoyé (octets), hors vidéos échouées. */
export async function espaceUtilise(compteId: Id): Promise<number> {
  if (modeSimulation()) return 0;
  const [l] = await db()
    .select({ total: sql<string>`coalesce(sum(${fichier.taille}), 0)` })
    .from(fichier)
    .where(and(eq(fichier.proprietaireId, compteId), eq(fichier.echoue, false)));
  return Number(l?.total ?? 0);
}

/** Avant de recevoir un envoi : assez de place sur le disque, et dans le quota du compte. */
export async function verifierPlace(compteId: Id, tailleAnnoncee: number | null): Promise<Resultat<null>> {
  const taille = tailleAnnoncee && tailleAnnoncee > 0 ? Math.min(tailleAnnoncee, TAILLE_MAX) : TAILLE_MAX;
  if ((await placeLibre()) - taille < placeMinimale()) {
    return echec("FICHIER_REFUSE", "Plus de place pour les envois pour l'instant. Préviens l'administrateur.");
  }
  const quota = quotaCompte();
  if ((await espaceUtilise(compteId)) + taille > quota) {
    return echec("FICHIER_REFUSE", `Limite atteinte : ${Math.round(quota / MO / 1024)} Go d'envois par compte.`);
  }
  return ok(null);
}

// --- Ménage des envois abandonnés ------------------------------------------------------------

/**
 * Envois de membres jamais rattachés à rien (photo de profil, réponse signée, affiche) depuis 24 heures :
 * fichiers effacés du disque, fiches retirées. Une vidéo encore en cours de réduction n'est jamais touchée.
 * Par prudence, rien n'est effacé tant qu'une édition ouverte a une question « moment » secrète
 * (son contenu chiffré ne peut pas être lu pour savoir quelle photo il garde).
 */
export async function menageFichiers(maintenant = Date.now()): Promise<number> {
  if (modeSimulation()) return 0;
  const [secret] = await db()
    .select({ id: question.id })
    .from(question)
    .innerJoin(edition, eq(edition.id, question.editionId))
    .where(and(eq(question.type, "moment"), eq(question.secrete, true), inArray(edition.phase, ["propositions", "nominations", "vote"])))
    .limit(1);
  if (secret) return 0;

  const abandonnes = await db()
    .select({ id: fichier.id, chemin: fichier.chemin, cheminVignette: fichier.cheminVignette })
    .from(fichier)
    .where(
      and(
        isNotNull(fichier.proprietaireId),
        lt(fichier.creeLe, new Date(maintenant - DELAI_ABANDON_MS)),
        sql`not (${fichier.pret} = false and ${fichier.echoue} = false)`,
        sql`not exists (select 1 from ${compte} where ${compte.photoId} = ${fichier.id})`,
        sql`not exists (select 1 from ${oeuvre} where ${oeuvre.afficheId} = ${fichier.id})`,
        sql`not exists (select 1 from ${reponseSignee} where ${reponseSignee.valeur}->>'fichierId' = ${fichier.id}::text)`,
        sql`not exists (select 1 from ${reco} where ${reco.photoId} = ${fichier.id})`,
        sql`not exists (select 1 from ${contrat} where ${contrat.preuveFichierId} = ${fichier.id})`,
      ),
    )
    .limit(500);
  for (const f of abandonnes) {
    await supprimer(f.chemin, f.cheminVignette).catch(() => undefined);
    await db().delete(fichier).where(eq(fichier.id, f.id));
  }
  return abandonnes.length;
}

const CLE = Symbol.for("minax.fichiers.menage");
type AvecDernier = typeof globalThis & { [CLE]?: number };

/** Lance le ménage au plus une fois par heure (appelé après un envoi). */
export function menageSiNecessaire(maintenant = Date.now()): void {
  const g = globalThis as AvecDernier;
  if ((g[CLE] ?? 0) > maintenant - 3600_000) return;
  g[CLE] = maintenant;
  void menageFichiers(maintenant).catch((e) => console.error("Ménage des fichiers impossible.", e instanceof Error ? e.message : e));
}

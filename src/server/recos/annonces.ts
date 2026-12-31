import "server-only";
import { eq } from "drizzle-orm";
import { oeuvre } from "../../../db/schema";
import { cataloguesCoupes, lireCle } from "../catalogue/service";
import { annoncesAnilist } from "../catalogue/sources/anilist";
import { annoncesTmdb } from "../catalogue/sources/tmdb";
import { chercherAnnonces, choisirVideo } from "../catalogue/sources/youtube";
import { db } from "../db";

/**
 * La bande-annonce d'une œuvre conseillée. TMDB et AniList la donnent pour les films, séries et animés ; pour un jeu,
 * ou quand ils n'en ont pas, on la cherche une fois sur YouTube. Une œuvre sans bande-annonce est revue tous les 15 jours.
 * On ne garde que l'identifiant de la vidéo : ni image, ni titre.
 */

type Oeuvre = typeof oeuvre.$inferSelect;
export type AChercher = Pick<Oeuvre, "id" | "cle" | "type" | "titre" | "annee" | "annonce" | "annonceChercheeLe">;

const REVOIR_APRES = 15 * 86_400_000;
const PAR_PASSAGE = 6;

export function aChercher(o: Pick<Oeuvre, "type" | "annonce" | "annonceChercheeLe">, maintenant = Date.now()): boolean {
  if (!["film", "serie", "anime", "jeu"].includes(o.type) || o.annonce) return false;
  return !o.annonceChercheeLe || maintenant - o.annonceChercheeLe.getTime() > REVOIR_APRES;
}

async function trouver(o: AChercher): Promise<{ video: string; ici: boolean } | null> {
  const genre = o.type as "film" | "serie" | "anime" | "jeu";
  const cle = lireCle(o.cle);
  const connues = cle?.source.nom === "tmdb" && (genre === "film" || genre === "serie") ? await annoncesTmdb(genre, cle.id) : cle?.source.nom === "anilist" ? await annoncesAnilist(cle.id) : [];
  const choix = await choisirVideo(connues);
  if (choix?.ici) return choix;
  return (await choisirVideo(await chercherAnnonces(o.titre, genre, o.annee))) ?? choix;
}

/** Cherche et garde la bande-annonce. Un catalogue en panne ou un quota atteint ne note rien : on réessaiera. */
export async function noterAnnonce(o: AChercher): Promise<void> {
  if (cataloguesCoupes() || !aChercher(o)) return;
  try {
    const a = await trouver(o);
    await db().update(oeuvre).set({ annonce: a?.video ?? null, annonceIci: a?.ici ?? true, annonceChercheeLe: new Date() }).where(eq(oeuvre.id, o.id));
  } catch {
    // La reco reste simplement sans bande-annonce jusqu'au prochain passage.
  }
}

const memoire = globalThis as typeof globalThis & { annoncesEnCours?: boolean };

/** Complète, sans faire attendre, les recos publiées avant les bandes-annonces : quelques-unes à chaque lecture du fil. */
export function completerAnnonces(oeuvres: AChercher[]): void {
  const lot = [...new Map(oeuvres.filter((o) => aChercher(o)).map((o) => [o.id, o])).values()].slice(0, PAR_PASSAGE);
  if (!lot.length || memoire.annoncesEnCours || cataloguesCoupes()) return;
  memoire.annoncesEnCours = true;
  void (async () => {
    for (const o of lot) await noterAnnonce(o);
  })().finally(() => (memoire.annoncesEnCours = false));
}

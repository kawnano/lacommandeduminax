import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { estJeu, MAX_RECENTS, quandJoue, type IdJeu, type JeuRecent, type MesJeuxDTO } from "@/lib/jeux-ranges";
import type { Id } from "@/lib/types";
import { jeuFavori } from "../../../db/schema";
import { db } from "../db";

/** Les favoris d'un compte et ses derniers jeux joués (docs/design/jeux-ranges/README.md). */

type Ligne = { jeu: string; le: string | Date };

function recents(lignes: Iterable<Ligne>, maintenant: Date): JeuRecent[] {
  return [...lignes]
    .flatMap((l) => (estJeu(l.jeu) ? [{ jeu: l.jeu, le: new Date(l.le) }] : []))
    .sort((a, b) => b.le.getTime() - a.le.getTime())
    .slice(0, MAX_RECENTS)
    .map((l) => ({ jeu: l.jeu, quand: quandJoue(l.le, maintenant) }));
}

/**
 * La dernière fois de chaque jeu : l'historique des parties, et trois jeux qui n'y sont pas ou pas entièrement
 * (la tour, gardée en continu ; le contrat, en jouant ou en écrivant une mission ; la Tierlist, en classant ou en créant).
 */
export async function recentsDuCompte(id: Id, maintenant = new Date()): Promise<JeuRecent[]> {
  const lignes = await db().execute<Ligne>(sql`
    select jeu, max(le) as le from (
      select p.jeu, p.fin_le as le from partie_joueur j join partie p on p.id = j.partie_id where j.compte_id = ${id}
      union all select 'tour', maj_le from tour_gobelin where compte_id = ${id}
      union all select 'contrat', greatest(accepte_le, preuve_le) from contrat where tueur_id = ${id}
      union all select 'contrat', cree_le from mission_contrat where auteur_id = ${id}
      union all select 'tierlist', maj_le from classement_tierlist where compte_id = ${id}
      union all select 'tierlist', cree_le from tierlist where auteur_id = ${id}
    ) x where le is not null group by jeu`);
  return recents(lignes, maintenant);
}

/** Sans compte : les parties de cet appareil. */
export async function recentsDeLAppareil(appareil: string, maintenant = new Date()): Promise<JeuRecent[]> {
  const lignes = await db().execute<Ligne>(sql`
    select p.jeu, max(p.fin_le) as le from partie_joueur j join partie p on p.id = j.partie_id
    where j.appareil = ${appareil} and j.compte_id is null group by p.jeu`);
  return recents(lignes, maintenant);
}

export async function mesJeux(id: Id): Promise<MesJeuxDTO> {
  const [favoris, derniers] = await Promise.all([
    db().select({ jeu: jeuFavori.jeu }).from(jeuFavori).where(eq(jeuFavori.compteId, id)).orderBy(asc(jeuFavori.creeLe)),
    recentsDuCompte(id),
  ]);
  return { favoris: favoris.map((f) => f.jeu).filter(estJeu), recents: derniers };
}

/** Ajoute ou retire des favoris. Le refaire ne change rien. */
export async function changerFavoris(id: Id, jeux: IdJeu[], favori: boolean): Promise<void> {
  if (!jeux.length) return;
  if (favori) await db().insert(jeuFavori).values(jeux.map((jeu) => ({ compteId: id, jeu }))).onConflictDoNothing();
  else await db().delete(jeuFavori).where(and(eq(jeuFavori.compteId, id), inArray(jeuFavori.jeu, jeux)));
}

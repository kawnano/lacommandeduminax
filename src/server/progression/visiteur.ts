import "server-only";
import { and, eq, gte, isNull } from "drizzle-orm";
import { jourParis } from "@/lib/jour";
import { etatDesDefis, gainsVisiteur, JOURS_VISITEUR, type VisiteurDTO } from "@/lib/progression";
import type { Id } from "@/lib/types";
import { partie, partieJoueur } from "../../../db/schema";
import { db } from "../db";
import { jetonAppareil } from "../salons/joueur";
import { avancer, crediter } from "./service";

/**
 * Qui joue sans compte : ses parties sont déjà dans l'historique, avec l'empreinte du jeton de son appareil (cookie que la page ne lit
 * pas). Le navigateur n'annonce donc jamais d'XP : le serveur les recompte. À l'inscription, ces parties passent au nouveau compte et
 * perdent leur empreinte : elles ne servent qu'une fois.
 */

async function partiesDe(appareil: string, maintenant: Date) {
  const depuis = new Date(maintenant.getTime() - JOURS_VISITEUR * 86_400_000);
  const lignes = await db()
    .select({ jeu: partie.jeu, finLe: partie.finLe, duree: partie.duree, score: partieJoueur.score, gagnant: partieJoueur.gagnant, resultat: partie.resultat })
    .from(partieJoueur)
    .innerJoin(partie, eq(partie.id, partieJoueur.partieId))
    .where(and(eq(partieJoueur.appareil, appareil), isNull(partieJoueur.compteId), gte(partie.finLe, depuis)));
  return lignes.map((p) => ({ ...p, jour: jourParis(p.finLe) }));
}

/** La commande du jour de cet appareil, et l'XP qu'il a de côté. */
export async function commandeAppareil(maintenant = new Date()): Promise<VisiteurDTO> {
  const appareil = await jetonAppareil();
  const parties = appareil ? await partiesDe(appareil, maintenant) : [];
  const jour = jourParis(maintenant);
  return {
    le: Date.now(),
    defis: etatDesDefis(jour, { parties: parties.filter((p) => p.jour === jour), tierlists: 0 }),
    aGarder: gainsVisiteur(parties).reduce((t, g) => t + g.xp, 0),
  };
}

/** À l'inscription : les parties de cet appareil et leur XP passent au nouveau compte. Un souci ici n'empêche jamais de s'inscrire. */
export async function reprendreAppareil(compteId: Id, maintenant = new Date()): Promise<void> {
  try {
    const appareil = await jetonAppareil();
    if (!appareil) return;
    const gains = gainsVisiteur(await partiesDe(appareil, maintenant));
    await db().transaction(async (tx) => {
      // Les parties d'abord : deux inscriptions en même temps ne se partagent pas la même XP.
      const prises = await tx
        .update(partieJoueur)
        .set({ compteId, appareil: null })
        .where(and(eq(partieJoueur.appareil, appareil), isNull(partieJoueur.compteId)))
        .returning({ id: partieJoueur.partieId });
      if (prises.length && gains.length) await crediter(tx, compteId, gains);
    });
    await avancer(compteId, maintenant);
  } catch (e) {
    console.error("[progression] parties d'un visiteur non reprises", e);
  }
}

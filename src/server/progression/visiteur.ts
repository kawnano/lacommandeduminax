import "server-only";
import { and, eq, gte, inArray, isNull } from "drizzle-orm";
import { jourParis } from "@/lib/jour";
import { etatDesDefis, gainsVisiteur, JOURS_VISITEUR, type VisiteurDTO } from "@/lib/progression";
import { tourPlausible, type TourGagne } from "@/lib/lucarne/tournoi";
import type { IdSujet } from "@/lib/plus-ou-moins";
import type { Id } from "@/lib/types";
import { partie, partieJoueur } from "../../../db/schema";
import * as course from "../course-du-rat/service";
import { db } from "../db";
import * as lucarne from "../lucarne/service";
import * as neufVies from "../neuf-vies/service";
import * as plus from "../plus-ou-moins/service";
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

/**
 * Les records de ces parties entrent au classement du compte : la meilleure de chaque jeu, déjà vérifiée par le serveur quand elle a été
 * notée. L'historique et l'XP n'y gagnent rien : la partie n'est pas notée une deuxième fois.
 */
async function reprendreRecords(compteId: Id, partieIds: string[]): Promise<void> {
  const parties = await db()
    .select({ jeu: partie.jeu, duree: partie.duree, reglages: partie.reglages, resultat: partie.resultat, score: partieJoueur.score, figurine: partieJoueur.figurine })
    .from(partieJoueur)
    .innerJoin(partie, eq(partie.id, partieJoueur.partieId))
    .where(and(eq(partieJoueur.compteId, compteId), inArray(partieJoueur.partieId, partieIds)));
  const nombre = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
  const meilleure = (jeu: string, points: (p: (typeof parties)[number]) => number) =>
    parties.filter((p) => p.jeu === jeu && points(p) > 0).reduce<(typeof parties)[number] | null>((m, p) => (m && points(m) >= points(p) ? m : p), null);

  const c = meilleure("course", (p) => nombre(p.score));
  if (c) await course.enregistrer(compteId, { magot: nombre(c.score), billets: nombre(c.resultat?.billets), duree: c.duree });
  const n = meilleure("neuf", (p) => nombre(p.score));
  if (n) await neufVies.enregistrer(compteId, { hauteur: nombre(n.score), sardines: nombre(n.resultat?.sardines), duree: n.duree });
  const k = meilleure("plus", (p) => (p.reglages?.sujet ? nombre(p.score) : 0));
  if (k) await plus.enregistrer(compteId, { kilos: nombre(k.score), bonnes: nombre(k.resultat?.bonnes), sujet: k.reglages?.sujet as IdSujet });
  // Le tournoi de La lucarne : les points n'y sont notés que pour un tour gagné.
  const l = meilleure("lucarne", (p) => nombre(p.resultat?.points));
  if (l) {
    const tour = { figurine: l.figurine, tour: nombre(l.reglages?.tour), points: nombre(l.resultat?.points), buts: nombre(l.resultat?.buts), encaisses: nombre(l.resultat?.encaisses), duree: l.duree } as TourGagne;
    if (tourPlausible(tour)) await lucarne.enregistrer(compteId, tour);
  }
}

/** À l'inscription : les parties de cet appareil, leur XP et leurs records passent au nouveau compte. Un souci ici n'empêche jamais de s'inscrire. */
export async function reprendreAppareil(compteId: Id, maintenant = new Date()): Promise<void> {
  try {
    const appareil = await jetonAppareil();
    if (!appareil) return;
    const gains = gainsVisiteur(await partiesDe(appareil, maintenant));
    const reprises = await db().transaction(async (tx) => {
      // Les parties d'abord : deux inscriptions en même temps ne se partagent pas la même XP.
      const prises = await tx
        .update(partieJoueur)
        .set({ compteId, appareil: null })
        .where(and(eq(partieJoueur.appareil, appareil), isNull(partieJoueur.compteId)))
        .returning({ id: partieJoueur.partieId });
      if (prises.length && gains.length) await crediter(tx, compteId, gains);
      return prises.map((p) => p.id);
    });
    if (reprises.length) await reprendreRecords(compteId, reprises);
    await avancer(compteId, maintenant);
  } catch (e) {
    console.error("[progression] parties d'un visiteur non reprises", e);
  }
}

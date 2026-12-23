"use server";

import { couronnesADepenser, couronnesTotales, lireEtat, type Etat } from "@/lib/tour-gobelin/regles";
import type { ClassementTour } from "@/lib/tour-gobelin/classement";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces, exigerSession } from "@/server/acces";
import { noterPartie } from "@/server/activite/service";
import { consommer } from "@/server/auth/limiteur";
import * as service from "./service";

/**
 * Une partie qui tient debout : pas plus de couronnes que l'or gagné n'en donne, pas plus de décrets que de couronnes.
 * Ce n'est pas un antitriche, juste un garde-fou contre une sauvegarde abîmée.
 */
function plausible(e: Etat): boolean {
  return e.vie < 1e300 && e.couronnes <= couronnesTotales(e.vie) && couronnesADepenser(e) >= 0 && e.total <= e.vie && e.b.every((n) => n < 1e6);
}

/** Garder la partie sur le compte (toutes les 30 s et en quittant). Sans compte, elle reste sur l'appareil. */
export async function sauverTour(brut: unknown, avecClassement = false): Promise<Resultat<{ garde: boolean; classement: ClassementTour | null }>> {
  const e = lireEtat(brut);
  if (!e) return { ok: false, erreur: "INVALIDE", message: "Partie illisible." };
  return enResultat(async () => {
    const moi = await exigerSession();
    if (!consommer(`tour-gobelin:${moi.id}`, 240, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup de sauvegardes d'un coup. Réessaie dans un moment.");
    if (!plausible(e)) throw new ErreurAcces("INVALIDE", "Cette partie n'a pas l'air possible.");
    const r = await service.garder(moi.id, e);
    // Chaque tour neuve compte comme une partie dans l'historique (statistiques, temps de jeu).
    // Elle va du début de la tour d'avant au début de la nouvelle.
    if (r.garde && e.tours > (r.avant?.tours ?? 0)) {
      const fin = Math.min(Date.now(), e.debut);
      noterPartie({ jeu: "tour", debut: new Date(Math.min(r.avant?.debut ?? fin, fin)), fin: new Date(fin), resultat: { tours: e.tours, couronnes: e.couronnes }, joueurs: [{ compteId: moi.id, nom: moi.nomAffiche, score: e.couronnes }] });
    }
    return { garde: r.garde, classement: avecClassement ? await service.classement(moi.id) : null };
  });
}

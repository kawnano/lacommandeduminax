"use server";

import { z } from "zod";
import { MAX_LUTTEURS } from "@/lib/poids-lourd/melee";
import { IDS } from "@/lib/poids-lourd/regles";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces } from "@/server/acces";
import { noterPartie } from "@/server/activite/service";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { compteOuVisiteur } from "@/server/lucarne/lecture";
import { jetonAppareilOuNouveau } from "@/server/salons/joueur";
import { verifier } from "@/server/schemas";

const place = z.number().int().min(1).max(MAX_LUTTEURS);
const schemaCombat = z
  .object({
    figurine: z.enum(IDS),
    /** Combien on était sur le ring, ma place, ceux que j'ai sortis, mon poids à la fin, la durée en secondes. */
    taille: z.number().int().min(2).max(MAX_LUTTEURS),
    place,
    sortis: z.number().int().min(0).max(MAX_LUTTEURS - 1),
    kg: z.number().int().min(1).max(400),
    duree: z.number().int().min(0).max(600),
  })
  .strict()
  .refine((c) => c.place <= c.taille && c.sortis < c.taille, "Ce combat n'a pas l'air possible.");
export type CombatFini = z.infer<typeof schemaCombat>;

/** Un combat contre l'ordinateur fini : noté dans l'historique des parties, avec ou sans compte. Pas de classement. */
export async function finirCombatPoids(c: CombatFini): Promise<Resultat<null>> {
  const e = verifier(schemaCombat, c);
  if (!e.ok) return e;
  return enResultat(async () => {
    const d = e.donnees;
    const moi = await compteOuVisiteur();
    const cle = moi ? `poids:${moi.id}` : `poids:visiteur:${await adresseIp()}`;
    if (!consommer(cle, 90, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup de combats d'un coup. Réessaie dans un moment.");
    const fin = new Date();
    noterPartie({
      jeu: "poids",
      debut: new Date(fin.getTime() - d.duree * 1000),
      fin,
      reglages: { mode: "seul", taille: d.taille },
      resultat: { place: d.place, sortis: d.sortis, kg: d.kg },
      joueurs: [{ compteId: moi?.id ?? null, appareil: moi ? null : await jetonAppareilOuNouveau(), nom: moi?.nomAffiche ?? "Sans compte", figurine: d.figurine, score: d.sortis, rang: d.place, gagnant: d.place === 1 }],
    });
    return null;
  });
}

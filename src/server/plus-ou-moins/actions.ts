"use server";

import { z } from "zod";
import { SUJETS, type DebutDTO, type IdSujet, type ReponseDTO } from "@/lib/plus-ou-moins";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces } from "@/server/acces";
import { noterPartie } from "@/server/activite/service";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { compteOuVisiteur } from "@/server/course-du-rat/lecture";
import { jetonAppareilOuNouveau } from "@/server/salons/joueur";
import { verifier } from "@/server/schemas";
import * as parties from "./parties";
import * as service from "./service";

const schemaSujet = z.enum(SUJETS.map((s) => s.id) as [IdSujet, ...IdSujet[]]);
const schemaPartie = z.string().min(10).max(40);
const schemaReponse = z.object({ partie: schemaPartie, n: z.number().int().min(0).max(100_000), reponse: z.enum(["plus", "moins"]).nullable() }).strict();

/** Commencer une partie, avec ou sans compte. */
export async function commencerPlus(sujet: IdSujet): Promise<Resultat<DebutDTO>> {
  const e = verifier(schemaSujet, sujet);
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    if (!consommer(`plus:${moi?.id ?? (await adresseIp())}`, 240, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup de parties d'un coup. Réessaie dans un moment.");
    // Sans compte : l'appareil, pour retrouver ses parties à l'inscription.
    return parties.ouvrir(e.donnees, moi ? { compteId: moi.id, nom: moi.nomAffiche } : { compteId: null, nom: "Sans compte", appareil: await jetonAppareilOuNouveau() });
  });
}

/** Répondre à la comparaison en cours ; null : le temps est écoulé. */
export async function repondrePlus(reponse: { partie: string; n: number; reponse: "plus" | "moins" | null }): Promise<Resultat<ReponseDTO>> {
  const e = verifier(schemaReponse, reponse);
  if (!e.ok) return e;
  return enResultat(async () => {
    const { juste, valeur, kilos, suite, compteId, finie } = parties.repondre(e.donnees.partie, e.donnees.n, e.donnees.reponse);
    if (suite) return { juste, valeur, kilos, suite, fin: null };
    const record = finie ? await noter(finie) : compteId ? false : null;
    return { juste, valeur, kilos, suite, fin: { record, classement: await service.classement(compteId) } };
  });
}

/** Quitter en pleine partie : la barre est reposée, ses kilos comptent. */
export async function arreterPlus(partie: string): Promise<void> {
  const e = verifier(schemaPartie, partie);
  const finie = e.ok ? parties.fermer(e.donnees) : null;
  if (finie?.bonnes) await noter(finie);
}

/** Garde le record du compte (null sans compte) et note la partie dans l'historique. */
async function noter({ joueur, debut, sujet, kilos, bonnes }: parties.PartieFinie): Promise<boolean | null> {
  const record = joueur.compteId ? await service.enregistrer(joueur.compteId, { kilos, bonnes, sujet }) : null;
  noterPartie({ jeu: "plus", debut, reglages: { sujet }, resultat: { kilos, bonnes, ...(record === null ? {} : { record }) }, joueurs: [{ ...joueur, score: kilos }] });
  return record;
}

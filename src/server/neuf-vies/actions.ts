"use server";

import { z } from "zod";
import { scorePlausible, type ClassementNeufVies, type Montee } from "@/lib/neuf-vies/classement";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces, exigerSession } from "@/server/acces";
import { noterPartie } from "@/server/activite/service";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { jetonAppareilOuNouveau } from "@/server/salons/joueur";
import { verifier } from "@/server/schemas";
import * as service from "./service";

const entier = z.number().int().min(0).max(1_000_000);
const schemaMontee = z.object({ hauteur: entier, sardines: entier, duree: entier }).strict();

/** Garder une montée finie : un compte seulement (sans compte, le record reste sur l'appareil). */
export async function enregistrerMontee(montee: Montee): Promise<Resultat<{ record: boolean; classement: ClassementNeufVies }>> {
  const e = verifier(schemaMontee, montee);
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await exigerSession();
    if (!consommer(`neuf-vies:${moi.id}`, 120, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup de parties d'un coup. Réessaie dans un moment.");
    if (!scorePlausible(e.donnees)) throw new ErreurAcces("INVALIDE", "Ce score n'a pas l'air possible.");
    const record = await service.enregistrer(moi.id, e.donnees);
    noterPartie(partieMontee(e.donnees, { compteId: moi.id, nom: moi.nomAffiche }, record));
    return { record, classement: await service.classement(moi.id) };
  });
}

/** La montée dans l'historique des parties (src/server/activite/). */
function partieMontee(m: Montee, joueur: { compteId: string | null; appareil?: string; nom: string }, record: boolean | null) {
  const fin = new Date();
  return {
    jeu: "neuf" as const,
    debut: new Date(fin.getTime() - m.duree * 1000),
    fin,
    resultat: { hauteur: m.hauteur, sardines: m.sardines, ...(record === null ? {} : { record }) },
    joueurs: [{ ...joueur, score: m.hauteur }],
  };
}

/** Une montée finie sans compte : notée dans l'historique des parties, avec l'appareil pour la retrouver à l'inscription. */
export async function noterMonteeSansCompte(montee: Montee): Promise<void> {
  const e = verifier(schemaMontee, montee);
  if (!e.ok || !scorePlausible(e.donnees)) return;
  if (!consommer(`neuf-vies:visiteur:${await adresseIp()}`, 120, 3_600_000)) return;
  noterPartie(partieMontee(e.donnees, { compteId: null, appareil: await jetonAppareilOuNouveau(), nom: "Sans compte" }, null));
}

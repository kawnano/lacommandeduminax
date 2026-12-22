"use server";

import { z } from "zod";
import { scorePlausible, type ClassementCourse } from "@/lib/course-du-rat";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces, exigerSession } from "@/server/acces";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { noterPartie } from "@/server/activite/service";
import { jetonAppareilOuNouveau } from "@/server/salons/joueur";
import { verifier } from "@/server/schemas";
import * as service from "./service";

const entier = z.number().int().min(0).max(10_000_000);
const schemaCourse = z.object({ magot: entier, billets: entier, duree: entier }).strict();

/** Garder une course finie : un compte seulement (sans compte, le record reste sur l'appareil). */
export async function enregistrerCourse(course: { magot: number; billets: number; duree: number }): Promise<Resultat<{ record: boolean; classement: ClassementCourse }>> {
  const e = verifier(schemaCourse, course);
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await exigerSession();
    if (!consommer(`course:${moi.id}`, 120, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup de courses d'un coup. Réessaie dans un moment.");
    if (!scorePlausible(e.donnees)) throw new ErreurAcces("INVALIDE", "Ce score n'a pas l'air possible.");
    const record = await service.enregistrer(moi.id, e.donnees);
    noterPartie(partieCourse(e.donnees, { compteId: moi.id, nom: moi.nomAffiche }, record));
    return { record, classement: await service.classement(moi.id) };
  });
}

/** La course dans l'historique des parties (src/server/activite/). */
function partieCourse(c: { magot: number; billets: number; duree: number }, joueur: { compteId: string | null; appareil?: string; nom: string }, record: boolean | null) {
  const fin = new Date();
  return {
    jeu: "course" as const,
    debut: new Date(fin.getTime() - c.duree * 1000),
    fin,
    resultat: { magot: c.magot, billets: c.billets, ...(record === null ? {} : { record }) },
    joueurs: [{ ...joueur, score: c.magot }],
  };
}

/** Une course finie sans compte : notée dans l'historique des parties, avec l'appareil pour la retrouver à l'inscription (le record reste sur l'appareil). */
export async function noterCourseSansCompte(course: { magot: number; billets: number; duree: number }): Promise<void> {
  const e = verifier(schemaCourse, course);
  if (!e.ok || !scorePlausible(e.donnees)) return;
  if (!consommer(`course:visiteur:${await adresseIp()}`, 120, 3_600_000)) return;
  noterPartie(partieCourse(e.donnees, { compteId: null, appareil: await jetonAppareilOuNouveau(), nom: "Sans compte" }, null));
}

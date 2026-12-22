import "server-only";
import { connection } from "next/server";
import { SUJETS, type ClassementPlus, type IdSujet, type TourDemo } from "@/lib/plus-ou-moins";
import type { Resultat } from "@/lib/types";
import { enResultat } from "@/server/acces";
import { compteOuVisiteur } from "@/server/course-du-rat/lecture";
import { entretenirReserve, lirePaquets } from "./reserve";
import * as service from "./service";
import { avancer, commencer, tourDTO } from "./tirage";

/** Le classement, visible sans compte. */
export async function classementPlus(): Promise<Resultat<ClassementPlus>> {
  await connection();
  return enResultat(async () => service.classement((await compteOuVisiteur())?.id ?? null));
}

const TOURS_DEMO = 5;

/** Une petite partie toute faite par sujet, réponses comprises, pour l'accueil. Au passage, la réserve de cartes se rafraîchit. */
export async function demosPlus(): Promise<Record<IdSujet, TourDemo[]>> {
  await connection();
  entretenirReserve();
  const paquets = await lirePaquets();
  const demo = (sujet: IdSujet): TourDemo[] => {
    let t = commencer(paquets, sujet);
    const tours: TourDemo[] = [];
    for (let i = 0; i < TOURS_DEMO; i++) {
      tours.push({ ...tourDTO(t), reponse: t.b.valeurs[t.mesure]! });
      t = avancer(t);
    }
    return tours;
  };
  return Object.fromEntries(SUJETS.map((s) => [s.id, demo(s.id)])) as Record<IdSujet, TourDemo[]>;
}

import "server-only";
import { connection } from "next/server";
import type { ClassementTour, OuvertureTour } from "@/lib/tour-gobelin/classement";
import type { Resultat } from "@/lib/types";
import { enResultat } from "@/server/acces";
import { compteOuVisiteur } from "@/server/course-du-rat/lecture";
import * as service from "./service";

/** Le classement de la tour, visible sans compte. */
export async function classementTour(): Promise<Resultat<ClassementTour>> {
  await connection();
  return enResultat(async () => service.classement((await compteOuVisiteur())?.id ?? null));
}

/** Ce que la page charge : le compte (null sans compte), sa partie (null sans partie) et le classement. */
export async function ouvrirTour(): Promise<Resultat<OuvertureTour>> {
  await connection();
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    const [etat, classement] = await Promise.all([moi ? service.lire(moi.id) : null, service.classement(moi?.id ?? null)]);
    return { compte: moi?.id ?? null, etat, classement };
  });
}

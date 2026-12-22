import "server-only";
import { connection } from "next/server";
import type { ClassementNeufVies } from "@/lib/neuf-vies/classement";
import type { Resultat } from "@/lib/types";
import { enResultat } from "@/server/acces";
import { compteOuVisiteur } from "@/server/course-du-rat/lecture";
import * as service from "./service";

/** Le classement des Neuf vies, visible sans compte. */
export async function classementNeufVies(): Promise<Resultat<ClassementNeufVies>> {
  await connection();
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    return service.classement(moi?.id ?? null);
  });
}

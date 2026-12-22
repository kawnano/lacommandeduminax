"use server";

import { z } from "zod";
import type { Resultat } from "@/lib/types";
import { enResultat, exigerSession } from "@/server/acces";
import { verifier } from "@/server/schemas";
import * as service from "./service";

/** Ces gains ont été montrés : ils ne s'afficheront plus. */
export async function gainsVus(cles: string[]): Promise<Resultat<null>> {
  const e = verifier(z.array(z.string().max(60)).max(50), cles);
  if (!e.ok) return e;
  return enResultat(async () => {
    await service.marquerVus((await exigerSession()).id, e.donnees);
    return null;
  });
}

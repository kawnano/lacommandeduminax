"use server";

import { z } from "zod";
import { IDS_JEUX, type IdJeu } from "@/lib/jeux-ranges";
import type { Resultat } from "@/lib/types";
import { enResultat, exigerSession } from "@/server/acces";
import { modeSimulation } from "@/server/mode";
import { verifier } from "@/server/schemas";
import * as service from "./service";

const schema = z.object({ jeux: z.array(z.enum(IDS_JEUX)).max(IDS_JEUX.length), favori: z.boolean() });

/** Mettre des jeux en favori, ou les retirer. */
export async function mettreEnFavori(jeux: IdJeu[], favori: boolean): Promise<Resultat<null>> {
  const e = verifier(schema, { jeux, favori });
  if (!e.ok) return e;
  if (modeSimulation()) return { ok: true, donnees: null };
  return enResultat(async () => {
    await service.changerFavoris((await exigerSession()).id, e.donnees.jeux, e.donnees.favori);
    return null;
  });
}

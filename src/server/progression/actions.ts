"use server";

import { z } from "zod";
import { RAYONS, type Rayon } from "@/lib/bazar";
import type { CommandeDTO } from "@/lib/progression";
import type { Resultat } from "@/lib/types";
import { enResultat, exigerSession } from "@/server/acces";
import { verifier } from "@/server/schemas";
import * as service from "./service";

const schemaObjet = z.string().max(40);
const schemaRayon = z.enum(Object.keys(RAYONS) as [Rayon, ...Rayon[]]);

/** Acheter un objet du Bazar. Rend l'état à jour (Minax, objets, tenue). */
export async function acheterObjet(objetId: string): Promise<Resultat<CommandeDTO>> {
  const e = verifier(schemaObjet, objetId);
  if (!e.ok) return e;
  return enResultat(async () => {
    const { id } = await exigerSession();
    await service.acheter(id, e.donnees);
    return service.avancer(id);
  });
}

/** Porter un objet que l'on a, ou retirer celui du rayon (null). */
export async function porterObjet(rayon: Rayon, objetId: string | null): Promise<Resultat<CommandeDTO>> {
  const e = verifier(z.object({ rayon: schemaRayon, objetId: schemaObjet.nullable() }), { rayon, objetId });
  if (!e.ok) return e;
  return enResultat(async () => {
    const { id } = await exigerSession();
    await service.porter(id, e.donnees.rayon, e.donnees.objetId);
    return service.avancer(id);
  });
}

/** Ces gains ont été montrés : ils ne s'afficheront plus. */
export async function gainsVus(cles: string[]): Promise<Resultat<null>> {
  const e = verifier(z.array(z.string().max(60)).max(50), cles);
  if (!e.ok) return e;
  return enResultat(async () => {
    await service.marquerVus((await exigerSession()).id, e.donnees);
    return null;
  });
}

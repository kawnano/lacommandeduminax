"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { NouvelleMission } from "@/lib/contrat";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces } from "@/server/acces";
import { consommer } from "@/server/auth/limiteur";
import { verifier } from "@/server/schemas";
import { joueur } from "./lecture";
import * as service from "./service";

const schemaId = z.uuid();

/** Une action de joueur : membre connecté, limitée contre les abus, puis la page se met à jour. */
async function agir<T>(nom: string, limite: number, travail: (moiId: string, admin: boolean) => Promise<T>): Promise<Resultat<T>> {
  const r = await enResultat(async () => {
    const moi = await joueur();
    if (!consommer(`contrat:${nom}:${moi.id}`, limite, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Doucement. Réessaie dans un moment.");
    return travail(moi.id, moi.adminSite);
  });
  if (r.ok) refresh();
  return r;
}

export async function demanderContrat(): Promise<Resultat<null>> {
  return agir("demander", 30, async (moi) => {
    await service.demander(moi);
    return null;
  });
}

export async function accepterContrat(id: string): Promise<Resultat<null>> {
  const e = verifier(schemaId, id);
  if (!e.ok) return e;
  return agir("accepter", 30, async (moi) => {
    await service.accepter(moi, e.donnees);
    return null;
  });
}

export async function rendreContrat(id: string): Promise<Resultat<null>> {
  const e = verifier(schemaId, id);
  if (!e.ok) return e;
  return agir("rendre", 10, async (moi) => {
    await service.rendre(moi, e.donnees);
    return null;
  });
}

export async function envoyerPreuve(id: string, texte: string, fichierId: string | null): Promise<Resultat<null>> {
  const e = verifier(z.object({ id: schemaId, preuve: service.schemaPreuve }), { id, preuve: { texte, fichierId } });
  if (!e.ok) return { ...e, message: "Vérifie ta preuve." };
  return agir("preuve", 20, async (moi) => {
    await service.envoyerPreuve(moi, e.donnees.id, e.donnees.preuve);
    return null;
  });
}

export async function reconnaitreContrat(id: string, avoue: boolean): Promise<Resultat<null>> {
  const e = verifier(z.object({ id: schemaId, avoue: z.boolean() }), { id, avoue });
  if (!e.ok) return e;
  return agir("reconnaitre", 30, async (moi) => {
    await service.reconnaitre(moi, e.donnees.id, e.donnees.avoue);
    return null;
  });
}

export async function refuserContrat(id: string): Promise<Resultat<null>> {
  const e = verifier(schemaId, id);
  if (!e.ok) return e;
  return agir("refuser", 10, async (moi) => {
    await service.refuser(moi, e.donnees);
    return null;
  });
}

export async function voterContrat(id: string, valide: boolean): Promise<Resultat<null>> {
  const e = verifier(z.object({ id: schemaId, valide: z.boolean() }), { id, valide });
  if (!e.ok) return e;
  return agir("voter", 120, async (moi) => {
    await service.voter(moi, e.donnees.id, e.donnees.valide);
    return null;
  });
}

export async function ecrireMission(mission: NouvelleMission): Promise<Resultat<{ nbMissions: number }>> {
  const e = verifier(service.schemaMission, mission);
  if (!e.ok) return { ...e, message: "Vérifie la mission." };
  return agir("ecrire", 30, (moi) => service.ecrire(moi, e.donnees));
}

export async function retirerMission(id: string): Promise<Resultat<null>> {
  const e = verifier(schemaId, id);
  if (!e.ok) return e;
  return agir("retirer", 120, async (_moi, admin) => {
    if (!admin) throw new ErreurAcces("INTERDIT", "Réservé à l'administrateur.");
    await service.retirerMission(e.donnees);
    return null;
  });
}

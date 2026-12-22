import { z } from "zod";
import type { Resultat } from "@/lib/types";
import { enResultat, exigerSession } from "@/server/acces";
import * as passkeys from "@/server/auth/passkeys";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp, origineAcceptee } from "@/server/auth/requete";
import { ouvrirSession } from "@/server/auth/sessions";
import { modeSimulation } from "@/server/mode";
import { reprendreAppareil } from "@/server/progression/visiteur";
import { echec, ok } from "@/server/resultat";

/**
 * Les étapes des passkeys (voir `src/lib/types.ts`). JSON en entrée, Resultat en sortie.
 * Refusé si la requête ne vient pas de notre site (en-tête Origin).
 */
const ETAPES = ["inscription-options", "inscription", "connexion-options", "connexion", "ajout-options", "ajout"] as const;
type Etape = (typeof ETAPES)[number];

const schemaPseudo = z.object({ pseudo: z.string().trim().min(2).max(30), piege: z.string().max(200).optional() });
const schemaFin = z.object({
  defiId: z.string().max(40),
  reponse: z.object({ id: z.string().min(1).max(1024) }).passthrough(),
  nom: z.string().trim().max(40).optional(),
});

function repondre<T>(r: Resultat<T>): Response {
  const statut = r.ok ? 200 : r.erreur === "NON_CONNECTE" ? 401 : r.erreur === "TROP_DE_TENTATIVES" ? 429 : 400;
  return Response.json(r, { status: statut, headers: { "Cache-Control": "no-store" } });
}

async function traiter(etape: Etape, corps: unknown): Promise<Resultat<unknown>> {
  // Chaque début de cérémonie crée un défi en base : 30 par minute et par adresse au maximum.
  if (etape.endsWith("-options") && !consommer(`defi:${await adresseIp()}`, 30, 60_000)) {
    return echec("TROP_DE_TENTATIVES", "Trop d'essais. Réessaie dans une minute.");
  }
  if (etape === "inscription-options") {
    const e = schemaPseudo.safeParse(corps);
    if (!e.success) return echec("INVALIDE", "Pseudo invalide.", { pseudo: "De 2 à 30 caractères." });
    if (e.data.piege) return echec("INVALIDE", "Inscription refusée.");
    return passkeys.debutInscription(e.data.pseudo, await adresseIp());
  }
  if (etape === "connexion-options") return passkeys.debutConnexion();
  if (etape === "ajout-options") {
    const r = await enResultat(async () => passkeys.debutAjout((await exigerSession()).id));
    return r.ok ? r.donnees : r;
  }
  const e = schemaFin.safeParse(corps);
  if (!e.success) return echec("INVALIDE", "Réponse invalide.");
  const { defiId, nom } = e.data;
  const reponse = e.data.reponse as never;
  if (etape === "inscription" || etape === "connexion") {
    const r = etape === "inscription" ? await passkeys.finInscription(defiId, reponse, nom) : await passkeys.finConnexion(defiId, reponse);
    if (!r.ok) return r;
    if (etape === "inscription") await reprendreAppareil(r.donnees.compteId);
    await ouvrirSession(r.donnees.compteId);
    return ok(null);
  }
  const r = await enResultat(async () => passkeys.finAjout((await exigerSession()).id, defiId, reponse, nom));
  return r.ok ? r.donnees : r;
}

export async function POST(requete: Request, contexte: { params: Promise<{ etape: string }> }): Promise<Response> {
  const { etape } = await contexte.params;
  if (!ETAPES.includes(etape as Etape)) return new Response(null, { status: 404 });
  if (modeSimulation()) return repondre(echec("INTERDIT", "Passkeys indisponibles en simulation."));
  if (!origineAcceptee(requete.headers.get("origin"))) return repondre(echec("INTERDIT", "Requête refusée."));
  let corps: unknown = {};
  try {
    const texte = await requete.text();
    if (texte.length > 20_000) return repondre(echec("INVALIDE", "Requête trop grosse."));
    corps = texte ? JSON.parse(texte) : {};
  } catch {
    return repondre(echec("INVALIDE", "Requête invalide."));
  }
  return repondre(await traiter(etape as Etape, corps));
}

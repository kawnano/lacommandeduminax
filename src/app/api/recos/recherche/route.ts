import { VERBES } from "@/lib/recos";
import { ErreurAcces } from "@/server/acces";
import { consommer } from "@/server/auth/limiteur";
import { repondre } from "@/server/recos/lecture";
import { chercher } from "@/server/recos/service";

/** Chercher une œuvre à conseiller : `?q=<texte>`, et `&verbe=regarde|ecoute|lit|joue` pour dire ce qu'on fait en ce moment. */
export async function GET(requete: Request): Promise<Response> {
  const p = new URL(requete.url).searchParams;
  const verbe = VERBES.find((v) => v === p.get("verbe")) ?? null;
  return repondre(async (moi) => {
    if (!consommer(`recos:recherche:${moi.id}`, 60, 60_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Doucement. Réessaie dans un moment.");
    return chercher((p.get("q") ?? "").slice(0, 200), verbe);
  });
}

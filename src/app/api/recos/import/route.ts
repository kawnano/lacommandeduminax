import { avancement } from "@/server/recos/importer";
import { repondre } from "@/server/recos/lecture";

/** Où en est la copie d'une playlist : `?reco=<id>`. `null` si aucune copie n'est en cours. */
export async function GET(requete: Request): Promise<Response> {
  const reco = new URL(requete.url).searchParams.get("reco") ?? "";
  return repondre(async (moi) => avancement(reco, moi.id));
}

import { lireLien } from "@/lib/recos";
import { ErreurAcces } from "@/server/acces";
import { consommer } from "@/server/auth/limiteur";
import { repondre } from "@/server/recos/lecture";
import { apercuPlaylist } from "@/server/recos/service";

/** Le nom et la pochette d'une playlist, dès que son lien est collé : `?lien=<adresse>`. */
export async function GET(requete: Request): Promise<Response> {
  const lien = lireLien((new URL(requete.url).searchParams.get("lien") ?? "").slice(0, 600));
  return repondre(async (moi) => {
    if (!consommer(`recos:playlist:${moi.id}`, 30, 60_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Doucement. Réessaie dans un moment.");
    const { service, titre, nbTitres, image } = await apercuPlaylist(lien);
    return { service, titre, nbTitres, image };
  });
}

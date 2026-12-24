import { lire } from "@/server/recos/service";
import { repondre } from "@/server/recos/lecture";

/** Les recos suivantes du fil, en défilant : `?ids=<id>,<id>…` (12 au plus). */
export async function GET(requete: Request): Promise<Response> {
  const ids = (new URL(requete.url).searchParams.get("ids") ?? "").split(",").slice(0, 12);
  return repondre((moi) => lire(ids, moi.id));
}

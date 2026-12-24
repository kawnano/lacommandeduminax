import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ErreurAcces } from "@/server/acces";
import { configurationSite } from "@/server/auth/requete";
import { membreRecos } from "@/server/recos/lecture";
import { COOKIE_YOUTUBE, ErreurYoutube, connecter } from "@/server/recos/youtube";

/** Le retour de Google. Le cookie posé au départ prouve que c'est bien la même personne ; la page reprend ensuite la copie. */
export async function GET(requete: Request): Promise<Response> {
  const p = new URL(requete.url).searchParams;
  const boite = await cookies();
  const [etat, verificateur, reco] = (boite.get(COOKIE_YOUTUBE)?.value ?? "").split(".");
  boite.delete({ name: COOKIE_YOUTUBE, path: "/api/recos/youtube" });
  const page = new URL("/recos", configurationSite().origine);
  const code = p.get("code");
  if (etat && verificateur && code && p.get("state") === etat) {
    try {
      const moi = await membreRecos();
      if ((await connecter(moi.id, code, verificateur)) && reco) page.searchParams.set("importer", reco);
      else page.searchParams.set("youtube", "refuse");
    } catch (e) {
      if (!(e instanceof ErreurAcces) && !(e instanceof ErreurYoutube)) throw e;
      page.searchParams.set("youtube", "refuse");
    }
  } else page.searchParams.set("youtube", "refuse");
  return NextResponse.redirect(page);
}

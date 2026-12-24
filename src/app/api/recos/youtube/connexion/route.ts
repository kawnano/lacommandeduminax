import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ErreurAcces } from "@/server/acces";
import { configurationSite } from "@/server/auth/requete";
import { consommer } from "@/server/auth/limiteur";
import { membreRecos } from "@/server/recos/lecture";
import { COOKIE_YOUTUBE, adresseConnexion, importActif, nouvelEtat } from "@/server/recos/youtube";

/** Part vers l'écran d'accord de Google : `?reco=<id>`, la playlist à copier au retour. */
export async function GET(requete: Request): Promise<Response> {
  const { origine } = configurationSite();
  const recos = new URL("/recos", origine);
  try {
    const moi = await membreRecos();
    if (!importActif() || !consommer(`recos:youtube:${moi.id}`, 10, 3_600_000)) return NextResponse.redirect(recos);
  } catch (e) {
    if (e instanceof ErreurAcces) return NextResponse.redirect(recos);
    throw e;
  }
  const reco = new URL(requete.url).searchParams.get("reco") ?? "";
  const etat = nouvelEtat();
  const verificateur = nouvelEtat() + nouvelEtat();
  (await cookies()).set(COOKIE_YOUTUBE, `${etat}.${verificateur}.${/^[0-9a-f-]{36}$/.test(reco) ? reco : ""}`, {
    httpOnly: true,
    secure: origine.startsWith("https:"),
    sameSite: "lax",
    path: "/api/recos/youtube",
    maxAge: 600,
  });
  return NextResponse.redirect(adresseConnexion(etat, verificateur));
}

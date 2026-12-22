/* eslint-disable @next/next/no-img-element -- images du moteur d'image (next/og), pas de la page */
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { aUneTete, LONGUEUR_NOM, TEINTES_MOTS, type CarteDTO, type Places, type TierlistDTO } from "@/lib/tierlist";
import { lireRapide } from "@/lib/figurine-rapide";
import { portraitRapide } from "@/server/figurine-rapide";
import { imageAServir } from "@/server/catalogue/images";
import { texteSur } from "@/server/palmares/texte";

/**
 * L'image d'une tierlist à partager (Discord) : l'ardoise, ses lignes et ses cartes, 1080 px de large, PNG.
 * Même moteur que l'image du palmarès. Toutes les images viennent de notre serveur (public/ ou le relais du catalogue).
 */
const LARGEUR = 1080;
const CARTE = 118;
const ECART = 12;
const LETTRE = 150;
const PAR_LIGNE = Math.floor((LARGEUR - 2 * 48 - LETTRE - 24 + ECART) / (CARTE + ECART));
const COULEURS_LIGNES = ["#f5d67a", "#f2b9a6", "#bfe0c2", "#b8d1ea", "#a9b2af", "#e6d3f2"];
const S = { fond: "#243034", bois: "#5b4a36", craie: "#f3f1e7", douce: "#b7c0bd", trait: "rgba(243,241,231,0.18)" };

async function enPng(octets: Uint8Array | Buffer): Promise<string | null> {
  try {
    const png = await sharp(octets, { limitInputPixels: 40_000_000 })
      .resize({ width: CARTE * 2, height: CARTE * 2, fit: "cover" })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Le portrait d'un membre posé sur son rond d'ardoise claire, comme sur le site (rond centré, rayon 40 %). */
async function portraitSurRond(octets: Uint8Array): Promise<string | null> {
  const c = CARTE * 2;
  const rond = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${c}" height="${c}"><circle cx="${c * 0.5}" cy="${c * 0.5}" r="${c * 0.4}" fill="#3a4a51"/></svg>`);
  try {
    const tete = await sharp(octets).resize(c, c).png().toBuffer();
    const png = await sharp(rond).composite([{ input: tete }]).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

async function visuel(c: CarteDTO): Promise<string | null> {
  const rapide = aUneTete(c) ? lireRapide(c.figurine) : null;
  if (rapide) {
    const portrait = await portraitRapide(rapide, 256).catch(() => null);
    return portrait ? portraitSurRond(portrait) : null;
  }
  if (aUneTete(c) && c.figurine && /^[a-z]+$/.test(c.figurine)) {
    const brut = await readFile(path.join(process.cwd(), "public", "bande", "portraits", `${c.figurine}-256.webp`)).catch(() => null);
    return brut ? portraitSurRond(brut) : null;
  }
  if (c.genre === "oeuvre" && c.image) {
    const u = new URL(c.image, "http://x").searchParams.get("u");
    const image = await imageAServir(u).catch(() => null);
    return image ? enPng(image.octets) : null;
  }
  return null;
}

export async function imageTierlist(t: TierlistDTO, places: Places, signature: string | null, entetes: Record<string, string> = {}): Promise<ImageResponse> {
  const placees = t.cartes.filter((c) => places[c.id] !== undefined);
  const images = new Map(await Promise.all(placees.map(async (c) => [c.id, await visuel(c)] as const)));
  const rangs = t.lignes.map((l, n) => ({ l, n, cartes: placees.filter((c) => places[c.id] === n) }));
  const hauteurRang = (nb: number) => Math.max(1, Math.ceil(nb / PAR_LIGNE)) * (CARTE + ECART) + 28;
  const hauteur = 48 + 150 + rangs.reduce((s, r) => s + hauteurRang(r.cartes.length), 0) + 110;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: S.bois, padding: 14 }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: S.fond, color: S.craie, borderRadius: 18, padding: "34px 34px 24px" }}>
          <div style={{ display: "flex", fontSize: 54, lineHeight: 1.1, letterSpacing: -1.5, paddingLeft: 14, marginBottom: 28 }}>{texteSur(t.titre, 40)}</div>
          {rangs.map((r) => (
            <div key={r.n} style={{ display: "flex", alignItems: "center", minHeight: hauteurRang(r.cartes.length), borderTop: r.n ? `3px dashed ${S.trait}` : "3px solid transparent" }}>
              <div style={{ display: "flex", width: LETTRE, justifyContent: "center", fontSize: r.l.length > 2 ? 34 : 76, color: COULEURS_LIGNES[r.n % COULEURS_LIGNES.length], textAlign: "center" }}>
                {texteSur(r.l, 10)}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", flex: 1, paddingTop: 14, paddingBottom: 2 }}>
                {r.cartes.map((c) => {
                  const src = images.get(c.id);
                  const [fond, texte] = TEINTES_MOTS[c.teinte] ?? TEINTES_MOTS[0];
                  return (
                    <div key={c.id} style={{ position: "relative", display: "flex", width: CARTE, height: CARTE, marginRight: ECART, marginBottom: ECART }}>
                      {src ? (
                        <img alt="" src={src} width={CARTE} height={CARTE} style={{ borderRadius: aUneTete(c) ? 0 : 10, objectFit: aUneTete(c) ? "contain" : "cover" }} />
                      ) : (
                        <div style={{ display: "flex", width: CARTE, height: CARTE, borderRadius: 10, background: fond, color: texte, alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: c.titre.length <= 5 ? 40 : c.titre.length <= 9 ? 30 : c.titre.length <= 16 ? 24 : 19, fontWeight: 700, padding: 8, lineHeight: 1.05 }}>
                          {texteSur(c.titre, 28)}
                        </div>
                      )}
                      {src && c.genre === "personne" && (
                        <div style={{ position: "absolute", left: -12, right: -12, bottom: -8, display: "flex", justifyContent: "center" }}>
                          <div style={{ display: "flex", padding: "2px 9px 3px", borderRadius: 8, background: S.craie, color: S.fond, fontSize: c.titre.length <= 9 ? 19 : c.titre.length <= 14 ? 16 : 13, whiteSpace: "nowrap", lineHeight: 1.15 }}>{texteSur(c.titre, LONGUEUR_NOM)}</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: S.douce, marginTop: "auto", paddingLeft: 14 }}>
            <div>{texteSur(signature ?? "Tierlist", 40)}</div>
            <div>lacommandeduminax.com</div>
          </div>
        </div>
      </div>
    ),
    { width: LARGEUR, height: hauteur, headers: entetes },
  );
}

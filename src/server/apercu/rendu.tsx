import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { JeuSalon } from "@/lib/presence";
import type { EditionResumeDTO } from "@/lib/types";
import { aSonEnseigne } from "@/components/jungles/decors";
import { policesCartes } from "@/server/cartes/images";
import { dessiner } from "@/server/dessin";

/**
 * Les images d'aperçu des liens partagés (Discord, WhatsApp, iMessage…), 1200 × 630, faites par notre serveur.
 * `docs/design/partage/README.md`. Rien de privé : ni réponses, ni pseudos. Les images qui ne changent pas sont des fichiers (liens.ts).
 */
export const TAILLE = { width: 1200, height: 630 };
/** En JPEG : WhatsApp ignore les aperçus trop lourds (environ 600 Ko), le PNG du moteur d'image en fait souvent plus. */
export const TYPE = "image/jpeg";

/** Gardée dix minutes par les applis : l'image change rarement. */
const ENTETES = { "Cache-Control": "public, max-age=600, stale-while-revalidate=86400" };

const C = {
  action: "#c62a1b",
  jauneTexte: "#1d1708",
  scene: "#0c1238",
  ivoire: "#fff6e0",
  nuit: "#1c2f50",
};
const TITRE = "Bungee";
const ROMAINS = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

const images = new Map<string, Promise<string>>();
/** Une image de `src/server/apercu/images/`, en PNG pour le moteur d'image (il ne lit pas le WebP). Préparée une fois. */
function figurine(nom: "jungles" | "enseigne"): Promise<string> {
  if (!images.has(nom)) {
    const p = readFile(path.join(process.cwd(), "src/server/apercu/images", `${nom}.webp`))
      .then((brut) => sharp(brut).png().toBuffer())
      .then((png) => `data:image/png;base64,${png.toString("base64")}`);
    p.catch(() => images.delete(nom));
    images.set(nom, p);
  }
  return images.get(nom)!;
}

const lireJpeg = (chemin: string) => readFile(path.join(process.cwd(), chemin));

/** Les dernières images faites, une par contenu (`cle` : tout ce qui change dans l'image) : un lien collé plusieurs fois ne la redessine pas. */
const GARDEES = 30;
const faites = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();

async function reponse(cle: string, vue: React.ReactElement): Promise<Response> {
  let image = faites.get(cle);
  if (!image) {
    image = policesCartes()
      .then((fonts) => dessiner(vue, { ...TAILLE, fonts }))
      .then((png) => sharp(png).jpeg({ quality: 86, mozjpeg: true }).toBuffer())
      .then((jpeg) => new Uint8Array(jpeg));
    if (faites.size >= GARDEES) faites.delete(faites.keys().next().value!);
    faites.set(cle, image);
    image.catch(() => faites.delete(cle));
  }
  return new Response(await image, { headers: { "Content-Type": TYPE, ...ENTETES } });
}

function romain(numero: number): string {
  return numero >= 2 ? (ROMAINS[numero] ?? String(numero)) : "";
}

/**
 * L'image de The Jungles : la même grande soirée que sur le site (théâtre en 3D, neuf figurines, titre en ampoules),
 * l'année et le tampon de l'édition. Le titre et la coupe sont au milieu : ils restent lisibles quand l'aperçu est recadré en carré.
 */
export async function imageJungles(edition: EditionResumeDTO | null): Promise<Response> {
  const nom = edition?.nom ?? "The Jungles";
  const enseigne = aSonEnseigne(nom) ? await figurine("enseigne") : null;
  const numero = edition ? romain(edition.numero) : "";
  return reponse(
    `jungles ${JSON.stringify([nom, edition?.numero, edition?.annee])}`,
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: C.scene, color: C.ivoire, fontFamily: TITRE }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- moteur d'image, pas une page */}
      <img src={await figurine("jungles")} width={TAILLE.width} height={TAILLE.height} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
      {enseigne ? (
        // eslint-disable-next-line @next/next/no-img-element -- moteur d'image, pas une page
        <img src={enseigne} width={760} height={220} alt="" style={{ position: "absolute", left: 220, top: 20 }} />
      ) : (
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, display: "flex", justifyContent: "center", fontSize: 96, textShadow: "0 8px 12px rgba(4, 6, 30, .7)" }}>{nom.toUpperCase()}</div>
      )}
      {edition && (
        <div
          style={{
            position: "absolute",
            left: 744,
            top: 34,
            display: "flex",
            background: C.ivoire,
            color: C.jauneTexte,
            fontSize: 46,
            padding: "0 22px 4px",
            borderRadius: 999,
            transform: "rotate(6deg)",
            boxShadow: "0 6px 14px rgba(0, 0, 0, .5)",
          }}
        >
          {String(edition.annee)}
        </div>
      )}
      {numero && (
        <div
          style={{
            position: "absolute",
            left: 954,
            top: 184,
            width: 84,
            height: 84,
            borderRadius: 42,
            background: C.action,
            border: "5px solid #ffd98a",
            fontSize: 36,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: "rotate(10deg)",
          }}
        >
          {numero}
        </div>
      )}
    </div>,
  );
}

/** L'image d'une invitation à une partie : le jeu, et le code en grand dans la place laissée en bas à gauche. Sans code : l'affiche du jeu, sans rien d'autre (le PO, 30/12). */
export async function imagePartie(jeu: JeuSalon, code: string | null): Promise<Response> {
  if (!code) return new Response(new Uint8Array(await lireJpeg(`public/partage/liens/${jeu}.jpg`)), { headers: { "Content-Type": TYPE, ...ENTETES } });
  const fond = `data:image/jpeg;base64,${(await lireJpeg(`src/server/apercu/images/${jeu}-code.jpg`)).toString("base64")}`;
  // Le fond de La balance est clair : cases foncées.
  const clair = jeu === "balance";
  return reponse(
    `partie ${jeu} ${code}`,
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: TITRE }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- moteur d'image, pas une page */}
      <img src={fond} width={TAILLE.width} height={TAILLE.height} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ position: "absolute", left: 64, bottom: 56, display: "flex" }}>
        {code.split("").map((l, i) => (
          <div
            key={i}
            style={{
              width: 84,
              height: 104,
              marginRight: 12,
              borderRadius: 16,
              background: clair ? C.nuit : C.ivoire,
              color: clair ? C.ivoire : C.jauneTexte,
              fontSize: 62,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {l}
          </div>
        ))}
      </div>
    </div>,
  );
}

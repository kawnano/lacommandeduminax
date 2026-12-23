import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { EditionResumeDTO, Phase } from "@/lib/types";
import { policesCartes } from "@/server/cartes/images";
import { dessiner } from "@/server/dessin";

/**
 * Les images d'aperçu des liens partagés (Discord, WhatsApp, iMessage…), 1200 × 630, faites par notre serveur.
 * Maquette du 18/12 : `docs/design/partage/README.md`. Rien de privé : ni réponses, ni pseudos, seulement l'étape des Jungles.
 * Les figurines sont des images fixes de `src/server/apercu/images/` (ombre comprise), recadrées depuis le design system.
 */
export const TAILLE = { width: 1200, height: 630 };
/** En JPEG : WhatsApp ignore les aperçus trop lourds (environ 600 Ko), le PNG du moteur d'image en fait souvent plus. */
export const TYPE = "image/jpeg";

/** Gardée dix minutes par les applis : l'étape des Jungles change rarement. */
const ENTETES = { "Cache-Control": "public, max-age=600, stale-while-revalidate=86400" };

const C = {
  fond: "#e4e8ea",
  surface: "#f6f8f8",
  creux: "#d3dadd",
  texte: "#16191b",
  doux: "#525c61",
  action: "#c62a1b",
  jaune: "#f1d68c",
  jauneSurface: "#fcf3d8",
  jauneTexte: "#1d1708",
  jauneDoux: "#594817",
  jauneTrait: "#8d7430",
  nuit: "#1f2528",
  nuitTexte: "#edf0f0",
  nuitDoux: "#a5afb3",
};
const TITRE = "Bungee";
const POLICE = "Geologica";
const ROMAINS = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

const images = new Map<string, Promise<string>>();
/** Une figurine de `src/server/apercu/images/`, en PNG pour le moteur d'image (il ne lit pas le WebP). Préparée une fois. */
function figurine(nom: "alignement" | "gobelin" | "chat"): Promise<string> {
  if (!images.has(nom)) {
    const p = readFile(path.join(process.cwd(), "src/server/apercu/images", `${nom}.webp`))
      .then((brut) => sharp(brut).png().toBuffer())
      .then((png) => `data:image/png;base64,${png.toString("base64")}`);
    p.catch(() => images.delete(nom));
    images.set(nom, p);
  }
  return images.get(nom)!;
}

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

/** Le petit tampon rouge de l'image du site : ce qui se passe en ce moment aux Jungles. */
export function tamponEdition(e: EditionResumeDTO | null): string | null {
  if (!e) return null;
  const nom = [e.nom, romain(e.numero)].filter(Boolean).join(" ");
  const etapes: Record<Phase, string> = {
    preparation: "arrive bientôt",
    propositions: "c'est ouvert",
    nominations: "les nommés",
    vote: "on vote",
    ceremonie: "la cérémonie",
    publiee: "les gagnants",
  };
  return `${nom} · ${etapes[e.phase]}`;
}

/** L'image de tout le site : le nom en grand, les neuf figurines sur le comptoir, le tampon de l'étape des Jungles. */
export async function imageSite(edition: EditionResumeDTO | null): Promise<Response> {
  const [alignement, tampon] = [await figurine("alignement"), tamponEdition(edition)];
  return reponse(
    `site ${tampon ?? ""}`,
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: C.fond, color: C.texte, fontFamily: POLICE }}>
      <div style={{ position: "absolute", left: 64, top: 52, display: "flex", flexDirection: "column", fontFamily: TITRE, fontSize: 84, lineHeight: 0.92 }}>
        <div>LA COMMANDE</div>
        <div>DU MINAX</div>
      </div>
      <div style={{ position: "absolute", left: 68, top: 238, fontSize: 30, color: C.doux }}>The Jungles, tierlists et jeux entre nous</div>
      {tampon && (
        <div
          style={{
            position: "absolute",
            right: 56,
            top: 60,
            display: "flex",
            background: C.action,
            color: "#ffffff",
            fontWeight: 600,
            fontSize: 26,
            padding: "14px 26px",
            borderRadius: 999,
            transform: "rotate(4deg)",
          }}
        >
          {tampon}
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 70, background: C.creux, borderTop: `4px solid ${C.surface}` }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- moteur d'image, pas une page */}
      <img src={alignement} width={1061} height={312} alt="" style={{ position: "absolute", left: 76, bottom: 30 }} />
    </div>,
  );
}

/** L'image de The Jungles : l'affiche jaune, le tampon de l'édition, les trois temps, le gobelin. */
export async function imageJungles(edition: EditionResumeDTO | null): Promise<Response> {
  const gobelin = await figurine("gobelin");
  const nom = (edition?.nom ?? "The Jungles").toUpperCase().split(" ");
  const dernier = nom.pop() ?? "";
  const numero = edition ? romain(edition.numero) : "";
  const phase: Phase = edition?.phase ?? "preparation";
  const ici = { preparation: -1, propositions: 0, nominations: 0, vote: 1, ceremonie: 2, publiee: 3 }[phase];
  return reponse(
    `jungles ${JSON.stringify([edition?.nom, edition?.numero, edition?.annee, edition?.phase])}`,
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        backgroundImage: `radial-gradient(circle at 78% 45%, #fff8de 0%, ${C.jaune} 55%)`,
        color: C.jauneTexte,
        fontFamily: POLICE,
      }}
    >
      <div style={{ position: "absolute", left: 72, top: 70, display: "flex", flexDirection: "column", fontFamily: TITRE, fontSize: 132, lineHeight: 0.9 }}>
        {nom.length > 0 && <div>{nom.join(" ")}</div>}
        <div style={{ display: "flex" }}>{dernier}</div>
      </div>
      {numero && (
        <div
          style={{
            position: "absolute",
            left: 668,
            top: 138,
            width: 84,
            height: 84,
            borderRadius: 42,
            background: C.jauneTexte,
            color: C.jaune,
            fontFamily: TITRE,
            fontSize: 38,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: "rotate(-14deg)",
          }}
        >
          {numero}
        </div>
      )}
      {edition && (
        <div
          style={{
            position: "absolute",
            left: 72,
            top: 330,
            display: "flex",
            background: C.jauneTexte,
            color: C.jaune,
            fontFamily: TITRE,
            fontSize: 64,
            padding: "2px 34px 6px",
            borderRadius: 999,
            transform: "rotate(-3deg)",
          }}
        >
          {String(edition.annee)}
        </div>
      )}
      <div style={{ position: "absolute", left: 72, bottom: 70, display: "flex", fontSize: 32, fontWeight: 600 }}>
        {["Proposer", "Voter", "Cérémonie"].map((t, i) => {
          const enCours = i === ici;
          const fait = i < ici;
          return (
            <div key={t} style={{ display: "flex", alignItems: "center", marginRight: 34, color: enCours ? C.jauneTexte : C.jauneDoux }}>
              <div
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  marginRight: 12,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 26,
                  border: `3px solid ${enCours || fait ? C.jauneTexte : C.jauneTrait}`,
                  background: enCours ? C.jauneTexte : "transparent",
                  color: enCours ? C.jaune : C.jauneDoux,
                }}
              >
                {String(i + 1)}
              </div>
              {t}
            </div>
          );
        })}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- moteur d'image, pas une page */}
      <img src={gobelin} width={460} height={541} alt="" style={{ position: "absolute", right: 30, bottom: -40 }} />
      <div style={{ position: "absolute", right: 150, top: 44, display: "flex", background: C.jauneSurface, fontSize: 30, fontWeight: 600, padding: "14px 26px", borderRadius: 999 }}>
        Est-ce que t&apos;as une tour ?
      </div>
    </div>,
  );
}

/** L'image d'une invitation à une partie : le jeu, « Rejoins ma partie », le code en grand. */
export async function imagePartie(jeu: "La balance" | "La file", code: string | null): Promise<Response> {
  const chat = await figurine("chat");
  return reponse(
    `partie ${jeu} ${code ?? ""}`,
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: C.nuit, color: C.nuitTexte, fontFamily: POLICE }}>
      <div style={{ position: "absolute", left: 72, top: 70, fontFamily: TITRE, fontSize: 40, color: C.jaune }}>{jeu.toUpperCase()}</div>
      <div style={{ position: "absolute", left: 72, top: 130, display: "flex", flexDirection: "column", fontFamily: TITRE, fontSize: 96, lineHeight: 0.95 }}>
        <div>REJOINS</div>
        <div>MA PARTIE</div>
      </div>
      {code && (
        <div style={{ position: "absolute", left: 72, top: 370, display: "flex" }}>
          {code.split("").map((l, i) => (
            <div
              key={i}
              style={{
                width: 96,
                height: 120,
                marginRight: 14,
                borderRadius: 16,
                background: C.surface,
                color: C.texte,
                fontFamily: TITRE,
                fontSize: 72,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {l}
            </div>
          ))}
        </div>
      )}
      <div style={{ position: "absolute", left: 76, bottom: 56, fontSize: 28, color: C.nuitDoux }}>Sans compte, en un toucher</div>
      {jeu === "La balance" && (
      <svg width={420} height={252} viewBox="0 0 200 120" style={{ position: "absolute", right: 60, top: 80 }}>
        <path d="M20 105 A80 80 0 0 1 180 105" fill={C.creux} stroke={C.surface} strokeWidth={10} strokeLinecap="round" />
        <path d="M100 105 L150 38 L162 52 Z" fill={C.jaune} />
        <line x1={100} y1={105} x2={150} y2={40} stroke={C.texte} strokeWidth={7} strokeLinecap="round" />
        <circle cx={100} cy={105} r={9} fill={C.texte} />
      </svg>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- moteur d'image, pas une page */}
      <img src={chat} width={340} height={434} alt="" style={{ position: "absolute", right: 280, bottom: -34 }} />
    </div>,
  );
}

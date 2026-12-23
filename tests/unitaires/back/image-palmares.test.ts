/** Image du palmarès (B8) : rendue par notre serveur, sans aucune requête vers l'extérieur. */
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PalmaresDTO, QuestionDTO } from "@/lib/types";
import { HAUTEUR, imagePalmares, LARGEUR, lignesPalmares } from "@/server/palmares/image";
import { texteSur } from "@/server/palmares/texte";

vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), connection: async () => undefined }));

const question = (code: string, titre: string, type: QuestionDTO["type"] = "categorie"): QuestionDTO =>
  ({ id: code, code, titre, type, aide: null, source: "tout", etape: "propositions", maxChoix: 3, maxVote: 3, options: null, secrete: true, lAnDernier: null }) as unknown as QuestionDTO;
const oeuvre = (cle: string, titre: string) =>
  ({ genre: "oeuvre", cle, oeuvre: { cle, type: "film", titre, sousTitre: null, annee: 2026, affiche: null, url: null, aUnExtrait: false } }) as never;

const palmares: PalmaresDTO = {
  edition: { id: "e", nom: "The Jungles", numero: 2, annee: 2026, origine: "site", phase: "publiee", calendrier: { dates: {}, lienCeremonie: null } },
  predictionsPrecedentes: null,
  resultats: [
    { question: question("note", "Ton année en note", "note"), nbReponses: 3, moyenne: 7 },
    {
      question: question("f-top", "Film de l'année"),
      nbReponses: 4,
      classement: [
        { candidat: oeuvre("a", "Le Film 🎬 部"), points: 9, premiers: 2, rang: 1 },
        { candidat: oeuvre("b", "Ex Æquo"), points: 9, premiers: 2, rang: 1 },
        { candidat: oeuvre("c", "Troisième"), points: 2, premiers: 0, rang: 3 },
      ],
    },
    { question: question("j-top", "Jeu de l'année 2025"), nbReponses: 0, totaux: [{ libelle: "Jeu archivé", nb: 0 }] },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe("image du palmarès", () => {
  it("une ligne par catégorie : ex æquo réunis, archive sans points", () => {
    expect(lignesPalmares(palmares)).toEqual([
      { categorie: "Film de l'année", gagnants: "Le Film 🎬 部 / Ex Æquo", points: 9 },
      { categorie: "Jeu de l'année 2025", gagnants: "Jeu archivé", points: null },
    ]);
  });

  it("ne garde que les caractères de la police embarquée, et coupe les textes trop longs", () => {
    expect(texteSur("Le Film 🎬 部 – Œuvre « été »")).toBe("Le Film – Œuvre « été »");
    expect(texteSur("a".repeat(80), 10)).toBe("aaaaaaaaa…");
    expect(texteSur("👍")).toBe("");
  });

  it("rend un PNG 1080 × 1920 sans aucune requête vers l'extérieur", async () => {
    // Le moteur charge son module WebAssembly depuis une adresse « data: » (en mémoire) : seule exception permise.
    const vraiFetch = globalThis.fetch;
    const requetes: string[] = [];
    vi.stubGlobal("fetch", async (url: unknown, ...reste: unknown[]) => {
      const adresse = url instanceof Request ? url.url : String(url);
      if (adresse.startsWith("data:")) return vraiFetch(url as string, ...(reste as [RequestInit?]));
      requetes.push(adresse);
      throw new Error("Aucune requête vers l'extérieur.");
    });
    const reponse = await imagePalmares(palmares, { "Cache-Control": "private, no-cache" });
    const png = Buffer.from(await reponse.arrayBuffer());
    expect(requetes).toEqual([]);
    expect(reponse.headers.get("content-type")).toBe("image/png");
    expect(reponse.headers.get("cache-control")).toBe("private, no-cache");
    const meta = await sharp(png).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["png", LARGEUR, HAUTEUR]);
  });

  it("route : l'archive 2025 en simulation, et refus avant la cérémonie", async () => {
    const { GET } = await import("@/app/api/editions/[id]/palmares/image/route");
    const simulation = await import("@/server/simulation/moteur");
    simulation.reinitialiser();
    const archive = await GET(new Request("http://localhost/api"), { params: Promise.resolve({ id: simulation.ID_ARCHIVE }) });
    expect(archive.status).toBe(200);
    expect(archive.headers.get("content-disposition")).toContain("the-jungles-2025.png");
    expect((await sharp(Buffer.from(await archive.arrayBuffer())).metadata()).height).toBe(HAUTEUR);
    const enCours = await GET(new Request("http://localhost/api"), { params: Promise.resolve({ id: simulation.ID_EDITION }) });
    expect(enCours.status).toBe(403);
    simulation.allerALaPhase("publiee");
    const publiee = await GET(new Request("http://localhost/api"), { params: Promise.resolve({ id: simulation.ID_EDITION }) });
    expect(publiee.status).toBe(200);
    simulation.reinitialiser();
  });
});

import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { EditionResumeDTO } from "@/lib/types";
import { codeQr } from "@/components/partage/qr";
import { imageJungles, imagePartie, imageSite, tamponEdition, TAILLE } from "@/server/apercu/rendu";

const edition: EditionResumeDTO = {
  id: "e",
  nom: "The Jungles",
  numero: 2,
  annee: 2026,
  origine: "site",
  phase: "propositions",
  calendrier: { dates: {}, lienCeremonie: null },
};

describe("aperçu des liens partagés", () => {
  it("le tampon dit l'étape des Jungles, sans rien de privé", () => {
    expect(tamponEdition(edition)).toBe("The Jungles II · c'est ouvert");
    expect(tamponEdition({ ...edition, phase: "vote" })).toBe("The Jungles II · on vote");
    expect(tamponEdition({ ...edition, numero: 1, phase: "publiee" })).toBe("The Jungles · les gagnants");
    expect(tamponEdition(null)).toBeNull();
  });

  it("les trois images font 1200 × 630, en JPEG léger pour WhatsApp", { timeout: 60_000 }, async () => {
    for (const r of [await imageSite(edition), await imageSite(null), await imageJungles(edition), await imagePartie("La balance", "KQXB"), await imagePartie("La file", null)]) {
      expect(r.headers.get("Content-Type")).toBe("image/jpeg");
      const octets = Buffer.from(await r.arrayBuffer());
      const m = await sharp(octets).metadata();
      expect([m.format, m.width, m.height]).toEqual(["jpeg", TAILLE.width, TAILLE.height]);
      expect(octets.length).toBeLessThan(300_000);
    }
  });

  it("la même image n'est dessinée qu'une fois ; une autre étape en donne une autre", { timeout: 60_000 }, async () => {
    const lire = async (r: Promise<Response>) => Buffer.from(await (await r).arrayBuffer());
    const premiere = await lire(imageSite({ ...edition, phase: "vote" }));
    const debut = performance.now();
    for (let i = 0; i < 20; i++) expect((await lire(imageSite({ ...edition, phase: "vote" }))).equals(premiere)).toBe(true);
    expect(performance.now() - debut).toBeLessThan(500);
    expect((await lire(imageSite({ ...edition, phase: "ceremonie" }))).equals(premiere)).toBe(false);
  });

  it("le code à scanner est un SVG fait sur place", () => {
    const svg = codeQr("https://lacommandeduminax.com");
    expect(svg.startsWith("<svg ")).toBe(true);
    expect(svg).toContain('aria-label="Code à scanner vers le site"');
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  });
});

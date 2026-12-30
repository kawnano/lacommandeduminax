import { readdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { EditionResumeDTO } from "@/lib/types";
import { codeQr } from "@/components/partage/qr";
import { imageLien, type Lien } from "@/server/apercu/liens";
import { imageJungles, imagePartie, TAILLE } from "@/server/apercu/rendu";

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
  it("les images de The Jungles et des invitations font 1200 × 630, en JPEG léger pour WhatsApp", { timeout: 60_000 }, async () => {
    const parties = (["balance", "file", "nain", "etage", "lucarne", "poids", "bal"] as const).map((j) => () => imagePartie(j, "KQXB"));
    for (const faire of [() => imageJungles(edition), () => imageJungles(null), () => imagePartie("balance", null), ...parties]) {
      const r = await faire();
      expect(r.headers.get("Content-Type")).toBe("image/jpeg");
      const octets = Buffer.from(await r.arrayBuffer());
      const m = await sharp(octets).metadata();
      expect([m.format, m.width, m.height]).toEqual(["jpeg", TAILLE.width, TAILLE.height]);
      expect(octets.length).toBeLessThan(300_000);
    }
  });

  it("l'image de chaque jeu et de chaque grande page existe, au même format", async () => {
    const noms: Lien[] = ["site", "jeux", "recos", "bal", "balance", "contrat", "course", "etage", "file", "lucarne", "nain", "neuf", "plus", "poids", "tierlist", "tour"];
    expect(readdirSync("public/partage/liens").sort()).toEqual(noms.map((n) => `${n}.jpg`).sort());
    for (const nom of noms) {
      const octets = readFileSync(`public${imageLien(nom).split("?")[0]}`);
      const m = await sharp(octets).metadata();
      expect([m.format, m.width, m.height], nom).toEqual(["jpeg", TAILLE.width, TAILLE.height]);
      expect(octets.length, nom).toBeLessThan(300_000);
    }
  });

  it("la même image n'est dessinée qu'une fois ; un autre code en donne une autre", { timeout: 60_000 }, async () => {
    const lire = async (r: Promise<Response>) => Buffer.from(await (await r).arrayBuffer());
    const premiere = await lire(imagePartie("file", "ABCD"));
    const debut = performance.now();
    for (let i = 0; i < 20; i++) expect((await lire(imagePartie("file", "ABCD"))).equals(premiere)).toBe(true);
    expect(performance.now() - debut).toBeLessThan(500);
    expect((await lire(imagePartie("file", "ABCE"))).equals(premiere)).toBe(false);
  });

  it("le code à scanner est un SVG fait sur place", () => {
    const svg = codeQr("https://lacommandeduminax.com");
    expect(svg.startsWith("<svg ")).toBe(true);
    expect(svg).toContain('aria-label="Code à scanner vers le site"');
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  });
});

/** Figurines : surnoms affichés, prénoms lus hors du dépôt (variable BANDE_PRENOMS) seulement pour reconnaître un pseudo. */
import { describe, expect, it } from "vitest";
import { avecSurnoms, figurineActuelle, figurineDuNom, lirePrenoms, nomsFigurines, surnomDansPhrase, surnomDe } from "@/lib/bande";

// Prénoms inventés pour le test.
const p = lirePrenoms("nain=Bastien; gobelin=Élio ; randonneur=Octave/Tavo ; inconnu=Personne; ours=");

describe("prénoms de la bande", () => {
  it("lit la variable, ignore les rôles inconnus et les vides", () => {
    expect(p).toEqual({ nain: ["Bastien"], gobelin: ["Élio"], randonneur: ["Octave", "Tavo"] });
    expect(lirePrenoms(undefined)).toEqual({});
  });

  it("affiche le surnom, jamais le prénom, sinon le nom du rôle", () => {
    expect(surnomDe("gobelin")).toBe("Le Roi gobelin");
    expect(surnomDe("pirate")).toBe("Pirate");
    expect(nomsFigurines().parrain).toBe("Le Parrain");
    expect(Object.values(nomsFigurines())).not.toContain("Élio");
  });

  it("place le surnom dans une phrase", () => {
    expect(surnomDansPhrase("nain")).toBe("le Nain");
    expect(surnomDansPhrase("nain", { debut: true })).toBe("Le Nain");
    expect(surnomDansPhrase("nain", { de: "de " })).toBe("du Nain");
    expect(surnomDansPhrase("ours", { de: "de " })).toBe("de l'Ours");
    expect(surnomDansPhrase("ours", { de: "De " })).toBe("De l'Ours");
    expect(surnomDansPhrase("pirate", { de: "de " })).toBe("de Pirate");
  });

  it("reconnaît un pseudo par son prénom, un surnom ou le rôle", () => {
    expect(figurineDuNom(p, "elio")).toBe("gobelin");
    expect(figurineDuNom(p, "Tavo B.")).toBe("randonneur");
    expect(figurineDuNom(p, "Gorille")).toBe("gorille");
    expect(figurineDuNom(p, "Zoé")).toBeNull();
    expect(figurineDuNom({}, "Bastien")).toBeNull();
  });

  it("garde les figurines enregistrées avant le renommage (prénom en minuscules)", () => {
    expect(figurineActuelle(p, "bastien")).toBe("nain");
    expect(figurineActuelle(p, "chat")).toBe("chat");
    expect(figurineActuelle(p, "zoe")).toBeNull();
    expect(figurineActuelle(p, null)).toBeNull();
  });

  it("remplace les rôles dans les textes de l'archive par les surnoms", () => {
    expect(avecSurnoms("Le mariage de {gobelin}")).toBe("Le mariage du Roi gobelin");
    expect(avecSurnoms("Le mariage de {ours}")).toBe("Le mariage de l'Ours");
    expect(avecSurnoms("{nain} a raison")).toBe("Le Nain a raison");
    expect(avecSurnoms("Rien {inconnu}")).toBe("Rien {inconnu}");
  });
});

describe("figurines entières en 3D", () => {
  it("chaque figurine qu'on peut prendre a son modèle entier (vitrine du profil, accueil)", async () => {
    const fs = await import("node:fs");
    const { A_CHOISIR } = await import("@/lib/figurines");
    for (const id of A_CHOISIR) expect(fs.existsSync(`public/bande/corps/${id}.corps`), id).toBe(true);
  });
});

describe("figurines spéciales", () => {
  it("se prennent comme les autres, avec leur surnom, sans être un membre", async () => {
    const { A_CHOISIR, FIGURINES, SPECIALES, estFigurine, figurineDuCompte } = await import("@/lib/figurines");
    expect(SPECIALES).toContain("fee");
    expect(FIGURINES).not.toContain("fee");
    expect(A_CHOISIR.at(-1)).toBe(SPECIALES.at(-1));
    for (const id of SPECIALES) {
      expect(estFigurine(id)).toBe(true);
      expect(figurineDuCompte(p, id, "Bastien")).toBe(id);
      expect(figurineActuelle(p, id)).toBe(id);
      expect(surnomDe(id)).not.toBe(id.charAt(0).toUpperCase() + id.slice(1));
      expect(nomsFigurines()[id]).toBe(surnomDe(id));
    }
    expect(surnomDe("fee")).toBe("La Fée");
  });

  it("ont toutes leurs images : portraits, tête, image entière, tour et versions de Noël", async () => {
    const fs = await import("node:fs");
    const { SPECIALES } = await import("@/lib/figurines");
    for (const id of SPECIALES) {
      const fichiers = [
        ...[128, 256, 512].flatMap((t) => [`portraits/${id}-${t}.webp`, `portraits/${id}-noel-${t}.webp`]),
        `corps/${id}-noel.corps`,
        `tetes/${id}.webp`,
        `figurines/${id}.webp`,
        `entiere/${id}.webp`,
        `tours/${id}.webp`,
      ];
      for (const f of fichiers) expect(fs.existsSync(`public/bande/${f}`), f).toBe(true);
    }
  });
});

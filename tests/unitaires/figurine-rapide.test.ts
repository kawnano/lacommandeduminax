import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/figurines/rapide/[fichier]/route";
import { COUPES, idRapide, lireRapide, type Rapide, rapideAuHasard, RAPIDE_DEPART } from "@/lib/figurine-rapide";
import { portraitFigurine } from "@/lib/figurines";
import { PEAUX, POILS } from "@/lib/pots";
import { estFigurinePersonne } from "@/lib/tierlist";
import { portraitRapide } from "@/server/figurine-rapide";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

// La figurine rapide des Tierlists : tout tient dans son id, et le serveur dessine son portrait.

const demander = (fichier: string) => GET(new Request("http://x/"), { params: Promise.resolve({ fichier }) });
/** La couleur moyenne d'un carré du portrait de 128 px. */
async function couleurEn(r: Rapide, x: number, y: number) {
  const { data } = await sharp(await portraitRapide(r, 128)).ensureAlpha().extract({ left: x, top: y, width: 6, height: 6 }).raw().toBuffer({ resolveWithObject: true });
  return [0, 1, 2, 3].map((k) => data.filter((_, i) => i % 4 === k).reduce((s, v) => s + v, 0) / 36);
}

describe("figurine rapide : son id", () => {
  it("se lit comme il s'écrit", () => {
    const r: Rapide = { peau: 7, coupe: 6, couleur: 4, poil: 2, lunettes: true, cils: true };
    expect(idRapide(r)).toBe("rapide.76423");
    expect(lireRapide("rapide.76423")).toEqual(r);
    for (let i = 0; i < 200; i++) {
      const h = rapideAuHasard();
      expect(lireRapide(idRapide(h))).toEqual(h);
    }
  });

  it("refuse tout ce qui sort des listes", () => {
    for (const id of [null, "", "base", "rapide.", "rapide.2110", "rapide.211000", "rapide.91100", "rapide.29100", "rapide.21900", "rapide.21130", "rapide.21104", "rapide.../../x", "perso.x.00000000"]) expect(lireRapide(id), String(id)).toBeNull();
    expect(estFigurinePersonne("rapide.21100")).toBe(true);
    expect(estFigurinePersonne("rapide.21109")).toBe(false);
  });

  // Une figurine déjà enregistrée ne doit jamais changer de tête : les listes ne font que s'allonger, par la fin.
  it("garde le sens des chiffres déjà enregistrés", () => {
    expect(COUPES.map((c) => c.id).slice(0, 8)).toEqual(["aucun", "courts", "boucles", "longs", "carre", "queue", "couettes", "frange"]);
    expect(PEAUX.map((p) => p.id).slice(0, 8)).toEqual(["tres-claire", "claire", "mate", "halee", "brune", "foncee", "tres-foncee", "ebene"]);
    expect(POILS.map((p) => p.id).slice(0, 9)).toEqual(["noir", "brun", "chatain", "blond", "roux", "gris", "blanc", "rose", "bleu"]);
  });
});

describe("figurine rapide : son portrait", () => {
  it("chaque coupe et chaque ajout se dessinent, détourés", async () => {
    for (let coupe = 0; coupe < COUPES.length; coupe++) {
      const r: Rapide = { ...RAPIDE_DEPART, coupe, poil: (coupe % 3) as Rapide["poil"], lunettes: coupe % 2 === 0, cils: coupe > 3 };
      const image = sharp(await portraitRapide(r, 128));
      expect(await image.metadata()).toMatchObject({ format: "webp", width: 128, height: 128, hasAlpha: true });
      expect((await couleurEn(r, 0, 0))[3]).toBe(0);
      expect((await couleurEn(r, 61, 61))[3]).toBe(255);
    }
  });

  it("prend la peau et la couleur de cheveux choisies", async () => {
    const clair = { ...RAPIDE_DEPART, peau: 0 };
    const fonce = { ...RAPIDE_DEPART, peau: 7 };
    const [a, b] = [await couleurEn(clair, 48, 92), await couleurEn(fonce, 48, 92)];
    expect(a[0]).toBeGreaterThan(b[0] + 80);
    const [noir, blanc] = [await couleurEn({ ...clair, couleur: 0 }, 60, 34), await couleurEn({ ...clair, couleur: 6 }, 60, 34)];
    expect(blanc[1]).toBeGreaterThan(noir[1] + 80);
  });

  it("se demande par son adresse, et rien d'autre", async () => {
    expect(portraitFigurine("rapide.21100", 256)).toMatch(/^\/api\/figurines\/rapide\/21100-256\.webp/);
    const r = await demander("21100-256.webp");
    expect(r.status).toBe(200);
    expect(r.headers.get("Content-Type")).toBe("image/webp");
    expect(r.headers.get("Cache-Control")).toContain("immutable");
    for (const f of ["99999-256.webp", "21100-1024.webp", "21100-256.png", "..%2f-256.webp"]) expect((await demander(f)).status, f).toBe(404);
  });

  it("en demander trop de nouveaux d'un coup attend un peu ; ceux déjà dessinés restent servis", async () => {
    const { consommer } = await import("@/server/auth/limiteur");
    expect((await demander("21103-128.webp")).status).toBe(200);
    while (consommer("portrait:inconnue", 240, 60_000));
    expect((await demander("21200-128.webp")).status).toBe(429);
    expect((await demander("21103-128.webp")).status).toBe(200);
  });
});

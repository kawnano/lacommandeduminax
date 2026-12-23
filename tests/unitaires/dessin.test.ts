import { describe, expect, it } from "vitest";
import { ErreurAcces } from "@/server/acces";
import { aSonTour } from "@/server/dessin";

describe("les images se dessinent une à la fois", () => {
  it("dans l'ordre, jamais deux ensemble, et un échec ne bloque pas la suite", async () => {
    let enCours = 0;
    const ordre: number[] = [];
    const un = (n: number) =>
      aSonTour(
        async () => {
          expect(++enCours).toBe(1);
          await new Promise((r) => setTimeout(r, 2));
          enCours--;
          ordre.push(n);
          if (n === 1) throw new Error("raté");
          return n;
        },
        { repit: 0 },
      );
    const r = await Promise.allSettled([un(0), un(1), un(2)]);
    expect(r.map((x) => x.status)).toEqual(["fulfilled", "rejected", "fulfilled"]);
    expect(ordre).toEqual([0, 1, 2]);
  });

  it("au-delà de la file, la demande est refusée tout de suite, puis de nouveau acceptée", async () => {
    let finir = () => {};
    const attendre = new Promise<void>((r) => (finir = r));
    const longue = aSonTour(() => attendre, { repit: 0, attente: 2 });
    const suivante = aSonTour(async () => 1, { repit: 0, attente: 2 });
    await expect(aSonTour(async () => 2, { repit: 0, attente: 2 })).rejects.toBeInstanceOf(ErreurAcces);
    finir();
    await Promise.all([longue, suivante]);
    await expect(aSonTour(async () => 3, { repit: 0, attente: 2 })).resolves.toBe(3);
  });
});

/** Neuf amis sur le même wifi n'ont qu'une adresse : les gestes de tous passent, au rythme des écrans ; un déluge, non. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { viderLimiteur } from "@/server/auth/limiteur";
import * as file from "@/server/salons/file/service";
import * as balance from "@/server/salons/service";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }));

const refuses = async (nombre: number, envoyer: () => Promise<{ ok: boolean; erreur?: string }>) => {
  let n = 0;
  for (let i = 0; i < nombre; i++) if ((await envoyer()).erreur === "TROP_DE_TENTATIVES") n++;
  return n;
};

describe("les limites d'un salon, par adresse et par minute", () => {
  beforeEach(viderLimiteur);

  it("La balance : huit têtes qui glissent sans s'arrêter", async () => {
    const glisser = () => balance.agir("ABCD", { type: "bouger", position: 40 }, "10.0.0.1");
    expect(await refuses(8 * 8 * 60, glisser)).toBe(0);
    expect(await refuses(2000, glisser)).toBeGreaterThan(0);
  });

  it("La file : neuf joueurs qui se rangent, puis se disent prêts", async () => {
    expect(await refuses(9 * 3 * 60, () => file.agir("ABCD", { type: "bouger", sens: 1 }, "10.0.0.1"))).toBe(0);
    expect(await refuses(9, () => file.agir("ABCD", { type: "pret", pret: true }, "10.0.0.1"))).toBe(0);
  });
});

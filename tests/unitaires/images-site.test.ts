import { afterEach, expect, it, vi } from "vitest";
import { imageSite } from "@/lib/images";

afterEach(() => vi.unstubAllEnvs());

it("ajoute l'empreinte des images à l'adresse", () => {
  vi.stubEnv("IMAGES_VERSION", "abcd1234");
  expect(imageSite("/menu/maison.webp")).toBe("/menu/maison.webp?v=abcd1234");
});

it("sans empreinte, laisse l'adresse telle quelle", () => {
  vi.stubEnv("IMAGES_VERSION", "");
  expect(imageSite("/menu/maison.webp")).toBe("/menu/maison.webp");
});

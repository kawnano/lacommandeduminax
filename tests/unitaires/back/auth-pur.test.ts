import { describe, expect, it } from "vitest";
import { identifiantDepuisPseudo, identifiantValide } from "@/server/auth/identifiant";
import { attenteRestante, cleAdresse, consommer, effacerEchecs, noterEchec, viderLimiteur } from "@/server/auth/limiteur";
import { hacherMotDePasse, motDePasseTropSimple, verifierMotDePasse } from "@/server/auth/motdepasse";

describe("identifiant", () => {
  it("se tire du pseudo : minuscules, sans accents ni espaces", () => {
    expect(identifiantDepuisPseudo("  Parrain ")).toBe("parrain");
    expect(identifiantDepuisPseudo("Rändonnéur Él")).toBe("randonneur-el");
    expect(identifiantDepuisPseudo("__x")).toBe("x");
    expect(identifiantValide("parrain")).toBe(true);
    expect(identifiantValide("j")).toBe(false);
    expect(identifiantValide(identifiantDepuisPseudo("!!!"))).toBe(false);
  });
});

describe("limiteur", () => {
  it("bloque au-delà du maximum dans la fenêtre, puis repart", () => {
    viderLimiteur();
    for (let i = 0; i < 5; i++) expect(consommer("k", 5, 1000, 0)).toBe(true);
    expect(consommer("k", 5, 1000, 10)).toBe(false);
    expect(consommer("k", 5, 1000, 2000)).toBe(true);
  });

  it("compte une demande lourde pour plusieurs, sans dépasser la limite", () => {
    viderLimiteur();
    expect(consommer("k", 5, 1000, 0, 4)).toBe(true);
    expect(consommer("k", 5, 1000, 0, 4)).toBe(false);
    expect(consommer("k", 5, 1000, 0)).toBe(true);
    expect(consommer("k", 5, 1000, 0)).toBe(false);
  });

  it("impose une attente croissante après 5 échecs", () => {
    viderLimiteur();
    for (let i = 0; i < 4; i++) noterEchec("c", 1000);
    expect(attenteRestante("c", 1000)).toBe(0);
    noterEchec("c", 1000);
    expect(attenteRestante("c", 1000)).toBe(30_000);
    noterEchec("c", 1000);
    expect(attenteRestante("c", 1000)).toBe(60_000);
    effacerEchecs("c");
    expect(attenteRestante("c", 1000)).toBe(0);
  });
});

describe("mot de passe", () => {
  it("est haché en argon2id et vérifié", async () => {
    const h = await hacherMotDePasse("un bon mot de passe");
    expect(h.startsWith("$argon2id$")).toBe(true);
    expect(h).not.toContain("un bon mot de passe");
    expect(await verifierMotDePasse(h, "un bon mot de passe")).toBe(true);
    expect(await verifierMotDePasse(h, "un autre")).toBe(false);
    expect(await verifierMotDePasse(null, "x")).toBe(false);
  });
});

describe("adresses et mots de passe simples", () => {
  it("regroupe les adresses IPv6 par /64, garde les IPv4", () => {
    expect(cleAdresse("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:1:2::/64");
    expect(cleAdresse("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(cleAdresse("2001:0db8:0001:0002::5")).toBe("2001:db8:1:2::/64");
    expect(cleAdresse("51.38.70.134")).toBe("51.38.70.134");
  });

  it("repère les mots de passe trop simples", () => {
    expect(motDePasseTropSimple("12345678", "parrain")).toBe(true);
    expect(motDePasseTropSimple("aaaaaaaaa", "parrain")).toBe(true);
    expect(motDePasseTropSimple("Randonneur", "randonneur")).toBe(true);
    expect(motDePasseTropSimple("la-jungle-2026", "parrain")).toBe(false);
  });

  it("limite les calculs argon2 simultanés sans en perdre", async () => {
    const empreintes = await Promise.all(Array.from({ length: 6 }, (_, i) => hacherMotDePasse(`mdp-${i}-assez-long`)));
    expect(new Set(empreintes).size).toBe(6);
  });
});

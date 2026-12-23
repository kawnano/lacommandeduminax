/** Le flux commun à tous les salons (src/server/salons/flux.ts) : la réponse des écrans, le retard, les onglets, l'arrêt du serveur. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/flux/route";
import { configurationSite } from "@/server/auth/requete";
import * as flux from "@/server/salons/flux";

const CLE = Symbol.for("minax.salons.flux");
const decodeur = new TextDecoder();

describe("flux d'un salon", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    flux.fermerTout();
    process.removeListener("SIGTERM", flux.fermerTout);
    delete (globalThis as Record<symbol, unknown>)[CLE];
    vi.useRealTimers();
  });

  /** Un écran : ce qu'il a reçu, et de quoi lui envoyer un message. `lire: false` : il ne prend rien. */
  function ecran({ jeton = "a", present = () => true, lire = true }: { jeton?: string; present?: () => boolean; lire?: boolean } = {}) {
    let envoyer: (m: unknown) => void = () => {};
    const e = { recu: "", fini: false, inscrit: true, envoyer: (m: unknown) => envoyer(m), id: () => /event: la\ndata: (.*)\n/.exec(e.recu)?.[1] ?? "" };
    const reponse = flux.ouvrirFlux(new Request("http://x"), jeton, present, (recevoir: (m: unknown) => void) => {
      envoyer = recevoir;
      return () => (e.inscrit = false);
    });
    if (lire && reponse.body)
      void (async () => {
        try {
          for await (const morceau of reponse.body as unknown as AsyncIterable<Uint8Array>) e.recu += decodeur.decode(morceau);
        } catch {
          /* coupé */
        }
        e.fini = true;
      })();
    return Object.assign(e, { reponse });
  }
  const attendre = (ms: number) => vi.advanceTimersByTimeAsync(ms);

  it("envoie les vues, et les messages déjà en texte tels quels, sans compression", async () => {
    const a = ecran();
    a.envoyer({ phase: "attente" });
    a.envoyer('{"k":"m","t":1}');
    await attendre(0);
    expect(a.recu).toContain('data: {"phase":"attente"}\n\n');
    expect(a.recu).toContain('data: {"k":"m","t":1}\n\n');
    expect(a.reponse.headers.get("cache-control")).toContain("no-transform");
  });

  it("garde un écran qui répond, et compte parti celui qui a cessé de répondre", async () => {
    const la = ecran({ jeton: "a" });
    const muet = ecran({ jeton: "b" });
    await attendre(0);
    expect(flux.repondu(la.id()) && flux.repondu(muet.id())).toBe(true);
    for (let i = 0; i < 6; i++) {
      await attendre(flux.BATTEMENT_MS);
      flux.repondu(la.id());
    }
    expect([la.inscrit, muet.inscrit]).toEqual([true, false]);
    expect(flux.repondu(muet.id())).toBe(false);
  });

  it("l'adresse de réponse : 204 pour un flux connu, 404 sinon (l'écran en ouvre un autre), 403 depuis un autre site", async () => {
    const a = ecran();
    await attendre(0);
    const dire = async (id: unknown, origin = configurationSite().origine) => (await POST(new Request("http://x", { method: "POST", headers: { origin }, body: JSON.stringify({ id }) }))).status;
    expect([await dire(a.id()), await dire("inconnu"), await dire(3), await dire(a.id(), "https://ailleurs.example")]).toEqual([204, 404, 404, 403]);
  });

  it("un salon fermé ou quitté ailleurs le dit à l'écran, puis se tait", async () => {
    let present = true;
    const a = ecran({ present: () => present });
    present = false;
    await attendre(flux.BATTEMENT_MS);
    expect(a.recu).toContain("event: ferme\n");
    expect([a.fini, a.inscrit]).toEqual([true, false]);
  });

  it("un écran trop lent saute des images du match, garde les vues, puis se fait couper", async () => {
    const a = ecran({ lire: false });
    const image = `{"k":"m","x":"${"o".repeat(1500)}"}`;
    for (let i = 0; i < 5000; i++) a.envoyer(image);
    a.envoyer({ phase: "fin" });
    expect(a.inscrit).toBe(true);
    const lecteur = a.reponse.body!.getReader();
    let octets = 0;
    let texte = "";
    while (!texte.includes('"phase":"fin"')) {
      const { value } = await lecteur.read();
      octets += value!.length;
      texte = decodeur.decode(value);
    }
    expect(octets).toBeLessThan(80 * 1024);
    const b = ecran({ jeton: "b", lire: false });
    for (let i = 0; i < 400; i++) b.envoyer({ texte: "o".repeat(2000) });
    expect(b.inscrit).toBe(false);
  });

  it("un appareil n'ouvre pas des flux sans fin : le plus ancien laisse sa place", () => {
    const siens = Array.from({ length: flux.MAX_FLUX + 2 }, () => ecran({ jeton: "a" }));
    const autre = ecran({ jeton: "b" });
    expect(siens.map((e) => e.inscrit).filter((x) => !x)).toHaveLength(2);
    expect([siens[0].inscrit, siens.at(-1)!.inscrit, autre.inscrit]).toEqual([false, true, true]);
  });

  it("quand le serveur s'arrête, tous les flux se ferment et aucun ne s'ouvre plus", async () => {
    const a = ecran();
    process.emit("SIGTERM");
    await attendre(0);
    expect([a.fini, a.inscrit]).toEqual([true, false]);
    expect(ecran().reponse.status).toBe(503);
  });
});

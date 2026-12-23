/** L'écran d'un joueur suit son salon (src/components/jeux/flux.ts) : il revient seul, et ne dit « fermé » que si le salon a disparu. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { envoiSur, PREVENIR_MS, suivreFlux } from "@/components/jeux/flux";

class FauxFlux extends EventTarget {
  static CLOSED = 2;
  static tous: FauxFlux[] = [];
  readyState = 0;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly url: string) {
    super();
    FauxFlux.tous.push(this);
  }
  close() {
    this.readyState = 2;
  }
  dire(donnees: string) {
    this.readyState = 1;
    this.onmessage?.(new MessageEvent("message", { data: donnees }));
  }
  evenement(nom: string, data = "1") {
    this.dispatchEvent(new MessageEvent(nom, { data }));
  }
  /** Le navigateur abandonne (réponse en erreur), ou réessaie tout seul. */
  rater(abandon: boolean) {
    this.readyState = abandon ? 2 : 0;
    this.onerror?.();
  }
}

describe("suivre un salon", () => {
  const page = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const fenetre = new EventTarget();
  let statuts: number[];
  let requetes: [string, RequestInit | undefined][];
  const recu = vi.fn();
  const ferme = vi.fn();
  const coupe = vi.fn();
  let arreter = () => {};
  const flux = () => FauxFlux.tous.at(-1)!;
  const attendre = (ms: number) => vi.advanceTimersByTimeAsync(ms);

  beforeEach(() => {
    vi.useFakeTimers();
    FauxFlux.tous = [];
    statuts = [];
    requetes = [];
    for (const f of [recu, ferme, coupe]) f.mockClear();
    vi.stubGlobal("EventSource", FauxFlux);
    vi.stubGlobal("document", page);
    vi.stubGlobal("window", fenetre);
    vi.stubGlobal("fetch", async (url: string, options?: RequestInit) => {
      requetes.push([url, options]);
      const status = statuts.shift() ?? 200;
      if (!status) throw new TypeError("réseau");
      return { status };
    });
    arreter = suivreFlux("/flux", { recu, ferme, coupe });
  });
  afterEach(() => {
    arreter();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("répond au « la » du serveur, et donne chaque message", async () => {
    flux().dire("un");
    flux().evenement("la", "abc");
    expect(recu).toHaveBeenCalledWith("un");
    expect(requetes[0][0]).toBe("/api/flux");
    expect(requetes[0][1]?.body).toBe('{"id":"abc"}');
  });

  it("le site redémarre (502) : on réessaie jusqu'à revenir, sans dire que le salon est fermé", async () => {
    flux().dire("un");
    statuts = [502, 0, 200];
    flux().rater(true);
    await attendre(PREVENIR_MS + 1000);
    expect(coupe).toHaveBeenLastCalledWith(true);
    await attendre(3000);
    expect(FauxFlux.tous).toHaveLength(2);
    flux().dire("deux");
    expect(coupe).toHaveBeenLastCalledWith(false);
    expect(ferme).not.toHaveBeenCalled();
  });

  it("le salon a disparu (404), ou le serveur le dit : fermé, une fois, et plus rien ne repart", async () => {
    statuts = [404];
    flux().rater(true);
    await attendre(60_000);
    expect(ferme).toHaveBeenCalledTimes(1);
    expect(FauxFlux.tous).toHaveLength(1);
    arreter = suivreFlux("/flux", { recu, ferme, coupe });
    flux().evenement("ferme");
    await attendre(60_000);
    expect(ferme).toHaveBeenCalledTimes(2);
    expect(FauxFlux.tous).toHaveLength(2);
  });

  it("une coupure courte que le navigateur répare seul ne se montre pas", async () => {
    flux().dire("un");
    flux().rater(false);
    await attendre(PREVENIR_MS - 500);
    flux().dire("deux");
    await attendre(10_000);
    expect(coupe).not.toHaveBeenCalled();
  });

  it("une connexion morte sans le savoir se rouvre : au bout d'un moment, ou dès que l'écran se rallume", async () => {
    flux().dire("un");
    await attendre(12_000);
    expect(FauxFlux.tous).toHaveLength(1);
    await attendre(4_000);
    expect(FauxFlux.tous).toHaveLength(2);
    flux().dire("deux");
    await attendre(8_000);
    page.dispatchEvent(new Event("visibilitychange"));
    expect(FauxFlux.tous).toHaveLength(3);
  });

  it("le serveur ne connaît plus ce flux : on en ouvre un autre", async () => {
    statuts = [404];
    flux().evenement("la");
    await attendre(0);
    expect(FauxFlux.tous).toHaveLength(2);
    expect(ferme).not.toHaveBeenCalled();
  });
});

describe("les touches d'un match", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("un envoi perdu repart, sauf si un plus récent l'a remplacé", async () => {
    const partis: string[] = [];
    let reseau = false;
    const envoyer = envoiSur(async (e: string) => {
      partis.push(e);
      return { ok: reseau };
    });
    envoyer("tenue");
    envoyer("relâchée");
    await vi.advanceTimersByTimeAsync(300);
    reseau = true;
    await vi.advanceTimersByTimeAsync(2000);
    expect(partis).toEqual(["tenue", "relâchée", "relâchée", "relâchée"]);
  });
});

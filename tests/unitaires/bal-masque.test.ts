/** Le bal masqué : les règles, et l'équilibre entre l'intrus et les invités. */
import { describe, expect, it } from "vitest";
import { GENRES, THEMES, creer, de, demasquer, depouiller, dire, ENCORE, idee, IDS, MAX_TOURS, refus, simple, tourSuivant, TOURS, voteOrdinateur, type Bal, type IdBal, type MotIntrus, type Voix } from "@/lib/bal-masque/regles";
import { RECHERCHES } from "@/server/salons/bal-masque/cartons";
import { LEXIQUE } from "@/server/salons/bal-masque/mots";

/** Un hasard qui se rejoue à l'identique. */
function graine(n: number) {
  let a = n * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const quatre = IDS.slice(0, 4);
const bal = (o: Partial<Parameters<typeof creer>[0]> = {}) => creer({ ids: quatre, sans: "proche", lexique: LEXIQUE, hasard: graine(1), paire: 0, intrus: "chat", ...o });

describe("Le bal masqué : les règles", () => {
  it("un seul intrus, avec un mot proche ou sans mot selon le réglage", () => {
    for (let i = 0; i < 40; i++) {
      const m = creer({ ids: IDS, sans: "proche", lexique: LEXIQUE, hasard: graine(i) });
      expect(m.gens.filter((g) => g.role === "intrus")).toHaveLength(1);
      expect(new Set(m.gens.filter((g) => g.role === "invite").map((g) => g.mot))).toEqual(new Set([m.mot]));
      expect(m.paire.mots).toContain(m.motIntrus);
      expect(m.motIntrus).not.toBe(m.mot);
    }
    const sansMot = (sans: MotIntrus) => Array.from({ length: 600 }, (_, i) => creer({ ids: quatre, sans, lexique: LEXIQUE, hasard: graine(i) })).filter((m) => !m.motIntrus).length / 600;
    expect(sansMot("proche")).toBe(0);
    expect(sansMot("rien")).toBe(1);
    expect(sansMot("parfois")).toBeGreaterThan(0.25);
    expect(sansMot("parfois")).toBeLessThan(0.42);
  });

  it("sans mot, on ne parle jamais en premier ; sinon l'ordre tourne à chaque tour", () => {
    for (let i = 0; i < 60; i++) {
      const m = creer({ ids: quatre, sans: "rien", lexique: LEXIQUE, hasard: graine(i) });
      for (let t = 0; t < MAX_TOURS; t++) {
        expect(de(m, m.passage[0]).mot).not.toBeNull();
        expect([...m.passage].sort()).toEqual([...quatre].sort());
        tourSuivant(m);
      }
    }
    const m = bal();
    const premier = m.passage[0];
    tourSuivant(m);
    expect(m.passage[0]).not.toBe(premier);
  });

  it("refuse son mot, un mot déjà dit et une phrase ; compare sans accent, article ni pluriel", () => {
    const m = bal();
    const g = m.gens.find((x) => x.role === "invite")!;
    expect(refus(m, g.id, "  ")).toBe("Écris un mot.");
    expect(refus(m, g.id, `les ${g.mot!.toUpperCase()}s`)).toBe("C'est écrit sur ton carton.");
    expect(refus(m, g.id, "un mot beaucoup trop long")).toMatch(/Plus court/);
    dire(m, quatre[0], "Crudités");
    expect(refus(m, g.id, "la crudite")).toBe("Déjà dit.");
    expect(refus(m, g.id, "Sauce")).toBeNull();
    expect(simple("Des Œufs")).toBe("oeuf");
  });

  it("le vote : un masque tombe si quelqu'un est seul en tête, sinon on rejoue un tour, quatre au plus", () => {
    const m = bal();
    const [a, b, c, d] = quatre;
    const votes = (x: Voix, y: Voix, z: Voix, t: Voix) => ({ [a]: x, [b]: y, [c]: z, [d]: t }) as Partial<Record<IdBal, Voix>>;
    expect(depouiller(m, votes(c, c, a, b))).toEqual({ egal: false, encore: false, cible: c });
    expect(depouiller(m, votes(c, c, a, a))).toEqual({ egal: true, encore: true, cible: null });
    expect(depouiller(m, votes(ENCORE, ENCORE, a, b))).toEqual({ egal: false, encore: true, cible: null });
    expect(depouiller(m, votes(ENCORE, ENCORE, a, a))).toEqual({ egal: false, encore: true, cible: null });
    m.tour = MAX_TOURS;
    expect(depouiller(m, votes(c, c, a, a))).toEqual({ egal: true, encore: false, cible: null });
  });

  it("la fin : l'intrus démasqué, les invités gagnent ; un invité démasqué ou une dernière égalité, c'est lui", () => {
    let m = bal();
    expect(demasquer(m, "chat")).toBe("intrus");
    expect(m.fin).toEqual({ gagne: "invites", qui: quatre.filter((i) => i !== "chat") });
    m = bal();
    expect(demasquer(m, "nain")).toBe("invite");
    expect(m.fin).toEqual({ gagne: "intrus", qui: ["chat"] });
    m = bal();
    expect(demasquer(m, null)).toBeNull();
    expect(m.fin!.gagne).toBe("intrus");
  });
});

describe("Le bal masqué : l'ordinateur et les mots", () => {
  /** Une partie entre ordinateurs. */
  function jouer(n: number, sans: MotIntrus, i: number): Bal {
    const m = creer({ ids: IDS.slice(0, n), sans, lexique: LEXIQUE, hasard: graine(i * 31 + n) });
    for (;;) {
      for (const id of m.passage) {
        const mot = idee(m, id);
        expect(refus(m, id, mot), `${mot} : refusé`).toBeNull();
        dire(m, id, mot);
      }
      if (m.tour >= TOURS) {
        const d = depouiller(m, Object.fromEntries(m.gens.map((g) => [g.id, voteOrdinateur(m, g.id)])));
        if (!d.encore) {
          demasquer(m, d.cible);
          return m;
        }
      }
      tourSuivant(m);
    }
  }

  it("la partie finit toujours, et chaque camp gagne souvent, à 4 comme à 9", () => {
    for (const n of [4, 9])
      for (const sans of ["proche", "rien"] as const) {
        const parties = Array.from({ length: 250 }, (_, i) => jouer(n, sans, i));
        expect(Math.max(...parties.map((m) => m.tour))).toBeLessThanOrEqual(MAX_TOURS);
        const invites = parties.filter((m) => m.fin!.gagne === "invites").length / parties.length;
        expect(invites, `${n} joueurs, ${sans}`).toBeGreaterThan(0.25);
        expect(invites, `${n} joueurs, ${sans}`).toBeLessThan(0.9);
      }
  });

  it("chaque paire a de quoi parler, sans redite entre ses listes ni mot interdit", () => {
    // Un même titre peut être un personnage et une série, jamais deux fois dans le même thème.
    const noms = LEXIQUE.paires.flatMap((p) => p.mots.map((m) => `${p.genre} ${m}`));
    expect(noms.filter((n, i) => noms.indexOf(n) !== i)).toEqual([]);
    for (const p of LEXIQUE.paires) {
      const tous = [...p.deux, ...p.a, ...p.b].map(simple);
      expect.soft(tous.filter((t, i) => tous.indexOf(t) !== i), p.mots.join(" / ")).toEqual([]);
      for (const l of [p.deux, p.a, p.b]) expect(l.length, p.mots.join(" / ")).toBeGreaterThanOrEqual(8);
      for (const [mot, l] of [[p.mots[0], [...p.deux, ...p.a]], [p.mots[1], [...p.deux, ...p.b]]] as const) {
        const m = creer({ ids: quatre, sans: "proche", lexique: { paires: [p], vagues: LEXIQUE.vagues }, hasard: graine(2) });
        const g = m.gens[0];
        g.mot = mot;
        for (const i of l) expect.soft(refus(m, g.id, i), `${mot} : ${i}`).toBeNull();
      }
    }
  });

  it("chaque carton illustré a une phrase courte, de quoi trouver son image, et aucun indice ne répète son titre", () => {
    const illustrees = LEXIQUE.paires.filter((p) => p.cartes);
    expect(illustrees.length).toBe(LEXIQUE.paires.filter((p) => p.genre !== "mot").length);
    for (const theme of THEMES) expect(LEXIQUE.paires.filter((p) => GENRES[theme].includes(p.genre)).length, theme).toBeGreaterThanOrEqual(15);
    const fautes: string[] = [];
    for (const p of illustrees)
      for (const [k, c] of p.cartes!.entries()) {
        const mot = p.mots[k];
        if (!RECHERCHES.get(c.id)?.titre) fautes.push(`${mot} : pas d'image à chercher`);
        if (!c.sous || c.texte.length > 105) fautes.push(`${mot} : phrase de ${c.texte.length} signes`);
        const siens = simple(mot).split(" ").filter((x) => x.length > 3);
        for (const i of [...p.deux, ...(k ? p.b : p.a)]) if (simple(i).split(" ").some((x) => siens.includes(x))) fautes.push(`${mot} : ${i}`);
      }
    expect(fautes).toEqual([]);
  });
});

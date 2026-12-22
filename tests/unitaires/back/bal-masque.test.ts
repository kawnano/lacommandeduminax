/** Le bal masqué : les parties en salon (en mémoire). */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IdBal } from "@/lib/bal-masque/regles";
import type { PhaseBal, VueBal } from "@/lib/bal-masque/salon";
import type { PartieFinie } from "@/server/activite/service";
import * as m from "@/server/salons/bal-masque/moteur";
import { LEXIQUE } from "@/server/salons/bal-masque/mots";

const notees = vi.hoisted(() => [] as PartieFinie[]);
vi.mock("@/server/activite/service", async (original) => ({
  ...(await original<typeof import("@/server/activite/service")>()),
  noterPartie: (p: PartieFinie) => notees.push(p),
}));

const qui = (nom: string, figurine = "nain", compteId: string | null = null) => ({ nom, figurine, compteId, admin: false });

describe("moteur du Bal masqué", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    notees.length = 0;
  });
  afterEach(() => {
    m._toutFermer();
    vi.useRealTimers();
  });

  /** Un salon à deux : l'hôte (« a », le Nain) et un invité (« b », le Gorille), à l'écoute. */
  function salon(reglages = {}) {
    const code = m.creerSalon({ reglages });
    const vues = new Map<string, VueBal>();
    const ecoute = (cle: string) => (v: VueBal) => void vues.set(cle, structuredClone(v));
    m.rejoindre(code, "a", qui("Hôte", "nain", "compte-a"));
    const fermerA = m.ecouter(code, "a", ecoute("a"));
    m.rejoindre(code, "b", qui("Ami", "base"), "gorille");
    const fermerB = m.ecouter(code, "b", ecoute("b"));
    return { code, vues, ecoute, fermerA, fermerB, va: () => vues.get("a")!, vb: () => vues.get("b")! };
  }
  /** Laisse filer le temps jusqu'à cette étape (un tour en plus, sans rien écrire, dure plus de deux minutes). */
  function jusqua(vue: () => VueBal, ...phases: PhaseBal[]) {
    for (let t = 0; t < 2600 && !phases.includes(vue().phase); t++) vi.advanceTimersByTime(100);
    expect(phases).toContain(vue().phase);
  }
  const prets = (code: string) => ["a", "b"].forEach((j) => m.pret(code, j));
  /** Attend le tour de quelqu'un, ou le vote. */
  function monTour(vue: () => VueBal): boolean {
    // Un ami qui n'écrit rien peut prendre toute sa minute deux fois de suite.
    for (let t = 0; t < 2600; t++) {
      const { phase, partie } = vue();
      if (phase === "indices" && partie!.parle === partie!.moi && !partie!.dit) return true;
      if (phase === "vote") return false;
      vi.advanceTimersByTime(100);
    }
    throw new Error("ni mon tour, ni le vote");
  }

  it("chacun sa figurine ; l'hôte règle et lance ; l'ordinateur complète", () => {
    const { code, va, vb } = salon();
    m.rejoindre(code, "c", qui("Trois", "nain"));
    const persos = va().joueurs.map((j) => j.perso);
    expect(persos.slice(0, 2)).toEqual(["nain", "gorille"]);
    expect(new Set(persos).size).toBe(3);
    expect(() => m.choisirPerso(code, "b", "nain")).toThrow("déjà prise");
    expect(() => m.regler(code, "b", { taille: 6 })).toThrow("Seul");
    expect(() => m.lancer(code, "b")).toThrow("Seul");
    m.regler(code, "a", { taille: 6, temps: 30 });
    m.lancer(code, "a");
    const p = vb().partie!;
    expect(vb().phase).toBe("carton");
    expect(p.gens).toHaveLength(6);
    expect(p.gens.filter((g) => g.joueur)).toHaveLength(3);
    expect(p.moi).toBe("gorille");
    expect(new Set(p.gens.map((g) => g.id)).size).toBe(6);
  });

  it("chaque joueur garde sa couleur, du salon à la partie ; l'ordinateur n'en a pas, ni une partie seul", () => {
    const { code, va, vb } = salon();
    m.rejoindre(code, "c", qui("Trois"));
    const couleurs = va().joueurs.map((j) => j.couleur);
    expect(new Set(couleurs).size).toBe(3);
    m.quitter(code, "c");
    m.choisirPerso(code, "b", "ours");
    m.lancer(code, "a");
    const de = (id: IdBal) => vb().partie!.gens.find((g) => g.id === id)!.couleur;
    expect([de("nain"), de("ours")]).toEqual(couleurs.slice(0, 2));
    expect(vb().partie!.gens.filter((g) => !g.joueur).map((g) => g.couleur)).toEqual([null, null]);
    // Parti en pleine partie : l'ordinateur prend sa place, sans sa couleur.
    m.quitter(code, "a");
    expect(de("nain")).toBeNull();

    const seul = m.creerSalon({ seul: true });
    m.rejoindre(seul, "s", qui("Moi"));
    m.lancer(seul, "s");
    expect(m._vue(seul, "s").partie!.gens.every((g) => g.couleur === null)).toBe(true);
  });

  it("personne ne reçoit le mot, le rôle ni le vote d'un autre avant la fin", () => {
    const { code, va, vb } = salon({ sans: "proche", temps: 30 });
    m.lancer(code, "a");
    const bal = m._bal(code);
    const mot = (id: IdBal) => bal.gens.find((g) => g.id === id)!.mot;
    const secret = () => {
      for (const v of [va(), vb()]) {
        if (v.phase === "fin") return;
        const texte = JSON.stringify(v.partie);
        const autre = v.partie!.mot === bal.mot ? bal.motIntrus! : bal.mot;
        expect(v.partie!.mot).toBe(mot(v.partie!.moi!));
        expect(texte).not.toContain(`"${autre}"`);
        expect(texte).not.toContain("invite\"");
        expect(texte).not.toContain("cote");
        // La carte illustrée est la mienne ; rien ne nomme celle de l'autre, pas même l'adresse de son image.
        const [k, l] = bal.paire.mots[0] === autre ? [1, 0] : [0, 1];
        expect(v.partie!.carte).toEqual(bal.paire.cartes![k]);
        expect(texte).not.toContain(bal.paire.cartes![l].id);
        expect(texte).not.toContain(bal.paire.cartes![l].texte);
        if (v.phase === "vote") expect(v.partie!.votes).toBeNull();
        if (v.phase !== "masque") expect(texte).not.toContain("intrus\"");
      }
    };
    secret();
    prets(code);
    while (monTour(va)) {
      secret();
      m.dire(code, "a", `mot${va().partie!.tour}a`);
      vi.advanceTimersByTime(100);
    }
    expect(vb().partie!.tour).toBe(2);
    m.voter(code, "a", "gorille");
    expect(vb().partie!.gens.find((g) => g.id === "nain")!.pret).toBe(true);
    expect(vb().partie!.vote).toBeNull();
    secret();
  });

  it("le thème décide de ce qu'on a ; une paire ne revient pas tant qu'il en reste", () => {
    const { code, va } = salon({ theme: "films" });
    const total = LEXIQUE.paires.filter((p) => p.genre === "film").length;
    const vues = new Set<string>();
    for (let n = 0; n < total; n++) {
      m.lancer(code, "a");
      expect(va().partie!.genre).toBe("film");
      vues.add(m._bal(code).paire.mots[0]);
      prets(code);
      // Personne n'écrit : l'ordinateur joue pour tous, quatre tours au plus.
      vi.advanceTimersByTime(1_200_000);
      expect(va().phase).toBe("fin");
    }
    expect(vues.size).toBe(total);
    m.regler(code, "a", { theme: "mots" });
    m.lancer(code, "a");
    expect(va().partie).toMatchObject({ genre: "mot", carte: null });
  });

  it("deux tours d'indices, le vote, un masque tombe, la partie est notée ; on peut rejouer", () => {
    const { code, va, vb } = salon({ sans: "proche" });
    m.lancer(code, "a");
    prets(code);
    const bal = m._bal(code);
    const intrus = bal.gens.find((g) => g.role === "intrus")!.id;
    expect(() => m.voter(code, "a", "gorille")).toThrow("moment");
    for (let n = 0; monTour(va); n++) {
      expect(() => m.dire(code, "a", va().partie!.mot!)).toThrow("écrit sur ton carton");
      m.dire(code, "a", `Nain${n}`);
      expect(() => m.dire(code, "a", "encore")).toThrow("tour");
      vi.advanceTimersByTime(100);
    }
    // L'ami n'a rien écrit : l'ordinateur a parlé pour lui une fois le temps passé.
    expect(vb().partie!.gens.every((g) => g.indices.length === 2)).toBe(true);
    // Tout le monde accuse l'intrus (lui, quelqu'un d'autre).
    for (const g of bal.gens) if (g.id !== "nain" && g.id !== "gorille") g.indices = g.role === "intrus" ? ["Classique", "Partout"] : g.indices;
    m.voter(code, "a", intrus === "nain" ? "gorille" : intrus);
    expect(() => m.voter(code, "a", "nain")).toThrow("Pas toi");
    m.voter(code, "b", intrus === "gorille" ? "nain" : intrus);
    expect(va().phase).toBe("votes");
    expect(va().partie!.votes).toHaveLength(4);
    jusqua(va, "masque", "suite", "sauve");
    jusqua(va, "fin", "vote");
    for (let k = 0; k < 3 && va().phase === "vote"; k++) {
      m.voter(code, "a", "gorille");
      m.voter(code, "b", "nain");
      jusqua(va, "masque", "suite", "sauve");
      jusqua(va, "fin", "vote");
    }
    expect(va().phase).toBe("fin");
    const { fin } = va().partie!;
    expect(fin).toMatchObject({ intrus, mot: bal.mot, motIntrus: bal.motIntrus, gagne: bal.fin!.gagne });
    expect(notees).toHaveLength(1);
    expect(notees[0]).toMatchObject({ jeu: "bal", reglages: { mode: "salon", taille: 4 } });
    expect(notees[0].joueurs.map((j) => [j.compteId, j.gagnant])).toEqual([
      ["compte-a", bal.fin!.qui.includes("nain")],
      [null, bal.fin!.qui.includes("gorille")],
    ]);
    m.lancer(code, "a");
    expect(va()).toMatchObject({ phase: "carton", partie: { numero: 2, tour: 1 } });
    expect(m._bal(code).paire).not.toBe(bal.paire);
  });

  it("« Encore un tour » en tête : un tour de plus, jamais plus de quatre", () => {
    const { code, va } = salon();
    m.lancer(code, "a");
    prets(code);
    for (const tour of [2, 3]) {
      while (monTour(va)) m.dire(code, "a", `a${va().partie!.tour}`);
      expect(va().partie!.tour).toBe(tour);
      // Deux voix pour « encore », deux au plus pour quelqu'un : on rejoue.
      m.voter(code, "a", "encore");
      m.voter(code, "b", "encore");
      jusqua(va, "suite");
      expect(va().partie).toMatchObject({ tour: tour + 1, raison: "hesite" });
    }
    while (monTour(va)) m.dire(code, "a", `a${va().partie!.tour}`);
    expect(va().partie!.tour).toBe(4);
    expect(() => m.voter(code, "a", "encore")).toThrow("Choisis");
  });

  it("un joueur parti est remplacé par l'ordinateur et reprend sa place ; la partie ne bloque jamais", () => {
    const { code, va, vb, ecoute, fermerB } = salon();
    m.lancer(code, "a");
    m.pret(code, "a");
    expect(va().phase).toBe("carton");
    fermerB();
    vi.advanceTimersByTime(4500);
    expect(va().phase).toBe("indices");
    while (monTour(va)) m.dire(code, "a", `a${va().partie!.tour}`);
    m.voter(code, "a", "gorille");
    expect(va().phase).toBe("votes");
    m.ecouter(code, "b", ecoute("b"));
    expect(vb().partie!.moi).toBe("gorille");
    m.quitter(code, "b");
    expect(va().partie!.gens.find((g) => g.id === "gorille")).toMatchObject({ joueur: null, nom: null });
    for (let k = 0; k < 4 && va().phase !== "fin"; k++) {
      jusqua(va, "fin", "indices", "vote");
      if (va().phase === "fin") break;
      while (monTour(va)) m.dire(code, "a", `x${va().partie!.tour}`);
      m.voter(code, "a", va().partie!.gens.find((g) => g.id !== "nain")!.id);
    }
    jusqua(va, "fin");
  });

  it("le minuteur ne repart pas de zéro quand quelqu'un d'autre part ; arrivé en route, on regarde", () => {
    const { code, va, vues, ecoute } = salon({ temps: 30 });
    m.rejoindre(code, "c", qui("Trois"));
    m.lancer(code, "a");
    const { finLe } = va().partie!;
    expect(finLe).toBe(Date.now() + 30_000);
    vi.advanceTimersByTime(5000);
    m.quitter(code, "c");
    expect(va().partie!.finLe).toBe(finLe);
    m.rejoindre(code, "d", qui("Quatre"));
    m.ecouter(code, "d", ecoute("d"));
    expect(vues.get("d")!.partie).toMatchObject({ moi: null, mot: null });
    expect(() => m.pret(code, "d")).toThrow("prochaine partie");
    // Personne ne touche à rien : le temps fait avancer la partie jusqu'au bout.
    for (let t = 0; t < 3000 && va().phase !== "fin"; t++) vi.advanceTimersByTime(300);
    expect(va().phase).toBe("fin");
  });

  it("seul contre l'ordinateur : pas de minuteur, personne n'entre, l'ordinateur souffle une idée, la partie attend si l'on s'absente", () => {
    const code = m.creerSalon({ seul: true, reglages: { taille: 7, sans: "rien" } });
    m.rejoindre(code, "a", qui("Toi", "ours"), "ours");
    let v!: VueBal;
    m.lancer(code, "a");
    const partir = m.ecouter(code, "a", (x) => (v = structuredClone(x)));
    expect(v.partie!.gens).toHaveLength(7);
    expect(() => m.rejoindre(code, "b", qui("Curieux"))).toThrow("fermé");
    vi.advanceTimersByTime(120_000);
    expect(v).toMatchObject({ phase: "carton", partie: { finLe: null } });
    m.pret(code, "a");
    partir();
    vi.advanceTimersByTime(60_000);
    const dits = m._bal(code).dits.length;
    vi.advanceTimersByTime(60_000);
    expect(m._bal(code).dits.length).toBe(dits);
    m.ecouter(code, "a", (x) => (v = structuredClone(x)));
    expect(monTour(() => v)).toBe(true);
    m.dire(code, "a", m.suggerer(code, "a"));
    while (monTour(() => v)) m.dire(code, "a", m.suggerer(code, "a"));
    vi.advanceTimersByTime(1500);
    expect(v.phase).toBe("vote");
    m.voter(code, "a", v.partie!.gens.find((g) => g.id !== "ours")!.id);
    expect(v.phase).toBe("votes");
    const amis = salon();
    m.lancer(amis.code, "a");
    expect(() => m.suggerer(amis.code, "a")).toThrow("Entre amis");
  });
});

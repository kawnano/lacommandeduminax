/** Le poids lourd : les combats à distance (en mémoire). */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImageMelee, VueSalonPoids } from "@/lib/poids-lourd/melee";
import type { PartieFinie } from "@/server/activite/service";
import * as m from "@/server/salons/poids-lourd/moteur";

const notees = vi.hoisted(() => [] as PartieFinie[]);
vi.mock("@/server/activite/service", async (original) => ({
  ...(await original<typeof import("@/server/activite/service")>()),
  noterPartie: (p: PartieFinie) => notees.push(p),
}));

const qui = (nom: string, figurine = "nain", compteId: string | null = null) => ({ nom, figurine, compteId, admin: false });

describe("moteur des combats du Poids lourd", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    notees.length = 0;
  });
  afterEach(() => {
    m._toutFermer();
    vi.useRealTimers();
  });

  function salon() {
    const code = m.creerSalon();
    const vues = new Map<string, VueSalonPoids>();
    const images: ImageMelee[] = [];
    const ecoute = (cle: string) => (t: string) => {
      const x = JSON.parse(t) as VueSalonPoids | ImageMelee;
      if (x.k === "salon") vues.set(cle, x);
      else if (cle === "a") images.push(x);
    };
    const a = m.rejoindre(code, "jeton-a", qui("Le Nain", "nain", "compte-a"));
    const fermerA = m.ecouter(code, "jeton-a", ecoute("a"));
    const b = m.rejoindre(code, "jeton-b", qui("Invité", "base"), "gorille");
    const fermerB = m.ecouter(code, "jeton-b", ecoute("b"));
    return { code, vues, images, a, b, ecoute, fermerA, fermerB };
  }
  const lutteurDe = (code: string, vue: VueSalonPoids, id: string) => m._melee(code)!.lutteurs[vue.ring!.findIndex((p) => p.joueur === id)];

  it("la même figurine permise, chacun sa couleur, neuf places, l'hôte choisit le nombre et lance", () => {
    const { code, vues, a, b } = salon();
    m.rejoindre(code, "jeton-c", qui("Trois", "nain"));
    const persos = vues.get("a")!.joueurs.map((j) => j.perso);
    expect(persos).toEqual(["nain", "gorille", "nain"]);
    m.choisirPerso(code, "jeton-b", "nain");
    expect(vues.get("a")!.joueurs.map((j) => j.perso)).toEqual(["nain", "nain", "nain"]);
    expect(new Set(vues.get("a")!.joueurs.map((j) => j.couleur)).size).toBe(3);
    expect(() => m.choisirTaille(code, "jeton-b", 4)).toThrow("Seul");
    expect(() => m.lancer(code, "jeton-b")).toThrow("Seul");
    for (let i = 4; i <= 9; i++) m.rejoindre(code, `jeton-${i}`, qui(`J${i}`));
    expect(() => m.rejoindre(code, "jeton-10", qui("Dix"))).toThrow("complet");
    expect(vues.get("b")!.joueurs.find((j) => j.id === a)!.hote).toBe(true);
    expect(vues.get("b")!.moi).toBe(b);
  });

  it("deux Nains sur le ring : chacun garde son lutteur, sa couleur et son résultat ; l'ordinateur n'a pas de couleur", () => {
    const { code, vues, a, b } = salon();
    m.choisirPerso(code, "jeton-b", "nain");
    m.lancer(code, "jeton-a");
    const v = vues.get("a")!;
    for (const id of [a, b]) {
      expect(v.ring!.find((p) => p.joueur === id)).toMatchObject({ perso: "nain", couleur: v.joueurs.find((j) => j.id === id)!.couleur });
      expect(lutteurDe(code, v, id)).toMatchObject({ id: "nain", ia: null });
    }
    expect(lutteurDe(code, v, a)).not.toBe(lutteurDe(code, v, b));
    expect(v.ring!.filter((p) => !p.joueur).every((p) => p.couleur === null && p.perso !== "nain")).toBe(true);
    m.quitter(code, "jeton-b");
    expect(vues.get("a")!.ring!.filter((p) => p.couleur !== null)).toHaveLength(1);
  });

  it("l'ordinateur complète le ring ; les commandes bougent le bon lutteur ; un envoi en retard est ignoré", () => {
    const { code, vues, images, a } = salon();
    m.choisirTaille(code, "jeton-a", 6);
    m.lancer(code, "jeton-a");
    const v = vues.get("a")!;
    expect(v.phase).toBe("combat");
    expect(v.ring).toHaveLength(6);
    expect(v.ring!.filter((p) => p.joueur).map((p) => p.nom).sort()).toEqual(["Invité", "Le Nain"]);
    const f = lutteurDe(code, v, a);
    m._avancer(code, 1000);
    expect(m._melee(code)!.t).toBe(0); // l'entrée en scène
    m._avancer(code, 1600);
    const avant = f.x;
    m.entree(code, "jeton-a", { x: 1, z: 0, frappe: false, saisir: false, n: 2, appuis: [0, 0] });
    m.entree(code, "jeton-a", { x: -1, z: 0, frappe: false, saisir: false, n: 1, appuis: [0, 0] });
    m._avancer(code, 200);
    expect(f.x).toBeGreaterThan(avant);
    expect(images.length).toBeGreaterThan(5);
    // Un appui très court (déjà relâché à l'arrivée) part quand même.
    f.etat = "libre";
    m.entree(code, "jeton-a", { x: 0, z: 0, frappe: false, saisir: false, n: 3, appuis: [1, 0] });
    m._avancer(code, 40);
    expect(["arme", "ruee", "sonne", "leve"]).toContain(f.etat);
  });

  it("parti en plein combat : l'ordinateur prend sa place, il la reprend en revenant ; le combat va au bout et se note", () => {
    const { code, vues, a, b, ecoute, fermerB } = salon();
    m.choisirTaille(code, "jeton-a", 4);
    m.lancer(code, "jeton-a");
    m._avancer(code, 3000);
    const v = vues.get("a")!;
    fermerB();
    vi.advanceTimersByTime(4500);
    const fb = lutteurDe(code, v, b);
    expect(fb.ia).not.toBeNull();
    m.ecouter(code, "jeton-b", ecoute("b"));
    expect(fb.ia).toBeNull();
    m.quitter(code, "jeton-b");
    expect(fb.ia).not.toBeNull();
    // Le joueur A sort du ring : il peut lancer un objet, une fois toutes les trois secondes.
    const fa = lutteurDe(code, v, a);
    // Un adversaire peut le porter à cet instant (il suit alors son porteur) : on le remet dehors dès qu'il est posé.
    for (let i = 0; i < 20 && fa.etat !== "dehors" && vues.get("a")!.phase === "combat"; i++) {
      if (fa.etat !== "leve" && fa.etat !== "chute") fa.x = 9;
      m._avancer(code, 300);
    }
    if (vues.get("a")!.phase === "combat") {
      expect(fa.etat).toBe("dehors");
      const n = m._melee(code)!.nObjet;
      fa.lance = 0;
      m.objet(code, "jeton-a", "chaise", 0, 0);
      m.objet(code, "jeton-a", "chaise", 0, 0);
      expect(m._melee(code)!.nObjet).toBe(n + 1);
    }
    m._avancer(code, 130_000);
    const fin = vues.get("a")!;
    expect(fin.phase).toBe("fin");
    expect(fin.resultat).toHaveLength(4);
    expect(notees).toHaveLength(1);
    expect(notees[0]).toMatchObject({ jeu: "poids", reglages: { mode: "salon", taille: 4 } });
    expect(notees[0].joueurs).toHaveLength(1);
    expect(notees[0].joueurs[0]).toMatchObject({ compteId: "compte-a", gagnant: false });
  });

  it("il faut être deux ; arrivé en plein combat, on attend le suivant", () => {
    const code = m.creerSalon();
    m.rejoindre(code, "jeton-a", qui("Seul"));
    m.ecouter(code, "jeton-a", () => {});
    expect(() => m.lancer(code, "jeton-a")).toThrow("ami");
    m.rejoindre(code, "jeton-b", qui("Deux"));
    m.lancer(code, "jeton-a");
    const c = m.rejoindre(code, "jeton-c", qui("Trois"));
    const v = m._vue(code, "jeton-c");
    expect(v.ring!.some((p) => p.joueur === c)).toBe(false);
    expect(v.ring).toHaveLength(9);
  });
});

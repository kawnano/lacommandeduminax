/** La file (docs/design/la-file/README.md) : le moteur des salons, en mémoire. Tickets secrets, file, nuls, patience, fin. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { positionsNulles, repere, type CarteFile, type VueFile } from "@/lib/file";
import * as balance from "@/server/salons/moteur";
import * as m from "@/server/salons/file/moteur";
import { CARTES_FILE } from "@/server/salons/file/cartes";

const CARTES: CarteFile[] = Array.from({ length: 12 }, (_, i) => ({ paquet: i % 2 ? "bouffe" : "culture", question: `Question ${i}`, bas: "Peu", haut: "Beaucoup" }));
const qui = (nom: string, figurine = "nain") => ({ nom, figurine, compteId: null, admin: false });
const mot = (texte: string) => ({ genre: "mot" as const, texte });

describe("règles pures", () => {
  it("compte le moins de têtes à déplacer", () => {
    expect(positionsNulles([3, 10, 42, 77])).toEqual([]);
    expect(positionsNulles([42, 3, 77])).toHaveLength(1);
    expect(positionsNulles([90, 70, 50, 30])).toHaveLength(3);
    expect(positionsNulles([5, 1, 2, 3, 4])).toEqual([0]);
    expect(positionsNulles([])).toEqual([]);
  });
  it("accepte les tickets égaux dans n'importe quel ordre", () => {
    expect(positionsNulles([2, 2, 5, 5])).toEqual([]);
  });
  it("place le ticket sur l'échelle", () => {
    expect(repere(1, 100)).toBe(0);
    expect(repere(100, 100)).toBe(100);
    expect(repere(10, 10)).toBe(100);
  });
  it("a des cartes dans chaque paquet, sans doublon", () => {
    for (const p of ["entre-nous", "bouffe", "culture", "absurde"]) expect(CARTES_FILE.filter((c) => c.paquet === p).length).toBeGreaterThanOrEqual(20);
    expect(new Set(CARTES_FILE.map((c) => c.question)).size).toBe(CARTES_FILE.length);
    expect(CARTES_FILE.some((c) => c.oeuvre)).toBe(true);
  });
});

describe("les couleurs", () => {
  it("chacun la sienne ; elle ne bouge pas quand quelqu'un part, et le suivant prend la place libre", () => {
    const code = m.creerSalon();
    const ids = [0, 1, 2].map((i) => m.rejoindre(code, `jeton-${i}`, qui(`Joueur ${i}`)));
    let v: VueFile | null = null;
    m.ecouter(code, "jeton-0", (x) => (v = x));
    const couleurs = () => new Map(v!.joueurs.map((j) => [j.id, j.couleur]));
    const avant = couleurs();
    expect(new Set(avant.values()).size).toBe(3);
    m.quitter(code, "jeton-1");
    expect(couleurs().get(ids[2])).toBe(avant.get(ids[2]));
    const tard = m.rejoindre(code, "tard", qui("En retard"));
    expect(couleurs().get(tard)).toBe(avant.get(ids[1]));
    m._toutFermer();
  });
});

describe("moteur de La file", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    m.fournirCartes(CARTES);
  });
  afterEach(() => {
    m._toutFermer();
    balance._toutFermer();
    vi.useRealTimers();
  });

  function salon(n: number) {
    const code = m.creerSalon();
    const vues = new Map<string, VueFile>();
    const jetons = Array.from({ length: n }, (_, i) => `jeton-${i}`);
    for (const [i, j] of jetons.entries()) {
      m.rejoindre(code, j, qui(`Joueur ${i}`));
      m.ecouter(code, j, (v) => vues.set(j, v));
    }
    const vue = (j: string) => m._vue(code, j);
    const id = (j: string) => vue(j).moi;
    const tousValident = () => jetons.forEach((j, i) => m.repondre(code, j, mot(`Réponse ${i}`), true));
    /** Range la file selon les tickets (bien, ou à l'envers), en ne bougeant que soi, comme les joueurs. */
    const ranger = (sens: "bien" | "envers") => {
      for (let tour = 0; tour < n * n; tour++) {
        let bouge = false;
        for (const j of jetons) {
          const v = vue(j);
          const t = v.manche!.ticket!;
          const file = v.manche!.file;
          const i = file.indexOf(v.moi);
          if (i > 0) {
            const avant = jetons.find((x) => id(x) === file[i - 1])!;
            const ta = vue(avant).manche!.ticket!;
            if (sens === "bien" ? ta > t : ta < t) {
              m.bouger(code, j, -1);
              bouge = true;
            }
          }
        }
        if (!bouge) break;
      }
    };
    return { code, jetons, vues, vue, id, tousValident, ranger };
  }

  it("partage les codes avec La balance : un code ne sert qu'à un salon", () => {
    const a = m.creerSalon();
    expect(m.existe(a)).toBe(true);
    expect(balance.existe(a)).toBe(false);
    const b = balance.creerSalon(0);
    expect(m.existe(b)).toBe(false);
  });

  it("réserve réglages et lancement à l'hôte, avec au moins 2 joueurs", () => {
    const { code, jetons, vue } = salon(1);
    expect(() => m.lancer(code, jetons[0])).toThrow(/au moins 2/);
    m.rejoindre(code, "autre", qui("Autre"));
    m.ecouter(code, "autre", () => {});
    expect(() => m.regler(code, "autre", { manches: 3 })).toThrow(m.ErreurFile);
    m.regler(code, jetons[0], { manches: 3, patience: 5, plage: 10, paquets: { culture: false } });
    expect(vue("autre").reglages).toMatchObject({ manches: 3, patience: 5, plage: 10, paquets: { culture: false, bouffe: true } });
    expect(vue("autre").patience).toBe(5);
    m.lancer(code, jetons[0]);
    expect(vue("autre").phase).toBe("ecrire");
    expect(vue("autre").manche?.carte.paquet).not.toBe("culture");
  });

  it("garde au moins un paquet", () => {
    const { code, jetons, vue } = salon(2);
    m.regler(code, jetons[0], { paquets: { "entre-nous": false, bouffe: false, culture: false, absurde: false } });
    expect(Object.values(vue(jetons[0]).reglages.paquets).every(Boolean)).toBe(true);
  });

  it("donne à chacun un ticket secret, différent des autres, dans la plage", () => {
    const { code, jetons, vue } = salon(8);
    m.regler(code, jetons[0], { plage: 10 });
    m.lancer(code, jetons[0]);
    const tickets = jetons.map((j) => vue(j).manche!.ticket!);
    expect(new Set(tickets).size).toBe(8);
    expect(tickets.every((t) => t >= 1 && t <= 10)).toBe(true);
    expect(vue(jetons[0]).manche!.tickets).toBeNull();
  });

  it("cache les réponses des autres jusqu'à ce que tout le monde ait validé", () => {
    const { code, jetons, vue, id } = salon(3);
    m.lancer(code, jetons[0]);
    m.repondre(code, jetons[0], mot("Raclette"), true);
    expect(vue(jetons[1]).manche!.reponses[id(jetons[0])]).toBeUndefined();
    expect(vue(jetons[0]).manche!.reponses[id(jetons[0])]).toEqual(mot("Raclette"));
    expect(vue(jetons[1]).joueurs.find((j) => j.id === id(jetons[0]))?.valide).toBe(true);
    m.repondre(code, jetons[1], mot("Kebab"), true);
    m.repondre(code, jetons[2], mot("Pâtes"), true);
    const v = vue(jetons[1]);
    expect(v.phase).toBe("ranger");
    expect(v.manche!.reponses[id(jetons[0])]).toEqual(mot("Raclette"));
    expect([...v.manche!.file].sort()).toEqual(jetons.map(id).sort());
  });

  it("montre les réponses validées si le réglage le permet", () => {
    const { code, jetons, vue, id } = salon(3);
    m.regler(code, jetons[0], { cachees: false });
    m.lancer(code, jetons[0]);
    m.repondre(code, jetons[0], mot("Raclette"), true);
    expect(vue(jetons[1]).manche!.reponses[id(jetons[0])]).toEqual(mot("Raclette"));
  });

  it("refuse de valider sans réponse, sauf à l'oral", () => {
    const { code, jetons, vue } = salon(2);
    m.lancer(code, jetons[0]);
    expect(() => m.repondre(code, jetons[0], null, true)).toThrow(/réponse/);
    const s2 = salon(2);
    m.regler(s2.code, s2.jetons[0], { oral: true });
    m.lancer(s2.code, s2.jetons[0]);
    m.repondre(s2.code, s2.jetons[0], mot("ignorée"), true);
    m.repondre(s2.code, s2.jetons[1], null, true);
    expect(s2.vue(s2.jetons[1]).manche!.reponses[s2.id(s2.jetons[0])]).toBeNull();
    expect(vue(jetons[0]).phase).toBe("ecrire");
  });

  it("passe à la file à la fin du minuteur, puis à l'appel", () => {
    const { code, jetons, vue } = salon(2);
    m.regler(code, jetons[0], { tempsEcrire: 30, tempsRanger: 60 });
    m.lancer(code, jetons[0]);
    expect(vue(jetons[0]).manche!.finLe).not.toBeNull();
    vi.advanceTimersByTime(31_000);
    expect(vue(jetons[0]).phase).toBe("ranger");
    expect(vue(jetons[0]).manche!.reponses).toEqual({ [vue(jetons[0]).moi]: null, [vue(jetons[1]).moi]: null });
    vi.advanceTimersByTime(61_000);
    expect(vue(jetons[0]).phase).toBe("appel");
  });

  it("ne bouge que sa propre tête, d'une place, et défait son « bien placé »", () => {
    const { code, jetons, vue, id, tousValident } = salon(3);
    m.lancer(code, jetons[0]);
    tousValident();
    const avant = vue(jetons[0]).manche!.file;
    const i = avant.indexOf(id(jetons[0]));
    m.pret(code, jetons[0], true);
    expect(vue(jetons[1]).joueurs.find((j) => j.id === id(jetons[0]))?.pret).toBe(true);
    m.bouger(code, jetons[0], i === 0 ? 1 : -1);
    vi.advanceTimersByTime(100);
    const apres = vue(jetons[1]).manche!.file;
    expect(Math.abs(apres.indexOf(id(jetons[0])) - i)).toBe(1);
    expect(vue(jetons[1]).joueurs.find((j) => j.id === id(jetons[0]))?.pret).toBe(false);
  });

  it("appelle quand tout le monde est bien placé : file rangée = service parfait, une patience rendue (sans dépasser)", () => {
    const { code, jetons, vue, tousValident, ranger } = salon(4);
    m.regler(code, jetons[0], { patience: 2 });
    m.lancer(code, jetons[0]);
    tousValident();
    ranger("bien");
    jetons.forEach((j) => m.pret(code, j, true));
    const v = vue(jetons[2]);
    expect(v.phase).toBe("appel");
    expect(v.manche!.nuls).toEqual([]);
    expect(Object.keys(v.manche!.tickets!)).toHaveLength(4);
    expect(v.patience).toBe(2);
    expect(v.historique).toEqual([{ numero: 1, question: v.manche!.carte.question, nuls: 0 }]);
  });

  it("compte les nuls, retire une patience par nul, et ferme le manège à zéro", () => {
    const { code, jetons, vue, tousValident, ranger } = salon(4);
    m.regler(code, jetons[0], { patience: 2, manches: 8 });
    m.lancer(code, jetons[0]);
    tousValident();
    ranger("envers");
    jetons.forEach((j) => m.pret(code, j, true));
    const v = vue(jetons[0]);
    expect(v.manche!.nuls).toHaveLength(3);
    expect(v.patience).toBe(0);
    expect(() => m.suivante(code, jetons[0])).toThrow(/pas fini/);
    vi.advanceTimersByTime(5_000);
    expect(() => m.suivante(code, jetons[1])).toThrow(m.ErreurFile);
    m.suivante(code, jetons[0]);
    const fin = vue(jetons[1]);
    expect(fin.phase).toBe("fin");
    expect(fin.fin).toMatchObject({ issue: "ferme", parfaits: 0, nuls: 3, manches: 1, fois: 1 });
    expect(fin.fin!.pires).toHaveLength(3);
  });

  it("termine le service après les manches prévues, puis rejoue ou revient au salon", () => {
    const { code, jetons, vue, tousValident, ranger } = salon(3);
    m.regler(code, jetons[0], { manches: 3 });
    m.lancer(code, jetons[0]);
    for (let manche = 1; manche <= 3; manche++) {
      expect(vue(jetons[0]).manche!.numero).toBe(manche);
      tousValident();
      ranger("bien");
      jetons.forEach((j) => m.pret(code, j, true));
      vi.advanceTimersByTime(5_000);
      m.suivante(code, jetons[0]);
    }
    expect(vue(jetons[0]).fin).toMatchObject({ issue: "termine", parfaits: 3, nuls: 0, manches: 3, pires: [] });
    m.salon(code, jetons[0]);
    expect(vue(jetons[0]).phase).toBe("attente");
    m.lancer(code, jetons[0]);
    expect(vue(jetons[0]).historique).toEqual([]);
  });

  it("fait jouer la manche suivante à qui arrive en cours de manche", () => {
    const { code, jetons, vue, tousValident } = salon(2);
    m.lancer(code, jetons[0]);
    m.rejoindre(code, "tard", qui("Tard"));
    m.ecouter(code, "tard", () => {});
    expect(vue("tard").manche!.ticket).toBeNull();
    expect(() => m.repondre(code, "tard", mot("x"), true)).toThrow(/prochaine manche/);
    tousValident();
    expect(vue("tard").phase).toBe("ranger");
  });

  it("n'attend pas ceux qui partent, et l'hôte peut passer", () => {
    const { code, jetons, vue } = salon(3);
    m.lancer(code, jetons[0]);
    m.repondre(code, jetons[0], mot("a"), true);
    m.repondre(code, jetons[1], mot("b"), true);
    m.quitter(code, jetons[2]);
    expect(vue(jetons[0]).phase).toBe("ranger");
    expect(vue(jetons[0]).manche!.file).toHaveLength(2);
    expect(() => m.passer(code, jetons[1])).toThrow(m.ErreurFile);
    m.passer(code, jetons[0]);
    expect(vue(jetons[0]).phase).toBe("appel");
  });

  it("garde les cartes perso du salon, retirables par leur auteur ou l'hôte", () => {
    const { code, jetons, vue } = salon(2);
    m.ajouterCarte(code, jetons[1], { question: "Le pire endroit pour dormir", bas: "Hôtel", haut: "Autoroute" });
    const c = vue(jetons[0]).perso[0];
    expect(c).toMatchObject({ question: "Le pire endroit pour dormir", par: "Joueur 1", peutRetirer: true });
    m.regler(code, jetons[0], { paquets: { "entre-nous": false, bouffe: false, culture: false, absurde: false } });
    expect(vue(jetons[0]).reglages.paquets.bouffe).toBe(false);
    m.lancer(code, jetons[0]);
    expect(vue(jetons[0]).manche!.carte).toMatchObject({ paquet: "perso", question: "Le pire endroit pour dormir" });
  });
});

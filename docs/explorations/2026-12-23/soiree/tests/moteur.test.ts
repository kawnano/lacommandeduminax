import { describe, expect, it } from "vitest";
import { IDS_EPREUVES, type IdEpreuve, type VueEcran, type VueManette } from "../src/commun";
import { creerSoiree, GRACE_ECRAN_MS, GRACE_MS, type Message } from "../src/moteur";

/** Un hasard qui se rejoue à l'identique. */
const graine = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function monter(s = 1, humains = 1, robots = 6) {
  const ecran: Message[] = [];
  const tel = new Map<string, VueManette>();
  let h = 1_000_000;
  const soiree = creerSoiree({ code: "MINX", hasard: graine(s), envoyerEcran: (m) => ecran.push(m), envoyer: (id, m) => void tel.set(id, m as VueManette) });
  soiree.ecran(true, h);
  const ids = Array.from({ length: humains }, (_, i) => {
    const id = soiree.rejoindre(`jeton-${i}`, `Joueur ${i}`, ["gobelin", "chat", "ours", "parrain"][i % 4]);
    soiree.connecter(id, true, h);
    return id;
  });
  soiree.robots(robots);
  const vue = () => soiree.vueEcran() as VueEcran;
  const avancer = (ms: number, chaque?: () => void) => {
    for (let k = 0; k < ms; k += 50) {
      soiree.battre((h += 50));
      chaque?.();
    }
  };
  const jusqua = (quand: () => boolean, max = 1_500_000, chaque?: () => void) => {
    for (let k = 0; k < max; k += 50) {
      if (quand()) return true;
      soiree.battre((h += 50));
      chaque?.();
    }
    return quand();
  };
  return { soiree, ecran, tel, ids, vue, avancer, jusqua, heure: () => h };
}

describe("une soirée entière", () => {
  it("va du salon au souvenir, sans qu'un humain touche à rien", () => {
    for (let s = 1; s <= 12; s++) {
      const p = monter(s, 1, 7);
      p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 6 } });
      p.soiree.geste(p.ids[0], { type: "lancer" });
      const vues = new Set<string>();
      const epreuves = new Set<IdEpreuve>();
      expect(p.jusqua(() => p.soiree.phase === "souvenir", 1_500_000, () => { const v = p.vue(); vues.add(v.phase); if (v.epreuve) epreuves.add(v.epreuve); })).toBe(true);
      expect([...vues]).toEqual(expect.arrayContaining(["tirage", "regle", "jeu", "bilan", "surprise", "ceremonie", "photo"]));
      expect(epreuves.size).toBe(6);
      const v = p.vue();
      expect(v.joueurs.every((j) => Number.isFinite(j.points) && j.points! >= 0)).toBe(true);
      const parPlace = [...v.joueurs].sort((a, b) => a.place - b.place).map((j) => j.points!);
      expect(parPlace).toEqual([...parPlace].sort((a, b) => b - a));
      expect(v.joueurs.every((j) => j.pose)).toBe(true);
    }
  });
  it("aucune épreuve ne donne plus de 110 points avant la finale", () => {
    for (const e of IDS_EPREUVES)
      for (let s = 1; s <= 6; s++) {
        const p = monter(s, 1, 7);
        p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 3, epreuves: [e], surprises: false } });
        p.soiree.geste(p.ids[0], { type: "lancer" });
        expect(p.jusqua(() => p.soiree.phase === "bilan")).toBe(true);
        const gains = p.vue().joueurs.map((j) => j.gain!);
        expect(Math.max(...gains), e).toBeLessThanOrEqual(110);
        expect(Math.max(...gains), e).toBeGreaterThan(0);
      }
  });
  it("se rejoue avec les mêmes joueurs", () => {
    const p = monter(3);
    p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 3, epreuves: ["qui"] } });
    p.soiree.geste(p.ids[0], { type: "lancer" });
    p.jusqua(() => p.soiree.phase === "souvenir");
    p.soiree.geste(p.ids[0], { type: "rejouer" });
    expect(p.vue()).toMatchObject({ phase: "salon", numero: 0 });
    expect(p.vue().joueurs.every((j) => j.points === 0)).toBe(true);
  });
});

describe("les secrets", () => {
  it("la bonne réponse, la cible et l'heure de l'alarme ne partent pas avant l'heure", () => {
    for (const e of ["quiz", "balance", "coffre", "qui"] as const) {
      const p = monter(5, 2, 5);
      p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 3, epreuves: [e] } });
      p.soiree.geste(p.ids[0], { type: "lancer" });
      let cachees = 0;
      p.jusqua(() => p.soiree.phase === "bilan", 400_000, () => {
        const j = p.vue().jeu;
        if (!j || j.id === "poids" || j.id === "controle" || j.etape === "revele") return;
        cachees++;
        if (j.id === "quiz") expect([j.bonne, j.reponses]).toEqual([null, null]);
        // L'heure de l'alarme ne sort jamais, même pas dans un champ de plus.
        if (j.id === "coffre") expect(Object.keys(j).sort()).toEqual(["coinces", "depuis", "etape", "gains", "id", "issue", "n", "ont", "sortis", "total"]);
        if (j.id === "qui") expect(j.voix).toBeNull();
        if (j.id === "balance") {
          expect([j.cible, j.positions]).toEqual([null, null]);
          for (const id of p.ids) {
            const m = p.soiree.vueDe(id)?.prive;
            if (m?.id === "balance") expect(m.cible === null).toBe(id !== j.donneur);
          }
        }
      });
      expect(cachees).toBeGreaterThan(20);
    }
  });
  it("rideau tombé, aucun point ne sort du moteur", () => {
    let vu = false;
    for (let s = 1; s < 30 && !vu; s++) {
      const p = monter(s, 1, 5);
      p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 3, epreuves: ["qui", "coffre"] } });
      p.soiree.geste(p.ids[0], { type: "lancer" });
      let tombe = false;
      p.jusqua(() => p.soiree.phase === "souvenir", 900_000, () => {
        const v = p.vue();
        if (v.surprise?.id === "rideau") tombe = vu = true;
        if (tombe && !["ceremonie", "photo", "souvenir"].includes(v.phase)) expect(v.joueurs.every((j) => j.points === null && j.gain === null && j.place === 0)).toBe(true);
      });
    }
    expect(vu).toBe(true);
  });
});

describe("les coupures", () => {
  it("un téléphone coupé retrouve sa place, son nom et ses points", () => {
    const p = monter(2, 3, 3);
    p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 3, epreuves: ["quiz", "qui"] } });
    p.soiree.geste(p.ids[0], { type: "lancer" });
    p.jusqua(() => p.soiree.phase === "bilan");
    const avant = p.vue().joueurs.find((j) => j.id === p.ids[1])!;
    p.soiree.connecter(p.ids[1], false, p.heure());
    p.avancer(GRACE_MS + 200);
    expect(p.vue().joueurs.find((j) => j.id === p.ids[1])!.enLigne).toBe(false);
    expect(p.soiree.rejoindre("jeton-1", "Autre nom", "nain")).toBe(p.ids[1]);
    p.soiree.connecter(p.ids[1], true, p.heure());
    expect(p.vue().joueurs.find((j) => j.id === p.ids[1])).toMatchObject({ enLigne: true, nom: avant.nom, figurine: avant.figurine, points: avant.points });
  });
  it("une coupure de moins de quatre secondes ne se voit pas", () => {
    const p = monter(2, 2, 3);
    p.soiree.connecter(p.ids[1], false, p.heure());
    p.avancer(GRACE_MS - 500);
    p.soiree.connecter(p.ids[1], true, p.heure());
    p.avancer(GRACE_MS + 500);
    expect(p.vue().joueurs.every((j) => j.enLigne)).toBe(true);
  });
  it("le grand écran perdu met la soirée en pause, son retour la relance là où elle était", () => {
    const p = monter(4, 1, 4);
    p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 3, epreuves: ["quiz"] } });
    p.soiree.geste(p.ids[0], { type: "lancer" });
    p.jusqua(() => p.soiree.phase === "jeu");
    p.avancer(2000);
    p.soiree.ecran(false, p.heure());
    p.avancer(GRACE_ECRAN_MS + 300);
    expect(p.vue().pause).toBe("ecran");
    const reste = p.vue().reste;
    p.avancer(60_000);
    expect(p.vue().reste).toBe(reste);
    p.soiree.ecran(true, p.heure());
    expect(p.vue().pause).toBeNull();
    expect(p.jusqua(() => p.soiree.phase === "souvenir")).toBe(true);
  });
  it("l'hôte parti, la main passe à un autre humain", () => {
    const p = monter(6, 2, 3);
    p.soiree.connecter(p.ids[0], false, p.heure());
    p.avancer(21_000);
    expect(p.soiree.hote).toBe(p.ids[1]);
  });
  it("tous les téléphones coupés en pleine épreuve : aucune épreuve ne reste bloquée", () => {
    for (const e of IDS_EPREUVES) {
      const p = monter(9, 3, 0);
      p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 3, epreuves: [e] } });
      p.soiree.geste(p.ids[0], { type: "lancer" });
      p.jusqua(() => p.soiree.phase === "jeu");
      for (const id of p.ids) p.soiree.connecter(id, false, p.heure());
      expect(p.jusqua(() => p.soiree.phase === "bilan", 240_000), e).toBe(true);
    }
  });
  it("quelqu'un arrive en cours de route avec les points du dernier", () => {
    const p = monter(7, 1, 4);
    p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 3, epreuves: ["qui", "quiz"], surprises: false } });
    p.soiree.geste(p.ids[0], { type: "lancer" });
    p.jusqua(() => p.soiree.phase === "bilan");
    const mini = Math.min(...p.vue().joueurs.map((j) => j.points!));
    const id = p.soiree.rejoindre("tard", "Retard", "durag");
    p.soiree.connecter(id, true, p.heure());
    expect(p.vue().joueurs.find((j) => j.id === id)!.points).toBe(mini);
    expect(p.jusqua(() => p.soiree.phase === "souvenir")).toBe(true);
  });
  it("quelqu'un arrive pendant une épreuve, l'épreuve continue sans lui", () => {
    for (const e of IDS_EPREUVES) {
      const p = monter(8, 1, 4);
      p.soiree.geste(p.ids[0], { type: "regler", reglages: { nombre: 3, epreuves: [e] } });
      p.soiree.geste(p.ids[0], { type: "lancer" });
      p.jusqua(() => p.soiree.phase === "jeu");
      const id = p.soiree.rejoindre("tard", "Retard", "durag");
      p.soiree.connecter(id, true, p.heure());
      p.soiree.vueDe(id);
      for (const g of [{ type: "reponse", choix: 0 }, { type: "avancer", tenu: true, n: 1 }, { type: "sortir" }, { type: "voter", id }, { type: "aiguille", position: 5, valide: true }, { type: "entree", x: 1, z: 0, n: 1, appuis: [0, 0] }] as never[]) p.soiree.geste(id, g);
      expect(p.jusqua(() => p.soiree.phase === "souvenir"), e).toBe(true);
    }
  });
});

describe("les droits", () => {
  it("seul l'hôte règle, lance, passe et met en pause", () => {
    const p = monter(1, 2, 2);
    p.soiree.geste(p.ids[1], { type: "regler", reglages: { nombre: 6 } });
    p.soiree.geste(p.ids[1], { type: "lancer" });
    expect(p.vue()).toMatchObject({ phase: "salon", reglages: { nombre: 4 } });
    p.soiree.geste(p.ids[0], { type: "lancer" });
    p.soiree.geste(p.ids[1], { type: "pause", oui: true });
    expect(p.vue().pause).toBeNull();
  });
  it("douze joueurs au plus, pas deux fois le même pseudo", () => {
    const p = monter(1, 2, 9);
    p.soiree.rejoindre("x", "joueur 1", "chat");
    expect(p.vue().joueurs.map((j) => j.nom)).toContain("joueur 1 2");
    expect(p.vue().joueurs.length).toBeLessThanOrEqual(12);
    expect(() => { for (let i = 0; i < 5; i++) p.soiree.rejoindre(`y${i}`, "", "nain"); }).toThrow("complète");
  });
  it("l'hôte peut tout passer, à n'importe quel moment", () => {
    for (let s = 1; s < 8; s++) {
      const p = monter(s, 1, 6);
      p.soiree.geste(p.ids[0], { type: "lancer" });
      for (let k = 0; k < 120 && p.soiree.phase !== "souvenir"; k++) {
        p.soiree.geste(p.ids[0], { type: "passer" });
        p.avancer(300);
      }
      expect(p.soiree.phase).toBe("souvenir");
    }
  });
});

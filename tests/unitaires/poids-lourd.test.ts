import { describe, expect, it } from "vitest";
import { creerManette, creerSuivi, emballer, libre, type EntreeEnvoyee, type ImageMelee } from "@/lib/poids-lourd/melee";
import { avancer, creer, enJeu, IDS, lancerObjet, PAS, piloter, type IdLutteur, type Melee } from "@/lib/poids-lourd/regles";

/** Un hasard qui se répète, pour rejouer les mêmes combats. */
function graine(n: number) {
  let a = n;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function jouer(m: Melee, max = 200) {
  while (!m.fini && m.t < max) {
    avancer(m, PAS);
    m.evts.length = 0;
  }
  return m;
}

describe("Le poids lourd : les règles", () => {
  it.each([4, 6, 9])("à %i, un combat dure entre 1 min 30 et 2 min (le PO, 22/12)", (taille) => {
    const durees: number[] = [];
    for (let g = 0; g < 40; g++) {
      const hasard = graine(g * 97 + taille);
      const ids = IDS.map((id) => ({ id, h: hasard() })).sort((a, b) => a.h - b.h).slice(0, taille).map((x) => x.id);
      const m = jouer(creer({ ids, hasard, niveau: 0.45 }));
      expect(m.fini).toBe(true);
      expect(m.ordre).toHaveLength(taille - 1);
      expect(m.lutteurs.map((f) => f.place).sort((a, b) => a - b)).toEqual(ids.map((_, k) => k + 1));
      durees.push(m.t);
    }
    durees.sort((a, b) => a - b);
    expect(durees[20]).toBeGreaterThan(90);
    expect(durees.at(-1)).toBeLessThan(125);
    expect(durees.filter((d) => d >= 90 && d <= 120).length).toBeGreaterThanOrEqual(33);
  });

  it("sortir quelqu'un fait grossir, et une charge tenue pousse plus fort", () => {
    const pousser = (tenue: number) => {
      const m = creer({ ids: ["gorille", "nain"], joueurs: [0, 1], hasard: graine(1) });
      const [a, b] = m.lutteurs;
      Object.assign(a, { x: 0, z: 1.6, angle: Math.PI });
      Object.assign(b, { x: 0, z: 0 });
      a.ent.frappe = true;
      for (let i = 0; i < tenue * 60; i++) avancer(m, PAS);
      a.ent.frappe = false;
      let force = 0;
      for (let i = 0; i < 40; i++) {
        avancer(m, PAS);
        for (const e of m.evts) if (e.type === "choc") force = e.force;
        m.evts.length = 0;
      }
      return force;
    };
    expect(pousser(0.9)).toBeGreaterThan(pousser(0.1));
    expect(pousser(0.1)).toBeGreaterThan(0);

    const m = creer({ ids: ["gorille", "nain", "ours"], joueurs: [0, 1, 2] });
    const [a, b] = m.lutteurs;
    Object.assign(b, { x: 7, dernier: a, dernierT: 4 });
    for (let i = 0; i < 60; i++) avancer(m, PAS);
    expect(b.etat).toBe("dehors");
    expect(a.kg).toBeGreaterThan(124);
    expect(a.sortis).toBe(1);
  });

  it("deux fois la même figurine : chacune ses commandes, l'une peut sortir l'autre", () => {
    const m = creer({ ids: ["chat", "chat", "chat"], joueurs: [0, 2] });
    expect(m.lutteurs.map((f) => [f.k, f.id, !!f.ia])).toEqual([
      [0, "chat", false],
      [1, "chat", true],
      [2, "chat", false],
    ]);
    const [a, , c] = m.lutteurs;
    Object.assign(c, { x: 7, dernier: a, dernierT: 4 });
    for (let i = 0; i < 60; i++) avancer(m, PAS);
    expect(c.etat).toBe("dehors");
    expect(a).toMatchObject({ etat: "libre", sortis: 1 });
  });

  it("l'ordinateur prend la place d'un joueur et la rend", () => {
    const m = creer({ ids: ["chat", "ours"], joueurs: [0] });
    const [chat] = m.lutteurs;
    expect(chat.ia).toBeNull();
    piloter(m, chat, true);
    expect(chat.ia).not.toBeNull();
    piloter(m, chat, false);
    expect(chat.ia).toBeNull();
  });
});

describe("Le poids lourd : les images envoyées", () => {
  it("l'écran retrouve le combat du serveur, entre deux images", () => {
    const ids: IdLutteur[] = [...IDS];
    const m = creer({ ids, hasard: graine(7), niveau: 0.45 });
    const suivi = creerSuivi(ids);
    let recus = 0;
    let envoyes = 0;
    let plusGros = 0;
    for (let n = 0; n < 60 * 60 && !m.fini; n++) {
      avancer(m, PAS);
      if (n === 200) lancerObjet(m, "chaise", 0, 0);
      if (n % 2) continue;
      const ms = 1_000_000 + n * (1000 / 60);
      const texte = emballer(m, ms, 0, m.evts);
      plusGros = Math.max(plusGros, texte.length);
      envoyes += m.evts.length;
      m.evts.length = 0;
      suivi.recevoir(JSON.parse(texte) as ImageMelee, ms);
      const vu = suivi.melee(ms + 70)!.m;
      recus += suivi.evenements().length;
      m.lutteurs.forEach((f, k) => {
        expect(vu.lutteurs[k].x).toBeCloseTo(f.x, 2);
        expect(vu.lutteurs[k].etat).toBe(f.etat);
        expect(vu.lutteurs[k].gros).toBeCloseTo(f.gros, 2);
        expect(vu.lutteurs[k].par?.id).toBe(f.par?.id);
      });
      expect(vu.tuiles.filter((t) => t.tombe).length).toBe(m.tuiles.filter((t) => t.tombe).length);
      expect(vu.objets.length).toBe(m.objets.length);
    }
    expect(m.lutteurs.filter(enJeu).length).toBeLessThan(9);
    expect(recus).toBe(envoyes);
    // Une image reste petite : neuf écrans en reçoivent trente par seconde.
    expect(plusGros).toBeLessThan(4000);
  });

  it("la manette envoie un bouton tout de suite et la direction au plus toutes les 50 ms", () => {
    let t = 0;
    const envois: EntreeEnvoyee[] = [];
    const manette = creerManette((e) => envois.push(e), () => t);
    manette({ x: 1, z: 0, frappe: false, saisir: false });
    t = 10;
    manette({ x: 0, z: 1, frappe: false, saisir: false });
    expect(envois).toHaveLength(1);
    manette({ x: 0, z: 1, frappe: true, saisir: false });
    expect(envois).toHaveLength(2);
    expect(envois[1]).toMatchObject({ x: 0, z: 1, frappe: true, n: 2, appuis: [1, 0] });
    t = 100;
    manette({ x: 0.05, z: 0.99, frappe: true, saisir: false });
    expect(envois).toHaveLength(2);
  });

  it("une figurine libre n'est jamais déjà prise", () => {
    expect(libre(IDS.filter((i) => i !== "ours"))).toBe("ours");
  });
});

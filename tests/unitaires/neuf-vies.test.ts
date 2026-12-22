/** Les neuf vies : les règles, les parcours montés par le pilote, et les murs, toujours dessinés avant d'être touchés. */
import { describe, expect, it } from "vitest";
import { Chantier } from "@/components/neuf-vies/chantier";
import { enMetres, scorePlausible } from "@/lib/neuf-vies/classement";
import { donjon, maison } from "@/components/jeux/ville3d/ville";
import { Partie, PAS, type Evenement } from "@/lib/neuf-vies/jeu";
import { R } from "@/lib/neuf-vies/parcours";

const RIEN = { x: 0, saut: false };
/** Avance de `s` secondes ; rend ce qui est arrivé. */
function avancer(p: Partie, s: number, cmd = RIEN): Evenement[] {
  const tout: Evenement[] = [];
  for (let i = 0; i < s / PAS; i++) {
    p.pas(PAS, cmd);
    tout.push(...p.evts);
    p.evts = [];
  }
  return tout;
}

describe("Les neuf vies : la partie", () => {
  it("la même graine et les mêmes appuis donnent la même partie", () => {
    const [a, b] = [new Partie(12, { pilote: 40 }), new Partie(12, { pilote: 40 })];
    avancer(a, 30);
    avancer(b, 30);
    expect([a.haut, a.c.x, a.c.y, a.sardines]).toEqual([b.haut, b.c.x, b.c.y, b.sardines]);
    expect(a.haut).toBeGreaterThan(20);
  });

  it("sans bouger de la terrasse, où elle monte trois fois moins vite, la brume prend les trois vies, puis c'est fini", () => {
    const p = new Partie(5);
    const evts = avancer(p, 260).filter((e) => e.type === "perdue" || e.type === "fin");
    expect(R.vies).toBe(3);
    expect(evts.map((e) => (e.type === "perdue" ? e.vies : e.type))).toEqual([2, 1, 0, "fin"]);
    expect(p.fini).toBe(true);
    expect(p.haut).toBe(0);
  });

  it("vingt sardines sans tomber rendent une vie ; tomber vide la jauge", () => {
    expect(R.sardines).toBe(20);
    const p = new Partie(5);
    p.vies = 1;
    for (let i = 0; i < R.sardines; i++) {
      p.p.sardines.push({ x: p.c.x, y: p.c.y + 1 });
      avancer(p, 0.1);
    }
    expect([p.vies, p.sardines, p.totalSardines]).toEqual([2, 0, R.sardines]);
    // Toutes ses vies et la jauge pleine : la chute coûte quand même une vie
    p.vies = R.vies;
    p.sardines = R.sardines;
    p.brume = p.c.y + 5;
    const evts = avancer(p, 0.1);
    expect(evts.find((e) => e.type === "perdue")).toMatchObject({ vies: R.vies - 1, sardines: R.sardines });
    expect([p.vies, p.sardines]).toEqual([R.vies - 1, 0]);
  });

  it("l'élan monte quand on resaute à peine posé, plafonne, et retombe dès qu'on s'arrête ; sauter sur place n'en donne pas", () => {
    const p = new Partie(7919, { pilote: 60 });
    const crans = avancer(p, 14).flatMap((e) => (e.type === "elan" ? [e.n] : []));
    expect(crans.slice(0, R.elanMax)).toEqual([1, 2, 3, 4, 5]);
    expect(Math.max(...crans)).toBe(R.elanMax);

    const q = new Partie(3);
    const sauts: Evenement[] = [];
    for (let i = 0; i < 8; i++) sauts.push(...avancer(q, 0.1, { x: 0, saut: true }), ...avancer(q, 0.75));
    expect(sauts.filter((e) => e.type === "saut").length).toBeGreaterThan(4);
    expect(sauts.filter((e) => e.type === "elan")).toEqual([]);
    q.c.elan = 4;
    avancer(q, R.elanPerd + 0.3);
    expect(q.c.elan).toBe(0);
  });

  it("tous les parcours se montent : le pilote ne reste jamais bloqué", () => {
    for (let g = 1; g <= 24; g++) {
      const p = new Partie(g * 7919, { demo: true });
      avancer(p, 60);
      expect(p.haut, `parcours ${g}`).toBeGreaterThan(100);
    }
  });

  it("entre deux murs, le bouton saut suffit : pas besoin de tourner la flèche", () => {
    let essais = 0;
    for (let g = 1; g <= 20; g++) {
      const p = new Partie(g * 37);
      (p as unknown as { brumer: () => void }).brumer = () => {};
      for (let y = 20; y < 400 && !p.p.plats.some((k) => k.puits); y += 20) p.p.prolonger(y);
      const toit = p.p.plats.find((k) => k.puits)!;
      const depart = p.p.plats.find((k) => k.rang === toit.rang - 1)!;
      Object.assign(p.c, { x: depart.x, y: depart.y, sol: depart });
      p.sur = depart;
      p.p.savates = [];
      const arrive = () => p.c.sol !== null && p.c.sol.rang >= toit.rang;
      // Il court vers le premier mur, puis on lâche la flèche : un appui sur saut deux fois par seconde.
      for (let i = 0; i < 14 / PAS && !arrive(); i++) {
        const x = p.c.sol === depart || !(p.c.mur || p.c.bond || p.c.dernierMur) ? toit.puits : 0;
        p.pas(PAS, { x, saut: i % 54 < 9 });
        p.evts = [];
      }
      expect(arrive(), `puits ${g}`).toBe(true);
      essais++;
    }
    expect(essais).toBe(20);
  });
});

/** Les grands dessus d'un volume (plus de 0,2 m², tournés vers le ciel) à cette hauteur : leurs couleurs. */
function dessus(m: { emballer: () => { sommets: Uint8Array; indices: Uint32Array } }, y: number) {
  const { sommets, indices } = m.emballer();
  const v = new DataView(sommets.buffer);
  const surfaces = new Map<string, number>();
  for (let i = 0; i < indices.length; i += 3) {
    const s = [0, 1, 2].map((k) => indices[i + k] * 24);
    if (!s.every((o) => Math.abs(v.getFloat32(o + 4, true) - y) < 0.015 && v.getInt8(o + 13) > 100)) continue;
    const [a, b, c] = s.map((o) => [v.getFloat32(o, true), v.getFloat32(o + 8, true)]);
    const aire = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    const couleur = [16, 17, 18].map((k) => v.getUint8(s[0] + k)).join();
    surfaces.set(couleur, (surfaces.get(couleur) ?? 0) + aire);
  }
  return [...surfaces].filter(([, aire]) => aire > 0.2);
}

describe("Les neuf vies : ce qu'on voit", () => {
  it("aucun toit ne clignote : jamais deux surfaces à la même hauteur", () => {
    for (let g = 1; g <= 12; g++) {
      const place = { x0: -5, x1: 1.4, y0: 10, y1: 16, graine: g * 97, q: g % 4 };
      // La dalle du toit d'une tour est posée à part, à la même hauteur que la tour : la tour s'arrête dessous.
      expect(dessus(donjon({ ...place, c: 1 }, 0.75, { feux: [], lampes: [] }), 16), `tour ${g}`).toHaveLength(0);
      for (const sage of [true, false]) expect(dessus(maison({ ...place, plat: true }, -1.6, { feux: [], lampes: [] }, { sage }), 16), `maison ${g}`).toHaveLength(1);
    }
  });

  it.each([
    ["téléphone", 5.42, 11.7],
    ["ordinateur", 13, 8.1],
  ])("sur %s, un mur solide dans l'image est toujours dessiné", (_, demiL, demiH) => {
    for (const graine of [7, 7919, 31 * 131]) {
      const p = new Partie(graine, { demo: true });
      const chantier = new Chantier(p, () => ({ liberer: () => {} }));
      const cam = { x: 0, y: p.c.y + demiH * 0.13 + 1, demiL, demiH };
      let pire = 0;
      // Comme dans le jeu : la première image bâtit tout ; ensuite, une maison par image, sauf ce qui va se voir.
      for (let image = 0; image < 40 * 30; image++) {
        for (let i = 0; i < 4; i++) p.pas(PAS, RIEN);
        p.evts = [];
        cam.y += (Math.max((p.c.porte?.y1 ?? p.c.y) + demiH * 0.13, p.brume + demiH * 0.62) - cam.y) * (1 - Math.exp(-5 / 30));
        chantier.avancer(cam, image === 0);
        pire = Math.max(pire, chantier.trous(cam));
      }
      expect(p.haut).toBeGreaterThan(60);
      expect(pire, `parcours ${graine}`).toBe(0);
    }
  });
});

describe("Les neuf vies : un score possible", () => {
  it("accepte ce que fait le pilote, le plus rapide de tous", () => {
    for (let g = 1; g <= 6; g++) {
      const p = new Partie(g * 101, { demo: true });
      avancer(p, 45);
      expect(scorePlausible({ hauteur: p.haut, sardines: p.totalSardines, duree: Math.floor(p.t) })).toBe(true);
    }
    expect(scorePlausible({ hauteur: 0, sardines: 0, duree: 0 })).toBe(true);
  });
  it("refuse ce que le jeu ne peut pas produire", () => {
    for (const m of [
      { hauteur: 5000, sardines: 10, duree: 60 },
      { hauteur: 50, sardines: 900, duree: 60 },
      { hauteur: -1, sardines: 0, duree: 10 },
      { hauteur: 10.5, sardines: 0, duree: 10 },
      { hauteur: 10, sardines: 0, duree: 100_000 },
    ])
      expect(scorePlausible(m), JSON.stringify(m)).toBe(false);
  });
  it("écrit les mètres", () => expect(enMetres(1230).replace(/\s/g, " ")).toBe("1 230 m"));
});

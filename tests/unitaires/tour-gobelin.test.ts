/** La tour du Roi gobelin : les règles (or, recrues, améliorations, tour neuve, décrets) et la lecture des sauvegardes. */
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import SPRITES from "@/components/tour-gobelin/sprites.json";
import {
  AMELIORATIONS, DECRETS, METIERS, aGagner, acheter, acheterAmelioration, acheterDecret, ameliorationsDispo, batir, couronnesADepenser,
  couronnesTotales, court, dejaVus, gagner, gainAbsence, lireEtat, metiersOuverts, net, neuf, nombre, prix, prochaineCouronne, prodBase,
  troneOuvert, valeurClic,
} from "@/lib/tour-gobelin/regles";

describe("le début de partie", () => {
  it("un toucher rapporte 1 or, 15 or achètent le premier piocheur", () => {
    const e = neuf();
    expect(valeurClic(e, false)).toBe(1);
    expect(acheter(e, 0)).toBe(false);
    gagner(e, 15);
    expect(acheter(e, 0)).toBe(true);
    expect(e.or).toBe(0);
    expect(prodBase(e)).toBeCloseTo(0.1);
    expect(prix(e, 0)).toBe(Math.ceil(15 * 1.15));
  });

  it("les métiers se dévoilent un par un, à la moitié de leur prix", () => {
    const e = neuf();
    expect(dejaVus(e)).toBe(1);
    gagner(e, 50);
    expect(dejaVus(e)).toBe(2);
    expect(acheter(e, 2)).toBe(false);
  });

  it("les métiers des tours suivantes restent cachés dans la première tour", () => {
    const e = neuf();
    gagner(e, 1e15);
    expect(metiersOuverts(e)).toBe(7);
    expect(dejaVus(e)).toBe(7);
    e.tours = 4;
    expect(metiersOuverts(e)).toBe(METIERS.length);
  });

  it("une amélioration double un métier, une autre double le toucher", () => {
    const e = neuf();
    gagner(e, 1000);
    acheter(e, 0);
    expect(ameliorationsDispo(e).map((u) => u.id)).toEqual(expect.arrayContaining(["c0", "b00"]));
    expect(acheterAmelioration(e, "b00")).not.toBeNull();
    expect(prodBase(e)).toBeCloseTo(0.2);
    expect(acheterAmelioration(e, "c0")).not.toBeNull();
    expect(valeurClic(e, false)).toBe(2);
    expect(acheterAmelioration(e, "c0")).toBeNull();
  });

  it("l'absence rapporte au plus 8 heures de production", () => {
    const e = neuf();
    e.b[1] = 10;
    expect(gainAbsence(e, 10)).toBe(0);
    expect(gainAbsence(e, 3600)).toBeCloseTo(36_000);
    expect(gainAbsence(e, 48 * 3600)).toBeCloseTo(10 * 8 * 3600);
  });
});

describe("la tour neuve", () => {
  it("les couronnes suivent la racine cubique de l'or gagné, en milliards", () => {
    expect(couronnesTotales(0)).toBe(0);
    expect(couronnesTotales(1e9)).toBe(1);
    expect(couronnesTotales(8e9)).toBe(2);
    expect(couronnesTotales(1e12)).toBe(10);
  });

  it("on repart de zéro avec les couronnes, qui donnent +1 % chacune", () => {
    const e = neuf();
    expect(troneOuvert(e)).toBe(false);
    gagner(e, 1e12);
    e.b[1] = 100;
    expect(troneOuvert(e)).toBe(true);
    expect(aGagner(e)).toBe(10);
    expect(prochaineCouronne(e).reste).toBeCloseTo(11 ** 3 * 1e9 - 1e12);
    const r = batir(e)!;
    expect(r.gain).toBe(10);
    expect(r.etat.or).toBe(0);
    expect(r.etat.b.every((n) => n === 0)).toBe(true);
    expect(r.etat.tours).toBe(1);
    expect(r.etat.vie).toBe(1e12);
    expect(aGagner(r.etat)).toBe(0);
    expect(batir(r.etat)).toBeNull();
    r.etat.b[1] = 100;
    expect(prodBase(r.etat)).toBeCloseTo(100 * 1.1);
  });

  it("les décrets se paient en couronnes, dans l'ordre de l'arbre, et restent après une tour neuve", () => {
    const e = neuf();
    gagner(e, 27e9);
    const t = batir(e)!.etat;
    expect(t.couronnes).toBe(3);
    expect(acheterDecret(t, "d2")).toBeNull();
    expect(acheterDecret(t, "d1")).not.toBeNull();
    expect(valeurClic(t, false)).toBe(3);
    expect(acheterDecret(t, "d2")).toBeNull();
    expect(couronnesADepenser(t)).toBe(2);
    gagner(t, 64e9 - 27e9);
    const t2 = batir(t)!.etat;
    expect(acheterDecret(t2, "d2")).not.toBeNull();
    gagner(t2, 125e9 - 64e9);
    const t3 = batir(t2)!.etat;
    expect(t3.decrets).toEqual(["d1", "d2"]);
    expect(t3.b[0]).toBe(10);
  });

  it("chaque décret a un coût et des prérequis qui existent", () => {
    for (const d of DECRETS) for (const r of d.req) expect(DECRETS.some((x) => x.id === r)).toBe(true);
    expect(new Set(AMELIORATIONS.map((u) => u.id)).size).toBe(AMELIORATIONS.length);
  });
});

describe("les sauvegardes", () => {
  it("une sauvegarde abîmée ou trafiquée est lue sans casser", () => {
    expect(lireEtat(null)).toBeNull();
    expect(lireEtat({ or: 5 })).toBeNull();
    const e = lireEtat({ b: [3, "x", -2], or: -4, up: ["b00", "inconnue", "b00"], decrets: ["d1", "d99"], tours: 2.7, total: 50 })!;
    expect(e.b.slice(0, 3)).toEqual([3, 0, 0]);
    expect(e.b).toHaveLength(METIERS.length);
    expect(e.or).toBe(0);
    expect(e.up).toEqual(["b00"]);
    expect(e.decrets).toEqual(["d1"]);
    expect(e.tours).toBe(2);
    expect(e.vie).toBe(50);
  });
});

describe("les nombres", () => {
  it("s'écrivent en mots, sans zéros inutiles dans les prix", () => {
    expect(nombre(12345)).toBe("12 345");
    expect(nombre(1.4e6)).toBe("1,400 million");
    expect(net(1.4e6)).toBe("1,4 million");
    expect(net(20e6)).toBe("20 millions");
    expect(nombre(1e12)).toBe("1,000 billion");
    expect(court(12_345)).toBe("12,3 k");
    expect(court(4.56e9)).toBe("4,56 Md");
  });
});

describe("les images des gobelins", () => {
  it("chaque métier a son buste et ses porteurs, le Roi ses humeurs, les piocheurs leurs trois temps, le trésor ses quatre tailles, et chaque image existe", () => {
    const attendus = [
      ...METIERS.map((_, k) => `buste-${k}`),
      ...METIERS.slice(1).flatMap((_, i) => [`porte-${i + 1}-0`, `porte-${i + 1}-1`]),
      ...[0, 1, 2, 3].flatMap((v) => [0, 1, 2].map((j) => `pioche-${v}-${j}`)),
      ...["0", "1", "2", "rire", "colere"].map((r) => `roi-${r}`),
      ...[0, 1, 2, 3].map((n) => `tresor-${n}`),
    ];
    for (const nom of attendus) {
      const s = (SPRITES as Record<string, { l: number; h: number; cx: number; pied: number; v: string }>)[nom];
      expect(s, nom).toBeDefined();
      expect(s.l * s.h, nom).toBeGreaterThan(0);
      expect(existsSync(path.join(process.cwd(), "public/jeux/tour-gobelin/gobelins", `${nom}.webp`)), nom).toBe(true);
    }
  });
});

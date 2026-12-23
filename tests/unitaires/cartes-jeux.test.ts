import { describe, expect, it } from "vitest";
import { cartesJeux, estNouveau } from "@/components/jeux/cartes";
import type { WidgetContratDTO } from "@/lib/contrat";

const vide: WidgetContratDTO = { contrat: null, aReconnaitre: null, aTrancher: null, eu: null, nbMissions: 0 };

describe("les affiches des jeux", () => {
  it("un visiteur ne voit pas le contrat ; tous les autres jeux se jouent sans compte", () => {
    const cartes = cartesJeux({ connecte: false, contrat: null });
    expect(cartes.map((c) => c.id)).toEqual(["course", "lucarne", "poids", "bal", "plus", "neuf", "tour", "balance", "etage", "file", "nain", "tierlist"]);
    expect(cartes.find((c) => c.id === "file")).toMatchObject({ href: "/jouer/file", etat: null, direct: true });
    expect(cartes.find((c) => c.id === "course")).toMatchObject({ href: "/jeux/course-du-rat", joueurs: "Seul", seul: true });
    expect(cartes.find((c) => c.id === "etage")).toMatchObject({ href: "/jouer/etage", joueurs: "1 à 8" });
    expect(cartes.find((c) => c.id === "plus")).toMatchObject({ href: "/jeux/plus-ou-moins", joueurs: "Seul", seul: true });
    expect(cartes.at(-1)).toMatchObject({ href: "/tierlist", seul: true });
  });

  it("chaque affiche dit à combien on joue", () => {
    for (const c of cartesJeux({ connecte: true, contrat: vide })) expect(c.joueurs, c.id).not.toBe("");
  });

  it("un membre voit le contrat ; sans mission dans la pile, il propose d'en écrire un", () => {
    const cartes = cartesJeux({ connecte: true, contrat: vide });
    expect(cartes.map((c) => c.id)).toEqual(["contrat", "course", "lucarne", "poids", "bal", "plus", "neuf", "tour", "balance", "etage", "file", "nain", "tierlist"]);
    expect(cartes[0]).toMatchObject({ etat: "Écrire un contrat", aToi: false });
    expect(cartesJeux({ connecte: true, contrat: { ...vide, nbMissions: 3 } })[0].etat).toBe("Demander un contrat");
  });

  it("ce qui attend passe devant", () => {
    const aTrancher = { id: "a" } as unknown as WidgetContratDTO["aTrancher"];
    const cartes = cartesJeux({ connecte: true, contrat: { ...vide, aTrancher } });
    expect(cartes[0]).toMatchObject({ id: "contrat", etat: "À toi de voter", aToi: true });
  });

  it("un jeu est « Nouveau » deux semaines, à l'heure de Paris, puis l'étiquette s'en va toute seule", () => {
    // Arrivé le 22/12 : du 22/12 au 4/1 compris.
    expect(estNouveau("bal", new Date("2026-12-21T22:59:00Z"))).toBe(false);
    expect(estNouveau("bal", new Date("2026-12-21T23:01:00Z"))).toBe(true);
    expect(estNouveau("bal", new Date("2027-01-04T22:59:00Z"))).toBe(true);
    expect(estNouveau("bal", new Date("2027-01-04T23:01:00Z"))).toBe(false);
    expect(estNouveau("course", new Date("2026-12-23T12:00:00Z"))).toBe(false);
    const nouveaux = (date: string) => cartesJeux({ connecte: true, contrat: vide, date: new Date(date) }).filter((c) => c.nouveau).map((c) => c.id);
    expect(nouveaux("2026-12-23T12:00:00Z")).toEqual(["poids", "bal", "plus", "neuf", "tour"]);
    expect(nouveaux("2027-01-05T12:00:00Z")).toEqual(["tour"]);
    expect(nouveaux("2027-02-01T12:00:00Z")).toEqual([]);
  });
});

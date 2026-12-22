import { describe, expect, test } from "vitest";
import { actionDe, donnerTouche, ecrireTouche, lireTables, lireTouche, TOUCHES_DEPART } from "@/components/jeux/touches";

describe("lire une touche", () => {
  test("la lettre écrite sur la touche compte, clavier français ou anglais", () => {
    expect(lireTouche({ key: "q", code: "KeyA" })).toBe("Q");
    expect(lireTouche({ key: "a", code: "KeyA" })).toBe("A");
    expect(lireTouche({ key: "M", code: "Semicolon" })).toBe("M");
    expect(lireTouche({ key: ",", code: "KeyM" })).toBe(",");
  });
  test("les chiffres du haut d'un clavier français, sans Maj, sont bien des chiffres", () => {
    expect(lireTouche({ key: "&", code: "Digit1" })).toBe("1");
    expect(lireTouche({ key: "é", code: "Digit2" })).toBe("2");
    expect(lireTouche({ key: "3", code: "Numpad3" })).toBe("3");
  });
  test("un alphabet non latin joue aux mêmes places", () => expect(lireTouche({ key: "ф", code: "KeyA" })).toBe("A"));
  test("les touches réservées ne se prennent pas", () => {
    for (const key of ["Escape", "Tab", "Meta", "Control", "Alt", "F5", "Dead"]) expect(lireTouche({ key, code: key })).toBeNull();
  });
  test("chaque touche s'écrit", () => {
    expect(ecrireTouche(lireTouche({ key: " ", code: "Space" })!)).toBe("Espace");
    expect(ecrireTouche("ArrowLeft")).toBe("\u2190");
  });
});

describe("changer une touche", () => {
  const depart = TOUCHES_DEPART.lucarne;
  test("une touche libre remplace l'ancienne, qui ne sert plus", () => {
    const t = donnerTouche(depart, "g", 0, "J");
    expect(t.g).toEqual(["J", "Q"]);
    expect(actionDe("lucarne", t, "J")).toBe("g");
    expect(actionDe("lucarne", t, "ArrowLeft")).toBeNull();
  });
  test("une touche déjà prise échange avec l'ancienne : aucune action sans touche, aucun doublon", () => {
    const t = donnerTouche(depart, "saut", 0, "Space");
    expect(t.saut).toEqual(["Space", "Z"]);
    expect(t.frappe).toEqual(["ArrowUp", "K"]);
    const toutes = Object.values(t).flat();
    expect(new Set(toutes).size).toBe(toutes.length);
  });
  test("les touches en plus du départ ne comptent plus une fois les touches changées", () => {
    expect(actionDe("lucarne", depart, "W")).toBe("saut");
    expect(actionDe("lucarne", donnerTouche(depart, "g", 0, "J"), "W")).toBeNull();
  });
});

describe("relire ce qui est gardé", () => {
  test("rien, illisible ou abîmé : les touches de départ", () => {
    for (const brut of [null, "{", "3", '{"quiz":{"0":["1"]}}', '{"quiz":{"0":["1","A"],"1":["1","B"],"2":["3","C"],"3":["4","D"]}}', '{"quiz":{"0":["Escape","A"],"1":["2","B"],"2":["3","C"],"3":["4","D"]}}'])
      expect(lireTables(brut).quiz).toBe(TOUCHES_DEPART.quiz);
  });
  test("un choix valable revient, sans toucher aux autres jeux", () => {
    const course = donnerTouche(TOUCHES_DEPART.course, "haut", 1, "J");
    const l = lireTables(JSON.stringify({ course }));
    expect(l.course).toEqual(course);
    expect(l.lucarne).toBe(TOUCHES_DEPART.lucarne);
  });
});

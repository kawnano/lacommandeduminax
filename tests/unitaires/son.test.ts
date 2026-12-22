import { describe, expect, it } from "vitest";
import { effetDuSalon } from "@/components/balance/sons";
import { ambiancePour } from "@/components/son/ambiances";
import { lireReglages, REGLAGES_PAR_DEFAUT, toutCoupe } from "@/components/son/reglages";
import type { JoueurVue, VueSalon } from "@/lib/balance";

describe("ambiance de chaque page", () => {
  it("une musique par jeu, les Jungles la leur, le reste le comptoir", () => {
    expect(ambiancePour("/")).toBe("comptoir");
    expect(ambiancePour("/profil")).toBe("comptoir");
    expect(ambiancePour("/connexion")).toBe("comptoir");
    expect(ambiancePour("/jeux")).toBe("comptoir");
    expect(ambiancePour("/contrat")).toBe("contrat");
    expect(ambiancePour("/tierlist/12")).toBe("tierlist");
    expect(ambiancePour("/jouer")).toBe("balance");
    expect(ambiancePour("/jouer/ABCD")).toBe("balance");
    expect(ambiancePour("/jouer/file")).toBe("file");
    expect(ambiancePour("/jouer/nain")).toBe("nain");
    expect(ambiancePour("/jouer/etage")).toBe("etage");
    expect(ambiancePour("/jeux/course-du-rat")).toBe("course");
    // Le silence, tant que le PO n'a pas écouté sa musique.
    expect(ambiancePour("/jeux/plus-ou-moins")).toBeNull();
    expect(ambiancePour("/jeux/poids-lourd")).toBe("poids-lourd");
    expect(ambiancePour("/jeux/poids-lourd/ABCD")).toBe("poids-lourd");
    expect(ambiancePour("/jeux/bal-masque")).toBeNull();
    expect(ambiancePour("/jeux/bal-masque/ABCD")).toBeNull();
    expect(ambiancePour("/jeux/neuf-vies")).toBe("neuf-vies");
    expect(ambiancePour("/jeux/lucarne")).toBe("lucarne");
    expect(ambiancePour("/jeux/lucarne/ABCD")).toBe("lucarne");
    expect(ambiancePour("/jungles")).toBe("jungles");
    expect(ambiancePour("/historique/2025")).toBe("jungles");
  });
  it("pas de musique sur la cérémonie ni les récaps (ils ont leurs propres sons)", () => {
    expect(ambiancePour("/ceremonie")).toBeNull();
    expect(ambiancePour("/recap/3")).toBeNull();
    expect(ambiancePour("/recap/bande/2025")).toBeNull();
    expect(ambiancePour("/jungles-bis")).toBe("comptoir");
  });
});

describe("réglages du son", () => {
  it("par défaut, tout est allumé", () => {
    expect(lireReglages(null)).toEqual(REGLAGES_PAR_DEFAUT);
    expect(lireReglages("pas du json")).toEqual(REGLAGES_PAR_DEFAUT);
  });
  it("garde les choix, borne les volumes, répare les valeurs abîmées", () => {
    expect(lireReglages(JSON.stringify({ musique: false, volumeMusique: 3, effets: "oui", volumeEffets: -1 }))).toEqual({
      musique: false,
      volumeMusique: 1,
      effets: REGLAGES_PAR_DEFAUT.effets,
      volumeEffets: 0,
    });
  });
  it("« tout coupé » quand ni musique ni effets ne s'entendent", () => {
    expect(toutCoupe(REGLAGES_PAR_DEFAUT)).toBe(false);
    expect(toutCoupe({ ...REGLAGES_PAR_DEFAUT, musique: false, effets: false })).toBe(true);
    expect(toutCoupe({ ...REGLAGES_PAR_DEFAUT, musique: false, volumeEffets: 0 })).toBe(true);
    expect(toutCoupe({ ...REGLAGES_PAR_DEFAUT, effets: false })).toBe(false);
  });
});

describe("sons du salon de La balance", () => {
  const joueur = (id: string, pose = false): JoueurVue => ({ id, nom: id, figurine: "nain", couleur: 0, enLigne: true, hote: false, score: 0, pose, position: null, points: null });
  const vue = (phase: VueSalon["phase"], joueurs: JoueurVue[], numero = 1): VueSalon =>
    ({
      code: "ABCD",
      moi: "a",
      phase,
      joueurs,
      manche: phase === "attente" ? null : { numero, total: 5, balanceId: "a", carte: { gauche: "x", droite: "y" }, cible: null, indice: null, finLe: null, devins: [], passee: false },
      maintenant: 0,
    }) as unknown as VueSalon;

  it("rien à la première vue", () => {
    expect(effetDuSalon(null, vue("attente", [joueur("a")]))).toBeNull();
  });
  it("quelqu'un arrive, une carte, l'indice, une tête posée, la révélation, la fin", () => {
    expect(effetDuSalon(vue("attente", [joueur("a")]), vue("attente", [joueur("a"), joueur("b")]))).toBe("entree");
    expect(effetDuSalon(vue("attente", [joueur("a")]), vue("indice", [joueur("a")]))).toBe("carte");
    expect(effetDuSalon(vue("indice", [joueur("a")]), vue("poser", [joueur("a")]))).toBe("valider");
    expect(effetDuSalon(vue("poser", [joueur("a"), joueur("b")]), vue("poser", [joueur("a"), joueur("b", true)]))).toBe("pose");
    expect(effetDuSalon(vue("poser", [joueur("a"), joueur("b", true)]), vue("poser", [joueur("a"), joueur("b")]))).toBeNull();
    expect(effetDuSalon(vue("poser", [joueur("a")]), vue("revele", [joueur("a")]))).toBe("revele");
    expect(effetDuSalon(vue("revele", [joueur("a")]), vue("indice", [joueur("a")], 2))).toBe("carte");
    expect(effetDuSalon(vue("revele", [joueur("a")]), vue("fin", [joueur("a")]))).toBe("victoire");
  });
});

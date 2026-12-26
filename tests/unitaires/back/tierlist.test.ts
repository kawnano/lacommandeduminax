/** Tierlist : calculs purs (comparaison, codage) et règles sur une vraie base (création, classement, qui voit quoi, retrait). */
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { FIGURINES_BANDE, aVoirDAbord, coder, comparer, decoder, familleDe, listeNoms, pareil, type CarteDTO, type ClassementDTO } from "@/lib/tierlist";
import { avecBase } from "./outils-base";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }));

const carte = (id: string, genre: CarteDTO["genre"] = "mot", figurine: string | null = null): CarteDTO => ({ id, genre, titre: id, sousTitre: null, figurine, image: null, teinte: 0 });
const qui = (id: string, figurine: string | null = null) => ({ id, nom: id, figurine });

describe("calculs de la tierlist", () => {
  const lignes = ["S", "A", "B", "C", "D"];
  const cartes = [carte("a"), carte("b"), carte("c")];

  it("code un classement en un caractère par carte, et le relit", () => {
    const places = { a: 0, c: 4 };
    expect(coder(cartes, places)).toBe("0-4");
    expect(decoder(cartes, "0-4", 5)).toEqual(places);
    // Une ligne qui n'existe pas, un caractère inconnu ou un code trop court : ignorés.
    expect(decoder(cartes, "9x", 5)).toEqual({});
  });

  it("mesure l'accord entre deux classements", () => {
    expect(pareil({ a: 0, b: 1 }, { a: 0, b: 1 }, 5)).toBe(100);
    expect(pareil({ a: 0 }, { a: 4 }, 5)).toBe(0);
    expect(pareil({ a: 0 }, { b: 1 }, 5)).toBeNull();
  });

  it("trouve la moyenne, le plus gros débat, le jumeau et l'opposé", () => {
    const moi: ClassementDTO = { personne: qui("moi"), places: { a: 0, b: 1, c: 2 }, aveugle: false };
    const autres: ClassementDTO[] = [
      { personne: qui("parrain"), places: { a: 0, b: 1, c: 3 }, aveugle: false },
      { personne: qui("ours"), places: { a: 4, b: 1, c: 2 }, aveugle: false },
    ];
    const c = comparer({ cartes, lignes }, moi, autres);
    expect(c.nb).toBe(3);
    expect(c.moyenne).toEqual({ a: 1, b: 1, c: 2 });
    expect(c.debat?.carteId).toBe("a");
    expect(c.debat?.haut).toMatchObject({ ligne: 0, qui: [qui("moi"), qui("parrain")] });
    expect(c.debat?.bas).toMatchObject({ ligne: 4, qui: [qui("ours")] });
    expect(c.proches.map((p) => p.personne.id)).toEqual(["parrain", "ours"]);
    expect(listeNoms(c.debat!.haut.qui, "moi")).toBe("toi et parrain");
  });

  it("repère ceux qui se mettent eux-mêmes en haut", () => {
    const bande = [carte("x", "bande", "parrain"), carte("y", "bande", "ours")];
    const c = comparer({ cartes: bande, lignes }, null, [
      { personne: qui("u1", "parrain"), places: { x: 0, y: 3 }, aveugle: false },
      { personne: qui("u2", "ours"), places: { x: 0, y: 2 }, aveugle: false },
    ]);
    expect(c.sansComplexe.map((p) => p.id)).toEqual(["u1"]);
  });

  it("montre d'abord l'ami du lien, sinon l'auteur, sinon le dernier à l'avoir faite", () => {
    const c = (id: string, places: ClassementDTO["places"] = { a: 0 }): ClassementDTO => ({ personne: qui(id), places, aveugle: false });
    const [ours, chat, vide] = [c("ours"), c("chat"), c("vide", {})];
    const autres = [ours, chat, vide];
    const lien = c("lien");
    expect(aVoirDAbord("moi", "ours", false, autres, { de: "chat" }, null)).toBe(chat);
    expect(aVoirDAbord("moi", "ours", true, autres, {}, null)).toBe(ours);
    expect(aVoirDAbord("moi", null, false, autres, {}, null)).toBe(chat);
    // Un classement vide ou un compte inconnu dans le lien : on retombe sur l'auteur.
    expect(aVoirDAbord("moi", "ours", false, autres, { de: "vide" }, null)).toBe(ours);
    expect(aVoirDAbord("moi", "ours", false, autres, { de: "inconnu" }, null)).toBe(ours);
    expect(aVoirDAbord("moi", "ours", false, autres, { p: "0" }, lien)).toBe(lien);
    // La sienne : son lien, ou la tierlist qu'on a créée et faite. Pas encore faite : les autres d'abord.
    expect(aVoirDAbord("moi", "ours", true, autres, { de: "moi" }, null)).toBeNull();
    expect(aVoirDAbord("moi", "moi", true, autres, {}, null)).toBeNull();
    expect(aVoirDAbord("moi", "moi", false, autres, {}, null)).toBe(chat);
    expect(aVoirDAbord("moi", "ours", false, [], {}, null)).toBeNull();
  });

  it("range une tierlist dans son rayon", () => {
    expect(familleDe([{ genre: "bande" }, { genre: "bande" }])).toBe("Les membres");
    expect(familleDe([{ genre: "oeuvre", type: "album" }, { genre: "oeuvre", type: "anime" }, { genre: "oeuvre", type: "album" }])).toBe("Musique");
    expect(familleDe([{ genre: "mot" }])).toBe("En vrac");
    expect(familleDe([{ genre: "bande" }, { genre: "personne" }])).toBe("Les membres");
  });
});

describe.skipIf(!avecBase)("tierlist (base réelle)", async () => {
  const { eq, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const { compteDepuisJeton } = await import("@/server/session");
  const { creerSession } = await import("@/server/auth/sessions");
  const comptes = await import("@/server/auth/comptes");
  const service = await import("@/server/tierlist/service");

  const s = randomBytes(3).toString("hex");
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `t${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return (await compteDepuisJeton(await creerSession(cree.donnees.compteId)))!;
  }
  const [ana, ben] = [await compteDeTest("ana"), await compteDeTest("ben")];
  const entree = (titre: string) =>
    service.schemaTierlist.parse({
      titre,
      lignes: 0,
      cartes: [{ genre: "bande", figurine: "parrain" }, { genre: "bande", figurine: "ours" }, { genre: "mot", titre: "Tacos" }, { genre: "mot", titre: "Grec" }, { genre: "mot", titre: "tacos" }],
    });
  const ids: string[] = [];

  afterAll(async () => {
    for (const id of ids) await db().delete(schema.tierlist).where(eq(schema.tierlist.id, id));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    await fermerBase();
  });

  it("refuse une entrée invalide (titre vide, figurine inconnue, trop peu de cartes)", () => {
    const base = { titre: "x", lignes: 0, cartes: [] as unknown[] };
    expect(service.schemaTierlist.safeParse({ ...base, titre: "   " }).success).toBe(false);
    expect(service.schemaTierlist.safeParse({ ...base, cartes: [{ genre: "bande", figurine: "inconnu" }] }).success).toBe(false);
    expect(service.schemaTierlist.safeParse({ ...base, cartes: [{ genre: "mot", titre: "a" }] }).success).toBe(false);
    expect(service.schemaTierlist.safeParse({ ...base, cartes: [{ genre: "oeuvre", cle: "http://ailleurs.com/x" }, 1, 2, 3] }).success).toBe(false);
  });

  it("crée sans compte, sans doublon, et la liste à tout le monde", async () => {
    const { id, cle } = await service.creer(entree(`Sans compte ${s}`), null);
    ids.push(id);
    expect(cle).toBeTruthy();
    const t = await service.lire(id);
    expect(t.auteur).toBeNull();
    expect(t.cartes.map((c) => c.titre)).toEqual(["Le Parrain", "L'Ours", "Tacos", "Grec"]);
    expect(t.lignes).toEqual(["S", "A", "B", "C", "D"]);
    expect((await service.lister(null)).some((x) => x.id === id)).toBe(true);
  });

  it("liste les tierlists d'un auteur seulement (profil : Mes Tierlists)", async () => {
    const a = await service.creer(entree(`De Ana ${s}`), ana.id);
    const b = await service.creer(entree(`De Ben ${s}`), ben.id);
    ids.push(a.id, b.id);
    const siennes = await service.lister(ana.id, undefined, ana.id);
    expect(siennes.map((x) => x.id)).toContain(a.id);
    expect(siennes.map((x) => x.id)).not.toContain(b.id);
    expect(siennes.every((x) => x.deMoi)).toBe(true);
  });

  it("met en avant la même tierlist sur les membres que la liste, avec le même nombre de personnes", async () => {
    for (const moi of [null, ana.id]) {
      const attendue = (await service.lister(moi)).find((x) => x.famille === "Les membres");
      const vue = await service.surLesMembres(moi !== null);
      expect(vue).toEqual(attendue ? { id: attendue.id, titre: attendue.titre, nbClassements: attendue.nbClassements } : null);
    }
    const { id } = await service.creer({ ...entree(`Que la bande ${s}`), cartes: ["parrain", "ours", "chat", "nain"].map((figurine) => ({ genre: "bande" as const, figurine })) }, ana.id);
    ids.push(id);
    await service.classer(id, ben.id, {}, false);
    expect(await service.surLesMembres(false)).toMatchObject({ id, nbClassements: 1 });
  });

  it("garde le classement d'un compte et ne montre ceux des autres qu'aux comptes", async () => {
    const { id, cle } = await service.creer(entree(`Avec compte ${s}`), ana.id);
    expect(cle).toBeNull();
    ids.push(id);
    const t = await service.lire(id);
    const [parrain, ours, tacos] = t.cartes;
    await service.classer(id, ana.id, { [parrain.id]: 0, [ours.id]: 4 }, false);
    await service.classer(id, ben.id, { [parrain.id]: 1, [tacos.id]: 2 }, true);
    // Refait : remplace.
    await service.classer(id, ben.id, { [parrain.id]: 0 }, false);
    await expect(service.classer(id, ben.id, { [parrain.id]: 5 }, false)).rejects.toMatchObject({ code: "INVALIDE" });
    await expect(service.classer(id, ben.id, { "pas-une-carte": 0 }, false)).rejects.toMatchObject({ code: "INVALIDE" });

    const visiteur = await service.page(id, null, null);
    expect(visiteur.autres).toEqual([]);
    expect(visiteur.monClassement).toBeNull();
    expect(visiteur.dAbord).toBeNull();
    // Par le lien d'un ami, un visiteur lit ce classement-là, et aucun autre.
    const invite = await service.page(id, null, null, { de: ana.id });
    expect(invite.dAbord).toMatchObject({ personne: { nom: `ana${s}` }, places: { [parrain.id]: 0, [ours.id]: 4 } });
    expect(invite.autres).toEqual([]);
    expect((await service.page(id, null, null, { de: "n'importe quoi" })).dAbord).toBeNull();
    expect((await service.page(id, null, null, { p: "0-1-" })).dAbord).toMatchObject({ personne: { nom: "Un ami" }, places: { [parrain.id]: 0, [tacos.id]: 1 } });
    // Écrit pour d'autres cartes : ignoré.
    expect((await service.page(id, null, null, { p: "0-1" })).dAbord).toBeNull();

    const pourBen = await service.page(id, ben, null);
    expect(pourBen.monClassement?.places).toEqual({ [parrain.id]: 0 });
    expect(pourBen.dAbord?.personne.nom).toBe(`ana${s}`);
    expect(pourBen.autres.map((a) => a.personne.nom)).toEqual([`ana${s}`]);
    expect(pourBen.peutRetirer).toBe(false);
    expect((await service.page(id, ana, null)).peutRetirer).toBe(true);
    expect(t.nbClassements).toBe(0);
    expect((await service.lire(id)).nbClassements).toBe(2);
  });

  it("réagit au classement d'un ami : une réaction par personne, des mots, jamais à la sienne", async () => {
    const r = await import("@/server/tierlist/reactions");
    const { importer, schemaImport } = await import("@/server/tierlist/import");
    const { id } = await service.creer(entree(`À réagir ${s}`), ana.id);
    ids.push(id);
    // Pas encore classée : rien à quoi réagir.
    await expect(r.reagir(id, ana.id, "aime", ben.id)).rejects.toMatchObject({ code: "INTROUVABLE" });
    const [carte] = (await service.lire(id)).cartes;
    await service.classer(id, ana.id, { [carte.id]: 0 }, false);
    await r.reagir(id, ana.id, "aime", ben.id);
    await r.reagir(id, ana.id, "nul", ben.id);
    await expect(r.reagir(id, ana.id, "aime", ana.id)).rejects.toMatchObject({ code: "INTERDIT" });
    const motBen = await r.ecrire(id, ana.id, r.schemaMot.parse("  Je conteste  "), ben.id);
    await r.ecrire(id, ana.id, "Tant pis", ana.id);
    let e = (await r.lireEchanges(id))[ana.id];
    expect(e.reactions).toMatchObject([{ de: { id: ben.id }, valeur: "nul" }]);
    expect(e.mots.map((m) => m.texte)).toEqual(["Je conteste", "Tant pis"]);
    // Le mot d'un autre ne s'efface pas, sauf par l'admin ; le sien, si.
    await r.effacer(motBen, ana);
    expect((await r.lireEchanges(id))[ana.id].mots).toHaveLength(2);
    await r.effacer(motBen, { ...ana, adminSite: true });
    await r.reagir(id, ana.id, null, ben.id);
    e = (await r.lireEchanges(id))[ana.id];
    expect(e).toMatchObject({ reactions: [], mots: [{ texte: "Tant pis" }] });

    // Une ancienne tierlist importée : son classement n'a pas de compte, on y réagit quand même, et ça survit à un nouvel import.
    const fichier = schemaImport.parse({ tierlists: [{ origine: `reagir-${s}`, reservee: true, titre: `Vieille ${s}`, faitLe: "2024-12-14T03:02:00.000Z", auteur: { nom: "Ours", figurine: "ours" }, lignes: ["S", "A"], cartes: [{ titre: "Un", ligne: 0 }, { titre: "Deux", ligne: 1 }] }] });
    await importer(fichier);
    const vieille = (await service.lister(ana.id)).find((x) => x.titre === `Vieille ${s}`)!;
    ids.push(vieille.id);
    const importe = async () => (await service.page(vieille.id, ben, null)).autres[0].personne.id;
    await r.reagir(vieille.id, await importe(), "aime", ben.id);
    await r.reagir(vieille.id, await importe(), "nul", ben.id);
    await importer(fichier);
    expect((await r.lireEchanges(vieille.id))[await importe()].reactions).toMatchObject([{ de: { id: ben.id }, valeur: "nul" }]);
  });

  it("se retire par son auteur seulement, puis disparaît", async () => {
    const { id } = await service.creer(entree(`À retirer ${s}`), ana.id);
    ids.push(id);
    await expect(service.retirer(id, ben)).rejects.toMatchObject({ code: "INTERDIT" });
    await service.retirer(id, ana);
    await expect(service.lire(id)).rejects.toMatchObject({ code: "INTROUVABLE" });
    expect((await service.lister(null)).some((x) => x.id === id)).toBe(false);
  });

  it("quelqu'un d'autre : une figurine et un nom ; deux personnes peuvent porter la même", async () => {
    const personne = (figurine: string, titre: string) => ({ genre: "personne", figurine, titre });
    const { id, cle } = await service.creer(
      service.schemaTierlist.parse({ titre: `Avec du monde ${s}`, lignes: 0, cartes: [personne("base", "  La   voisine "), personne("base", "Le cousin"), personne("base", "le cousin"), personne("fee", "La prof"), { genre: "bande", figurine: "ours" }] }),
      null,
    );
    ids.push(id);
    const { cartes } = await service.lire(id);
    // Le nom écrit est gardé (jamais remplacé par le surnom de la figurine) ; un doublon ne compte qu'une fois.
    expect(cartes.map((c) => [c.genre, c.figurine, c.titre])).toEqual([["personne", "base", "La voisine"], ["personne", "base", "Le cousin"], ["personne", "fee", "La prof"], ["bande", "ours", "L'Ours"]]);
    // Un membre et une personne sur la même figurine cohabitent.
    const apres = await service.modifierCartes(id, service.schemaChangement.parse({ ajouter: [personne("ours", "Tonton")], retirer: [] }), null, cle);
    expect(apres.filter((c) => c.figurine === "ours").map((c) => c.titre)).toEqual(["L'Ours", "Tonton"]);
    const seule = (c: unknown) => service.schemaChangement.safeParse({ ajouter: [c], retirer: [] }).success;
    // Une figurine faite pour elle : son id est gardé tel quel, un id hors des listes est refusé.
    const avecFaite = await service.modifierCartes(id, service.schemaChangement.parse({ ajouter: [personne("rapide.76423", "Mamie")], retirer: [] }), null, cle);
    expect(avecFaite.find((c) => c.titre === "Mamie")?.figurine).toBe("rapide.76423");
    expect(seule(personne("rapide.99999", "Mamie"))).toBe(false);
    expect(seule(personne("inconnue", "Tonton"))).toBe(false);
    expect(seule(personne("base", "   "))).toBe(false);
    expect(seule(personne("base", "x".repeat(21)))).toBe(false);
  });

  it("importe d'anciennes tierlists : réservées aux comptes, sans doublon, sans casser les classements", async () => {
    const { importer, schemaImport } = await import("@/server/tierlist/import");
    const t = {
      origine: `test:${s}`,
      titre: `Ancienne ${s}`,
      faitLe: "2024-12-14T04:02:00+01:00",
      auteur: { nom: `Ancien${s}`, figurine: "ours" },
      reservee: true,
      lignes: ["S", "A", "F"],
      cartes: [{ figurine: "parrain", ligne: 0 }, { figurine: "ours", ligne: 2 }, { titre: "Tacos", ligne: 1 }],
    };
    const lireFichier = (x: unknown) => schemaImport.parse({ tierlists: [x] });
    expect(await importer(lireFichier(t))).toEqual({ creees: 1, misesAJour: 0 });

    const liste = (await service.lister(ana.id)).find((x) => x.titre === t.titre)!;
    ids.push(liste.id);
    expect(liste).toMatchObject({ creeLe: "2024-12-14T03:02:00.000Z", nbClassements: 1, auteur: { nom: t.auteur.nom, figurine: "ours" } });
    // Sans compte : ni dans la liste, ni par son adresse.
    expect((await service.lister(null)).some((x) => x.id === liste.id)).toBe(false);
    await expect(service.page(liste.id, null, null)).rejects.toMatchObject({ code: "INTROUVABLE" });
    await expect(service.lire(liste.id)).rejects.toMatchObject({ code: "INTROUVABLE" });

    // Le classement de l'époque se compare à celui des comptes.
    const [parrain, ours, tacos] = (await service.page(liste.id, ana, null)).tierlist.cartes;
    await service.classer(liste.id, ana.id, { [parrain.id]: 1, [ours.id]: 0 }, false);
    const pourBen = await service.page(liste.id, ben, null);
    expect(pourBen.autres.map((a) => [a.personne.nom, a.places])).toEqual([
      [t.auteur.nom, { [parrain.id]: 0, [ours.id]: 2, [tacos.id]: 1 }],
      [`ana${s}`, { [parrain.id]: 1, [ours.id]: 0 }],
    ]);
    expect(pourBen.peutModifier).toBe(false);

    // Réimporter corrigé : même tierlist, mêmes cartes, le classement d'Ana reste.
    expect(await importer(lireFichier({ ...t, titre: `Corrigée ${s}`, cartes: [{ figurine: "parrain", ligne: 1 }, { figurine: "ours", ligne: 2 }, { titre: "Grec", ligne: 1 }] }))).toEqual({ creees: 0, misesAJour: 1 });
    const apres = await service.page(liste.id, ana, null);
    expect(apres.tierlist).toMatchObject({ titre: `Corrigée ${s}`, nbClassements: 2 });
    expect(apres.tierlist.cartes.map((c) => c.titre)).toEqual(["Le Parrain", "L'Ours", "Grec"]);
    expect(apres.monClassement?.places).toEqual({ [parrain.id]: 1, [ours.id]: 0 });
    expect(apres.autres[0].places[parrain.id]).toBe(1);

    // Un fichier faux est refusé en entier.
    const refuse = (x: object) => schemaImport.safeParse({ tierlists: [{ ...t, ...x }] }).success;
    expect(refuse({ cartes: [{ figurine: "parrain", ligne: 3 }] })).toBe(false);
    expect(refuse({ cartes: [{ figurine: "inconnue", ligne: 0 }] })).toBe(false);
    expect(refuse({ cartes: [{ titre: "Tacos", ligne: 0 }, { titre: "tacos", ligne: 1 }] })).toBe(false);
    expect(schemaImport.safeParse({ tierlists: [t, t] }).success).toBe(false);
  });

  it("change ses cartes : l'auteur, ou l'appareil qui l'a créée sans compte, jamais les autres", async () => {
    const changement = (ajouter: unknown[], retirer: string[]) => service.schemaChangement.parse({ ajouter, retirer });
    // Sans compte : la clé rendue à la création suffit, une autre clé non.
    const { id, cle } = await service.creer(entree(`À changer ${s}`), null);
    ids.push(id);
    const avant = await service.lire(id);
    await expect(service.modifierCartes(id, changement([{ genre: "mot", titre: "Kebab" }], []), null, "mauvaise-cle")).rejects.toMatchObject({ code: "INTERDIT" });
    await expect(service.modifierCartes(id, changement([{ genre: "mot", titre: "Kebab" }], []), ben, null)).rejects.toMatchObject({ code: "INTERDIT" });
    const apres = await service.modifierCartes(id, changement([{ genre: "mot", titre: "Kebab" }, { genre: "bande", figurine: avant.cartes[0].figurine! }], [avant.cartes[3].id]), null, cle);
    expect(apres.map((c) => c.titre)).toEqual([avant.cartes[0].titre, avant.cartes[1].titre, "Tacos", "Kebab"]);
    // Jamais moins de 4 cartes.
    await expect(service.modifierCartes(id, changement([], [apres[0].id]), null, cle)).rejects.toMatchObject({ code: "INVALIDE" });

    // Avec un compte : son auteur, et le classement perd la carte enlevée.
    const { id: id2 } = await service.creer(entree(`À changer aussi ${s}`), ana.id);
    ids.push(id2);
    const t = await service.lire(id2);
    await service.classer(id2, ben.id, { [t.cartes[0].id]: 0, [t.cartes[1].id]: 2 }, false);
    await expect(service.modifierCartes(id2, changement([], [t.cartes[0].id]), ben, null)).rejects.toMatchObject({ code: "INTERDIT" });
    await service.modifierCartes(id2, changement([{ genre: "bande", figurine: FIGURINES_BANDE.find((f) => !t.cartes.some((c) => c.figurine === f))! }], [t.cartes[0].id]), ana, null);
    const pourBen = await service.page(id2, ben, null);
    expect(pourBen.monClassement?.places).toEqual({ [t.cartes[1].id]: 2 });
    expect(pourBen.peutModifier).toBe(false);
    expect((await service.page(id2, ana, null)).peutModifier).toBe(true);
  });

  it("refuse un identifiant qui n'en est pas un", async () => {
    await expect(service.lire("../etc")).rejects.toMatchObject({ code: "INTROUVABLE" });
  });
});

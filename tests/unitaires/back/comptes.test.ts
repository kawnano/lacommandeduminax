/** Comptes sur une vraie base : inscription, connexion, sessions, réinitialisation, organisation. */
import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { avecBase } from "./outils-base";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }));

describe.skipIf(!avecBase)("comptes (base réelle)", async () => {
  const { eq, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const { idCommunaute } = await import("@/server/communaute");
  const { compteDepuisJeton, empreinteJeton } = await import("@/server/session");
  const { creerSession } = await import("@/server/auth/sessions");
  const { viderLimiteur } = await import("@/server/auth/limiteur");
  const c = await import("@/server/auth/comptes");

  const s = randomBytes(3).toString("hex");
  const pseudo = (nom: string) => `T${nom}${s}`;
  const MDP = "mot-de-passe-solide";
  let ip = 0;
  const nouvelleIp = () => `10.0.0.${++ip}-${s}`;

  async function inscrit(nom: string, mdp = MDP) {
    const r = await c.inscrireAvecMotDePasse({ pseudo: pseudo(nom), motDePasse: mdp }, nouvelleIp());
    if (!r.ok) throw new Error(r.message);
    return r.donnees.compteId;
  }
  async function connecte(compteId: string) {
    return (await compteDepuisJeton(await creerSession(compteId)))!;
  }

  beforeEach(() => viderLimiteur());
  afterAll(async () => {
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    await fermerBase();
  });

  it("inscrit sans e-mail et ajoute à la communauté", async () => {
    const id = await inscrit("ami");
    const [m] = await db().select().from(schema.membre).where(eq(schema.membre.compteId, id));
    expect(m.groupeId).toBe(await idCommunaute());
    expect(m.role).toBe("membre");
    const [ligne] = await db().select().from(schema.compte).where(eq(schema.compte.id, id));
    expect(ligne.identifiant).toBe(`tami${s}`);
    expect(ligne.motDePasseHash?.startsWith("$argon2id$")).toBe(true);
  });

  it("refuse un pseudo déjà pris, même écrit autrement", async () => {
    await inscrit("pris");
    const r = await c.inscrireAvecMotDePasse({ pseudo: pseudo("PRIS"), motDePasse: MDP }, nouvelleIp());
    expect(!r.ok && r.erreur).toBe("IDENTIFIANT_PRIS");
  });

  it("dit pendant la saisie qu'un pseudo est pris ; au-delà de 60 questions, ne répond plus", async () => {
    const ip = nouvelleIp();
    await inscrit("saisi");
    expect(await c.pseudoLibre(pseudo("SAISI"), ip)).toBe(false);
    expect(await c.pseudoLibre(pseudo("libre"), ip)).toBe(true);
    for (let i = 0; i < 60; i++) await c.pseudoLibre(pseudo("libre"), ip);
    expect(await c.pseudoLibre(pseudo("SAISI"), ip)).toBe(true);
  });

  it("refuse le champ piège et plus de 15 inscriptions par heure depuis une même adresse", async () => {
    const piege = await c.inscrireAvecMotDePasse({ pseudo: pseudo("robot"), motDePasse: MDP, piege: "x" }, nouvelleIp());
    expect(piege.ok).toBe(false);
    const meme = nouvelleIp();
    for (let i = 0; i < 15; i++) expect((await c.inscrireAvecMotDePasse({ pseudo: pseudo(`l${i}`), motDePasse: MDP }, meme)).ok).toBe(true);
    const r = await c.inscrireAvecMotDePasse({ pseudo: pseudo("l99"), motDePasse: MDP }, meme);
    expect(!r.ok && r.erreur).toBe("TROP_DE_TENTATIVES");
  });

  it("refuse un mot de passe trop simple ou égal au pseudo", async () => {
    const r = await c.inscrireAvecMotDePasse({ pseudo: pseudo("simple"), motDePasse: "12345678" }, nouvelleIp());
    expect(r.ok).toBe(false);
    const r2 = await c.inscrireAvecMotDePasse({ pseudo: pseudo("simple"), motDePasse: pseudo("simple") }, nouvelleIp());
    expect(r2.ok).toBe(false);
  });

  it("connecte avec le bon mot de passe, sans dire si le pseudo existe", async () => {
    const id = await inscrit("cnx");
    const r = await c.connecterAvecMotDePasse({ identifiant: pseudo("Cnx"), motDePasse: MDP }, nouvelleIp());
    expect(r.ok && r.donnees.compteId).toBe(id);
    const faux = await c.connecterAvecMotDePasse({ identifiant: pseudo("cnx"), motDePasse: "mauvais" }, nouvelleIp());
    const inconnu = await c.connecterAvecMotDePasse({ identifiant: pseudo("personne"), motDePasse: MDP }, nouvelleIp());
    expect(!faux.ok && faux.message).toBe(!inconnu.ok && inconnu.message);
  });

  it("fait attendre après 5 échecs, même avec le bon mot de passe ensuite", async () => {
    await inscrit("lent");
    for (let i = 0; i < 5; i++) await c.connecterAvecMotDePasse({ identifiant: pseudo("lent"), motDePasse: "non" }, nouvelleIp());
    const r = await c.connecterAvecMotDePasse({ identifiant: pseudo("lent"), motDePasse: MDP }, nouvelleIp());
    expect(!r.ok && r.erreur).toBe("TROP_DE_TENTATIVES");
  });

  it("prolonge une session qui approche de son expiration, refuse une session expirée", async () => {
    const id = await inscrit("sess");
    const jeton = randomBytes(32).toString("base64url");
    await db().insert(schema.session).values({ id: empreinteJeton(jeton), compteId: id, expireLe: new Date(Date.now() + 86_400_000) });
    expect((await compteDepuisJeton(jeton))?.id).toBe(id);
    const [apres] = await db().select().from(schema.session).where(eq(schema.session.id, empreinteJeton(jeton)));
    expect(apres.expireLe.getTime()).toBeGreaterThan(Date.now() + 29 * 86_400_000);
    await db().update(schema.session).set({ expireLe: new Date(Date.now() - 1) }).where(eq(schema.session.id, empreinteJeton(jeton)));
    expect(await compteDepuisJeton(jeton)).toBeNull();
  });

  it("retire de la base les sessions expirées quand quelqu'un se connecte, jamais les autres", async () => {
    const id = await inscrit("menage");
    const encoreValable = await creerSession(id);
    const expiree = empreinteJeton(randomBytes(32).toString("base64url"));
    await db().insert(schema.session).values({ id: expiree, compteId: id, expireLe: new Date(Date.now() - 1000) });
    const nouvelle = await creerSession(id);
    const restantes = (await db().select({ id: schema.session.id }).from(schema.session).where(eq(schema.session.compteId, id))).map((s) => s.id);
    expect(restantes).not.toContain(expiree);
    expect(restantes).toEqual(expect.arrayContaining([empreinteJeton(encoreValable), empreinteJeton(nouvelle)]));
  });

  it("change le mot de passe en demandant l'ancien et ferme les autres sessions", async () => {
    const id = await inscrit("chg");
    const autre = await creerSession(id);
    const courant = await creerSession(id);
    const moi = (await compteDepuisJeton(courant))!;
    expect((await c.changerMotDePasse(moi, { actuel: "faux", nouveau: "nouveau-mdp-1" })).ok).toBe(false);
    expect((await c.changerMotDePasse(moi, { actuel: MDP, nouveau: "12345678" })).ok).toBe(false);
    expect((await c.changerMotDePasse(moi, { actuel: MDP, nouveau: "nouveau-mdp-1" }, courant)).ok).toBe(true);
    expect(await compteDepuisJeton(autre)).toBeNull();
    expect((await compteDepuisJeton(courant))?.id).toBe(id);
    expect((await c.connecterAvecMotDePasse({ identifiant: pseudo("chg"), motDePasse: "nouveau-mdp-1" }, nouvelleIp())).ok).toBe(true);
  });

  it("réinitialise par un lien à usage unique créé par un organisateur", async () => {
    const orgaId = await inscrit("orga");
    await db().update(schema.membre).set({ role: "organisateur" }).where(eq(schema.membre.compteId, orgaId));
    const amiId = await inscrit("oubli");
    const sessionAmi = await creerSession(amiId);
    const orga = await connecte(orgaId);

    expect((await c.creerLienReinitialisation(orga, orgaId)).ok).toBe(false); // pas sur soi
    const lien = await c.creerLienReinitialisation(orga, amiId);
    if (!lien.ok) throw new Error();
    const jeton = lien.donnees.url.split("#")[1];
    expect(lien.donnees.url).toContain("/reinitialiser#");
    const [stocke] = await db().select().from(schema.reinitialisation).where(eq(schema.reinitialisation.compteId, amiId));
    expect(stocke.id).toBe(empreinteJeton(jeton)); // seule l'empreinte est en base

    expect((await c.utiliserReinitialisation(jeton, "tout-nouveau-mdp", nouvelleIp())).ok).toBe(true);
    expect(await compteDepuisJeton(sessionAmi)).toBeNull();
    const encore = await c.utiliserReinitialisation(jeton, "encore-un-autre", nouvelleIp());
    expect(!encore.ok && encore.erreur).toBe("LIEN_EXPIRE");
    expect((await c.connecterAvecMotDePasse({ identifiant: pseudo("oubli"), motDePasse: "tout-nouveau-mdp" }, nouvelleIp())).ok).toBe(true);
    // Le membre voit qui a réinitialisé son compte.
    const moi = await c.moiDepuisId(amiId);
    expect(moi?.derniereReinitialisation?.par).toBe(pseudo("orga"));
  });

  it("un organisateur n'agit pas sur un autre organisateur ; l'administrateur, si", async () => {
    const o1 = await inscrit("o1");
    const o2 = await inscrit("o2");
    const adm = await inscrit("adm");
    await db().update(schema.membre).set({ role: "organisateur" }).where(eq(schema.membre.compteId, o2));
    await db().update(schema.compte).set({ adminSite: true }).where(eq(schema.compte.id, adm));
    const r = await c.creerLienReinitialisation(await connecte(o1), o2);
    expect(!r.ok && r.erreur).toBe("INTERDIT");
    expect((await c.changerActivation(await connecte(o1), o2, false)).ok).toBe(false);
    expect((await c.creerLienReinitialisation(await connecte(adm), o2)).ok).toBe(true);
  });

  it("des essais simultanés ne contournent pas la limite de connexion", async () => {
    await inscrit("rafale");
    const essais = await Promise.all(
      Array.from({ length: 40 }, () => c.connecterAvecMotDePasse({ identifiant: pseudo("rafale"), motDePasse: "faux" }, nouvelleIp())),
    );
    // Une seule vérification à la fois : les autres sont refusées sans calcul.
    expect(essais.filter((r) => !r.ok && r.erreur === "INVALIDE").length).toBeLessThanOrEqual(5);
    for (let i = 0; i < 5; i++) await c.connecterAvecMotDePasse({ identifiant: pseudo("rafale"), motDePasse: "faux" }, nouvelleIp());
    const bon = await c.connecterAvecMotDePasse({ identifiant: pseudo("rafale"), motDePasse: MDP }, nouvelleIp());
    expect(!bon.ok && bon.erreur).toBe("TROP_DE_TENTATIVES");
  });

  it("des amis qui partagent une connexion se connectent tous (les réussites ne comptent pas comme échecs)", async () => {
    const meme = nouvelleIp();
    const ids = [];
    for (let i = 0; i < 25; i++) ids.push(await c.creerCompte({ identifiant: `tpart${i}${s}`, nomAffiche: `part${i}${s}`, motDePasseHash: await (await import("@/server/auth/motdepasse")).hacherMotDePasse(MDP) }));
    for (let i = 0; i < 25; i++) {
      const r = await c.connecterAvecMotDePasse({ identifiant: `tpart${i}${s}`, motDePasse: MDP }, meme);
      expect(r.ok).toBe(true);
    }
  });

  it("un compte sans mot de passe n'en crée un qu'avec une connexion récente", async () => {
    const r = await c.creerCompte({ identifiant: `tsansmdp${s}`, nomAffiche: "sans" });
    if (!r.ok) throw new Error();
    const jeton = await creerSession(r.donnees.compteId);
    await db().update(schema.session).set({ creeLe: new Date(Date.now() - 3_600_000) }).where(eq(schema.session.id, empreinteJeton(jeton)));
    const ancien = (await compteDepuisJeton(jeton))!;
    const refus = await c.changerMotDePasse(ancien, { nouveau: "un-mdp-tout-neuf" });
    expect(!refus.ok && refus.erreur).toBe("INTERDIT");
    const recent = (await compteDepuisJeton(await creerSession(r.donnees.compteId)))!;
    expect((await c.changerMotDePasse(recent, { nouveau: "un-mdp-tout-neuf" })).ok).toBe(true);
  });

  it("refuse un nom affiché qui se confond avec un autre compte, et retire les caractères invisibles", async () => {
    const a = await inscrit("nomA");
    await inscrit("nomB");
    const r = await c.modifierNom(a, pseudo("NOMB"));
    expect(r.ok).toBe(false);
    expect((await c.modifierNom(a, "Nouveau\u202Enom\u200B")).ok).toBe(true);
    const [ligne] = await db().select().from(schema.compte).where(eq(schema.compte.id, a));
    expect(ligne.nomAffiche).toBe("Nouveaunom");
  });

  it("refuse un lien expiré", async () => {
    const orgaId = await inscrit("orga2");
    const amiId = await inscrit("exp");
    const lien = await c.creerLienReinitialisation(await connecte(orgaId), amiId);
    if (!lien.ok) throw new Error();
    await db().update(schema.reinitialisation).set({ expireLe: new Date(Date.now() - 1) }).where(eq(schema.reinitialisation.compteId, amiId));
    expect((await c.utiliserReinitialisation(lien.donnees.url.split("#")[1], "peu-importe-1", nouvelleIp())).ok).toBe(false);
  });

  it("désactive un compte : sessions fermées, connexion refusée ; jamais l'administrateur", async () => {
    const orgaId = await inscrit("orga3");
    const cibleId = await inscrit("cible");
    const sessionCible = await creerSession(cibleId);
    const orga = await connecte(orgaId);
    expect((await c.changerActivation(orga, cibleId, false)).ok).toBe(true);
    expect(await compteDepuisJeton(sessionCible)).toBeNull();
    const r = await c.connecterAvecMotDePasse({ identifiant: pseudo("cible"), motDePasse: MDP }, nouvelleIp());
    expect(!r.ok && r.erreur).toBe("COMPTE_DESACTIVE");
    const adminId = await inscrit("admin");
    await db().update(schema.compte).set({ adminSite: true }).where(eq(schema.compte.id, adminId));
    expect((await c.changerActivation(orga, adminId, false)).ok).toBe(false);
    expect((await c.changerActivation(orga, cibleId, true)).ok).toBe(true);
  });

  it("ne retire pas la dernière passkey d'un compte sans mot de passe", async () => {
    const r = await c.creerCompte({ identifiant: `tpk${s}`, nomAffiche: "pk" });
    if (!r.ok) throw new Error();
    await db().insert(schema.passkey).values({ id: `cle-${s}`, compteId: r.donnees.compteId, clePublique: new Uint8Array([1]), nom: "Téléphone" });
    const refus = await c.supprimerPasskey(r.donnees.compteId, `cle-${s}`);
    expect(!refus.ok && refus.erreur).toBe("INTERDIT");
    const moi = await c.moiDepuisId(r.donnees.compteId);
    expect(moi?.aMotDePasse).toBe(false);
    expect(moi?.passkeys).toEqual([{ id: `cle-${s}`, nom: "Téléphone", creeLe: expect.any(String) }]);
  });

  it("liste les comptes avec leur rôle", async () => {
    const id = await inscrit("liste");
    const liste = await c.listeComptes();
    const moi = liste.find((x) => x.compteId === id);
    expect(moi).toMatchObject({ role: "membre", desactive: false, adminSite: false });
    expect(Object.keys(moi!)).not.toContain("motDePasseHash");
  });
});

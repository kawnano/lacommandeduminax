import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gt, isNotNull, isNull, ne } from "drizzle-orm";
import type { CompteAdminDTO, Id, LienReinitialisationDTO, MoiDTO, Resultat, Role } from "@/lib/types";
import { compte, membre, passkey, reinitialisation } from "../../../db/schema";
import { idCommunaute } from "../communaute";
import { db } from "../db";
import { estFigurine } from "@/lib/figurines";
import { avecFigurine, colonnesFigurine } from "../figurine";
import { echec, ok } from "../resultat";
import { effacerReponsesCompte } from "../reponses/service";
import { empreinteJeton, type CompteConnecte } from "../session";
import { identifiantDepuisPseudo, identifiantValide } from "./identifiant";
import { attenteRestante, consommer, ECHECS_AVANT_ATTENTE, effacerEchecs, noterEchec, rembourser, retirerEchec } from "./limiteur";
import type { PgTransaction } from "drizzle-orm/pg-core";
import { hacherMotDePasse, motDePasseTropSimple, verifierMotDePasse } from "./motdepasse";
import { configurationSite } from "./requete";
import { fermerToutesLesSessions, nouveauJeton } from "./sessions";

/**
 * Comptes : inscription ouverte (sans e-mail), connexion par mot de passe, profil,
 * réinitialisation par un organisateur, désactivation. Ces fonctions ne touchent pas aux cookies :
 * les actions serveur ouvrent ou ferment la session selon le résultat.
 */

const INSCRIPTIONS_PAR_HEURE = 15; // une bande réunie sur le même wifi (9 personnes et plus) doit pouvoir s'inscrire
const DUREE_LIEN_MS = 24 * 3600_000;
/** Le pseudo vient d'être pris par une autre inscription simultanée ? */
const estIdentifiantPris = (e: unknown) => {
  const cause = (e as { cause?: { code?: string; constraint_name?: string } } | null)?.cause;
  return cause?.code === "23505" && cause.constraint_name === "compte_identifiant_unique";
};

const MDP_TROP_SIMPLE = { motDePasse: "Trop simple : évite les suites connues et ton pseudo." };

/** Retire les caractères invisibles (contrôle, format, inversion de sens) et les espaces en trop. */
export function nettoyerNom(nom: string): string {
  return nom.replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim();
}

// --- Inscription -------------------------------------------------------------------

/** Vérifie le pseudo et la limite d'inscriptions de cette adresse IP. */
export function preparerInscription(pseudo: string, ip: string): Resultat<{ identifiant: string; nomAffiche: string }> {
  const nomAffiche = nettoyerNom(pseudo);
  const identifiant = identifiantDepuisPseudo(nomAffiche);
  if (!identifiantValide(identifiant) || nomAffiche.length > 40) {
    return echec("INVALIDE", "Pseudo invalide.", { pseudo: "De 2 à 30 lettres ou chiffres." });
  }
  if (!consommer(`inscription:${ip}`, INSCRIPTIONS_PAR_HEURE, 3_600_000)) {
    return echec("TROP_DE_TENTATIVES", "Trop d'inscriptions depuis cette connexion. Réessaie dans une heure.");
  }
  return ok({ identifiant, nomAffiche });
}

/** Libre si aucun compte n'a ce pseudo, ni un nom affiché qui se confond avec lui. */
export async function identifiantLibre(identifiant: string): Promise<boolean> {
  const lignes = await db().select({ identifiant: compte.identifiant, nomAffiche: compte.nomAffiche }).from(compte);
  return !lignes.some((l) => l.identifiant === identifiant || identifiantDepuisPseudo(l.nomAffiche) === identifiant);
}

const PSEUDOS_ESSAYES = 60;

/** La même question, posée pendant la saisie : limitée par adresse, et « libre » au-delà (l'inscription vérifie de toute façon). */
export async function pseudoLibre(pseudo: string, ip: string): Promise<boolean> {
  const identifiant = identifiantDepuisPseudo(nettoyerNom(pseudo));
  if (!identifiantValide(identifiant) || !consommer(`pseudo:${ip}`, PSEUDOS_ESSAYES, 600_000)) return true;
  return identifiantLibre(identifiant);
}

/** Crée le compte et l'ajoute à la communauté. `id` permet de fixer l'id (inscription par passkey). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Transaction = PgTransaction<any, any, any>;

export async function creerCompte(
  entree: { id?: string; identifiant: string; nomAffiche: string; motDePasseHash?: string | null },
  /** Travail à faire dans la même transaction (ex. enregistrer la passkey) : tout ou rien. */
  apres?: (tx: Transaction, compteId: Id) => Promise<void>,
): Promise<Resultat<{ compteId: Id }>> {
  const groupeId = await idCommunaute();
  try {
    const compteId = await db().transaction(async (tx) => {
      const [ligne] = await tx
        .insert(compte)
        .values({
          id: entree.id ?? randomUUID(),
          identifiant: entree.identifiant,
          nomAffiche: entree.nomAffiche,
          motDePasseHash: entree.motDePasseHash ?? null,
        })
        .returning({ id: compte.id });
      await tx.insert(membre).values({ groupeId, compteId: ligne.id, role: "membre" });
      if (apres) await apres(tx, ligne.id);
      return ligne.id;
    });
    return ok({ compteId });
  } catch (e) {
    if (estIdentifiantPris(e)) return echec("IDENTIFIANT_PRIS", "Ce pseudo est déjà pris.", { pseudo: "Déjà pris." });
    throw e;
  }
}

export async function inscrireAvecMotDePasse(
  entree: { pseudo: string; motDePasse: string; piege?: string },
  ip: string,
): Promise<Resultat<{ compteId: Id }>> {
  if (entree.piege) return echec("INVALIDE", "Inscription refusée."); // champ invisible rempli : un robot
  const prep = preparerInscription(entree.pseudo, ip);
  if (!prep.ok) return prep;
  if (motDePasseTropSimple(entree.motDePasse, prep.donnees.identifiant)) {
    return echec("INVALIDE", "Mot de passe trop simple.", MDP_TROP_SIMPLE);
  }
  if (!(await identifiantLibre(prep.donnees.identifiant))) {
    return echec("IDENTIFIANT_PRIS", "Ce pseudo est déjà pris.", { pseudo: "Déjà pris." });
  }
  return creerCompte({ ...prep.donnees, motDePasseHash: await hacherMotDePasse(entree.motDePasse) });
}

// --- Connexion ---------------------------------------------------------------------

/** Une seule vérification à la fois par pseudo : des milliers d'essais simultanés ne passent pas. */
const verificationsEnCours = new Set<string>();

export async function connecterAvecMotDePasse(
  entree: { identifiant: string; motDePasse: string },
  ip: string,
): Promise<Resultat<{ compteId: Id }>> {
  const identifiant = identifiantDepuisPseudo(entree.identifiant);
  const clePseudo = `connexion:${identifiant}`;
  const cleIp = `connexion-ip:${ip}`;
  const attente = Math.max(attenteRestante(clePseudo), attenteRestante(cleIp));
  if (attente > 0) {
    return echec("TROP_DE_TENTATIVES", `Trop d'essais. Réessaie dans ${Math.ceil(attente / 1000)} secondes.`);
  }
  if (verificationsEnCours.has(clePseudo)) return echec("TROP_DE_TENTATIVES", "Une connexion est déjà en cours. Réessaie.");
  verificationsEnCours.add(clePseudo);
  try {
    // L'essai est compté avant la vérification ; il n'est effacé que si le mot de passe est bon.
    noterEchec(clePseudo);
    const commeEchecIp = noterEchecIp(cleIp);
    const [ligne] = identifiantValide(identifiant)
      ? await db()
          .select({ id: compte.id, motDePasseHash: compte.motDePasseHash, desactiveLe: compte.desactiveLe })
          .from(compte)
          .where(eq(compte.identifiant, identifiant))
      : [];
    const bon = await verifierMotDePasse(ligne?.motDePasseHash, entree.motDePasse);
    if (!ligne || !bon) return echec("INVALIDE", "Pseudo ou mot de passe incorrect.");
    // Le compteur du pseudo s'efface ; sur l'adresse, seul cet essai réussi est retiré :
    // les échecs précédents continuent de freiner les essais sur d'autres pseudos.
    effacerEchecs(clePseudo);
    if (commeEchecIp) retirerEchec(cleIp);
    else rembourser(`${cleIp}:tolerance`);
    if (ligne.desactiveLe) return echec("COMPTE_DESACTIVE", "Ce compte est désactivé.");
    return ok({ compteId: ligne.id });
  } finally {
    verificationsEnCours.delete(clePseudo);
  }
}

/** Une adresse IP n'est freinée qu'après 4 fois plus d'échecs qu'un pseudo. Renvoie true si l'essai compte comme échec. */
function noterEchecIp(cle: string): boolean {
  if (consommer(`${cle}:tolerance`, ECHECS_AVANT_ATTENTE * 3, 3_600_000)) return false;
  noterEchec(cle);
  return true;
}

// --- Profil ------------------------------------------------------------------------

export async function moiDepuisCompte(c: CompteConnecte): Promise<MoiDTO> {
  const base = db();
  const [[ligne], cles, role] = await Promise.all([
    base.select({ motDePasseHash: compte.motDePasseHash, visibleEnLigne: compte.visibleEnLigne, ...colonnesFigurine }).from(compte).where(eq(compte.id, c.id)),
    base.select({ id: passkey.id, nom: passkey.nom, creeLe: passkey.creeLe }).from(passkey).where(eq(passkey.compteId, c.id)).orderBy(asc(passkey.creeLe)),
    roleCommunaute(c.id),
  ]);
  return {
    compteId: c.id,
    nomAffiche: c.nomAffiche,
    figurine: avecFigurine(ligne ?? { figurineChoisie: null, identifiantFigurine: c.identifiant }).figurine,
    derniereReinitialisation: await derniereReinitialisation(c.id),
    identifiant: c.identifiant,
    role: role ?? "membre",
    adminSite: c.adminSite,
    aMotDePasse: Boolean(ligne?.motDePasseHash),
    visibleEnLigne: ligne?.visibleEnLigne ?? true,
    passkeys: cles.map((p) => ({ id: p.id, nom: p.nom, creeLe: p.creeLe.toISOString() })),
  };
}

/** Le dernier lien de réinitialisation utilisé sur ce compte, et qui l'avait créé (visible par le membre). */
async function derniereReinitialisation(compteId: Id): Promise<MoiDTO["derniereReinitialisation"]> {
  const [ligne] = await db()
    .select({ le: reinitialisation.utiliseLe, par: compte.nomAffiche })
    .from(reinitialisation)
    .leftJoin(compte, eq(compte.id, reinitialisation.creeParId))
    .where(and(eq(reinitialisation.compteId, compteId), isNotNull(reinitialisation.utiliseLe)))
    .orderBy(desc(reinitialisation.utiliseLe))
    .limit(1);
  return ligne?.le ? { par: ligne.par ?? "un compte supprimé", le: ligne.le.toISOString() } : null;
}

export async function moiDepuisId(compteId: Id): Promise<MoiDTO | null> {
  const [c] = await db()
    .select({ id: compte.id, identifiant: compte.identifiant, nomAffiche: compte.nomAffiche, adminSite: compte.adminSite })
    .from(compte)
    .where(and(eq(compte.id, compteId), isNull(compte.desactiveLe)));
  return c ? moiDepuisCompte({ ...c, desactive: false, sessionCreeLe: new Date() }) : null;
}

async function roleCommunaute(compteId: Id): Promise<Role | null> {
  const [ligne] = await db()
    .select({ role: membre.role })
    .from(membre)
    .where(and(eq(membre.compteId, compteId), eq(membre.groupeId, await idCommunaute())));
  return ligne?.role ?? null;
}

export async function modifierNom(compteId: Id, nomAffiche: string): Promise<Resultat<null>> {
  const nom = nettoyerNom(nomAffiche);
  if (nom.length < 1 || nom.length > 40) return echec("INVALIDE", "Nom invalide.", { nomAffiche: "De 1 à 40 caractères." });
  // Pas de nom qui se confond avec celui (ou le pseudo) d'un autre compte.
  const forme = identifiantDepuisPseudo(nom);
  const autres = await db()
    .select({ identifiant: compte.identifiant, nomAffiche: compte.nomAffiche })
    .from(compte)
    .where(ne(compte.id, compteId));
  if (autres.some((a) => a.identifiant === forme || identifiantDepuisPseudo(a.nomAffiche) === forme)) {
    return echec("INVALIDE", "Ce nom est déjà utilisé.", { nomAffiche: "Déjà utilisé." });
  }
  await db().update(compte).set({ nomAffiche: nom }).where(eq(compte.id, compteId));
  return ok(null);
}

/**
 * La figurine que choisit un compte (id de `bande.json`, ou « base ») : chacun prend celle qu'il veut,
 * plusieurs comptes peuvent avoir la même (le PO, 17/12). null : celle devinée d'après le pseudo.
 * Une ancienne photo de profil n'est plus jamais montrée (17/12) : on l'oublie au passage.
 */
export async function choisirFigurine(cibleId: Id, figurine: string | null): Promise<Resultat<null>> {
  if (figurine !== null && !estFigurine(figurine)) return echec("INVALIDE", "Figurine introuvable.");
  const [c] = await db().update(compte).set({ figurine, photoId: null }).where(eq(compte.id, cibleId)).returning({ id: compte.id });
  if (!c) return echec("INTROUVABLE", "Compte introuvable.");
  return ok(null);
}

/** Change (ou crée) le mot de passe. S'il en existait un, l'ancien est demandé. Ferme les autres sessions. */
export async function changerMotDePasse(
  auteur: CompteConnecte,
  entree: { actuel?: string; nouveau: string },
  jetonCourant?: string,
): Promise<Resultat<null>> {
  const compteId = auteur.id;
  if (!consommer(`changer-mdp:${compteId}`, 5, 15 * 60_000)) {
    return echec("TROP_DE_TENTATIVES", "Trop d'essais. Réessaie dans un quart d'heure.");
  }
  const [ligne] = await db().select({ h: compte.motDePasseHash, identifiant: compte.identifiant }).from(compte).where(eq(compte.id, compteId));
  if (!ligne) return echec("INTROUVABLE", "Compte introuvable.");
  if (ligne.h && !(await verifierMotDePasse(ligne.h, entree.actuel ?? ""))) {
    return echec("INVALIDE", "Mot de passe actuel incorrect.", { actuel: "Incorrect." });
  }
  // Compte sans mot de passe (passkey seule) : il faut s'être connecté il y a moins de 10 minutes.
  if (!ligne.h && Date.now() - auteur.sessionCreeLe.getTime() > 10 * 60_000) {
    return echec("INTERDIT", "Reconnecte-toi avec ta passkey, puis recommence.");
  }
  if (motDePasseTropSimple(entree.nouveau, ligne.identifiant)) return echec("INVALIDE", "Mot de passe trop simple.", MDP_TROP_SIMPLE);
  await db().update(compte).set({ motDePasseHash: await hacherMotDePasse(entree.nouveau) }).where(eq(compte.id, compteId));
  await fermerToutesLesSessions(compteId, jetonCourant);
  return ok(null);
}

/** Retire une de ses passkeys, sauf si c'est le dernier moyen de se connecter. */
export async function supprimerPasskey(compteId: Id, passkeyId: string): Promise<Resultat<null>> {
  const base = db();
  const [[c], cles] = await Promise.all([
    base.select({ h: compte.motDePasseHash }).from(compte).where(eq(compte.id, compteId)),
    base.select({ id: passkey.id }).from(passkey).where(eq(passkey.compteId, compteId)),
  ]);
  if (!cles.some((k) => k.id === passkeyId)) return echec("INTROUVABLE", "Passkey introuvable.");
  if (!c?.h && cles.length === 1) return echec("INTERDIT", "Ajoute un mot de passe avant de retirer ta dernière passkey.");
  await base.delete(passkey).where(and(eq(passkey.id, passkeyId), eq(passkey.compteId, compteId)));
  return ok(null);
}

// --- Organisation ------------------------------------------------------------------

export async function listeComptes(): Promise<CompteAdminDTO[]> {
  const lignes = await db()
    .select({
      compteId: compte.id,
      nomAffiche: compte.nomAffiche,
      identifiant: compte.identifiant,
      adminSite: compte.adminSite,
      desactiveLe: compte.desactiveLe,
      role: membre.role,
      ...colonnesFigurine,
    })
    .from(compte)
    .leftJoin(membre, and(eq(membre.compteId, compte.id), eq(membre.groupeId, await idCommunaute())))
    .orderBy(asc(compte.nomAffiche));
  return lignes.map(avecFigurine).map(({ desactiveLe, role, ...l }) => ({ ...l, role: role ?? "membre", desactive: desactiveLe !== null }));
}

/** Un organisateur n'agit que sur de simples membres ; l'administrateur, sur tous sauf lui-même. */
async function cibleModifiable(auteur: CompteConnecte, cibleId: Id): Promise<Resultat<{ adminSite: boolean }>> {
  if (cibleId === auteur.id) return echec("INTERDIT", "Impossible sur ton propre compte.");
  const [cible] = await db()
    .select({ adminSite: compte.adminSite, role: membre.role })
    .from(compte)
    .leftJoin(membre, and(eq(membre.compteId, compte.id), eq(membre.groupeId, await idCommunaute())))
    .where(eq(compte.id, cibleId));
  if (!cible) return echec("INTROUVABLE", "Compte introuvable.");
  if (cible.adminSite) return echec("INTERDIT", "Impossible sur le compte de l'administrateur.");
  if (!auteur.adminSite && cible.role !== null && cible.role !== "membre") {
    return echec("INTERDIT", "Seul l'administrateur peut agir sur un organisateur.");
  }
  return ok({ adminSite: cible.adminSite });
}

/** Désactive (ou réactive) un compte ; ses sessions sont fermées. Ses réponses : tâche B4. */
export async function changerActivation(auteur: CompteConnecte, cibleId: Id, actif: boolean): Promise<Resultat<null>> {
  const c = await cibleModifiable(auteur, cibleId);
  if (!c.ok) return c;
  await db().update(compte).set({ desactiveLe: actif ? null : new Date() }).where(eq(compte.id, cibleId));
  if (!actif) {
    await fermerToutesLesSessions(cibleId);
    // Faux compte ou doublon : ses propositions et réponses des éditions en cours disparaissent (secrètes comprises).
    await effacerReponsesCompte(cibleId);
  }
  return ok(null);
}

/** Administrateur seul : nommer ou retirer un organisateur. */
export async function changerRole(auteur: CompteConnecte, cibleId: Id, role: "organisateur" | "membre"): Promise<Resultat<null>> {
  const c = await cibleModifiable(auteur, cibleId);
  if (!c.ok) return c;
  await db()
    .update(membre)
    .set({ role })
    .where(and(eq(membre.compteId, cibleId), eq(membre.groupeId, await idCommunaute())));
  return ok(null);
}

/** Un organisateur crée un lien à usage unique (24 h) ; les liens précédents de ce compte sont annulés. */
export async function creerLienReinitialisation(auteur: CompteConnecte, cibleId: Id): Promise<Resultat<LienReinitialisationDTO>> {
  const c = await cibleModifiable(auteur, cibleId);
  if (!c.ok) return c;
  const jeton = nouveauJeton();
  const expireLe = new Date(Date.now() + DUREE_LIEN_MS);
  await db().transaction(async (tx) => {
    await tx.delete(reinitialisation).where(and(eq(reinitialisation.compteId, cibleId), isNull(reinitialisation.utiliseLe)));
    await tx.insert(reinitialisation).values({ id: empreinteJeton(jeton), compteId: cibleId, creeParId: auteur.id, expireLe });
  });
  // Le jeton est après « # » : il ne part jamais dans les requêtes ni dans les journaux du serveur.
  return ok({ url: `${configurationSite().origine}/reinitialiser#${jeton}`, expireLe: expireLe.toISOString() });
}

/** Utilise un lien : nouveau mot de passe, toutes les sessions fermées, lien consommé. */
export async function utiliserReinitialisation(jeton: string, motDePasse: string, ip: string): Promise<Resultat<{ compteId: Id }>> {
  const expire = echec<{ compteId: Id }>("LIEN_EXPIRE", "Ce lien n'est plus valable. Demande-en un nouveau.");
  if (!consommer(`reinitialisation:${ip}`, 10, 15 * 60_000)) {
    return echec("TROP_DE_TENTATIVES", "Trop d'essais. Réessaie dans un quart d'heure.");
  }
  const id = empreinteJeton(jeton);
  const valable = and(eq(reinitialisation.id, id), isNull(reinitialisation.utiliseLe), gt(reinitialisation.expireLe, new Date()));
  // Le lien est vérifié avant tout calcul coûteux.
  const [lien] = await db()
    .select({ identifiant: compte.identifiant })
    .from(reinitialisation)
    .innerJoin(compte, eq(compte.id, reinitialisation.compteId))
    .where(and(valable, isNull(compte.desactiveLe)));
  if (!lien) return expire;
  if (motDePasseTropSimple(motDePasse, lien.identifiant)) return echec("INVALIDE", "Mot de passe trop simple.", MDP_TROP_SIMPLE);
  const empreinteHash = await hacherMotDePasse(motDePasse);
  const compteId = await db().transaction(async (tx) => {
    const [utilise] = await tx
      .update(reinitialisation)
      .set({ utiliseLe: new Date() })
      .where(valable)
      .returning({ compteId: reinitialisation.compteId });
    if (!utilise) return null;
    const [c] = await tx
      .update(compte)
      .set({ motDePasseHash: empreinteHash })
      .where(and(eq(compte.id, utilise.compteId), isNull(compte.desactiveLe)))
      .returning({ id: compte.id });
    return c?.id ?? null;
  });
  if (!compteId) return expire;
  await fermerToutesLesSessions(compteId);
  return ok({ compteId });
}

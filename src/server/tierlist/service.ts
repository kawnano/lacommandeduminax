import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, asc, count, desc, eq, inArray, isNull, lt } from "drizzle-orm";
import { z } from "zod";
import {
  FIGURINES_BANDE,
  JEUX_DE_LIGNES,
  LONGUEUR_NOM,
  LONGUEUR_TITRE,
  MAX_CARTES,
  MIN_CARTES,
  AMI_INCONNU,
  TEINTES_MOTS,
  aVoirDAbord,
  decoder,
  estFigurinePersonne,
  familleDe,
  type CarteDTO,
  type ClassementDTO,
  type LienTierlist,
  type PageTierlistDTO,
  type PersonneDTO,
  type Places,
  type ResumeTierlistDTO,
  type TierlistDTO,
} from "@/lib/tierlist";
import { figurineActuelle, figurineDuNom, surnomDe } from "@/lib/bande";
import { FIGURINE_BASE, lirePerso } from "@/lib/figurines";
import type { Id } from "@/lib/types";
import { carteTierlist, classementImporte, classementTierlist, compte, oeuvre, tierlist } from "../../../db/schema";
import { ErreurAcces } from "../acces";
import type { CompteConnecte } from "../session";
import { adresseAcceptee } from "../catalogue/adresses";
import { enregistrer, estCleCatalogue } from "../catalogue/service";
import { prenomsBande } from "../bande";
import { db } from "../db";
import { surClassement, surCreation } from "../contrat/service";

/**
 * Tierlist (brief docs/briefs/tierlist.md) : créer, lire, classer, retirer.
 * Tout le monde crée et joue, avec ou sans compte ; un classement n'est gardé que pour un compte,
 * et seuls les comptes voient les classements des autres.
 */

const estUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);

/** L'image d'une œuvre telle que le navigateur la demande : chez nous, lisible sans compte. */
export function imageCarte(brute: string | null): string | null {
  const u = adresseAcceptee(brute);
  return u ? `/api/tierlist/image?u=${encodeURIComponent(u.toString())}` : null;
}

const schemaTitre = z
  .string()
  .transform((t) => t.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1).max(LONGUEUR_TITRE));

const schemaCarte = z.discriminatedUnion("genre", [
  z.object({ genre: z.literal("bande"), figurine: z.string().refine((f) => FIGURINES_BANDE.includes(f)) }),
  z.object({ genre: z.literal("oeuvre"), cle: z.string().min(3).max(300).refine(estCleCatalogue) }),
  z.object({ genre: z.literal("mot"), titre: schemaTitre.pipe(z.string().max(40)) }),
  z.object({ genre: z.literal("personne"), figurine: z.string().refine(estFigurinePersonne), titre: schemaTitre.pipe(z.string().max(LONGUEUR_NOM)) }),
]);

export const schemaTierlist = z.object({
  titre: schemaTitre,
  lignes: z.number().int().min(0).max(JEUX_DE_LIGNES.length - 1),
  cartes: z.array(schemaCarte).min(MIN_CARTES).max(MAX_CARTES),
});

export const schemaChangement = z.object({
  ajouter: z.array(schemaCarte).max(MAX_CARTES),
  retirer: z.array(z.string().max(40)).max(MAX_CARTES),
});

const empreinte = (cle: string) => createHash("sha256").update(cle).digest();

export const schemaPlaces = z.record(z.string().max(40), z.number().int().min(0).max(9));

type LigneCarte = typeof carteTierlist.$inferSelect & { image: string | null; type: string | null };

function carteDTO(c: LigneCarte): CarteDTO {
  const figurine = c.genre === "bande" ? figurineActuelle(prenomsBande(), c.figurine) : null;
  const choisie = c.genre === "personne" ? (estFigurinePersonne(c.figurine) ? c.figurine : FIGURINE_BASE) : figurine;
  return {
    id: c.id,
    genre: c.genre,
    // Le surnom d'aujourd'hui, pas le nom enregistré à la création (les anciennes cartes portaient un prénom).
    titre: figurine ? surnomDe(figurine) : c.titre,
    sousTitre: c.sousTitre,
    figurine: choisie,
    image: c.genre === "oeuvre" ? imageCarte(c.image) : null,
    teinte: c.ordre % TEINTES_MOTS.length,
  };
}

async function cartesDe(ids: Id[]): Promise<LigneCarte[]> {
  if (!ids.length) return [];
  return db()
    .select({
      id: carteTierlist.id,
      tierlistId: carteTierlist.tierlistId,
      ordre: carteTierlist.ordre,
      genre: carteTierlist.genre,
      titre: carteTierlist.titre,
      sousTitre: carteTierlist.sousTitre,
      figurine: carteTierlist.figurine,
      oeuvreId: carteTierlist.oeuvreId,
      image: oeuvre.image,
      type: oeuvre.type,
    })
    .from(carteTierlist)
    .leftJoin(oeuvre, eq(oeuvre.id, carteTierlist.oeuvreId))
    .where(inArray(carteTierlist.tierlistId, ids))
    .orderBy(asc(carteTierlist.ordre));
}

/** Une personne ; sa figurine : celle qu'elle a choisie (ou faite dans l'atelier), sinon celle de son pseudo (prénom ou rôle, `src/lib/bande.ts`). */
export const personne = (p: { id: string; nom: string; figurine: string | null; identifiant?: string | null }): PersonneDTO => {
  const prenoms = prenomsBande();
  const f = lirePerso(p.figurine) ? p.figurine : (figurineActuelle(prenoms, p.figurine) ?? figurineDuNom(prenoms, p.identifiant));
  return { id: p.id, nom: p.nom, figurine: f };
};

// --- Créer -----------------------------------------------------------------------------

/** Crée une tierlist (entrée déjà vérifiée par `schemaTierlist`). `auteurId` vide : sans compte. */
type NouvelleCarte = Omit<typeof carteTierlist.$inferInsert, "tierlistId" | "ordre">;
/** Ce qui rend deux cartes identiques : le même membre, la même œuvre, le même mot, le même nom sur la même figurine. */
const signature = (c: { genre: string; figurine?: string | null; oeuvreId?: Id | null; titre: string }) =>
  c.genre === "bande" ? `bande:${c.figurine}` : c.genre === "oeuvre" ? `oeuvre:${c.oeuvreId}` : c.genre === "personne" ? `personne:${c.figurine}:${c.titre.toLowerCase()}` : `mot:${c.titre.toLowerCase()}`;

/** Prépare les cartes envoyées : relit les œuvres dans le catalogue, enlève les doublons. */
async function preparer(entrees: z.infer<typeof schemaCarte>[]): Promise<NouvelleCarte[]> {
  const cles = entrees.flatMap((c) => (c.genre === "oeuvre" ? [c.cle] : []));
  await enregistrer(cles);
  const oeuvres = cles.length
    ? await db().select({ id: oeuvre.id, cle: oeuvre.cle, titre: oeuvre.titre, sousTitre: oeuvre.sousTitre }).from(oeuvre).where(inArray(oeuvre.cle, cles))
    : [];
  const parCle = new Map(oeuvres.map((o) => [o.cle, o]));
  const vues = new Set<string>();
  const cartes: NouvelleCarte[] = [];
  for (const c of entrees) {
    let carte: NouvelleCarte;
    if (c.genre === "bande") carte = { genre: "bande", titre: surnomDe(c.figurine), figurine: c.figurine };
    else if (c.genre === "mot") carte = { genre: "mot", titre: c.titre };
    else if (c.genre === "personne") carte = { genre: "personne", titre: c.titre, figurine: c.figurine };
    else {
      const o = parCle.get(c.cle);
      if (!o) throw new ErreurAcces("INVALIDE", "Une œuvre est introuvable. Retire-la et recommence.");
      carte = { genre: "oeuvre", titre: o.titre.slice(0, 140), sousTitre: o.sousTitre?.slice(0, 140) ?? null, oeuvreId: o.id };
    }
    const sig = signature(carte);
    if (vues.has(sig)) continue;
    vues.add(sig);
    cartes.push(carte);
  }
  return cartes;
}

/** Crée une tierlist. Sans compte, renvoie aussi la clé qui permettra à cet appareil de la modifier. */
export async function creer(entree: z.infer<typeof schemaTierlist>, auteurId: Id | null): Promise<{ id: Id; cle: string | null }> {
  const cartes = await preparer(entree.cartes);
  if (cartes.length < MIN_CARTES) throw new ErreurAcces("INVALIDE", `Il faut au moins ${MIN_CARTES} cartes différentes.`);
  const cle = auteurId ? null : randomBytes(24).toString("base64url");
  const id = await db().transaction(async (tx) => {
    const [t] = await tx
      .insert(tierlist)
      .values({ titre: entree.titre, lignes: [...JEUX_DE_LIGNES[entree.lignes]], auteurId, cleEdition: cle ? empreinte(cle).toString("hex") : null })
      .returning({ id: tierlist.id });
    await tx.insert(carteTierlist).values(cartes.map((c, ordre) => ({ ...c, ordre, tierlistId: t.id })));
    return t.id;
  });
  if (auteurId) await contratsDuSite(() => surCreation(auteurId, entree.titre));
  return { id, cle };
}

/** Qui peut changer les cartes : l'auteur, l'admin, ou l'appareil qui l'a créée sans compte (sa clé). */
async function verifierModification(id: string, moi: CompteConnecte | null, cle: string | null) {
  if (!estUuid(id)) throw new ErreurAcces("INTROUVABLE", "Tierlist introuvable.");
  const [t] = await db()
    .select({ auteurId: tierlist.auteurId, cleEdition: tierlist.cleEdition })
    .from(tierlist)
    .where(and(eq(tierlist.id, id), isNull(tierlist.retireeLe)));
  if (!t) throw new ErreurAcces("INTROUVABLE", "Tierlist introuvable.");
  if (moi && (moi.adminSite || t.auteurId === moi.id)) return;
  if (!t.auteurId && t.cleEdition && cle) {
    const attendue = Buffer.from(t.cleEdition, "hex");
    const donnee = empreinte(cle);
    if (attendue.length === donnee.length && timingSafeEqual(attendue, donnee)) return;
  }
  throw new ErreurAcces("INTERDIT", "Seul celui qui l'a créée peut changer ses cartes.");
}

/** Ajoute et enlève des cartes. Les classements gardent leurs autres cartes ; une carte enlevée disparaît de partout. */
export async function modifierCartes(id: string, changement: z.infer<typeof schemaChangement>, moi: CompteConnecte | null, cle: string | null): Promise<CarteDTO[]> {
  await verifierModification(id, moi, cle);
  const nouvelles = await preparer(changement.ajouter);
  await db().transaction(async (tx) => {
    const actuelles = await tx.select().from(carteTierlist).where(eq(carteTierlist.tierlistId, id)).orderBy(asc(carteTierlist.ordre));
    const retirer = new Set(changement.retirer);
    const gardees = actuelles.filter((c) => !retirer.has(c.id));
    const deja = new Set(gardees.map(signature));
    const ajout = nouvelles.filter((c) => !deja.has(signature(c)));
    const total = gardees.length + ajout.length;
    if (total < MIN_CARTES) throw new ErreurAcces("INVALIDE", `Il faut garder au moins ${MIN_CARTES} cartes.`);
    if (total > MAX_CARTES) throw new ErreurAcces("INVALIDE", `${MAX_CARTES} cartes au plus.`);
    const enlevees = actuelles.filter((c) => retirer.has(c.id)).map((c) => c.id);
    if (enlevees.length) await tx.delete(carteTierlist).where(inArray(carteTierlist.id, enlevees));
    const suivant = actuelles.reduce((m, c) => Math.max(m, c.ordre), -1) + 1;
    if (ajout.length) await tx.insert(carteTierlist).values(ajout.map((c, i) => ({ ...c, ordre: suivant + i, tierlistId: id })));
  });
  return (await cartesDe([id])).map(carteDTO);
}

// --- Lire ------------------------------------------------------------------------------

async function nombres(ids: Id[]): Promise<Map<Id, number>> {
  if (!ids.length) return new Map();
  const [comptes, importes] = await Promise.all(
    [classementTierlist, classementImporte].map((table) =>
      db().select({ id: table.tierlistId, n: count() }).from(table).where(inArray(table.tierlistId, ids)).groupBy(table.tierlistId),
    ),
  );
  const total = new Map(comptes.map((l) => [l.id, l.n]));
  for (const l of importes) total.set(l.id, (total.get(l.id) ?? 0) + l.n);
  return total;
}

const colonnesTierlist = {
  id: tierlist.id,
  titre: tierlist.titre,
  lignes: tierlist.lignes,
  creeLe: tierlist.creeLe,
  auteurId: compte.id,
  auteurNom: compte.nomAffiche,
  auteurFigurine: compte.figurine,
  importeId: classementImporte.id,
  importeNom: classementImporte.nom,
  importeFigurine: classementImporte.figurine,
};
type LigneTierlist = { auteurId: Id | null; auteurNom: string | null; auteurFigurine: string | null; importeId: Id | null; importeNom: string | null; importeFigurine: string | null };

/** Le compte qui l'a créée, ou l'ami qui l'avait faite ailleurs (tierlist importée). */
function auteurDe(l: LigneTierlist): PersonneDTO | null {
  if (l.auteurId) return personne({ id: l.auteurId, nom: l.auteurNom!, figurine: l.auteurFigurine });
  return l.importeId ? personne({ id: l.importeId, nom: l.importeNom!, figurine: l.importeFigurine }) : null;
}

/** Combien de tierlists on montre d'un coup. */
const MAX_LISTE = 100;
/** Ce qu'un visiteur (ou un compte) voit dans la liste. */
const visibles = (connecte: boolean) => and(isNull(tierlist.retireeLe), connecte ? undefined : eq(tierlist.reservee, false));

/** La tierlist mise en avant à l'accueil de la Tierlist : la plus récente sur les membres, parmi celles de la liste. Cherchée par petits lots, elle est presque toujours dans le premier. */
export async function surLesMembres(connecte: boolean): Promise<Pick<ResumeTierlistDTO, "id" | "titre" | "nbClassements"> | null> {
  const recentes = await db().select({ id: tierlist.id, titre: tierlist.titre }).from(tierlist).where(visibles(connecte)).orderBy(desc(tierlist.creeLe)).limit(MAX_LISTE);
  for (const [de, a] of [[0, 10], [10, MAX_LISTE]]) {
    const lot = recentes.slice(de, a);
    if (!lot.length) return null;
    const cartes = await db()
      .select({ tierlistId: carteTierlist.tierlistId, genre: carteTierlist.genre, type: oeuvre.type })
      .from(carteTierlist)
      .leftJoin(oeuvre, eq(oeuvre.id, carteTierlist.oeuvreId))
      .where(inArray(carteTierlist.tierlistId, lot.map((t) => t.id)))
      .orderBy(asc(carteTierlist.ordre));
    const parTierlist = Map.groupBy(cartes, (c) => c.tierlistId);
    const t = lot.find((x) => familleDe(parTierlist.get(x.id) ?? []) === "Les membres");
    if (t) return { ...t, nbClassements: (await nombres([t.id])).get(t.id) ?? 0 };
  }
  return null;
}

/** Les tierlists encore en ligne, les plus récentes d'abord (100 au plus) ; sans compte, pas les réservées. `avant` : pour charger la suite. `auteurId` : seulement les siennes. */
export async function lister(moiId: Id | null, avant?: Date, auteurId?: Id): Promise<ResumeTierlistDTO[]> {
  const lignes = await db()
    .select(colonnesTierlist)
    .from(tierlist)
    .leftJoin(compte, eq(compte.id, tierlist.auteurId))
    .leftJoin(classementImporte, eq(classementImporte.tierlistId, tierlist.id))
    .where(and(visibles(moiId !== null), avant ? lt(tierlist.creeLe, avant) : undefined, auteurId ? eq(tierlist.auteurId, auteurId) : undefined))
    .orderBy(desc(tierlist.creeLe))
    .limit(MAX_LISTE);
  const ids = lignes.map((l) => l.id);
  const [cartes, nb] = await Promise.all([cartesDe(ids), nombres(ids)]);
  const parTierlist = Map.groupBy(cartes, (c) => c.tierlistId);
  return lignes.map((l) => {
    const siennes = parTierlist.get(l.id) ?? [];
    return {
      id: l.id,
      titre: l.titre,
      auteur: auteurDe(l),
      creeLe: l.creeLe.toISOString(),
      nbClassements: nb.get(l.id) ?? 0,
      apercu: siennes.slice(0, 6).map(carteDTO),
      nbCartes: siennes.length,
      famille: familleDe(siennes),
      deMoi: moiId !== null && l.auteurId === moiId,
    };
  });
}

/** Une tierlist en ligne, ou INTROUVABLE. `connecte` : lue par un compte, qui voit aussi les réservées. */
export async function lire(id: string, connecte = false): Promise<TierlistDTO & { auteurId: Id | null }> {
  if (!estUuid(id)) throw new ErreurAcces("INTROUVABLE", "Tierlist introuvable.");
  const [l] = await db()
    .select(colonnesTierlist)
    .from(tierlist)
    .leftJoin(compte, eq(compte.id, tierlist.auteurId))
    .leftJoin(classementImporte, eq(classementImporte.tierlistId, tierlist.id))
    .where(and(eq(tierlist.id, id), isNull(tierlist.retireeLe), connecte ? undefined : eq(tierlist.reservee, false)));
  if (!l) throw new ErreurAcces("INTROUVABLE", "Tierlist introuvable.");
  const [cartes, nb] = await Promise.all([cartesDe([id]), nombres([id])]);
  return {
    id: l.id,
    titre: l.titre,
    lignes: l.lignes,
    auteurId: l.auteurId,
    auteur: auteurDe(l),
    creeLe: l.creeLe.toISOString(),
    cartes: cartes.map(carteDTO),
    nbClassements: nb.get(l.id) ?? 0,
  };
}

/** La page d'une tierlist. Sans compte : la tierlist, et le classement du lien reçu s'il en montre un. Avec un compte : son classement et ceux des autres. */
export async function page(id: string, moi: CompteConnecte | null, figurineMoi: string | null, lien: LienTierlist = {}): Promise<Omit<PageTierlistDTO, "discord" | "echanges" | "admin">> {
  const { auteurId, ...t } = await lire(id, moi !== null);
  const sansAuteur = !auteurId;
  // Un code d'une autre longueur date d'avant un changement de cartes : il ne dit plus rien de juste.
  const placesDuLien = lien.p?.length === t.cartes.length ? decoder(t.cartes, lien.p, t.lignes.length) : {};
  const duLien = Object.keys(placesDuLien).length ? { personne: AMI_INCONNU, places: placesDuLien, aveugle: false } : null;
  // Un visiteur ne lit qu'un classement : celui dont on lui a envoyé le lien.
  const compteVu = lien.de && estUuid(lien.de) ? lien.de : null;
  if (!moi && !compteVu) return { tierlist: t, moi: null, peutRetirer: false, peutModifier: false, sansAuteur, monClassement: null, autres: [], dAbord: duLien };
  const lireImportes = db().select().from(classementImporte).where(eq(classementImporte.tierlistId, id)).orderBy(asc(classementImporte.faitLe));
  const lireComptes = db()
    .select({ compteId: classementTierlist.compteId, places: classementTierlist.places, aveugle: classementTierlist.aveugle, nom: compte.nomAffiche, figurine: compte.figurine, identifiant: compte.identifiant })
    .from(classementTierlist)
    .innerJoin(compte, eq(compte.id, classementTierlist.compteId))
    .where(and(eq(classementTierlist.tierlistId, id), isNull(compte.desactiveLe), moi ? undefined : eq(classementTierlist.compteId, compteVu!)))
    .orderBy(asc(classementTierlist.majLe));
  const [importes, lignes] = await Promise.all([moi ? lireImportes : [], lireComptes]);
  const valides = new Set(t.cartes.map((c) => c.id));
  const lisibles = (places: Places): Places => Object.fromEntries(Object.entries(places).filter(([k, v]) => valides.has(k) && v < t.lignes.length));
  const enDTO = (l: (typeof lignes)[number]): ClassementDTO => ({
    personne: personne({ id: l.compteId, nom: l.nom, figurine: l.figurine, identifiant: l.identifiant }),
    places: lisibles(l.places),
    aveugle: l.aveugle,
  });
  if (!moi) return { tierlist: t, moi: null, peutRetirer: false, peutModifier: false, sansAuteur, monClassement: null, autres: [], dAbord: lignes.map(enDTO).find((c) => Object.keys(c.places).length) ?? duLien };
  const mien = lignes.find((l) => l.compteId === moi.id);
  const autres = [
    ...importes.map((l) => ({ personne: personne({ id: l.id, nom: l.nom, figurine: l.figurine }), places: lisibles(l.places), aveugle: false })),
    ...lignes.filter((l) => l.compteId !== moi.id).map(enDTO),
  ];
  return {
    tierlist: t,
    moi: personne({ id: moi.id, nom: moi.nomAffiche, figurine: figurineMoi, identifiant: moi.identifiant }),
    peutRetirer: moi.adminSite || auteurId === moi.id,
    peutModifier: moi.adminSite || auteurId === moi.id,
    sansAuteur,
    monClassement: mien ? enDTO(mien) : null,
    autres,
    dAbord: aVoirDAbord(moi.id, t.auteur?.id ?? null, mien !== undefined, autres, lien, duLien),
  };
}

// --- Classer, retirer -----------------------------------------------------------------------

/** Garde (ou remplace) le classement d'un compte. Les cartes inconnues et les lignes hors limites sont refusées. */
export async function classer(id: string, compteId: Id, places: Places, aveugle: boolean): Promise<void> {
  const t = await lire(id, true);
  const valides = new Set(t.cartes.map((c) => c.id));
  for (const [carte, ligne] of Object.entries(places)) {
    if (!valides.has(carte) || ligne >= t.lignes.length) throw new ErreurAcces("INVALIDE", "Classement invalide.");
  }
  await db()
    .insert(classementTierlist)
    .values({ tierlistId: id, compteId, places, aveugle })
    .onConflictDoUpdate({ target: [classementTierlist.tierlistId, classementTierlist.compteId], set: { places, aveugle, majLe: new Date() } });
  await contratsDuSite(() => surClassement(compteId, t, places));
}

/** Le contrat vérifie tout seul ses missions « Sur le site » ; une erreur de sa part ne bloque jamais la tierlist. */
async function contratsDuSite(verifier: () => Promise<void>) {
  await verifier().catch((e) => console.error("Contrat : vérification impossible.", e instanceof Error ? e.message : e));
}

/** Retire une tierlist : son auteur ou l'admin du site. */
export async function retirer(id: string, moi: CompteConnecte): Promise<void> {
  const t = await lire(id, true);
  if (!moi.adminSite && t.auteurId !== moi.id) throw new ErreurAcces("INTERDIT", "Seul son auteur ou l'admin peut la retirer.");
  await db().update(tierlist).set({ retireeLe: new Date() }).where(eq(tierlist.id, id));
}

/** La figurine choisie par un compte (pour « sans complexe »). */
export async function figurineDe(compteId: Id): Promise<string | null> {
  const [l] = await db().select({ figurine: compte.figurine }).from(compte).where(eq(compte.id, compteId));
  return figurineActuelle(prenomsBande(), l?.figurine);
}

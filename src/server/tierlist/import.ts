import "server-only";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { FIGURINES_BANDE, LONGUEUR_TITRE } from "@/lib/tierlist";
import { surnomDe } from "@/lib/bande";
import { carteTierlist, classementImporte, tierlist } from "../../../db/schema";
import { db } from "../db";

/**
 * Importer d'anciennes tierlists faites ailleurs, avec le classement de leur auteur.
 * Le fichier est privé : il ne va jamais dans le dépôt, l'admin l'envoie depuis la page Admin.
 * Réimporter le même fichier remplace les cartes et le classement importé sans créer de doublon ;
 * une tierlist que des comptes ont déjà classée garde ses cartes si elles n'ont pas changé.
 */

const texte = (max: number) => z.string().trim().min(1).max(max);
const figurine = z.string().refine((f) => FIGURINES_BANDE.includes(f), "figurine inconnue");

const schemaCarteImportee = z.union([
  z.object({ figurine, ligne: z.number().int().min(0).max(9) }).strict(),
  z.object({ titre: texte(40), ligne: z.number().int().min(0).max(9) }).strict(),
]);

export const schemaImport = z.object({
  tierlists: z
    .array(
      z
        .object({
          origine: texte(80),
          titre: texte(LONGUEUR_TITRE),
          faitLe: z.iso.datetime({ offset: true }),
          auteur: z.object({ nom: texte(40), figurine: figurine.nullable() }).strict(),
          reservee: z.boolean(),
          lignes: z.array(texte(12)).min(2).max(6),
          cartes: z.array(schemaCarteImportee).min(1).max(100),
        })
        .strict()
        .refine((t) => t.cartes.every((c) => c.ligne < t.lignes.length), "une carte vise une ligne qui n'existe pas")
        .refine((t) => new Set(t.cartes.map(cleCarte)).size === t.cartes.length, "une carte est en double"),
    )
    .min(1)
    .max(200)
    .refine((l) => new Set(l.map((t) => t.origine)).size === l.length, "deux tierlists ont la même origine"),
});
export type FichierImport = z.infer<typeof schemaImport>;

function cleCarte(c: { figurine?: string | null; titre?: string }): string {
  return c.figurine ? `bande:${c.figurine}` : `mot:${c.titre!.toLowerCase()}`;
}

/** Combien de tierlists créées et mises à jour. Tout ou rien. */
export async function importer(fichier: FichierImport): Promise<{ creees: number; misesAJour: number }> {
  return db().transaction(async (tx) => {
    let creees = 0;
    for (const t of fichier.tierlists) {
      const valeurs = { titre: t.titre, lignes: t.lignes, reservee: t.reservee, creeLe: new Date(t.faitLe) };
      const [connue] = await tx.select({ id: tierlist.id }).from(tierlist).where(eq(tierlist.origine, t.origine));
      let id = connue?.id;
      if (id) await tx.update(tierlist).set(valeurs).where(eq(tierlist.id, id));
      else {
        [{ id }] = await tx.insert(tierlist).values({ ...valeurs, origine: t.origine }).returning({ id: tierlist.id });
        creees++;
      }

      // Une carte déjà là garde son identifiant : les classements des comptes restent valables.
      const actuelles = new Map((await tx.select().from(carteTierlist).where(eq(carteTierlist.tierlistId, id))).map((c) => [cleCarte(c), c]));
      const voulues = new Set(t.cartes.map(cleCarte));
      const enTrop = [...actuelles].filter(([cle]) => !voulues.has(cle)).map(([, c]) => c.id);
      if (enTrop.length) await tx.delete(carteTierlist).where(inArray(carteTierlist.id, enTrop));
      let suivant = Math.max(-1, ...[...actuelles.values()].map((c) => c.ordre)) + 1;
      const nouvelles = t.cartes.filter((c) => !actuelles.has(cleCarte(c)));
      if (nouvelles.length) {
        const ajoutees = await tx
          .insert(carteTierlist)
          .values(
            nouvelles.map((c) => ({
              tierlistId: id,
              ordre: suivant++,
              ...("figurine" in c ? { genre: "bande" as const, figurine: c.figurine, titre: surnomDe(c.figurine) } : { genre: "mot" as const, titre: c.titre }),
            })),
          )
          .returning();
        for (const c of ajoutees) actuelles.set(cleCarte(c), c);
      }

      const places = Object.fromEntries(t.cartes.map((c) => [actuelles.get(cleCarte(c))!.id, c.ligne]));
      await tx.delete(classementImporte).where(eq(classementImporte.tierlistId, id));
      await tx.insert(classementImporte).values({ tierlistId: id, ...t.auteur, places, faitLe: new Date(t.faitLe) });
    }
    return { creees, misesAJour: fichier.tierlists.length - creees };
  });
}

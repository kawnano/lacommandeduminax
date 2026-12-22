import "server-only";
import { asc, eq, inArray, isNull, and } from "drizzle-orm";
import { FIGURINES_BANDE, MIN_CARTES } from "@/lib/tierlist";
import { statistiques, type ClassementMembres, type StatsTierlistDTO } from "@/lib/tierlist-stats";
import { carteTierlist, classementImporte, classementTierlist, compte, tierlist } from "../../../db/schema";
import { db } from "../db";

/**
 * Les statistiques des tierlists sur les membres, réservées comprises : seulement pour un compte.
 * Une tierlist compte si elle classe au moins quatre membres, et surtout eux.
 */
export async function statistiquesMembres(): Promise<StatsTierlistDTO> {
  const cartes = await db()
    .select({ id: carteTierlist.id, tierlistId: carteTierlist.tierlistId, genre: carteTierlist.genre, figurine: carteTierlist.figurine, titre: tierlist.titre, lignes: tierlist.lignes })
    .from(carteTierlist)
    .innerJoin(tierlist, eq(tierlist.id, carteTierlist.tierlistId))
    .where(isNull(tierlist.retireeLe))
    .orderBy(asc(tierlist.creeLe), asc(carteTierlist.ordre));
  const parTierlist = Map.groupBy(cartes, (c) => c.tierlistId);
  const membreDe = (c: (typeof cartes)[number]) => (c.genre === "bande" && c.figurine && FIGURINES_BANDE.includes(c.figurine) ? c.figurine : null);
  const surNous = new Map(
    [...parTierlist].filter(([, l]) => {
      const n = l.filter(membreDe).length;
      return n >= MIN_CARTES && n * 2 > l.length;
    }),
  );
  const ids = [...surNous.keys()];
  if (!ids.length) return statistiques([]);
  const [importes, comptes] = await Promise.all([
    db().select({ tierlistId: classementImporte.tierlistId, places: classementImporte.places, par: classementImporte.figurine }).from(classementImporte).where(inArray(classementImporte.tierlistId, ids)),
    db()
      .select({ tierlistId: classementTierlist.tierlistId, places: classementTierlist.places, par: compte.figurine })
      .from(classementTierlist)
      .innerJoin(compte, eq(compte.id, classementTierlist.compteId))
      .where(and(inArray(classementTierlist.tierlistId, ids), isNull(compte.desactiveLe)))
      .orderBy(asc(classementTierlist.majLe)),
  ]);
  const parId = Map.groupBy([...importes, ...comptes], (c) => c.tierlistId);
  const classements = [...surNous].flatMap(([id, l]) =>
    (parId.get(id) ?? []).map((c): ClassementMembres => {
      const places: Record<string, number> = {};
      for (const carte of l) {
        const f = membreDe(carte);
        const ligne = c.places[carte.id];
        if (f && ligne !== undefined && ligne < carte.lignes.length) places[f] = ligne;
      }
      return { tierlistId: id, titre: l[0].titre, lignes: l[0].lignes, par: c.par && FIGURINES_BANDE.includes(c.par) ? c.par : null, places };
    }),
  );
  return statistiques(classements.filter((c) => Object.keys(c.places).length));
}

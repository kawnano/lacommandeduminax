/**
 * Les statistiques des tierlists sur les membres : calculs purs, à partir de tous les classements (ceux des comptes et les anciens, importés).
 * Maquette validée par le PO le 22/12 (docs/decisions/validees/2026-12-22-anciennes-tierlists.md).
 */
import { surnomDansPhrase } from "./bande";
import { FIGURINES_BANDE } from "./tierlist";

/** Les cinq rangs, quel que soit le nom des lignes : la première compte comme S, la dernière comme D (le PO, 23/12 : les mêmes lettres que la page Tierlist). */
export const RANGS = ["S", "A", "B", "C", "D"] as const;
const DERNIER = RANGS.length - 1;

/** Un classement : qui l'a fait, et où il a mis chaque membre (figurine → index de la ligne). */
export type ClassementMembres = { tierlistId: string; titre: string; lignes: string[]; par: string | null; places: Record<string, number> };

export type RefTierlist = { id: string; titre: string };
export type RecordTierlist = {
  id: "tete" | "queue" | "chouchou" | "jamais-dernier" | "opposes";
  titre: string;
  figurines: string[];
  nombre: number;
  unite: string;
  /** Où c'est arrivé. Vide quand le nombre est zéro. */
  tierlists: RefTierlist[];
};
export type StatsTierlistDTO = {
  total: number;
  records: RecordTierlist[];
  /** Où chacun se met lui-même, de la meilleure ligne à la pire. `rang` vide : une ligne à part (« NEW »). */
  soi: { figurine: string; lignes: { rang: number | null; nom: string }[] }[];
  /** Les titres des tierlists classées ; `membres` les cite par leur place dans cette liste (un titre n'est envoyé qu'une fois). */
  titres: string[];
  /** Figurine → pour chaque rang, les tierlists où elle y a fini (une entrée par classement). */
  membres: Record<string, number[][]>;
};

/** L'index d'une ligne ramené sur les cinq rangs. Une ligne ajoutée après la dernière (« NEW ») n'a pas de rang. */
export function rangDe(ligne: number, lignes: string[]): number | null {
  if (lignes[0] === "S") return ligne <= DERNIER ? (lignes.length < RANGS.length && ligne === lignes.length - 1 ? DERNIER : ligne) : null;
  return lignes.length < 2 ? null : Math.round((ligne * DERNIER) / (lignes.length - 1));
}

const fois = (total: number) => `fois sur ${total}`;
const sansDouble = (l: RefTierlist[]) => [...new Map(l.map((t) => [t.id, t])).values()];
/** Assez de classements pour parler d'habitude. */
const ASSEZ = 3;

export function statistiques(classements: ClassementMembres[]): StatsTierlistDTO {
  const total = classements.length;
  const lus = classements.map((c) => ({
    ref: { id: c.tierlistId, titre: c.titre },
    par: c.par,
    lignes: c.lignes,
    places: c.places,
    rangs: Object.fromEntries(Object.entries(c.places).map(([f, l]) => [f, rangDe(l, c.lignes)])) as Record<string, number | null>,
  }));
  const membres = Object.fromEntries(FIGURINES_BANDE.map((f) => [f, RANGS.map((_, r) => lus.filter((c) => c.rangs[f] === r).map((c) => c.ref))]));
  const records: RecordTierlist[] = [];

  const plusSouvent = (rang: number): { figurines: string[]; nombre: number } => {
    const nombre = Math.max(0, ...FIGURINES_BANDE.map((f) => membres[f][rang].length));
    return { nombre, figurines: nombre ? FIGURINES_BANDE.filter((f) => membres[f][rang].length === nombre) : [] };
  };
  for (const [id, rang] of [["tete", 0], ["queue", DERNIER]] as const) {
    const p = plusSouvent(rang);
    if (p.nombre)
      records.push({ id, titre: `Le plus souvent en ${RANGS[rang]}`, ...p, unite: fois(total), tierlists: sansDouble(p.figurines.flatMap((f) => membres[f][rang])) });
  }

  // Le chouchou : le membre que quelqu'un d'autre met le plus souvent en S.
  const auteurs = FIGURINES_BANDE.filter((f) => lus.some((c) => c.par === f));
  const chouchous = auteurs.flatMap((par) =>
    FIGURINES_BANDE.filter((f) => f !== par).flatMap((f) => {
      const siens = lus.filter((c) => c.par === par && c.places[f] !== undefined);
      const enTete = siens.filter((c) => c.rangs[f] === 0);
      return siens.length >= ASSEZ && enTete.length > 1 ? [{ par, f, enTete, sur: siens.length }] : [];
    }),
  );
  const [chouchou] = chouchous.sort((a, b) => b.enTete.length / b.sur - a.enTete.length / a.sur || b.sur - a.sur);
  if (chouchou)
    records.push({
      id: "chouchou",
      titre: `Le chouchou ${surnomDansPhrase(chouchou.par, { de: "de " })}`,
      figurines: [chouchou.f],
      nombre: chouchou.enTete.length,
      unite: `fois en S sur ${chouchou.sur}`,
      tierlists: sansDouble(chouchou.enTete.map((c) => c.ref)),
    });

  const nbClasses = (f: string) => lus.filter((c) => c.places[f] !== undefined).length;
  const intouchables = FIGURINES_BANDE.filter((f) => nbClasses(f) >= ASSEZ && !membres[f][DERNIER].length);
  if (intouchables.length && plusSouvent(DERNIER).nombre) records.push({ id: "jamais-dernier", titre: `Jamais en ${RANGS[DERNIER]}`, figurines: intouchables, nombre: 0, unite: fois(total), tierlists: [] });

  // Les opposés : les deux qui partagent le moins souvent une ligne ; à égalité, les plus éloignés en moyenne.
  const paires = FIGURINES_BANDE.flatMap((a, i) =>
    FIGURINES_BANDE.slice(i + 1).flatMap((b) => {
      const ensemble = lus.filter((c) => c.places[a] !== undefined && c.places[b] !== undefined);
      const pareil = ensemble.filter((c) => c.places[a] === c.places[b]);
      const classes = ensemble.filter((c) => c.rangs[a] !== null && c.rangs[b] !== null);
      const ecart = classes.reduce((n, c) => n + Math.abs(c.rangs[a]! - c.rangs[b]!), 0) / (classes.length || 1);
      return ensemble.length >= ASSEZ ? [{ a, b, pareil, ecart, sur: ensemble.length }] : [];
    }),
  );
  const [opposes] = paires.sort((x, y) => x.pareil.length / x.sur - y.pareil.length / y.sur || y.ecart - x.ecart);
  if (opposes)
    records.push({
      id: "opposes",
      titre: opposes.pareil.length ? "Rarement sur la même ligne" : "Jamais sur la même ligne",
      figurines: [opposes.a, opposes.b],
      nombre: opposes.pareil.length,
      unite: fois(opposes.sur),
      tierlists: sansDouble(opposes.pareil.map((c) => c.ref)),
    });

  const soi = auteurs
    .map((f) => ({
      figurine: f,
      lignes: lus
        .filter((c) => c.par === f && c.places[f] !== undefined)
        .sort((x, y) => x.places[f] - y.places[f])
        .map((c) => ({ rang: c.rangs[f], nom: c.rangs[f] === null ? c.lignes[c.places[f]] : RANGS[c.rangs[f]!] })),
    }))
    .filter((x) => x.lignes.length)
    .sort((x, y) => y.lignes.length - x.lignes.length);

  const uniques = sansDouble(lus.map((c) => c.ref));
  const place = new Map(uniques.map((t, i) => [t.id, i]));
  return { total, records, soi, titres: uniques.map((t) => t.titre), membres: Object.fromEntries(Object.entries(membres).map(([f, rangs]) => [f, rangs.map((l) => l.map((t) => place.get(t.id)!))])) };
}

import "server-only";
import { sql } from "drizzle-orm";
import { estZone } from "@/lib/activite";
import { jourParis } from "@/lib/jour";
import { JEUX_A_RECORD, JEUX_COMPTES, JEUX_GAGNABLES, LIEUX, type JeuARecord, type JeuCompte, type Lieu, type StatistiquesDTO } from "@/lib/statistiques";
import type { Id } from "@/lib/types";
import { db } from "../db";
import { modeSimulation } from "../mode";

/** Une partie de quelques secondes ne compte pas (même règle que les défis du jour). */
const DUREE_MIN = 20;

type LigneJeu = { jeu: string; parties: number; victoires: number; debut: string | Date };
type LigneRecord = { jeu: string; valeur: number; le: string | Date };
type LigneTemps = { zone: string; secondes: number; debut: string };

/** L'exemple de la maquette, pour travailler l'écran sans base. */
function exemple(): StatistiquesDTO {
  return assembler(
    [["course", 42, 0], ["lucarne", 21, 13], ["plus", 17, 0], ["neuf", 15, 0], ["tour", 3, 0], ["etage", 14, 8], ["balance", 9, 3], ["nain", 8, 5], ["contrat", 6, 4]].map(([jeu, parties, victoires]) => ({ jeu: String(jeu), parties: Number(parties), victoires: Number(victoires), debut: "2026-12-18T12:00:00Z" })),
    [["course", 3240, 22], ["plus", 285, 21], ["neuf", 87, 22], ["tour", 4, 22], ["lucarne", 1340, 21], ["etage", 11, 20], ["nain", 5, 19]].map(([jeu, valeur, jour]) => ({ jeu: String(jeu), valeur: Number(valeur), le: `2026-12-${jour}T08:00:00Z` })),
    [["jeux", 11], ["jungles", 4], ["tierlist", 2], ["accueil", 1], ["contrat", 1]].map(([zone, h]) => ({ zone: String(zone), secondes: Number(h) * 3600, debut: "2026-12-18" })),
  );
}

/** Mes statistiques, comptées dans l'historique des parties, les scores et le temps passé. Null si la base ne répond pas : le profil s'en passe. */
export async function statistiques(compteId: Id): Promise<StatistiquesDTO | null> {
  if (modeSimulation()) return exemple();
  try {
    const [jeux, records, temps] = await Promise.all([lireJeux(compteId), lireRecords(compteId), lireTemps(compteId)]);
    return assembler(jeux, records, temps);
  } catch (e) {
    console.error("[progression] statistiques illisibles", e);
    return null;
  }
}

/**
 * Parties et victoires par jeu. Au nain et à La balance, les premiers ex æquo sont tous notés gagnants : ici, une égalité n'est pas une victoire.
 * Un contrat compte une fois jugé, pour celui qui l'avait.
 */
async function lireJeux(id: Id): Promise<LigneJeu[]> {
  return [
    ...(await db().execute<LigneJeu>(sql`
      select p.jeu, count(distinct p.id)::int as parties, min(p.debut_le) as debut,
        (count(distinct p.id) filter (where j.gagnant and not (p.jeu in ('nain', 'balance') and exists (
          select 1 from partie_joueur a where a.partie_id = j.partie_id and a.place <> j.place and a.rang = 1))))::int as victoires
      from partie_joueur j join partie p on p.id = j.partie_id
      where j.compte_id = ${id} and p.duree >= ${DUREE_MIN}
      group by p.jeu
      union all
      select 'contrat', count(*)::int, min(coalesce(accepte_le, cree_le)), (count(*) filter (where etat = 'rempli'))::int
      from contrat where tueur_id = ${id} and etat in ('rempli', 'rate') having count(*) > 0`)),
  ];
}

/** Le meilleur de chaque jeu, et la première fois qu'il a été atteint. */
async function lireRecords(id: Id): Promise<LigneRecord[]> {
  return [
    ...(await db().execute<LigneRecord>(sql`
      select 'course' as jeu, magot as valeur, fait_le as le from score_course where compte_id = ${id}
      union all select 'lucarne', points, fait_le from score_lucarne where compte_id = ${id}
      union all select 'plus', kilos, fait_le from score_plus where compte_id = ${id}
      union all select 'neuf', hauteur, fait_le from score_neuf_vies where compte_id = ${id}
      union all select 'tour', couronnes, maj_le from tour_gobelin where compte_id = ${id}
      union all (
        select distinct on (jeu) jeu, valeur, fin_le from (
          select p.jeu, p.fin_le,
            floor(case when p.jeu = 'etage' then (p.resultat->>'etage')::numeric else (p.resultat->'justesParJoueur'->>j.place::int)::numeric end)::int as valeur
          from partie_joueur j join partie p on p.id = j.partie_id
          where j.compte_id = ${id} and p.jeu in ('etage', 'nain')
        ) x where valeur is not null order by jeu, valeur desc, fin_le
      )`)),
  ];
}

async function lireTemps(id: Id): Promise<LigneTemps[]> {
  return [...(await db().execute<LigneTemps>(sql`select zone, sum(secondes)::int as secondes, min(jour)::text as debut from temps_passe where compte_id = ${id} group by zone`))];
}

function assembler(jeux: LigneJeu[], records: LigneRecord[], temps: LigneTemps[]): StatistiquesDTO {
  const de = (jeu: JeuCompte) => jeux.find((l) => l.jeu === jeu);
  const comptes = JEUX_COMPTES.map((jeu) => ({ jeu, n: de(jeu)?.parties ?? 0 })).sort((a, b) => b.n - a.n);
  const recordDe = (jeu: JeuARecord) => {
    const r = records.find((l) => l.jeu === jeu && l.valeur > 0);
    return { jeu, valeur: r?.valeur ?? null, le: r ? new Date(r.le).toISOString() : null };
  };
  const parLieu = new Map<Lieu, number>();
  for (const l of temps) {
    const lieu = estZone(l.zone) ? LIEUX[l.zone] : "reste";
    parLieu.set(lieu, (parLieu.get(lieu) ?? 0) + l.secondes);
  }
  const premier = jeux.map((l) => new Date(l.debut).getTime());
  return {
    parties: comptes,
    victoires: comptes.filter((c) => JEUX_GAGNABLES.includes(c.jeu)).map((c) => ({ jeu: c.jeu, n: de(c.jeu)?.victoires ?? 0, joue: c.n > 0 })).sort((a, b) => b.n - a.n || Number(b.joue) - Number(a.joue)),
    gagnables: comptes.filter((c) => JEUX_GAGNABLES.includes(c.jeu)).reduce((s, c) => s + c.n, 0),
    records: JEUX_A_RECORD.map(recordDe).sort((a, b) => (b.le ?? "").localeCompare(a.le ?? "")),
    temps: [...parLieu].map(([lieu, secondes]) => ({ lieu, secondes })).filter((l) => l.secondes > 0).sort((a, b) => Number(a.lieu === "reste") - Number(b.lieu === "reste") || b.secondes - a.secondes),
    depuis: { parties: premier.length ? jourParis(new Date(Math.min(...premier))) : null, temps: temps.map((l) => l.debut).sort()[0] ?? null },
  };
}

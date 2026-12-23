/**
 * Lit la base du site telle qu'elle est aujourd'hui (aucune migration) et rend ce que le moteur attend. Une seule lecture par
 * numéro, à mettre en cache jusqu'à la prochaine partie finie. Rien de privé ne sort d'ici : ni durée, ni temps passé, ni
 * dernière connexion, ni mission de contrat, ni vote, ni joueur sans compte.
 */
import type { Sql } from "postgres";
import type { Archives, Classement, Contrat, IdJeu, Joueur, Partie } from "../moteur/types";

const JOURS = 60;
const JEUX: readonly IdJeu[] = ["balance", "file", "course", "nain", "etage", "lucarne", "plus", "neuf", "poids", "bal"];

export async function lire(sql: Sql): Promise<Archives> {
  const [comptes, parties, listes, contrats] = await Promise.all([
    sql<{ id: string; nom: string; figurine: string | null }[]>`
      select id, nom_affiche as nom, figurine from compte where desactive_le is null`,
    // Une partie avec quelqu'un sans compte compte pour les autres, mais cette personne n'est jamais nommée.
    sql<{ id: string; jeu: IdJeu; le: Date; points: number | null; remontee: number | null; joueurs: Partie["joueurs"] }[]>`
      select p.id, p.jeu, p.fin_le as le, (p.resultat->>'points')::int as points, (p.resultat->>'remontee')::int as remontee,
        json_agg(json_build_object('qui', j.compte_id, 'score', j.score, 'rang', j.rang, 'gagnant', j.gagnant) order by j.place) as joueurs
      from partie p join partie_joueur j on j.partie_id = p.id
      where p.fin_le > now() - make_interval(days => ${JOURS}) and p.jeu in ${sql(JEUX)}
        and coalesce((p.resultat->>'interrompue')::boolean, false) = false
      group by p.id having bool_and(j.compte_id is not null)`,
    // Une tierlist sur les membres : au moins quatre figurines classées. Rang ramené de 0 (tout en haut) à 4 (tout en bas).
    sql<{ id: string; titre: string; par: string; le: Date; places: Record<string, number> }[]>`
      select c.id, t.titre, c.compte_id as par, c.maj_le as le,
        json_object_agg(k.figurine, round((c.places->>k.id::text)::numeric * 4 / greatest(jsonb_array_length(t.lignes) - 1, 1))) as places
      from classement_tierlist c join tierlist t on t.id = c.tierlist_id
        join carte_tierlist k on k.tierlist_id = t.id and k.genre = 'bande' and c.places ? k.id::text
      where t.retiree_le is null and not t.reservee
      group by c.id, t.titre having count(*) >= 4`,
    sql<{ id: string; tueur: string; cible: string; etat: Contrat["etat"]; le: Date }[]>`
      select id, tueur_id as tueur, cible_id as cible, etat, resolu_le as le from contrat
      where etat in ('rempli', 'rate') and resolu_le > now() - make_interval(days => ${JOURS})`,
  ]);
  const connus = new Set(comptes.map((c) => c.id));
  // Deux comptes peuvent avoir la même figurine : on ne dit « le Nain » que si elle n'est portée que par une personne.
  const porteurs = new Map<string, number>();
  for (const c of comptes) if (c.figurine) porteurs.set(c.figurine, (porteurs.get(c.figurine) ?? 0) + 1);
  return {
    joueurs: comptes.map((c): Joueur => ({ id: c.id, nom: c.figurine && c.figurine !== "base" && porteurs.get(c.figurine) === 1 ? null : c.nom, figurine: c.figurine ?? "base" })),
    parties: parties.filter((p) => p.joueurs.every((j) => connus.has(j.qui))).map(({ le, points, remontee, ...p }): Partie => ({ ...p, le: le.getTime(), ...(points === null && remontee === null ? {} : { resultat: { ...(points === null ? {} : { points }), ...(remontee === null ? {} : { remontee }) } }) })),
    classements: listes.filter((c) => connus.has(c.par)).map((c): Classement => ({ ...c, le: c.le.getTime() })),
    contrats: contrats.filter((c) => connus.has(c.tueur) && connus.has(c.cible)).map((c): Contrat => ({ ...c, le: c.le.getTime() })),
  };
}

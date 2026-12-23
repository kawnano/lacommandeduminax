/**
 * Lit la base du site telle qu'elle est aujourd'hui (aucune migration) et rend ce que le moteur attend. Une seule lecture par
 * numéro, à mettre en cache jusqu'à la prochaine partie finie. Rien de privé ne sort d'ici : ni durée, ni temps passé, ni
 * dernière connexion, ni mission de contrat, ni vote, ni joueur sans compte.
 */
import type { Sql } from "postgres";
import { rangDe } from "../../../../../src/lib/tierlist-stats";
import type { Archives, Classement, Contrat, IdJeu, Joueur, Partie } from "../moteur/types";

const JOURS = 60;
const JEUX: readonly IdJeu[] = ["balance", "file", "course", "nain", "etage", "lucarne", "plus", "neuf", "poids", "bal"];

/** `figurineDe` : sur le site, `figurineDuCompte` de src/lib/figurines.ts, qui devine la figurine d'un compte n'ayant rien choisi. */
export async function lire(sql: Sql, figurineDe: (choisie: string | null, identifiant: string) => string = (f) => f ?? "base"): Promise<Archives> {
  const [comptes, parties, meilleurs, listes, contrats] = await Promise.all([
    // Qui se cache (« Visible en ligne » éteint) ne paraît pas non plus : le journal dirait le jour où cette personne est venue.
    sql<{ id: string; nom: string; figurine: string | null; identifiant: string; visible: boolean }[]>`
      select id, nom_affiche as nom, figurine, identifiant, visible_en_ligne as visible from compte where desactive_le is null`,
    // Seulement entre comptes : une victoire contre quelqu'un sans compte n'est pas racontée. Une partie quittée en route non plus,
    // on ne se moque pas d'une connexion qui lâche.
    sql<{ id: string; jeu: IdJeu; le: Date; points: number | null; remontee: number | null; joueurs: Partie["joueurs"] }[]>`
      select p.id, p.jeu, p.fin_le as le, (p.resultat->>'points')::int as points, (p.resultat->>'remontee')::int as remontee,
        json_agg(json_build_object('qui', j.compte_id, 'score', j.score, 'rang', j.rang, 'gagnant', j.gagnant) order by j.place) as joueurs
      from partie p join partie_joueur j on j.partie_id = p.id
      where p.fin_le > now() - make_interval(days => ${JOURS}) and p.jeu in ${sql(JEUX)}
        and coalesce((p.resultat->>'interrompue')::boolean, false) = false and coalesce((p.resultat->>'abandon')::boolean, false) = false
      group by p.id having bool_and(j.compte_id is not null)`,
    // Les meilleurs scores gardés par chaque jeu : un record plus vieux que la fenêtre (ou que l'historique) compte toujours.
    sql<{ jeu: IdJeu; qui: string; valeur: number; le: Date }[]>`
      select 'course' as jeu, compte_id as qui, magot as valeur, fait_le as le from score_course
      union all select 'plus', compte_id, kilos, fait_le from score_plus
      union all select 'neuf', compte_id, hauteur, fait_le from score_neuf_vies
      union all select 'lucarne', compte_id, points, fait_le from score_lucarne`,
    // Une tierlist sur les membres : au moins quatre figurines classées. Les noms de lignes suivent la même règle que les statistiques.
    sql<{ id: string; titre: string; par: string; le: Date; lignes: string[]; places: Record<string, number> }[]>`
      select c.id, t.titre, c.compte_id as par, c.maj_le as le, t.lignes,
        json_object_agg(k.figurine, (c.places->>k.id::text)::int) as places
      from classement_tierlist c join tierlist t on t.id = c.tierlist_id
        join carte_tierlist k on k.tierlist_id = t.id and k.genre = 'bande' and c.places ? k.id::text
      where t.retiree_le is null and not t.reservee
      group by c.id, t.titre, t.lignes having count(*) >= 4`,
    // Les contrats remplis sont déjà publics. Un contrat raté reste entre le tueur et le Parrain : même la cible ne sait pas qui.
    sql<{ id: string; tueur: string; cible: string; le: Date }[]>`
      select id, tueur_id as tueur, cible_id as cible, resolu_le as le from contrat
      where etat = 'rempli' and resolu_le > now() - make_interval(days => ${JOURS})`,
  ]);
  const connus = new Map(comptes.map((c) => [c.id, figurineDe(c.figurine, c.identifiant)]));
  // Deux comptes peuvent avoir la même figurine : on ne dit « le Nain » que si elle n'est portée que par une personne.
  const porteurs = new Map<string, number>();
  for (const f of connus.values()) porteurs.set(f, (porteurs.get(f) ?? 0) + 1);
  const jouees = parties.filter((p) => p.joueurs.every((j) => connus.has(j.qui))).map(({ le, points, remontee, ...p }): Partie => ({ ...p, le: le.getTime(), ...(points === null && remontee === null ? {} : { resultat: { ...(points === null ? {} : { points }), ...(remontee === null ? {} : { remontee }) } }) }));
  const mieux = new Map<string, number>();
  for (const p of jouees) {
    const valeur = p.jeu === "lucarne" ? p.resultat?.points : p.joueurs[0].score, cle = p.jeu + p.joueurs[0].qui;
    if (valeur) mieux.set(cle, Math.max(valeur, mieux.get(cle) ?? 0));
  }
  const anciens = meilleurs.filter((m) => connus.has(m.qui) && m.valeur > (mieux.get(m.jeu + m.qui) ?? 0))
    .map((m): Partie => ({ id: `score-${m.jeu}-${m.qui}`, jeu: m.jeu, le: m.le.getTime(), joueurs: [{ qui: m.qui, score: m.valeur, rang: null, gagnant: null }], ...(m.jeu === "lucarne" ? { resultat: { points: m.valeur } } : {}) }));
  return {
    joueurs: comptes.map((c): Joueur => {
      const figurine = connus.get(c.id)!;
      return { id: c.id, nom: figurine !== "base" && porteurs.get(figurine) === 1 ? null : c.nom, figurine, ...(c.visible ? {} : { retire: true }) };
    }),
    parties: [...jouees, ...anciens],
    classements: listes.filter((c) => connus.has(c.par)).map(({ lignes, places, ...c }): Classement => ({ ...c, le: c.le.getTime(), places: Object.fromEntries(Object.entries(places).flatMap(([f, l]) => { const r = rangDe(l, lignes); return r === null ? [] : [[f, r]]; })) })),
    contrats: contrats.filter((c) => connus.has(c.tueur) && connus.has(c.cible)).map((c): Contrat => ({ ...c, le: c.le.getTime() })),
  };
}

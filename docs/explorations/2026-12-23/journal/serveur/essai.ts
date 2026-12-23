/**
 * L'essai sur la vraie structure : une base locale neuve (migrations du site), remplie d'amis inventés, puis relue.
 * DATABASE_URL=postgres://…@localhost… npx tsx docs/explorations/2026-12-23/journal/serveur/essai.ts
 */
import assert from "node:assert/strict";
import postgres from "postgres";
import { inventer } from "../moteur/donnees";
import { edition, lignesRecords } from "../moteur/edition";
import type { Archives } from "../moteur/types";
import { lire } from "./lire";

async function principal() {
  const url = process.env.DATABASE_URL ?? "";
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) throw new Error("Seulement sur une base locale.");
  const sql = postgres(url, { onnotice: () => {} });
  const fin = Date.now();
  const a = inventer(7, fin);
  // Des identifiants comme en base, à la place des surnoms.
  await sql`truncate partie, tierlist, contrat cascade`;
  await sql`delete from compte where identifiant like 'journal-%'`;
  await sql`update compte set desactive_le = now() where identifiant not like 'journal-%'`;
  const comptes = await sql<{ id: string; figurine: string }[]>`insert into compte ${sql(a.joueurs.map((j) => ({ identifiant: `journal-${j.id}`, nom_affiche: `Pseudo ${j.id}`, figurine: j.figurine })))} returning id, figurine`;
  const id = (f: string) => comptes.find((c) => c.figurine === f)!.id;
  const ids = new Map<string, string>();
  await sql.begin(async (tx) => {
    for (const p of a.parties) {
      const [{ id: n }] = await tx`insert into partie ${tx({ jeu: p.jeu, debut_le: new Date(p.le - 180_000), fin_le: new Date(p.le), duree: 180, resultat: tx.json(p.resultat ?? {}) })} returning id`;
      ids.set(n, p.id);
      await tx`insert into partie_joueur ${tx(p.joueurs.map((j, place) => ({ partie_id: n, place, compte_id: id(j.qui), nom: "x", figurine: j.qui, score: j.score, rang: j.rang, gagnant: j.gagnant })))}`;
    }
    for (const c of a.classements) {
      const [{ id: t }] = await tx`insert into tierlist ${tx({ titre: c.titre, lignes: tx.json(["S", "A", "B", "C", "D"]), auteur_id: id(c.par) })} returning id`;
      const cartes = await tx<{ id: string; figurine: string }[]>`insert into carte_tierlist ${tx(Object.keys(c.places).map((f, ordre) => ({ tierlist_id: t, ordre, genre: "bande", titre: f, figurine: f })))} returning id, figurine`;
      const [{ id: n }] = await tx`insert into classement_tierlist ${tx({ tierlist_id: t, compte_id: id(c.par), places: tx.json(Object.fromEntries(cartes.map((k) => [k.id, c.places[k.figurine]]))), maj_le: new Date(c.le) })} returning id`;
      ids.set(n, c.id);
    }
    for (const c of a.contrats) {
      const [{ id: n }] = await tx`insert into contrat ${tx({ tueur_id: id(c.tueur), cible_id: id(c.cible), texte: "Une mission secrète", sorte: "vraie_vie", etat: "rempli", resolu_le: new Date(c.le) })} returning id`;
      ids.set(n, c.id);
    }
  });
  // Ce qui ne doit jamais paraître, ou qui a piégé une première version.
  const [x, y] = [id("nain"), id("chat")];
  const rate = await sql<{ id: string }[]>`insert into contrat ${sql({ tueur_id: x, cible_id: y, texte: "Une mission secrète", sorte: "vraie_vie", etat: "rate", resolu_le: new Date(fin - 1000) })} returning id`;
  const [quittee] = await sql<{ id: string }[]>`insert into partie ${sql({ jeu: "lucarne", debut_le: new Date(fin - 9000), fin_le: new Date(fin - 1000), duree: 8, resultat: sql.json({ abandon: true }) })} returning id`;
  await sql`insert into partie_joueur ${sql([x, y].map((compte_id, place) => ({ partie_id: quittee.id, place, compte_id, nom: "x", score: place, rang: place + 1, gagnant: !place })))}`;
  // Un record posé avant que l'historique existe : il ne vit que dans la table du jeu.
  await sql`truncate score_neuf_vies`;
  await sql`insert into score_neuf_vies ${sql({ compte_id: y, hauteur: 9000, sardines: 1, duree: 60, fait_le: new Date(fin - 100 * 86_400_000) })}`;
  const debut = performance.now();
  const lu = await lire(sql);
  const milieu = performance.now();
  assert.ok(!lu.contrats.some((c) => c.id === rate[0].id) && !lu.parties.some((p) => p.id === quittee.id));
  assert.deepEqual(lignesRecords(lu, fin).find((r) => r.jeu === "neuf"), { ...lignesRecords(lu, fin).find((r) => r.jeu === "neuf")!, qui: y, depuis: 100 });
  lu.parties = lu.parties.filter((p) => !p.id.startsWith("score-"));
  await sql`update compte set visible_en_ligne = false where id = ${y}`;
  assert.deepEqual((await lire(sql)).joueurs.filter((j) => j.retire).map((j) => j.id), [y]);
  // On remet les surnoms : ce qui est lu doit être exactement ce qui a été inventé.
  const f = new Map(comptes.map((c) => [c.id, c.figurine]));
  const rendu: Archives = {
    joueurs: lu.joueurs.map((j) => ({ ...j, id: f.get(j.id)! })),
    parties: lu.parties.map((p) => ({ ...p, id: ids.get(p.id)!, joueurs: p.joueurs.map((j) => ({ ...j, qui: f.get(j.qui)! })) })),
    classements: lu.classements.map((c) => ({ ...c, id: ids.get(c.id)!, par: f.get(c.par)! })),
    contrats: lu.contrats.map((c) => ({ ...c, id: ids.get(c.id)!, tueur: f.get(c.tueur)!, cible: f.get(c.cible)! })),
  };
  const range = (x: Archives) => ({ parties: [...x.parties].sort((p, q) => p.id.localeCompare(q.id)), classements: [...x.classements].sort((p, q) => p.id.localeCompare(q.id)), contrats: [...x.contrats].sort((p, q) => p.id.localeCompare(q.id)) });
  assert.deepEqual(range(rendu), range(a));
  const e = edition(lu, fin);
  assert.ok(e.une && e.articles.length > 3);
  // Les phrases sont tirées d'après les identifiants : à identifiants égaux, le journal est le même mot pour mot.
  assert.deepEqual(edition(rendu, fin).articles.map((x) => x.titre), edition(a, fin).articles.map((x) => x.titre));
  assert.ok(!JSON.stringify(lu).includes("mission secrète") && !JSON.stringify(e).includes("Pseudo"));
  console.log(`${a.parties.length} parties, ${a.classements.length} tierlists, ${a.contrats.length} contrats : même journal depuis la base. Lecture ${Math.round(milieu - debut)} ms. Une : ${e.une.manchette}, ${e.une.titre}.`);
  await sql.end();
}
principal().catch((e) => { console.error(e); process.exit(1); });

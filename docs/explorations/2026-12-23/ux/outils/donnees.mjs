// Remplit une base locale jetable avec un groupe d'amis fictif : comptes, scores, parties, tierlists, contrat, commande du jour.
// Usage : le site tourne sur ORIGINE_SITE ; node docs/explorations/2026-12-23/ux/outils/donnees.mjs <dossier des sessions>
// Jamais sur une vraie base : le script refuse une adresse qui n'est pas localhost.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import postgres from "postgres";

const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) throw new Error("Base locale seulement.");
const SITE = process.env.ORIGINE_SITE ?? "http://localhost:3000";
const DOSSIER = process.argv[2] ?? "etat";
mkdirSync(DOSSIER, { recursive: true });
const sql = postgres(url, { max: 1, onnotice: () => {} });
const hasard = (() => { let g = 7; return () => ((g = (g * 16807) % 2147483647) / 2147483647); })();
const entre = (a, b) => Math.floor(a + hasard() * (b - a + 1));

const AMIS = [
  ["Marmite", "gobelin"], ["Zebulon", "chat"], ["Patachon", "ours"], ["Turbo", "coureur"], ["Biscotte", "gorille"], ["Capitaine", "parrain"],
  ["UnPseudoVraimentTresTresLong3", "durag"], ["Lou", null],
];

const nav = await chromium.launch(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {});
async function inscrire(pseudo, fichier) {
  const c = await nav.newContext({ locale: "fr-FR", extraHTTPHeaders: { "x-forwarded-for": `10.1.1.${entre(1, 250)}` } });
  const p = await c.newPage();
  await p.goto(`${SITE}/inscription`);
  await p.getByRole("textbox", { name: "Ton pseudo" }).fill(pseudo);
  await p.waitForTimeout(800);
  const autre = p.getByRole("button", { name: "Mot de passe à la place" });
  if (await autre.isVisible()) await autre.click();
  await p.getByLabel("Mot de passe").filter({ visible: true }).fill("un mot de passe solide");
  await p.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await p.getByRole("link", { name: `Mon profil (${pseudo})` }).waitFor();
  await c.storageState({ path: `${DOSSIER}/${fichier}.json` });
  await c.close();
}
// Trois sessions : une membre bien installée, une nouvelle qui n'a rien fait, l'administrateur.
await inscrire("Mirabelle", "membre");
await inscrire("Nouveau", "neuf");
await inscrire("Orga", "admin");
await nav.close();
execFileSync("npm", ["run", "-s", "compte:admin", "--", "Orga", "--oui"], { stdio: "inherit" });

const [{ id: groupe }] = await sql`select id from groupe limit 1`;
for (const [nom, figurine] of AMIS) {
  const [c] = await sql`insert into compte (identifiant, nom_affiche, figurine, vu_le) values (${nom.toLowerCase()}, ${nom}, ${figurine}, now() - ${entre(1, 4000)} * interval '1 minute') on conflict (identifiant) do update set nom_affiche = excluded.nom_affiche returning id`;
  await sql`insert into membre (groupe_id, compte_id, role) values (${groupe}, ${c.id}, 'membre') on conflict do nothing`;
}
await sql`update compte set figurine = 'nain' where nom_affiche = 'Mirabelle'`;
await sql`update compte set figurine = 'randonneur' where nom_affiche = 'Orga'`;
const comptes = await sql`select id, nom_affiche as nom, figurine from compte where nom_affiche <> 'Nouveau'`;
const mira = comptes.find((c) => c.nom === "Mirabelle");
for (const c of comptes) {
  await sql`insert into score_course values (${c.id}, ${entre(300, 24000)}, ${entre(20, 600)}, ${entre(40, 400)}, now()) on conflict do nothing`;
  await sql`insert into score_lucarne (compte_id, points, tour, figurine, coupes) values (${c.id}, ${entre(3, 24)}, ${entre(1, 7)}, ${c.figurine ?? "nain"}, ${entre(0, 2)}) on conflict do nothing`;
  await sql`insert into score_plus (compte_id, kilos, bonnes, sujet) values (${c.id}, ${entre(40, 460)}, ${entre(4, 30)}, 'films') on conflict do nothing`;
  await sql`insert into score_neuf_vies (compte_id, hauteur, sardines, duree) values (${c.id}, ${entre(20, 420)}, ${entre(3, 90)}, ${entre(30, 300)}) on conflict do nothing`;
  await sql`insert into progression (compte_id, xp, minax) values (${c.id}, ${entre(100, 3000)}, ${entre(20, 400)}) on conflict (compte_id) do update set xp = excluded.xp, minax = excluded.minax`;
}
await sql`update progression set xp = 1230, minax = 385, compagnon = 'dragon', aura = 'boreale' where compte_id = ${mira.id}`;
for (const o of ["dragon", "fantome", "boreale"]) await sql`insert into gain (compte_id, cle, xp, minax, vu_le) values (${mira.id}, ${"achat:" + o}, 0, 0, now()) on conflict do nothing`;

for (let i = 0; i < 90; i++) {
  const jeu = ["course", "lucarne", "plus", "neuf", "etage", "balance", "nain", "poids-lourd", "bal-masque", "file"][i % 10];
  const duree = entre(40, 600);
  const [p] = await sql`insert into partie (jeu, debut_le, fin_le, duree, resultat) values (${jeu}, now() - ${i * 5 + 30} * interval '1 hour', now() - ${i * 5 + 30} * interval '1 hour' + ${duree} * interval '1 second', ${duree}, ${sql.json({ etage: entre(2, 15), billets: entre(10, 300) })}) returning id`;
  const solo = ["course", "plus", "neuf"].includes(jeu);
  const joueurs = solo ? [mira] : [mira, ...comptes.filter((c) => c !== mira).slice(i % 5, (i % 5) + 3)];
  const gagne = entre(0, joueurs.length - 1);
  for (const [place, j] of joueurs.entries()) await sql`insert into partie_joueur (partie_id, place, compte_id, nom, figurine, score, rang, gagnant) values (${p.id}, ${place}, ${j.id}, ${j.nom}, ${j.figurine}, ${entre(1, 60)}, ${solo ? null : place === gagne ? 1 : 2}, ${solo ? null : place === gagne})`;
}
for (let j = 0; j < 14; j++) for (const zone of ["accueil", "jeux", "tierlist", "jungles"]) await sql`insert into temps_passe values (${mira.id}, current_date - ${j}::int, ${zone}, ${entre(60, 2400)}) on conflict do nothing`;

const TIERLISTS = [
  ["Qui survivrait à une apocalypse", ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"], true],
  ["Les pires conducteurs", ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"], true],
  ["Les meilleurs goûters de tous les temps, de la maternelle au quatre-heures", ["Chocolatine", "Barre de céréales aux noisettes", "Compote", "Brioche", "Pain beurre", "Madeleine", "Gaufre", "Crêpe au sucre", "Yaourt à boire"], false],
  ["Capitales où partir", ["Lisbonne", "Rome", "Athènes", "Oslo", "Séoul", "Le Caire"], false],
  ["Sports à regarder", ["Football", "Curling", "Tennis de table", "Biathlon", "Sumo", "Fléchettes"], false],
  ["Mieux à deux", ["Pizza", "Canapé", "Voiture", "Film d'horreur"], false],
];
for (const [i, [titre, cartes, membres]] of TIERLISTS.entries()) {
  const auteur = comptes[i % comptes.length];
  const lignes = i === 3 ? ["Validé", "Ça passe", "Bof", "Jamais"] : ["S", "A", "B", "C", "D"];
  const [t] = await sql`insert into tierlist (titre, lignes, auteur_id, cree_le) values (${titre}, ${sql.json(lignes)}, ${auteur.id}, now() - ${i * 9} * interval '1 hour') returning id`;
  const ids = [];
  for (const [ordre, x] of cartes.entries()) {
    const [c] = await sql`insert into carte_tierlist (tierlist_id, ordre, genre, titre, figurine) values (${t.id}, ${ordre}, ${membres ? "bande" : "mot"}, ${x}, ${membres ? x : null}) returning id`;
    ids.push(c.id);
  }
  for (const c of comptes) if (i !== 1 || c !== mira) await sql`insert into classement_tierlist (tierlist_id, compte_id, places, aveugle) values (${t.id}, ${c.id}, ${sql.json(Object.fromEntries(ids.map((id) => [id, entre(0, lignes.length - 1)])))}, ${hasard() > 0.5})`;
}
const autre = comptes.find((c) => c.nom === "Marmite");
await sql`insert into contrat (tueur_id, cible_id, texte, sorte, etat, accepte_le, echeance) values (${mira.id}, ${autre.id}, 'Fais-lui dire « c''est pas faux » trois fois dans la même soirée.', 'vraie_vie', 'en_cours', now() - interval '2 days', now() + interval '5 days') on conflict do nothing`;
await sql.end();
console.log("Données fictives prêtes.");

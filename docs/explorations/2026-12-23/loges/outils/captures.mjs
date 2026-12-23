// Les captures de la galerie. node outils/captures.mjs <dossier>    (après node construire.mjs)
import path from "node:path";
import { maquette } from "./essai.mjs";
const D = path.resolve(process.argv[2] ?? "/tmp/loges/captures");
const m = await maquette();
const geste = (i, x) => async (p) => { await p.avancer(1); await p.evaluate(([i, x]) => { const L = window.loges; const o = L.etat().loge.objets.filter((q) => q.m === i)[x ?? 0]; L.gens()[0].utiliser(L.lieu, o, [], true); }, [i, x]); };
/** Va chez quelqu'un et lui fait coucou. */
const visite = (i) => async (p) => {
  await p.click("#visiter");
  await p.waitForTimeout(700);
  await p.evaluate((i) => window.loges.entrer(i), i);
  for (let k = 0; k < 12; k++) (await p.avancer(0.2), await p.waitForTimeout(120));
  await p.pret();
  await p.click("#coucou");
  for (let k = 0; k < 60 && !(await p.evaluate(() => window.loges.gens().every((g) => g.mode() === "repos"))); k++) await p.avancer(0.2);
  for (let k = 0; k < 3; k++) (await p.avancer(0.2), await p.waitForTimeout(60));
};
const file = [
  ["apercu", "apercu", "moi=gobelin", 7, geste("trone-gobelin")],
  ["pc", "ordinateur-maison", "moi=randonneur", 9, geste("canape")],
  ["pc", "ordinateur-toits", "moi=chat", 8, geste("fauteuil-suspendu")],
  ["pc", "ordinateur-amenager", "moi=nain&mode=amenager", 3, async (p) => { await p.click("[data-rayon=trophees]"); await p.evaluate(() => { const L = window.loges; L.choisir(L.etat().loge.objets.find((o) => o.m === "wagonnet").i); }); }],
  ["pc", "ordinateur-couloir", "moi=coureur&mode=couloir", 3, async (p) => { await p.evaluate(() => window.loges.couloir.vers(6)); }],
  ["pc", "ordinateur-compagnons", "moi=parrain&mode=amenager", 5, async (p) => { await p.click("[data-rayon=compagnon]"); await p.click('[data-compagnon="cactus-3"]'); }],
  ["pc", "ordinateur-coucou", "moi=nain", 0, visite(7)],
  ["tel", "telephone-sans-3d", "moi=nain", 0, async (p) => { await p.evaluate(() => window.ouvrirLoges({ moi: "nain", hote: "ours", mode: "couloir", rayon: "ambiances", passe: [], futur: [] }, true)); await p.waitForTimeout(4600); }],
  ["tel", "telephone-coucou", "moi=nain", 0, visite(4)],
  ["tel", "telephone-mine", "moi=nain", 8, geste("wagonnet")],
  ["tel", "telephone-amenager", "moi=parrain&mode=amenager", 2, async (p) => { await p.evaluate(() => { const L = window.loges; L.choisir(L.etat().loge.objets.find((o) => o.m.startsWith("bureau")).i); }); }],
  ["tel", "telephone-couloir", "moi=ours&mode=couloir", 3],
  ["couche", "telephone-couche", "moi=gorille", 5],
];
await Promise.all([0, 1, 2].map(async () => {
  for (let q; (q = file.shift()); ) {
    const [taille, nom, params, s, faire] = q;
    const p = await m.page(taille, params, { finesse: taille === "apercu" ? 1 : taille === "pc" ? 1.5 : 2 });
    await p.pret();
    await faire?.(p);
    await p.avancer(s, 0.1);
    await p.waitForTimeout(500);
    await p.avancer(0.2);
    if (nom === "apercu") await p.addStyleTag({ content: ".bas,#heures,#son{display:none!important}" });
    await p.screenshot({ path: `${D}/${nom}.png` });
    await p.close();
  }
}));
await m.fermer();

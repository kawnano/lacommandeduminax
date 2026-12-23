/** node --test essais.mjs : ce que l'économie promet, vérifié sur la simulation. */
import assert from "node:assert/strict";
import test from "node:test";
import { bilan, GROUPE, REGLES_PROPOSEES as P, vivre } from "./moteur.mjs";
import { site } from "./site.mjs";

const graines = Array.from({ length: 40 }, (_, i) => i + 1);

test("la même graine redonne la même année", () => {
  const an = () => JSON.stringify(vivre({ site, regles: P, graine: 7 }).joueurs.map((p) => p.jours));
  assert.equal(an(), an());
});

test("aucun Minax ne se perd ni ne s'invente", () => {
  for (const regles of [null, P])
    for (const graine of graines)
      for (const p of vivre({ site, regles, graine }).joueurs) {
        assert.equal(p.gagne, p.minax + p.depense + p.verse);
        assert.ok(p.minax >= 0);
      }
});

test("une journée pleine rapporte autant qu'aujourd'hui", () => {
  assert.equal(P.defi.reduce((a, b) => a + b, 0) + P.complete, site.BONUS_COMMANDE);
});

test("changer les règles ne change pas les jours de présence", () => {
  const visites = (regles) => vivre({ site, regles, graine: 3 }).joueurs.map((p) => p.visites);
  assert.deepEqual(visites(null), visites(P));
});

test("une absence ne coûte rien : ni Minax, ni objet, ni niveau", () => {
  for (const graine of graines) {
    const p = vivre({ site, regles: P, graine }).joueurs[GROUPE.indexOf("pause")];
    const [debut, fin] = p.r.absences[0];
    const { minax, objets, xp } = p.jours[debut - 1];
    const retour = p.jours[fin - 1];
    // Seule la grande commande de la semaine du départ peut encore tomber.
    assert.ok(retour.minax >= minax - 0 && retour.objets >= objets && retour.xp >= xp);
  }
});

test("jamais plus de trois tickets en attente", () => {
  for (const p of vivre({ site, regles: P, graine: 5 }).joueurs) assert.ok(p.tickets.length <= P.tickets);
});

test("le Bazar garde quelque chose à offrir toute l'année, même à qui vient tous les jours", () => {
  for (const graine of graines) {
    const a = vivre({ site, regles: P, graine });
    for (const p of a.joueurs) assert.equal(bilan(p, a, 365).vide, null);
  }
});

test("jouer sans fin ne rapporte rien de plus", () => {
  // Les gains viennent des défis (25 par jour, tickets compris) et de la grande commande (35 par semaine), plus les niveaux.
  const semaine = P.grande.reduce((a, b) => a + b, 0);
  for (const graine of graines) {
    const p = vivre({ site, regles: P, graine }).joueurs[0];
    const niveaux = Array.from({ length: site.niveauDe(p.xp).niveau }, (_, i) => site.cadeauDe(i + 1).minax).reduce((a, b) => a + b, 0);
    assert.ok(p.gagne <= site.MINAX_BIENVENUE + 365 * 25 + 52 * semaine + niveaux);
  }
});

test("la grande commande est à la portée d'un petit groupe comme d'un grand", () => {
  for (const groupe of [GROUPE, ["quotidien", "weekend", "passage", "passage"], ["weekend", "passage", "passage", "passage", "passage"]]) {
    const s = graines.flatMap((graine) => vivre({ site, regles: P, graine, groupe }).semaines);
    const pleines = s.filter((x) => x.palier === 3).length / s.length;
    assert.ok(pleines > 0.45 && pleines < 0.9, `${groupe.length} joueurs : ${pleines}`);
  }
});

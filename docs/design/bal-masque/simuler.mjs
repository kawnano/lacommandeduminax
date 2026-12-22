// Fait jouer l'ordinateur contre lui-même pour régler l'équilibre : node docs/design/bal-masque/simuler.mjs
import "./maquette/mots.js";
import "./maquette/regles.js";
const { Regles: R, Mots } = globalThis;
for (const p of Mots.PAIRES) { // chaque carton : pas de doublon, pas d'indice qui contient le mot
  const t = [...p.deux, ...p.a, ...p.b].map(R.simple);
  t.forEach((x, i) => { if (t.indexOf(x) !== i) console.log("doublon", p.mots, x); for (const w of p.mots) if (R.simple(w).split(" ").includes(x)) console.log("contient le mot", p.mots, x); });
  if (p.deux.length !== 10 || p.a.length !== 8 || p.b.length !== 8) console.log("compte", p.mots, p.deux.length, p.a.length, p.b.length);
}
for (const n of [4, 5, 6, 7, 8, 9]) for (const avecValse of [true, false]) {
  const N = 1000, s = { invites: 0, intrus: 0, vol: 0 }; let tours = 0, pareil = 0, dits = 0, blancsPremier = 0;
  for (let k = 0; k < N; k++) {
    const m = R.creer({ ids: R.melanger(R.IDS, Math.random).slice(0, n) });
    while (!m.fin) {
      if (m.tour === 1 && R.de(m, m.passage[0]).role === "blanc") blancsPremier++;
      for (const id of m.passage) { const i = R.idee(m, id); dits++; if (i === "Pareil") pareil++; R.dire(m, id, i); }
      if (avecValse) for (const g of R.valse(m)) for (const id of g) R.chuchoter(m, id, R.oreille(g, id), R.idee(m, id, true));
      const v = {}; for (const g of R.vivants(m)) v[g.id] = R.vote(m, g.id);
      const { cible } = R.depouiller(m, v), role = R.demasquer(m, cible);
      if (role !== "invite") R.deviner(m, cible, R.devineIA(m, cible));
      if (!R.issue(m)) R.tourSuivant(m);
    }
    s[m.fin.gagne]++; tours += m.tour;
  }
  console.log(n, avecValse ? "valse" : "sans ", Object.entries(s).map(([k, v]) => k + " " + Math.round(100 * v / N) + "%").join("  "), "tours", (tours / N).toFixed(1), "à court d'idée", (100 * pareil / dits).toFixed(1) + "%", blancsPremier);
}

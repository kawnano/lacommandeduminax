// Fait jouer l'ordinateur contre lui-même pour régler l'équilibre : node docs/design/bal-masque/simuler.mjs
import "./maquette/mots.js";
import "./maquette/regles.js";
const { Regles: R, Mots } = globalThis;
for (const p of Mots.PAIRES) { // chaque carton : pas de doublon, pas d'indice qui contient le mot
  const t = [...p.deux, ...p.a, ...p.b].map(R.simple);
  t.forEach((x, i) => { if (t.indexOf(x) !== i) console.log("doublon", p.mots, x); for (const w of p.mots) if (R.simple(w).split(" ").includes(x)) console.log("contient le mot", p.mots, x); });
  if (p.deux.length !== 10 || p.a.length !== 8 || p.b.length !== 8) console.log("compte", p.mots, p.deux.length, p.a.length, p.b.length);
}
for (const sans of ["proche", "rien"]) for (const n of [4, 5, 6, 7, 8, 9]) {
  const N = 3000; let eus = 0, egal = 0, tours = 0, plus = 0, pareil = 0, dits = 0;
  for (let k = 0; k < N; k++) {
    const m = R.creer({ ids: R.melanger(R.IDS, Math.random).slice(0, n), sans });
    for (;;) {
      for (const id of m.passage) { const i = R.idee(m, id); dits++; if (i === "Pareil") pareil++; R.dire(m, id, i); }
      if (m.tour >= R.TOURS) { const v = R.depouiller(m, Object.fromEntries(m.gens.map((g) => [g.id, R.vote(m, g.id)]))); if (!v.encore) { if (v.egal) egal++; R.demasquer(m, v.cible); break; } }
      R.tourSuivant(m);
    }
    tours += m.tour; if (m.tour > R.TOURS) plus++; if (m.fin.gagne === "invites") eus++;
  }
  const pc = (x, t = N) => (100 * x / t).toFixed(0) + " %";
  console.log(sans, n, "joueurs : intrus démasqué", pc(eus), ", tour en plus", pc(plus), ", tours en moyenne", (tours / N).toFixed(1), ", égalité finale", pc(egal), ", à court d'idée", pc(pareil, dits));
}

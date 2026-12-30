/* Le rythme du jeu, joué par un robot : node docs/design/tout-droit/simuler.mjs [parties] [montagnes] */
import "./maquette/regles.js";
await import("./maquette/partie.js");
await import("./maquette/robot.js");
const { R, Partie, robot } = globalThis;
const parties = Number(process.argv[2] || 4), montagnes = Number(process.argv[3] || 8);
/** Une montagne : combien de sorties, combien de minutes, la plus longue attente sur place, les cartes trouvées. */
function percer(e, adresse) {
  const p = new Partie(e), L = R.longueur(e); let t = 0, n = 0, pire = 0, suite = 0, sec = 0; const trouve = [];
  while (e.m < L && n < 200) { const m0 = e.m, a0 = e.arbres.length; robot.sortie(e, p, adresse); n++; const d = p.lampeMax + p.rendu - Math.max(0, p.reste); sec += d; suite = e.m === m0 ? suite + 1 : 0; pire = Math.max(pire, suite); if (e.arbres.length > a0) trouve.push(e.arbres.at(-1) + " s" + n); const l = e.m < L ? robot.achats(e) : []; t += d + 8 + l.length; }
  return { n, t: t / 60, pire, trouve, sec: sec / n };
}
for (let g = 0; g < parties; g++) {
  const e = R.neuf(), l = [];
  for (let k = 0; k < montagnes; k++) { e.sorties = 0; const mont = e.mont, r = percer(e, 0.3); R.percer(e); l.push(`${mont.trait} ${r.n} sorties ${Math.round(r.t)} min (${Math.round(r.sec)} s, attente ${r.pire}, ${e.cueillies} fl.)${r.trouve.length ? " [" + r.trouve.join(", ") + "]" : ""}`); if (r.n >= 200) break; const c = R.proposer(e, Math.random); R.partirVers(e, c[Math.floor(Math.random() * c.length)]); robot.achats(e); }
  console.log(`partie ${g + 1}\n  ` + l.join("\n  "));
}

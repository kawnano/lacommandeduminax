/* Le rythme du jeu, joué par un robot : node docs/design/tout-droit/simuler.mjs [parties] */
import "./maquette/regles.js";
await import("./maquette/partie.js");
await import("./maquette/robot.js");
const { R, Partie, robot } = globalThis;
function jouer(bavard, adresse) {
  const e = R.neuf(), p = new Partie(e); let t = 0, n = 0;
  while (e.m < R.LONGUEUR && n < 400) {
    const m0 = e.m; robot.sortie(e, p, adresse); n++; const l = robot.achats(e); t += p.lampeMax + 9 + l.length;
    if (bavard) console.log(`${n}`.padStart(3), `${(t / 60).toFixed(1)} min`.padStart(9), `${m0} -> ${e.m} m`.padEnd(14), `casses ${p.gains.casses}`.padEnd(12), `+${R.nombre(p.gains.cailloux)}`.padEnd(10), p.gains.gemmes.join("/").padEnd(16), l.join(" "));
  }
  return { n, t: t / 60 };
}
jouer(true, 0.4);
const l = Array.from({ length: Number(process.argv[2] || 10) }, () => jouer(false, 0.3)); console.log("sorties", l.map((x) => x.n).join(" "), "· minutes", l.map((x) => Math.round(x.t)).join(" "));

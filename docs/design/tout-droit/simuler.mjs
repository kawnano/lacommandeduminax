/* Le rythme du jeu, joué par un robot : node docs/design/tout-droit/simuler.mjs [parties] [tours de la Terre]
   Il achète le moins cher d'abord, vise mal, et fait le tour de la Terre quand il lui faut plus de dix sorties pour un palier. */
import "./maquette/regles.js";
await import("./maquette/partie.js");
await import("./maquette/robot.js");
const { R, Partie, robot } = globalThis;
const parties = Number(process.argv[2] || 2), tours = Number(process.argv[3] || 3);
for (let g = 0; g < parties; g++) {
  const e = R.neuf(); console.log(`partie ${g + 1}`);
  for (let t = 0; t <= tours; t++) {
    let p = new Partie(e), n = 0, min = 0, depuis = 0, palier = R.couche(e, 0), stop = false; const parPalier = [], montagnes = [], cartes = [];
    while (!stop && n < 400) {
      const a0 = e.arbres.length; robot.sortie(e, p, 0.3); n++; depuis++; min += (p.lampeMax + p.rendu - Math.max(0, p.reste) + 8) / 60; if (e.arbres.length > a0) cartes.push(`${e.arbres.at(-1)} s${n}`);
      if (e.m >= R.fin(e)) { R.percer(e); montagnes.push(Math.round(min)); const c = R.proposer(e, Math.random); R.partirVers(e, c[Math.floor(Math.random() * 3)]); p = new Partie(e); }
      min += robot.achats(e).length / 60; const c = R.couche(e, e.m); while (palier < c) { parPalier.push(depuis); depuis = 0; palier++; }
      if (depuis > 10 && R.gainEtoiles(e)) stop = true;
    }
    console.log(`  tour ${t} : ${palier} paliers, ${e.m} m, ${n} sorties, ${Math.round(min)} min ; montagnes percées à ${montagnes.slice(0, 12).join(", ")} min ; sorties par palier ${parPalier.slice(0, 48).join(" ")}${cartes.length ? " ; " + cartes.join(", ") : ""} ; + ${R.gainEtoiles(e)} étoiles`);
    if (!R.tourner(e)) break; for (;;) { const k = R.NOEUDS.filter((q) => q.a === "ciel" && R.peut(e, q.id)).sort((a, b) => R.prix(e, a.id) - R.prix(e, b.id))[0]; if (!k) break; R.acheter(e, k.id); } robot.achats(e);
  }
}

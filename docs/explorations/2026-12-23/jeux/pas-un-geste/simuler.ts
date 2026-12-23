/** Combien de nuits se gagnent, et comment : npx tsx docs/explorations/2026-12-23/jeux/pas-un-geste/simuler.ts [parties] */
import { avancer, creerPartie, OEUVRES, score } from "./regles";
import { creerRobot } from "./robot";
import { simulerGardien } from "./gardien";

const N = Number(process.argv[2] ?? 200);
for (const nuit of [1, 2, 3, 4, 5]) {
  for (const [nom, soin] of [["fonceur", 0], ["normal", 0.45], ["prudent", 0.95]] as const) {
    const fins = { sorti: 0, attrape: 0, jour: 0 };
    let oeuvres = 0, temps = 0, points = 0, sifflets = 0;
    for (let i = 0; i < N; i++) {
      const p = creerPartie(nuit, i * 7919 + nuit);
      const robot = creerRobot(soin);
      while (!p.fin) {
        avancer(p, robot(p));
        for (const e of p.evenements) if (e.quoi === "sifflet") sifflets++;
        p.evenements.length = 0;
      }
      fins[p.fin]++;
      if (p.fin === "sorti") {
        oeuvres += OEUVRES.filter((o) => p.prises[o].prise).length;
        temps += p.t;
        points += score(p).total;
      }
    }
    const g = fins.sorti || 1;
    console.log(`nuit ${nuit} ${nom.padEnd(8)} gagne ${Math.round((fins.sorti / N) * 100)} %  attrapé ${Math.round((fins.attrape / N) * 100)} %  jour ${Math.round((fins.jour / N) * 100)} %  | gagné : ${(oeuvres / g).toFixed(1)} œuvres, ${Math.round(temps / g)} s, ${Math.round(points / g)} pts | sifflets ${(sifflets / N).toFixed(1)}`);
  }
}
simulerGardien(N * 5);

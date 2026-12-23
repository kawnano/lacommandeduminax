/** Combien de nuits se gagnent, et comment : npx tsx docs/explorations/2026-12-23/jeux/pas-un-geste/simuler.ts [parties] */
import { avancer, creerPartie, score } from "./regles";
import { creerRobot } from "./robot";
import { simulerGardien } from "./gardien";

const N = Number(process.argv[2] ?? 200);
for (const nuit of [1, 2, 3, 4, 5]) {
  // Deux œuvres puis la corde, ou les trois : les deux choix doivent rapporter à peu près autant, en moyenne.
  for (const [nom, soin] of [["fonceur", 0], ["normal", 0.45], ["prudent", 0.95]] as const) for (const veut of [2, 3]) {
    const fins = { sorti: 0, attrape: 0, jour: 0 };
    let temps = 0, points = 0, sifflets = 0;
    for (let i = 0; i < N; i++) {
      const p = creerPartie(nuit, i * 7919 + nuit);
      const robot = creerRobot(soin, veut, i * 31 + 5);
      while (!p.fin) {
        avancer(p, robot(p));
        for (const e of p.evenements) if (e.quoi === "sifflet") sifflets++;
        p.evenements.length = 0;
      }
      fins[p.fin]++;
      if (p.fin === "sorti") {
        temps += p.t;
        points += score(p).total;
      }
    }
    const g = fins.sorti || 1;
    console.log(`nuit ${nuit} ${nom.padEnd(8)} vise ${veut} : gagne ${Math.round((fins.sorti / N) * 100)} %  attrapé ${Math.round((fins.attrape / N) * 100)} %  jour ${Math.round((fins.jour / N) * 100)} %  | ${Math.round(temps / g)} s, ${Math.round(points / g)} pts si gagné, ${Math.round(points / N)} en moyenne | sifflets ${(sifflets / N).toFixed(1)}`);
  }
}
simulerGardien(N * 5);

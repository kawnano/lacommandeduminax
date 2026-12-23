/** Joue chaque gâteau beaucoup de fois, à trois niveaux : npx tsx docs/explorations/2026-12-23/jeux/perdre-la-boule/simuler.ts [parties] */
import { graine, reflechir, trembler, essayer } from "./adversaire";
import { GATEAUX, PAR_TOTAL } from "./gateaux";
import { solSous } from "./physique";

const N = Number(process.argv[2] ?? 24);
const MAX = 9;
const niveaux = [
  ["débutant", 0.35, 24],
  ["habitué", 0.7, 50],
  ["expert", 0.95, 140],
] as const;
const totaux = niveaux.map(() => 0);
for (const [n, g] of GATEAUX.entries()) {
  const ligne: string[] = [];
  niveaux.forEach(([nom, adresse, essais], k) => {
    const coups: number[] = [];
    let noyades = 0;
    let duree = 0;
    for (let p = 0; p < N; p++) {
      const h = graine(p * 977 + n * 31 + k);
      let [x, z] = g.depart;
      let y = solSous(g, x, z, 9, 0)!.h;
      let t = h() * 10;
      let c = 0;
      for (; c < MAX; ) {
        const coup = trembler(reflechir(g, x, z, y, t, h, essais).pas(essais)!, adresse, h);
        const r = essayer(g, x, z, y, t, coup);
        t += r.duree + 1;
        duree += r.duree;
        c++;
        if (r.etat === "trou") break;
        if (r.etat === "noyee") {
          c++;
          noyades++;
          continue;
        }
        ({ x, z, y } = r);
      }
      coups.push(Math.min(c, MAX));
    }
    const m = coups.reduce((a, b) => a + b, 0) / N;
    totaux[k] += m;
    ligne.push(`${nom} ${m.toFixed(1)} (1er coup ${Math.round((coups.filter((c) => c === 1).length / N) * 100)} %, chocolat ${(noyades / N).toFixed(1)}, roule ${(duree / N / m).toFixed(1)} s)`);
  });
  console.log(`${n + 1}. ${g.nom} · par ${g.par} : ${ligne.join(" · ")}`);
}
console.log(`Total · par ${PAR_TOTAL} : ${niveaux.map(([nom], k) => `${nom} ${totaux[k].toFixed(1)}`).join(" · ")}`);

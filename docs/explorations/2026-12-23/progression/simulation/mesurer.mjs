/** node mesurer.mjs [nombre d'années] : plusieurs centaines d'années tirées au sort, aujourd'hui et avec la proposition. Écrit resultats.json. */
import fs from "node:fs";
import path from "node:path";
import { bilan, GROUPE, plusLongueAttente, REGLES_PROPOSEES, scenarios, vivre } from "./moteur.mjs";
import { site } from "./site.mjs";

const { objets: OBJETS } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "catalogues.json"), "utf8"));
const N = Number(process.argv[2] ?? 300);
const med = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const quantile = (l, q) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * q)];

export function mesurer(options, n = N, groupe = GROUPE) {
  const par = Object.fromEntries([...new Set(groupe)].map((r) => [r, { attente: [], vide: [], horizons: { 30: [], 90: [], 365: [] } }]));
  const statues = [];
  const paliers = [];
  for (let g = 1; g <= n; g++) {
    const a = vivre({ site, ...options, graine: g, groupe });
    statues.push(a.statues.length);
    paliers.push(...a.semaines.map((s) => s.palier));
    groupe.forEach((r, i) => {
      const p = a.joueurs[i];
      par[r].attente.push(plusLongueAttente(p, a.jours));
      par[r].vide.push(bilan(p, a, 365).vide ?? 9999);
      for (const h of [30, 90, 365]) par[r].horizons[h].push({ ...bilan(p, a, h), niveau: site.niveauDe(bilan(p, a, h).xp).niveau });
    });
  }
  const lignes = {};
  for (const [r, v] of Object.entries(par)) {
    lignes[r] = { attente: med(v.attente), vide: med(v.vide) === 9999 ? null : med(v.vide) };
    for (const h of [30, 90, 365]) {
      const l = v.horizons[h];
      lignes[r][h] = Object.fromEntries(["niveau", "minax", "objets", "verse", "disponibles"].map((k) => [k, med(l.map((x) => x[k]))]));
      lignes[r][h].minaxHaut = quantile(l.map((x) => x.minax), 0.9);
    }
  }
  return { lignes, statues: med(statues), paliers: [0, 1, 2, 3].map((k) => paliers.filter((p) => p === k).length / Math.max(1, paliers.length)) };
}

if (import.meta.filename === path.resolve(process.argv[1])) {
  const P = REGLES_PROPOSEES;
  // Ce qui manque quand on retire une seule idée, puis un petit groupe et un groupe peu présent.
  const sans = { tickets: { tickets: 0 }, grande: { grande: [0, 0, 0] }, arrivages: { arrivages: 0 } };
  const groupes = { petit: ["quotidien", "weekend", "passage", "passage"], rare: ["habitue", "weekend", "weekend", "passage", "passage", "passage", "passage", "passage", "passage"] };
  const r = {
    annees: N,
    regles: P,
    ...Object.fromEntries(Object.entries(scenarios(OBJETS)).map(([k, x]) => [k, mesurer(x)])),
    sans: Object.fromEntries(Object.entries(sans).map(([k, x]) => [k, mesurer(scenarios(OBJETS, { ...P, ...x }).proposition)])),
    groupes: Object.fromEntries(Object.entries(groupes).map(([k, g]) => [k, mesurer(scenarios(OBJETS).proposition, N, g)])),
  };
  fs.writeFileSync(path.join(import.meta.dirname, "resultats.json"), JSON.stringify(r, null, 1) + "\n");
  for (const [k, x] of [["aujourd'hui", r.aujourdhui], ["objets en plus", r.objets], ["proposition", r.proposition], ...Object.entries(r.sans).map(([k, x]) => [`sans ${k}`, x]), ...Object.entries(r.groupes).map(([k, x]) => [`groupe ${k}`, x])]) {
    console.log(`\n${k} (statues : ${x.statues}, paliers 0-3 : ${x.paliers.map((y) => y.toFixed(2))})`);
    for (const [n, l] of Object.entries(x.lignes)) console.log(n.padEnd(10), [30, 90, 365].map((h) => `J${h} niv ${l[h].niveau} · ${l[h].objets}/${l[h].disponibles} obj · ${l[h].minax} mx · don ${l[h].verse}`).join("  |  "), " vide J", l.vide, " attente", l.attente);
  }
}

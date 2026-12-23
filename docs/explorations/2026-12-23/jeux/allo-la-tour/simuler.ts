/**
 * Allô la tour, sans écran : npx tsx docs/explorations/2026-12-23/jeux/allo-la-tour/simuler.ts [vols par nuit, 100 au plus]
 * 1. le carnet, lu tel qu'il est écrit, donne-t-il toujours la bonne réponse ? 2. chaque nuit est-elle jouable, et de plus en plus dure ?
 */
import { BLANCHE, creerPartie, creerVol, noteDe, pas, PISTE, pousser, tirer, utiliser, type Cap, type Etape, type Fumee, type Humeur, type Objet, type Vol } from "./regles";

const VOLS = Math.min(100, Number(process.argv[2] ?? 100));
const inverse = <T extends string>(v: T, a: T, b: T): T => (v === a ? b : v === b ? a : v);

/** Ce que répond une tour qui ne connaît que le carnet, à un pilote qui ne dit que ce qu'il voit. */
function lire(vol: Vol, e: Etape): Cap | Objet | undefined {
  const c = vol.carnet;
  if (e.quoi === "balise") {
    let cap = c.balises.find((b) => b.id === e.id)?.cap;
    if (cap && c.consignes.includes("gd")) cap = inverse<Cap>(cap, "gauche", "droite");
    if (cap && c.consignes.includes("hb")) cap = inverse<Cap>(cap, "haut", "bas");
    return cap;
  }
  if (e.quoi === "passager") {
    if (c.chouchou?.qui === vol.passagers[e.qui]) return c.chouchou.objet;
    return c.humeurs[c.consignes.includes("humeur") ? inverse<Humeur>(e.humeur, "larmes", "baille") : e.humeur];
  }
  return c.pannes?.[c.consignes.includes("fumee") ? inverse<Fumee>(e.fumee, "verte", "rose") : e.fumee][e.temoin];
}
let faux = 0;
let lus = 0;
for (let n = 100; n < (BLANCHE + 1) * 100; n++) {
  const { vol } = creerPartie(creerVol(n), true);
  for (const e of vol.etapes) {
    lus++;
    if (lire(vol, e) !== e.bon) faux++;
  }
}
console.log(`carnet : ${lus} réponses lues, ${faux} fausse(s)`);

/** `lent` : secondes pour répondre ; `faute` : part de mauvaises réponses. */
const JOUEURS = [
  { nom: "parfait", lent: 3, faute: 0 },
  { nom: "moyen", lent: 6, faute: 0.12 },
  { nom: "absent", lent: 99, faute: 0 },
];
for (let nuit = 1; nuit <= BLANCHE; nuit++)
  for (const { nom, lent, faute } of JOUEURS) {
    const somme = { duree: 0, frayeurs: 0, foin: 0, note: 0, faites: 0 };
    for (let k = 0; k < VOLS; k++) {
      const vol = creerVol(nuit * 100 + k);
      const p = creerPartie(vol, false);
      let t = 0;
      for (; !p.fin && t < 900; t += 1 / 60) {
        const e = p.encours.find((c) => c.t > lent * (0.7 + ((k * 7 + p.faites * 13) % 10) / 16))?.e;
        const rate = ((k * 31 + p.faites * 17) % 100) / 100 < faute;
        if (e?.quoi === "balise") {
          if (!p.cap) pousser(p, rate ? (e.bon === "gauche" ? "haut" : "gauche") : e.bon);
        } else if (e) utiliser(p, rate ? (e.bon === "cle" ? "klaxon" : "cle") : e.bon);
        if (p.phase === "piste" && p.tPhase > 2 && lent < 50) {
          const but = vol.pistes.indexOf(vol.carnet.piste!);
          if (p.couloir !== but) pousser(p, but < p.couloir ? "gauche" : "droite");
        }
        if (p.phase === "arrondi" && p.tPhase > PISTE.arrondi + 0.1 && lent < 50) tirer(p);
        pas(p, 1 / 60);
      }
      somme.duree += t;
      somme.frayeurs += p.frayeurs;
      somme.foin += Number(p.fin === "foin");
      somme.note += noteDe(p);
      somme.faites += p.faites;
    }
    const m = (v: number, d = 1) => (v / VOLS).toFixed(d);
    console.log(`nuit ${nuit} ${nom} : ${m(somme.duree, 0)} s, ${m(somme.frayeurs)} frayeur(s), foin ${m(somme.foin * 100, 0)} %, note ${m(somme.note)}, ${m(somme.faites)} ennuis réglés`);
  }

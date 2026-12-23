/**
 * Le magot, l'épreuve : trois coffres. Pour chacun, un choix et une promesse sur le téléphone ; sur la télé, les promesses une par une et le
 * tic de ceux qui mentent ; un doigt à pointer ; la nuit, puis la lumière. Deux minutes au plus, planche comprise.
 */
import type { VueMagot } from "../commun";
import type { Contexte, Epreuve } from "../epreuves";
import { POINTS_PLACES } from "../commun";
import { piocher } from "../textes";
import { PAROLES } from "./paroles";
import { AMENDE, BOURSE, COFFRES, FAUX_TIC, intention, resoudre, soupcon, ticDe, type Acte, type Jeu, type Particularite, type Resultat } from "./regles";

/** Le temps de chaque moment (ms). Celui des promesses dépend du nombre de joueurs. */
export const TEMPS = { choix: [11_000, 8_000, 8_000], doute: 8_000, nuit: 1_700, lumiere: 4_800, rappel: 2_400, planche: 4_600, capitaine: 3_000 } as const;
export const parVoix = (n: number, silence: boolean) => Math.min(1_250, 9_600 / n) * (silence ? 0.75 : 1);

export function magot(c: Contexte): Epreuve {
  const total = COFFRES.length;
  // Le perroquet ou le silence au milieu, le gros coffre à la fin.
  const suite: Particularite[] = ["aucune", c.hasard() < 0.5 ? "perroquet" : "silence", "dernier"];
  const bourses = new Map(c.joueurs.map((j) => [j.id, BOURSE]));
  const mensonges = new Map(c.joueurs.map((j) => [j.id, 0]));
  let n = 0;
  let etape: VueMagot["etape"] = "choix";
  let choix = new Map<string, { fait: Acte; dit: Acte }>();
  let accuse = new Map<string, string | null>();
  let paroles: VueMagot["paroles"] = null;
  let orateur = -1;
  let perroquet: string | null = null;
  let resultat: Resultat | null = null;
  let rappel: VueMagot["rappel"] = null;
  let gains: Map<string, number> | null = null;
  const silence = () => suite[n - 1] === "silence";
  const nom = (id: string) => c.joueurs.find((j) => j.id === id)?.nom ?? "";
  const vrais = () => c.joueurs.filter((j) => j.enLigne);
  function aller(e: VueMagot["etape"], ms: number | null) {
    etape = e;
    c.minuteur(ms);
    c.changer();
  }
  /** Seulement si on en est toujours là : tout le monde a pu répondre avant la fin du temps. */
  const siEncore = (ms: number, f: () => void) => {
    const [ce, e] = [n, etape];
    c.dans(ms, () => n === ce && etape === e && f());
  };

  function coffre() {
    n++;
    choix = new Map();
    accuse = new Map();
    paroles = null;
    orateur = -1;
    perroquet = null;
    resultat = null;
    rappel = null;
    aller("choix", TEMPS.choix[n - 1]);
    if (n > 1) c.dire(suite[n - 1] === "silence" ? "magotSilence" : suite[n - 1] === "perroquet" ? "magotPerroquet" : "magotDernier");
    siEncore(TEMPS.choix[n - 1], parler);
    for (const j of c.joueurs) if (j.robot) c.dans(1_600 + c.hasard() * 3_800, choisirPour(j.id, j.figurine));
  }
  const choisirPour = (id: string, figurine: string) => {
    const ce = n;
    return () => void (n === ce && choisir(id, intention(figurine, n === total, c.joueurs.length, c.hasard)));
  };
  function choisir(id: string, x: { fait: Acte; dit: Acte }) {
    if (etape !== "choix" || choix.has(id) || !bourses.has(id)) return;
    choix.set(id, { fait: x.fait, dit: x.dit });
    c.changer();
    if (vrais().every((j) => choix.has(j.id))) siEncore(500, parler);
  }
  function parler() {
    // Qui n'a rien choisi partage, et le dit.
    for (const j of c.joueurs) if (!choix.has(j.id)) choix.set(j.id, { fait: "partager", dit: "partager" });
    paroles = c.joueurs.map((j) => {
      const { fait, dit } = choix.get(j.id)!;
      const cache = silence() ? fait === "voler" : dit !== fait;
      const p = PAROLES[j.figurine] ?? PAROLES.chat;
      return { id: j.id, dit: silence() ? null : dit, texte: silence() ? "" : piocher(p[dit], (x) => `magot|${x}`, c.vus, c.hasard), louche: c.hasard() < (cache ? ticDe(j.figurine).fuite : FAUX_TIC) };
    });
    orateur = -1;
    aller("parole", null);
    const pas = parVoix(c.joueurs.length, silence());
    paroles.forEach((_, k) => siEncore(700 + k * pas, () => ((orateur = k), c.changer())));
    siEncore(700 + paroles.length * pas + 200, douter);
  }
  function douter() {
    orateur = -1;
    if (suite[n - 1] === "perroquet") {
      // Il se pose sur quelqu'un qui n'a pas dit ce qu'il fait : un voleur, ou un honnête qui se vante.
      const m = c.joueurs.filter((j) => choix.get(j.id)!.dit !== choix.get(j.id)!.fait);
      perroquet = m.length ? m[Math.floor(c.hasard() * m.length)].id : null;
      c.dire(perroquet ? "magotPose" : "magotVide", { a: perroquet ? nom(perroquet) : "" });
    } else c.dire("magotDoute");
    aller("doute", TEMPS.doute);
    siEncore(TEMPS.doute, eteindre);
    const l = paroles!.map((p) => ({ ...p, perroquet: p.id === perroquet }));
    for (const j of c.joueurs)
      if (j.robot) {
        const qui = soupcon(j.id, l, j.force, c.hasard);
        const ce = n;
        c.dans(1_800 + c.hasard() * 4_200, () => n === ce && designer(j.id, qui));
      }
  }
  function designer(id: string, qui: string | null) {
    if (etape !== "doute" || accuse.has(id) || !bourses.has(id) || qui === id || (qui !== null && !bourses.has(qui))) return;
    accuse.set(id, qui);
    c.changer();
    if (vrais().every((j) => accuse.has(j.id))) siEncore(500, eteindre);
  }
  function eteindre() {
    const l = c.joueurs.map((j): Jeu => ({ id: j.id, or: bourses.get(j.id)!, fait: choix.get(j.id)!.fait, dit: silence() ? null : choix.get(j.id)!.dit, accuse: accuse.get(j.id) ?? null }));
    const r = resoudre(COFFRES[n - 1], l);
    aller("nuit", null);
    siEncore(TEMPS.nuit, () => eclairer(r));
  }
  function eclairer(r: Resultat) {
    resultat = r;
    for (const [id, g] of Object.entries(r.gains)) bourses.set(id, Math.max(0, bourses.get(id)! + g));
    for (const id of r.menteurs) mensonges.set(id, mensonges.get(id)! + 1);
    for (const id of r.menteurs) c.noter(id, { menti: 1 });
    for (const id of r.voleurs) if (r.issue === "vol" && !r.pris.includes(id)) c.noter(id, { vole: 1 });
    const libre = r.voleurs.find((v) => !r.pris.includes(v));
    if (r.issue === "vol") c.dire("magotVol", { a: nom(libre!) });
    else if (r.issue === "bagarre") {
      const [x, y] = r.voleurs.filter((v) => !r.pris.includes(v));
      c.dire("magotBagarre", { a: nom(x), b: nom(y) });
    } else if (r.pris.length) c.dire("magotPris", { a: nom(r.pris[0]) });
    else if (r.issue === "soude") c.dire("magotSoude");
    else c.dire("magotTrompe", { a: nom(r.trompes[0][0]), b: nom(r.trompes[0][1]) });
    aller("lumiere", null);
    // Un menteur que son visage avait trahi : on revoit le moment. Celui qui s'en est sorti d'abord, c'est là que ça fait mal.
    const vus = paroles!.filter((p) => p.louche && (r.menteurs.includes(p.id) || (silence() && r.voleurs.includes(p.id)))).map((p) => p.id);
    const qui = vus.find((id) => id === libre) ?? vus.find((id) => r.voleurs.includes(id)) ?? vus[0];
    siEncore(TEMPS.lumiere, () => {
      if (!qui) return suivant();
      rappel = { id: qui, signe: ticDe(c.joueurs.find((j) => j.id === qui)!.figurine).signe };
      aller("rappel", null);
      siEncore(TEMPS.rappel, suivant);
    });
  }
  /** Du plus riche au plus pauvre ; à égalité, qui a le moins menti passe devant. */
  const classer = () => c.joueurs.map((j) => j.id).sort((a, b) => bourses.get(b)! - bourses.get(a)! || mensonges.get(a)! - mensonges.get(b)! || a.localeCompare(b, "fr", { numeric: true }));
  let fin: VueMagot["fin"] = null;
  function suivant() {
    if (n < total) return coffre();
    const ordre = classer();
    fin = { capitaine: ordre[0], planche: ordre.at(-1)! };
    c.noter(fin.planche, { planche: 1 });
    c.dire("magotFin", { a: nom(fin.planche), b: nom(fin.capitaine) });
    aller("planche", null);
    siEncore(TEMPS.planche, () => {
      c.dire("magotCapitaine", { a: nom(ordre[0]) });
      aller("capitaine", null);
      siEncore(TEMPS.capitaine, () => {
        gains = new Map(ordre.map((id, i) => [id, POINTS_PLACES[Math.min(i, POINTS_PLACES.length - 1)]]));
        c.changer();
      });
    });
  }
  coffre();
  return {
    id: "magot",
    vue: () => ({
      id: "magot", etape, n, total, or: COFFRES[n - 1], particularite: suite[n - 1], bourses: Object.fromEntries(bourses), ont: [...(etape === "choix" ? choix : etape === "doute" ? accuse : [])].map(([id]) => id),
      paroles, orateur, perroquet, rappel, fin, gains: resultat?.gains ?? null,
      resultat: resultat && { issue: resultat.issue, voleurs: resultat.voleurs, pris: resultat.pris, menteurs: resultat.menteurs, trompes: resultat.trompes, accuse: Object.fromEntries([...accuse].flatMap(([id, q]) => (q ? [[id, q]] : []))) },
    }),
    prive: (id) => {
      const x = choix.get(id);
      return { id: "magot", fait: x?.fait ?? null, dit: silence() ? null : (x?.dit ?? null), accuse: accuse.has(id) ? { qui: accuse.get(id)! } : null };
    },
    geste: (id, g) => {
      if (g.type === "magot" && [g.fait, g.dit].every((x) => x === "partager" || x === "voler")) choisir(id, g);
      if (g.type === "designer") designer(id, typeof g.qui === "string" ? g.qui : null);
    },
    gains: () => gains,
  };
}
export { AMENDE };

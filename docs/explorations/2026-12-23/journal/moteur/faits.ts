/**
 * Des parties aux faits. Chaque détecteur lit les archives jusqu'à un instant et rend ce qui mérite un article.
 * Ce qui n'entre jamais ici : l'heure d'une partie, le nombre de parties d'une personne, son temps passé, ses votes secrets.
 */
import { JOUR, hasard } from "./mots";
import type { Archives, Fait, IdJeu, Partie, TypeFait } from "./types";

/** Les jeux dont le score se compare d'une partie à l'autre, et où le lire. */
const VALEUR: Partial<Record<IdJeu, (p: Partie) => number | null>> = {
  course: (p) => p.joueurs[0]?.score ?? null,
  plus: (p) => p.joueurs[0]?.score ?? null,
  neuf: (p) => p.joueurs[0]?.score ?? null,
  lucarne: (p) => p.resultat?.points ?? null,
};
export const JEUX_A_RECORD = Object.keys(VALEUR) as IdJeu[];
/** On s'y affronte : une victoire y prend quelque chose à quelqu'un. Dernier étage et La file se gagnent ensemble, le Bal masqué en équipe. */
const CONTRE: readonly IdJeu[] = ["lucarne", "nain", "balance", "poids"];
const SERIE = 4;
const FENETRE_DUEL = 21 * JOUR;

const borne = (x: number) => Math.max(0, Math.min(100, Math.round(x)));
const fait = (type: TypeFait, cle: string, le: number, jeu: IdJeu | null, qui: string[], ton: Fait["ton"], poids: number, n: Fait["n"] = {}, mots?: Fait["mots"]): Fait => ({ id: `${type}:${cle}`, type, le, jeu, qui, ton, poids: borne(poids), n, mots });

/** Une confrontation : au moins deux comptes, un seul premier. Les ex æquo ne battent personne. */
export function confrontation(p: Partie): { gagnant: string; perdants: string[] } | null {
  if (!CONTRE.includes(p.jeu) || p.joueurs.length < 2) return null;
  const premiers = p.joueurs.filter((j) => (p.jeu === "lucarne" || p.jeu === "poids" ? j.gagnant : j.rang === 1));
  if (premiers.length !== 1) return null;
  return { gagnant: premiers[0].qui, perdants: p.joueurs.filter((j) => j !== premiers[0]).map((j) => j.qui) };
}

export type Tenue = { jeu: IdJeu; qui: string; valeur: number; le: number };
/** Le meilleur score de chacun, jeu par jeu, du plus haut au plus bas. */
export function classements(a: Archives, fin: number): Map<IdJeu, Tenue[]> {
  const r = new Map<IdJeu, Tenue[]>();
  for (const jeu of JEUX_A_RECORD) {
    const par = new Map<string, Tenue>();
    for (const p of a.parties) {
      const valeur = p.jeu === jeu && p.le <= fin ? VALEUR[jeu]!(p) : null;
      const qui = p.joueurs[0]?.qui;
      if (valeur === null || !qui || valeur <= (par.get(qui)?.valeur ?? 0)) continue;
      par.set(qui, { jeu, qui, valeur, le: p.le });
    }
    r.set(jeu, [...par.values()].sort((x, y) => y.valeur - x.valeur || x.le - y.le));
  }
  return r;
}

function records(parties: Partie[]): Fait[] {
  const faits: Fait[] = [];
  for (const jeu of JEUX_A_RECORD) {
    let roi: Tenue | null = null;
    const mieux = new Map<string, number>();
    for (const p of parties) {
      const valeur = p.jeu === jeu ? VALEUR[jeu]!(p) : null;
      const qui = p.joueurs[0]?.qui;
      if (valeur === null || !qui) continue;
      const avant = mieux.get(qui) ?? 0;
      if (valeur <= avant) continue;
      mieux.set(qui, valeur);
      if (!roi || valeur > roi.valeur) {
        if (roi) {
          const jours = Math.floor((p.le - roi.le) / JOUR);
          const marge = (valeur - roi.valeur) / roi.valeur;
          const n = { valeur, ancien: roi.valeur, ecart: valeur - roi.valeur, jours };
          if (roi.qui === qui) faits.push(fait("record-soi", p.id, p.le, jeu, [qui], "gloire", 44 + marge * 60, n));
          else faits.push(fait("record", p.id, p.le, jeu, [qui, roi.qui], "gloire", 72 + Math.min(16, marge * 80) + Math.min(10, jours / 2), n));
        }
        roi = { jeu, qui, valeur, le: p.le };
      } else if (avant && valeur >= roi.valeur * 0.8) {
        faits.push(fait("record-perso", p.id, p.le, jeu, [qui, roi.qui], "gloire", 26 + (valeur / roi.valeur) * 14, { valeur, ancien: avant, manque: roi.valeur - valeur }));
      }
    }
  }
  return faits;
}

function series(parties: Partie[]): Fait[] {
  const faits: Fait[] = [];
  const etat = new Map<string, { n: number; le: number; jeu: IdJeu; id: string; bourreau: string | null }>();
  for (const p of parties) {
    const c = confrontation(p);
    if (!c) continue;
    for (const qui of [c.gagnant, ...c.perdants]) {
      const signe = qui === c.gagnant ? 1 : -1;
      const avant = etat.get(qui)?.n ?? 0;
      if (avant >= SERIE && signe < 0) faits.push(fait("fin-serie", p.id + qui, p.le, p.jeu, [qui, c.gagnant], "honte", 46 + avant * 5, { n: avant }));
      if (avant <= -SERIE && signe > 0) faits.push(fait("delivrance", p.id + qui, p.le, p.jeu, [qui, c.perdants[0]], "gloire", Math.min(82, 48 + -avant * 4), { n: -avant }));
      etat.set(qui, { n: Math.sign(avant) === signe ? avant + signe : signe, le: p.le, jeu: p.jeu, id: p.id, bourreau: signe < 0 ? c.gagnant : c.perdants[0] });
    }
  }
  // Une série en cours : un seul article, daté de la dernière partie.
  for (const [qui, e] of etat) {
    const avec = e.bourreau ? [qui, e.bourreau] : [qui];
    if (e.n >= SERIE) faits.push(fait("serie-v", e.id + qui, e.le, e.jeu, avec, "gloire", Math.min(84, 38 + e.n * 6), { n: e.n }));
    if (e.n <= -SERIE) faits.push(fait("serie-d", e.id + qui, e.le, e.jeu, avec, "honte", Math.min(66, 36 + -e.n * 5), { n: -e.n }));
  }
  return faits;
}

export type Duel = { a: string; b: string; va: number; vb: number; suite: { gagnant: string; p: Partie }[] };
/** Les face-à-face des trois dernières semaines : seulement les parties à deux, où l'on sait qui a battu qui. */
export function duels(parties: Partie[], fin: number): Duel[] {
  const par = new Map<string, Duel>();
  for (const p of parties) {
    const c = p.le > fin - FENETRE_DUEL && p.joueurs.length === 2 ? confrontation(p) : null;
    if (!c) continue;
    const [a, b] = [c.gagnant, c.perdants[0]].sort();
    const d = par.get(`${a}|${b}`) ?? { a, b, va: 0, vb: 0, suite: [] };
    d[c.gagnant === a ? "va" : "vb"]++;
    d.suite.push({ gagnant: c.gagnant, p });
    par.set(`${a}|${b}`, d);
  }
  return [...par.values()].sort((x, y) => y.suite.length - x.suite.length || x.a.localeCompare(y.a));
}

function rivalites(parties: Partie[], fin: number): Fait[] {
  const faits: Fait[] = [];
  for (const d of duels(parties, fin)) {
    const total = d.suite.length;
    const der = d.suite.at(-1)!;
    const autre = der.gagnant === d.a ? d.b : d.a;
    let k = 0;
    while (k < total && d.suite[total - 1 - k].gagnant === der.gagnant) k++;
    if (k >= SERIE) faits.push(fait("bete-noire", der.p.id, der.p.le, der.p.jeu, [autre, der.gagnant], "honte", 44 + k * 5, { n: k, total }));
    else if (total >= 5 && Math.abs(d.va - d.vb) <= 1) {
      const [g, p] = der.gagnant === d.a ? [d.va, d.vb] : [d.vb, d.va];
      faits.push(fait("rivalite", der.p.id, der.p.le, der.p.jeu, [der.gagnant, autre], "neutre", 50 + total * 2.2, { pour: g, contre: p, total }));
    }
    // L'exploit : battre quelqu'un qui gagnait presque toujours.
    const avant = d.suite.slice(0, -1);
    const lui = avant.filter((s) => s.gagnant === autre).length;
    if (avant.length >= SERIE && lui / avant.length >= 0.8) faits.push(fait("exploit", der.p.id, der.p.le, der.p.jeu, [der.gagnant, autre], "gloire", 62 + avant.length * 2, { n: lui, total: avant.length }));
  }
  return faits;
}

function matchs(parties: Partie[]): Fait[] {
  return parties.flatMap((p) => {
    const c = p.jeu === "lucarne" && p.joueurs.length === 2 ? confrontation(p) : null;
    if (!c) return [];
    const pour = p.joueurs.find((j) => j.qui === c.gagnant)!.score ?? 0;
    const contre = p.joueurs.find((j) => j.qui !== c.gagnant)!.score ?? 0;
    const retard = p.resultat?.remontee ?? 0;
    if (retard >= 3) return [fait("remontee", p.id, p.le, p.jeu, [c.gagnant, c.perdants[0]], "gloire", 58 + retard * 6, { pour, contre, retard })];
    return pour - contre >= 5 ? [fait("raclee", p.id, p.le, p.jeu, [c.perdants[0], c.gagnant], "honte", 46 + (pour - contre) * 3, { pour, contre })] : [];
  });
}

const RANGS = ["S", "A", "B", "C", "D"];
function tierlists(a: Archives, fin: number): Fait[] {
  const faits: Fait[] = [];
  const passe = new Map<string, number[]>();
  const joueurDe = new Map(a.joueurs.map((j) => [j.figurine, j.id]));
  const figurineDe = new Map(a.joueurs.map((j) => [j.id, j.figurine]));
  for (const c of [...a.classements].filter((x) => x.le <= fin).sort((x, y) => x.le - y.le)) {
    for (const [figurine, rang] of Object.entries(c.places)) {
      const qui = joueurDe.get(figurine);
      const avant = passe.get(figurine) ?? [];
      const moyenne = avant.reduce((s, x) => s + x, 0) / (avant.length || 1);
      if (qui && avant.length >= 3) {
        const saut = moyenne - rang;
        const mots = { rang: RANGS[rang], avant: RANGS[Math.round(moyenne)], titre: c.titre };
        if (figurineDe.get(c.par) === figurine) {
          if (rang === 0 && moyenne >= 1.8) faits.push(fait("modestie", c.id + figurine, c.le, null, [qui], "honte", 50 + moyenne * 6, {}, mots));
        } else if (Math.abs(saut) >= 1.8) faits.push(fait(saut > 0 ? "envolee" : "krach", c.id + figurine, c.le, null, [qui, c.par], saut > 0 ? "gloire" : "honte", 40 + Math.abs(saut) * 9, { saut: Math.abs(saut) }, mots));
      }
      passe.set(figurine, [...avant, rang].slice(-8));
    }
  }
  return faits;
}

const contrats = (a: Archives, fin: number): Fait[] =>
  a.contrats
    .filter((c) => c.le <= fin)
    .map((c) => (c.etat === "rempli" ? fait("contrat", c.id, c.le, null, [c.cible, c.tueur], "honte", 58) : fait("contrat-rate", c.id, c.le, null, [c.tueur, c.cible], "honte", 42)));

/** Tous les faits connus à l'instant `fin`, du plus récent au plus ancien. Qui ne veut pas paraître n'est dans aucun. */
export function tousLesFaits(a: Archives, fin: number): Fait[] {
  const parties = a.parties.filter((p) => p.le <= fin).sort((x, y) => x.le - y.le || hasard(x.id) - hasard(y.id));
  return sansRetires(a, [...records(parties), ...series(parties), ...rivalites(parties, fin), ...matchs(parties), ...tierlists(a, fin), ...contrats(a, fin)])
    .sort((x, y) => y.le - x.le || y.poids - x.poids);
}

/** Les petits faits : un résultat, un score, sans rien d'extraordinaire. Ils ne servent qu'à remplir un numéro mince. Pas d'écart moqueur, juste ce qui s'est passé. */
export function petitsFaits(a: Archives, fin: number, depuis: number, racontes: string[]): Fait[] {
  // Une partie déjà racontée en grand ne se raconte pas une deuxième fois en petit.
  const racontees = racontes.map((id) => id.slice(id.indexOf(":") + 1));
  const faits = a.parties.filter((p) => p.le <= fin && p.le > depuis && !racontees.some((x) => x.startsWith(p.id))).flatMap((p) => {
    const c = confrontation(p);
    if (c) return [fait("resultat", p.id, p.le, p.jeu, p.joueurs.length === 2 ? [c.gagnant, c.perdants[0]] : [c.gagnant, p.joueurs.find((j) => j.rang === 2)?.qui ?? c.perdants[0]], "neutre", 24)];
    const valeur = VALEUR[p.jeu]?.(p) ?? null;
    return valeur ? [fait("score", p.id, p.le, p.jeu, [p.joueurs[0].qui], "neutre", 18, { valeur })] : [];
  });
  return sansRetires(a, faits);
}

/** Le numéro où il ne reste que la rédaction elle-même. */
export const faitRedaction = (fin: number): Fait => fait("redaction", String(Math.floor(fin / JOUR)), fin, null, [], "neutre", 10);

/** Les jours calmes : ce qui reste vrai quand rien de neuf n'est arrivé. Une seule sorte de chaque, daté de l'instant du numéro. */
export function faitsCalmes(a: Archives, fin: number, tous: Fait[], cote: { figurine: string; rang: string; cours: number }[]): Fait[] {
  const jour = Math.floor(fin / JOUR);
  const faits: Fait[] = [];
  // Un grand moment d'il y a une à neuf semaines. Jamais une moquerie : elle a déjà servi une fois.
  for (const f of tous) {
    const age = Math.floor((fin - f.le) / JOUR);
    if (f.ton !== "gloire" || f.poids < 60 || f.type === "delivrance" || age < 7 + (hasard(f.id) % 20) || age > 70 || f.type === "serie-v") continue;
    faits.push({ ...fait("souvenir", f.id, fin, f.jeu, f.qui, "neutre", 14 + f.poids / 12 + (hasard(f.id + jour) % 12), { ...f.n, jours: age }, { ...f.mots, type: f.type }) });
  }
  for (const [jeu, [roi]] of classements(a, fin)) {
    const jours = roi ? Math.floor((fin - roi.le) / JOUR) : 0;
    if (jours >= 5) faits.push(fait("cavale", `${jeu}${roi.qui}${jour}`, fin, jeu, [roi.qui], "neutre", 18 + Math.min(10, jours / 4), { valeur: roi.valeur, jours }));
  }
  for (const d of duels(a.parties.filter((p) => p.le <= fin).sort((x, y) => x.le - y.le), fin)) {
    if (d.suite.length < 4 || Math.abs(d.va - d.vb) > 1) continue;
    const [x, y, vx, vy] = d.va >= d.vb ? [d.a, d.b, d.va, d.vb] : [d.b, d.a, d.vb, d.va];
    faits.push(fait("belle", `${x}${y}${jour}`, fin, d.suite.at(-1)!.p.jeu, [x, y], "neutre", 24, { pour: vx, contre: vy }));
  }
  const premier = a.joueurs.find((j) => j.figurine === cote[0]?.figurine);
  if (premier && cote[0].cours >= 50) faits.push(fait("sommet", `${premier.id}${jour}`, fin, null, [premier.id], "neutre", 17, {}, { rang: cote[0].rang }));
  return sansRetires(a, faits);
}
export const CALMES: ReadonlySet<TypeFait> = new Set<TypeFait>(["souvenir", "cavale", "belle", "sommet", "redaction"]);

function sansRetires(a: Archives, faits: Fait[]): Fait[] {
  const retires = new Set(a.joueurs.filter((j) => j.retire).map((j) => j.id));
  return faits.filter((f) => !f.qui.some((q) => retires.has(q)));
}

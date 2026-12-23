/** La mise en page : quels faits paraissent, dans quel ordre, et les rubriques fixes (records, Bourse, météo, face-à-face). */
import { classements, confrontation, duels, tousLesFaits, type Tenue } from "./faits";
import { JOUR, hasard, jourDe, mesure } from "./mots";
import { annoncer, avisDeRecherche, necrologie, rediger, valeurDuJour } from "./redaction";
import type { Archives, Article, Decor, Edition, Fait, Joueur, LigneDuel, LigneRecord, Meteo, Podium, Valeur } from "./types";

const ASSEZ = 7, MINIMUM = 6;
const PREMIER_NUMERO = Date.parse("2026-11-01T12:00:00Z");

const RECORDS = new Set(["record", "record-soi", "record-perso"]);
/** La même histoire vue de deux côtés : la même partie, le même record, ou les deux mêmes personnes l'une contre l'autre. */
const memeAffaire = (a: Fait, b: Fait) =>
  (a.le === b.le && a.jeu === b.jeu && a.qui.some((q) => b.qui.includes(q))) ||
  (a.type === b.type && a.qui[0] === b.qui[0] && a.jeu === b.jeu) ||
  (RECORDS.has(a.type) && RECORDS.has(b.type) && a.jeu === b.jeu) ||
  (a.qui.length > 1 && a.qui.length === b.qui.length && a.qui.every((q) => b.qui.includes(q)));

/** Combien de fois chacun paraît, hors tableaux. */
const PRESENCES = 2;
export const presences = (faits: Fait[]) => {
  const n = new Map<string, number>();
  for (const q of faits.flatMap((f) => f.qui)) n.set(q, (n.get(q) ?? 0) + 1);
  return n;
};

/**
 * Les plus forts d'abord, mais variés : une histoire n'est racontée qu'une fois, une moquerie par personne, deux présences au plus (`plafond`).
 * `deja` : ce qui est déjà dans le numéro (l'événement d'une édition spéciale).
 */
export function choisir(faits: Fait[], max: number, dejaMoques: ReadonlySet<string> = new Set(), deja: Fait[] = [], plafond = PRESENCES): Fait[] {
  const pris = [...deja];
  const reste = faits.filter((f) => !deja.includes(f));
  while (pris.length < max && reste.length) {
    const vus = presences(pris);
    const note = (f: Fait) => {
      const vu = f.qui.reduce((n, q) => n + (vus.get(q) ?? 0), 0);
      const type = pris.filter((p) => p.type === f.type).length;
      return f.poids - vu * 12 - type * 14 - (!pris.length && f.ton === "honte" && dejaMoques.has(f.qui[0]) ? 60 : 0);
    };
    reste.sort((x, y) => note(y) - note(x) || x.id.localeCompare(y.id));
    const f = reste.shift()!;
    if (pris.some((p) => memeAffaire(p, f)) || pris.filter((p) => p.type === f.type).length >= 2) continue;
    if (f.ton === "honte" && pris.some((p) => p.ton === "honte" && p.qui[0] === f.qui[0])) continue;
    if (f.qui.some((q) => (vus.get(q) ?? 0) >= plafond)) continue;
    pris.push(f);
  }
  return pris;
}

const enCours = (a: Archives, fin: number): Archives => {
  const retires = new Set(a.joueurs.filter((j) => j.retire).map((j) => j.id));
  return { ...a, parties: a.parties.filter((p) => p.le <= fin && !p.joueurs.some((j) => retires.has(j.qui))) };
};

export function lignesRecords(a: Archives, fin: number): LigneRecord[] {
  return [...classements(enCours(a, fin), fin)].flatMap(([jeu, l]: [LigneRecord["jeu"], Tenue[]]) => {
    if (!l.length) return [];
    const [roi, suivant] = l;
    return [{ jeu, qui: roi.qui, valeur: mesure(jeu, roi.valeur), depuis: Math.floor((fin - roi.le) / JOUR), talonne: suivant ? { qui: suivant.qui, ecart: mesure(jeu, roi.valeur - suivant.valeur) } : null }];
  });
}

export function lignesDuels(a: Archives, fin: number, max = 4): LigneDuel[] {
  return duels(enCours(a, fin).parties.sort((x, y) => x.le - y.le), fin).slice(0, max).map((d) => ({ a: d.a, b: d.b, va: d.va, vb: d.vb, derniers: d.suite.slice(-7).map((s) => (s.gagnant === d.a ? "a" : "b")) }));
}

/** Le cours d'une figurine : la moyenne de ses quatre derniers rangs, de 0 (toujours D) à 100 (toujours S). */
export function cours(a: Archives, fin: number): Valeur[] {
  const listes = a.classements.filter((c) => c.le <= fin).sort((x, y) => x.le - y.le);
  const retires = new Set(a.joueurs.filter((j) => j.retire).map((j) => j.figurine));
  return [...new Set(listes.flatMap((c) => Object.keys(c.places)))].filter((f) => !retires.has(f)).map((figurine) => {
    const rangs = listes.filter((c) => c.places[figurine] !== undefined).map((c) => 100 - c.places[figurine] * 25);
    const histoire = rangs.map((_, i) => { const l = rangs.slice(Math.max(0, i - 3), i + 1); return Math.round(l.reduce((s, x) => s + x, 0) / l.length); });
    const [avant, maintenant] = [histoire.at(-2) ?? histoire.at(-1)!, histoire.at(-1)!];
    return { figurine, rang: "DCBAS"[Math.round(maintenant / 25)], cours: maintenant, variation: maintenant - avant, histoire: histoire.slice(-12) };
  }).sort((x, y) => y.cours - x.cours || y.variation - x.variation || x.figurine.localeCompare(y.figurine));
}

const TEMPS: Record<Meteo["temps"], string[]> = {
  soleil: ["Sortez les trophées", "Moral au plus haut"],
  eclaircies: ["Doux, avec de la chance", "Belles éclaircies"],
  nuages: ["Temps variable", "Couvert, à surveiller"],
  averses: ["Pluie de défaites", "Sortez le parapluie"],
  orage: ["Restez à l'abri", "Avis de tempête"],
};
/** La météo de chacun, d'après ses cinq dernières confrontations. Aucune partie : pas de bulletin. */
export function meteo(a: Archives, fin: number): Meteo[] {
  const par = new Map<string, boolean[]>();
  for (const p of enCours(a, fin).parties.sort((x, y) => x.le - y.le)) {
    const c = p.le > fin - 14 * JOUR ? confrontation(p) : null;
    if (!c) continue;
    for (const qui of [c.gagnant, ...c.perdants]) par.set(qui, [...(par.get(qui) ?? []), qui === c.gagnant].slice(-5));
  }
  const ordre = ["soleil", "eclaircies", "nuages", "averses", "orage"] as const;
  return [...par].map(([qui, l]) => {
    const part = l.filter(Boolean).length / l.length;
    const temps = part >= 0.8 ? "soleil" : part >= 0.6 ? "eclaircies" : part >= 0.4 ? "nuages" : part > 0 ? "averses" : "orage";
    return { qui, temps, texte: TEMPS[temps][hasard(qui + jourDe(fin)) % 2] } satisfies Meteo;
  }).sort((x, y) => ordre.indexOf(x.temps) - ordre.indexOf(y.temps) || x.qui.localeCompare(y.qui));
}

const annuaire = (a: Archives): Map<string, Joueur> => new Map(a.joueurs.map((j) => [j.id, j]));

function articlesDe(faits: Fait[], joueurs: Map<string, Joueur>, evite: ReadonlySet<string>): (Article & { plume: string })[] {
  const pris = new Set<string>();
  const decors = new Map<Decor, number>();
  return faits.map((f) => {
    const x = rediger(f, joueurs, pris, evite, decors);
    pris.add(x.plume);
    decors.set(x.photo.decor, (decors.get(x.photo.decor) ?? 0) + 1);
    return x;
  });
}

/** Le numéro arrêté à l'instant `fin`. `censures` : les articles retirés par leur sujet ; ils laissent leur place au suivant à la une. */
export function edition(a: Archives, fin: number, { speciale = false, veille = true }: { speciale?: boolean; veille?: boolean } = {}): Edition {
  const joueurs = annuaire(a);
  const faits = tousLesFaits(a, fin);
  // Le numéro d'hier : on n'en reprend ni les phrases, ni la personne moquée à la une.
  const hier = veille ? edition(a, fin - JOUR, { veille: false }) : null;
  const moques = new Set(hier?.une?.fait.ton === "honte" ? [hier.une.fait.qui[0]] : []);
  const parus = new Set(hier?.articles.map((x) => x.id));
  // Ceux du jour et de la veille d'abord ; s'ils ne remplissent pas le numéro, on remonte jusqu'à trois jours. Un numéro trop mince accepte
  // une troisième présence.
  const depuis = (jours: number) => faits.filter((f) => f.le > fin - jours * JOUR && !parus.has(f.id));
  const frais = depuis(1.5);
  const vedette = speciale ? [...frais].sort((x, y) => y.le - x.le || y.poids - x.poids)[0] : null;
  let choisis = choisir(frais, 9, moques, vedette ? [vedette] : []);
  if (choisis.length < ASSEZ) choisis = choisir(depuis(3), ASSEZ, moques, choisis);
  if (choisis.length < MINIMUM) choisis = choisir(depuis(3), MINIMUM, moques, choisis, PRESENCES + 1);
  const articles = articlesDe(choisis, joueurs, new Set(hier?.articles.map((x) => (x as Article & { plume: string }).plume)));
  // Les petites rubriques parlent d'autre chose que les articles, et d'abord de qui on a le moins vu.
  const vus = presences(choisis);
  const libre = (...qui: string[]) => qui.every((q) => (vus.get(q) ?? 0) < PRESENCES);
  const noter = (...qui: string[]) => { for (const q of qui) vus.set(q, (vus.get(q) ?? 0) + 1); };
  const semaine = faits.filter((f) => f.le > fin - 5 * JOUR && !choisis.some((c) => c === f || memeAffaire(c, f)));
  const bourse = cours(a, fin);
  const records = lignesRecords(a, fin);
  const parFigurine = (f: string) => a.joueurs.find((j) => j.figurine === f && !j.retire)?.id ?? f;

  const valeur = articles.some((x) => x.rubrique === "La Bourse") ? undefined : [...bourse].filter((v) => v.variation).sort((x, y) => Number(libre(parFigurine(y.figurine))) - Number(libre(parFigurine(x.figurine))) || Math.abs(y.variation) - Math.abs(x.variation))[0];
  if (valeur?.variation) noter(parFigurine(valeur.figurine));
  const cavale = articles.some((x) => x.rubrique === "Faits divers") ? undefined : [...records].filter((x) => !choisis.some((f) => RECORDS.has(f.type) && f.jeu === x.jeu)).sort((x, y) => Number(libre(y.qui)) - Number(libre(x.qui)) || y.depuis - x.depuis)[0];
  if (cavale) noter(cavale.qui);
  const partis = semaine.filter((f) => (f.type === "fin-serie" || f.type === "record") && libre(...f.qui)).slice(0, 1);
  for (const f of partis) noter(...f.qui);
  // Trois petites annonces, une par personne et par sorte ; celles des gens déjà bien servis ne passent qu'en dernier.
  const annonces: Edition["annonces"] = [];
  const passes = new Set<string>();
  for (const f of [...semaine.filter((x) => libre(...x.qui)), ...semaine]) {
    const texte = annonces.length >= 3 || partis.includes(f) || passes.has(f.type) || f.qui.some((q) => passes.has(q)) ? null : annoncer(f, joueurs);
    if (!texte) continue;
    for (const x of [f.type, ...f.qui]) passes.add(x);
    annonces.push({ id: f.id, texte });
  }
  const bulletins = meteo(a, fin);
  const beau = bulletins.filter((m) => m.temps === bulletins[0].temps).sort((x, y) => (vus.get(x.qui) ?? 0) - (vus.get(y.qui) ?? 0));
  return {
    jour: jourDe(fin),
    numero: Math.floor((fin - PREMIER_NUMERO) / JOUR) + 1,
    speciale,
    une: articles[0] ?? null,
    articles,
    annonces,
    necrologie: partis.map((f) => ({ id: f.id, texte: necrologie(f, joueurs) })),
    meteo: bulletins,
    presente: beau[0]?.qui ?? null,
    bourse,
    valeurDuJour: valeurDuJour(valeur),
    records,
    recherche: avisDeRecherche(cavale, joueurs),
    duels: lignesDuels(a, fin),
  };
}

/** Le numéro du dimanche : le podium des sept derniers jours et ses cinq histoires. Une victoire vaut 1, un record du site vaut 3. */
export function semaine(a: Archives, fin: number): Podium {
  const joueurs = annuaire(a);
  const faits = tousLesFaits(a, fin).filter((f) => f.le > fin - 7 * JOUR);
  const points = new Map<string, { qui: string; victoires: number; records: number }>();
  const de = (qui: string) => points.get(qui) ?? points.set(qui, { qui, victoires: 0, records: 0 }).get(qui)!;
  for (const p of enCours(a, fin).parties) {
    const c = p.le > fin - 7 * JOUR ? confrontation(p) : null;
    if (c) de(c.gagnant).victoires++;
  }
  for (const f of faits) if (f.type === "record" || f.type === "record-soi") de(f.qui[0]).records++;
  const total = (x: { victoires: number; records: number }) => x.victoires + 3 * x.records;
  return {
    places: [...points.values()].sort((x, y) => total(y) - total(x) || y.records - x.records || x.qui.localeCompare(y.qui)).slice(0, 3),
    articles: articlesDe(choisir(faits, 5), joueurs, new Set()),
    duel: lignesDuels(a, fin, 1)[0] ?? null,
  };
}

/** La mise en page : quels faits paraissent, dans quel ordre, et les rubriques fixes (records, Bourse, météo, face-à-face). */
import { classements, confrontation, duels, faitRedaction, faitsCalmes, petitsFaits, tousLesFaits, type Tenue } from "./faits";
import { JOUR, hasard, jourDe, mesure } from "./mots";
import { annoncer, avisDeRecherche, necrologie, rediger, rubriqueDe, valeurDuJour } from "./redaction";
import type { Archives, Article, Decor, Edition, Fait, Joueur, LigneDuel, LigneRecord, Meteo, Podium, Souvenir, TypeFait, Valeur } from "./types";

const ASSEZ = 7, MINIMUM = 6, CALME = 5;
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

/** Ces histoires-là durent : on n'y revient que si elles ont vraiment avancé, ou au bout d'un moment. */
const FEUILLETONS: Partial<Record<TypeFait, { repos: number; pas: number }>> = {
  "serie-v": { repos: 10, pas: 3 }, "serie-d": { repos: 14, pas: 4 }, "bete-noire": { repos: 14, pas: 3 }, rivalite: { repos: 10, pas: 4 },
  cavale: { repos: 21, pas: Infinity }, belle: { repos: 14, pas: 2 }, sommet: { repos: 14, pas: Infinity },
};
/** Un seul par numéro : deux scores ordinaires ou deux souvenirs côte à côte, et le numéro a l'air vide. */
const UNIQUES: ReadonlySet<TypeFait> = new Set<TypeFait>(["score", "souvenir", "cavale", "belle", "record-soi"]);
const estSport = (f: Fait) => rubriqueDe(f) === "Sports";
const mesureDe = (f: Fait) => f.n.n ?? f.n.total ?? (f.n.pour ?? 0) + (f.n.contre ?? 0);
const memePersonnes = (a: string[], b: string[]) => a.length === b.length && a.every((q) => b.includes(q));

/** Ce fait a-t-il déjà été raconté ? */
function dejaDit(f: Fait, passe: Souvenir[], numero: number): boolean {
  const regle = FEUILLETONS[f.type];
  for (const s of passe) for (const x of s.faits) {
    if (x.id === f.id) return true;
    if (!regle || x.type !== f.type || numero - s.numero >= regle.repos) continue;
    if ((f.type.startsWith("serie-") ? x.qui[0] === f.qui[0] : memePersonnes(x.qui, f.qui)) && mesureDe(f) < x.n + regle.pas) return true;
  }
  return false;
}
/** Un record déjà repassé à quelqu'un, ou déjà amélioré, n'est plus une nouvelle : seul le dernier de chaque jeu paraît. */
const perime = (f: Fait, faits: Fait[]) => RECORDS.has(f.type) && faits.some((x) => x.le > f.le && x.jeu === f.jeu && RECORDS.has(x.type) && (x.type !== "record-perso" || x.qui[0] === f.qui[0]) && (f.type !== "record-perso" || x.qui[0] === f.qui[0]));
/** Ce qu'on perd à refaire la une d'hier : la même personne, la même sorte d'histoire. */
function lassitude(f: Fait, passe: Souvenir[], numero: number): number {
  let n = f.ton === "honte" ? 8 : 0;
  for (const s of passe) {
    const age = numero - s.numero, une = s.faits[0];
    if (!une || age > 6) continue;
    if (une.type === f.type) n += 30 / age;
    if (une.qui[0] === f.qui[0]) n += (f.ton === "honte" ? 48 : 24) / age;
  }
  return n;
}

/**
 * Les plus forts d'abord, mais variés : une histoire n'est racontée qu'une fois, une moquerie par personne, deux présences au plus (`plafond`).
 * `deja` : ce qui est déjà dans le numéro ; `poidsUne` : ce qu'un fait perd s'il fait la une.
 */
export function choisir(faits: Fait[], max: number, poidsUne: (f: Fait) => number = () => 0, deja: Fait[] = [], plafond = PRESENCES): Fait[] {
  const pris = [...deja];
  const reste = faits.filter((f) => !deja.includes(f));
  while (pris.length < max && reste.length) {
    const vus = presences(pris);
    const notes = new Map(reste.map((f) => [f, f.poids - f.qui.reduce((n, q) => n + (vus.get(q) ?? 0), 0) * 12 - pris.filter((p) => p.type === f.type).length * 14 - (pris.length ? 0 : poidsUne(f))]));
    reste.sort((x, y) => notes.get(y)! - notes.get(x)! || x.id.localeCompare(y.id));
    const f = reste.shift()!;
    if (pris.some((p) => memeAffaire(p, f)) || pris.filter((p) => p.type === f.type).length >= (UNIQUES.has(f.type) ? 1 : 2)) continue;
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

function articlesDe(faits: Fait[], joueurs: Map<string, Joueur>, passe: Souvenir[], numero: number): Article[] {
  const usage = new Map<string, number>();
  for (const s of passe) for (const m of s.morceaux) usage.set(m, s.numero);
  const decors = new Map<Decor, number>();
  return faits.map((f) => {
    const x = rediger(f, joueurs, usage, decors);
    for (const m of x.morceaux) usage.set(m, numero);
    decors.set(x.photo.decor, (decors.get(x.photo.decor) ?? 0) + 1);
    return x;
  });
}

export const numeroDe = (fin: number) => Math.floor((fin - PREMIER_NUMERO) / JOUR) + 1;
/** Ce qu'il faut retenir d'un numéro paru. */
export const retenir = (e: Edition): Souvenir => ({ numero: e.numero, faits: e.articles.map((x) => ({ id: x.id, type: x.fait.type, qui: x.fait.qui, n: mesureDe(x.fait) })), morceaux: e.articles.flatMap((x) => x.morceaux) });

/** Les numéros des derniers jours, du plus ancien au plus récent, chacun sachant ce que les précédents ont dit. Sur le site, `passe` vient de la base. */
export function parutions(a: Archives, fin: number, nombre: number, passe: Souvenir[] = []): Edition[] {
  const memoire = [...passe];
  return Array.from({ length: nombre }, (_, i) => {
    const e = edition(a, fin - (nombre - 1 - i) * JOUR, { passe: memoire });
    memoire.push(retenir(e));
    return e;
  });
}

/** Le numéro arrêté à l'instant `fin`. `passe` : ce que le journal a déjà publié, du plus ancien au plus récent. */
export function edition(a: Archives, fin: number, { speciale = false, passe = [] }: { speciale?: boolean; passe?: Souvenir[] } = {}): Edition {
  const joueurs = annuaire(a);
  const faits = tousLesFaits(a, fin);
  const numero = numeroDe(fin);
  const bourse = cours(a, fin);
  const neuf = (l: Fait[]) => l.filter((f) => !dejaDit(f, passe, numero));
  // Ceux du jour et de la veille d'abord ; s'ils ne remplissent pas le numéro, on remonte jusqu'à trois jours. Un numéro trop mince accepte
  // une troisième présence.
  const depuis = (jours: number) => neuf(faits.filter((f) => f.le > fin - jours * JOUR && !perime(f, faits)));
  const frais = depuis(1.5);
  const vedette = speciale ? [...frais].sort((x, y) => y.le - x.le || y.poids - x.poids)[0] : null;
  const las = (f: Fait) => lassitude(f, passe, numero);
  let choisis = choisir(frais, 9, las, vedette ? [vedette] : []);
  if (choisis.length < ASSEZ) choisis = choisir(depuis(3), ASSEZ, las, choisis);
  if (choisis.length < MINIMUM) choisis = choisir(depuis(3), MINIMUM, las, choisis, PRESENCES + 1);
  // Les jours calmes : d'abord les petits faits du jour, puis ce que les archives ont de beau.
  if (choisis.length < CALME) {
    const petits = neuf(petitsFaits(a, fin, fin - 1.5 * JOUR, [...choisis, ...passe.flatMap((s) => s.faits)].map((f) => f.id))), calmes = neuf(faitsCalmes(a, fin, faits, bourse));
    // La page Sports n'a que ses articles pour vivre : elle est servie en premier.
    if (!choisis.slice(1).some(estSport)) choisis = choisir([...petits, ...calmes].filter(estSport), choisis.length + 1, las, choisis);
    choisis = choisir(petits, Math.min(CALME, choisis.length + 2), las, choisis);
    choisis = choisir(calmes, CALME, las, choisis);
  }
  if (!choisis.length) choisis = [faitRedaction(fin)];
  const articles = articlesDe(choisis, joueurs, passe, numero);
  // Les petites rubriques parlent d'autre chose que les articles, et d'abord de qui on a le moins vu.
  const vus = presences(choisis);
  const libre = (...qui: string[]) => qui.every((q) => (vus.get(q) ?? 0) < PRESENCES);
  const noter = (...qui: string[]) => { for (const q of qui) vus.set(q, (vus.get(q) ?? 0) + 1); };
  const semaine = faits.filter((f) => f.le > fin - 5 * JOUR && !choisis.some((c) => c === f || memeAffaire(c, f)));
  const records = lignesRecords(a, fin);
  const parFigurine = (f: string) => a.joueurs.find((j) => j.figurine === f && !j.retire)?.id ?? f;

  const valeur = articles.some((x) => x.rubrique === "La Bourse") ? undefined : [...bourse].filter((v) => v.variation).sort((x, y) => Number(libre(parFigurine(y.figurine))) - Number(libre(parFigurine(x.figurine))) || Math.abs(y.variation) - Math.abs(x.variation))[0];
  if (valeur?.variation) noter(parFigurine(valeur.figurine));
  const cavale = articles.some((x) => x.rubrique === "Faits divers") ? undefined : [...records].filter((x) => !choisis.some((f) => (RECORDS.has(f.type) || f.type === "cavale") && f.jeu === x.jeu)).sort((x, y) => Number(libre(y.qui)) - Number(libre(x.qui)) || y.depuis - x.depuis)[0];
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
    numero,
    speciale,
    une: articles[0],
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
export function semaine(a: Archives, fin: number, passe: Souvenir[] = []): Podium {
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
    articles: articlesDe(choisir(faits, 5), joueurs, passe, numeroDe(fin)),
    duel: lignesDuels(a, fin, 1)[0] ?? null,
  };
}

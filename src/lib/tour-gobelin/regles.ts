/* La tour du Roi gobelin · les règles, sans navigateur ni serveur (docs/design/tour-gobelin/README.md).
   Une seule ressource, l'or. Tout le contenu est en listes de données : ajouter un métier, une amélioration
   ou un décret, c'est ajouter une ligne ici. Les couches suivantes (exploits, gobelins nommés, expéditions…)
   viendront de la même façon, chacune avec sa liste et son champ dans l'état. */

export type Rgb = [number, number, number];

/** Un métier : ce qu'il coûte au départ, ce qu'il produit par seconde, sa tenue, l'objet que portent ses porteurs. */
export type Metier = {
  id: string;
  nom: string;
  quoi: string;
  cout: number;
  prod: number;
  tenue: Rgb;
  /** Objet porté jusqu'au Roi : 1 sac, 2 lingots, 3 épée, 4 tonnelet, 5 caisse, 6 fiole. */
  porte: number;
  /** Tours neuves déjà bâties pour qu'il apparaisse (0 : dès la première tour). */
  tour: number;
  /** Ce que dit le Roi à la première recrue. */
  dit: string;
};

export const METIERS: readonly Metier[] = [
  { id: "pioche", nom: "Gobelin à la pioche", quoi: "Il pioche le filon.", cout: 15, prod: 0.1, tenue: [0.42, 0.3, 0.14], porte: 1, tour: 0, dit: "Ton premier gobelin. Il piochera même quand tu ne touches pas." },
  { id: "porteur", nom: "Porteur", quoi: "Il ramasse les éclats tombés.", cout: 100, prod: 1, tenue: [0.35, 0.38, 0.18], porte: 1, tour: 0, dit: "Un porteur. Il rapporte les éclats jusqu'à mon trésor." },
  { id: "fondeur", nom: "Fondeur", quoi: "Il fond les éclats en lingots.", cout: 1100, prod: 8, tenue: [0.5, 0.2, 0.08], porte: 2, tour: 0, dit: "Un fondeur ! Les éclats deviennent des lingots." },
  { id: "forgeron", nom: "Forgeron", quoi: "Il forge des épées pour les héros.", cout: 12_000, prod: 47, tenue: [0.2, 0.2, 0.22], porte: 3, tour: 0, dit: "Un forgeron. Les héros paieront cher leurs propres épées." },
  { id: "brasseur", nom: "Brasseur", quoi: "Il brasse une bière verte qui se vend bien.", cout: 130_000, prod: 260, tenue: [0.55, 0.4, 0.15], porte: 4, tour: 0, dit: "Un brasseur. Ça sent la bière verte jusqu'ici." },
  { id: "contrebandier", nom: "Contrebandier", quoi: "Il revend tout ce qui a été volé.", cout: 1.4e6, prod: 1400, tenue: [0.15, 0.12, 0.2], porte: 5, tour: 0, dit: "Un contrebandier. Ne me dis pas d'où ça vient." },
  { id: "alchimiste", nom: "Alchimiste", quoi: "Il change le plomb en or. Parfois.", cout: 20e6, prod: 7800, tenue: [0.25, 0.15, 0.35], porte: 6, tour: 0, dit: "Un alchimiste. Il a déjà fait exploser deux tables." },
  // Les métiers des tours suivantes : ils n'apparaissent qu'après une ou plusieurs tours neuves.
  { id: "dresseur", nom: "Dresseur de chauves-souris", quoi: "Ses chauves-souris rapportent tout ce qui brille.", cout: 330e6, prod: 44_000, tenue: [0.12, 0.1, 0.12], porte: 5, tour: 1, dit: "Des chauves-souris ! Elles volent tout ce qui brille. Comme moi." },
  { id: "banquier", nom: "Banquier", quoi: "Il prête l'or du Roi. Avec intérêts.", cout: 5.1e9, prod: 260_000, tenue: [0.3, 0.32, 0.12], porte: 2, tour: 2, dit: "Un banquier. Enfin quelqu'un qui compte mieux que moi." },
  { id: "necromancien", nom: "Nécromancien", quoi: "Les anciens mineurs reprennent du service.", cout: 75e9, prod: 1.6e6, tenue: [0.1, 0.2, 0.16], porte: 6, tour: 4, dit: "Les anciens mineurs se relèvent. Ils ne demandent même pas de salaire." },
];

/** Chaque recrue d'un métier coûte 15 % de plus que la précédente. */
export const CROIT = 1.15;

/** Une amélioration : achetée une fois. k : le métier qu'elle double ; clic : toucher ×2 ; pct : le toucher gagne 1 % de la production. */
export type Amelioration = { id: string; nom: string; eff: string; cout: number; k?: number; clic?: true; pct?: true; cond: (e: Etat) => boolean };

/** Les quatre améliorations ×2 de chaque métier, à 1, 5, 25 et 50 recrues. */
const SEUILS = [1, 5, 25, 50];
const MULT_UP = [10, 50, 500, 5000];
const NOMS_UP: Record<string, [string, string, string, string]> = {
  pioche: ["Pioches en fer", "Pioches en acier", "Pioches en or", "Pioches en mithril"],
  porteur: ["Sacs plus grands", "Brouettes", "Brouettes doubles", "Brouettes volantes"],
  fondeur: ["Soufflets", "Creusets", "Lave fraîche", "Feu de dragon"],
  forgeron: ["Marteaux lourds", "Enclumes doubles", "Trempe à la bave", "Lames qui chantent"],
  brasseur: ["Houblon des marais", "Tonneaux plus gros", "Recette du Roi", "Bière qui pétille"],
  contrebandier: ["Faux poids", "Revendeurs", "Contrebande", "Tout le monde paie"],
  alchimiste: ["Plomb choisi", "Grand chaudron", "Formule exacte", "Pierre presque philosophale"],
  dresseur: ["Sifflet d'os", "Perchoirs", "Colonies entières", "Nuée royale"],
  banquier: ["Coffres neufs", "Petits intérêts", "Gros intérêts", "Dette éternelle"],
  necromancien: ["Pelles bénites", "Os solides", "Armée des mines", "Le grand réveil"],
};

export const AMELIORATIONS: readonly Amelioration[] = ([
  ...METIERS.flatMap((m, k) =>
    SEUILS.map((s, j) => ({ id: `b${k}${j}`, nom: NOMS_UP[m.id][j], eff: `${m.nom.split(" ")[0]}s ×2`, cout: m.cout * MULT_UP[j], k, cond: (e: Etat) => (e.b[k] ?? 0) >= s }) as Amelioration),
  ),
  { id: "c0", nom: "Doigts de troll", eff: "Toucher ×2", cout: 100, clic: true, cond: (e: Etat) => e.b[0] >= 1 },
  { id: "c1", nom: "Poigne de fer", eff: "Toucher ×2", cout: 500, clic: true, cond: (e: Etat) => e.b[0] >= 5 },
  { id: "c2", nom: "Coup de génie", eff: "Toucher ×2", cout: 10_000, clic: true, cond: (e: Etat) => e.b[0] >= 10 },
  { id: "p0", nom: "Toucher en or", eff: "+1 % de la production", cout: 50_000, pct: true, cond: (e: Etat) => e.clics >= 200 && e.b[2] >= 1 },
  { id: "p1", nom: "Main du Roi", eff: "+1 % de la production", cout: 5e6, pct: true, cond: (e: Etat) => e.clics >= 500 && e.b[4] >= 1 },
  { id: "p2", nom: "Poigne d'or", eff: "+1 % de la production", cout: 5e8, pct: true, cond: (e: Etat) => e.clics >= 1000 && e.b[6] >= 1 },
] satisfies Amelioration[]).sort((a, b) => a.cout - b.cout);

/** Les décrets du Roi : pouvoirs permanents, payés en couronnes, gardés à chaque tour neuve. rang : la ligne de l'arbre. */
export type Decret = { id: string; nom: string; eff: string; cout: number; req: string[]; rang: number };
export const DECRETS: readonly Decret[] = [
  { id: "d1", nom: "Doigts bénis", eff: "Toucher ×3", cout: 1, req: [], rang: 0 },
  { id: "d2", nom: "Recrues fidèles", eff: "Chaque tour neuve commence avec 10 piocheurs", cout: 3, req: ["d1"], rang: 1 },
  { id: "d3", nom: "Pluie de pépites", eff: "La pépite vient deux fois plus souvent", cout: 3, req: ["d1"], rang: 1 },
  { id: "d4", nom: "Longue absence", eff: "Tes gobelins travaillent 24 h sans toi au lieu de 8", cout: 5, req: ["d1"], rang: 1 },
  { id: "d5", nom: "Marchands du Roi", eff: "Les recrues coûtent 10 % de moins", cout: 10, req: ["d2"], rang: 2 },
  { id: "d6", nom: "Frénésie tenace", eff: "La pépite reste deux fois plus longtemps, la frénésie dure 60 s", cout: 10, req: ["d3"], rang: 2 },
  { id: "d7", nom: "Métiers connus", eff: "Les métiers déjà vus sont dévoilés dès le départ", cout: 25, req: ["d5"], rang: 3 },
  { id: "d8", nom: "Couronne lourde", eff: "Chaque couronne donne +2 % au lieu de +1 %", cout: 50, req: ["d6"], rang: 3 },
];

/** Réglages du rythme. */
export const R = {
  /** La pépite dorée : toutes les 70 à 150 s, après 2 000 or gagnés dans la tour ; elle reste 13 s. */
  pepite: [70, 150] as const,
  pepiteApres: 2000,
  pepiteVie: 13,
  /** Frénésie : tout ×7 pendant 30 s (60 % des pépites). */
  frenesie: 30,
  frenMult: 7,
  frenChance: 0.6,
  /** Absence : les gobelins travaillent 8 h sans toi. */
  absenceH: 8,
  /** Couronnes : racine cubique de l'or gagné depuis le début, en milliards. */
  milliard: 1e9,
};

/** L'état d'une partie. total : or gagné dans cette tour ; vie : or gagné depuis le début (toutes tours). */
export type Etat = {
  v: 1;
  or: number;
  total: number;
  vie: number;
  clics: number;
  b: number[];
  up: string[];
  vus: number;
  vusMax: number;
  couronnes: number;
  decrets: string[];
  tours: number;
  /** Dernier passage (ms), pour les gains d'absence. */
  vu: number;
  /** Début de cette tour (ms) : la durée d'une tour, pour l'historique des parties. */
  debut: number;
  /** Ce que le Roi a déjà dit (une fois chacun). */
  dits: Record<string, 1>;
  pepVue: 0 | 1;
};

export const neuf = (maintenant = Date.now()): Etat => ({
  v: 1, or: 0, total: 0, vie: 0, clics: 0, b: METIERS.map(() => 0), up: [], vus: 1, vusMax: 1, couronnes: 0, decrets: [], tours: 0, vu: maintenant, debut: maintenant, dits: {}, pepVue: 0,
});

/** Lit une sauvegarde (appareil ou serveur) sans jamais casser : tout champ manquant ou faux reprend sa valeur de départ. */
export function lireEtat(x: unknown): Etat | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (!Array.isArray(o.b)) return null;
  const n = neuf();
  const nombre = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : d);
  const ids = (v: unknown, connus: readonly { id: string }[]) => (Array.isArray(v) ? v.filter((i): i is string => typeof i === "string" && connus.some((c) => c.id === i)) : []);
  const e: Etat = {
    ...n,
    or: nombre(o.or, 0),
    total: nombre(o.total, 0),
    vie: nombre(o.vie, nombre(o.total, 0)),
    clics: Math.floor(nombre(o.clics, 0)),
    b: METIERS.map((_, k) => Math.floor(nombre((o.b as unknown[])[k], 0))),
    up: [...new Set(ids(o.up, AMELIORATIONS))],
    vus: Math.min(METIERS.length, Math.max(1, Math.floor(nombre(o.vus, 1)))),
    vusMax: Math.min(METIERS.length, Math.max(1, Math.floor(nombre(o.vusMax, 1)))),
    couronnes: Math.floor(nombre(o.couronnes, 0)),
    decrets: [...new Set(ids(o.decrets, DECRETS))],
    tours: Math.floor(nombre(o.tours, 0)),
    vu: nombre(o.vu, n.vu),
    debut: nombre(o.debut, nombre(o.vu, n.vu)),
    dits: o.dits && typeof o.dits === "object" ? Object.fromEntries(Object.keys(o.dits as object).slice(0, 50).map((k) => [k, 1 as const])) : {},
    pepVue: o.pepVue ? 1 : 0,
  };
  if (e.vie < e.total) e.vie = e.total;
  return e;
}

/* ---------- Les calculs ---------- */
export const a = (e: Etat, id: string) => (id[0] === "d" ? e.decrets.includes(id) : e.up.includes(id));
export const multCour = (e: Etat) => 1 + e.couronnes * (a(e, "d8") ? 0.02 : 0.01);
export const multMetier = (e: Etat, k: number) => 2 ** AMELIORATIONS.filter((u) => u.k === k && a(e, u.id)).length;
/** Ce que produit un métier par seconde, sans la frénésie. */
export const prodMetier = (e: Etat, k: number) => METIERS[k].prod * e.b[k] * multMetier(e, k) * multCour(e);
/** Production par seconde, sans la frénésie. */
export const prodBase = (e: Etat) => METIERS.reduce((s, _, k) => s + prodMetier(e, k), 0);
export const prod = (e: Etat, frenesie: boolean) => prodBase(e) * (frenesie ? R.frenMult : 1);
/** La part fixe du toucher (sans le pourcentage de production). */
export const toucherBase = (e: Etat) => 2 ** AMELIORATIONS.filter((u) => u.clic && a(e, u.id)).length * (a(e, "d1") ? 3 : 1);
export const valeurClic = (e: Etat, frenesie: boolean) => toucherBase(e) + prod(e, frenesie) * 0.01 * AMELIORATIONS.filter((u) => u.pct && a(e, u.id)).length;
export const prix = (e: Etat, k: number) => Math.ceil(METIERS[k].cout * CROIT ** e.b[k] * (a(e, "d5") ? 0.9 : 1));
export const vieDeLaPepite = (e: Etat) => R.pepiteVie * (a(e, "d6") ? 2 : 1);
export const dureeFrenesie = (e: Etat) => R.frenesie * (a(e, "d6") ? 2 : 1);
export const intervallePepite = (e: Etat, hasard: number) => (R.pepite[0] + hasard * (R.pepite[1] - R.pepite[0])) / (a(e, "d3") ? 2 : 1);

/** Les métiers de cette tour (ceux des tours suivantes restent cachés). */
export const metiersOuverts = (e: Etat) => METIERS.filter((m) => m.tour <= e.tours).length;
/** Combien de métiers sont dévoilés : un métier se dévoile à la moitié de son prix ; le suivant reste « ??? ». */
export function dejaVus(e: Etat): number {
  const max = metiersOuverts(e);
  if (a(e, "d7")) e.vus = Math.max(e.vus, Math.min(e.vusMax, max));
  for (let k = 0; k < max; k++) if (e.b[k] > 0 || e.total >= METIERS[k].cout * 0.5) e.vus = Math.max(e.vus, k + 1);
  e.vus = Math.min(e.vus, max);
  return e.vus;
}

export function gagner(e: Etat, g: number) {
  if (!(g > 0)) return;
  e.or += g;
  e.total += g;
  e.vie += g;
}

export function acheter(e: Etat, k: number): boolean {
  const p = prix(e, k);
  if (e.or < p || k >= dejaVus(e)) return false;
  e.or -= p;
  e.b[k]++;
  return true;
}

/** Les améliorations qu'on peut viser maintenant : pas encore achetées, condition remplie. */
export const ameliorationsDispo = (e: Etat) => AMELIORATIONS.filter((u) => !a(e, u.id) && (u.k === undefined || u.k < metiersOuverts(e)) && u.cond(e));

export function acheterAmelioration(e: Etat, id: string): Amelioration | null {
  const u = AMELIORATIONS.find((x) => x.id === id);
  if (!u || a(e, id) || !u.cond(e) || e.or < u.cout) return null;
  e.or -= u.cout;
  e.up.push(id);
  return u;
}

/** Ce qu'une amélioration ajouterait maintenant : par seconde pour un métier, par toucher sinon. */
export function gainAmelioration(e: Etat, u: Amelioration): { valeur: number; par: "s" | "toucher" } {
  if (u.k !== undefined) return { valeur: prodMetier(e, u.k), par: "s" };
  if (u.pct) return { valeur: prodBase(e) * 0.01, par: "toucher" };
  return { valeur: toucherBase(e), par: "toucher" };
}

/** Gains d'absence : la production de base, jusqu'à 8 h (24 h avec « Longue absence »). Rien sous 30 s. */
export function gainAbsence(e: Etat, secondes: number): number {
  if (secondes < 30) return 0;
  return prodBase(e) * Math.min(secondes, (a(e, "d4") ? 24 : R.absenceH) * 3600);
}

/* ---------- La tour neuve et les décrets ---------- */
export const couronnesTotales = (vie: number) => Math.floor(Math.cbrt(vie / R.milliard) + 1e-9);
export const aGagner = (e: Etat) => Math.max(0, couronnesTotales(e.vie) - e.couronnes);
/** L'or qu'il reste à gagner pour la couronne suivante, et où l'on en est (0 à 1). */
export function prochaineCouronne(e: Etat): { reste: number; part: number } {
  const c = couronnesTotales(e.vie);
  const debut = c ** 3 * R.milliard;
  const fin = (c + 1) ** 3 * R.milliard;
  return { reste: Math.max(0, fin - e.vie), part: Math.min(1, Math.max(0, (e.vie - debut) / (fin - debut))) };
}
export const couronnesADepenser = (e: Etat) => e.couronnes - e.decrets.reduce((s, id) => s + (DECRETS.find((d) => d.id === id)?.cout ?? 0), 0);
export const troneOuvert = (e: Etat) => e.vie >= R.milliard || e.tours > 0;

/** Bâtir une tour neuve : on repart de zéro, avec les couronnes gagnées. Rend le nouvel état et le nombre de couronnes gagnées. */
export function batir(e: Etat, maintenant = Date.now()): { etat: Etat; gain: number } | null {
  const gain = aGagner(e);
  if (gain < 1) return null;
  const n: Etat = {
    ...neuf(maintenant),
    vie: e.vie,
    couronnes: e.couronnes + gain,
    decrets: [...e.decrets],
    tours: e.tours + 1,
    dits: { ...e.dits },
    pepVue: e.pepVue,
    vusMax: Math.max(e.vusMax, dejaVus(e)),
    clics: 0,
  };
  if (a(n, "d2")) n.b[0] = 10;
  if (a(n, "d7")) n.vus = n.vusMax;
  return { etat: n, gain };
}

export function acheterDecret(e: Etat, id: string): Decret | null {
  const d = DECRETS.find((x) => x.id === id);
  if (!d || a(e, id) || !d.req.every((r) => a(e, r)) || couronnesADepenser(e) < d.cout) return null;
  e.decrets.push(id);
  return d;
}

/* ---------- Les nombres ---------- */
const NOMS_GRANDS = ["million", "milliard", "billion", "billiard", "trillion", "trilliard", "quadrillion", "quadrilliard", "quintillion", "quintilliard"];
/** Groupes de trois chiffres, séparés par une espace ordinaire (la police des titres n'a pas l'espace fine). */
export const groupes = (n: number) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
/** Un nombre en toutes lettres pour les grands : « 1,234 million ». */
export function nombre(n: number): string {
  if (n < 1e6) return n < 10 && n % 1 ? n.toFixed(1).replace(".", ",") : groupes(n);
  let i = 0;
  n /= 1e6;
  while (+n.toFixed(3) >= 1000 && i < NOMS_GRANDS.length - 1) {
    n /= 1000;
    i++;
  }
  if (n >= 1000) return n.toExponential(2).replace(".", ",");
  return n.toFixed(n < 10 ? 3 : n < 100 ? 2 : 1).replace(".", ",") + " " + NOMS_GRANDS[i] + (n >= 2 ? "s" : "");
}
/** Le même, sans les zéros inutiles (pour les prix) : « 1,4 million ». */
export const net = (n: number) => nombre(n).replace(/(,\d*?)0+ /, "$1 ").replace(", ", " ");
/** Court, sans les zéros inutiles : 12,3 k, 10 k, 4,56 M, 7 Md, 1,2 T… */
export function court(n: number): string {
  if (n < 1e4) return nombre(n);
  const s = ["", " k", " M", " Md", " T", " P", " E"];
  let i = 0;
  while (n >= 1000 && i < s.length - 1) {
    n /= 1000;
    i++;
  }
  if (n >= 1000) return n.toExponential(1).replace(".", ",");
  return String(+(n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n))).replace(".", ",") + s[i];
}

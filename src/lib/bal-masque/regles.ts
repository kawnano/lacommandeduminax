/**
 * Les règles du Bal masqué (docs/design/bal-masque/README.md), sans navigateur ni minuterie : elles tournent sur le serveur des salons.
 * Les invités ont tous le même mot ; un seul intrus a un mot proche sans le savoir, ou pas de mot, et là il le sait.
 * Deux tours d'indices, puis un vote : quelqu'un, ou « encore un tour ». L'intrus démasqué, les invités gagnent ; sinon, c'est lui.
 */
export const IDS = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"] as const;
export type IdBal = (typeof IDS)[number];
export const estDuBal = (x: unknown): x is IdBal => typeof x === "string" && (IDS as readonly string[]).includes(x);

/** Un vote après deux tours ; on peut en ajouter, jusqu'à quatre en tout, pour que la partie finisse. */
export const TOURS = 2;
export const MAX_TOURS = 4;
export const ENCORE = "encore";
export type Voix = IdBal | typeof ENCORE;
export type Role = "invite" | "intrus";

/** Combien de parties sur une laissent l'intrus sans mot : jamais, une sur trois, toujours. */
export const SANS_MOT = { proche: 0, parfois: 1 / 3, rien: 1 } as const;
export type MotIntrus = keyof typeof SANS_MOT;
export const estMotIntrus = (x: unknown): x is MotIntrus => typeof x === "string" && Object.hasOwn(SANS_MOT, x);

type Cote = "a" | "b";
/** Ce qu'il y a sur les cartons : un mot, ou quelque chose de nos catalogues, avec son image et une phrase pour qui ne connaît pas. */
export type Genre = "mot" | "personnage" | "film" | "serie" | "artiste" | "morceau";
/** Une carte illustrée : son identifiant (son image est à `/api/bal-masque/carton/<id>`), d'où elle vient, et sa phrase. */
export type Carte = { id: string; sous: string; texte: string };
/** Le thème choisi avant la partie ; le mélange prend dans tous, sauf les mots. */
export const THEMES = ["melange", "personnages", "films", "series", "musique", "mots"] as const;
export type Theme = (typeof THEMES)[number];
export const GENRES: Record<Theme, readonly Genre[]> = {
  melange: ["personnage", "film", "serie", "artiste", "morceau"],
  personnages: ["personnage"],
  films: ["film"],
  series: ["serie"],
  musique: ["artiste", "morceau"],
  mots: ["mot"],
};

export const estTheme = (x: unknown): x is Theme => typeof x === "string" && (THEMES as readonly string[]).includes(x);

/** Deux mots proches et les indices que l'ordinateur sait donner : `deux` va avec les deux, `a` et `b` n'en trahissent qu'un. */
export type Paire = { genre: Genre; mots: readonly [string, string]; /** Absentes pour de simples mots. */ cartes?: readonly [Carte, Carte]; deux: readonly string[]; a: readonly string[]; b: readonly string[] };
export type Lexique = { paires: readonly Paire[]; vagues: readonly string[] };

export type Invite = { id: IdBal; role: Role; mot: string | null; cote: Cote | null; indices: string[]; tombe: boolean };
export type Bal = {
  paire: Paire;
  vagues: readonly string[];
  mot: string;
  motIntrus: string | null;
  gens: Invite[];
  ordre: IdBal[];
  /** L'ordre de parole du tour. */
  passage: IdBal[];
  tour: number;
  dits: string[];
  hasard: () => number;
  fin: { gagne: "invites" | "intrus"; qui: IdBal[] } | null;
};

const connus = new Map<string, string>();
/** Un mot réduit à l'essentiel, pour comparer : sans accent, majuscule, article ni pluriel. */
export function simple(t: string): string {
  let r = connus.get(t);
  if (r === undefined) {
    if (connus.size > 4000) connus.clear();
    r = t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/œ/g, "oe")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/^(le|la|les|l|un|une|des|du|de) /, "")
      .replace(/s\b/g, "");
    connus.set(t, r);
  }
  return r;
}

export function melanger<T>(liste: readonly T[], hasard: () => number): T[] {
  const r = [...liste];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export function creer({ ids, sans, lexique, hasard = Math.random, paire, intrus }: { ids: readonly IdBal[]; sans: MotIntrus; lexique: Lexique; hasard?: () => number; paire?: number; intrus?: IdBal }): Bal {
  const p = lexique.paires[paire ?? Math.floor(hasard() * lexique.paires.length)];
  const cote: Cote = hasard() < 0.5 ? "a" : "b";
  const autre: Cote = cote === "a" ? "b" : "a";
  const mot = p.mots[cote === "a" ? 0 : 1];
  const lui = intrus ?? ids[Math.floor(hasard() * ids.length)];
  const motIntrus = hasard() < SANS_MOT[sans] ? null : p.mots[cote === "a" ? 1 : 0];
  const m: Bal = {
    paire: p,
    vagues: lexique.vagues,
    mot,
    motIntrus,
    gens: ids.map((id) => ({ id, indices: [], tombe: false, ...(id === lui ? { role: "intrus" as const, mot: motIntrus, cote: motIntrus && autre } : { role: "invite" as const, mot, cote }) })) as Invite[],
    ordre: melanger(ids, hasard),
    passage: [],
    tour: 1,
    dits: [],
    hasard,
    fin: null,
  };
  ordonner(m);
  return m;
}

/** La carte illustrée de ce côté, s'il y en a une. */
export const carteDe = (m: Bal, mot: string | null): Carte | null => (mot === null ? null : (m.paire.cartes?.[m.paire.mots.indexOf(mot)] ?? null));

export function de(m: Bal, id: IdBal): Invite {
  const g = m.gens.find((x) => x.id === id);
  if (!g) throw new Error(`${id} n'est pas au bal`);
  return g;
}

/** À chaque tour, c'est le suivant qui ouvre : parler en premier est le plus dur. Sans mot, on n'ouvre jamais. */
function ordonner(m: Bal) {
  const k = (m.tour - 1) % m.ordre.length;
  m.passage = [...m.ordre.slice(k), ...m.ordre.slice(0, k)];
  if (!de(m, m.passage[0]).mot) m.passage.push(m.passage.shift()!);
}

/** Pourquoi cet indice est refusé, ou null. */
export function refus(m: Bal, id: IdBal, texte: string): string | null {
  const t = simple(texte);
  const { mot } = de(m, id);
  if (!t) return "Écris un mot.";
  if (mot) {
    const sien = simple(mot);
    // « Kebabs » ou « mini kebab » le trahissent ; un mot de trois lettres peut se cacher dans un autre (thé, menthe).
    const dedans = sien.length > 3 ? t.includes(sien) : t.split(" ").includes(sien);
    if (dedans || (t.length > 3 && sien.split(" ").includes(t))) return "C'est écrit sur ton carton.";
  }
  if (texte.trim().length > 20 || texte.trim().split(/\s+/).length > 3) return "Plus court : un seul mot.";
  return m.dits.includes(t) ? "Déjà dit." : null;
}

export function dire(m: Bal, id: IdBal, texte: string) {
  m.dits.push(simple(texte));
  de(m, id).indices.push(texte.trim());
}

export function tourSuivant(m: Bal) {
  m.tour++;
  ordonner(m);
}

// --- Comment pense l'ordinateur --------------------------------------------------------------------------------------

/** Combien l'ordinateur se trompe en votant. */
const FLOU = 1.9;
type Sorte = "deux" | "a" | "b" | "vague" | "?";
function sorte(m: Bal, texte: string): Sorte {
  const t = simple(texte);
  for (const k of ["deux", "a", "b"] as const) if (m.paire[k].some((x) => simple(x) === t)) return k;
  return m.vagues.some((x) => simple(x) === t) ? "vague" : "?";
}

/** Le côté qu'il croit être celui des invités : l'intrus finit par comprendre, ou devine s'il n'a pas de mot. */
function croit(m: Bal, g: Invite): Cote | null {
  const autres = m.gens.filter((o) => o !== g).flatMap((o) => o.indices.map((i) => sorte(m, i)));
  const a = autres.filter((s) => s === "a").length;
  const b = autres.filter((s) => s === "b").length;
  if (!g.cote) return a > b ? "a" : b > a ? "b" : null;
  const eux: Cote = g.cote === "a" ? "b" : "a";
  const [pour, contre] = eux === "a" ? [a, b] : [b, a];
  return pour >= 2 && pour > contre ? eux : g.cote;
}

/** L'indice que donnerait l'ordinateur à la place de ce joueur. */
export function idee(m: Bal, id: IdBal): string {
  const g = de(m, id);
  const h = m.hasard;
  const c = croit(m, g);
  const libres = (l: readonly string[]) => melanger(l, h).filter((x) => !refus(m, id, x));
  // Sans mot : vague, ou comme les autres.
  if (!c || (!g.cote && h() < 0.42)) return libres(m.vagues)[0] ?? "Pareil";
  const mien = libres(m.paire[c])[0];
  const deux = libres(m.paire.deux)[0];
  // Un intrus qui a compris se cache derrière ce que les deux mots ont en commun.
  return (h() < (c !== g.cote ? 0.7 : 0.52) ? (deux ?? mien) : (mien ?? deux)) ?? libres(m.vagues)[0] ?? "Pareil";
}

function soupcon(m: Bal, g: Invite, o: Invite): number {
  const c = croit(m, g);
  return o.indices.reduce((s, i) => {
    const q = sorte(m, i);
    return s + (q === "vague" ? 1.1 : q === "?" ? 0.5 : q === "deux" || !c ? 0.15 : q === c ? -1.1 : 2.4);
  }, 0);
}

/** Pour qui vote l'ordinateur : celui qu'il soupçonne le plus ; s'il hésite entre deux, il redemande parfois un tour. */
export function voteOrdinateur(m: Bal, id: IdBal): Voix {
  const g = de(m, id);
  const l = m.gens
    .filter((o) => o !== g)
    .map((o) => ({ id: o.id, s: soupcon(m, g, o) + (m.hasard() + m.hasard() - 1) * FLOU }))
    .sort((a, b) => b.s - a.s);
  return m.tour < MAX_TOURS && l.length > 1 && l[0].s - l[1].s < 0.6 && m.hasard() < 0.6 ? ENCORE : l[0].id;
}

export type Remarque = { de: IdBal; sur: IdBal; mot: string };
/** L'indice qui fait tiquer l'ordinateur avant le vote (`parmi` : ceux qu'il joue), ou null. */
export function remarque(m: Bal, parmi: readonly IdBal[]): Remarque | null {
  let mieux: (Remarque & { s: number }) | null = null;
  for (const id of parmi) {
    const g = de(m, id);
    const c = croit(m, g);
    for (const o of m.gens)
      if (o !== g)
        for (const mot of o.indices) {
          const q = sorte(m, mot);
          const s = (q === "vague" ? 1 : q === "deux" || q === "?" || !c ? 0 : q === c ? -1 : 2) + m.hasard() * 0.8;
          if (!mieux || s > mieux.s) mieux = { s, de: id, sur: o.id, mot };
        }
  }
  return mieux && mieux.s > 0.9 ? { de: mieux.de, sur: mieux.sur, mot: mieux.mot } : null;
}

// --- Le vote et la fin -----------------------------------------------------------------------------------------------

export type Depouillement = {
  egal: boolean;
  /** On refait un tour d'indices, puis un vote. */
  encore: boolean;
  /** Celui dont le masque tombe ; null si l'on continue, ou si le dernier vote est à égalité. */
  cible: IdBal | null;
};
/** Seul en tête, quelqu'un perd son masque. « Encore un tour » en tête, ou une égalité : on rejoue un tour, tant qu'il en reste. */
export function depouiller(m: Bal, votes: Partial<Record<IdBal, Voix>>): Depouillement {
  const n = new Map<Voix, number>();
  for (const v of Object.values(votes)) n.set(v, (n.get(v) ?? 0) + 1);
  const max = Math.max(...n.values());
  const tete = [...n.keys()].filter((k) => n.get(k) === max);
  const voulu = tete.includes(ENCORE);
  const egal = tete.length > 1 && !voulu;
  const cible = voulu || egal ? null : (tete[0] as IdBal);
  return { egal, encore: !cible && m.tour < MAX_TOURS, cible };
}

/** Le masque tombe (null : dernier vote à égalité, l'intrus s'en sort). La partie est finie. */
export function demasquer(m: Bal, id: IdBal | null): Role | null {
  const g = id ? de(m, id) : null;
  const eu = g?.role === "intrus";
  if (g) g.tombe = true;
  m.fin = { gagne: eu ? "invites" : "intrus", qui: m.gens.filter((x) => (x.role === "intrus") !== eu).map((x) => x.id) };
  return g?.role ?? null;
}

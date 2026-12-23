/**
 * Les règles du Magot, sans navigateur : les mêmes serviraient au serveur d'un salon. Une partie, c'est sept coffres ; pour chacun,
 * une parole, puis un choix secret, puis le partage de l'or.
 */
export type IdPirate = "nain" | "gobelin" | "chat" | "parrain" | "randonneur" | "coureur" | "gorille" | "ours" | "durag";
/** Ce qu'on dit, ou ce qu'on fait. `surveiller` : quelqu'un d'autre, par sa place à bord. */
export type Acte = { quoi: "partager" } | { quoi: "voler" } | { quoi: "surveiller"; qui: number };
export type Particularite = "aucune" | "double" | "silence" | "perroquet" | "dernier";
export type Coffre = { or: number; particularite: Particularite };
/** Ce qu'on a vu de quelqu'un depuis le début. */
export type Memoire = { vols: number; mensonges: number; coffres: number };
export type Pirate = { figurine: IdPirate; ordi: boolean; or: number; vu: Memoire; /** Ce que chaque autre lui a fait. */ rancune: number[] };
export type Partie = { pirates: Pirate[]; coffres: Coffre[]; tour: number; hasard: () => number };

export type Resultat = {
  /** Les voleurs que quelqu'un surveillait : ils paient. */
  pris: { voleur: number; gardes: number[]; amende: number }[];
  /** Les voleurs que personne ne surveillait : un seul gagne, plusieurs se battent. */
  libres: number[];
  issue: "partage" | "vol" | "bagarre" | "perdu";
  /** Tout le monde a partagé : le coffre donne la moitié en plus. */
  soude: boolean;
  /** Ce que chacun gagne ou perd, amendes comprises. */
  gains: number[];
  /** Ceux qui se partagent le coffre. */
  parts: number[];
  /** En bagarre : ceux qui partageaient ramassent ce qui a roulé sur le pont, et combien chacun. */
  ramasse: number;
  menteurs: number[];
};

export const OR_DEPART = 10;
export const PIRATES_MIN = 4;
export const PIRATES_MAX = 9;
/** L'or des coffres, par pirate à bord. */
const PAR_PIRATE = [4, 5, 6, 6, 7, 8, 10];
export const NB_COFFRES = PAR_PIRATE.length;
/** L'amende d'un voleur pris : cette part du coffre. */
export const AMENDE = 0.5;
export const BONUS_SOUDE = 1.5;
/** En bagarre, cette part du coffre roule sur le pont, pour ceux qui partageaient. */
export const SUR_LE_PONT = 0.4;

/** Un hasard qu'on peut rejouer. */
export function hasardDe(graine: number) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function creerPartie(figurines: readonly IdPirate[], humains: readonly number[], graine: number): Partie {
  const hasard = hasardDe(graine);
  // Une particularité au plus par coffre : le perroquet et le silence une fois chacun, un double, et le dernier.
  const deux: Particularite[] = hasard() < 0.5 ? ["perroquet", "silence"] : ["silence", "perroquet"];
  const suite: Particularite[] = ["aucune", "aucune", deux[0], "double", "aucune", deux[1], "dernier"];
  return {
    pirates: figurines.map((figurine, i) => ({
      figurine,
      ordi: !humains.includes(i),
      or: OR_DEPART,
      vu: { vols: 0, mensonges: 0, coffres: 0 },
      rancune: figurines.map(() => 0),
    })),
    coffres: PAR_PIRATE.map((k, i) => ({ or: k * figurines.length * (suite[i] === "double" ? 2 : 1), particularite: suite[i] })),
    tour: 0,
    hasard,
  };
}

const memeActe = (a: Acte, b: Acte) => a.quoi === b.quoi && (a.quoi !== "surveiller" || (b.quoi === "surveiller" && a.qui === b.qui));

/** Ce que donnent les choix de tous. Ne change rien à la partie. */
export function resoudre(p: Partie, choix: readonly Acte[], paroles: readonly (Acte | null)[]): Resultat {
  const { or } = p.coffres[p.tour];
  const gains = p.pirates.map(() => 0);
  const voleurs = choix.flatMap((c, i) => (c.quoi === "voler" ? [i] : []));
  const pris: Resultat["pris"] = [];
  const libres: number[] = [];
  for (const v of voleurs) {
    const gardes = choix.flatMap((c, i) => (c.quoi === "surveiller" && c.qui === v ? [i] : []));
    if (!gardes.length) {
      libres.push(v);
      continue;
    }
    const amende = Math.min(p.pirates[v].or, Math.round(or * AMENDE));
    gains[v] -= amende;
    gardes.forEach((g, k) => (gains[g] += Math.floor(amende / gardes.length) + (k < amende % gardes.length ? 1 : 0)));
    pris.push({ voleur: v, gardes, amende });
  }
  const bonsGardes = new Set(pris.flatMap((q) => q.gardes));
  let parts: number[] = [];
  let issue: Resultat["issue"];
  let soude = false;
  let ramasse = 0;
  if (libres.length === 1) {
    issue = "vol";
    gains[libres[0]] += or;
  } else if (libres.length > 1) {
    issue = "bagarre";
    const honnetes = choix.flatMap((c, i) => (c.quoi === "partager" ? [i] : []));
    if (honnetes.length) ramasse = Math.max(1, Math.floor((or * SUR_LE_PONT) / honnetes.length));
    for (const i of honnetes) gains[i] += ramasse;
  } else {
    parts = choix.flatMap((c, i) => (c.quoi === "partager" || bonsGardes.has(i) ? [i] : []));
    issue = parts.length ? "partage" : "perdu";
    soude = parts.length === choix.length && !voleurs.length;
    const total = Math.round(or * (soude ? BONUS_SOUDE : 1));
    // Les pièces qui ne tombent pas juste vont aux plus pauvres.
    const ordre = [...parts].sort((a, b) => p.pirates[a].or - p.pirates[b].or || a - b);
    ordre.forEach((i, k) => (gains[i] += Math.floor(total / parts.length) + (k < total % parts.length ? 1 : 0)));
  }
  const menteurs = paroles.flatMap((d, i) => (d && !memeActe(d, choix[i]) ? [i] : []));
  return { pris, libres, issue, soude, gains, parts, ramasse, menteurs };
}

/** Verse l'or, retient ce que chacun a vu, et passe au coffre suivant. */
export function appliquer(p: Partie, choix: readonly Acte[], r: Resultat) {
  const riche = p.coffres[p.tour].or;
  p.pirates.forEach((q, i) => {
    q.or = Math.max(0, q.or + r.gains[i]);
    q.vu.coffres++;
    if (choix[i].quoi === "voler") q.vu.vols++;
    if (r.menteurs.includes(i)) q.vu.mensonges++;
    q.rancune = q.rancune.map((v) => v * 0.6);
  });
  const enVouloir = (qui: number, a: number, k: number) => {
    if (qui !== a) p.pirates[qui].rancune[a] += k;
  };
  p.pirates.forEach((_, i) => {
    for (const v of r.libres) enVouloir(i, v, r.issue === "vol" ? 1 : 0.5);
    for (const q of r.pris) if (i !== q.voleur) enVouloir(i, q.voleur, 0.6);
  });
  for (const q of r.pris) for (const g of q.gardes) enVouloir(q.voleur, g, 0.8);
  p.tour++;
  return riche;
}

/** Du plus riche au plus pauvre. À égalité, celui qui a le moins menti passe devant. */
export const classement = (p: Partie) => p.pirates.map((_, i) => i).sort((a, b) => p.pirates[b].or - p.pirates[a].or || p.pirates[a].vu.mensonges - p.pirates[b].vu.mensonges || a - b);
export const finie = (p: Partie) => p.tour >= p.coffres.length;

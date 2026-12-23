/**
 * Quand un secret a le droit de partir tout seul : une fois par jour au plus, et jamais deux en moins d'une minute.
 * Ne touche ni à la page ni à l'heure de l'appareil : on lui donne la date et la mémoire. Un geste volontaire ne passe pas par ici.
 */
export type Automatique = "condoleances" | "tapis" | "bouc" | "soleil" | "somnambule" | "cavale" | "apparition";
/** Le `localStorage` du site, ou un objet dans les tests. */
export type Memoire = Pick<Storage, "getItem" | "setItem">;

const CLE = "minax:secrets";
/** Le jour change à 6 h : une nuit, de 23 h 30 à 5 h 30, compte pour un seul jour. */
const DEBUT_DU_JOUR = 6;
const REPIT = 60_000;

export function jourDe(d: Date): string {
  const j = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getHours() < DEBUT_DU_JOUR ? 1 : 0));
  return `${j.getFullYear()}-${String(j.getMonth() + 1).padStart(2, "0")}-${String(j.getDate()).padStart(2, "0")}`;
}

type Carnet = { jour: string; vus: string[]; dernier: number };

/** Ce qui est déjà parti aujourd'hui. Null si l'appareil ne retient rien. */
function lire(memoire: Memoire, d: Date): Carnet | null {
  const vide = { jour: jourDe(d), vus: [], dernier: 0 };
  let brut: string | null;
  try {
    brut = memoire.getItem(CLE);
  } catch {
    return null;
  }
  try {
    const c = JSON.parse(brut ?? "null") as Partial<Carnet> | null;
    if (c?.jour !== vide.jour || !Array.isArray(c.vus)) return vide;
    return { jour: c.jour, vus: c.vus.filter((v) => typeof v === "string"), dernier: typeof c.dernier === "number" ? c.dernier : 0 };
  } catch {
    return vide;
  }
}

/** Demande à partir. Un oui est noté aussitôt : la même question, plus tard dans la journée, a pour réponse non. */
export function peutPartir(id: Automatique, d: Date, memoire: Memoire): boolean {
  const c = lire(memoire, d);
  if (!c || c.vus.includes(id)) return false;
  const depuis = d.getTime() - c.dernier;
  if (depuis >= 0 && depuis < REPIT) return false;
  try {
    memoire.setItem(CLE, JSON.stringify({ jour: c.jour, vus: [...c.vus, id], dernier: d.getTime() } satisfies Carnet));
  } catch {
    // Rien ne se retient ici : mieux vaut ne jamais partir que partir à chaque page.
    return false;
  }
  return true;
}

export type Resultat = "gagne" | "perdu";
/** Ce que méritent les derniers résultats (du plus récent au plus ancien) : trois défaites de suite, ou cinq victoires. */
export function meriteDe(resultats: readonly Resultat[]): "condoleances" | "tapis" | null {
  const premier = resultats[0];
  const suite = resultats.findIndex((r) => r !== premier);
  const n = suite < 0 ? resultats.length : suite;
  if (premier === "perdu" && n >= 3) return "condoleances";
  if (premier === "gagne" && n >= 5) return "tapis";
  return null;
}

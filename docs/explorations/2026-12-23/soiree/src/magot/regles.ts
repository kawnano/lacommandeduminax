/**
 * Les règles du magot de la soirée, sans navigateur. Reprises du jeu « Le magot » (docs/explorations/2026-12-23/jeux/le-magot) et raccourcies
 * pour de vrais amis devant une télé : on choisit et on annonce d'abord, sa figurine laisse échapper un tic, puis chacun peut désigner un voleur.
 */
import type { NomExpression } from "@/lib/expressions";

export type Acte = "partager" | "voler";
export type Particularite = "aucune" | "perroquet" | "silence" | "dernier";
export const COFFRES = [40, 50, 80] as const;
/** De quoi payer sa première erreur. */
export const BOURSE = 10;
/** Un voleur désigné donne ça à chacun de ceux qui l'ont vu, tant qu'il en a ; qui se trompe le donne à sa victime. */
export const AMENDE = 10;

/** Le visage qui trahit chacun quand il ment, comment on le raconte après coup, et combien de fois sur 1 il sort. Les mêmes que dans le jeu. */
export const TICS: Record<string, { visage: NomExpression; signe: string; fuite: number; vol: number }> = {
  nain: { visage: "gene", signe: "rougissait", fuite: 0.85, vol: 0.4 },
  gobelin: { visage: "langue", signe: "tirait la langue", fuite: 0.8, vol: 0.45 },
  chat: { visage: "rire", signe: "riait trop fort", fuite: 0.8, vol: 0.36 },
  parrain: { visage: "siffle", signe: "sifflotait", fuite: 0.7, vol: 0.4 },
  randonneur: { visage: "peur", signe: "tremblait", fuite: 0.9, vol: 0.3 },
  coureur: { visage: "pensif", signe: "regardait ailleurs", fuite: 0.8, vol: 0.42 },
  gorille: { visage: "effort", signe: "serrait les dents", fuite: 0.85, vol: 0.33 },
  ours: { visage: "emu", signe: "avait les yeux humides", fuite: 0.9, vol: 0.3 },
  durag: { visage: "clin", signe: "faisait un clin d'œil", fuite: 0.65, vol: 0.42 },
};
export const ticDe = (figurine: string) => TICS[figurine] ?? TICS.chat;
/** Un honnête a parfois l'air louche. */
export const FAUX_TIC = 0.12;

export type Jeu = { id: string; or: number; fait: Acte; dit: Acte | null; accuse: string | null };
export type Resultat = {
  voleurs: string[];
  /** Ceux que quelqu'un a désignés. */
  pris: string[];
  issue: "partage" | "vol" | "bagarre" | "soude";
  gains: Record<string, number>;
  menteurs: string[];
  /** Ceux qui ont désigné quelqu'un d'honnête, et qui. */
  trompes: [string, string][];
};

/**
 * Personne n'a volé : le coffre est partagé, et il double si tout le monde a partagé sans accuser personne.
 * Un voleur que personne n'a désigné prend tout. À plusieurs, c'est la bagarre, et ceux qui partagent ramassent.
 */
export function resoudre(or: number, l: readonly Jeu[]): Resultat {
  const gains: Record<string, number> = Object.fromEntries(l.map((j) => [j.id, 0]));
  const de = new Map(l.map((j) => [j.id, j]));
  const voleurs = l.filter((j) => j.fait === "voler").map((j) => j.id);
  const pris = voleurs.filter((v) => l.some((j) => j.accuse === v));
  const libres = voleurs.filter((v) => !pris.includes(v));
  const honnetes = l.filter((j) => j.fait === "partager").map((j) => j.id);
  const trompes = l.filter((j) => j.accuse && de.get(j.accuse)?.fait === "partager").map((j): [string, string] => [j.id, j.accuse!]);
  const payer = (qui: string, a: string, n: number) => {
    const reste = Math.min(n, de.get(qui)!.or + Math.min(0, gains[qui]));
    gains[qui] -= reste;
    gains[a] += reste;
  };
  // Le voleur pris rend ce qu'il a ; la prime de ceux qui l'ont vu, elle, ne dépend pas de sa bourse.
  for (const v of pris) {
    gains[v] -= Math.min(AMENDE, de.get(v)!.or);
    for (const j of l) if (j.accuse === v) gains[j.id] += AMENDE;
  }
  const soude = !voleurs.length && !trompes.length;
  const issue = libres.length === 1 ? "vol" : libres.length > 1 ? "bagarre" : soude ? "soude" : "partage";
  if (issue === "vol") gains[libres[0]] += or;
  else if (honnetes.length) {
    const total = soude ? or * 2 : or;
    // Les pièces qui ne tombent pas juste vont aux plus pauvres.
    const ordre = [...honnetes].sort((a, b) => de.get(a)!.or - de.get(b)!.or || a.localeCompare(b));
    ordre.forEach((id, k) => (gains[id] += Math.floor(total / ordre.length) + (k < total % ordre.length ? 1 : 0)));
  }
  for (const [qui, a] of trompes) payer(qui, a, AMENDE);
  return { voleurs, pris, issue, gains, trompes, menteurs: l.filter((j) => j.dit && j.dit !== j.fait).map((j) => j.id) };
}

/** Ce qu'un joueur fictif a en tête. `force` : à quel point il lit bien les visages. */
export function intention(figurine: string, dernier: boolean, n: number, hasard: () => number): { fait: Acte; dit: Acte } {
  const envie = ticDe(figurine).vol * Math.min(1, (4.2 / n) ** 0.75) * (dernier ? 1.35 : 1);
  const fait = hasard() < envie ? "voler" : "partager";
  // Un honnête se vante parfois de voler : qui le croit paie.
  return { fait, dit: fait === "voler" ? (hasard() < 0.1 ? "voler" : "partager") : hasard() < 0.14 ? "voler" : "partager" };
}
/** Qui il désigne, d'après ce que tout le monde a vu sur la télé. */
export function soupcon(moi: string, l: readonly { id: string; louche: boolean; dit: Acte | null; perroquet: boolean }[], force: number, hasard: () => number): string | null {
  const autres = l.filter((x) => x.id !== moi);
  const poids = autres.map((x) => (x.perroquet && x.dit === "partager" ? 6 : x.louche && x.dit !== "voler" ? 1.2 * force : x.dit === "voler" ? 0.55 : 0.02));
  const rien = 1.5;
  let r = hasard() * (rien + poids.reduce((a, b) => a + b, 0));
  for (const [i, p] of poids.entries()) if ((r -= p) < 0) return autres[i].id;
  return null;
}

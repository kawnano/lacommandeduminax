/**
 * Reconnaître chaque joueur en partie (docs/design/reconnaitre-les-joueurs/README.md) : une couleur et une étiquette par joueur,
 * les mêmes du salon aux résultats, dans tous les jeux. Le serveur donne la couleur à l'arrivée (elle ne bouge plus, même si
 * quelqu'un part) ; les trois lettres se calculent à l'écran.
 */
export const COULEURS_JOUEURS = [
  "#4aa3ff", // bleu
  "#ff9a2e", // orange
  "#ff8ac6", // rose
  "#35c46a", // vert
  "#ffd935", // jaune
  "#a386ff", // violet
  "#2fd0cc", // turquoise
  "#ff6652", // corail
  "#b9e23c", // citron
  "#c4895a", // caramel
  "#b4dcff", // ciel
  "#e9e2d6", // perle
] as const;

/** L'encre des étiquettes, lisible sur les douze couleurs. */
export const ENCRE_ETIQUETTE = "#16191b";

/** Les couleurs trop proches de la figurine elle-même : le Roi gobelin ne se met pas sur du vert. */
const TROP_PROCHES: Record<string, readonly number[]> = { gobelin: [3, 8], durag: [0, 10], ours: [9], fee: [5], base: [11], coureur: [7] };

/** La couleur d'un joueur qui arrive : la première libre, en évitant celles de sa figurine. */
export function couleurLibre(prises: Iterable<number>, figurine: string): number {
  const occupees = new Set(prises);
  const libres = COULEURS_JOUEURS.map((_, i) => i).filter((i) => !occupees.has(i));
  return libres.find((i) => !TROP_PROCHES[figurine]?.includes(i)) ?? libres[0] ?? occupees.size % COULEURS_JOUEURS.length;
}

export const teinteJoueur = (couleur: number) => COULEURS_JOUEURS[couleur % COULEURS_JOUEURS.length];

const lettres = (nom: string) =>
  nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

/** Trois lettres par joueur, jamais deux fois les mêmes : les trois premières, sinon les deux premières et une plus loin, sinon un chiffre. « TOI » reste pour soi. */
export function sigles(joueurs: readonly { id: string; nom: string }[]): Map<string, string> {
  const pris = new Set<string>(["TOI"]);
  const r = new Map<string, string>();
  for (const j of joueurs) {
    const l = [...lettres(j.nom)];
    const debut = l.slice(0, 2).join("") || "J";
    const essais = [l.slice(0, 3).join("") || "J1", ...l.slice(3).map((c) => debut + c), ...joueurs.map((_, i) => debut + (i + 2)), `${debut}1`];
    const s = essais.find((x) => !pris.has(x)) ?? debut;
    pris.add(s);
    r.set(j.id, s);
  }
  return r;
}

import { imageBande } from "@/lib/figurines";

/**
 * L'habillage « le grand soir » (validé par le PO le 22/12, docs/design/jungles-habillage/README.md) :
 * chaque thème a sa figurine, son ton et son décor. Le ton est dans src/styles/jungles-soir.css (data-decor).
 */
export type Decor = { id: string; figurine: string };

const DECORS: readonly (Decor & { motif: RegExp })[] = [
  { id: "annee", figurine: "nain", motif: /ann[ée]e/i },
  { id: "musique", figurine: "gobelin", motif: /musique/i },
  { id: "series", figurine: "chat", motif: /s[ée]rie/i },
  { id: "anime", figurine: "parrain", motif: /anim|manga/i },
  { id: "cinema", figurine: "randonneur", motif: /cin[ée]ma|film/i },
  { id: "jeux", figurine: "coureur", motif: /jeu/i },
  { id: "culture", figurine: "gorille", motif: /culture|internet/i },
  { id: "top", figurine: "ours", motif: /^top/i },
  { id: "demain", figurine: "durag", motif: /^(20\d\d|et )/i },
];

/** Le décor d'un thème, retrouvé par son nom : le même aux propositions, aux nommés et au vote. Un thème inconnu prend celui de son rang. */
export function decorDuTheme(nom: string, rang: number): Decor {
  return DECORS.find((d) => d.motif.test(nom)) ?? DECORS[Math.abs(rang) % DECORS.length];
}

/** Une image de l'habillage : un décor de thème, la scène, le rideau, l'enseigne. La scène et l'enseigne existent aussi en AVIF, bien plus léger. */
export function imageSoir(nom: string, format: "webp" | "avif" = "webp"): string {
  return imageBande(`/bande/jungles/${nom}.${format}`);
}

/** La même image pour `srcSet` : la grande (`-2x`) ne part que sur les écrans fins (Retina). */
export function srcSetSoir(nom: string, format: "webp" | "avif"): string {
  return `${imageSoir(nom, format)}, ${imageSoir(`${nom}-2x`, format)} 2x`;
}

/** Le titre en ampoules n'existe que pour « The Jungles » : un autre nom s'écrit en lettres. */
export function aSonEnseigne(nom: string): boolean {
  return nom.trim().toLowerCase() === "the jungles";
}

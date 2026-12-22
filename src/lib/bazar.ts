/**
 * Le Bazar (docs/design/navigation/progression.md) : ce que l'on achète avec ses Minax, et ce que l'on porte. Rien ici ne donne
 * d'avantage dans un jeu. Un nouvel objet est une ligne de plus, sans migration ; le serveur relit toujours le prix ici.
 * Les compagnons sont des personnages à part, jamais des figurines que l'on peut choisir (le PO, 22/12) ; seule L'IA est les deux, et
 * elle est offerte au Randonneur. Les auras sont dessinées par le navigateur (progression.css). Les deux vont avec toutes les figurines.
 * Un identifiant est écrit dans les achats : le changer demande une migration (0029 a échangé les premiers compagnons).
 */
export const RAYONS = { compagnon: "Compagnons", aura: "Auras" } as const;
export type Rayon = keyof typeof RAYONS;

export type Objet = { id: string; nom: string; rayon: Rayon; prix: number; teinte: string };

export const OBJETS: readonly Objet[] = [
  { id: "fantome", nom: "Le Fantôme", rayon: "compagnon", prix: 75, teinte: "#a9b8ea" },
  { id: "pirate", nom: "La Pirate", rayon: "compagnon", prix: 90, teinte: "#f8dc9a" },
  { id: "astronaute", nom: "L'Astronaute", rayon: "compagnon", prix: 110, teinte: "#7f8fcb" },
  { id: "sorciere", nom: "La Sorcière", rayon: "compagnon", prix: 125, teinte: "#bee0ad" },
  { id: "cowboy", nom: "Le Cow-boy", rayon: "compagnon", prix: 140, teinte: "#f4bd8f" },
  { id: "dragon", nom: "Le Dragon", rayon: "compagnon", prix: 150, teinte: "#f9c9b9" },
  { id: "ninja", nom: "Le Ninja", rayon: "compagnon", prix: 165, teinte: "#f3a9a4" },
  { id: "sirene", nom: "La Sirène", rayon: "compagnon", prix: 180, teinte: "#a9dcea" },
  { id: "fee", nom: "L'IA", rayon: "compagnon", prix: 200, teinte: "#d6c5ed" },
  { id: "braise", nom: "Braise", rayon: "aura", prix: 100, teinte: "#7a4336" },
  { id: "boreale", nom: "Boréale", rayon: "aura", prix: 120, teinte: "#488982" },
  { id: "solaire", nom: "Éclat solaire", rayon: "aura", prix: 140, teinte: "#8194c5" },
  { id: "gyrophare", nom: "Gyrophare", rayon: "aura", prix: 160, teinte: "#39406b" },
];

export const objet = (id: string | null | undefined) => OBJETS.find((o) => o.id === id) ?? null;

/** Ce que l'on porte : un objet par rayon, ou rien. */
export type Tenue = Record<Rayon, string | null>;
export const TENUE_VIDE: Tenue = { compagnon: null, aura: null };

/** Le compagnon offert avec une figurine : L'IA vole déjà à côté du Randonneur, dans son image même. */
export const compagnonOffert = (figurine: string): string | null => (figurine === "randonneur" ? "fee" : null);

/**
 * Ce qu'un compte a et ce qu'il porte, avec sa figurine du moment : ses achats, plus le compagnon offert. Celui-ci reste là quand
 * l'emplacement est vide, et repart avec la figurine s'il n'a pas été acheté.
 */
export function garderobe(achats: readonly string[], portee: Tenue, figurine: string): { possedes: string[]; tenue: Tenue } {
  const offert = compagnonOffert(figurine);
  const possedes = offert && !achats.includes(offert) ? [...achats, offert] : [...achats];
  return { possedes, tenue: { ...portee, compagnon: portee.compagnon && possedes.includes(portee.compagnon) ? portee.compagnon : offert } };
}

/** La tenue avec un objet de plus, comme à l'essayage. */
export function essayer(tenue: Tenue, o: Objet | null): Tenue {
  return o ? { ...tenue, [o.rayon]: o.id } : tenue;
}

/** Un objet que l'on peut déjà s'offrir : le plus cher à sa portée. */
export function aPortee(minax: number, possedes: readonly string[]): Objet | null {
  return OBJETS.filter((o) => o.prix <= minax && !possedes.includes(o.id)).sort((a, b) => b.prix - a.prix)[0] ?? null;
}

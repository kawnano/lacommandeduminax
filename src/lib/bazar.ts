/**
 * Le Bazar (docs/design/navigation/progression.md) : ce que l'on achète avec ses Minax, et ce que l'on porte. Rien ici ne donne
 * d'avantage dans un jeu. Un nouvel objet est une ligne de plus, sans migration ; le serveur relit toujours le prix ici.
 * Les compagnons sont les figurines du site en petit ; les auras sont dessinées par le navigateur (progression.css).
 * Les deux vont avec toutes les figurines. Un identifiant ne change plus une fois en ligne : il est écrit dans les achats.
 */
export const RAYONS = { compagnon: "Compagnons", aura: "Auras" } as const;
export type Rayon = keyof typeof RAYONS;

export type Objet = { id: string; nom: string; rayon: Rayon; prix: number; teinte: string };

export const OBJETS: readonly Objet[] = [
  { id: "ours", nom: "Mini-ours", rayon: "compagnon", prix: 75, teinte: "#f9c9b9" },
  { id: "solaire", nom: "Éclat solaire", rayon: "aura", prix: 140, teinte: "#8194c5" },
  { id: "chat", nom: "Mini-chat", rayon: "compagnon", prix: 90, teinte: "#f8dc9a" },
  { id: "boreale", nom: "Boréale", rayon: "aura", prix: 120, teinte: "#488982" },
  { id: "coureur", nom: "Mini-rat", rayon: "compagnon", prix: 110, teinte: "#c5d7f2" },
  { id: "gyrophare", nom: "Gyrophare", rayon: "aura", prix: 160, teinte: "#39406b" },
  { id: "gobelin", nom: "Mini-gobelin", rayon: "compagnon", prix: 150, teinte: "#bee0ad" },
  { id: "braise", nom: "Braise", rayon: "aura", prix: 100, teinte: "#7a4336" },
  { id: "fee", nom: "L’IA", rayon: "compagnon", prix: 200, teinte: "#d6c5ed" },
];

export const objet = (id: string | null | undefined) => OBJETS.find((o) => o.id === id) ?? null;

/** Ce que l'on porte : un objet par rayon, ou rien. */
export type Tenue = Record<Rayon, string | null>;
export const TENUE_VIDE: Tenue = { compagnon: null, aura: null };

/** La tenue avec un objet de plus, comme à l'essayage. */
export function essayer(tenue: Tenue, o: Objet | null): Tenue {
  return o ? { ...tenue, [o.rayon]: o.id } : tenue;
}

/** Un objet que l'on peut déjà s'offrir : le plus cher à sa portée. */
export function aPortee(minax: number, possedes: readonly string[]): Objet | null {
  return OBJETS.filter((o) => o.prix <= minax && !possedes.includes(o.id)).sort((a, b) => b.prix - a.prix)[0] ?? null;
}

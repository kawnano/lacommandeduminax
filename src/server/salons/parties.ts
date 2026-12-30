import "server-only";
import type { JeuSalon, PartieEnCours } from "@/lib/presence";

/**
 * Les parties en cours, tous jeux confondus (docs/design/parties-en-cours/README.md) : chaque moteur déclare ses salons, comme il
 * déclare ses codes (codes.ts). Rien n'est recopié : on lit les salons en mémoire au moment de répondre.
 */
type JoueurCommun = { nom: string; figurine: string; compteId: string | null; jeton: string; enLigne: boolean };
/** Ce que tous les salons ont en commun. */
export type SalonCommun = { code: string; hoteId: string; joueurs: Map<string, JoueurCommun> };

type Description = {
  enCours: boolean;
  /** « Manche 3 », « Étage 6 » ; rien au salon. */
  ou?: string;
  /** On peut arriver maintenant, s'il reste une place (la règle de `rejoindre` du moteur). */
  accepte: boolean;
  /** La place libre est gardée pour quelqu'un (un défi au nain) : la partie ne s'annonce pas. */
  reservee?: boolean;
};
type Source = { salon: (code: string) => SalonCommun | undefined; lister: () => (Description & { salon: SalonCommun })[]; places: number };

const CLE = Symbol.for("minax.salons.parties");
type Etat = { sources: Map<JeuSalon, Source>; cachees: WeakSet<SalonCommun> };
type AvecEtat = typeof globalThis & { [CLE]?: Etat };
const etat = (): Etat => ((globalThis as AvecEtat)[CLE] ??= { sources: new Map(), cachees: new WeakSet() });

/** Un moteur de jeu déclare ses salons : combien de places, et où en est chacun. */
export function declarerParties<S extends SalonCommun>(jeu: JeuSalon, places: number, salons: () => Map<string, S>, decrire: (s: S) => Description) {
  etat().sources.set(jeu, {
    places,
    salon: (code) => salons().get(code),
    lister: () => [...salons().values()].map((s) => ({ ...decrire(s), salon: s })),
  });
}

/** Le jeu dont un salon porte ce code, ou null. */
export const jeuDuCode = (code: string): JeuSalon | null => [...etat().sources].find(([, s]) => s.salon(code) !== undefined)?.[0] ?? null;

/**
 * Les parties à montrer à celui qui regarde, la plus peuplée d'abord : celles où quelqu'un d'autre est là maintenant, et que l'hôte
 * n'a pas cachées. Qui y a déjà sa place (parti sans quitter) peut toujours y revenir.
 */
export function partiesPour(moi: { compteId: string | null; jeton: string | null }): PartieEnCours[] {
  const parties: PartieEnCours[] = [];
  for (const [jeu, source] of etat().sources)
    for (const { salon, enCours, ou, accepte, reservee } of source.lister()) {
      const tous = [...salon.joueurs.values()];
      const maPlace = !!moi.jeton && tous.some((j) => j.jeton === moi.jeton);
      if (etat().cachees.has(salon) || (reservee && !maPlace)) continue;
      const autres = tous.filter((j) => j.enLigne && j.jeton !== moi.jeton && (!moi.compteId || j.compteId !== moi.compteId));
      if (!autres.length) continue;
      parties.push({
        code: salon.code,
        jeu,
        etat: enCours ? "enCours" : "salon",
        ou: (enCours && ou) || "On attend",
        places: source.places,
        joueurs: autres.map(({ compteId, nom, figurine }) => ({ id: compteId, nom, figurine })),
        peutRejoindre: maPlace || (accepte && tous.length < source.places),
      });
    }
  return parties.sort((a, b) => b.joueurs.length - a.joueurs.length);
}

function salonDeLHote(code: string, jeton: string): SalonCommun | null {
  for (const source of etat().sources.values()) {
    const s = source.salon(code);
    if (s) return s.joueurs.get(s.hoteId)?.jeton === jeton ? s : null;
  }
  return null;
}

/** « Sur l'accueil : Visible / Cachée », pour l'hôte du salon ; null pour les autres. */
export function visibleSurAccueil(code: string, jeton: string): boolean | null {
  const s = salonDeLHote(code, jeton);
  return s && !etat().cachees.has(s);
}

export function montrerSurAccueil(code: string, jeton: string, visible: boolean): boolean {
  const s = salonDeLHote(code, jeton);
  if (!s) return false;
  if (visible) etat().cachees.delete(s);
  else etat().cachees.add(s);
  return true;
}

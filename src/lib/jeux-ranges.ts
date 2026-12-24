/**
 * Les rangements de la page Jeux (docs/design/jeux-ranges/README.md) : une seule grille, dont on ne garde que les jeux d'un rangement.
 * Règles partagées par la page (src/components/jeux/Rangements.tsx) et le serveur (src/server/jeux-ranges/).
 */
export const IDS_JEUX = ["contrat", "balance", "tierlist", "file", "nain", "etage", "course", "lucarne", "plus", "neuf", "tour", "poids", "bal"] as const;
export type IdJeu = (typeof IDS_JEUX)[number];
export const estJeu = (x: unknown): x is IdJeu => (IDS_JEUX as readonly unknown[]).includes(x);

/** La famille d'un jeu : une seule par jeu. */
export type Famille = "action" | "quiz" | "ambiance" | "tranquille";

export const RANGEMENTS = [
  { id: "tous", nom: "Tous" },
  { id: "favoris", nom: "Favoris" },
  { id: "recents", nom: "Récents" },
  { id: "plusieurs", nom: "À plusieurs" },
  { id: "action", nom: "Action" },
  { id: "quiz", nom: "Quiz" },
  { id: "ambiance", nom: "Ambiance" },
  { id: "tranquille", nom: "Tranquille" },
] as const satisfies readonly { id: string; nom: string }[];
export type Rangement = (typeof RANGEMENTS)[number]["id"];

/** Un jeu joué récemment, et quand, écrit pour l'affiche. */
export type JeuRecent = { jeu: IdJeu; quand: string };
/** Les favoris (vides sans compte : ils restent sur l'appareil) et les derniers jeux joués, le plus récent d'abord. */
export type MesJeuxDTO = { favoris: IdJeu[]; recents: JeuRecent[] };

/** Au plus tant de jeux dans Récents : deux rangées sur ordinateur. */
export const MAX_RECENTS = 8;

const MIN = 60_000;
const H = 60 * MIN;
const jourDe = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });

/** « Il y a 40 min », « Hier », « Il y a 3 jours » : assez précis pour s'y retrouver, pas plus. */
export function quandJoue(le: Date, maintenant = new Date()): string {
  const ecart = Math.max(0, maintenant.getTime() - le.getTime());
  if (ecart < 2 * MIN) return "À l'instant";
  if (ecart < H) return `Il y a ${Math.floor(ecart / MIN)} min`;
  const jours = Math.round((Date.parse(jourDe.format(maintenant)) - Date.parse(jourDe.format(le))) / (24 * H));
  // La partie de la soirée reste « Il y a 3 h » après minuit.
  if (jours === 0 || ecart < 6 * H) return `Il y a ${Math.floor(ecart / H)} h`;
  if (jours === 1) return "Hier";
  if (jours < 14) return `Il y a ${jours} jours`;
  if (jours < 60) return `Il y a ${Math.floor(jours / 7)} semaines`;
  return `Il y a ${Math.floor(jours / 30)} mois`;
}

/** Les jeux d'un rangement, dans l'ordre de la page ; Récents, du dernier joué au plus ancien. */
export function ranger<T extends { id: IdJeu; famille: Famille; plusieurs: boolean }>(jeux: readonly T[], rangement: Rangement, favoris: readonly IdJeu[], recents: readonly JeuRecent[]): T[] {
  switch (rangement) {
    case "tous":
      return [...jeux];
    case "favoris":
      return jeux.filter((j) => favoris.includes(j.id));
    case "recents":
      return recents.flatMap((r) => jeux.filter((j) => j.id === r.jeu));
    case "plusieurs":
      return jeux.filter((j) => j.plusieurs);
    default:
      return jeux.filter((j) => j.famille === rangement);
  }
}

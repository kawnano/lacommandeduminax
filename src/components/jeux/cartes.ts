import { dans, type WidgetContratDTO } from "@/lib/contrat";
import type { Famille, IdJeu } from "@/lib/jeux-ranges";
import { jourParis } from "@/lib/jour";

/**
 * Les jeux du site, une affiche chacun, au même format partout : sur l'accueil (le carrousel) et dans Jeux (la grille).
 * Le PO, 18/12 (docs/design/navigation/README.md) et 19/12 (docs/design/affiches-jeux/README.md). Un nouveau jeu = une entrée ici
 * (avec sa famille, et son jour d'arrivée dans ARRIVEES), son identifiant dans IDS_JEUX (src/lib/jeux-ranges.ts) et son affiche (docs/design/affiches-jeux/atelier/LISEZMOI.md) : ni l'accueil ni le menu ne changent. Un nom qui change : refaire ses lettres
 * dans public/polices/titres/ s'il y est.
 */
export type { IdJeu };

export type CarteJeu = {
  id: IdJeu;
  nom: string;
  /** Une ligne, montrée sur la grande carte (écran Jeux). */
  accroche: string;
  /** Où mène la carte ; rien tant que le jeu n'existe pas encore. */
  href: string | null;
  /** Où on en est, quand ça compte (le contrat) ; null pour les jeux qu'on lance quand on veut. */
  etat: string | null;
  /** Quelque chose attend d'être fait : la carte passe devant, son état en jaune. */
  aToi: boolean;
  /** Un défi du jour se fait dans ce jeu : son étiquette (src/lib/progression.ts). */
  defi: string | null;
  /** La pastille du haut : à combien on joue (« Seul », « 2 à 12 »…). Le PO, 19/12 : l'info qui compte sur l'affiche. */
  joueurs: string;
  /** Jouable seul : l'icône d'une personne, sinon celle de deux. */
  seul: boolean;
  /** Se joue aussi à deux ou plus : dans « À plusieurs ». */
  plusieurs: boolean;
  /** Son rangement dans la page Jeux (docs/design/jeux-ranges/README.md). */
  famille: Famille;
  /** Se joue en direct, dans un salon (src/server/salons/). */
  direct: boolean;
  /** Arrivé depuis moins de deux semaines : « Nouveau » au-dessus du nom (le PO, 23/12). */
  nouveau: boolean;
};

type SansDefi = Omit<CarteJeu, "defi" | "nouveau">;

/** Le jour d'arrivée des jeux (à Paris). Les plus anciens n'en ont pas. L'étiquette « Nouveau » s'en va toute seule : rien à retirer ici. */
const ARRIVEES: Partial<Record<IdJeu, string>> = {
  plus: "2026-12-22",
  neuf: "2026-12-22",
  poids: "2026-12-22",
  bal: "2026-12-22",
  tour: "2026-12-23",
};
/** Le nombre de jours où un jeu reste « Nouveau », celui de son arrivée compris. */
const JOURS_NOUVEAU = 14;

/** Un jeu est nouveau du jour de son arrivée jusqu'à la fin du 14e jour. */
export function estNouveau(id: IdJeu, date = new Date()): boolean {
  const arrivee = ARRIVEES[id];
  if (!arrivee) return false;
  const jours = (Date.parse(jourParis(date)) - Date.parse(arrivee)) / 86_400_000;
  return jours >= 0 && jours < JOURS_NOUVEAU;
}

/** Le contrat, selon ce qui presse : répondre, voter, sa mission et le temps qui reste, ou en écrire un. */
function etatContrat(d: WidgetContratDTO | null): { etat: string; aToi: boolean } {
  if (!d) return { etat: "Écrire un contrat", aToi: false };
  if (d.aReconnaitre) return { etat: "Un contrat sur toi", aToi: true };
  if (d.aTrancher) return { etat: "À toi de voter", aToi: true };
  const c = d.contrat;
  if (c?.etat === "propose") return { etat: "Un contrat t'attend", aToi: true };
  if (c?.etat === "en_cours") return { etat: c.echeance ? `Ta mission · ${dans(c.echeance)}` : "Ta mission", aToi: true };
  if (c?.etat === "preuve") return { etat: "Preuve envoyée", aToi: false };
  if (c?.etat === "vote") return { etat: "Au vote", aToi: false };
  if (d.eu) return { etat: `${d.eu.tueur?.nom ?? "Quelqu'un"} t'a eu`, aToi: false };
  return { etat: d.nbMissions > 0 ? "Demander un contrat" : "Écrire un contrat", aToi: false };
}

/**
 * Les cartes dans l'ordre où on les montre : ce qui t'attend d'abord, puis les autres jeux, puis ceux qui arrivent.
 * Le contrat est réservé aux membres : un visiteur ne le voit pas.
 */
export function cartesJeux({
  connecte,
  contrat,
  defis = {},
  date,
}: {
  connecte: boolean;
  contrat: WidgetContratDTO | null;
  /** Les étiquettes des défis du jour encore à faire, par jeu. */
  defis?: Record<string, string>;
  /** Pour les tests : le jour où l'on regarde. */
  date?: Date;
}): CarteJeu[] {
  const libre = { etat: null, aToi: false };
  const cartes: SansDefi[] = [
    ...(connecte
      ? [{ id: "contrat", nom: "Le contrat", accroche: "Missions secrètes", href: "/contrat", joueurs: "Plusieurs jours", seul: false, plusieurs: true, famille: "ambiance", direct: false, ...etatContrat(contrat) } satisfies SansDefi]
      : []),
    { id: "course", nom: "La course du rat", accroche: "Fuis le fisc", href: "/jeux/course-du-rat", joueurs: "Seul", seul: true, plusieurs: false, famille: "action", direct: false, ...libre },
    { id: "lucarne", nom: "La lucarne", accroche: "Foot à grosses têtes", href: "/jeux/lucarne", joueurs: "Seul ou à 2", seul: true, plusieurs: true, famille: "action", direct: false, ...libre },
    { id: "poids", nom: "Le poids lourd", accroche: "Le dernier sur le ring", href: "/jeux/poids-lourd", joueurs: "Seul ou à 9", seul: true, plusieurs: true, famille: "action", direct: false, ...libre },
    { id: "bal", nom: "Le bal masqué", accroche: "Qui est l'intrus ?", href: "/jeux/bal-masque", joueurs: "Seul ou à 9", seul: true, plusieurs: true, famille: "ambiance", direct: false, ...libre },
    { id: "plus", nom: "Plus ou moins", accroche: "Compare, charge la barre", href: "/jeux/plus-ou-moins", joueurs: "Seul", seul: true, plusieurs: false, famille: "quiz", direct: false, ...libre },
    { id: "neuf", nom: "Les neuf vies", accroche: "Grimpe avant la brume", href: "/jeux/neuf-vies", joueurs: "Seul", seul: true, plusieurs: false, famille: "action", direct: false, ...libre },
    { id: "tour", nom: "La tour du Roi gobelin", accroche: "Pioche, recrute, règne", href: "/jeux/tour-gobelin", joueurs: "Seul", seul: true, plusieurs: false, famille: "tranquille", direct: false, ...libre },
    { id: "balance", nom: "La balance", accroche: "Le cadran à deux bouts", href: "/jouer", joueurs: "2 à 12", seul: false, plusieurs: true, famille: "ambiance", direct: true, ...libre },
    { id: "etage", nom: "Dernier étage", accroche: "15 étages de quiz", href: "/jouer/etage", joueurs: "1 à 8", seul: false, plusieurs: true, famille: "quiz", direct: true, ...libre },
    { id: "file", nom: "La file", accroche: "Rangez-vous sans parler", href: "/jouer/file", joueurs: "2 à 12", seul: false, plusieurs: true, famille: "ambiance", direct: true, ...libre },
    { id: "nain", nom: "Le nain et les 5 questions", accroche: "Quiz en duel", href: "/jouer/nain", joueurs: "2 joueurs", seul: false, plusieurs: true, famille: "quiz", direct: true, ...libre },
    { id: "tierlist", nom: "Tierlist", accroche: "Classe tout, de S à D", href: "/tierlist", joueurs: "Seul", seul: true, plusieurs: false, famille: "tranquille", direct: false, ...libre },
  ];
  const rang = (c: Pick<CarteJeu, "aToi" | "href">) => (c.aToi ? 0 : c.href ? 1 : 2);
  return cartes.map((c, i) => ({ c: { ...c, defi: defis[c.id] ?? null, nouveau: estNouveau(c.id, date) }, i })).sort((a, b) => rang(a.c) - rang(b.c) || a.i - b.i).map(({ c }) => c);
}

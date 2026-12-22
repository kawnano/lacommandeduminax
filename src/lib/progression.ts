/**
 * La progression (docs/design/navigation/progression.md) : les niveaux, les titres et la commande du jour.
 * Règles pures, partagées par le serveur (qui attribue) et les écrans (qui montrent). Le navigateur n'attribue jamais rien.
 * L'XP fait monter de niveau ; les Minax s'échangent au Bazar. Seule la commande du jour donne de l'XP : au plus 100 par jour,
 * les mêmes défis pour tout le monde, et chacun peut les finir seul.
 */
import type { Tenue } from "./bazar";

// ——— Niveaux ———

/** L'XP à gagner pour passer du niveau `n` au suivant : 100 au premier, puis 50 de plus à chaque niveau. */
export const palier = (n: number) => 50 + 50 * n;

/** Le niveau d'un total d'XP, et où l'on en est dans ce niveau. */
export function niveauDe(total: number): { niveau: number; xp: number; palier: number } {
  let niveau = 1;
  let xp = Math.max(0, Math.floor(total));
  while (xp >= palier(niveau)) xp -= palier(niveau++);
  return { niveau, xp, palier: palier(niveau) };
}

const TITRES: readonly (readonly [number, string])[] = [
  [1, "Le nouveau"],
  [5, "L’habitué"],
  [10, "Le pilier du comptoir"],
  [15, "Le client douteux"],
];

/** Le titre porté à un niveau : le dernier gagné. */
export const titreDe = (niveau: number) => TITRES.findLast(([n]) => n <= niveau)![1];

/** Ce que donne l'arrivée à un niveau : des Minax, ou un titre tous les cinq niveaux. */
export type Cadeau = { niveau: number; minax: number; titre: string | null };
export function cadeauDe(niveau: number): Cadeau {
  const titre = TITRES.find(([n]) => n === niveau && n > 1)?.[1] ?? null;
  if (titre) return { niveau, minax: 0, titre };
  return { niveau, minax: niveau % 5 === 0 ? 100 : Math.min(40, 10 + 5 * Math.floor(niveau / 3)), titre: null };
}

// ——— La commande du jour ———

/** Ce que gagne une commande complète. */
export const BONUS_COMMANDE = 25;
/** Ce que l'on trouve dans ses poches en arrivant : de quoi s'offrir un premier objet. */
export const MINAX_BIENVENUE = 100;

/** Ce que le serveur sait d'une partie finie dans la journée. */
export type PartieDuJour = { jeu: string; duree: number; score: number | null; gagnant: boolean | null; resultat: Record<string, unknown> | null };
export type Journee = { parties: PartieDuJour[]; tierlists: number };

type Regle = {
  id: string;
  /** Ce qu'il faut faire. */
  nom: string;
  /** En deux mots, sous la vignette. */
  court: string;
  /** Le jeu concerné (cartes de src/components/jeux/cartes.ts), pour l'image et l'étiquette ; vide : n'importe lequel. */
  jeu: "course" | "etage" | "lucarne" | "tierlist" | "plus" | "neuf" | null;
  /** Où l'on va pour le faire. */
  lien: string;
  but: number;
  /** Ce que l'on compte, quand il en faut plusieurs (« 2 / 3 buts »). */
  unite: string;
  xp: number;
  compter: (j: Journee) => number;
};

/** Un match ou une course de quelques secondes ne compte pas. */
const vraies = (j: Journee, jeu?: string) => j.parties.filter((p) => p.duree >= 20 && (!jeu || p.jeu === jeu));
const nombre = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const somme = (l: number[]) => l.reduce((a, b) => a + b, 0);

const COURSE = "/jeux/course-du-rat";
const ETAGE = "/jouer/etage";
const LUCARNE = "/jeux/lucarne";
const PLUS = "/jeux/plus-ou-moins";
const NEUF = "/jeux/neuf-vies";

/** Pour se mettre en jambes : une partie. */
const FACILES: Regle[] = [
  { id: "course", nom: "Faire une course", court: "La course du rat", jeu: "course", lien: COURSE, but: 1, unite: "", xp: 20, compter: (j) => vraies(j, "course").length },
  { id: "etage", nom: "Jouer à Dernier étage", court: "Dernier étage", jeu: "etage", lien: ETAGE, but: 1, unite: "", xp: 20, compter: (j) => vraies(j, "etage").length },
  { id: "lucarne", nom: "Jouer un match", court: "La lucarne", jeu: "lucarne", lien: LUCARNE, but: 1, unite: "", xp: 20, compter: (j) => vraies(j, "lucarne").length },
  { id: "plus", nom: "Jouer à Plus ou moins", court: "Plus ou moins", jeu: "plus", lien: PLUS, but: 1, unite: "", xp: 20, compter: (j) => vraies(j, "plus").length },
  { id: "neuf", nom: "Grimper aux Neuf vies", court: "Les neuf vies", jeu: "neuf", lien: NEUF, but: 1, unite: "", xp: 20, compter: (j) => vraies(j, "neuf").length },
];
/** Pour varier. */
const VARIES: Regle[] = [
  { id: "tierlist", nom: "Classer une Tierlist", court: "Une Tierlist", jeu: "tierlist", lien: "/tierlist", but: 1, unite: "", xp: 30, compter: (j) => j.tierlists },
  { id: "deux-jeux", nom: "Jouer à 2 jeux différents", court: "2 jeux différents", jeu: null, lien: "/jeux", but: 2, unite: "jeux", xp: 30, compter: (j) => new Set(vraies(j).map((p) => p.jeu)).size },
];
/** Pour de vrai : un peu d'adresse. */
const CORSES: Regle[] = [
  { id: "buts", nom: "Marquer 3 buts", court: "3 buts", jeu: "lucarne", lien: LUCARNE, but: 3, unite: "buts", xp: 50, compter: (j) => somme(vraies(j, "lucarne").map((p) => p.score ?? 0)) },
  { id: "billets", nom: "Ramasser 100 billets", court: "100 billets", jeu: "course", lien: COURSE, but: 100, unite: "billets", xp: 50, compter: (j) => somme(vraies(j, "course").map((p) => nombre(p.resultat?.billets))) },
  { id: "victoire", nom: "Gagner un match", court: "Une victoire", jeu: "lucarne", lien: LUCARNE, but: 1, unite: "", xp: 50, compter: (j) => vraies(j, "lucarne").filter((p) => p.gagnant).length },
  { id: "cinquieme", nom: "Monter au 5e étage", court: "5e étage", jeu: "etage", lien: ETAGE, but: 5, unite: "étages", xp: 50, compter: (j) => Math.max(0, ...vraies(j, "etage").map((p) => nombre(p.resultat?.etage))) },
  { id: "kilos", nom: "Soulever 200 kg", court: "200 kg", jeu: "plus", lien: PLUS, but: 200, unite: "kg", xp: 50, compter: (j) => Math.max(0, ...vraies(j, "plus").map((p) => p.score ?? 0)) },
  { id: "metres", nom: "Grimper à 60 m", court: "60 m", jeu: "neuf", lien: NEUF, but: 60, unite: "m", xp: 50, compter: (j) => Math.max(0, ...vraies(j, "neuf").map((p) => p.score ?? 0)) },
];

/** Les trois défis d'un jour (AAAA-MM-JJ, heure de Paris) : les mêmes pour tous, jamais deux fois le même jeu. */
export function defisDuJour(jour: string): Regle[] {
  const n = Math.floor(Date.parse(`${jour}T00:00:00Z`) / 86_400_000);
  const corse = CORSES[n % CORSES.length];
  const faciles = FACILES.filter((d) => d.jeu !== corse.jeu);
  return [faciles[(n + Math.floor(n / CORSES.length)) % faciles.length], VARIES[n % VARIES.length], corse];
}

// ——— Ce que reçoivent les écrans ———

export type DefiDTO = Pick<Regle, "id" | "nom" | "court" | "jeu" | "lien" | "but" | "unite" | "xp"> & { n: number; fait: boolean };
/** Un gain que la personne n'a pas encore vu. */
export type GainDTO = { cle: string; nom: string; xp: number; minax: number; titre: string | null };
export type ProgressionDTO = { niveau: number; xp: number; palier: number; minax: number; titre: string; cadeau: Cadeau };
/** `le` : l'heure de la lecture (ms). L'écran garde toujours la plus récente. */
export type CommandeDTO = {
  le: number;
  defis: DefiDTO[];
  faits: number;
  finie: boolean;
  progression: ProgressionDTO;
  /** Les objets du Bazar achetés, et ceux que l'on porte (src/lib/bazar.ts). */
  possedes: string[];
  tenue: Tenue;
  gains: GainDTO[];
};

export function progressionDe(xp: number, minax: number): ProgressionDTO {
  const n = niveauDe(xp);
  return { ...n, minax, titre: titreDe(n.niveau), cadeau: cadeauDe(n.niveau + 1) };
}

/** Les défis d'un jour et où l'on en est. */
export function etatDesDefis(jour: string, journee: Journee): DefiDTO[] {
  return defisDuJour(jour).map(({ compter, ...d }) => {
    const n = Math.min(d.but, compter(journee));
    return { ...d, n, fait: n >= d.but };
  });
}

// ——— Exploits ———

/** Des records de longue haleine : ils ne donnent rien au Bazar et ne s'achètent pas. */
const EXPLOITS = [
  { id: "buts", nom: "Ballon d’or", jeu: "La lucarne", but: 100, unite: "buts" },
  { id: "contrats", nom: "Le grand patron", jeu: "Le contrat", but: 10, unite: "contrats" },
  { id: "etage", nom: "Tout en haut", jeu: "Dernier étage", but: 15, unite: "étages" },
] as const;
export type ExploitDTO = (typeof EXPLOITS)[number] & { n: number };
export const etatDesExploits = (n: Record<ExploitDTO["id"], number>): ExploitDTO[] => EXPLOITS.map((e) => ({ ...e, n: Math.min(e.but, Math.max(0, n[e.id])) }));

/** Les niveaux à montrer : celui où l'on est, les trois suivants, puis le prochain titre (ou le niveau d'après). */
export function chemin(niveau: number): Cadeau[] {
  const titre = TITRES.find(([n]) => n > niveau + 3)?.[0];
  return [niveau, niveau + 1, niveau + 2, niveau + 3, titre ?? niveau + 4].map((n) => (n === 1 ? { niveau: 1, minax: MINAX_BIENVENUE, titre: null } : cadeauDe(n)));
}

// ——— Sans compte ———

/** Ce qu'un visiteur peut mettre de côté avant de créer son compte : deux journées pleines, sur le dernier mois. */
export const PLAFOND_VISITEUR = 200;
export const JOURS_VISITEUR = 30;

/** La commande du jour de qui joue sans compte, et l'XP qui l'attend s'il en crée un. */
export type VisiteurDTO = { le: number; defis: DefiDTO[]; aGarder: number };

/** Les défis qu'un visiteur a faits, du plus récent au plus ancien, dans la limite du plafond. */
export function gainsVisiteur(parties: readonly (PartieDuJour & { jour: string })[]): { cle: string; xp: number }[] {
  const jours = [...new Set(parties.map((p) => p.jour))].sort().reverse();
  const faits = jours.flatMap((jour) =>
    etatDesDefis(jour, { parties: parties.filter((p) => p.jour === jour), tierlists: 0 })
      .filter((d) => d.fait)
      .map((d) => ({ cle: `defi:${jour}:${d.id}`, xp: d.xp })),
  );
  let reste = PLAFOND_VISITEUR;
  return faits.filter((g) => g.xp <= reste && ((reste -= g.xp), true));
}

/** Le défi mis en avant pour un visiteur : celui qui rapporte le plus, parmi ceux qui se font sans compte. */
export const defiVisiteur = (v: VisiteurDTO) => v.defis.filter((d) => !d.fait && d.jeu !== "tierlist").at(-1) ?? null;

/** Le prochain défi à faire ; aucun quand la commande est finie. */
export const prochain = (c: CommandeDTO) => c.defis.find((d) => !d.fait) ?? null;

/** L'étiquette des affiches de jeux : « Défi · 2/3 buts » (sans l'unité quand le nombre est grand : l'affiche est petite), ou « Défi du jour » quand une partie suffit. */
export function etiquettes(c: Pick<CommandeDTO, "defis"> | null): Record<string, string> {
  const reste = (c?.defis ?? []).filter((d) => d.jeu && !d.fait);
  return Object.fromEntries(reste.map((d) => [d.jeu, d.but > 1 ? `Défi · ${d.n}/${d.but}${d.but < 10 ? ` ${d.unite}` : ""}` : "Défi du jour"]));
}

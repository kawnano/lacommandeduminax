/** Ce qu'est un épisode, les trois épisodes livrés, des répliques de démarrage, et l'épisode en texte (copier, ouvrir). */
import type { NomExpression } from "@/lib/expressions";
import { SURNOMS } from "@/lib/bande";

export const SERIE = "On avait dit 20 h";
export type Decor = "salon" | "kebab" | "voisin";
export const DECORS: Record<Decor, string> = { salon: "Le salon", kebab: "Le kebab", voisin: "Chez le voisin" };
export type Public = "rires" | "applaudissements" | "oooh" | "silence";
export const PUBLICS: Record<Public, string> = { rires: "rires", applaudissements: "applaudissements", oooh: "oooh", silence: "silence gênant" };
/** Les façons de jouer une réplique : le visage, et le mot qui l'écrit dans le script. */
export const JEUX = {
  sourire: { nom: "ravi", visage: "sourire" },
  blase: { nom: "blasé", visage: "blase" },
  rire: { nom: "hilare", visage: "rire" },
  malicieux: { nom: "malin", visage: "malicieux" },
  gene: { nom: "gêné", visage: "gene" },
  choque: { nom: "choqué", visage: "choque" },
  colere: { nom: "furieux", visage: "colere" },
  larmes: { nom: "en larmes", visage: "larmes" },
} as const satisfies Record<string, { nom: string; visage: NomExpression }>;
export type Jeu = keyof typeof JEUX;
export type Case = { qui: string; texte: string; jeu: Jeu; public?: Public };
export type Episode = { titre: string; decor: Decor; cases: Case[]; prochainement?: string; roles?: Record<string, string> };

export const COMEDIENS = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee"] as const;
/** Les espaces qui ne se coupent pas : un point d'interrogation ne va jamais seul à la ligne. */
export const insecable = (t: string) => t.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
export const nomDe = (qui: string) => SURNOMS[qui] ?? qui;
export const MAX_CASES = 10;
export const MAX_TEXTE = 60;
export const MAX_TITRE = 28;

export const EPISODES: readonly Episode[] = [
  {
    titre: "J'arrive",
    decor: "salon",
    cases: [
      { qui: "nain", texte: "L'Ours a dit « j'arrive ».", jeu: "blase" },
      { qui: "coureur", texte: "Super ! Quand ?", jeu: "sourire" },
      { qui: "nain", texte: "En mars.", jeu: "blase", public: "rires" },
      { qui: "parrain", texte: "Il est parti, ou il a dit qu'il était parti ?", jeu: "malicieux" },
      { qui: "nain", texte: "Il a dit « je suis en bas ».", jeu: "blase" },
      { qui: "parrain", texte: "En bas de chez lui.", jeu: "blase", public: "rires" },
      { qui: "ours", texte: "Vous m'attendiez ?", jeu: "sourire", public: "applaudissements" },
      { qui: "parrain", texte: "Non.", jeu: "blase", public: "silence" },
      { qui: "ours", texte: "Y avait des bouchons.", jeu: "gene" },
      { qui: "nain", texte: "Tu habites au-dessus.", jeu: "blase", public: "rires" },
    ],
    prochainement: "L'Ours descend un étage. En taxi.",
    roles: { nain: "lui-même", coureur: "l'optimiste", parrain: "déçu d'avance", ours: "en retard" },
  },
  {
    titre: "Le partage de l'addition",
    decor: "kebab",
    cases: [
      { qui: "chat", texte: "64 euros. On divise en quatre.", jeu: "sourire" },
      { qui: "gobelin", texte: "En quatre ? J'ai pris une eau !", jeu: "choque" },
      { qui: "gorille", texte: "Tu as fini mes frites.", jeu: "blase", public: "rires" },
      { qui: "gobelin", texte: "J'ai goûté tes frites.", jeu: "colere" },
      { qui: "gorille", texte: "Avec les deux mains.", jeu: "blase", public: "rires" },
      { qui: "chat", texte: "Et les trois baklavas, c'est qui ?", jeu: "malicieux", public: "silence" },
      { qui: "gorille", texte: "C'était pour la table.", jeu: "gene" },
      { qui: "durag", texte: "Rangez tout. C'est réglé.", jeu: "sourire", public: "applaudissements" },
      { qui: "chat", texte: "Tu as payé pour tout le monde ?", jeu: "choque" },
      { qui: "durag", texte: "Le Roi gobelin, oui. J'ai sa carte.", jeu: "malicieux", public: "rires" },
    ],
    prochainement: "Le Roi gobelin change de code. C'est 0000.",
    roles: { chat: "la calculatrice", gobelin: "une eau", gorille: "trois baklavas", durag: "généreux" },
  },
  {
    titre: "Le vocal de sept minutes",
    decor: "voisin",
    cases: [
      { qui: "randonneur", texte: "J'ai reçu un vocal. Sept minutes.", jeu: "gene", public: "oooh" },
      { qui: "gorille", texte: "Il commence comment ?", jeu: "choque" },
      { qui: "randonneur", texte: "Par « alors attends ».", jeu: "blase", public: "rires" },
      { qui: "gorille", texte: "L'IA, résume.", jeu: "blase" },
      { qui: "fee", texte: "Six minutes de vent. Une de mastication.", jeu: "blase", public: "rires" },
      { qui: "randonneur", texte: "Et à la fin, il dit quoi ?", jeu: "gene" },
      { qui: "fee", texte: "« Bref, je t'expliquerai. »", jeu: "blase", public: "rires" },
      { qui: "parrain", texte: "Vous avez écouté mon vocal ?", jeu: "sourire", public: "applaudissements" },
      { qui: "randonneur", texte: "Oui. Très clair.", jeu: "gene", public: "silence" },
      { qui: "parrain", texte: "Parfait. J'en ai fait un deuxième.", jeu: "sourire", public: "rires" },
    ],
    prochainement: "Le vocal de sept minutes, version longue.",
    roles: { randonneur: "pris au piège", gorille: "sans écouteurs", fee: "épuisée", parrain: "bref" },
  },
];

/** L'épisode qu'on trouve sur la table du scénariste : il se joue tel quel, et tout se remplace. */
export const brouillon = (): Episode => ({
  titre: "Hier soir",
  decor: "salon",
  cases: [
    { qui: "nain", texte: "Bon. Hier soir. On en parle ?", jeu: "malicieux" },
    { qui: "chat", texte: "Il s'est rien passé, hier soir.", jeu: "gene", public: "silence" },
    { qui: "nain", texte: "J'ai des photos.", jeu: "sourire", public: "oooh" },
    { qui: "gobelin", texte: "Qui a des photos ?", jeu: "choque", public: "rires" },
  ],
});

type Amorce = Omit<Case, "qui">;
const DEBUTS: readonly Amorce[] = [
  { texte: "Il s'est passé un truc hier soir.", jeu: "malicieux" },
  { texte: "Personne ne sort. J'ai compté les parts.", jeu: "colere" },
  { texte: "On avait dit 20 h.", jeu: "blase", public: "rires" },
  { texte: "J'ai une bonne nouvelle. Et des captures.", jeu: "sourire", public: "oooh" },
  { texte: "Qui a lu et n'a pas répondu ?", jeu: "colere", public: "silence" },
  { texte: "Avant de crier, écoutez-moi.", jeu: "gene" },
];
const MILIEUX: readonly Amorce[] = [
  { texte: "Je l'ai dit à une seule personne.", jeu: "gene", public: "oooh" },
  { texte: "Répète ça devant tout le monde.", jeu: "colere", public: "oooh" },
  { texte: "J'étais là. Enfin, presque.", jeu: "malicieux" },
  { texte: "C'est pas moi, c'est mon réveil.", jeu: "gene", public: "rires" },
  { texte: "J'ai perdu, mais avec panache.", jeu: "sourire", public: "rires" },
  { texte: "Techniquement, c'était déjà cassé.", jeu: "malicieux", public: "rires" },
  { texte: "Je rembourse vendredi.", jeu: "sourire", public: "rires" },
  { texte: "Quel vendredi ?", jeu: "blase", public: "rires" },
  { texte: "Tu avais promis de ne rien dire !", jeu: "choque", public: "oooh" },
  { texte: "On m'a volé ma victoire.", jeu: "larmes", public: "rires" },
  { texte: "J'ai une théorie. Elle est longue.", jeu: "sourire", public: "silence" },
  { texte: "Montre l'heure du message.", jeu: "malicieux", public: "oooh" },
  { texte: "J'avais plus de batterie. Ni d'excuse.", jeu: "gene", public: "rires" },
  { texte: "Vous avez commencé sans moi ?", jeu: "larmes" },
];
const CHUTES: readonly Amorce[] = [
  { texte: "Du coup, on remet ça ce soir ?", jeu: "sourire", public: "rires" },
  { texte: "C'était un vocal. Tout le monde a écouté.", jeu: "choque", public: "rires" },
  { texte: "Et c'est là que mon chef est arrivé.", jeu: "blase", public: "oooh" },
  { texte: "On n'en reparlera jamais. Jusqu'à demain.", jeu: "malicieux", public: "applaudissements" },
  { texte: "J'ai gardé le ticket de caisse.", jeu: "malicieux", public: "rires" },
  { texte: "Bon. Qui conduit ?", jeu: "blase", public: "silence" },
];
/** Une idée pour la case `i` sur `n`, jamais une réplique déjà dans l'épisode. */
export function auHasard(i: number, n: number, deja: readonly string[]): Amorce {
  const pool = (i === 0 ? DEBUTS : i === n - 1 && n > 2 ? CHUTES : MILIEUX).filter((a) => !deja.includes(a.texte));
  const liste = pool.length ? pool : MILIEUX;
  return liste[Math.floor(Math.random() * liste.length)];
}
const SUITES = [
  "les mêmes, en pire.",
  "quelqu'un retrouve le ticket.",
  "tout est nié. Même les photos.",
  "la vérité sort. Sans ses clés.",
  "on refait la soirée, au ralenti.",
];
export const suiteDe = (e: Episode) => e.prochainement ?? SUITES[(e.titre.length + e.cases.length * 3) % SUITES.length].replace(/^./, (c) => c.toUpperCase());

/** Le rôle de chacun au générique, déduit de ce qu'il a fait pendant l'épisode. */
export function rolesDe(e: Episode, retardataires: readonly string[], partis: readonly string[]): [string, string][] {
  const cast = [...new Set(e.cases.map((c) => c.qui))];
  const nb = (qui: string) => e.cases.filter((c) => c.qui === qui).length;
  const bavard = [...cast].sort((a, b) => nb(b) - nb(a))[0];
  const pris = new Set<string>();
  return cast.map((qui, i) => {
    const siens = e.cases.filter((c) => c.qui === qui);
    const idees = [
      e.roles?.[qui],
      partis.includes(qui) && "la porte",
      retardataires.includes(qui) && "en retard",
      siens.some((c) => c.public === "silence") && "le malaise",
      siens.some((c) => c.jeu === "larmes") && "inconsolable",
      siens.some((c) => c.jeu === "colere") && "à ne pas rappeler",
      qui === bavard && nb(qui) > 2 && "n'en a pas trop dit",
      siens.some((c) => c.public === "oooh") && "la balance",
      siens.some((c) => c.jeu === "malicieux") && "forcément au courant",
      siens.some((c) => c.jeu === "gene") && "innocent, dit-il",
      i === 0 && "lui-même",
      nb(qui) === 1 && "une réplique, un cachet",
      "lui-même, hélas",
      "le témoin",
      "la victime",
      "le décor",
      "un ami de la famille",
      "la doublure",
      "les frites",
    ];
    const role = idees.find((r): r is string => !!r && !pris.has(r)) ?? "lui-même";
    pris.add(role);
    return [qui, qui === "fee" ? role.replace("lui-même", "elle-même").replace("dit-il", "dit-elle").replace("innocent,", "innocente,") : role];
  });
}

/** L'épisode en texte : il se lit dans une conversation, et se recolle dans la page. */
export function enTexte(e: Episode): string {
  const lignes = e.cases.filter((c) => c.texte.trim()).map((c) => `${nomDe(c.qui)} (${JEUX[c.jeu].nom}) : ${c.texte.trim()}${c.public ? ` [${PUBLICS[c.public]}]` : ""}`);
  return [`${SERIE.toUpperCase()} · ${e.titre.trim() || "Sans titre"}`, `Décor : ${DECORS[e.decor].toLowerCase()}`, "", ...lignes].join("\n");
}
const cle = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const trouver = <K extends string>(table: Record<K, string>, t: string) => (Object.keys(table) as K[]).find((k) => cle(table[k]) === cle(t));
/** Relit un épisode collé ; null si ce n'en est pas un. Les espaces et guillemets changés par une messagerie ne gênent pas. */
export function lireTexte(t: string): Episode | null {
  const e: Episode = { titre: "", decor: "salon", cases: [] };
  const noms = Object.fromEntries(COMEDIENS.map((q) => [q, nomDe(q)])) as Record<string, string>;
  const mots = Object.fromEntries(Object.entries(JEUX).map(([k, j]) => [k, j.nom])) as Record<Jeu, string>;
  for (const brute of t.replace(/[\u00a0\u202f]/g, " ").split(/\r?\n/)) {
    const ligne = brute.trim();
    const titre = /^ON AVAIT DIT 20 H\s*·\s*(.+)$/i.exec(ligne);
    if (titre) e.titre = titre[1].slice(0, MAX_TITRE);
    const decor = /^Décor\s*:\s*(.+)$/i.exec(ligne);
    if (decor) e.decor = trouver(DECORS, decor[1]) ?? "salon";
    const r = /^(.+?)\s*\(([^)]+)\)\s*:\s*(.+?)(?:\s*\[([^\]]+)\])?$/.exec(ligne);
    const qui = r && trouver(noms, r[1]);
    if (r && qui && e.cases.length < MAX_CASES) e.cases.push({ qui, texte: r[3].slice(0, MAX_TEXTE), jeu: trouver(mots, r[2]) ?? "sourire", public: r[4] ? trouver(PUBLICS, r[4]) : undefined });
  }
  return e.cases.length ? { ...e, titre: e.titre || "Sans titre" } : null;
}

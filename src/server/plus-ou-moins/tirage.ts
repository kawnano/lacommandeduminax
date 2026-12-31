import { mesure, poidsDe, REGLES, type CarteDTO, type IdMesure, type IdSujet, type Poids, type TourDTO } from "@/lib/plus-ou-moins";
import type { IdPaquet } from "./contenu";

/**
 * Tirer les questions et les cartes. Règles pures : l'état d'une partie entre, le tour suivant sort.
 */

export type Carte = CarteDTO & { valeurs: Partial<Record<IdMesure, number>> };
/** Des cartes qui se comparent entre elles, de la plus connue à la moins connue quand on le sait. */
export type Paquet = { mesures: readonly IdMesure[]; cartes: readonly Carte[] };
export type Paquets = Record<IdPaquet, Paquet>;

const THEMES = {
  football: ["joueurs", "mercato"],
  cinema: ["films", "acteurs"],
  series: ["series", "animes"],
  musique: ["titres", "artistes", "albums"],
  geographie: ["pays", "villes", "monuments"],
  jeux: ["jeux"],
  nature: ["animaux", "dinosaures", "chiens", "sommets", "fleuves", "eaux", "iles", "espace"],
  quotidien: ["voitures", "marques", "table"],
} as const satisfies Record<Exclude<IdSujet, "tout">, readonly IdPaquet[]>;
const themeDe = (p: IdPaquet) => Object.entries(THEMES).find(([, l]) => (l as readonly IdPaquet[]).includes(p))![0];
const TOUS: readonly IdPaquet[] = Object.values(THEMES).flat();

export type Tirage = {
  paquets: Paquets;
  sujet: IdSujet;
  bonnes: number;
  paquet: IdPaquet;
  /** Réponses données depuis qu'on est dans ce paquet. */
  depuis: number;
  mesure: IdMesure;
  a: Carte;
  b: Carte;
  /** Les dernières questions posées dans ce paquet. */
  posees: IdMesure[];
  /** Les cartes sorties, dans l'ordre, celles des parties d'avant comprises. */
  vues: string[];
};

type Alea = () => number;
const hasard = <T>(l: readonly T[], alea: Alea): T => l[Math.min(l.length - 1, Math.floor(alea() * l.length))];

/** En dessous, une question tourne en rond : on ne la pose pas. */
const CARTES_MIN = 8;
/** Les plus connues d'abord : le cercle s'élargit à mesure qu'on tient. */
const CERCLE_DEPART = 60;
export const cercle = (total: number, bonnes: number) => Math.max(CERCLE_DEPART, Math.ceil(total * Math.min(1, 0.25 + bonnes * 0.05)));

type Contexte = Pick<Tirage, "paquets" | "bonnes" | "vues"> & { paquet: IdPaquet };

const IDS = new WeakMap<Paquet, ReadonlySet<string>>();
function idsDe(p: Paquet): ReadonlySet<string> {
  const connus = IDS.get(p) ?? new Set(p.cartes.map((c) => c.id));
  IDS.set(p, connus);
  return connus;
}
/** Les cartes du paquet sorties depuis peu : la moitié du paquet au plus, pour qu'il en reste toujours à tirer. */
function sorties(t: Contexte): ReadonlySet<string> {
  const ids = idsDe(t.paquets[t.paquet]);
  return new Set([...new Set(t.vues.toReversed())].filter((id) => ids.has(id)).slice(0, Math.floor(ids.size / 2)));
}

/** Les cartes de la plus connue à la moins connue, jusqu'à en avoir assez qui ne soient pas sorties depuis peu. */
function enJeu(t: Contexte): readonly Carte[] {
  const { cartes } = t.paquets[t.paquet];
  const recentes = sorties(t);
  let reste = cercle(cartes.length, t.bonnes);
  const fin = cartes.findIndex((c) => !recentes.has(c.id) && --reste === 0);
  return fin < 0 ? cartes : cartes.slice(0, fin + 1);
}
const connues = (t: Contexte, m: IdMesure) => enJeu(t).filter((c) => c.valeurs[m] !== undefined);
export const ecartDe = (m: IdMesure, a: Carte, b: Carte) => mesure(m).ecart(a.valeurs[m]!, b.valeurs[m]!);

/** Une autre question que les deux dernières quand c'est possible, à laquelle la carte de gauche (s'il y en a une) sait répondre. */
function autreMesure(t: Contexte, posees: readonly IdMesure[], a: Carte | null, alea: Alea): IdMesure {
  const possibles = t.paquets[t.paquet].mesures.filter((m) => (!a || a.valeurs[m] !== undefined) && connues(t, m).length >= CARTES_MIN);
  for (const n of [2, 1]) {
    const neuves = possibles.filter((m) => !posees.slice(-n).includes(m));
    if (neuves.length) return hasard(neuves, alea);
  }
  return hasard(possibles, alea);
}

/** Une première carte pas sortie depuis peu, ni tout en haut ni tout en bas : la suite peut partir des deux côtés. */
function premiere(t: Contexte, m: IdMesure, alea: Alea): Carte {
  const toutes = connues(t, m);
  const recentes = sorties(t);
  const neuves = toutes.filter((c) => !recentes.has(c.id));
  const l = (neuves.length >= CARTES_MIN / 2 ? neuves : toutes).toSorted((x, y) => x.valeurs[m]! - y.valeurs[m]!);
  const q = Math.floor(l.length / 4);
  return hasard(l.slice(q, l.length - q), alea);
}

/** La carte à comparer : pas sortie depuis peu, à l'écart visé, une fois sur deux au-dessus. */
function seconde(t: Contexte, m: IdMesure, a: Carte, alea: Alea): Carte | null {
  const but = Math.max(REGLES.ecartMin, REGLES.ecartDebut - REGLES.ecartPas * t.bonnes);
  const toutes = connues(t, m).filter((c) => c.id !== a.id && ecartDe(m, a, c) >= REGLES.ecartMin);
  const recentes = sorties(t);
  const neuves = toutes.filter((c) => !recentes.has(c.id));
  // Trop peu de neuves : les autres reviennent, sauf celles qu'on vient tout juste de voir.
  const justeAvant = t.vues.slice(-4);
  const reprises = toutes.filter((c) => !justeAvant.includes(c.id));
  let l = [neuves, reprises, toutes].find((x) => x.length >= 2) ?? toutes;
  if (!l.length) return null;
  // Autant de « plus » que de « moins » : sinon une carte extrême donne la réponse.
  const plus = alea() < 0.5;
  const cote = l.filter((c) => c.valeurs[m]! > a.valeurs[m]! === plus);
  if (cote.length) l = cote;
  const loin = (c: Carte) => Math.abs(Math.log(ecartDe(m, a, c) / but));
  // Parmi les plus proches de l'écart visé ; un paquet bien rempli laisse plus de choix.
  return hasard(l.toSorted((x, y) => loin(x) - loin(y)).slice(0, Math.max(3, Math.round(l.length / 12))), alea);
}

/** Les paquets d'un sujet, sans ceux que la réserve n'a pas encore remplis. */
export const jouables = (paquets: Paquets, sujet: IdSujet): readonly IdPaquet[] => (sujet === "tout" ? TOUS : THEMES[sujet]).filter((p) => paquets[p].cartes.length >= CARTES_MIN);

/** Un paquet compte selon ce qu'il a à montrer : seize cartes et une question ne sortent pas aussi souvent que des centaines de films. */
const RICHESSE_MAX = 20;
const richesse = ({ cartes, mesures }: Paquet) => Math.min(RICHESSE_MAX, Math.sqrt(cartes.length * mesures.length));
function choisirPaquet(paquets: Paquets, sujet: IdSujet, avant: IdPaquet | null, alea: Alea): IdPaquet {
  const tous = jouables(paquets, sujet);
  const autres = tous.length > 1 ? tous.filter((p) => p !== avant) : tous;
  // En classique, chaque thème a la même chance : la nature et ses huit paquets ne prennent pas toute la place.
  const theme = (p: IdPaquet) => tous.filter((q) => themeDe(q) === themeDe(p)).reduce((n, q) => n + richesse(paquets[q]), 0);
  const poids = (p: IdPaquet) => richesse(paquets[p]) / (sujet === "tout" ? theme(p) : 1);
  let reste = alea() * autres.reduce((n, p) => n + poids(p), 0);
  return autres.find((p) => (reste -= poids(p)) < 0) ?? autres[autres.length - 1];
}

function nouveauPaquet(t: Omit<Contexte, "paquet">, sujet: IdSujet, avant: IdPaquet | null, alea: Alea): Pick<Tirage, "paquet" | "depuis" | "mesure" | "posees" | "a" | "b"> {
  const paquet = choisirPaquet(t.paquets, sujet, avant, alea);
  const c = { ...t, paquet };
  const m = autreMesure(c, [], null, alea);
  const a = premiere(c, m, alea);
  const b = seconde(c, m, a, alea);
  if (!b) throw new Error(`Plus ou moins : pas assez de cartes dans « ${paquet} »`);
  return { paquet, depuis: 0, mesure: m, posees: [m], a, b };
}

/** `dejaVues` : les cartes des parties d'avant, de la plus ancienne à la plus récente ; elles attendent leur tour. */
export function commencer(paquets: Paquets, sujet: IdSujet, alea: Alea = Math.random, dejaVues: readonly string[] = []): Tirage {
  const t = { paquets, bonnes: 0, vues: [...dejaVues] };
  const n = nouveauPaquet(t, sujet, null, alea);
  return { ...t, sujet, ...n, vues: [...dejaVues, n.a.id, n.b.id] };
}

/** Après une bonne réponse : la carte de droite passe à gauche avec une nouvelle question, ou l'on change de paquet. */
export function avancer(t: Tirage, alea: Alea = Math.random): Tirage {
  const c = { ...t, bonnes: t.bonnes + 1 };
  const depuis = t.depuis + 1;
  const plusieurs = jouables(t.paquets, t.sujet).length > 1;
  // Un paquet qui n'a qu'une question laisse la place plus vite.
  const seule = t.paquets[t.paquet].mesures.length === 1;
  if (!plusieurs || depuis < (seule ? 2 : REGLES.parPaquet)) {
    const m = autreMesure(c, t.posees, t.b, alea);
    // La carte ne sait répondre qu'à la question qu'on vient de poser : on change de paquet plutôt que de la reposer.
    const redite = plusieurs && !seule && m === t.mesure;
    const b = m && !redite && seconde(c, m, t.b, alea);
    if (b) return { ...c, depuis, mesure: m, posees: [...t.posees, m].slice(-2), a: t.b, b, vues: [...t.vues, b.id] };
  }
  const n = nouveauPaquet(c, t.sujet, t.paquet, alea);
  return { ...c, ...n, vues: [...t.vues, n.a.id, n.b.id] };
}

export const poidsDuTour = (t: Tirage): Poids => poidsDe(ecartDe(t.mesure, t.a, t.b));
export const reponseJuste = (t: Tirage): "plus" | "moins" => (t.b.valeurs[t.mesure]! > t.a.valeurs[t.mesure]! ? "plus" : "moins");

const sansValeurs = ({ id, nom, sous, image, dessin }: Carte): CarteDTO => ({ id, nom, sous, image, dessin });
/** Ce que la page a le droit de voir : jamais la valeur de la seconde carte. */
export const tourDTO = (t: Tirage): TourDTO => ({ n: t.bonnes, mesure: t.mesure, a: sansValeurs(t.a), valeur: t.a.valeurs[t.mesure]!, b: sansValeurs(t.b), poids: poidsDuTour(t) });

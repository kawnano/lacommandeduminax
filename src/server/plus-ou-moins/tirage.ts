import { mesure, poidsDe, REGLES, type CarteDTO, type IdMesure, type IdSujet, type Poids, type TourDTO } from "@/lib/plus-ou-moins";
import type { IdPaquet } from "./contenu";

/**
 * Tirer les questions et les cartes. Règles pures : l'état d'une partie entre, le tour suivant sort.
 */

export type Carte = CarteDTO & { valeurs: Partial<Record<IdMesure, number>> };
/** Des cartes qui se comparent entre elles, de la plus connue à la moins connue quand on le sait. */
export type Paquet = { mesures: readonly IdMesure[]; cartes: readonly Carte[] };
export type Paquets = Record<IdPaquet, Paquet>;

const PAQUETS_DU_SUJET: Record<IdSujet, readonly IdPaquet[]> = {
  tout: ["mercato", "pays", "monuments", "films", "series", "artistes", "titres"],
  mercato: ["mercato"],
  pays: ["pays"],
  monuments: ["monuments"],
  films: ["films"],
  series: ["series"],
  musique: ["titres", "artistes"],
};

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
  /** Les cartes sorties, dans l'ordre. */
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
const enJeu = (t: Contexte) => {
  const { cartes } = t.paquets[t.paquet];
  return cartes.slice(0, cercle(cartes.length, t.bonnes));
};
const connues = (t: Contexte, m: IdMesure) => enJeu(t).filter((c) => c.valeurs[m] !== undefined);
export const ecartDe = (m: IdMesure, a: Carte, b: Carte) => mesure(m).ecart(a.valeurs[m]!, b.valeurs[m]!);

/** Une autre question que la précédente, à laquelle la carte de gauche (s'il y en a une) sait répondre. */
function autreMesure(t: Contexte, avant: IdMesure | null, a: Carte | null, alea: Alea): IdMesure {
  const possibles = t.paquets[t.paquet].mesures.filter((m) => (!a || a.valeurs[m] !== undefined) && connues(t, m).length >= CARTES_MIN);
  const neuves = possibles.filter((m) => m !== avant);
  return hasard(neuves.length ? neuves : possibles, alea);
}

/** Une première carte ni tout en haut ni tout en bas : la suite peut partir des deux côtés. */
function premiere(t: Contexte, m: IdMesure, alea: Alea): Carte {
  const l = connues(t, m).sort((x, y) => x.valeurs[m]! - y.valeurs[m]!);
  const q = Math.floor(l.length / 4);
  const milieu = l.slice(q, l.length - q);
  const neuves = milieu.filter((c) => !t.vues.includes(c.id));
  return hasard(neuves.length ? neuves : milieu, alea);
}

/** La carte à comparer : à l'écart visé, une fois sur deux au-dessus, et la moins vue possible. */
function seconde(t: Contexte, m: IdMesure, a: Carte, alea: Alea): Carte | null {
  const but = Math.max(REGLES.ecartMin, REGLES.ecartDebut - REGLES.ecartPas * t.bonnes);
  const toutes = connues(t, m);
  const libres = (n: number) => {
    const recentes = new Set(n > 0 ? t.vues.slice(-n) : []);
    return toutes.filter((c) => c.id !== a.id && !recentes.has(c.id) && ecartDe(m, a, c) >= REGLES.ecartMin);
  };
  let n = Math.min(toutes.length - 3, 60);
  let l = libres(n);
  while (l.length < 2 && n > 0) l = libres(--n);
  if (!l.length) return null;
  // Autant de « plus » que de « moins » : sinon une carte extrême donne la réponse.
  const plus = alea() < 0.5;
  const cote = l.filter((c) => c.valeurs[m]! > a.valeurs[m]! === plus);
  if (cote.length) l = cote;
  const loin = (c: Carte) => Math.abs(Math.log(ecartDe(m, a, c) / but));
  // Parmi les plus proches de l'écart visé ; un paquet bien rempli laisse plus de choix.
  return hasard(l.sort((x, y) => loin(x) - loin(y)).slice(0, Math.max(3, Math.round(l.length / 12))), alea);
}

function nouveauPaquet(t: Omit<Contexte, "paquet">, sujet: IdSujet, avant: IdPaquet | null, alea: Alea): Pick<Tirage, "paquet" | "depuis" | "mesure" | "a" | "b"> {
  const tous = PAQUETS_DU_SUJET[sujet];
  const autres = tous.filter((p) => p !== avant);
  const paquet = hasard(autres.length ? autres : tous, alea);
  const c = { ...t, paquet };
  const m = autreMesure(c, null, null, alea);
  const a = premiere(c, m, alea);
  const b = seconde(c, m, a, alea);
  if (!b) throw new Error(`Plus ou moins : pas assez de cartes dans « ${paquet} »`);
  return { paquet, depuis: 0, mesure: m, a, b };
}

export function commencer(paquets: Paquets, sujet: IdSujet, alea: Alea = Math.random): Tirage {
  const t = { paquets, bonnes: 0, vues: [] };
  const n = nouveauPaquet(t, sujet, null, alea);
  return { ...t, sujet, ...n, vues: [n.a.id, n.b.id] };
}

/** Après une bonne réponse : la carte de droite passe à gauche avec une nouvelle question, ou l'on change de paquet. */
export function avancer(t: Tirage, alea: Alea = Math.random): Tirage {
  const c = { ...t, bonnes: t.bonnes + 1 };
  const depuis = t.depuis + 1;
  const plusieurs = PAQUETS_DU_SUJET[t.sujet].length > 1;
  // Un paquet qui n'a qu'une question laisse la place plus vite.
  const limite = t.paquets[t.paquet].mesures.length > 1 ? REGLES.parPaquet : 2;
  if (!plusieurs || depuis < limite) {
    const m = autreMesure(c, t.mesure, t.b, alea);
    const b = m && seconde(c, m, t.b, alea);
    if (b) return { ...c, depuis, mesure: m, a: t.b, b, vues: [...t.vues, b.id] };
  }
  const n = nouveauPaquet(c, t.sujet, t.paquet, alea);
  return { ...c, ...n, vues: [...t.vues, n.a.id, n.b.id] };
}

export const poidsDuTour = (t: Tirage): Poids => poidsDe(ecartDe(t.mesure, t.a, t.b));
export const reponseJuste = (t: Tirage): "plus" | "moins" => (t.b.valeurs[t.mesure]! > t.a.valeurs[t.mesure]! ? "plus" : "moins");

const sansValeurs = ({ id, nom, sous, image, dessin }: Carte): CarteDTO => ({ id, nom, sous, image, dessin });
/** Ce que la page a le droit de voir : jamais la valeur de la seconde carte. */
export const tourDTO = (t: Tirage): TourDTO => ({ n: t.bonnes, mesure: t.mesure, a: sansValeurs(t.a), valeur: t.a.valeurs[t.mesure]!, b: sansValeurs(t.b), poids: poidsDuTour(t) });

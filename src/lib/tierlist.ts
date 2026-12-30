/**
 * Tierlist : contrat entre le serveur et les écrans, et calculs purs (comparaison, codage d'un classement).
 * Brief : docs/briefs/tierlist.md. Maquette : docs/design/tierlists/.
 */
import bande from "../components/site/bande.json";
import { lireRapide } from "./figurine-rapide";
import { A_CHOISIR, FIGURINE_BASE, imageBande, lirePerso, portraitFigurine } from "./figurines";

/** `personne` : quelqu'un qui n'est pas membre, avec une figurine choisie et un nom écrit par l'auteur (le PO, 22/12). */
export type GenreCarte = "bande" | "oeuvre" | "mot" | "personne";

export type CarteDTO = {
  id: string;
  genre: GenreCarte;
  titre: string;
  sousTitre: string | null;
  /** bande et personne : id de la figurine. */
  figurine: string | null;
  /** oeuvre : l'image, toujours servie par notre serveur. */
  image: string | null;
  /** mot : la teinte (0 à 5), choisie par son ordre. */
  teinte: number;
};

export type PersonneDTO = { id: string; nom: string; figurine: string | null };

export type TierlistDTO = {
  id: string;
  titre: string;
  lignes: string[];
  auteur: PersonneDTO | null;
  creeLe: string;
  cartes: CarteDTO[];
  /** Combien de comptes l'ont classée. */
  nbClassements: number;
};

/** Une tierlist dans la liste : ses six premières cartes en aperçu. */
export type ResumeTierlistDTO = Omit<TierlistDTO, "cartes" | "lignes"> & { apercu: CarteDTO[]; famille: Famille; nbCartes: number; deMoi: boolean };

/** Id de carte → index de la ligne (0 = la meilleure). Une carte absente a été passée. */
export type Places = Record<string, number>;

export type ClassementDTO = { personne: PersonneDTO; places: Places; aveugle: boolean };

/** Les réactions de Recos, sans le marque-page (le PO, 26/12). */
export const REACTIONS_TIERLIST = ["aime", "nul"] as const;
export type ReactionTierlist = (typeof REACTIONS_TIERLIST)[number];
export type MotTierlistDTO = { id: string; de: PersonneDTO; texte: string };
/** Ce qu'on a dit d'un classement : une réaction par personne, la dernière d'abord ; les mots, du plus ancien au plus récent. */
export type EchangeDTO = { reactions: { de: PersonneDTO; valeur: ReactionTierlist }[]; mots: MotTierlistDTO[] };

/** Ce que reçoit la page d'une tierlist. `autres` : seulement pour un compte connecté (comparer demande un compte). */
export type PageTierlistDTO = {
  tierlist: TierlistDTO;
  moi: PersonneDTO | null;
  /** L'admin ou l'auteur peut la retirer. */
  peutRetirer: boolean;
  /** L'admin ou l'auteur peut changer ses cartes. */
  peutModifier: boolean;
  /** Créée sans compte : l'appareil qui l'a créée peut la modifier (clé gardée dans le navigateur). */
  sansAuteur: boolean;
  /** Un salon Discord est branché, et ce compte peut y envoyer sa tierlist. */
  discord: boolean;
  monClassement: ClassementDTO | null;
  autres: ClassementDTO[];
  /** Le classement à montrer en ouvrant : celui d'un ami (le PO, 26/12 : on voit d'abord, on la fait ensuite). null : rien à voir, ou c'est la sienne. */
  dAbord: ClassementDTO | null;
  /** Réactions et mots de chaque classement, par `personne.id`. Vide sans compte. */
  echanges: Record<string, EchangeDTO>;
  /** L'admin efface les mots de tout le monde. */
  admin: boolean;
};

/** Ce que dit l'adresse : le classement partagé, par son compte (`de`) ou, sans compte, écrit dans le lien (`p`, voir `coder`). */
export type LienTierlist = { de?: string; p?: string };

/** L'adresse d'une tierlist, ouverte sur le classement de `moiId`, ou sur celui écrit dans `code` s'il n'est pas dans un compte. */
export const adresseTierlist = (id: string, moiId: string | null, code: string) => `/tierlist/${id}?${moiId ? `de=${moiId}` : `p=${code}`}`;

/** L'auteur d'un classement partagé sans compte : on ne sait pas qui c'est. */
export const AMI_INCONNU: PersonneDTO = { id: "lien", nom: "Un ami", figurine: null };

/**
 * Le classement qu'un compte voit en ouvrant une tierlist : celui du lien, sinon celui de son auteur, sinon le dernier fait
 * (`autres` va du plus ancien au plus récent). Sa propre tierlist s'ouvre sur son classement s'il l'a faite.
 */
export function aVoirDAbord(moiId: string, auteurId: string | null, aClasse: boolean, autres: ClassementDTO[], lien: LienTierlist, duLien: ClassementDTO | null): ClassementDTO | null {
  if (lien.de === moiId) return null;
  // Un classement vide (toutes les cartes passées) n'a rien à montrer.
  const remplis = autres.filter((a) => Object.keys(a.places).length);
  const partage = remplis.find((a) => a.personne.id === lien.de) ?? duLien;
  if (partage) return partage;
  if (auteurId === moiId && aClasse) return null;
  return remplis.find((a) => a.personne.id === auteurId) ?? remplis.at(-1) ?? null;
}

/** Ce qu'envoie l'écran « Créer ». Une carte d'œuvre ne porte que sa clé de catalogue : le serveur relit le reste. */
export type CarteEntree = { genre: "bande"; figurine: string } | { genre: "oeuvre"; cle: string } | { genre: "mot"; titre: string } | { genre: "personne"; figurine: string; titre: string };
export type TierlistEntree = { titre: string; lignes: number; cartes: CarteEntree[] };
/** Changer les cartes d'une tierlist déjà publiée. */
export type ChangementCartes = { ajouter: CarteEntree[]; retirer: string[] };

// --- Réglages -----------------------------------------------------------------

export const JEUX_DE_LIGNES: readonly (readonly string[])[] = [
  ["S", "A", "B", "C", "D"],
  ["Validé", "Ça passe", "Bof", "Jamais"],
];
export const MIN_CARTES = 4;
export const MAX_CARTES = 30;
export const LONGUEUR_TITRE = 80;
export const LONGUEUR_NOM = 20;

export const FIGURINES_BANDE: readonly string[] = bande.ids;
/** Les figurines qu'on peut donner à une personne ajoutée : la neutre d'abord, puis toutes les autres. */
export const FIGURINES_PERSONNE: readonly string[] = A_CHOISIR;
/** Une figurine qu'une personne ajoutée peut porter : une de celles-là, ou une rapide, faite pour elle (figurine-rapide.ts). */
export const estFigurinePersonne = (f: string | null | undefined): f is string => !!f && (FIGURINES_PERSONNE.includes(f) || !!lireRapide(f));
/** Une carte qui se dessine comme une tête de figurine. */
export const aUneTete = (c: { genre: GenreCarte }) => c.genre === "bande" || c.genre === "personne";
export const teteFigurine = (id: string) => imageBande(`/bande/tetes/${id}.webp`);
/** La tête d'un joueur dans un classement : sa figurine, celle de l'atelier, ou la figurine de base s'il n'en a pas. */
export const teteJoueur = (f: string | null) => (!f ? portraitFigurine(FIGURINE_BASE, 128) : lirePerso(f) ? portraitFigurine(f, 128) : teteFigurine(f));
export const grandeFigurine = (id: string) => imageBande(`/bande/figurines/${id}.webp`);

/** Couleurs des mots : fond et texte, assez contrastés. */
export const TEINTES_MOTS: readonly [string, string][] = [
  ["#f5d67a", "#3a2a00"],
  ["#f2b9a6", "#45160a"],
  ["#bfe0c2", "#0d2b12"],
  ["#b8d1ea", "#0b2238"],
  ["#e6d3f2", "#2c1340"],
  ["#f3f1e7", "#243034"],
];

/** Ce qu'on peut chercher dans les catalogues pour une tierlist (types d'œuvres déjà branchés). */
export const SOURCES_CREATION = [
  { id: "bande", nom: "Les membres" },
  { id: "personne", nom: "Quelqu'un d'autre" },
  { id: "album", nom: "Musique" },
  { id: "anime", nom: "Animes" },
  { id: "jeu", nom: "Jeux" },
  { id: "livre", nom: "Livres" },
  { id: "film", nom: "Films" },
  { id: "mot", nom: "Mots" },
] as const;
export type SourceCreation = (typeof SOURCES_CREATION)[number]["id"];
export const TYPES_CHERCHABLES = ["album", "anime", "jeu", "livre", "film"] as const;

export type Famille = "Les membres" | "Musique" | "Animes" | "Jeux" | "Livres" | "Films" | "En vrac";

/** Le rayon d'une tierlist, d'après ses cartes : les membres, sinon le type d'œuvre le plus présent. */
export function familleDe(cartes: { genre: GenreCarte; type?: string | null }[]): Famille {
  if (cartes.length && cartes.every(aUneTete)) return "Les membres";
  const compte = new Map<Famille, number>();
  for (const c of cartes) {
    const f: Famille =
      aUneTete(c)
        ? "Les membres"
        : c.genre === "mot"
          ? "En vrac"
          : c.type === "album" || c.type === "son" || c.type === "artiste"
            ? "Musique"
            : c.type === "anime"
              ? "Animes"
              : c.type === "jeu"
                ? "Jeux"
                : c.type === "livre"
                  ? "Livres"
                  : c.type === "film" || c.type === "serie"
                    ? "Films"
                    : "En vrac";
    compte.set(f, (compte.get(f) ?? 0) + 1);
  }
  return [...compte.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "En vrac";
}

// --- Codage d'un classement dans une adresse (image à partager) -----------------------------

/** Un caractère par carte, dans l'ordre des cartes : « 0 » à « 9 » pour la ligne, « - » si passée. */
export function coder(cartes: { id: string }[], places: Places): string {
  return cartes.map((c) => (places[c.id] === undefined ? "-" : String(places[c.id]))).join("");
}

export function decoder(cartes: { id: string }[], code: string, nbLignes: number): Places {
  const places: Places = {};
  cartes.forEach((c, i) => {
    const n = Number(code[i]);
    if (code[i] !== undefined && code[i] !== "-" && Number.isInteger(n) && n >= 0 && n < nbLignes) places[c.id] = n;
  });
  return places;
}

// --- Comparaison ------------------------------------------------------------------------

export type Comparaison = {
  /** Nombre de classements comptés (toi compris). */
  nb: number;
  /** La moyenne de la bande, arrondie à la ligne la plus proche. */
  moyenne: Places;
  debat: { carteId: string; haut: { ligne: number; qui: PersonneDTO[] }; bas: { ligne: number; qui: PersonneDTO[] } } | null;
  /** Les autres, du plus proche au plus éloigné de toi (en %). */
  proches: { personne: PersonneDTO; pareil: number }[];
  /** Ceux qui se sont mis eux-mêmes dans la meilleure ligne (tierlists de la bande). */
  sansComplexe: PersonneDTO[];
};

/** Pourcentage d'accord entre deux classements, sur les cartes que les deux ont placées. null si aucune en commun. */
export function pareil(a: Places, b: Places, nbLignes: number): number | null {
  const communes = Object.keys(a).filter((id) => b[id] !== undefined);
  if (!communes.length || nbLignes < 2) return null;
  const ecart = communes.reduce((s, id) => s + Math.abs(a[id] - b[id]), 0) / communes.length;
  return Math.round(100 * (1 - ecart / (nbLignes - 1)));
}

/**
 * Compare tous les classements d'une tierlist. `moi` : ton classement (peut être absent).
 * `figurineDe` : la figurine que chaque personne s'est choisie, pour « sans complexe ».
 */
export function comparer(tierlist: Pick<TierlistDTO, "cartes" | "lignes">, moi: ClassementDTO | null, autres: ClassementDTO[]): Comparaison {
  const tous = moi ? [moi, ...autres] : autres;
  const nbLignes = tierlist.lignes.length;
  const moyenne: Places = {};
  let debat: Comparaison["debat"] = null;
  let ecartMax = -1;
  for (const c of tierlist.cartes) {
    const avis = tous.filter((x) => x.places[c.id] !== undefined).map((x) => ({ p: x.personne, l: x.places[c.id] }));
    if (!avis.length) continue;
    const m = avis.reduce((s, a) => s + a.l, 0) / avis.length;
    moyenne[c.id] = Math.round(m);
    if (avis.length < 2) continue;
    const haut = Math.min(...avis.map((a) => a.l));
    const bas = Math.max(...avis.map((a) => a.l));
    const dispersion = Math.sqrt(avis.reduce((s, a) => s + (a.l - m) ** 2, 0) / avis.length);
    const score = bas - haut + dispersion / 10;
    if (bas > haut && score > ecartMax) {
      ecartMax = score;
      debat = {
        carteId: c.id,
        haut: { ligne: haut, qui: avis.filter((a) => a.l === haut).map((a) => a.p) },
        bas: { ligne: bas, qui: avis.filter((a) => a.l === bas).map((a) => a.p) },
      };
    }
  }
  const proches = moi
    ? autres
        .map((x) => ({ personne: x.personne, pareil: pareil(moi.places, x.places, nbLignes) }))
        .filter((x): x is { personne: PersonneDTO; pareil: number } => x.pareil !== null)
        .sort((a, b) => b.pareil - a.pareil)
    : [];
  const sansComplexe = tous
    .filter((x) => {
      if (!x.personne.figurine) return false;
      const carte = tierlist.cartes.find((c) => c.genre === "bande" && c.figurine === x.personne.figurine);
      return carte !== undefined && x.places[carte.id] === 0;
    })
    .map((x) => x.personne);
  return { nb: tous.length, moyenne, debat, proches, sansComplexe };
}

/** « Parrain », « Parrain et Ours », « Parrain, Ours et 2 autres ». `moiId` devient « toi ». */
export function listeNoms(personnes: PersonneDTO[], moiId?: string | null): string {
  const n = personnes.map((p) => (p.id === moiId ? "toi" : p.nom));
  if (n.length <= 2) return n.join(" et ");
  return `${n.slice(0, 2).join(", ")} et ${n.length - 2} autre${n.length > 3 ? "s" : ""}`;
}

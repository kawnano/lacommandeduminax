/**
 * Recos : ce que les écrans et le serveur partagent (docs/design/recos/README.md).
 * Calculs purs : l'ordre du fil, les dates, les liens pour écouter ou regarder.
 */
import type { Id, SourceCatalogueDTO, TypeOeuvre } from "./types";

export const GENRES = ["film", "serie", "anime", "musique", "playlist", "livre", "jeu", "resto", "bonplan"] as const;
export type GenreReco = (typeof GENRES)[number];

export const THEMES = ["cinema", "salon", "disques", "biblio", "arcade", "resto", "affaires"] as const;
export type Theme = (typeof THEMES)[number];

/** Le lieu de chaque genre : son décor, et l'entrée du menu qui le montre. */
export const THEME_DE: Record<GenreReco, Theme> = {
  film: "cinema",
  serie: "salon",
  anime: "salon",
  musique: "disques",
  playlist: "disques",
  livre: "biblio",
  jeu: "arcade",
  resto: "resto",
  bonplan: "affaires",
};

export const REACTIONS = ["aime", "nul", "note"] as const;
export type Reaction = (typeof REACTIONS)[number];

export const SERVICES = ["spotify", "youtube", "apple"] as const;
export type Service = (typeof SERVICES)[number];
export const NOM_SERVICE: Record<Service, string> = { spotify: "Spotify", youtube: "YouTube Music", apple: "Apple Music" };

export const VERBES = ["regarde", "ecoute", "lit", "joue"] as const;
export type Verbe = (typeof VERBES)[number];

/** L'avis : autant qu'on veut en dire, et « les plus » et « les moins » si on veut. */
export const LONGUEUR_PHRASE = 1500;
export const LONGUEUR_POINT = 100;
export const MAX_POINTS = 6;
export const LONGUEUR_MOT = 120;
export const LONGUEUR_NOM = 60;
export const LONGUEUR_PRECISION = 60;
export const LONGUEUR_OU = 600;
/** Une playlist trop longue mangerait tout le quota de la journée : on copie les premiers titres. */
export const MAX_IMPORT = 100;

/** Les types d'œuvres du catalogue qu'on peut conseiller, et leur genre de reco. */
export const GENRE_OEUVRE: Partial<Record<TypeOeuvre, GenreReco>> = {
  film: "film",
  serie: "serie",
  anime: "anime",
  album: "musique",
  son: "musique",
  livre: "livre",
  jeu: "jeu",
};
export const TYPES_VERBE: Record<Verbe, readonly TypeOeuvre[]> = {
  regarde: ["film", "serie", "anime"],
  ecoute: ["album", "son"],
  lit: ["livre"],
  joue: ["jeu"],
};

export type PersonneReco = { id: Id; nom: string; figurine: string };
export type MotReco = { id: Id; de: Id; texte: string };

export type Avis = { phrase: string; plus: string[]; moins: string[] };

export type RecoDTO = Avis & {
  id: Id;
  genre: GenreReco;
  de: Id;
  creeLe: string;
  /** Il est encore dedans : « le regarde en ce moment ». */
  encore: Verbe | null;
  titre: string;
  precision: string | null;
  image: string | null;
  adresse: string | null;
  lien: string | null;
  service: Service | null;
  /** Une playlist que l'on peut copier dans son YouTube Music. */
  importable: boolean;
  importee: string | null;
  imdb: string | null;
  /** Un jeu trouvé chez Steam : son numéro, pour ouvrir sa fiche. */
  steam: string | null;
  /** Sa bande-annonce chez YouTube ; `ici` : YouTube permet de la lire sur notre site. */
  annonce: { video: string; ici: boolean } | null;
  /** Une réaction par personne, la plus récente d'abord. */
  reactions: { de: Id; valeur: Reaction }[];
  mots: MotReco[];
};

/** Une entrée du fil : assez pour ranger tout le fil sans envoyer toutes les recos. */
export type EntreeFil = { id: Id; theme: Theme; vieux: boolean };

/** `recoId` : la reco de cette personne sur cette œuvre, si elle existe (pour savoir si je l'ai notée). */
export type OeuvreMoment = { cle: string; recoId: Id | null; genre: GenreReco; titre: string; precision: string | null; image: string | null };
export type Moments = Partial<Record<Verbe, OeuvreMoment>>;

export type FilRecosDTO = {
  moi: Id;
  admin: boolean;
  personnes: PersonneReco[];
  fil: EntreeFil[];
  recos: RecoDTO[];
  /** Ma liste : les recos notées, la dernière d'abord. */
  liste: Id[];
  moments: Record<Id, Moments>;
  service: Service | null;
  youtube: { connecte: boolean };
  maintenant: number;
};

/** Ce que la recherche rend pour une reco. */
export type TrouvailleReco = { cle: string; genre: GenreReco; titre: string; precision: string | null; image: string | null };
export type RechercheRecosDTO = { resultats: TrouvailleReco[]; sources: SourceCatalogueDTO[] };

export type NouvelleReco = Avis &
  (
  | { genre: "oeuvre"; cle: string }
  | { genre: "resto" | "bonplan" | "film" | "serie" | "anime" | "musique" | "livre" | "jeu"; nom: string; precision?: string; ou?: string; photoId?: Id }
  | { genre: "playlist"; lien: string; nom?: string }
  );

export type ApercuPlaylist = { service: Service; titre: string | null; nbTitres: number | null; image: string | null };

/** Une tomate à recevoir : qui l'a lancée, et sur quelle reco. */
export type TomateDTO = { recoId: Id; titre: string; de: PersonneReco };

export type ImportDTO = { etat: "en cours" | "fait" | "connecter" | "echec"; fait: number; total: number; message: string | null; lien: string | null };

// --- L'ordre du fil ---------------------------------------------------------------------

const JOUR = 86_400_000;
export const RECENTE_JOURS = 14;

/**
 * Aucune reco n'est mise en avant : les dernières d'abord, avec une plus ancienne glissée toutes les deux, pour qu'aucune ne se perde.
 * Les anciennes tournent entre les thèmes. `fil` arrive de la plus récente à la plus ancienne.
 */
export function ordonner(fil: readonly EntreeFil[], theme: Theme | null): EntreeFil[] {
  const l = theme ? fil.filter((r) => r.theme === theme) : fil;
  const recentes = l.filter((r) => !r.vieux);
  const parTheme = [...Map.groupBy(l.filter((r) => r.vieux), (r) => r.theme).values()];
  const anciennes: EntreeFil[] = [];
  for (let i = 0; parTheme.some((p) => p[i]); i++) for (const p of parTheme) if (p[i]) anciennes.push(p[i]);
  const suite: EntreeFil[] = [];
  while (recentes.length || anciennes.length) {
    suite.push(...recentes.splice(0, 2));
    if (anciennes.length) suite.push(anciennes.shift()!);
  }
  return suite;
}

// --- Les dates ------------------------------------------------------------------------------

const FUSEAU = "Europe/Paris";
const jourDe = new Intl.DateTimeFormat("fr-CA", { timeZone: FUSEAU, year: "numeric", month: "2-digit", day: "2-digit" });
const nomJour = new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, weekday: "long" });
const nomMois = new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, month: "long" });
const annee = new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, year: "numeric" });

/** « 12 min », « 3 h », « hier », « lundi », « il y a 9 jours », « en octobre », « en octobre 2025 ». */
export function quand(iso: string, maintenant: number): string {
  const ms = Date.parse(iso);
  const ecart = Math.max(0, maintenant - ms);
  if (ecart < 60_000) return "à l'instant";
  if (ecart < 3_600_000) return `${Math.floor(ecart / 60_000)} min`;
  const jours = Math.round((Date.parse(jourDe.format(maintenant)) - Date.parse(jourDe.format(ms))) / JOUR);
  if (jours <= 0) return `${Math.floor(ecart / 3_600_000)} h`;
  if (jours === 1) return "hier";
  if (jours < 7) return nomJour.format(ms);
  if (jours < 28) return `il y a ${jours} jours`;
  const memeAnnee = annee.format(ms) === annee.format(maintenant);
  return `en ${nomMois.format(ms)}${memeAnnee ? "" : ` ${annee.format(ms)}`}`;
}

// --- Les liens ------------------------------------------------------------------------------

/** Un lien collé (« vinted.fr/… » compris), ou null si c'est autre chose qu'un lien. */
export function lireLien(texte: string): string | null {
  let t = texte.trim();
  if (!/^https?:\/\//i.test(t)) {
    if (!/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(t)) return null;
    t = `https://${t}`;
  }
  try {
    const u = new URL(t);
    return u.hostname.includes(".") && !u.username && !u.password && u.href.length <= LONGUEUR_OU ? u.href : null;
  } catch {
    return null;
  }
}

export const nomSite = (lien: string) => new URL(lien).hostname.replace(/^www\./, "");

const CARTE = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.(google|apple)\.)/i;
export const estCarte = (lien: string) => CARTE.test(lien);

const ID_LISTE = /^[A-Za-z0-9_-]{10,64}$/;

/** L'identifiant d'une playlist YouTube, dans un lien de YouTube ou YouTube Music. */
export function idPlaylistYoutube(lien: string | null): string | null {
  if (!lien) return null;
  try {
    const u = new URL(lien);
    if (!/^((www|m|music)\.)?youtube\.com$/.test(u.hostname) && u.hostname !== "youtu.be") return null;
    const id = u.searchParams.get("list");
    return id && ID_LISTE.test(id) ? id : null;
  } catch {
    return null;
  }
}

/** Le service d'un lien de playlist, ou null. */
export function serviceDe(lien: string | null): Service | null {
  if (!lien) return null;
  if (/^https:\/\/open\.spotify\.com\/(intl-\w+\/)?playlist\/\w+/.test(lien)) return "spotify";
  if (/^https:\/\/music\.apple\.com\/.*playlist\//.test(lien)) return "apple";
  return idPlaylistYoutube(lien) ? "youtube" : null;
}

export function lienCarte(r: Pick<RecoDTO, "genre" | "titre" | "adresse">): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.genre === "resto" ? `${r.titre} ` : ""}${r.adresse ?? ""}`)}`;
}

/** Où l'on regarde : l'appli Stremio (son lien ne fait rien si elle n'est pas installée), ou sa version web, qui marche partout. */
export type Stremio = "appli" | "web";

/** La fiche dans Stremio ; sans numéro IMDb, sa recherche. */
export function lienRegarder(r: Pick<RecoDTO, "genre" | "titre" | "imdb">, ou: Stremio): string {
  const type = r.genre === "film" ? "movie" : "series";
  return `${ou === "appli" ? "stremio:///" : "https://web.stremio.com/#/"}${r.imdb ? `detail/${type}/${r.imdb}${type === "movie" ? `/${r.imdb}` : ""}` : `search?search=${encodeURIComponent(r.titre)}`}`;
}

/** La fiche du jeu ; sur un téléphone où Steam est installé, l'appli prend le relais. */
export const lienSteam = (numero: string) => `https://store.steampowered.com/app/${numero}/`;

export function lienEcouter(r: Pick<RecoDTO, "titre" | "precision">, service: Service): string {
  const q = encodeURIComponent(`${r.titre} ${r.precision ?? ""}`.trim());
  if (service === "spotify") return `https://open.spotify.com/search/${q}`;
  if (service === "youtube") return `https://music.youtube.com/search?q=${q}`;
  return `https://music.apple.com/fr/search?term=${q}`;
}

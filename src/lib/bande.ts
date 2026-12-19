/**
 * Les figurines s'appellent par leur surnom (« Le Roi gobelin »), jamais par un prénom (le PO, 18/12).
 * Les prénoms ne sont jamais dans le dépôt (le PO, 17/12 : aucun nom sur git) ni affichés. Sur le serveur, la variable
 * BANDE_PRENOMS relie chaque rôle à ses prénoms : « nain=Prénom;gobelin=Prénom;randonneur=Prénom/Autre ».
 * Elle sert seulement à reconnaître la figurine d'un pseudo et les figurines enregistrées avant le 17/12.
 */
import bande from "../components/site/bande.json";

/** Rôle de la figurine → prénoms (pour reconnaître un pseudo, jamais affichés). */
export type Prenoms = Record<string, string[]>;

const ROLES: readonly string[] = bande.ids;

/**
 * Les figurines spéciales : des personnages tout faits, hors des membres, que n'importe quel compte peut prendre
 * (le PO, 19/12 : des figurines féminines). Ni prénom ni rôle de membre : seulement leur surnom (SURNOMS).
 * Assets : portraits, tête, corps 3D, image entière et tour, comme une figurine de membre (docs/architecture/avatar-figurine.md).
 */
export const SPECIALES: readonly string[] = ["fee"];

export const nomRole = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

/** Le surnom de chaque figurine, tel que les amis le voient. Une figurine absente d'ici s'appelle comme son rôle. */
export const SURNOMS: Readonly<Record<string, string>> = {
  nain: "Le Nain",
  gobelin: "Le Roi gobelin",
  chat: "Le Chat",
  parrain: "Le Parrain",
  randonneur: "Le Randonneur",
  coureur: "Le Roi du mercato",
  gorille: "Le Gorille",
  ours: "L'Ours",
  durag: "Le Dealer",
  fee: "La Fée",
};

/** « Élodie » → « elodie » : pour comparer un pseudo à un prénom. */
export const sansAccents = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

export function lirePrenoms(texte: string | undefined): Prenoms {
  const p: Prenoms = {};
  for (const morceau of (texte ?? "").split(/[;,]/)) {
    const [role, noms] = morceau.split("=").map((x) => x?.trim() ?? "");
    if (!role || !noms || !ROLES.includes(role)) continue;
    const liste = noms.split("/").map((n) => n.trim()).filter(Boolean);
    if (liste.length) p[role] = liste;
  }
  return p;
}

/** Le nom affiché d'une figurine : son surnom, sinon le nom de son rôle. */
export const surnomDe = (role: string) => SURNOMS[role] ?? nomRole(role);

/** Un surnom sans son article, pour les étiquettes serrées sous une tête : « Roi du mercato », « Ours ». */
export const sansArticle = (nom: string) => nom.replace(/^(Le |La |L'|Les )/, "").replace(/^./, (c) => c.toUpperCase());

/** Rôle → nom affiché, pour toutes les figurines (envoyé aux écrans qui en ont besoin). */
export const nomsFigurines = (): Record<string, string> => Object.fromEntries([...ROLES, ...SPECIALES].map((r) => [r, surnomDe(r)]));

/**
 * Un surnom au milieu d'une phrase : « le Roi gobelin », « l'Ours ». Après « de » : « du Nain », « de l'Ours », « d'Ours ».
 * En tête de phrase (`debut`), il garde sa majuscule.
 */
export function surnomDansPhrase(role: string, { de, debut }: { de?: "de " | "De "; debut?: boolean } = {}): string {
  const nom = surnomDe(role);
  const article = /^(Le |La |L'|Les )/.exec(nom)?.[1];
  const reste = article ? nom.slice(article.length) : nom;
  if (de) {
    const D = de[0];
    if (article === "Le ") return `${D}u ${reste}`;
    if (article === "Les ") return `${D}es ${reste}`;
    if (article) return `${de}${article.toLowerCase()}${reste}`;
    return /^[aeiouyhàâéèêëîïôöùûü]/i.test(nom) ? `${D}'${nom}` : `${de}${nom}`;
  }
  return article && !debut ? `${article.toLowerCase()}${reste}` : nom;
}

/** La figurine d'un pseudo ou d'un nom affiché (premier mot) : son rôle, ou un de ses prénoms. */
export function figurineDuNom(p: Prenoms, nom: string | null | undefined): string | null {
  const n = sansAccents((nom ?? "").trim().split(/\s/)[0] ?? "");
  if (!n) return null;
  if (ROLES.includes(n)) return n;
  return ROLES.find((r) => p[r]?.some((x) => sansAccents(x) === n)) ?? null;
}

/**
 * Une figurine enregistrée en base : les anciennes portaient le prénom en minuscules (avant le 17/12).
 * Renvoie le rôle actuel (ou la figurine spéciale), ou null si elle n'existe plus.
 */
export function figurineActuelle(p: Prenoms, id: string | null | undefined): string | null {
  if (!id) return null;
  if (ROLES.includes(id) || SPECIALES.includes(id)) return id;
  return ROLES.find((r) => p[r]?.some((x) => sansAccents(x) === id)) ?? null;
}

/** Un texte qui cite un membre : « {gobelin} » devient son surnom (« Le mariage de {nain} » devient « Le mariage du Nain »). */
export function avecSurnoms(texte: string): string {
  return texte.replace(/(?:\b(de |De ))?\{([a-z]+)\}/g, (tout, de: "de " | "De " | undefined, role: string, position: number) => {
    if (!ROLES.includes(role)) return tout;
    return surnomDansPhrase(role, { de, debut: position === 0 });
  });
}

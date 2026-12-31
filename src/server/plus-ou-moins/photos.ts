import "server-only";
import { createHash } from "node:crypto";
import { HAUT } from "@/server/catalogue/images";
import { FIXES, idFixe, type IdPaquet, type Ligne } from "./contenu";
import { PHOTOS } from "./donnees/photos";

/**
 * Les photos libres des cartes écrites à la main (le PO, 31/12) : elles viennent de Wikimedia Commons, notre serveur les récupère
 * une fois et les garde. Chaque photo est créditée sur /jeux/plus-ou-moins/photos, comme le demandent leurs licences.
 */
export type Photo = { fichier: string; auteur: string; licence: string; /** Moins de 960 pixels de large : l'original, pas une réduction. */ petite: boolean; /** Bien plus haute que large : on garde le haut. */ haute: boolean };

const photos = new Map<string, Photo>(
  PHOTOS.trim()
    .split("\n")
    .map((l) => {
      const [id, fichier, auteur, licence, format = ""] = l.split("\t");
      return [id, { fichier, auteur, licence, petite: format.includes("p"), haute: format.includes("h") }];
    }),
);

const LISTES: Partial<Record<IdPaquet, string>> = {
  joueurs: "Joueurs",
  villes: "Villes",
  monuments: "Monuments",
  animaux: "Animaux",
  dinosaures: "Dinosaures",
  chiens: "Chiens",
  sommets: "Montagnes",
  fleuves: "Fleuves",
  eaux: "Mers et lacs",
  iles: "Îles",
  espace: "Espace",
  voitures: "Voitures",
  table: "Aliments",
};
/** Toutes les photos créditées, par sorte, dans l'ordre alphabétique. */
export const creditsPhotos = () =>
  (Object.entries(LISTES) as [IdPaquet, string][]).flatMap(([id, nom]) => {
    const cartes = (FIXES[id].lignes as readonly Ligne[]).flatMap(([n, sous]) => {
      const carte = idFixe(id, n, sous);
      const p = photos.get(carte);
      return p ? [{ id: carte, nom: n, ...p }] : [];
    });
    return cartes.length ? [{ id, nom, photos: cartes.toSorted((a, b) => a.nom.localeCompare(b.nom, "fr")) }] : [];
  });

/** Commons range chaque fichier d'après l'empreinte de son nom ; 960 pixels est une de ses tailles toutes prêtes. */
export function adressePhoto(id: string): string | null {
  const p = photos.get(id);
  if (!p) return null;
  const nom = p.fichier.replaceAll(" ", "_");
  const h = createHash("md5").update(nom).digest("hex");
  const chemin = `${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(nom)}`;
  return `https://upload.wikimedia.org/wikipedia/commons/${p.petite ? chemin : `thumb/${chemin}/960px-${encodeURIComponent(nom)}`}${p.haute ? HAUT : ""}`;
}

export const pagePhoto = (fichier: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fichier.replaceAll(" ", "_"))}`;

/** La page de la licence ; null quand rien n'est demandé. */
export function pageLicence(licence: string): string | null {
  if (/^CC0/.test(licence)) return "https://creativecommons.org/publicdomain/zero/1.0/deed.fr";
  if (licence === "Licence Art Libre") return "https://artlibre.org/licence/lal/";
  const m = /^CC BY(-SA)? (\d\.\d)(?: ([a-z]{2}))?$/i.exec(licence);
  return m ? `https://creativecommons.org/licenses/by${m[1] ? "-sa" : ""}/${m[2]}/${m[3] ? `${m[3].toLowerCase()}/` : ""}deed.fr` : null;
}

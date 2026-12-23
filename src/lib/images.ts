/**
 * L'adresse d'une image du site hors de `/bande/` (affiches des jeux, menu, récompenses, décor, partage), avec l'empreinte de ces images
 * (?v=, calculée par next.config.ts) : le navigateur la garde un an, et la redemande seulement quand elle change.
 * Celles de `/bande/` passent par `imageBande` (src/lib/figurines.ts).
 */
export function imageSite(chemin: string): string {
  const v = process.env.IMAGES_VERSION;
  return v ? `${chemin}?v=${v}` : chemin;
}

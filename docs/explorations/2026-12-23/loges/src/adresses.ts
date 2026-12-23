/** Où sont les fichiers du site : à leur place habituelle sur le site, dans `fichiers/` pour la maquette publiée. */
let base = "";
export const situer = (b: string) => void (base = b);
export const lien = (adresse: string) => (base ? base + adresse.replace(/\?.*$/, "").replace(/\.corps$/, ".bin") : adresse);

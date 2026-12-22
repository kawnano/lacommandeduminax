/**
 * Temps passé sur le site : règles partagées par la page (src/components/site/TempsPasse.tsx)
 * et le serveur (src/server/activite/) ; montré à chacun dans son profil (src/lib/statistiques.ts).
 */

/** Les parties du site comptées à part. */
export const ZONES = ["accueil", "jungles", "tierlist", "contrat", "jeux", "bazar", "profil", "recap", "ceremonie", "historique", "admin", "compte", "autre"] as const;
export type Zone = (typeof ZONES)[number];

const PAR_DOSSIER: Record<string, Zone> = {
  "": "accueil",
  jungles: "jungles",
  tierlist: "tierlist",
  contrat: "contrat",
  jeux: "jeux",
  jouer: "jeux",
  bazar: "bazar",
  profil: "profil",
  recap: "recap",
  ceremonie: "ceremonie",
  historique: "historique",
  admin: "admin",
  connexion: "compte",
  inscription: "compte",
  reinitialiser: "compte",
};

/** La partie du site d'une adresse (`/jouer/AB12` : jeux). */
export function zoneDe(chemin: string): Zone {
  return PAR_DOSSIER[chemin.split("/")[1] ?? ""] ?? "autre";
}

export function estZone(z: string): z is Zone {
  return (ZONES as readonly string[]).includes(z);
}

/** Un envoi par minute au plus, seulement quand la page est visible. */
export const INTERVALLE_PRESENCE_MS = 60_000;
/** Sans geste (toucher, clavier, défilement) depuis 10 minutes : on arrête de compter. */
export const INACTIVITE_MS = 10 * 60_000;
/** Le serveur n'accepte pas plus de secondes par envoi (une minute, avec de la marge). */
export const MAX_SECONDES_PAR_ENVOI = 90;

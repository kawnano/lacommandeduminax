import "server-only";
import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Le billet d'une page de jeu : l'heure où le serveur l'a donnée, signée. La fin de partie le renvoie, et le serveur sait
 * depuis quand on peut jouer sans rien garder en mémoire. Il vaut avec ou sans compte (on peut se connecter en pleine partie)
 * et survit à un redémarrage du site.
 */
const CLE = Symbol.for("minax.cle-billets");
function cle(): Buffer {
  const maitre = process.env.CLE_REPONSES;
  if (maitre) return Buffer.from(hkdfSync("sha256", Buffer.from(maitre, "utf8"), Buffer.alloc(0), "minax:billets", 32));
  // Sans clé (simulation, essais) : une clé le temps du programme.
  const g = globalThis as typeof globalThis & { [CLE]?: Buffer };
  return (g[CLE] ??= randomBytes(32));
}

const signer = (jeu: string, t: string) => createHmac("sha256", cle()).update(`${jeu}:${t}`).digest();

export function donnerBillet(jeu: string, maintenant = Date.now()): string {
  const t = maintenant.toString(36);
  return `${t}.${signer(jeu, t).toString("base64url")}`;
}

/** Marge pour l'arrondi des durées et le trajet, en secondes. */
const MARGE_S = 10;

/** Cette durée de jeu (en secondes) tient-elle dans le temps écoulé depuis que la page a été donnée ? */
export function dureePossible(jeu: string, billet: string, duree: number, maintenant = Date.now()): boolean {
  const [t, signature] = billet.split(".");
  if (!t || !signature) return false;
  const attendue = signer(jeu, t);
  const recue = Buffer.from(signature, "base64url");
  if (recue.length !== attendue.length || !timingSafeEqual(recue, attendue)) return false;
  return duree <= (maintenant - parseInt(t, 36)) / 1000 + MARGE_S;
}

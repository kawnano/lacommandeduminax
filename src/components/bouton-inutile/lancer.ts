import { Fini, Scene, trouver } from "./scene";
import { JOUER, rien, tranquille } from "./surprises";
import { tirerIci } from "./tirage";

let enCours: Scene | null = null;

/** Coupe la surprise en cours, s'il y en a une ; la page revient comme avant. */
export function arreter() {
  enCours?.ranger();
  enCours = null;
}

/** Un appui : coupe la surprise en cours et en joue une autre. */
export async function lancer(bouton: HTMLElement) {
  arreter();
  const surprise = tirerIci((s) => s !== "casse" || !!trouver(".solde"));
  const c = new Scene(bouton);
  enCours = c;
  try {
    if (!c.en3D || matchMedia("(prefers-reduced-motion: reduce)").matches) await tranquille(c, surprise);
    else await JOUER[surprise](c);
  } catch (e) {
    // Coupée, ou une figurine qui ne se charge pas (réseau) : dans ce cas, le bouton ne sert vraiment à rien.
    if (!(e instanceof Fini) && enCours === c) await rien(c).catch(() => {});
  }
  if (enCours === c) arreter();
}

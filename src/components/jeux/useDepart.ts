import { useEffect, useState } from "react";
import { partir, rester } from "./plein-jour/depart";

/**
 * Ouvrir un salon depuis l'accueil d'un jeu : de l'appui jusqu'à l'écran suivant, le bouton attend et la démo en 3D s'arrête.
 * Une page quittée garde son état : on le remet à zéro en partant, sinon le bouton restait grisé au retour.
 */
export function useDepart() {
  const [enCours, setEnCours] = useState(false);
  useEffect(() => () => setEnCours(false), []);
  return {
    enCours,
    commencer() {
      setEnCours(true);
      partir();
    },
    /** On reste finalement : réseau coupé, refus du serveur. */
    renoncer() {
      setEnCours(false);
      rester();
    },
  };
}

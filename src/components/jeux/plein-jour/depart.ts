/**
 * On quitte l'accueil d'un jeu : sa démo en 3D s'arrête sur l'image dès l'appui, et laisse tout l'appareil à l'écran suivant. Sur un appareil
 * sans carte graphique, elle le retardait de plusieurs secondes (Safari des tests, 23/12). Ne touche que les toiles déjà là :
 * celle de l'écran suivant démarre normalement.
 */
/** Si l'écran suivant n'est jamais venu, la démo repart. */
const AU_PLUS_MS = 10_000;

let depart = -Infinity;

export const partir = () => {
  depart = performance.now();
};
/** On reste finalement (réseau coupé, refus du serveur). */
export const rester = () => {
  depart = -Infinity;
};
/** Cette toile, née à `nee`, est-elle celle d'un écran qu'on quitte ? */
export const enPartance = (nee: number, maintenant: number) => nee <= depart && maintenant - depart < AU_PLUS_MS;

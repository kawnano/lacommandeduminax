/** Le menu de l'ordinateur, entier ou replié en une bande étroite d'illustrations (le PO, 22/12). Le choix reste sur l'appareil,
 *  avec ou sans compte. Un petit script, dans le <head>, pose `data-menu` sur <html> avant le premier affichage : la page ne saute pas. */

const CLE = "minax:menu";
const EVENEMENT = "menu";

export const menuReplie = () => document.documentElement.dataset.menu === "replie";

/** Pour useSyncExternalStore. */
export function suivreMenu(rappel: () => void) {
  window.addEventListener(EVENEMENT, rappel);
  return () => window.removeEventListener(EVENEMENT, rappel);
}

/** Repose le choix gardé (en développement, React remet <html> à zéro). */
export function poserMenu() {
  try {
    if (localStorage.getItem(CLE) === "replie") document.documentElement.dataset.menu = "replie";
  } catch {
    /* stockage refusé : menu entier */
  }
}

export function replierMenu(oui: boolean) {
  if (oui) document.documentElement.dataset.menu = "replie";
  else delete document.documentElement.dataset.menu;
  try {
    if (oui) localStorage.setItem(CLE, "replie");
    else localStorage.removeItem(CLE);
  } catch {
    /* stockage refusé : le choix ne dure que le temps de la visite */
  }
  window.dispatchEvent(new Event(EVENEMENT));
}

export const SCRIPT_MENU = `(function(){try{if(localStorage.getItem(${JSON.stringify(CLE)})==="replie")document.documentElement.dataset.menu="replie"}catch(e){}})()`;

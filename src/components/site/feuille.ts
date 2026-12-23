import type { MouseEvent } from "react";

/**
 * Ouvre une feuille depuis son bouton. Sur ordinateur, elle tombe sous le bouton (voir son.css), ou s'ouvre à côté
 * quand il est en bas de la colonne ; au téléphone, elle monte du bas.
 */
export function ouvrirDepuis(feuille: HTMLDialogElement, bouton: HTMLElement) {
  const r = bouton.getBoundingClientRect();
  feuille.toggleAttribute("data-colonne", r.top > window.innerHeight / 2 && r.right < window.innerWidth / 2);
  feuille.style.setProperty("--sous-bouton", `${Math.round(r.bottom + 8)}px`);
  feuille.style.setProperty("--bord-droit", `${Math.max(12, Math.round(window.innerWidth - r.right))}px`);
  feuille.showModal();
  // Un bouton à gauche de l'écran, sans la colonne (téléphone couché) : la feuille s'arrête au bord au lieu d'en sortir.
  const place = window.innerWidth - feuille.offsetWidth - 12;
  if (window.innerWidth - r.right > place) feuille.style.setProperty("--bord-droit", `${Math.max(12, Math.round(place))}px`);
}

/** Un toucher à côté de la feuille la ferme. */
export function fermerACote(e: MouseEvent<HTMLDialogElement>) {
  const d = e.currentTarget;
  if (e.target !== d) return;
  const r = d.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
}

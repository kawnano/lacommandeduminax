import type { KeyboardEvent } from "react";

/** Dans un groupe de choix (role="radiogroup") : les flèches passent d'un choix à l'autre, comme avec de vrais boutons radio. */
export function fleches(e: KeyboardEvent<HTMLElement>) {
  const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!pas) return;
  const choix = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')];
  const i = choix.indexOf(e.target as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  const suivant = choix[(i + pas + choix.length) % choix.length];
  suivant.focus();
  suivant.click();
}

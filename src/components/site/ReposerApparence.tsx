"use client";

import { useLayoutEffect } from "react";
import { appliquer } from "./apparence";
import { poserMenu } from "./menu";

/** En développement, React remet <html> à zéro en remontant la page : on repose le thème et le menu avant l'affichage.
 *  Sans effet en production, où le script du <head> l'a déjà posé. */
export function ReposerApparence() {
  useLayoutEffect(() => {
    appliquer();
    poserMenu();
  }, []);
  return null;
}

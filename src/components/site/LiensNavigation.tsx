"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Rappel } from "@/components/progression/Niveau";
import { Jouet, type NomJouet } from "./Jouet";

/**
 * Le menu, le même pour tout le monde (docs/design/navigation/progression.md) : une colonne illustrée à gauche sur ordinateur,
 * une barre au pouce sur téléphone et tablette (un seul des deux est affiché, même nom pour les lecteurs d’écran).
 * Un nouveau jeu ne change pas le menu : il a sa carte dans Jeux. L'administration est dans le profil.
 */
const LIENS: { href: string; texte: string; icone: NomJouet; aussi?: string[]; /** Caché aux visiteurs (progression.css). */ compte?: boolean }[] = [
  { href: "/", texte: "Accueil", icone: "maison" },
  { href: "/jungles", texte: "The Jungles", icone: "trophee", aussi: ["/historique", "/recap/bande"] },
  { href: "/recos", texte: "Recos", icone: "recos", compte: true },
  { href: "/jeux", texte: "Jeux", icone: "manette", aussi: ["/tierlist", "/contrat", "/jouer"] },
  { href: "/bazar", texte: "Bazar", icone: "bazar", compte: true },
];

export function LiensNavigation({ appelJeux }: { /** La pastille posée sur Jeux quand un contrat attend. */ appelJeux?: ReactNode }) {
  return <Liens chemin={usePathname()} appelJeux={appelJeux} />;
}

/**
 * Les deux menus. Sans chemin (en attendant la page demandée, src/components/site/EnTete.tsx), aucun onglet n'est marqué :
 * le menu est là dès le premier affichage, l'onglet de la page s'allume juste après.
 */
export function Liens({ chemin, appelJeux }: { chemin: string | null; appelJeux?: ReactNode }) {
  // Les jeux (Tierlist, contrat, La balance) ont leur propre style et leur propre code : ils se chargent au toucher.
  const actif = (l: (typeof LIENS)[number]) => chemin !== null && (l.href === "/" ? chemin === "/" : [l.href, ...(l.aussi ?? [])].some((h) => chemin.startsWith(h)));
  return (
    <>
      <nav aria-label="Navigation principale" className="menu">
        {LIENS.map((l) => (
          <Link key={l.href} href={l.href} data-compte={l.compte} aria-current={actif(l) ? "page" : undefined}>
            <Jouet nom={l.icone} />
            <span>{l.texte}</span>
            {l.href === "/" && chemin !== null && chemin !== "/" && <Rappel />}
            {l.href === "/jeux" && appelJeux}
          </Link>
        ))}
      </nav>
      <nav aria-label="Navigation principale" className="barre onglets fixe">
        {LIENS.map((l) => (
          <Link key={l.href} href={l.href} data-compte={l.compte} aria-current={actif(l) ? "page" : undefined}>
            <Jouet nom={l.icone} />
            <span>{l.texte}</span>
            {l.href === "/" && chemin !== null && chemin !== "/" && <Rappel />}
            {l.href === "/jeux" && appelJeux}
          </Link>
        ))}
      </nav>
    </>
  );
}

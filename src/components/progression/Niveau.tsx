"use client";

import Link from "next/link";
import type { CommandeDTO, ProgressionDTO } from "@/lib/progression";
import { useCommande } from "./magasin";

/** Où l'on en est dans son niveau. */
export function Jauge({ part }: { part: number }) {
  return (
    <span className="jauge" aria-hidden="true">
      <i style={{ width: `${Math.round(Math.max(0, Math.min(1, part)) * 100)}%` }} />
    </span>
  );
}

export const avancement = (p: ProgressionDTO) => p.xp / p.palier;

/** Le numéro du niveau, posé sur le portrait du menu. */
export function Niveau({ initiale }: { initiale: CommandeDTO | null }) {
  const c = useCommande(initiale);
  return c && <b className="niveau">{c.progression.niveau}</b>;
}

/** Sous le nom, dans la carte jaune : l'XP du niveau en cours. */
export function NiveauTexte({ initiale }: { initiale: CommandeDTO | null }) {
  const c = useCommande(initiale);
  if (!c) return <small>Mon profil</small>;
  return (
    <>
      <small>
        {c.progression.xp} / {c.progression.palier} XP
      </small>
      <Jauge part={avancement(c.progression)} />
    </>
  );
}

/** Les Minax en poche, qui mènent au Bazar. */
export function Solde({ initiale }: { initiale: CommandeDTO | null }) {
  const c = useCommande(initiale);
  if (!c) return null;
  return (
    <Link href="/bazar" className="solde solde-menu" aria-label={`${c.progression.minax} Minax, ouvrir le Bazar`}>
      <span className="piece" aria-hidden="true">
        M
      </span>
      {c.progression.minax}
    </Link>
  );
}

/** « 2/3 » sur Accueil, quand on est ailleurs et qu'il reste un défi à faire. */
export function Rappel() {
  const c = useCommande(null);
  if (!c || c.finie) return null;
  return (
    <em className="rappel">
      <span className="cache">, défis du jour : </span>
      {c.faits}/{c.defis.length}
    </em>
  );
}

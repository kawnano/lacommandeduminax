"use client";

import { createContext, use } from "react";
import type { FilRecosDTO, GenreReco, ImportDTO, NouvelleReco, PersonneReco, Reaction, RecoDTO, Service, Stremio, Theme, TrouvailleReco, Verbe } from "@/lib/recos";
import type { Id } from "@/lib/types";

/** Ce qui est ouvert par-dessus le fil. */
export type Ouverte =
  | { quoi: "grand"; id: Id; deListe?: boolean }
  | { quoi: "liste" }
  | { quoi: "tirage" }
  | { quoi: "moment"; de: Id }
  | { quoi: "chercher"; verbe: Verbe | null }
  | { quoi: "main"; genre: GenreReco; nom: string }
  | { quoi: "playlist"; lien: string }
  | { quoi: "composer"; trouvaille: TrouvailleReco }
  | { quoi: "ecouter"; id: Id }
  | { quoi: "regarder"; id: Id }
  /** `retour` : ce qui était ouvert avant, et qui revient en fermant. */
  | { quoi: "annonce"; id: Id; retour?: Ouverte }
  | { quoi: "applis" }
  | { quoi: "connecter"; id: Id }
  | { quoi: "retirer"; id: Id };

export type EtatRecos = Pick<FilRecosDTO, "fil" | "liste" | "moments" | "service" | "youtube"> & { recos: Record<Id, RecoDTO> };

type Magasin = EtatRecos & {
  moi: Id;
  admin: boolean;
  maintenant: number;
  theme: Theme | null;
  imports: Record<Id, ImportDTO>;
  personne: (id: Id) => PersonneReco | undefined;
  /** « Toi » pour moi, sinon le nom. */
  nom: (id: Id) => string;
  ouvrir: (o: Ouverte | null) => void;
  dire: (texte: string, de?: Id) => void;
  charger: (ids: readonly Id[]) => Promise<boolean>;
  reagir: (id: Id, valeur: Reaction | null) => void;
  ecrire: (id: Id, texte: string) => void;
  effacer: (id: Id, motId: Id) => void;
  retirer: (id: Id) => Promise<void>;
  /** Rend le message d'erreur, ou null si c'est parti. */
  ajouter: (r: NouvelleReco) => Promise<string | null>;
  changerMoment: (verbe: Verbe, cle: string | null) => Promise<string | null>;
  noterMoment: (de: Id, verbe: Verbe) => Promise<void>;
  prendreService: (s: Service) => void;
  /** Retenu sur l'appareil : l'appli peut être sur le téléphone et pas sur l'ordinateur. */
  stremio: Stremio | null;
  importer: (id: Id) => void;
  deconnecter: () => void;
};

export const ContexteRecos = createContext<Magasin | null>(null);

export function useRecos(): Magasin {
  const m = use(ContexteRecos);
  if (!m) throw new Error("useRecos : hors de la page Recos.");
  return m;
}

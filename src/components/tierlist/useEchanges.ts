"use client";

import { useState } from "react";
import type { EchangeDTO, PageTierlistDTO, ReactionTierlist } from "@/lib/tierlist";
import type { Resultat } from "@/lib/types";
import { ecrireMotTierlist, effacerMotTierlist, reagirTierlist } from "@/server/tierlist/actions";

const VIDE: EchangeDTO = { reactions: [], mots: [] };

/** Les réactions et les mots de la page : montrés tout de suite, envoyés ensuite, remis comme avant si l'envoi échoue. */
export function useEchanges(page: PageTierlistDTO) {
  const [echanges, setEchanges] = useState(page.echanges);
  const [erreur, setErreur] = useState<string | null>(null);
  const { id } = page.tierlist;
  const { moi } = page;

  const changer = (cible: string, f: (e: EchangeDTO) => EchangeDTO) => setEchanges((x) => ({ ...x, [cible]: f(x[cible] ?? VIDE) }));
  async function envoyer<T>(action: () => Promise<Resultat<T>>, defaire: () => void): Promise<T | null> {
    setErreur(null);
    const r = await action().catch(() => null);
    if (r?.ok) return r.donnees;
    defaire();
    setErreur(r?.message ?? "L'envoi n'a pas marché. Réessaie.");
    return null;
  }
  const poser = (cible: string, valeur: ReactionTierlist | null) =>
    changer(cible, (e) => ({ ...e, reactions: [...(valeur && moi ? [{ de: moi, valeur }] : []), ...e.reactions.filter((r) => r.de.id !== moi?.id)] }));

  return {
    erreur,
    de: (cible: string) => echanges[cible] ?? VIDE,
    reagir(cible: string, valeur: ReactionTierlist | null) {
      const avant = echanges[cible]?.reactions.find((r) => r.de.id === moi?.id)?.valeur ?? null;
      poser(cible, valeur);
      void envoyer(() => reagirTierlist(id, cible, valeur), () => poser(cible, avant));
    },
    async ecrire(cible: string, texte: string) {
      if (!moi) return;
      const attente = `attente-${crypto.randomUUID()}`;
      changer(cible, (e) => ({ ...e, mots: [...e.mots, { id: attente, de: moi, texte }] }));
      const fait = await envoyer(() => ecrireMotTierlist(id, cible, texte), () => changer(cible, (e) => ({ ...e, mots: e.mots.filter((m) => m.id !== attente) })));
      if (fait) changer(cible, (e) => ({ ...e, mots: e.mots.map((m) => (m.id === attente ? { ...m, id: fait.id } : m)) }));
    },
    effacer(cible: string, motId: string) {
      const avant = echanges[cible]?.mots ?? [];
      changer(cible, (e) => ({ ...e, mots: e.mots.filter((m) => m.id !== motId) }));
      void envoyer(() => effacerMotTierlist(motId), () => changer(cible, (e) => ({ ...e, mots: avant })));
    },
  };
}
export type Echanges = ReturnType<typeof useEchanges>;

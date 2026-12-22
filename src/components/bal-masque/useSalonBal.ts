"use client";

import { useCallback, useEffect, useState } from "react";
import type { GesteBal, OuvertureBal, VueBal } from "@/lib/bal-masque/salon";
import type { Resultat } from "@/lib/types";

export type ReponseBal = Resultat<{ moi?: string; idee?: string }>;
export type Agir = (g: GesteBal) => Promise<ReponseBal>;

async function poster<T>(adresse: string, corps: unknown): Promise<Resultat<T>> {
  try {
    const r = await fetch(adresse, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
    return (await r.json()) as Resultat<T>;
  } catch {
    return { ok: false, erreur: "INVALIDE", message: "Pas de réseau. Réessaie." };
  }
}
export const ouvrirBal = (o: OuvertureBal) => poster<{ code: string }>("/api/bal-masque", o);
export const envoyerBal = (code: string, g: GesteBal) => poster<{ moi?: string; idee?: string }>(`/api/bal-masque/${code}`, g);

/** Ce que le serveur dit de la partie, au fil de l'eau. `ecart` : son horloge moins la nôtre, pour le minuteur. */
export type Recu = { vue: VueBal; ecart: number };

/** Suit un salon (`code` null : aucun) et lui envoie nos gestes. `ferme` : il n'existe plus. */
export function useSalonBal(code: string | null) {
  const [recu, setRecu] = useState<Recu | null>(null);
  const [fermeCode, setFerme] = useState<string | null>(null);
  useEffect(() => {
    if (!code) return;
    const flux = new EventSource(`/api/bal-masque/${code}/flux`);
    flux.onmessage = (e) => {
      const vue = JSON.parse(e.data) as VueBal;
      setRecu({ vue, ecart: vue.maintenant - Date.now() });
    };
    flux.onerror = () => {
      if (flux.readyState === EventSource.CLOSED) setFerme(code);
    };
    return () => {
      flux.close();
      setRecu(null);
    };
  }, [code]);
  const agir = useCallback<Agir>(
    async (g) => {
      if (!code) return { ok: false, erreur: "INTROUVABLE", message: "Cette partie est finie." };
      const r = await envoyerBal(code, g);
      if (!r.ok && r.erreur === "INTROUVABLE") setFerme(code);
      return r;
    },
    [code],
  );
  return { recu: recu?.vue.code === code ? recu : null, ferme: !!code && fermeCode === code, agir };
}

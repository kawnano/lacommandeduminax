"use client";

import { useEffect, useEffectEvent, useState } from "react";
import type { Resultat } from "@/lib/types";
import { suivreFlux } from "./flux";

/** Suit le flux d'un salon tant que `adresse` est là. Renvoie vrai quand la connexion est perdue : à montrer avec `<Coupure />`. */
export function useFlux(adresse: string | null, recu: (donnees: string) => void, ferme: () => void): boolean {
  const [coupe, setCoupe] = useState(false);
  const surRecu = useEffectEvent(recu);
  const surFerme = useEffectEvent(ferme);
  useEffect(() => {
    if (!adresse) return;
    const arreter = suivreFlux(adresse, { recu: (d) => surRecu(d), ferme: () => surFerme(), coupe: setCoupe });
    return () => {
      arreter();
      setCoupe(false);
    };
  }, [adresse]);
  return coupe;
}

/** Avec un compte, on entre tout seul. Le réseau peut manquer à ce moment-là : on réessaie, l'écran n'a pas de bouton. */
export function useEntrerSeul(actif: boolean, entrer: () => Promise<Resultat<unknown>>, { entre, ferme, complet, erreur }: { entre: () => void; ferme: () => void; complet?: () => void; erreur: (texte: string | null) => void }) {
  const essayer = useEffectEvent(entrer);
  const finir = useEffectEvent((r: Resultat<unknown>): boolean => {
    if (r.ok) {
      erreur(null);
      entre();
    } else if (r.erreur === "INTROUVABLE") ferme();
    else if (r.erreur === "INTERDIT" && complet) complet();
    else erreur(r.message);
    // « INVALIDE » : la réponse n'est pas arrivée jusqu'ici (un membre n'a rien à remplir).
    return r.ok || r.erreur !== "INVALIDE";
  });
  useEffect(() => {
    if (!actif) return;
    let fini = false;
    let suite: ReturnType<typeof setTimeout> | undefined;
    const essai = async () => {
      const r = await essayer();
      if (!fini && !finir(r)) suite = setTimeout(essai, 3_000);
    };
    void essai();
    return () => {
      fini = true;
      clearTimeout(suite);
    };
  }, [actif]);
}

export function Coupure({ oui }: { oui: boolean }) {
  return oui ? (
    <div className="j-coupure" role="status">
      Connexion perdue. On réessaie…
    </div>
  ) : null;
}

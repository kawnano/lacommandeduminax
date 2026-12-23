"use client";

import { useRouter } from "next/navigation";
import type { Resultat } from "@/lib/types";
import { useDepart } from "@/components/jeux/useDepart";
import { Jouet } from "@/components/site/Jouet";

/** Ouvre un salon de La balance et y entre. Sans réponse du serveur, `echec` reçoit le message (l'accueil mène alors à /jouer). */
export function CreerSalon({ className, echec, children = <><Jouet nom="manette" />Créer un salon</> }: { className: string; echec: (message: string) => void; children?: React.ReactNode }) {
  const router = useRouter();
  const { enCours: cree, commencer, renoncer } = useDepart();
  return (
    <button
      type="button"
      className={className}
      aria-busy={cree}
      disabled={cree}
      onClick={async () => {
        commencer();
        try {
          const r = (await (await fetch("/api/salons", { method: "POST" })).json()) as Resultat<{ code: string }>;
          if (r.ok) return router.push(`/jouer/${r.donnees.code}`);
          echec(r.message);
        } catch {
          echec("Réseau coupé. Réessaie.");
        }
        renoncer();
      }}
    >
      {children}
    </button>
  );
}

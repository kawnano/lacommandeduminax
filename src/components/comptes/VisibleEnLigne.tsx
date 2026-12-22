"use client";

import { useId, useOptimistic, useState, useTransition } from "react";
import { reglerVisibilite } from "@/server/actions/comptes";
import { relirePresence } from "@/components/site/presence";

/** L'interrupteur « Visible en ligne » (docs/design/en-ligne/README.md) : allumé par défaut ; éteint, on ne voit plus les autres non plus. */
export function VisibleEnLigne({ visible }: { visible: boolean }) {
  const note = useId();
  const [montre, montrer] = useOptimistic(visible);
  const [, demarrer] = useTransition();
  const [erreur, setErreur] = useState(false);
  return (
    <div className="visible-en-ligne">
      <button
        type="button"
        role="switch"
        aria-checked={montre}
        aria-describedby={note}
        className="bascule"
        onClick={() =>
          demarrer(async () => {
            montrer(!montre);
            const r = await reglerVisibilite(!montre).catch(() => null);
            setErreur(!r?.ok);
            if (r?.ok) relirePresence();
          })
        }
      >
        Visible en ligne
        <i aria-hidden="true" />
      </button>
      <p id={note} role={erreur ? "alert" : undefined} className="petit doux">
        {erreur ? "Pas enregistré. Réessaie." : "Éteint, tu ne vois plus les autres."}
      </p>
    </div>
  );
}

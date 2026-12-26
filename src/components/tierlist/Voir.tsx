import type { ReactNode } from "react";

type Proprietes = { nom: string; titre: string; repartie?: string | null; reagir?: ReactNode; children: ReactNode };

/** À côté de l'ardoise, en ouvrant la tierlist d'un ami : qui l'a faite, sur quoi, de quoi réagir, et ce qu'on peut faire ensuite (`children`). */
export function Voir({ nom, titre, repartie, reagir, children }: Proprietes) {
  return (
    <div className="tl-cote">
      <div className="tl-entete-fini" aria-live="polite">
        <h1 className="tl-titre">{nom}</h1>
        {/* Ce que répond l'ami prend un instant la place du titre, sans rien déplacer. */}
        <p className="doux petit" data-dit={repartie ?? undefined}>
          <span>{titre}</span>
        </p>
      </div>
      {reagir}
      <div className="tl-actions">{children}</div>
    </div>
  );
}

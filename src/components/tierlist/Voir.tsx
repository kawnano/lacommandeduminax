import type { ReactNode } from "react";

/** À côté de l'ardoise, en ouvrant la tierlist d'un ami : qui l'a faite, sur quoi, et ce qu'on peut en faire ensuite (`children`). */
export function Voir({ nom, titre, children }: { nom: string; titre: string; children: ReactNode }) {
  return (
    <div className="tl-cote">
      <div className="tl-entete-fini" aria-live="polite">
        <h1 className="tl-titre">{nom}</h1>
        <p className="doux petit">{titre}</p>
      </div>
      <div className="tl-actions">{children}</div>
    </div>
  );
}

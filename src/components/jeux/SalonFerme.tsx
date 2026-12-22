import Link from "next/link";
import { Icone } from "@/components/ui/Icone";

/**
 * Le salon n'est plus là : on dit pourquoi, de la même façon dans tous les jeux, et on repart.
 * `entre` : on y était, il a fermé ; sinon, le code ne mène nulle part (faux, ou salon fermé depuis).
 */
export function SalonFerme({ entre, nouveau, texte, classeTitre = "bl-titre" }: { entre: boolean; /** Où en ouvrir un autre. */ nouveau: string; texte: string; classeTitre?: string }) {
  return (
    <div className="bl-centre j-ferme">
      <h1 className={classeTitre}>{entre ? "La partie est finie" : "Ce code n'existe plus"}</h1>
      <p className="max-w-[17rem] text-center">{entre ? "Le salon a fermé." : "Vérifie les lettres, ou demande un nouveau lien."}</p>
      <Link href={nouveau} className="bouton">
        {texte}
      </Link>
      <Link href="/jeux" className="bouton second">
        <Icone nom="gauche" />
        Tous les jeux
      </Link>
    </div>
  );
}

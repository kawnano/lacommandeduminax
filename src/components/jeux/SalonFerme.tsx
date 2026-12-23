import Link from "next/link";
import { SaisieCode } from "@/components/jeux/accueil";
import { Icone } from "@/components/ui/Icone";

/** Pourquoi on n'est pas dans le salon : on y était et il a fermé, il est plein, ou le code ne mène nulle part (faux, ou salon fermé depuis). */
const RAISONS = {
  fini: ["La partie est finie", "Le salon a fermé."],
  complet: ["Ce salon est complet", "Toutes les places sont prises."],
  inconnu: ["Ce code n'existe plus", "Vérifie les lettres, ou demande un nouveau lien."],
} as const;

/** Le salon n'est pas là pour nous : on dit pourquoi, de la même façon dans tous les jeux, et on repart. Un code faux se corrige sur place. */
export function SalonFerme({ raison, code = "", nouveau, texte, classeTitre = "bl-titre" }: { raison: keyof typeof RAISONS; code?: string; /** Où en ouvrir un autre ; sans jeu connu, rien. */ nouveau?: string; texte?: string; classeTitre?: string }) {
  const [titre, phrase] = RAISONS[raison];
  return (
    <div className="bl-centre j-ferme">
      <h1 className={classeTitre}>{titre}</h1>
      <p className="max-w-[17rem] text-center">{phrase}</p>
      {raison === "inconnu" && <SaisieCode depart={code} />}
      {nouveau && (
        <Link href={nouveau} className="bouton">
          {texte}
        </Link>
      )}
      <Link href="/jeux" className="bouton second">
        <Icone nom="gauche" />
        Tous les jeux
      </Link>
    </div>
  );
}

import Link from "next/link";
import type { CodeErreur } from "@/lib/types";
import { LienEntree } from "@/components/comptes/LienEntree";
import { Icone } from "./Icone";

/**
 * Une lecture refusée : la phrase, et la suite logique (se connecter, revenir à l'accueil).
 * `titre` : quand l'erreur prend toute la page, le titre de la page, et le bloc se pose au milieu de la hauteur.
 * `retour` : où repartir, sur un écran sans menu.
 */
export function Erreur({ erreur, message, titre, pleine = Boolean(titre), retour }: { erreur: CodeErreur; message: string; titre?: string; /** Le titre est déjà écrit au-dessus. */ pleine?: boolean; retour?: string }) {
  const classe = pleine ? "vide vide-page" : "vide";
  const h1 = titre && <h1 className="titre-page">{titre}</h1>;
  // Ne pas être connecté est normal (visiteur) : pas d'alerte, juste les deux portes d'entrée.
  if (erreur === "NON_CONNECTE") {
    return (
      <div className={classe}>
        {h1}
        <p className="doux">{message}</p>
        <LienEntree vers="/connexion" className="bouton">
          Se connecter
        </LienEntree>
        <LienEntree vers="/inscription" className="bouton texte">
          Créer mon compte
        </LienEntree>
        {retour && (
          <Link href={retour} className="bouton texte">
            Retour
          </Link>
        )}
      </div>
    );
  }
  return (
    <div className={classe}>
      {h1}
      <p className="erreur">
        <Icone nom="alerte" />
        {message}
      </p>
      <Link href={retour ?? "/"} className="bouton second">
        {retour ? "Retour" : "Retour à l'accueil"}
      </Link>
    </div>
  );
}

/** Message d'erreur d'un formulaire : couleur d'alerte, icône et phrase (jamais du rouge). */
export function MessageErreur({ texte, id }: { texte: string | null | undefined; id?: string }) {
  return (
    <p id={id} role="alert" className="erreur min-h-5">
      {texte && (
        <>
          <Icone nom="alerte" />
          {texte}
        </>
      )}
    </p>
  );
}

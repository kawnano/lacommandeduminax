import { aSonEnseigne, imageSoir } from "@/components/jungles/decors";

const ROMAINS = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/**
 * Le nom d'une édition en lettres d'enseigne, comme sur l'affiche 2026 : « THE JUNGLES », un tampon rond avec le
 * numéro de l'édition en chiffres romains posé sur le coin du titre (II pour la 2e, choix A du PO le 17/12 ;
 * rien pour la 1re), et l'année sur son étiquette.
 * `enseigne` : sur l'affiche, le titre est l'image en ampoules (docs/design/jungles-habillage/README.md).
 * Les lecteurs d'écran entendent « The Jungles 2026, 2e édition ».
 */
export function NomEdition({
  nom,
  annee,
  numero,
  Balise = "h2",
  id,
  enseigne = false,
}: {
  nom: string;
  annee: number;
  numero?: number | null;
  Balise?: "h1" | "h2" | "b";
  id?: string;
  enseigne?: boolean;
}) {
  const mots = nom.split(" ");
  const dernier = mots.pop() ?? "";
  const tampon = numero && numero >= 2 ? (ROMAINS[numero] ?? String(numero)) : "";
  const image = enseigne && aSonEnseigne(nom);
  return (
    <span className="nom-edition">
      <Balise id={id} className="affiche-nom">
        {image && (
          <picture>
            <source type="image/avif" srcSet={imageSoir("enseigne", "avif")} />
            <img className="enseigne" src={imageSoir("enseigne")} alt="" width={900} height={260} fetchPriority="high" draggable={false} />
          </picture>
        )}
        <span className={image ? "cache" : undefined}>{mots.length ? `${mots.join(" ")} ` : ""}</span>
        <span className="nom-edition-fin">
          <span className={image ? "cache" : undefined}>{dernier}</span>
          {tampon && (
            <span className="nom-edition-tampon" aria-hidden="true">
              <span>{tampon}</span>
            </span>
          )}
        </span>
        <span className="cache">
          {" "}
          {annee}
          {numero ? `, ${numero === 1 ? "1re" : `${numero}e`} édition` : ""}
        </span>
      </Balise>
      <span className="affiche-annee" aria-hidden="true">
        {annee}
      </span>
    </span>
  );
}

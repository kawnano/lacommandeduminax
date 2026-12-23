import type { ReactNode } from "react";
import { imageSite } from "@/lib/images";

/**
 * L'objet des awards : une assiette et sa cloche de service.
 * Ouverte, on voit ce qui est posé dessus (`children`) ; fermée, c'est secret.
 * Décor seulement : ce qui compte est dit par le texte autour.
 * `grande` : pour le diaporama. Sinon, les images légères du téléphone.
 */
export function Cloche({
  ferme = false,
  grande = false,
  className = "",
  children,
}: {
  ferme?: boolean;
  grande?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const taille = grande ? 960 : 480;
  return (
    <div className={`service${grande ? " grande" : ""} ${className}${ferme ? " ferme" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite */}
      <img src={imageSite(`/awards/assiette-${taille}.webp`)} alt="" className="assiette" />
      {children}
      {/* eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite */}
      <img src={imageSite(`/awards/cloche-${taille}.webp`)} alt="" className="cloche" />
    </div>
  );
}

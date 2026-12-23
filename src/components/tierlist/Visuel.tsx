/* eslint-disable @next/next/no-img-element -- images déjà à la bonne taille (portraits en 3 tailles, pochettes relayées par notre serveur) */
import { TEINTES_MOTS, aUneTete, type CarteDTO } from "@/lib/tierlist";
import { portrait } from "./portrait";

/**
 * L'image d'une carte : le portrait de la figurine, la pochette, ou le titre en gros sur sa couleur.
 * `affiche` : la largeur à l'écran du portrait (attribut sizes), pour charger la bonne taille.
 * `tot` : chargé tout de suite et avant le reste (portrait visible dès l'arrivée sur la page), sinon à l'approche.
 */
export function Visuel({ carte, grand = false, affiche, tot = false, className = "" }: { carte: Pick<CarteDTO, "genre" | "titre" | "figurine" | "image" | "teinte">; grand?: boolean; affiche?: string; tot?: boolean; className?: string }) {
  if (aUneTete(carte) && carte.figurine) {
    const taille = grand ? 176 : 96;
    return <img className={`tl-tete ${className}`} {...portrait(carte.figurine)} sizes={affiche ?? (grand ? "10rem" : "3rem")} alt="" width={taille} height={taille} loading={tot ? "eager" : "lazy"} fetchPriority={tot ? "high" : undefined} decoding="async" />;
  }
  if (carte.genre === "oeuvre" && carte.image) {
    return <img className={className} src={carte.image} alt="" width={grand ? 300 : 100} height={grand ? 300 : 100} loading="lazy" decoding="async" />;
  }
  // Sans image : le titre en gros au milieu, d'autant plus gros qu'il est court.
  const [fond, texte] = TEINTES_MOTS[carte.teinte] ?? TEINTES_MOTS[0];
  const n = carte.titre.length;
  const mot = Math.max(...carte.titre.split(/\s+/).map((m) => m.length));
  // Le mot le plus long tient sur sa ligne, tant que la carte est assez grande (jamais sous 11 px : tierlist.css).
  const taille = Math.min(n <= 5 ? 30 : n <= 9 ? 22 : n <= 16 ? 17 : n <= 40 ? 13 : 11, Math.round(1400 / mot) / 10);
  return (
    <span className={`tl-mot ${className}`} style={{ background: fond, color: texte, ["--t" as string]: `${taille}cqmin` }} lang="fr">
      <span>{carte.titre}</span>
    </span>
  );
}

/** Le nom d'une personne ajoutée, sous sa tête : deux personnes peuvent porter la même figurine. Un membre se reconnaît sans. */
export function NomSousTete({ carte }: { carte: Pick<CarteDTO, "genre" | "titre"> }) {
  return carte.genre === "personne" ? (
    <span className="tl-nom" aria-hidden="true">
      {carte.titre}
    </span>
  ) : null;
}

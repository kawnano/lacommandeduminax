import { imageSite } from "@/lib/images";
/** Les illustrations en relief du menu (docs/design/navigation/), servies par notre serveur. */
export type NomJouet = "maison" | "trophee" | "manette" | "reglages" | "liste" | "bazar" | "inviter" | "recos";

export function Jouet({ nom, className = "" }: { nom: NomJouet; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- petite image fixe servie par notre serveur
  return <img src={imageSite(`/menu/${nom}.webp`)} alt="" width={160} height={160} decoding="async" draggable={false} className={`jouet ${className}`.trim()} />;
}

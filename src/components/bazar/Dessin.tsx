import type { Objet } from "@/lib/bazar";
import { imageBande } from "@/lib/figurines";

/** Un objet du Bazar en image : le compagnon en petit, ou l'aura seule. `tot` : visible dès l'arrivée, chargé avant le reste. */
export function Dessin({ objet, tot = false }: { objet: Objet; tot?: boolean }) {
  if (objet.rayon === "aura") return <i className="aura" data-aura={objet.id} aria-hidden="true" />;
  // eslint-disable-next-line @next/next/no-img-element -- image fixe servie par notre serveur
  return <img src={imageBande(`/bande/entiere/${objet.id}.webp`)} alt="" width={480} height={640} loading={tot ? "eager" : "lazy"} fetchPriority={tot ? "high" : undefined} decoding="async" draggable={false} />;
}

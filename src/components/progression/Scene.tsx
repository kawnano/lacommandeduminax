/* eslint-disable @next/next/no-img-element -- figurines, images fixes servies par notre serveur */
import { FIGURINES, FIGURINE_BASE, enPied, portraitFigurine } from "@/lib/figurines";
import { TENUE_VIDE, type Tenue } from "@/lib/bazar";

/** Les figurines qui ont une image en pied. Une figurine faite dans l'atelier, ou une spéciale sans image, montre son portrait. */
const EN_PIED = new Set([...FIGURINES, FIGURINE_BASE, "fee"]);

/** La figurine sur son socle, dans la lumière, avec ce qu'elle porte : l'aura derrière, le compagnon devant. Pour l'œil seulement. */
export function Scene({ figurine, tenue = TENUE_VIDE, className = "" }: { figurine: string; tenue?: Tenue; className?: string }) {
  const pied = EN_PIED.has(figurine);
  return (
    <div className={`scene ${className}`.trim()} aria-hidden="true">
      <i className="scene-socle" />
      {tenue.aura && <i key={tenue.aura} className="aura" data-aura={tenue.aura} />}
      <img className="scene-figurine" {...(pied ? enPied(figurine) : { src: portraitFigurine(figurine, 512) })} alt="" loading="lazy" data-portrait={!pied || undefined} draggable={false} />
      {tenue.compagnon && <img key={tenue.compagnon} className="scene-ami" {...enPied(tenue.compagnon)} alt="" loading="lazy" draggable={false} />}
    </div>
  );
}

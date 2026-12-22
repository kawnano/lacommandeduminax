/* eslint-disable @next/next/no-img-element -- portrait fixe servi par notre serveur */
import "@/styles/tierlist.css";
import Link from "next/link";
import { portraitFigurine } from "@/lib/figurines";
import { Planche } from "@/components/tierlist/Planche";
import { Icone } from "@/components/ui/Icone";
import { vitrine } from "@/server/lecture/edition";
import { mesRecaps } from "@/server/lecture/recap";
import { mesTierlists } from "@/server/tierlist/lecture";

/** Mes souvenirs : un récap par édition où j'ai répondu (celle en cours attend sa cérémonie), les Tierlist que j'ai créées, et de quoi en créer une. */
export async function Souvenirs({ figurine }: { figurine: string }) {
  const [r, courante, t] = await Promise.all([mesRecaps(), vitrine(), mesTierlists()]);
  const recaps = r.ok ? r.donnees : [];
  const attend = courante && courante.phase !== "publiee" && !recaps.some((e) => e.editionId === courante.id) ? courante : null;
  return (
    <ul className="loge-souvenirs">
      {recaps.map((e) => (
        <li key={e.editionId}>
          <Link href={`/recap/${encodeURIComponent(e.editionId)}?depuis=profil`} className="loge-affichette" aria-label={`Mon récap ${e.nom}`}>
            <b>The Jungles</b>
            <img src={portraitFigurine(figurine, 256)} alt="" width={96} height={96} loading="lazy" />
            <i>{e.annee}</i>
            <small>Mon récap</small>
          </Link>
        </li>
      ))}
      {attend && (
        <li>
          <span className="loge-affichette" data-attend>
            <b>The Jungles</b>
            <i>{attend.annee}</i>
            <small>Récap après la cérémonie</small>
          </span>
        </li>
      )}
      {(t.ok ? t.donnees : []).map((x) => (
        <li key={x.id}>
          <Planche t={x} parMoi={false} />
        </li>
      ))}
      <li>
        <Link href="/tierlist/creer" className="loge-creer" prefetch={false}>
          <Icone nom="plus" />
          <b>Créer une Tierlist</b>
        </Link>
      </li>
    </ul>
  );
}

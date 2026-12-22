/* eslint-disable @next/next/no-img-element -- portrait fixe servi par notre serveur */
import "@/styles/tierlist.css";
import Link from "next/link";
import { portraitFigurine } from "@/lib/figurines";
import { Planche } from "@/components/tierlist/Planche";
import { Jouet } from "@/components/site/Jouet";
import { Icone } from "@/components/ui/Icone";
import { historique, vitrine } from "@/server/lecture/edition";
import { mesRecaps } from "@/server/lecture/recap";
import { mesTierlists } from "@/server/tierlist/lecture";

/** Mes souvenirs : un récap par édition où j'ai répondu (celle en cours attend sa cérémonie), les Tierlist que j'ai créées, et de quoi en créer une. */
export async function Souvenirs({ figurine }: { figurine: string }) {
  const [r, courante, t, h] = await Promise.all([mesRecaps(), vitrine(), mesTierlists(), historique()]);
  const recaps = r.ok ? r.donnees : [];
  const attend = courante && courante.phase !== "publiee" && !recaps.some((e) => e.editionId === courante.id) ? courante : null;
  // Les éditions finies sans réponse de ma part ici (2025, jouée hors du site) : leur récap de tout le monde.
  const autres = (h.ok ? h.donnees : []).filter((e) => !recaps.some((x) => x.editionId === e.id));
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
      {autres.map((e) => (
        <li key={e.id}>
          <Link href={`/recap/bande/${encodeURIComponent(e.id)}`} className="loge-affichette" aria-label={`Le récap de tout le monde, ${e.nom} ${e.annee}`} prefetch={false}>
            <b>The Jungles</b>
            <Jouet nom="trophee" />
            <i>{e.annee}</i>
            <small>Le récap</small>
          </Link>
        </li>
      ))}
      {(t.ok ? t.donnees : []).map((x) => (
        <li key={x.id}>
          <Planche t={x} parMoi={false} />
        </li>
      ))}
      <li>
        <Link href="/tierlist/creer" className="loge-creer" prefetch={false}>
          <Icone nom="plus" />
          <b>Créer une tierlist</b>
        </Link>
      </li>
    </ul>
  );
}

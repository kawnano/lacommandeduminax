import "@/styles/tierlist.css";
import Link from "next/link";
import { teteFigurine } from "@/lib/tierlist";
import { Icone } from "@/components/ui/Icone";
import { mesTierlists } from "@/server/tierlist/lecture";
import { Planche } from "./Planche";

/** Profil : les tierlists que j'ai créées, en rangée, avec un aperçu des rangs pour en créer une. */
export async function MesTierlists() {
  const r = await mesTierlists();
  const liste = r.ok ? r.donnees : [];
  return (
    <section className="pf-partie" aria-labelledby="mes-tierlists">
      <h2 id="mes-tierlists" className="section">
        Mes Tierlists
      </h2>
      <div className="pf-rangee">
        <Link href="/tierlist/creer" className="pf-nouvelle-tierlist" prefetch={false}>
          <span className="pf-rangs" aria-hidden="true">
            {[
              ["S", "gobelin"],
              ["A", "chat", "nain"],
              ["B", "ours"],
            ].map(([rang, ...portraits]) => (
              <span key={rang}>
                <b>{rang}</b>
                {portraits.map((f) => (
                  // eslint-disable-next-line @next/next/no-img-element -- petites têtes du jeu
                  <img key={f} src={teteFigurine(f)} alt="" width={32} height={32} />
                ))}
              </span>
            ))}
            <span className="pf-ajout"><Icone nom="plus" /></span>
          </span>
          <b>Créer une tierlist</b>
        </Link>
        {liste.map((t) => (
          <Planche key={t.id} t={t} parMoi={false} />
        ))}
      </div>
    </section>
  );
}

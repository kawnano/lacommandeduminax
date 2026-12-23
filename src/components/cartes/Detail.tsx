import type { CarteDTO, TicketDTO } from "@/lib/types";
import { FIGURINES, imageBande } from "@/lib/figurines";
import { detailCandidat, nomCandidat } from "@/components/libelles";
import { Couverture } from "./Couverture";
import { Verrou } from "./icones";

const SecretLu = () => (
  <>
    <Verrou />
    <span className="cache">réponse secrète</span>
  </>
);

/** Le détail d'une carte : toutes les réponses du thème (le tiroir au téléphone, le panneau à droite à l'ordinateur). */
export function DetailCarte({ carte, ticket }: { carte: CarteDTO; ticket: TicketDTO }) {
  if (carte.fermee) return <p className="kc-vide">Rien à voir avant la cérémonie.</p>;
  if (carte.resume) return <Ticket ticket={ticket} />;
  if (!carte.details.length) return <p className="kc-vide">Tout est sur la carte.</p>;
  return (
    <div className="kc-det">
      {carte.details.map((d, k) => (
        <section key={k} data-secret={d.secret ? "" : undefined}>
          <h3>
            {d.libelle}
            {d.secret && <SecretLu />}
          </h3>
          {d.oeuvres.length > 0 && (
            <ul>
              {d.oeuvres.map((o) => {
                const sous = detailCandidat(o.candidat);
                return (
                  <li key={o.candidat.cle}>
                    <Couverture oeuvre={o} mini />
                    <div>
                      <div className="kc-n">{nomCandidat(o.candidat)}</div>
                      {sous && <div className="kc-s">{sous}</div>}
                      {o.autres !== null && <div className="kc-s">{o.autres ? `${o.autres} ${o.autres > 1 ? "autres l'ont" : "autre l'a"} aussi proposé` : "Rien qu'à toi"}</div>}
                    </div>
                    {o.marque && <span className={`kc-tag${o.marque.or ? " kc-or" : ""}`}>{o.marque.texte}</span>}
                  </li>
                );
              })}
            </ul>
          )}
          {d.puces.length > 0 && (
            <ul className="kc-puces">
              {d.puces.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}
          {d.texte && <div className="kc-n">{d.texte}</div>}
        </section>
      ))}
    </div>
  );
}

/** Le ticket de La Commande du Minax : chaque réponse, ligne par ligne, avec les totaux. Le détail de la carte de l'année. */
export function Ticket({ ticket, cacherSecrets = false }: { ticket: TicketDTO; cacherSecrets?: boolean }) {
  return (
    <div className="kc-ticket">
      <div className="kc-t-tete">
        <b>La Commande du Minax</b>
        <span>{ticket.titre}</span>
      </div>
      <div className="kc-t-meta">
        {ticket.infos.map((i) => (
          <span key={i.libelle} style={{ display: "contents" }}>
            <span>{i.libelle}</span>
            <b>{i.valeur}</b>
          </span>
        ))}
      </div>
      {ticket.sections.map((s) => (
        <section key={s.nom}>
          <h3>
            {s.nom}
            <span>{s.lignes.length}</span>
          </h3>
          {s.lignes.map((l, k) => (
            <div className="kc-tl" key={k} data-secret={l.secret ? "" : undefined}>
              <span className="kc-k">{l.libelle}</span>
              <span className="kc-pts" />
              <span className="kc-v">
                {l.secret && (
                  <>
                    <SecretLu />{" "}
                  </>
                )}
                {cacherSecrets && l.secret ? "Secret" : l.valeur}
                {l.sous && !(cacherSecrets && l.secret) && <em> {l.sous}</em>}
                {l.marque && <span className={`kc-m${l.marque.or ? "" : " kc-l"}`}>{l.marque.texte}</span>}
              </span>
            </div>
          ))}
        </section>
      ))}
      <div className="kc-tot">
        {ticket.totaux.map((t) => (
          <div className="kc-tl" key={t.libelle}>
            <span className="kc-k">{t.libelle}</span>
            <span className="kc-pts" />
            <span className="kc-v">{t.valeur}</span>
          </div>
        ))}
        <div className="kc-tl kc-gros">
          <span>{ticket.grand.libelle}</span>
          <span className="kc-pts" />
          <span className="kc-v">{ticket.grand.valeur}</span>
        </div>
      </div>
      <div className="kc-t-pied">
        <div className="kc-tetes">
          {FIGURINES.map((t) => (
            // eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite
            <img key={t} src={imageBande(`/bande/tetes/${t}.webp`)} alt="" width={26} height={26} loading="lazy" />
          ))}
        </div>
        Merci, à l&apos;année prochaine.
        <br />
        lacommandeduminax.com
      </div>
    </div>
  );
}

"use client";

import { listeNoms, type Comparaison, type PageTierlistDTO, type PersonneDTO, type Places, type TierlistDTO } from "@/lib/tierlist";
import { portrait } from "./portrait";
import { Visuel } from "./Visuel";

/** La tête d'une personne ; sans figurine, sa première lettre. */
export function Tete({ personne }: { personne: PersonneDTO }) {
  // eslint-disable-next-line @next/next/no-img-element -- portrait déjà à la bonne taille
  return personne.figurine ? <img className="tl-tete" {...portrait(personne.figurine)} sizes="44px" alt="" width={44} height={44} /> : <span className="tl-moy">{personne.nom.trim().charAt(0).toUpperCase()}</span>;
}

type Props = { page: PageTierlistDTO; t: TierlistDTO; comparaison: Comparaison; places: Places; vue: string; voir: (vue: string) => void };

/** À côté de l'ardoise, pendant qu'on compare : qui on regarde, et ce qui en ressort (le débat, ton jumeau, vos écarts). */
export function Comparer({ page, t, comparaison, places, vue, voir }: Props) {
  const moi = page.moi;
  const ami = page.autres.find((a) => a.personne.id === vue);
  const { debat, sansComplexe, proches } = comparaison;
  const carteDebat = debat && t.cartes.find((c) => c.id === debat.carteId);
  const jumeau = proches[0];
  const oppose = proches.length > 1 ? proches.at(-1) : undefined;
  const pareil = ami && proches.find((p) => p.personne.id === ami.personne.id)?.pareil;
  const ecart = (id: string) => Math.abs(places[id] - ami!.places[id]);
  const ecarts = ami
    ? t.cartes
        .filter((c) => places[c.id] !== undefined && ami.places[c.id] !== undefined && ecart(c.id))
        .sort((a, b) => ecart(b.id) - ecart(a.id))
        .slice(0, 3)
    : [];

  return (
    <div className="tl-cote">
      <h1 className="tl-titre">{ami ? ami.personne.nom : vue === moi?.id ? "Toi" : "Tout le monde"}</h1>
      <p className="doux petit">{ami ? <span>{pareil === undefined ? "Pastille : là où tu l'as mise" : `${pareil} % pareil · pastille : là où tu l'as mise`}</span> : vue === moi?.id ? t.titre : <span>Moyenne de {comparaison.nb} tierlists</span>}</p>
      <div className="tl-qui" role="group" aria-label="Voir">
        <button type="button" className="bouton second" aria-pressed={!ami && vue !== moi?.id} onClick={() => voir("bande")}>
          Moyenne
        </button>
        {moi && (
          <button type="button" className="bouton second" aria-pressed={vue === moi.id} onClick={() => voir(moi.id)}>
            Toi
          </button>
        )}
      </div>
      {ami ? (
        <section className="tl-verdicts" aria-label="Vos plus gros écarts">
          {ecarts.length ? (
            ecarts.map((c, i) => (
              <div key={c.id} className="tl-verdict">
                <span className="tl-v">
                  <Visuel carte={c} />
                </span>
                <span>
                  <small>{i ? c.titre : "Vos plus gros écarts"}</small>
                  <b>
                    {i ? "" : `${c.titre} : `}toi {t.lignes[places[c.id]]}, {ami.personne.nom} {t.lignes[ami.places[c.id]]}
                  </b>
                </span>
              </div>
            ))
          ) : (
            <p className="tl-verdict tl-sans">Aucun écart. Inquiétant.</p>
          )}
        </section>
      ) : vue === moi?.id ? null : (
        <div className="tl-verdicts">
          {debat && carteDebat && (
            <div className="tl-verdict">
              <span className="tl-v">
                <Visuel carte={carteDebat} />
              </span>
              <span>
                <small>Le plus gros débat</small>
                <b>
                  {carteDebat.titre} : {t.lignes[debat.haut.ligne]} chez {listeNoms(debat.haut.qui, moi?.id)}, {t.lignes[debat.bas.ligne]} chez {listeNoms(debat.bas.qui, moi?.id)}
                </b>
              </span>
            </div>
          )}
          {[
            { quoi: "Ton jumeau", qui: jumeau },
            { quoi: "Ton opposé", qui: oppose },
          ].map(
            ({ quoi, qui }) =>
              qui && (
                <button key={quoi} type="button" className="tl-verdict" onClick={() => voir(qui.personne.id)}>
                  <span className="tl-v">
                    <Tete personne={qui.personne} />
                  </span>
                  <span>
                    <small>{quoi}</small>
                    <b>
                      {qui.personne.nom}, {qui.pareil} % pareil
                    </b>
                  </span>
                </button>
              ),
          )}
          {sansComplexe.length > 0 && (
            <div className="tl-verdict">
              <span className="tl-v">
                <Tete personne={sansComplexe[0]} />
              </span>
              <span>
                <small>Sans complexe</small>
                <b>
                  {listeNoms(sansComplexe, moi?.id)} {sansComplexe.length > 1 ? "se sont mis" : sansComplexe[0].id === moi?.id ? "t'es mis" : "s'est mis"} en {t.lignes[0]}
                </b>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

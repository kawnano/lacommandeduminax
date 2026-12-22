import type { LigneClassementDTO, PalmaresDTO, ResultatQuestionDTO, Valeur } from "@/lib/types";
import { detailCandidat, nomCandidat, texteReponse } from "@/components/libelles";
import { LigneCandidat, Pochette } from "@/components/jungles/Candidat";
import { Jouet } from "@/components/site/Jouet";
import { Icone } from "@/components/ui/Icone";
import { Infobulle } from "@/components/ui/Infobulle";
import { ParTheme } from "./ParTheme";
import { formatMoyenne, parTheme, pluriel, regrouperReponses, totauxUtiles } from "./resultats";

/** Le palmarès d'une édition, à lire sur téléphone. */
export function Palmares({ palmares }: { palmares: PalmaresDTO }) {
  // Les trophées d'abord : la page s'ouvre sur un gagnant, les thèmes sans vote (« Ton année ») ferment la marche.
  const parOrdre = parTheme(palmares);
  const aGagnant = (g: (typeof parOrdre)[number]) => g.resultats.some((r) => r.question.type === "categorie");
  const themes = [...parOrdre.filter(aGagnant), ...parOrdre.filter((g) => !aGagnant(g))];
  const predictions = palmares.predictionsPrecedentes ?? [];
  // Les prédictions de l'an dernier ferment le dernier thème : pas de pastille de plus sur la piste.
  const groupes = themes.map((g, i) => ({
    theme: g.theme,
    contenu: (
      <div className="resultats grid gap-8">
        {g.resultats.map((r) => (
          <Resultat key={r.question.id} r={r} />
        ))}
        {i === themes.length - 1 && predictions.length > 0 && (
          <section className="pile-serree">
            <h3 className="fort">Les prédictions de l&apos;an dernier</h3>
            <ul className="lignes">
              {predictions.map((p, k) => (
                <li key={k} className="ligne">
                  {p}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    ),
  }));
  return <ParTheme groupes={groupes} />;
}

function Resultat({ r }: { r: ResultatQuestionDTO }) {
  const sansChiffres = r.totaux && r.totaux.every((t) => t.nb === 0);
  // À points égaux, le rang vient du nombre de 1res places : on le dit quand ça se voit.
  // Les points partagés par des rangs différents : on y montre le nombre de 1res places qui a départagé.
  const egalites = new Set((r.classement ?? []).filter((l, i, tout) => tout.some((m, j) => j !== i && m.points === l.points && m.rang !== l.rang)).map((l) => l.points));
  const departage = egalites.size > 0;
  // Les réponses de chacun sont repliées quand un résumé est déjà affiché (moyenne ou totaux).
  const resume = r.moyenne !== undefined || (Boolean(r.totaux?.length) && !sansChiffres && totauxUtiles(r));
  const signees = (r.reponses ?? []).some((rep) => rep.membre !== null && rep.valeur.type !== "moment");
  const replier = resume && signees;
  return (
    <article className="pile-serree">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="fort">{r.question.titre}</h3>
        {r.nbReponses > 0 && (
          <span className="petit doux inline-flex shrink-0 items-center gap-1">
            {pluriel(r.nbReponses, r.question.type === "categorie" ? "vote" : "réponse")}
            {departage && <Infobulle texte="À points égaux, le plus de 1res places passe devant." libelle="Égalités de points" />}
          </span>
        )}
      </div>

      {r.classement && r.classement.some((l) => l.rang === 1) && (
        <ul className="gagnants">
          {r.classement
            .filter((l) => l.rang === 1)
            .map((l) => (
              <Gagnant key={l.candidat.cle} ligne={l} egalites={egalites} />
            ))}
        </ul>
      )}
      {r.classement && <Classement lignes={r.classement.filter((l) => l.rang > 1 && l.rang <= 3)} egalites={egalites} />}
      {r.classement && r.classement.some((l) => l.rang > 3) && (
        <details className="detail-reponses">
          <summary className="bouton texte">
            {voirLesAutres(r.classement.filter((l) => l.rang > 3).length)}
            <Icone nom="droite" />
          </summary>
          <Classement lignes={r.classement.filter((l) => l.rang > 3)} egalites={egalites} />
        </details>
      )}

      {r.totaux && sansChiffres && r.totaux.length === 1 && (
        // Archive (2025) : une seule réponse retenue (une note, un mot) s'écrit en grand, sans rang.
        <p className="section">{r.totaux[0].libelle}</p>
      )}
      {r.totaux && sansChiffres && r.totaux.length > 1 && (
        // Archive sans chiffres (2025) : l'ordre suffit ; un rang seulement pour les catégories.
        r.question.type === "categorie" ? (
          <ol className="lignes">
            {r.totaux.map((t, i) => (
              <li key={i} className="ligne" data-premier={i === 0 || undefined}>
                {i === 0 ? <Coupe dire /> : <b className="rang">{i + 1}</b>}
                <span>{t.libelle}</span>
              </li>
            ))}
          </ol>
        ) : (
          <ul className="lignes">
            {r.totaux.map((t, i) => (
              <li key={i} className="py-3">
                {i === 0 ? <b>{t.libelle}</b> : t.libelle}
              </li>
            ))}
          </ul>
        )
      )}

      {r.totaux && !sansChiffres && totauxUtiles(r) && (
        <ul className="pile-serree">
          {r.totaux.slice(0, 10).map((t, i) => {
            const max = Math.max(1, ...r.totaux!.map((x) => x.nb));
            return (
              <li key={i} className="grid gap-1">
                <div className="flex justify-between gap-3">
                  <span className="truncate">{t.libelle}</span>
                  <span className="doux shrink-0 tabular-nums">{t.nb}</span>
                </div>
                <span className="jauge" aria-hidden="true">
                  <span style={{ width: `${(t.nb / max) * 100}%` }} />
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {r.moyenne !== undefined && (
        <p>
          <span className="section">{formatMoyenne(r.moyenne)}</span> <span className="doux">/ 10 en moyenne</span>
        </p>
      )}

      {r.reponses && r.reponses.length > 0 && replier && (
        <details className="detail-reponses">
          <summary className="bouton texte">
            Voir le détail
            <Icone nom="droite" />
          </summary>
          <Reponses reponses={r.reponses} />
        </details>
      )}
      {r.reponses && r.reponses.length > 0 && !replier && <Reponses reponses={r.reponses} />}
    </article>
  );
}

function voirLesAutres(n: number): string {
  return n === 1 ? "Voir le suivant" : `Voir les ${n} suivants`;
}

/** Les points, et le nombre de 1res places quand il a départagé une égalité. */
function points(l: LigneClassementDTO, egalites: Set<number>): string {
  const p = pluriel(l.points, "pt");
  return egalites.has(l.points) ? `${p} · ${l.premiers} fois 1er` : p;
}

/** Le gagnant d'une catégorie : sa pochette en grand (ex æquo côte à côte). */
function Gagnant({ ligne, egalites }: { ligne: LigneClassementDTO; egalites: Set<number> }) {
  const detail = detailCandidat(ligne.candidat);
  return (
    <li className="gagnant">
      <Pochette candidat={ligne.candidat} nomEntier />
      <span className="grid min-w-0 gap-1">
        <span className="gagnant-rang">
          <Coupe />
          1er
        </span>
        <b className="section">{nomCandidat(ligne.candidat)}</b>
        {detail && <span className="doux">{detail}</span>}
        <span className="petit doux">{points(ligne, egalites)}</span>
      </span>
    </li>
  );
}

/** La coupe du premier, comme le trophée du menu. */
function Coupe({ dire }: { dire?: boolean }) {
  return (
    <span className="coupe">
      <Jouet nom="trophee" />
      {dire && <span className="cache">1er</span>}
    </span>
  );
}

/** Les suivants du classement, en lignes. */
function Classement({ lignes, egalites }: { lignes: LigneClassementDTO[]; egalites: Set<number> }) {
  if (!lignes.length) return null;
  return (
    <ol className="lignes">
      {lignes.map((l) => (
        <li key={l.candidat.cle} className="ligne">
          <b className="rang" aria-label={`Rang ${l.rang}`}>
            {l.rang}
          </b>
          <LigneCandidat candidat={l.candidat} />
          <em className="petit doux shrink-0 not-italic">{points(l, egalites)}</em>
        </li>
      ))}
    </ol>
  );
}

function Reponses({ reponses }: { reponses: NonNullable<ResultatQuestionDTO["reponses"]> }) {
  return (
    <ul className="lignes">
      {regrouperReponses(reponses).map((rep, i) => (
        <li key={i} className={avecMedia(rep.valeur) ? "grid gap-2 py-3" : "flex items-baseline justify-between gap-3 py-3"}>
          {rep.valeur.type === "moment" && rep.valeur.media?.pret && rep.valeur.media.type === "image" && (
            // eslint-disable-next-line @next/next/no-img-element -- image de notre serveur
            <img src={rep.valeur.media.vignette} alt="" className="max-h-72 w-full rounded-image object-cover" />
          )}
          {rep.valeur.type === "moment" && rep.valeur.media?.pret && rep.valeur.media.type === "video" && (
            <video src={rep.valeur.media.url} controls playsInline className="max-h-72 w-full rounded-image" />
          )}
          <p className="min-w-0">
            {texteReponse(rep.valeur)}
            {rep.nb > 1 && <span className="doux"> · {rep.nb} fois</span>}
          </p>
          {rep.membre && <p className="petit doux shrink-0">{rep.membre.nomAffiche}</p>}
        </li>
      ))}
    </ul>
  );
}

const avecMedia = (v: Valeur) => v.type === "moment" && Boolean(v.media?.pret);

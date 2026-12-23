/** Ce qui s'écrit sur la télé pendant le magot : le titre du moment, et ce qui flotte au-dessus des têtes. Le bateau est dans scene.ts. */
import type { VueEcran, VueMagot, JoueurVue } from "../commun";
import { fichier, Minuteur, Tete } from "../communs";
import type { Acte } from "./regles";

const COFFRES = ["Premier coffre", "Deuxième coffre", "Dernier coffre"];
/* eslint-disable @next/next/no-img-element -- images déjà à la bonne taille */
export const Dessin = ({ quoi }: { quoi: Acte }) => <img className="gs-dessin" src={fichier(`/soiree/dessins/${quoi}.webp`)} alt={quoi === "partager" ? "Partage" : "Vole"} width={320} height={260} draggable={false} />;

export function HautMagot({ vue, j }: { vue: VueEcran; j: VueMagot }) {
  const nom = (id: string | undefined) => vue.joueurs.find((x) => x.id === id)?.nom;
  const q = j.resultat;
  const libres = q?.voleurs.filter((v) => !q.pris.includes(v)) ?? [];
  const [titre, sous] = ((): [string, string] => {
    switch (j.etape) {
      case "choix":
        return [COFFRES[j.n - 1], j.particularite === "silence" ? "Silence, personne ne parle" : j.particularite === "perroquet" ? "Le perroquet dénonce un menteur" : "Partager ou voler, en secret"];
      case "doute":
        return ["Qui vole ?", ""];
      case "lumiere":
        if (q?.issue === "vol") return [`${nom(libres[0])} prend tout`, ""];
        if (q?.issue === "bagarre") return ["Bagarre", "Ceux qui partagent ramassent"];
        if (q?.issue === "soude") return ["Aucun voleur", "Le coffre double"];
        return [q?.pris.length ? `${nom(q.pris[0])}, au voleur` : "Aucun voleur", q?.pris.length ? "Ceux qui partagent ramassent" : "Et des accusations pour rien"];
      case "planche":
        return [`${nom(j.fin?.planche)}, à l'eau`, ""];
      case "capitaine":
        return [`${nom(j.fin?.capitaine)}, capitaine`, ""];
      default:
        return ["", ""];
    }
  })();
  return (
    <div className="gs-magot" data-etape={j.etape}>
      {titre && (
        <div className="gs-magot-titre" key={`${j.n}${j.etape}`}>
          <h2 data-long={titre.length > 17 || undefined}>{titre}</h2>
          {j.etape === "choix" && <strong>{j.or}</strong>}
          {sous && <p>{sous}</p>}
        </div>
      )}
      {(j.etape === "choix" || j.etape === "doute") && <Minuteur reste={vue.reste} duree={vue.duree} arrete={!!vue.pause} cle={`magot${j.n}${j.etape}`} />}
      {j.etape === "rappel" && j.rappel && (
        <div className="gs-rappel" key={j.n}>
          <p>Tout à l&apos;heure</p>
          <h2>{nom(j.rappel.id)} {j.rappel.signe}</h2>
        </div>
      )}
    </div>
  );
}

/** Au-dessus de la tête de quelqu'un, selon le moment. */
export function AuDessus({ j, x, joueurs }: { j: VueMagot; x: JoueurVue; joueurs: JoueurVue[] }) {
  const i = j.paroles?.findIndex((p) => p.id === x.id) ?? -1;
  const p = j.paroles?.[i];
  if (j.etape === "parole") return p && j.orateur === i && p.texte ? <span className="gs-mot" key={j.n}>{p.texte}</span> : null;
  if (j.etape === "doute" && p?.dit) return <span className="gs-promesse" data-dit={p.dit}><Dessin quoi={p.dit} /></span>;
  if (j.etape === "choix" && j.ont.includes(x.id)) return <span className="gs-fait" aria-label="A choisi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 5 5 9-11" /></svg></span>;
  const q = j.resultat;
  if (j.etape !== "lumiere" || !q) return null;
  const contre = joueurs.filter((y) => q.accuse[y.id] === x.id);
  const g = j.gains?.[x.id] ?? 0;
  return (
    <span className="gs-verdicts" key={j.n}>
      {g !== 0 && <b className="gs-or" data-perte={g < 0 || undefined}>{g > 0 ? `+${g}` : g}</b>}
      {q.menteurs.includes(x.id) && <i>Menti</i>}
      {contre.length > 0 && <em aria-label={`Désigné par ${contre.map((y) => y.nom).join(", ")}`}>{contre.slice(0, 5).map((y) => <Tete key={y.id} j={y} nom={false} />)}</em>}
    </span>
  );
}

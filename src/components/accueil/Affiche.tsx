import Link from "next/link";
import type { EditionDTO, EditionResumeDTO, Phase } from "@/lib/types";
import { LienEntree } from "@/components/comptes/LienEntree";
import { consigneDatee } from "@/components/libelles";
import { Icone } from "@/components/ui/Icone";
import { Progression } from "@/components/ui/Progression";
import { NomEdition } from "./NomEdition";
import { SceneAffiche } from "./SceneAffiche";

/** Les trois temps que voient les amis. Les nominations sont le passage entre « Proposer » et « Voter ». */
const TEMPS = [
  { nom: "Proposer", detail: "Tes candidats" },
  { nom: "Voter", detail: "Parmi les nommés" },
  { nom: "Cérémonie", detail: "En direct" },
] as const;

/** Où en est chaque temps selon l'étape : fini, en cours, à venir. */
function etatDesTemps(phase: Phase): ("fait" | "ici" | "apres")[] {
  switch (phase) {
    case "preparation":
      return ["apres", "apres", "apres"];
    case "propositions":
      return ["ici", "apres", "apres"];
    case "nominations":
      return ["fait", "apres", "apres"];
    case "vote":
      return ["fait", "ici", "apres"];
    case "ceremonie":
      return ["fait", "fait", "ici"];
    case "publiee":
      return ["fait", "fait", "fait"];
  }
}

/** Le bouton rouge d'un membre, et où il mène. */
function actionMembre(e: EditionDTO, admin: boolean): { texte: string; lien: string } | null {
  const { phase, progression } = e;
  const aFaire = phase === "propositions" || phase === "vote";
  if (aFaire && progression.total > 0 && progression.faites >= progression.total) return { texte: "Voir mes réponses", lien: "/jungles?q=recap" };
  if (phase === "propositions") return { texte: progression.faites > 0 ? "Continuer" : "Proposer mes candidats", lien: "/jungles?q=suite" };
  if (phase === "vote") return { texte: progression.faites > 0 ? "Continuer le vote" : "Voter", lien: "/jungles?q=suite" };
  if (phase === "nominations") return { texte: "Voir les nommés", lien: "/jungles?q=nommes" };
  if (phase === "publiee") return { texte: "Voir les gagnants", lien: `/historique/${e.id}` };
  if (phase === "ceremonie" && admin) return { texte: "Ouvrir le diaporama", lien: "/ceremonie" };
  return null;
}

/**
 * L'affiche des awards : le titre en grand, les trois temps, et l'action du moment. Visiteur : créer son compte.
 * Un soir de grande cérémonie : la scène, les neuf figurines et le titre en ampoules (docs/design/jungles-habillage/README.md).
 * Sur l'accueil, une figurine parle ; en tête de la page The Jungles, l'affiche porte son étiquette.
 */
export function Affiche({
  edition,
  perso,
  connecte,
  admin = false,
  figurine = false,
  etiquette = false,
}: {
  edition: EditionResumeDTO | null;
  perso: EditionDTO | null;
  connecte: boolean;
  admin?: boolean;
  /** Une figurine de la scène lâche sa phrase : sur l'accueil seulement. */
  figurine?: boolean;
  /** L'étiquette « En cours » ou « Terminée », sur la page The Jungles où les éditions sont côte à côte. */
  etiquette?: boolean;
}) {
  const phase: Phase = perso?.phase ?? edition?.phase ?? "preparation";
  const nom = edition?.nom ?? perso?.nom ?? "The Jungles";
  const annee = edition?.annee ?? perso?.annee ?? new Date().getFullYear();
  const numero = edition?.numero ?? perso?.numero;
  const temps = etatDesTemps(phase);
  const action = perso ? actionMembre(perso, admin) : null;
  const calendrier = perso?.calendrier ?? edition?.calendrier ?? null;
  const lienCeremonie = perso && (phase === "vote" || phase === "ceremonie") && !(phase === "ceremonie" && admin) ? perso.calendrier.lienCeremonie : null;
  const avance = perso && (phase === "propositions" || phase === "vote") && perso.progression.total > 0 ? perso.progression : null;

  return (
    <section className="affiche gs-affiche" aria-labelledby="affiche-titre">
      <SceneAffiche parle={figurine} />
      <div className="affiche-texte">
        {etiquette && <span className="etiquette-edition">{phase === "publiee" ? "Terminée" : phase === "preparation" ? "Bientôt" : "En cours"}</span>}
        <NomEdition nom={nom} annee={annee} numero={numero} id="affiche-titre" enseigne />
      </div>

      <ol className="temps" aria-label="Les étapes">
        {TEMPS.map((t, i) => (
          <li key={t.nom} data-etat={temps[i]} aria-current={temps[i] === "ici" ? "step" : undefined}>
            <i aria-hidden="true">{temps[i] === "fait" ? <Icone nom="coche" /> : i + 1}</i>
            <b>{t.nom}</b>
            <span>{t.detail}</span>
          </li>
        ))}
      </ol>

      <div className="affiche-actions">
        {calendrier && <p className="affiche-quand">{consigneDatee(phase, calendrier)}</p>}
        {avance && <Progression faites={avance.faites} total={avance.total} libelle="Ton avancement" />}
        {!connecte ? (
          <div className="affiche-entree">
            <LienEntree vers="/inscription" className="bouton large">
              Créer mon compte
            </LienEntree>
            <LienEntree vers="/connexion" className="bouton texte">
              Se connecter
            </LienEntree>
          </div>
        ) : action ? (
          <Link href={action.lien} className="bouton large">
            {action.texte}
          </Link>
        ) : null}
        {lienCeremonie && (
          <a href={lienCeremonie} className={action ? "bouton second large" : "bouton large"} target="_blank" rel="noopener noreferrer">
            Rejoindre la cérémonie
          </a>
        )}
      </div>
    </section>
  );
}

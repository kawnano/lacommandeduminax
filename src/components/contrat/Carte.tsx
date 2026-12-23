import type { PersonneContrat } from "@/lib/contrat";
import { PortraitFigurine } from "@/components/ui/Avatar";

export type Tampon = "secret" | "rempli" | "rate" | "attente" | "vote";
const TEXTE_TAMPON: Record<Tampon, string> = {
  secret: "Secret",
  rempli: "Rempli",
  rate: "Raté",
  attente: "En attente",
  vote: "Au vote",
};

/** Met en valeur ce qui est entre guillemets dans une mission (« Est-ce que t'as une tour ? »). Un guillemet ne reste jamais seul au bout d'une ligne. */
export function Mission({ texte }: { texte: string }) {
  const morceaux = texte.split(/(«[^»]*»)/);
  return (
    <>
      {morceaux.map((m, i) =>
        m.startsWith("«") ? (
          <mark key={i} className="ct-surligne">
            {m.replace(/^«\s*/, "«\u00a0").replace(/\s*»$/, "\u00a0»")}
          </mark>
        ) : (
          m
        ),
      )}
    </>
  );
}

/** Le temps qui reste, en grand : « 7 jours », « 5 h ». Le mot dit ce qui finit (reste, réponse, vote). */
export type Delai = { mot: string; valeur: string };

/**
 * Le contrat, sur son papier : la photo de la cible, agrafée et cerclée de rouge, la mission, le délai et le tampon.
 * Le même dessin sert au bureau du tueur et au widget de l'accueil.
 */
export function Carte({
  cible,
  mission,
  tampon,
  delai,
}: {
  cible: PersonneContrat;
  mission: string;
  tampon: Tampon;
  delai?: Delai;
}) {
  const [nombre, ...unite] = (delai?.valeur ?? "").split(" ");
  return (
    <article
      className="ct-carte"
      data-tampon={tampon}
      aria-label={`Contrat sur ${cible.nom}`}
    >
      <span
        className="ct-tampon"
        aria-hidden={tampon === "secret" ? true : undefined}
      >
        {TEXTE_TAMPON[tampon]}
      </span>
      <figure className="ct-photo">
        <PortraitFigurine
          figurine={cible.figurine}
          taille={256}
          className="ct-portrait"
        />
        <figcaption>{cible.nom}</figcaption>
      </figure>
      {delai && (
        <p className="ct-delai" suppressHydrationWarning>
          <span className="ct-delai-valeur">
            <b>{nombre}</b> {unite.join(" ")}
          </span>
          <span className="ct-delai-mot">{delai.mot}</span>
        </p>
      )}
      <p className="ct-mission">
        <Mission texte={mission} />
      </p>
      <span className="ct-sceau" aria-hidden="true">
        M
      </span>
    </article>
  );
}

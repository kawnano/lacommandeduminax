import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { PageContratDTO, PersonneContrat } from "@/lib/contrat";
import { AReconnaitre, ATrancher } from "@/components/contrat/Affaire";
import { Bureau } from "@/components/contrat/Bureau";
import { Mission } from "@/components/contrat/Carte";
import { EntreeContrat } from "@/components/contrat/Entree";
import { Avatar } from "@/components/ui/Avatar";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { habitDuJour } from "@/components/site/periode";
import { pageContrat } from "@/server/contrat/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Le contrat", description: "Missions secrètes entre nous.", ...partage("Le contrat", "Missions secrètes entre nous.", "contrat") };

export default function PageContrat() {
  return (
    <Suspense fallback={<Chargement lignes={4} />}>
      <Contenu />
    </Suspense>
  );
}

function Qui({ p, tampons }: { p: PersonneContrat; tampons: Set<string> }) {
  return (
    <span className="ct-qui">
      <Avatar membre={p} tampon={tampons.has(p.id)} />
      <b>{p.nom}</b>
    </span>
  );
}

/** Le registre : ce qui t'est arrivé, le tableau, les derniers contrats remplis. */
function Registre({ d }: { d: PageContratDTO }) {
  const tampons = new Set(d.tamponnes);
  const tableau = d.tableau.tueurs.length > 0;
  return (
    <aside className="ct-registre" aria-label="Le registre">
      {d.surMoi.length > 0 && (
        <section className="ct-section" aria-labelledby="ct-surmoi">
          <h2 id="ct-surmoi" className="ct-sous-titre">
            Sur toi
          </h2>
          <ul className="ct-liste">
            {d.surMoi.map((s) => (
              <li key={s.id} data-etat={s.etat}>
                {s.tueur ? (
                  <Qui p={s.tueur} tampons={tampons} />
                ) : (
                  <span className="ct-qui doux">Quelqu&apos;un</span>
                )}
                <span className="ct-liste-texte">
                  {s.etat === "rempli" ? "t'a eu" : "t'a raté"} ·{" "}
                  <Mission texte={s.mission} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {tableau && (
        <section className="ct-section" aria-labelledby="ct-tableau">
          <h2 id="ct-tableau" className="ct-sous-titre">
            Le tableau
          </h2>
          <div className="ct-tableau">
            <ol>
              <li className="ct-tableau-titre">Contrats remplis</li>
              {d.tableau.tueurs.map((l) => (
                <li key={l.personne.id}>
                  <Qui p={l.personne} tampons={tampons} />
                  <b>{l.n}</b>
                </li>
              ))}
            </ol>
            <ol>
              <li className="ct-tableau-titre">Se sont fait avoir</li>
              {d.tableau.cibles.map((l) => (
                <li key={l.personne.id}>
                  <Qui p={l.personne} tampons={tampons} />
                  <b>{l.n}</b>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      {d.fil.length > 0 && (
        <section className="ct-section" aria-labelledby="ct-fil">
          <h2 id="ct-fil" className="ct-sous-titre">
            Derniers contrats
          </h2>
          <ul className="ct-liste">
            {d.fil.map((f) => (
              <li key={f.id}>
                <span className="ct-fil-qui">
                  <Avatar membre={f.tueur} />
                  <Avatar membre={f.cible} tampon={tampons.has(f.cible.id)} />
                </span>
                <span className="ct-liste-texte">
                  <b>{f.tueur.nom}</b> a eu <b>{f.cible.nom}</b>
                  {f.aveu ? ", qui a avoué" : ""} ·{" "}
                  <Mission texte={f.mission} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {d.admin && (
        <Link href="/contrat/pile" className="bouton texte petit">
          La pile du parrain
        </Link>
      )}
    </aside>
  );
}

async function Contenu() {
  const r = await pageContrat();
  if (!r.ok) return <Erreur titre="Le contrat" erreur={r.erreur} message={r.message} />;
  const d = r.donnees;
  const urgent = d.aReconnaitre.length + d.aTrancher.length > 0;
  const habit = habitDuJour();
  // Sans contrat et sans rien qui presse : l'accueil du jeu (docs/design/accueil-jeux/), le registre replié dedans.
  if (!d.contrat && !urgent) {
    const registre = d.surMoi.length > 0 || d.tableau.tueurs.length > 0 || d.fil.length > 0 || d.admin;
    return <EntreeContrat nbMissions={d.nbMissions} habit={habit} registre={registre ? <Registre d={d} /> : null} />;
  }
  return (
    <div className="ct">
      {urgent && (
        <section className="ct-urgent" aria-labelledby="ct-urgent-titre">
          <h2 id="ct-urgent-titre" className="ct-sous-titre">
            {d.aReconnaitre.some((a) => !a.voteFinLe)
              ? "À toi de répondre"
              : "À trancher"}
          </h2>
          {d.aReconnaitre.map((a) => (
            <AReconnaitre key={a.id} affaire={a} />
          ))}
          {d.aTrancher.map((a) => (
            <ATrancher key={a.id} affaire={a} />
          ))}
        </section>
      )}
      {/* La grande tête du parrain arrive avec la page, déjà habillée pour la saison (sinon elle changerait sous les yeux). */}
      <Bureau contrat={d.contrat} nbMissions={d.nbMissions} habit={habit} />
      <Registre d={d} />
    </div>
  );
}

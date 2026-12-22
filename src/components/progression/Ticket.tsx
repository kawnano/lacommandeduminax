"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { BONUS_COMMANDE, prochain, type CommandeDTO, type DefiDTO } from "@/lib/progression";
import { Icone } from "@/components/ui/Icone";
import { Jouet } from "@/components/site/Jouet";
import { useCommande } from "./magasin";
import { Ballon, Fait, Minax, Vignette } from "./Vignette";

const TITRE = "La commande du jour";

/** Où en est un défi qui demande plusieurs choses : des ballons pour les buts, sinon un nombre. */
function Compte({ defi }: { defi: DefiDTO }) {
  if (defi.but < 2) return null;
  if (defi.id !== "buts")
    return (
      <span className="defi-compte">
        {defi.n} / {defi.but} {defi.unite}
      </span>
    );
  return (
    <span className="defi-buts" role="img" aria-label={`${defi.n} buts sur ${defi.but}`}>
      {Array.from({ length: defi.but }, (_, i) => (
        <i key={i} data-ok={i < defi.n || undefined}>
          <Ballon />
        </i>
      ))}
    </span>
  );
}

function Bonus({ finie }: { finie: boolean }) {
  return (
    <p className="ticket-bonus">
      <b>{finie ? "Bonus reçu" : "Commande complète"}</b>
      <Minax>+{BONUS_COMMANDE} Minax</Minax>
    </p>
  );
}

const Jouer = ({ defi }: { defi: DefiDTO }) => (
  <Link href={defi.lien} prefetch={false} className="bouton sombre petit">
    Jouer
  </Link>
);

/** Sur ordinateur : le ticket entier, sous les jeux. Le prochain défi se lance d'ici ; les autres sont dessus. */
export function TicketOrdinateur({ initiale }: { initiale: CommandeDTO }) {
  const c = useCommande(initiale);
  const suivant = prochain(c);
  const titre = useId();
  return (
    <section className="ticket ticket-ordinateur" aria-labelledby={titre}>
      <header>
        <Jouet nom="liste" />
        <h2 id={titre}>{TITRE}</h2>
        <span className="ticket-tampon">
          {c.faits} / {c.defis.length}
        </span>
      </header>
      <ul>
        {c.defis
          .filter((d) => d !== suivant)
          .map((d) => (
            <li key={d.id}>
              <Vignette defi={d} />
              {d.fait && <Fait />}
              <span>
                <b>{d.court}</b>
                <small>+{d.xp} XP</small>
              </span>
            </li>
          ))}
      </ul>
      {suivant && (
        <div className="ticket-suivant">
          <Vignette defi={suivant} />
          <span>
            <b>{suivant.nom}</b>
            <Compte defi={suivant} />
          </span>
          <strong>+{suivant.xp} XP</strong>
          <Jouer defi={suivant} />
        </div>
      )}
      <Bonus finie={c.finie} />
    </section>
  );
}

/** Au téléphone : le prochain défi et « Jouer », entre The Jungles et les jeux. Le reste se déplie. */
export function TicketTelephone({ initiale }: { initiale: CommandeDTO }) {
  const c = useCommande(initiale);
  const [ouvert, setOuvert] = useState(false);
  const reste = useId();
  const suivant = prochain(c);
  return (
    <section className="ticket ticket-telephone" aria-label={TITRE} data-ouvert={ouvert || undefined}>
      <div className="ticket-suivant">
        <button type="button" aria-expanded={ouvert} aria-controls={reste} onClick={() => setOuvert(!ouvert)}>
          <Vignette defi={suivant ?? c.defis[c.defis.length - 1]} />
          <span>
            <small>
              Commande du jour · {c.faits}/{c.defis.length}
            </small>
            <b>{suivant?.nom ?? "Tout est fait"}</b>
          </span>
          <Icone nom="droite" />
        </button>
        {suivant && <Jouer defi={suivant} />}
      </div>
      <div className="ticket-reste" id={reste} inert={!ouvert}>
        <div>
          <ul>
            {c.defis.map((d) => (
              <li key={d.id}>
                <Vignette defi={d} />
                <span>
                  <b>{d.nom}</b>
                  <small>+{d.xp} XP</small>
                </span>
                {d.fait ? <Fait /> : <Compte defi={d} />}
              </li>
            ))}
          </ul>
          <Bonus finie={c.finie} />
        </div>
      </div>
    </section>
  );
}

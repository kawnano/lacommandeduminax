"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { aPortee } from "@/lib/bazar";
import { BONUS_COMMANDE, defiVisiteur, prochain, type CommandeDTO, type DefiDTO, type VisiteurDTO } from "@/lib/progression";
import { Icone } from "@/components/ui/Icone";
import { Dessin } from "@/components/bazar/Dessin";
import { FIGURINE_BASE, portraitFigurine } from "@/lib/figurines";
import { LienEntree } from "@/components/comptes/LienEntree";
import { Jouet } from "@/components/site/Jouet";
import { useCommande, useVisiteur } from "./magasin";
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

/** Une fois la commande finie, la même place montre ce que l'on peut déjà s'offrir au Bazar. */
function trouverPortee(c: CommandeDTO) {
  const o = aPortee(c.progression.minax, c.possedes);
  if (!o) return null;
  return {
    vignette: (
      <span className="vignette-defi vignette-objet" style={{ "--teinte": o.teinte } as React.CSSProperties} aria-hidden="true">
        <Dessin objet={o} />
      </span>
    ),
    o,
    lien: (
      <Link href={`/bazar?objet=${o.id}`} prefetch={false} className="bouton sombre petit">
        Essayer
      </Link>
    ),
  };
}

/** Sur ordinateur : le ticket entier, sous les jeux. Le prochain défi se lance d'ici ; les autres sont dessus. */
export function TicketOrdinateur({ initiale }: { initiale: CommandeDTO }) {
  const c = useCommande(initiale);
  const suivant = prochain(c);
  const portee = suivant ? null : trouverPortee(c);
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
      {portee && (
        <div className="ticket-suivant">
          {portee.vignette}
          <span>
            <b>{portee.o.nom}</b>
            <small>À ta portée</small>
          </span>
          <strong>{portee.o.prix} Minax</strong>
          {portee.lien}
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
  const portee = suivant ? null : trouverPortee(c);
  return (
    <section className="ticket ticket-telephone" aria-label={TITRE} data-ouvert={ouvert || undefined}>
      <div className="ticket-suivant">
        <button type="button" aria-expanded={ouvert} aria-controls={reste} onClick={() => setOuvert(!ouvert)}>
          {portee?.vignette ?? <Vignette defi={suivant ?? c.defis[c.defis.length - 1]} />}
          <span>
            <small>
              {portee ? `${c.faits}/${c.defis.length} · À ta portée` : `Commande du jour · ${c.faits}/${c.defis.length}`}
            </small>
            <b>{suivant?.nom ?? portee?.o.nom ?? "Tout est fait"}</b>
          </span>
          <Icone nom="droite" />
        </button>
        {suivant ? <Jouer defi={suivant} /> : portee?.lien}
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

/** Sans compte : le défi à faire, puis l'XP qui attend. Une seule ligne au téléphone ; sur ordinateur, les autres défis au-dessus. */
function LigneVisiteur({ v }: { v: VisiteurDTO }) {
  const suivant = defiVisiteur(v);
  if (v.aGarder || !suivant)
    return (
      <div className="ticket-suivant ticket-fixe">
        <span className="vignette-defi" data-teinte="tous" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- portrait servi par notre serveur */}
          <img src={portraitFigurine(FIGURINE_BASE, 128)} alt="" width={96} height={96} />
        </span>
        <span>
          <b>{v.aGarder} XP à garder</b>
          <small>Avec ton compte</small>
        </span>
        <LienEntree vers="/inscription" className="bouton sombre petit">
          Garder
        </LienEntree>
      </div>
    );
  return (
    <div className="ticket-suivant ticket-fixe">
      <Vignette defi={suivant} />
      <span>
        <b>{suivant.nom}</b>
        <small>Sans compte · +{suivant.xp} XP</small>
      </span>
      <Jouer defi={suivant} />
    </div>
  );
}

export function TicketVisiteurTelephone({ initiale }: { initiale: VisiteurDTO }) {
  return (
    <section className="ticket ticket-telephone" aria-label={TITRE}>
      <LigneVisiteur v={useVisiteur(initiale)} />
    </section>
  );
}

export function TicketVisiteurOrdinateur({ initiale }: { initiale: VisiteurDTO }) {
  const v = useVisiteur(initiale);
  const titre = useId();
  const suivant = v.aGarder ? null : defiVisiteur(v);
  return (
    <section className="ticket ticket-ordinateur" aria-labelledby={titre}>
      <header>
        <Jouet nom="liste" />
        <h2 id={titre}>{TITRE}</h2>
      </header>
      <ul>
        {v.defis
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
      <LigneVisiteur v={v} />
      <Bonus finie={false} />
    </section>
  );
}

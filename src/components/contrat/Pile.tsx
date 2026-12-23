"use client";

import Link from "next/link";
import { texteJours, type MissionPileDTO } from "@/lib/contrat";
import { retirerMission } from "@/server/contrat/actions";
import { MessageErreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { Mission } from "./Carte";
import { useAgir } from "./agir";

/** La pile du parrain, pour l'admin : retirer ce qui est dangereux, payant ou humiliant. */
export function Pile({ missions }: { missions: MissionPileDTO[] }) {
  const { agir, erreur, occupe } = useAgir();
  return (
    <div className="pile ct-pile-admin">
      <div className="tete-page">
        <Link href="/contrat" className="rond" aria-label="Retour au contrat">
          <Icone nom="gauche" />
        </Link>
        <div>
          <h1 className="section">La pile du parrain</h1>
          <p className="petit doux">
            {missions.length} contrats. Les auteurs restent secrets.
          </p>
        </div>
      </div>
      <MessageErreur texte={erreur} />
      <ul className="lignes">
        {missions.map((m) => (
          <li key={m.id} className="ligne">
            <span>
              <Mission texte={m.texte} />
              <span className="petit doux block">
                {m.sorte === "site" ? "Sur le site" : "Vraie vie"}
                {m.pour ? ` · pour ${m.pour}` : ""} · {texteJours(m.jours)} ·{" "}
                {m.depart ? "Liste de départ" : "Écrit par un membre"} · tiré{" "}
                {m.tirages} fois
              </span>
            </span>
            <button
              type="button"
              className="rond"
              aria-label={`Retirer : ${m.texte}`}
              aria-busy={occupe(m.id)}
              onClick={() => agir(m.id, () => retirerMission(m.id))}
            >
              <Icone nom="poubelle" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

import { Suspense } from "react";
import { Affiche } from "@/components/accueil/Affiche";
import { CarteInviter } from "@/components/partage/CarteInviter";
import { RangeeJeux } from "@/components/jeux/CarteJeu";
import { cartesJeux } from "@/components/jeux/cartes";
import { TicketOrdinateur, TicketTelephone, TicketVisiteurOrdinateur, TicketVisiteurTelephone } from "@/components/progression/Ticket";
import { Chargement } from "@/components/ui/Chargement";
import { widgetContrat } from "@/server/contrat/lecture";
import { moi } from "@/server/lecture/comptes";
import { etiquettes } from "@/lib/progression";
import { commandeDuJour, commandeVisiteur } from "@/server/progression/lecture";
import { partiesDuMembre } from "@/server/presence/service";
import { editionEnCours, vitrine } from "@/server/lecture/edition";

export default function Accueil() {
  return (
    <Suspense fallback={<Chargement lignes={2} />}>
      <Contenu />
    </Suspense>
  );
}

/**
 * L'accueil (le PO, 18/12, docs/design/navigation/README.md) : l'événement à l'affiche, avec une seule action,
 * puis le carrousel des affiches de jeux, qui défile seul (le PO, 19/12, docs/design/affiches-jeux/README.md). Un nouveau jeu est une carte de plus (src/components/jeux/cartes.ts), rien d'autre ne change ici.
 * La commande du jour (src/lib/progression.ts) : le ticket ouvert sous les jeux sur ordinateur, replié sur le prochain défi au téléphone.
 * Les éditions passées sont dans la page The Jungles.
 */
async function Contenu() {
  const [m, edition] = await Promise.all([moi(), vitrine()]);
  if (!m) {
    const visiteur = await commandeVisiteur();
    return (
      <div className="accueil">
        <h1 className="cache">La Commande du Minax</h1>
        <Affiche edition={edition} perso={null} connecte={false} figurine />
        <TicketVisiteurTelephone initiale={visiteur} />
        <RangeeJeux cartes={cartesJeux({ connecte: false, contrat: null, defis: etiquettes(visiteur) })} avant={<CarteInviter />}>
          <TicketVisiteurOrdinateur initiale={visiteur} />
        </RangeeJeux>
      </div>
    );
  }
  const [r, contrat, commande, parties] = await Promise.all([editionEnCours(), widgetContrat(), commandeDuJour(m.compteId), partiesDuMembre(m.compteId)]);
  return (
    <div className="accueil">
      <h1 className="cache">La Commande du Minax</h1>
      <Affiche edition={edition} perso={r.ok ? r.donnees : null} connecte admin={m.adminSite} figurine />
      {commande && <TicketTelephone initiale={commande} />}
      <RangeeJeux cartes={cartesJeux({ connecte: true, contrat, defis: etiquettes(commande) })} membre={{ parties, figurine: m.figurine }} avant={<CarteInviter />}>
        {commande && <TicketOrdinateur initiale={commande} />}
      </RangeeJeux>
    </div>
  );
}

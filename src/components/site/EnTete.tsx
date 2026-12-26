import Link from "next/link";
import { Suspense } from "react";
import { contratAppelle, monTampon } from "@/server/contrat/lecture";
import { moi } from "@/server/lecture/comptes";
import { BoutonInutile } from "@/components/bouton-inutile/BoutonInutile";
import { ReglagesCompte } from "@/components/comptes/ReglagesCompte";
import { LienEntree } from "@/components/comptes/LienEntree";
import { BoutonEnLigne, BoutonInviter } from "@/components/partage/BoutonInviter";
import { teteFigurine } from "@/lib/tierlist";
import { Avatar } from "@/components/ui/Avatar";
import { Niveau, NiveauTexte, Solde } from "@/components/progression/Niveau";
import { Recompenses } from "@/components/progression/Recompenses";
import { GainsVisiteur } from "@/components/progression/Visiteur";
import { commandeDuJour, commandeVisiteur } from "@/server/progression/lecture";
import { Liens, LiensNavigation } from "./LiensNavigation";
import { LogoBande } from "./LogoBande";
import { mesTomates } from "@/server/recos/lecture";
import { TomatesAuPassage } from "@/components/recos/TomatesAuPassage";
import { Defis } from "./Defis";
import { BoutonMenu } from "./BoutonMenu";
import { BoutonReglages } from "./Reglages";
import { Guirlande, GuirlandeEtoiles } from "./Decor";

/** Quelques figurines à côté de « Choisir ma figurine », pour qui n'a pas encore de compte. */
const FIGURINES = ["gobelin", "nain", "chat", "ours"];

/**
 * Le haut du site (docs/design/navigation/progression.md). Sur ordinateur, une colonne à gauche : la tête qui tourne et le nom, le menu,
 * puis la carte jaune du compte ; elle se replie en une bande d'illustrations. Sur téléphone et tablette, une ligne en haut
 * (la tête qui tourne sans le nom, les amis en ligne, puis les Minax et sa figurine dans une même pastille) et le menu au pouce, en bas.
 * Le menu est le même pour tous : il arrive avec la page, sans attendre le compte (qui arrive ensuite, en différé).
 */
export function EnTete() {
  return (
    <header className="haut">
      <Guirlande />
      <GuirlandeEtoiles />
      <Link href="/" className="logo">
        <LogoBande />
        <span>
          La Commande
          <br />
          du Minax
        </span>
      </Link>
      <BoutonMenu />
      <Suspense fallback={<Liens chemin={null} />}>
        <LiensNavigation
          appelJeux={
            <Suspense fallback={null}>
              <AppelContrat />
            </Suspense>
          }
        />
      </Suspense>
      <Suspense fallback={null}>
        <BoutonInutile />
      </Suspense>
      <div className="carte-compte">
        <Suspense fallback={<span className="tete grande" aria-hidden="true" />}>
          <Compte />
        </Suspense>
      </div>
    </header>
  );
}

/** Un contrat attend une réponse ou un vote : une pastille sur Jeux, depuis toutes les pages. */
async function AppelContrat() {
  return (await contratAppelle()) ? <span className="appel-contrat" role="img" aria-label="Un contrat t'attend" /> : null;
}

async function Compte() {
  const m = await moi();
  const [tampon, commande, tomates] = m ? await Promise.all([monTampon(m.compteId), commandeDuJour(m.compteId), mesTomates()]) : [false, null, []];
  if (!m) {
    return (
      <>
        <div className="bienvenue">
          <span className="bienvenue-tetes" aria-hidden="true">
            {FIGURINES.map((f) => (
              // eslint-disable-next-line @next/next/no-img-element -- petites têtes fixes, chargées seulement quand la colonne est affichée
              <img key={f} src={teteFigurine(f)} alt="" width={96} height={96} loading="lazy" decoding="async" draggable={false} />
            ))}
          </span>
          <LienEntree vers="/inscription" className="bouton sombre">
            Choisir ma figurine
          </LienEntree>
        </div>
        <BoutonInviter />
        <BoutonReglages illustre />
        <LienEntree vers="/connexion" className="bouton second">
          Se connecter
        </LienEntree>
        <GainsVisiteur initiale={await commandeVisiteur()} />
      </>
    );
  }
  return (
    <>
      <BoutonEnLigne visible={m.visibleEnLigne} />
      <Solde initiale={commande} />
      <BoutonReglages illustre>
        <ReglagesCompte moi={m} admin={m.adminSite || m.role !== "membre"} />
      </BoutonReglages>
      <Link href="/profil" className="rond lien-profil" aria-label={`Mon profil (${m.nomAffiche})${commande ? `, niveau ${commande.progression.niveau}` : ""}`}>
        <Avatar membre={m} grande tampon={tampon} />
        <Niveau initiale={commande} />
        <span className="lien-profil-nom" aria-hidden="true">
          <b>{m.nomAffiche}</b>
          <NiveauTexte initiale={commande} />
        </span>
      </Link>
      <Defis />
      {commande && <Recompenses initiale={commande} figurine={m.figurine} />}
      {tomates.length > 0 && <TomatesAuPassage tomates={tomates} figurine={m.figurine} />}
    </>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { monTampon } from "@/server/contrat/lecture";
import { moi } from "@/server/lecture/comptes";
import { LienEntree } from "@/components/comptes/LienEntree";
import { BoutonInviter } from "@/components/partage/BoutonInviter";
import { Avatar } from "@/components/ui/Avatar";
import { Liens, LiensNavigation } from "./LiensNavigation";
import { LogoBande } from "./LogoBande";
import { Defis } from "./Defis";
import { BoutonReglages } from "./Reglages";
import { Guirlande } from "./Decor";

/** Le haut du site : la tête qui tourne et le nom, le menu (sur ordinateur), Inviter, les réglages (son et apparence), le compte. Au téléphone, le menu est en bas. Visiteurs compris : les jeux sans compte sont dans Jeux.
 *  Le menu est le même pour tous : il arrive avec la page, sans attendre le compte (qui arrive ensuite, en différé). */
export function EnTete() {
  return (
    <header className="haut w-full">
      <Guirlande />
      <Link href="/" className="logo">
        <LogoBande />
        <span>
          La Commande
          <br />
          du Minax
        </span>
      </Link>
      <Suspense fallback={<Liens chemin={null} />}>
        <LiensNavigation />
      </Suspense>
      <Suspense fallback={<span className="tete grande" aria-hidden="true" />}>
        <Compte />
      </Suspense>
    </header>
  );
}

async function Compte() {
  const m = await moi();
  const tampon = m ? await monTampon(m.compteId) : false;
  if (!m) {
    return (
      <>
        <BoutonInviter />
        <BoutonReglages />
        <LienEntree vers="/connexion" className="bouton second">
          Connexion
        </LienEntree>
      </>
    );
  }
  return (
    <>
      <BoutonInviter />
      <BoutonReglages />
      <Link href="/profil" className="rond" aria-label={`Mon profil (${m.nomAffiche})`}>
        <Avatar membre={m} grande tampon={tampon} />
      </Link>
      <Defis />
    </>
  );
}

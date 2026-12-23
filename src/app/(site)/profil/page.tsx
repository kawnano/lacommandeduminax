import "@/styles/profil.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Loge } from "@/components/profil/Loge";
import { Souvenirs } from "@/components/profil/Souvenirs";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { monTampon } from "@/server/contrat/lecture";
import { nomsBande } from "@/server/lecture/bande";
import { maFigurinePerso, moi } from "@/server/lecture/comptes";
import { exploits } from "@/server/progression/exploits";
import { commandeDuJour } from "@/server/progression/lecture";
import { statistiques } from "@/server/progression/statistiques";

export const metadata: Metadata = { title: "Mon profil" };

/**
 * Le profil (docs/design/navigation/progression.md) : une loge, la figurine en grand et une porte à la fois. La connexion, l'administration et
 * la sortie sont en bas des Réglages (src/components/comptes/ReglagesCompte.tsx).
 */
export default function PageProfil() {
  return (
    <Suspense fallback={<Chargement />}>
      <Contenu />
    </Suspense>
  );
}

async function Contenu() {
  const [m, noms] = await Promise.all([moi(), nomsBande()]);
  if (!m) return <Erreur titre="Mon profil" erreur="NON_CONNECTE" message="Connecte-toi pour voir ton profil." />;
  const [tampon, perso, commande, faits, chiffres] = await Promise.all([monTampon(m.compteId), maFigurinePerso(m.compteId), commandeDuJour(m.compteId), exploits(m.compteId), statistiques(m.compteId)]);
  return (
    <Loge
      moi={m}
      perso={perso}
      noms={noms}
      tampon={tampon}
      commande={commande}
      exploits={faits}
      statistiques={chiffres}
      souvenirs={
        <Suspense fallback={<Chargement lignes={1} />}>
          <Souvenirs figurine={m.figurine} />
        </Suspense>
      }
    />
  );
}

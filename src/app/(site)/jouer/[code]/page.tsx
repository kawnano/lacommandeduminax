import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { lireCode } from "@/lib/balance";
import { nomsFigurines } from "@/lib/bande";
import { Salon } from "@/components/balance/Salon";
import { SalonFile } from "@/components/file/SalonFile";
import { SalonEtage } from "@/components/etage/SalonEtage";
import { SalonNain } from "@/components/nain/SalonNain";
import { SalonFerme } from "@/components/jeux/SalonFerme";
import { Chargement } from "@/components/ui/Chargement";
import { modeSimulation } from "@/server/mode";
import * as etage from "@/server/salons/etage/service";
import * as file from "@/server/salons/file/service";
import * as lucarne from "@/server/salons/lucarne/service";
import * as nain from "@/server/salons/nain/service";
import * as bal from "@/server/salons/bal-masque/service";
import * as poids from "@/server/salons/poids-lourd/service";
import { identiteDuCompte, jetonAppareil } from "@/server/salons/joueur";
import { existe, joueurPresent } from "@/server/salons/service";

/** Un code mène au salon de n'importe quel jeu en direct : La balance, La file, Le nain et les 5 questions, Dernier étage, ou La lucarne, Le poids lourd et Le bal masqué (leur écran plein écran). */
export async function generateMetadata({ params }: PageProps<"/jouer/[code]">): Promise<Metadata> {
  const code = lireCode((await params).code) ?? "";
  const jeu =
    code && file.existe(code)
      ? "La file"
      : code && nain.existe(code)
        ? "Le nain et les 5 questions"
        : code && etage.existe(code)
          ? "Dernier étage"
          : code && lucarne.existe(code)
            ? "La lucarne"
            : code && poids.existe(code)
              ? "Le poids lourd"
              : code && bal.existe(code)
                ? "Le bal masqué"
                : code && existe(code)
                  ? "La balance"
                  : null;
  const titre =
    jeu === "Le nain et les 5 questions" || jeu === "La lucarne"
      ? `${jeu} : je te défie`
      : jeu === "Dernier étage"
        ? "Dernier étage : monte avec nous"
        : jeu === "Le poids lourd"
          ? "Le poids lourd : monte sur le ring"
          : jeu === "Le bal masqué"
            ? "Le bal masqué : qui est l'intrus ?"
            : `Rejoins ma partie de ${jeu ?? "La balance"}`;
  const apercu = { title: titre, description: code ? `Code ${code}, sans compte.` : "Sans compte." };
  return {
    // Un code qui ne mène nulle part n'annonce aucun jeu dans l'onglet ; l'aperçu du lien, lui, garde son image et son titre.
    title: jeu ?? "Rejoindre une partie",
    description: apercu.description,
    openGraph: { type: "website", locale: "fr_FR", siteName: "La Commande du Minax", ...apercu },
    twitter: { card: "summary_large_image", ...apercu },
  };
}

export default function PageSalon({ params }: PageProps<"/jouer/[code]">) {
  return (
    <Suspense fallback={<Chargement lignes={3} />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/jouer/[code]">["params"] }) {
  await connection();
  const code = lireCode((await params).code) ?? "";
  if (code && lucarne.existe(code)) redirect(`/jeux/lucarne/${code}`);
  if (code && poids.existe(code)) redirect(`/jeux/poids-lourd/${code}`);
  if (code && bal.existe(code)) redirect(`/jeux/bal-masque/${code}`);
  const [compte, jeton] = await Promise.all([modeSimulation() ? null : identiteDuCompte(), jetonAppareil()]);
  const identite = compte ? { nom: compte.nom, figurine: compte.figurine } : null;
  const noms = nomsFigurines();
  if (code && file.existe(code))
    return <SalonFile key={code} code={code} compte={identite} present={!!jeton && file.joueurPresent(code, jeton)} noms={noms} />;
  if (code && nain.existe(code))
    return <SalonNain key={code} code={code} compte={identite} present={!!jeton && nain.joueurPresent(code, jeton)} noms={noms} />;
  if (code && etage.existe(code))
    return <SalonEtage key={code} code={code} compte={identite} present={!!jeton && etage.joueurPresent(code, jeton)} noms={noms} />;
  if (code && existe(code)) return <Salon key={code} code={code} compte={identite} present={!!jeton && joueurPresent(code, jeton)} noms={noms} />;
  return (
    <div className="bl-plein">
      <SalonFerme key={code} raison="inconnu" code={code} />
    </div>
  );
}

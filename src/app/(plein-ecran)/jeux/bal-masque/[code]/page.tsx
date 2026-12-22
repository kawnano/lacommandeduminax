import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import "@/styles/bal-masque.css";
import { SalonBal } from "@/components/bal-masque/SalonBal";
import { lireCode } from "@/lib/balance";
import { modeSimulation } from "@/server/mode";
import { identiteDuCompte, jetonAppareil } from "@/server/salons/joueur";
import * as bal from "@/server/salons/bal-masque/service";

const apercu = { title: "Le bal masqué : qui est l'intrus ?", description: "Un mot chacun, un intrus. Sans compte." };
export const metadata: Metadata = {
  title: "Le bal masqué",
  description: apercu.description,
  openGraph: { type: "website", locale: "fr_FR", siteName: "La Commande du Minax", ...apercu },
  twitter: { card: "summary_large_image", ...apercu },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0a231e" };

/** Une partie à distance, plein écran. Le lien d'invitation passe par /jouer/CODE, qui mène ici. */
export default function PageSalonBal({ params }: PageProps<"/jeux/bal-masque/[code]">) {
  return (
    <main className="bm-page">
      <Suspense fallback={<div className="bm-jeu" aria-busy="true" />}>
        <Bal params={params} />
      </Suspense>
    </main>
  );
}

async function Bal({ params }: { params: PageProps<"/jeux/bal-masque/[code]">["params"] }) {
  await connection();
  const code = lireCode((await params).code);
  if (!code) redirect("/jeux/bal-masque");
  const [compte, jeton] = await Promise.all([modeSimulation() ? null : identiteDuCompte(), jetonAppareil()]);
  return (
    <SalonBal
      key={code}
      code={code}
      compte={compte ? { nom: compte.nom, figurine: compte.figurine } : null}
      present={!!jeton && bal.joueurPresent(code, jeton)}
      ferme={!bal.existe(code)}
    />
  );
}

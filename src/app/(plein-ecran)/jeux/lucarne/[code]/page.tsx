import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import "@/styles/lucarne.css";
import { DuelLucarne } from "@/components/lucarne/DuelLucarne";
import { lireCode } from "@/lib/balance";
import { compteursLucarne } from "@/server/lucarne/lecture";
import { modeSimulation } from "@/server/mode";
import { identiteDuCompte, jetonAppareil } from "@/server/salons/joueur";
import * as lucarne from "@/server/salons/lucarne/service";

const apercu = { title: "La lucarne : je te défie", description: "Foot à grosses têtes, un contre un. Sans compte." };
export const metadata: Metadata = {
  title: "La lucarne",
  description: apercu.description,
  openGraph: { type: "website", locale: "fr_FR", siteName: "La Commande du Minax", ...apercu },
  twitter: { card: "summary_large_image", ...apercu },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0b1030" };

/** Un duel de La lucarne, plein écran. Le lien d'invitation passe par /jouer/CODE, qui mène ici. */
export default function PageDuelLucarne({ params }: PageProps<"/jeux/lucarne/[code]">) {
  return (
    <main className="lu-page">
      <Suspense fallback={<div className="lu-jeu" aria-busy="true" />}>
        <Duel params={params} />
      </Suspense>
    </main>
  );
}

async function Duel({ params }: { params: PageProps<"/jeux/lucarne/[code]">["params"] }) {
  await connection();
  const code = lireCode((await params).code);
  if (!code) redirect("/jeux/lucarne");
  const [compte, jeton, c] = await Promise.all([modeSimulation() ? null : identiteDuCompte(), jetonAppareil(), modeSimulation() ? null : compteursLucarne()]);
  return (
    <DuelLucarne
      key={code}
      code={code}
      compte={compte ? { nom: compte.nom, figurine: compte.figurine } : null}
      present={!!jeton && lucarne.joueurPresent(code, jeton)}
      ferme={!lucarne.existe(code)}
      compteursCompte={c?.ok ? c.donnees : null}
    />
  );
}

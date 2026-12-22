import type { Metadata } from "next";
import Link from "next/link";
import { enPied } from "@/lib/figurines";

export const metadata: Metadata = { title: "Page introuvable" };

/** Une adresse qui n'existe pas (lien coupé, faute de frappe) : le Randonneur s'est perdu lui aussi. */
export default function PageIntrouvable() {
  return (
    <main className="page etroit introuvable">
      {/* eslint-disable-next-line @next/next/no-img-element -- image de notre serveur */}
      <img {...enPied("randonneur")} alt="" width={480} height={640} loading="lazy" />
      <h1 className="titre-question">Tu t&apos;es perdu.</h1>
      <p className="doux">Cette page n&apos;existe pas.</p>
      <Link href="/" className="bouton">
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}

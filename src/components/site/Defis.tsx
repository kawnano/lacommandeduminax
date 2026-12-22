"use client";

/* eslint-disable @next/next/no-img-element -- la tête de celui qui défie */
import "@/styles/defis.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { portraitFigurine } from "@/lib/figurines";
import { jouerEffet } from "@/components/son/effets";
import { usePresence } from "./presence";

const VUS = "minax:defis-vus";

function lireVus(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(VUS) ?? "[]") as string[];
  } catch {
    return [];
  }
}

/**
 * Être vu en ligne (pour qu'on puisse te défier au nain), et voir qu'on te défie, où que tu sois sur le site.
 * Membres connectés seulement. Pas pendant un jeu : l'écran du jeu prend toute la place.
 */
export function Defis() {
  const chemin = usePathname();
  const defis = usePresence()?.defis ?? [];
  const [vus, setVus] = useState<string[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- relu une fois après l'affichage (sessionStorage n'existe pas sur le serveur)
    setVus(lireVus());
  }, []);

  const defi = defis.find((d) => !vus.includes(d.code));
  const enJeu = /^\/(jouer|jeux\/)/.test(chemin) || chemin.startsWith("/ceremonie");

  useEffect(() => {
    if (defi && !enJeu) jouerEffet("sonnette");
  }, [defi?.code, enJeu]); // eslint-disable-line react-hooks/exhaustive-deps -- une sonnette par défi

  if (!defi || enJeu) return null;
  const plusTard = () => {
    const v = [...vus, defi.code].slice(-20);
    sessionStorage.setItem(VUS, JSON.stringify(v));
    setVus(v);
  };
  return (
    <div className="defi" role="status">
      <img src={portraitFigurine(defi.figurine, 128)} alt="" width={128} height={128} />
      <p>
        <b>{defi.nom}</b> te défie au nain
      </p>
      <button type="button" className="defi-plus-tard" onClick={plusTard}>
        Plus tard
      </button>
      <Link href={`/jouer/${defi.code}`} className="bouton" onClick={plusTard}>
        Jouer
      </Link>
    </div>
  );
}

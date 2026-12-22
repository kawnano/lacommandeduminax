"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FIGURINE_BASE } from "@/lib/figurines";
import type { VisiteurDTO } from "@/lib/progression";
import { LienEntree } from "@/components/comptes/LienEntree";
import { jouerEffet } from "@/components/son/effets";
import { poserVisiteur, useVisiteur } from "./magasin";
import { useRelecture } from "./relire";
import { Scene } from "./Scene";
import { Fait } from "./Vignette";

/** L'XP de côté déjà annoncée sur cet appareil. */
const CLE = "xp-a-garder";
const lire = () => {
  try {
    return Number(localStorage.getItem(CLE)) || 0;
  } catch {
    return 0;
  }
};
const noter = (xp: number) => {
  try {
    localStorage.setItem(CLE, String(xp));
  } catch {
    /* stockage refusé : on le redira */
  }
};

/**
 * Sans compte, un défi réussi est mis de côté (src/server/progression/visiteur.ts). La première fois, une feuille propose de créer son
 * compte ; ensuite, un mot suffit.
 */
export function GainsVisiteur({ initiale }: { initiale: VisiteurDTO }) {
  const { aGarder } = useVisiteur(initiale);
  const jeu = useRelecture<VisiteurDTO>(poserVisiteur);
  const [annonce, setAnnonce] = useState<{ xp: number; premiere: boolean } | null>(null);

  useEffect(() => {
    poserVisiteur(initiale);
  }, [initiale]);
  useEffect(() => () => poserVisiteur(null), []);

  useEffect(() => {
    if (jeu) return;
    // La page d'abord, l'annonce ensuite.
    const t = setTimeout(() => {
      const deja = lire();
      if (aGarder === deja) return;
      noter(aGarder);
      if (aGarder > deja) setAnnonce({ xp: aGarder - deja, premiere: deja === 0 });
    }, 300);
    return () => clearTimeout(t);
  }, [aGarder, jeu]);

  const fermer = useCallback(() => setAnnonce(null), []);
  if (!annonce || jeu) return null;
  return annonce.premiere ? <Feuille xp={annonce.xp} fermer={fermer} /> : <Mot xp={annonce.xp} fermer={fermer} />;
}

function Mot({ xp, fermer }: { xp: number; fermer: () => void }) {
  useEffect(() => {
    jouerEffet("tampon");
    const t = setTimeout(fermer, 4500);
    return () => clearTimeout(t);
  }, [fermer]);
  return (
    <p className="gain-mot" role="status">
      <Fait />
      <span>De côté pour toi</span>
      <b>+{xp} XP</b>
    </p>
  );
}

function Feuille({ xp, fermer }: { xp: number; fermer: () => void }) {
  const feuille = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const f = feuille.current;
    if (f && !f.open) f.showModal();
    jouerEffet("cloche");
  }, []);
  return (
    <dialog ref={feuille} className="feuille gain" aria-labelledby="titre-garder" onClose={fermer} data-fini>
      <Scene figurine={FIGURINE_BASE} />
      <div className="gain-texte">
        <span>Bien joué</span>
        <h2 id="titre-garder">{xp} XP à garder</h2>
        <p>Ils t&apos;attendent sur ton compte, avec ta figurine.</p>
        <div className="gain-actions" onClick={(e) => (e.target as Element).closest("a") && feuille.current?.close()}>
          <LienEntree vers="/inscription" className="bouton large">
            Créer mon compte
          </LienEntree>
          <button type="button" className="bouton second large" onClick={() => feuille.current?.close()}>
            Plus tard
          </button>
        </div>
      </div>
    </dialog>
  );
}

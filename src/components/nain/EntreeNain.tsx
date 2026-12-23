"use client";

/* eslint-disable @next/next/no-img-element -- portraits des membres */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MessageErreur } from "@/components/ui/Erreur";
import { portraitNet } from "@/lib/figurines";
import type { MembreEnLigne } from "@/lib/presence";
import type { Resultat } from "@/lib/types";
import { useDepart } from "@/components/jeux/useDepart";
import { AccueilJeu, JaiUnCode, SaisieCode } from "@/components/jeux/accueil";
import { AideNain, TitreNain } from "./commun";
import { DemoNain } from "./DemoNain";
import { Jouet } from "@/components/site/Jouet";
import { usePresence } from "@/components/site/presence";

/**
 * L'accueil du nain (docs/design/accueil-jeux/) : un duel se joue tout seul en fond ; défier quelqu'un qui est en ligne
 * maintenant (action principale), ou ouvrir un salon et envoyer le lien. Sans compte : on ouvre un salon, c'est tout.
 */
export function EntreeNain({ connecte }: { connecte: boolean }) {
  return connecte ? <EntreeMembre /> : <Entree enLigne={PERSONNE} />;
}

const PERSONNE: MembreEnLigne[] = [];
/** Au-delà, on montre les boutons sans attendre de savoir qui est en ligne. */
const ATTENTE_MS = 1_000;
/** Le temps qu'un doigt levé devienne un clic (le téléphone le dit un peu après). */
const APPUI_MS = 400;

/**
 * Connecté : on voit arriver plus vite ceux qu'on peut défier. Leur liste déplace les boutons : ils n'apparaissent donc qu'une fois
 * la première réponse connue, et rien ne bouge tant qu'un doigt est posé (sinon l'appui sur « Créer un salon » se perdait).
 */
function EntreeMembre() {
  const presence = usePresence(10_000);
  const [patience, setPatience] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setPatience(false), ATTENTE_MS);
    return () => window.clearTimeout(t);
  }, []);
  return <Entree enLigne={useSansBouger(presence?.enLigne ?? PERSONNE)} attend={!presence && patience} />;
}

/** La même valeur, gardée telle quelle du doigt posé jusqu'au clic. */
function useSansBouger<T>(valeur: T): T {
  const [gardee, setGardee] = useState<{ valeur: T } | null>(null);
  const derniere = useRef(valeur);
  useEffect(() => {
    derniere.current = valeur;
  }, [valeur]);
  useEffect(() => {
    let t: number | undefined;
    const pose = () => {
      window.clearTimeout(t);
      setGardee((g) => g ?? { valeur: derniere.current });
    };
    const leve = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => setGardee(null), APPUI_MS);
    };
    document.addEventListener("pointerdown", pose, true);
    document.addEventListener("pointerup", leve, true);
    document.addEventListener("pointercancel", leve, true);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("pointerdown", pose, true);
      document.removeEventListener("pointerup", leve, true);
      document.removeEventListener("pointercancel", leve, true);
    };
  }, []);
  return gardee ? gardee.valeur : valeur;
}

function Entree({ enLigne, attend = false }: { enLigne: MembreEnLigne[]; attend?: boolean }) {
  const router = useRouter();
  const [choisi, setChoisi] = useState<MembreEnLigne | null>(null);
  const { enCours: envoi, commencer, renoncer } = useDepart();
  const [erreur, setErreur] = useState<string | null>(null);

  const cible = choisi && enLigne.some((m) => m.id === choisi.id) ? choisi : null;

  const ouvrir = async (defier?: string) => {
    commencer();
    setErreur(null);
    try {
      const r = (await (
        await fetch("/api/nain", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(defier ? { defier } : {}) })
      ).json()) as Resultat<{ code: string }>;
      if (r.ok) return router.push(`/jouer/${r.donnees.code}`);
      setErreur(r.message);
    } catch {
      setErreur("Réseau coupé. Réessaie.");
    }
    renoncer();
  };

  const creer = (
    <button type="button" className={enLigne.length ? "bouton texte" : "bouton large"} disabled={envoi} aria-busy={envoi && !cible} onClick={() => void ouvrir()}>
      <Jouet nom="manette" />
      Créer un salon
    </button>
  );

  return (
    <AccueilJeu
      className={`nn nn-accueil${attend ? " nn-attend" : ""}`}
      clavier="quiz"
      titre={<TitreNain balise="span" />}
      phrase="Un duel. Le plus rapide gagne."
      demo={<DemoNain />}
      aide={<AideNain />}
      action={
        enLigne.length > 0 ? (
          <div className="nn-defier">
            <span id="nn-en-ligne-titre" className="nn-en-ligne-titre">
              En ligne maintenant
            </span>
            <div className="nn-membres" role="radiogroup" aria-labelledby="nn-en-ligne-titre">
              {enLigne.slice(0, 8).map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={cible?.id === m.id} onClick={() => setChoisi(m)} data-son="toucher">
                  <span className="nn-membre-tete">
                    <img {...portraitNet(m.figurine, 128)} alt="" width={128} height={128} />
                  </span>
                  <span className="nn-membre-nom">{m.nom}</span>
                </button>
              ))}
            </div>
            <button type="button" className="bouton large" disabled={!cible || envoi} aria-busy={envoi && !!cible} onClick={() => cible && void ouvrir(cible.id)}>
              {cible ? `Défier ${cible.nom}` : "Choisis qui défier"}
            </button>
          </div>
        ) : (
          creer
        )
      }
      second={
        <>
          <div className="nn-seconds">
            {enLigne.length > 0 && creer}
            <JaiUnCode>{() => <SaisieCode />}</JaiUnCode>
          </div>
          <MessageErreur texte={erreur} />
        </>
      }
    />
  );
}

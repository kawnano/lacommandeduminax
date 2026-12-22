"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines déjà à la bonne taille */
import { useEffect, useState, useSyncExternalStore } from "react";
import { CadreDemo } from "@/components/jeux/accueil";
import { portraitFigurine } from "@/lib/figurines";
import { SECURITE } from "@/lib/etage";
import { Cadran, LETTRES } from "./commun";

/* Une montée jouée par cinq figurines, en boucle : une question pour tous, chacun vote, la majorité répond, ça monte. */
const QUESTIONS = [
  { texte: "Combien de pattes a une araignée ?", choix: ["6", "8", "10", "12"], juste: 1, votes: [0, 1, 1, 3, 1] },
  { texte: "Quelle planète est la plus proche du Soleil ?", choix: ["Vénus", "Mars", "Mercure", "Terre"], juste: 2, votes: [2, 2, 0, 2, 1] },
  { texte: "Combien de joueurs dans une équipe de foot ?", choix: ["9", "10", "11", "12"], juste: 2, votes: [2, 2, 1, 2, 3] },
];
const FIGURINES = ["chat", "ours", "gorille", "parrain", "randonneur"];
const TEMPS = ["Une question pour tous", "Chacun vote", "La majorité répond", "Ça monte"];
/** Les temps de la boucle, en millisecondes depuis le début de la question. */
const PAS = [0, 1700, 3700, 5200, 7400];

const reduit = (rappel: () => void) => {
  const m = matchMedia("(prefers-reduced-motion: reduce)");
  m.addEventListener("change", rappel);
  return () => m.removeEventListener("change", rappel);
};

/** La démo de l'accueil de Dernier étage : les vrais éléments du jeu (cadran, question, réponses, pions), joués tout seuls. */
export function DemoEtage() {
  const immobile = useSyncExternalStore(reduit, () => matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  const [n, setN] = useState(0);
  const [temps, setTemps] = useState(0);
  useEffect(() => {
    if (immobile) return;
    const minuteurs = PAS.slice(1).map((t, i) =>
      setTimeout(() => {
        if (i === PAS.length - 2) {
          setN((x) => x + 1);
          setTemps(0);
        } else setTemps(i + 1);
      }, t),
    );
    return () => minuteurs.forEach(clearTimeout);
  }, [n, immobile]);

  const q = QUESTIONS[n % QUESTIONS.length];
  const t = immobile ? 3 : temps;
  const etage = 3 + (n % 3) + (t >= 3 ? 1 : 0);
  // Les votes arrivent un par un pendant « Chacun vote ».
  const votants = t === 0 ? 0 : FIGURINES.length;
  const etat = t >= 3 ? "revele" : t === 2 ? "verrou" : "ouvert";
  return (
    <CadreDemo largeur={354} hauteur={500} duree={0} className="de-d">
      <div className="de-d-haut">
        <Cadran etage={etage} surs={SECURITE} />
      </div>
      <section className="de-carte de-question de-d-question">
        <p className="de-enonce">{q.texte}</p>
      </section>
      <div className="de-choix" data-etat={etat}>
        {q.choix.map((c, i) => (
          <div key={c} className="de-d-choix" data-groupe={t >= 2 && i === q.juste ? "" : undefined} data-juste={t >= 3 && i === q.juste ? "" : undefined}>
            <span className="de-lettre">{LETTRES[i]}</span>
            <span className="de-txt">{c}</span>
            <span className="de-pions">
              {FIGURINES.slice(0, votants).map((f, j) =>
                q.votes[j] === i ? <img key={f} src={portraitFigurine(f, 128)} alt="" style={{ animationDelay: `${j * 0.25}s` }} /> : null,
              )}
            </span>
            <span className="de-tag">3/5</span>
          </div>
        ))}
      </div>
      <div className="de-d-temps">
        <span key={`${n}-${t}`}>
          <b>{t + 1}</b>
          {TEMPS[t]}
        </span>
      </div>
    </CadreDemo>
  );
}

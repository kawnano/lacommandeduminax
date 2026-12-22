"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { FIGURINES, imageBande, portraitFigurine } from "@/lib/figurines";
import type { CommandeDTO, GainDTO, ProgressionDTO } from "@/lib/progression";
import { jouerEffet } from "@/components/son/effets";
import { gainsVus } from "@/server/progression/actions";
import { avancement, Jauge } from "./Niveau";
import { poserCommande, useCommande } from "./magasin";
import { Fait } from "./Vignette";

/** Pas pendant un jeu ni un salon : l'annonce attend que l'on en sorte. */
const enJeu = (chemin: string) => /^\/(jouer|jeux\/(?!classements))/.test(chemin);

type Lot = { gains: GainDTO[]; progression: ProgressionDTO };

/**
 * Relit la commande du jour à chaque changement de page hors des jeux, et annonce ce qui vient d'être gagné : un mot pour un défi,
 * une feuille quand la commande est complète ou qu'un niveau est passé. Chaque gain n'est annoncé qu'une fois (le serveur s'en souvient).
 */
export function Recompenses({ initiale, figurine }: { initiale: CommandeDTO; figurine: string }) {
  const chemin = usePathname();
  const jeu = enJeu(chemin);
  const c = useCommande(initiale);
  const [lot, setLot] = useState<Lot | null>(null);
  const annonces = useRef(new Set<string>());
  const premiere = useRef(true);

  useEffect(() => {
    poserCommande(initiale);
  }, [initiale]);
  useEffect(() => () => poserCommande(null), []);

  useEffect(() => {
    if (jeu) return;
    let vivant = true;
    const lire = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/progression", { cache: "no-store" });
        const lue = r.ok ? ((await r.json()) as CommandeDTO | null) : null;
        if (vivant && lue) poserCommande(lue);
      } catch {
        /* réseau coupé : on relira à la prochaine page */
      }
    };
    // La première page arrive avec sa commande.
    if (premiere.current) premiere.current = false;
    else void lire();
    document.addEventListener("visibilitychange", lire);
    return () => {
      vivant = false;
      document.removeEventListener("visibilitychange", lire);
    };
  }, [chemin, jeu]);

  useEffect(() => {
    if (jeu || lot) return;
    const gains = c.gains.filter((g) => !annonces.current.has(g.cle));
    if (!gains.length) return;
    gains.forEach((g) => annonces.current.add(g.cle));
    setLot({ gains, progression: c.progression });
    void gainsVus(gains.map((g) => g.cle)).catch(() => {});
  }, [c, jeu, lot]);

  const fermer = useCallback(() => setLot(null), []);
  if (!lot || jeu) return null;
  const enGrand = lot.gains.some((g) => !g.cle.startsWith("defi:"));
  return enGrand ? <Feuille lot={lot} figurine={figurine} fermer={fermer} /> : <Mot gains={lot.gains} fermer={fermer} />;
}

/** Un défi fait : un mot au-dessus du menu, qui part tout seul. */
function Mot({ gains, fermer }: { gains: GainDTO[]; fermer: () => void }) {
  useEffect(() => {
    jouerEffet("tampon");
    const t = setTimeout(fermer, 4500);
    return () => clearTimeout(t);
  }, [fermer]);
  return (
    <p className="gain-mot" role="status">
      <Fait />
      <span>{gains.length > 1 ? `${gains.length} défis faits` : gains[0].nom}</span>
      <b>+{gains.reduce((t, g) => t + g.xp, 0)} XP</b>
    </p>
  );
}

const COULEURS = ["#c62a1b", "#f5c742", "#1f7f7a", "#2d62b8", "#f08db0"];

/** La commande complète, ou un niveau passé : la figurine, la barre qui se remplit, et ce que l'on reçoit. */
function Feuille({ lot, figurine, fermer }: { lot: Lot; figurine: string; fermer: () => void }) {
  const { gains, progression: p } = lot;
  const feuille = useRef<HTMLDialogElement>(null);
  const xp = gains.reduce((t, g) => t + g.xp, 0);
  const minax = gains.reduce((t, g) => t + g.minax, 0);
  const niveau = gains.some((g) => g.cle.startsWith("niveau:"));
  const titre = gains.findLast((g) => g.titre)?.titre;
  // 0 : la barre d'avant ; 1 : elle se remplit ; 2 : le nouveau niveau et les cadeaux.
  const [temps, setTemps] = useState(0);
  const avant = niveau ? 0.6 : Math.max(0, p.xp - xp) / p.palier;

  useEffect(() => {
    const f = feuille.current;
    if (f && !f.open) f.showModal();
    const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minuteurs = [setTimeout(() => setTemps(1), reduit ? 0 : 450), setTimeout(() => (setTemps(2), jouerEffet("cloche")), reduit ? 0 : 1250)];
    return () => minuteurs.forEach(clearTimeout);
  }, []);

  const pose = FIGURINES.includes(figurine) || figurine === "base" || figurine === "fee";
  const fini = temps === 2;
  return (
    <dialog ref={feuille} className="feuille gain" aria-labelledby="titre-gain" onClose={fermer} data-fini={fini || undefined}>
      <div className="gain-scene" aria-hidden="true">
        <i className="gain-socle" />
        {/* eslint-disable-next-line @next/next/no-img-element -- sa figurine, servie par notre serveur */}
        <img src={pose ? imageBande(`/bande/entiere/${figurine}.webp`) : portraitFigurine(figurine, 512)} alt="" data-portrait={!pose || undefined} />
      </div>
      <div className="gain-texte">
        <span>{gains.some((g) => g.cle.startsWith("commande:")) ? "Commande terminée" : "Bien joué"}</span>
        <h2 id="titre-gain">{niveau ? `Niveau ${fini ? p.niveau : p.niveau - 1}` : "Tout est fait"}</h2>
        <div>
          <p className="gain-xp">
            <b>+{xp} XP</b>
            <span>Niv. {niveau && !fini ? p.niveau : p.niveau + 1}</span>
          </p>
          <Jauge key={niveau && fini ? "neuf" : "avant"} part={temps === 0 ? avant : fini || !niveau ? avancement(p) : 1} />
        </div>
        <ul>
          {minax > 0 && (
            <li>
              <span className="vignette-defi" data-teinte="tous" aria-hidden="true">
                <span className="piece">M</span>
              </span>
              <span>
                <b>+{minax} Minax</b>
                <small>Tu en as {p.minax}</small>
              </span>
            </li>
          )}
          {titre && (
            <li>
              <span className="vignette-defi" data-teinte="etage" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- son portrait, servi par notre serveur */}
                <img src={portraitFigurine(figurine, 128)} alt="" />
              </span>
              <span>
                <b>{titre}</b>
                <small>Nouveau titre</small>
              </span>
            </li>
          )}
        </ul>
        <button type="button" className="bouton large" autoFocus onClick={() => feuille.current?.close()}>
          Continuer
        </button>
      </div>
      {fini &&
        Array.from({ length: 36 }, (_, i) => (
          <i
            key={i}
            className="confetti"
            aria-hidden="true"
            style={{ left: `${(i * 37) % 100}%`, background: COULEURS[i % 5], animationDuration: `${1.8 + (i % 7) * 0.22}s`, animationDelay: `${(i % 11) * 0.06}s`, rotate: `${(i * 97) % 90}deg` }}
          />
        ))}
    </dialog>
  );
}

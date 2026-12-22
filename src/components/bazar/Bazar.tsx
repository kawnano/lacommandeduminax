"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { compagnonOffert, essayer, OBJETS, objet, RAYONS, type Objet, type Rayon } from "@/lib/bazar";
import { BONUS_COMMANDE, prochain, type CommandeDTO } from "@/lib/progression";
import type { Resultat } from "@/lib/types";
import { avancement, Jauge } from "@/components/progression/Niveau";
import { poserCommande, useCommande } from "@/components/progression/magasin";
import { Confettis } from "@/components/progression/Confettis";
import { Scene } from "@/components/progression/Scene";
import { Dessin } from "./Dessin";
import { Jouet } from "@/components/site/Jouet";
import { jouerEffet } from "@/components/son/effets";
import { Icone } from "@/components/ui/Icone";
import { acheterObjet, porterObjet } from "@/server/progression/actions";

/** La largeur où la figurine reste à côté des objets (progression.css) ; en dessous, un objet s'essaie dans une feuille. */
const LARGE = "(min-width: 68.75rem)";

const Piece = () => (
  <span className="piece" aria-hidden="true">
    M
  </span>
);

/**
 * Le Bazar (docs/design/navigation/progression.md) : on essaie sur sa figurine, puis on achète. Sur ordinateur, survoler essaie et cliquer
 * affiche le prix sous la figurine ; au téléphone, toucher un objet ouvre une feuille où la figurine le porte.
 */
export function Bazar({ initiale, figurine, depart }: { initiale: CommandeDTO; figurine: string; /** L'objet demandé par le lien (?objet=). */ depart: string | null }) {
  const c = useCommande(initiale);
  const [rayon, setRayon] = useState<Rayon | null>(null);
  const [choisi, setChoisi] = useState<Objet | null>(() => objet(depart));
  const [survol, setSurvol] = useState<Objet | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  // Le nombre d'achats faits ici : chacun relance la fête.
  const [achats, setAchats] = useState(0);
  const feuille = useRef<HTMLDialogElement>(null);
  const { minax } = c.progression;
  const offert = compagnonOffert(figurine);

  function voir(o: Objet) {
    setErreur(null);
    setAchats(0);
    setChoisi(o);
    if (!matchMedia(LARGE).matches) feuille.current?.showModal();
  }
  function reposer() {
    setChoisi(null);
    setErreur(null);
    feuille.current?.close();
  }

  // Arrivé par le ticket de l'accueil : l'objet proposé est déjà sur la figurine.
  useEffect(() => {
    if (objet(depart) && !matchMedia(LARGE).matches) feuille.current?.showModal();
  }, [depart]);

  function agir(travail: () => Promise<Resultat<CommandeDTO>>, achat: boolean) {
    setErreur(null);
    demarrer(async () => {
      const r = await travail().catch(() => null);
      if (r?.ok) {
        poserCommande(r.donnees);
        jouerEffet(achat ? "caisse" : "valider");
        if (achat) setAchats((n) => n + 1);
      } else setErreur(r?.message ?? "Pas de réseau. Réessaie.");
    });
  }

  const montre = survol ?? choisi;
  const tenue = essayer(c.tenue, montre);
  const essayage = montre !== null && c.tenue[montre.rayon] !== montre.id;
  const rayons = rayon ? [rayon] : (Object.keys(RAYONS) as Rayon[]);

  const fiche = choisi && (
    <Fiche objet={choisi} offert={choisi.id === offert} c={c} enCours={enCours} erreur={erreur} acheter={() => agir(() => acheterObjet(choisi.id), true)} porter={(id) => agir(() => porterObjet(choisi.rayon, id), false)} />
  );

  return (
    <div className="bazar">
      <section className="bazar-heros" aria-label="Ma figurine" data-fete={achats > 0 || undefined}>
        {achats > 0 && <Confettis key={achats} />}
        <span className="bazar-niveau">Niv. {c.progression.niveau}</span>
        {essayage && <span className="bazar-essai">Essayage</span>}
        <Scene figurine={figurine} tenue={tenue} />
        {fiche ? (
          <div className="bazar-info">
            {fiche}
            <button type="button" className="rond" aria-label="Reposer" onClick={reposer}>
              <Icone nom="croix" />
            </button>
          </div>
        ) : (
          <div className="bazar-info">
            <span className="bazar-sur">Ton titre</span>
            <h2>{c.progression.titre}</h2>
            <p className="gain-xp">
              <b>
                {c.progression.xp} / {c.progression.palier} XP
              </b>
              <span>Niv. {c.progression.niveau + 1}</span>
            </p>
            <Jauge part={avancement(c.progression)} />
          </div>
        )}
      </section>

      <div className="bazar-etal">
        <header>
          <Jouet nom="bazar" />
          <h1>Le Bazar</h1>
          {/* Le solde se lit déjà dans le menu, au même moment : ici, il n'est que dit. */}
          <span className="cache" role="status" aria-label={`Tu as ${minax} Minax`} />
        </header>
        <div className="bazar-rayons" role="group" aria-label="Rayons">
          {([null, ...Object.keys(RAYONS)] as (Rayon | null)[]).map((r) => (
            <button key={r ?? "tout"} type="button" aria-pressed={rayon === r} onClick={() => setRayon(r)}>
              {r ? RAYONS[r] : "Tout"}
            </button>
          ))}
        </div>
        {rayons.map((ray, r) => (
          <section key={ray} aria-label={RAYONS[ray]}>
            {!rayon && <h2 className="section">{RAYONS[ray]}</h2>}
            <ul onPointerLeave={() => setSurvol(null)}>
              {OBJETS.filter((o) => o.rayon === ray).map((o, i) => {
                const aMoi = c.possedes.includes(o.id);
                return (
                  <li key={o.id}>
                    <button type="button" className="carte-objet" aria-pressed={choisi?.id === o.id} onClick={() => voir(o)} onPointerEnter={(e) => e.pointerType === "mouse" && setSurvol(o)}>
                      <span className="carte-objet-image" style={{ "--teinte": o.teinte } as React.CSSProperties}>
                        <Dessin objet={o} tot={r === 0 && i < 4} />
                      </span>
                      {c.tenue[o.rayon] === o.id && (
                        <span className="carte-objet-porte">
                          <Icone nom="coche" />
                          Équipé
                        </span>
                      )}
                      <b>{o.nom}</b>
                      {aMoi ? (
                        <small>{o.id === offert ? "Offerte" : "À toi"}</small>
                      ) : (
                        <span className="minax" data-cher={o.prix > minax || undefined}>
                          <Piece />
                          {o.prix}
                          <span className="cache"> Minax</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <dialog
        ref={feuille}
        className="feuille gain bazar-feuille"
        data-fete={achats > 0 || undefined}
        aria-label={choisi?.nom ?? "Objet"}
        onClose={() => {
          setChoisi(null);
          setErreur(null);
        }}
        onClick={(e) => e.target === e.currentTarget && feuille.current?.close()}
      >
        <Scene figurine={figurine} tenue={essayer(c.tenue, choisi)} />
        <button type="button" className="rond bazar-fermer" aria-label="Fermer" onClick={() => feuille.current?.close()}>
          <Icone nom="croix" />
        </button>
        <div className="bazar-info">{fiche}</div>
        {achats > 0 && <Confettis key={achats} />}
      </dialog>
    </div>
  );
}

/** Ce que l'on peut faire de l'objet choisi : un seul bouton, toujours au même endroit. */
function Fiche({ objet: o, offert, c, enCours, erreur, acheter, porter }: { objet: Objet; /** Venu avec la figurine : ni prix, ni « Retirer ». */ offert: boolean; c: CommandeDTO; enCours: boolean; erreur: string | null; acheter: () => void; porter: (id: string | null) => void }) {
  const manque = o.prix - c.progression.minax;
  const aMoi = c.possedes.includes(o.id);
  const porte = c.tenue[o.rayon] === o.id;
  const defi = prochain(c);
  return (
    <>
      <span className="bazar-sur">{o.rayon === "aura" ? "Aura" : "Compagnon"}</span>
      <h2>{o.nom}</h2>
      <p role={erreur ? "alert" : undefined}>{erreur ?? (offert ? "Offerte avec Le Randonneur" : porte ? "Sur ta figurine" : aMoi ? "À toi" : manque > 0 ? `Il te manque ${manque} Minax` : `Il te restera ${-manque} Minax`)}</p>
      {porte && offert ? null : porte ? (
        <button type="button" className="bouton sombre large" aria-busy={enCours} onClick={() => porter(null)}>
          Retirer
        </button>
      ) : aMoi ? (
        <button type="button" className="bouton large" aria-busy={enCours} onClick={() => porter(o.id)}>
          Équiper
        </button>
      ) : manque <= 0 ? (
        <button type="button" className="bouton large" aria-busy={enCours} onClick={acheter}>
          Acheter
          <span className="minax">
            <Piece />
            {o.prix}
          </span>
        </button>
      ) : defi ? (
        <Link href={defi.lien} prefetch={false} className="bouton sombre large">
          {defi.nom}
          <small>vers +{BONUS_COMMANDE} Minax</small>
        </Link>
      ) : (
        <button type="button" className="bouton large" disabled>
          Reviens demain
        </button>
      )}
    </>
  );
}

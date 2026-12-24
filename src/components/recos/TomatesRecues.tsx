"use client";

import { useEffect, useRef, useState } from "react";
import type { TomateDTO } from "@/lib/recos";
import { portraitFigurine, portraitNet } from "@/lib/figurines";
import { tomatesRecues } from "@/server/recos/actions";
import { calme, lancerTomate, milieu } from "./tomate";

const attendre = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Les tomates lancées sur mes recos depuis ma dernière visite : elles arrivent une par une sur ma figurine, puis je m'essuie.
 * Notées reçues dès qu'elles s'affichent : elles ne reviennent pas à la page suivante.
 */
export default function TomatesRecues({ tomates, figurine }: { tomates: TomateDTO[]; figurine: string }) {
  const boite = useRef<HTMLDialogElement>(null);
  const victime = useRef<HTMLDivElement>(null);
  const lanceur = useRef<HTMLImageElement>(null);
  /** Laquelle arrive ; après la dernière, on peut s'essuyer. */
  const [i, setI] = useState(0);
  const [touche, setTouche] = useState(false);
  const [fini, setFini] = useState(false);
  const t = tomates[i];

  useEffect(() => {
    // Une autre feuille est déjà ouverte (récompenses, réglages) : ce sera pour la page suivante.
    if (document.querySelector("dialog[open]")) return;
    boite.current?.showModal();
    void tomatesRecues(tomates.map((x) => ({ recoId: x.recoId, de: x.de.id })));
  }, [tomates]);

  useEffect(() => {
    let la = true;
    void (async () => {
      if (!boite.current?.open) return;
      await attendre(calme() ? 0 : 750);
      if (!la || !lanceur.current || !victime.current) return;
      lanceur.current.classList.add("lance");
      await lancerTomate(milieu(lanceur.current), victime.current, true);
      if (!la) return;
      setTouche(true);
      if (i === tomates.length - 1) return setFini(true);
      await attendre(1300);
      if (!la) return;
      setTouche(false);
      setI(i + 1);
    })();
    return () => {
      la = false;
    };
  }, [i, tomates]);

  function essuyer() {
    const duree = calme() ? 0 : 380;
    victime.current?.querySelectorAll(".eclat").forEach((e) => e.animate([{ opacity: 1 }, { opacity: 0, translate: "-50% 10%" }], { duration: duree, fill: "forwards" }));
    setTimeout(() => boite.current?.close(), duree);
  }

  return (
    <dialog
      ref={boite}
      className="tomates"
      aria-label={tomates.length > 1 ? "Tu as reçu des tomates" : "Tu as reçu une tomate"}
      onCancel={(e) => {
        e.preventDefault();
        essuyer();
      }}
    >
      <div className="victime" ref={victime}>
        {/* eslint-disable-next-line @next/next/no-img-element -- image fixe servie par notre serveur */}
        <img src={portraitFigurine(figurine, 512)} alt="" draggable={false} />
      </div>
      <p className="d-verdict" role="status">
        {touche && (
          <>
            <b>{t.de.nom}</b> trouve {t.titre} nul.
          </>
        )}
      </p>
      <button type="button" className="essuyer" hidden={!fini} onClick={essuyer}>
        M&apos;essuyer
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element -- image fixe servie par notre serveur */}
      <img key={i} ref={lanceur} {...portraitNet(t.de.figurine, 256)} alt="" className={`lanceur${i % 2 ? " droite" : ""}`} draggable={false} />
    </dialog>
  );
}

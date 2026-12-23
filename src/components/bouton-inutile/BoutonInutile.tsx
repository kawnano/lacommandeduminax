"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { deverrouiller } from "@/components/son/moteur";
import { imageSite } from "@/lib/images";
import { note } from "./sons";

type Moteur = typeof import("./lancer");

/** Les surprises (et leurs figurines) ne se chargent qu'au moment où l'on s'approche du bouton : rien de plus à l'ouverture du site. */
let moteur: Promise<Moteur> | null = null;
const charger = () =>
  (moteur ??= import("./lancer").catch((e: unknown) => {
    moteur = null;
    throw e;
  }));

/**
 * Le bouton inutile (docs/design/bouton-inutile/README.md) : un appui, une surprise au hasard, et la page revient comme avant.
 * Dans la colonne sur ordinateur ; posé sur le menu, à l'accueil seulement, sur téléphone.
 */
export function BoutonInutile() {
  const chemin = usePathname();
  const bouton = useRef<HTMLButtonElement>(null);
  const [presse, setPresse] = useState(false);
  const [attend, setAttend] = useState(false);
  const [image, setImage] = useState(false);

  // Quitter la page coupe la surprise.
  useEffect(() => () => void moteur?.then((m) => m.arreter()).catch(() => {}), [chemin]);

  useEffect(() => {
    const echap = (e: KeyboardEvent) => {
      if (e.key === "Escape") void moteur?.then((m) => m.arreter()).catch(() => {});
    };
    addEventListener("keydown", echap);
    // L'image du bouton enfoncé arrive après tout le reste.
    const t = setTimeout(() => setImage(true), 2500);
    return () => {
      removeEventListener("keydown", echap);
      clearTimeout(t);
    };
  }, []);

  const approcher = () => {
    setImage(true);
    charger().catch(() => {});
  };
  const enfoncer = () => {
    approcher();
    deverrouiller();
    setPresse(true);
    note(170, 0, 0.07, 0.3, { forme: "triangle", vers: 90 });
  };
  const relacher = () => setTimeout(() => setPresse(false), 90);

  async function appuyer(auClavier: boolean) {
    if (attend) return;
    deverrouiller();
    if (auClavier) {
      setPresse(true);
      setTimeout(() => setPresse(false), 160);
    }
    note(240, 0.09, 0.05, 0.2, { forme: "triangle", vers: 420 });
    setAttend(true);
    const m = await charger().catch(() => null);
    setAttend(false);
    if (m && bouton.current?.isConnected) void m.lancer(bouton.current);
  }

  return (
    <div className="bi-place" data-accueil={chemin === "/" || undefined}>
      <button
        ref={bouton}
        type="button"
        className={`bi${presse ? " presse" : ""}`}
        aria-busy={attend || undefined}
        aria-label="Le bouton inutile"
        data-son="aucun"
        onPointerEnter={approcher}
        onFocus={approcher}
        onPointerDown={enfoncer}
        onPointerUp={relacher}
        onPointerLeave={relacher}
        onPointerCancel={relacher}
        onClick={(e) => void appuyer(e.detail === 0)}
      >
        <span className="bi-corps">
          {/* eslint-disable-next-line @next/next/no-img-element -- petite image fixe, servie telle quelle */}
          <img className="bi-leve" src={imageSite("/menu/bouton-haut.webp")} alt="" width={264} height={220} decoding="async" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element -- la même, enfoncée */}
          {image && <img className="bi-enfonce" src={imageSite("/menu/bouton-bas.webp")} alt="" width={264} height={220} decoding="async" draggable={false} />}
        </span>
      </button>
    </div>
  );
}

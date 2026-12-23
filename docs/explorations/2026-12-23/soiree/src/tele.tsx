/** Le grand écran, relié au serveur local. */
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { deverrouiller } from "@/components/son/moteur";
import type { VueEcran } from "./commun";
import { Ecran } from "./Ecran";
import { ouvrirFlux } from "./lien";

const { adresse, qr } = (window as unknown as { GS: { adresse: string; qr: string } }).GS;

function Tele() {
  const [vue, setVue] = useState<VueEcran | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [relie, setRelie] = useState(true);
  const ecouteurs = useRef(new Set<(t: string) => void>());
  useEffect(
    () =>
      ouvrirFlux(
        "/flux/ecran",
        {
          vue: (d) => setVue(JSON.parse(d) as VueEcran),
          image: (d) => ecouteurs.current.forEach((f) => f(d)),
          photo: (d) => setPhoto(JSON.parse(d) as string | null),
        },
        setRelie,
      ).fermer,
    [],
  );
  useEffect(() => {
    // Le son attend un premier geste ; l'écran, lui, ne doit pas s'éteindre (là où le navigateur le permet).
    const debut = () => {
      deverrouiller();
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    };
    addEventListener("pointerdown", debut, { once: true });
    addEventListener("keydown", deverrouiller, { once: true });
    navigator.wakeLock?.request("screen").catch(() => {});
    return () => removeEventListener("pointerdown", debut);
  }, []);
  const images = useCallback((f: (t: string) => void) => {
    ecouteurs.current.add(f);
    return () => void ecouteurs.current.delete(f);
  }, []);
  const envoyerPhoto = useCallback((image: string) => {
    setPhoto(image);
    void fetch("/photo", { method: "POST", body: image }).catch(() => {});
  }, []);
  return vue && <Ecran flux={{ vue: relie ? vue : { ...vue, pause: "ecran" }, images }} adresse={adresse} qr={qr} photo={photo} surPhoto={envoyerPhoto} />;
}
createRoot(document.getElementById("racine")!).render(<Tele />);

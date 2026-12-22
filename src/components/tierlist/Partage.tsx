"use client";

import { useState } from "react";
import { Icone } from "@/components/ui/Icone";

/**
 * Partager : l'image de la tierlist (faite par notre serveur) et le lien.
 * Au téléphone, la feuille de partage du système (Discord, messages…) ; sinon l'image se télécharge et le lien se copie.
 */
export function Partage({ id, code, titre, principal = false }: { id: string; code: string; titre: string; principal?: boolean }) {
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const adresseImage = `/api/tierlist/${encodeURIComponent(id)}/image?p=${encodeURIComponent(code)}`;
  const nomFichier = `${titre.toLowerCase().replace(/[^a-z0-9àâçéèêëîïôûùüÿœ]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "tierlist"}.png`;

  function dire(m: string) {
    setMessage(m);
    setTimeout(() => setMessage(null), 2500);
  }

  async function partagerImage() {
    setEnCours(true);
    try {
      const r = await fetch(adresseImage);
      if (!r.ok) throw new Error();
      const fichier = new File([await r.blob()], nomFichier, { type: "image/png" });
      if (navigator.canShare?.({ files: [fichier] })) {
        await navigator.share({ files: [fichier], title: titre }).catch(() => {});
      } else {
        const url = URL.createObjectURL(fichier);
        const a = Object.assign(document.createElement("a"), { href: url, download: nomFichier });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        dire("Image enregistrée");
      }
    } catch {
      dire("L'image n'a pas pu être faite. Réessaie.");
    } finally {
      setEnCours(false);
    }
  }

  async function partagerLien() {
    const url = `${location.origin}/tierlist/${id}`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ url, title: titre }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      dire("Lien copié");
    } catch {
      dire(url);
    }
  }

  return (
    <>
      <button type="button" className={principal ? "bouton" : "bouton second"} onClick={partagerImage} aria-busy={enCours}>
        <Icone nom="photo" />
        {principal ? "Partager l'image" : "Image"}
      </button>
      <button type="button" className="bouton second" onClick={partagerLien} aria-label={principal ? "Envoyer le lien" : undefined}>
        <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
        </svg>
        Lien
      </button>
      <p role="status" className="tl-dit">
        {message}
      </p>
    </>
  );
}

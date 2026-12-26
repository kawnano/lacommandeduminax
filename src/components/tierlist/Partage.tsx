"use client";

import { useState } from "react";
import { partagerSurDiscord } from "@/server/tierlist/actions";
import { Icone } from "@/components/ui/Icone";

/**
 * Partager : l'image de la tierlist (faite par notre serveur) et le lien.
 * `lien` : l'adresse qui s'ouvre sur ce classement (voir `adresseTierlist`).
 * `discord` : un salon est branché ; une touche y envoie l'image, sans rien télécharger.
 * Au téléphone, la feuille de partage du système (Discord, messages…) ; sinon l'image se télécharge et le lien se copie.
 */
export function Partage({ id, code, titre, lien, principal = false, discord = false }: { id: string; code: string; titre: string; lien: string; principal?: boolean; discord?: boolean }) {
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  /** Le classement déjà envoyé : le bouton le dit, et ne le renvoie pas. */
  const [envoye, setEnvoye] = useState<string | null>(null);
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

  async function envoyerDiscord() {
    if (envoi || envoye === code) return;
    setEnvoi(true);
    try {
      const r = await partagerSurDiscord(id, code);
      if (r.ok) setEnvoye(code);
      else dire(r.message);
    } catch {
      dire("L'envoi n'a pas marché. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  async function partagerLien() {
    const url = `${location.origin}${lien}`;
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
      {discord && (
        <button type="button" className="bouton tl-seul" onClick={envoyerDiscord} aria-busy={envoi} aria-disabled={envoye === code}>
          {envoye === code ? (
            <Icone nom="coche" />
          ) : (
            <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" style={{ fill: "currentColor", stroke: "none" }}>
              <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.011c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.029 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.029ZM8.02 15.331c-1.183 0-2.157-1.086-2.157-2.42 0-1.332.955-2.418 2.157-2.418 1.21 0 2.176 1.095 2.157 2.419 0 1.333-.956 2.419-2.157 2.419Zm7.975 0c-1.183 0-2.157-1.086-2.157-2.42 0-1.332.955-2.418 2.157-2.418 1.21 0 2.176 1.095 2.157 2.419 0 1.333-.946 2.419-2.157 2.419Z" />
            </svg>
          )}
          {envoye === code ? "Envoyé sur Discord" : "Envoyer sur Discord"}
        </button>
      )}
      <button type="button" className={principal && !discord ? "bouton" : "bouton second"} onClick={partagerImage} aria-busy={enCours}>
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

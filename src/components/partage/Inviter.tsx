"use client";

import { useId, useRef, useState } from "react";
import { Icone } from "@/components/ui/Icone";

/** L'icône « inviter » : une personne et un plus, au trait du comptoir. */
export function IconeInviter() {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15 19v-1.500a3.500 3.500 0 0 0-3.500-3.500h-4A3.500 3.500 0 0 0 4 17.500V19M9.500 4a3.500 3.500 0 1 0 .01 0ZM19 8v6M16 11h6" />
    </svg>
  );
}

const TEXTE = "Viens sur La Commande du Minax";

/**
 * Inviter des amis (maquette du 18/12, docs/design/partage/README.md). Au téléphone : la feuille de partage du téléphone
 * (Messages, WhatsApp, Discord… selon les applis de chacun). Ailleurs : une fenêtre avec l'aperçu que verront les amis,
 * le lien à copier et un code à scanner. `qr` est le dessin SVG du code, fait par notre serveur (src/components/partage/CarteInviter.tsx).
 */
export function Inviter({ adresse, qr, className, etiquette, children, ...attributs }: { adresse: string; qr: string; className: string; etiquette?: string; children: React.ReactNode } & { [k: `data-${string}`]: string }) {
  const feuille = useRef<HTMLDialogElement>(null);
  const titre = useId();
  const [ouverte, setOuverte] = useState(false);
  const [copie, setCopie] = useState<string | null>(null);

  async function inviter() {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      // Annulé par la personne : rien à faire. Refusé par le navigateur : la fenêtre prend le relais.
      const ok = await navigator.share({ title: "La Commande du Minax", text: TEXTE, url: adresse }).then(
        () => true,
        (e: unknown) => e instanceof DOMException && e.name === "AbortError",
      );
      if (ok) return;
    }
    setCopie(null);
    setOuverte(true);
    feuille.current?.showModal();
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(adresse);
      setCopie("Lien copié");
    } catch {
      setCopie("Copie impossible : sélectionne le lien");
    }
  }

  const affichee = adresse.replace(/^https?:\/\//, "");
  return (
    <>
      <button type="button" className={className} aria-label={etiquette} aria-haspopup="dialog" onClick={inviter} {...attributs}>
        {children}
      </button>
      <dialog ref={feuille} className="feuille feuille-inviter" aria-labelledby={titre} onClose={() => setOuverte(false)}>
        <header>
          <h2 id={titre} className="section">
            Inviter
          </h2>
          <button type="button" className="rond" aria-label="Fermer" onClick={() => feuille.current?.close()}>
            <Icone nom="croix" />
          </button>
        </header>
        <div className="inviter-corps">
          {/* L'image n'est demandée qu'à l'ouverture. */}
          {ouverte && (
            // eslint-disable-next-line @next/next/no-img-element -- image faite par notre serveur, déjà à la bonne taille
            <img className="inviter-apercu" src="/partage/liens/site.jpg?v=1" width={1200} height={630} alt="L'aperçu que verront tes amis" />
          )}
          <div className="inviter-lien">
            <div className="inviter-champ">
              <input className="saisie" readOnly value={affichee} aria-label="Lien du site" onFocus={(e) => e.currentTarget.select()} />
              <button type="button" className="bouton large" onClick={copier}>
                {copie === "Lien copié" ? <Icone nom="coche" /> : null}
                {copie === "Lien copié" ? "Copié" : "Copier le lien"}
              </button>
            </div>
            <figure className="inviter-qr">
              <span dangerouslySetInnerHTML={{ __html: qr }} />
              <figcaption>À scanner</figcaption>
            </figure>
          </div>
          <p role="status" className="doux petit min-h-5">
            {copie && copie !== "Lien copié" ? copie : null}
          </p>
        </div>
      </dialog>
    </>
  );
}

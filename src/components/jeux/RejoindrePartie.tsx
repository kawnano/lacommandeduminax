"use client";

/* eslint-disable @next/next/no-img-element -- petite image fixe servie par notre serveur */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LETTRES_CODE, LONGUEUR_CODE, lireCode } from "@/lib/balance";
import { imageSite } from "@/lib/images";
import { useSaisieRattrapee } from "@/components/ui/useSaisieRattrapee";

const PLACES = Array.from({ length: LONGUEUR_CODE }, (_, i) => i);
/** Ce qu'on garde de la saisie : les lettres d'un code (jamais I ni O, qu'on prend pour 1 et 0), en majuscules. */
const garder = (brut: string) => [...brut.toUpperCase()].filter((l) => LETTRES_CODE.includes(l)).slice(0, LONGUEUR_CODE).join("");
/** Un lien d'invitation collé en entier vaut son code. */
const colle = (texte: string) => garder(/\/jouer\/([a-z]{4})\b/i.exec(texte)?.[1] ?? texte);

/**
 * Rejoindre n'importe quel jeu en direct avec le code reçu, tout en haut de Jeux (le PO, 19/12 : extrêmement facile d'accès).
 * Une carte et quatre places à remplir : la quatrième lettre fait entrer, sans bouton (le PO, 26/12 : le bouton gris était bizarre).
 */
export function RejoindrePartie() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [enRoute, partir] = useTransition();
  const champ = useSaisieRattrapee<HTMLInputElement>(code, (t) => saisir(garder(t)));

  function saisir(suite: string) {
    setCode(suite);
    const lu = lireCode(suite);
    if (!lu || enRoute) return;
    champ.current?.blur();
    partir(() => {
      router.push(`/jouer/${lu}`);
      // De retour ici, les places sont vides.
      setCode("");
    });
  }

  return (
    <label className="rejoindre-partie" data-en-route={enRoute || undefined}>
      <img className="jouet" src={imageSite("/menu/rangements/cle.webp")} alt="" width={160} height={160} decoding="async" draggable={false} />
      <span className="rp-mots" aria-hidden="true">
        <b>Rejoindre</b> avec un code
      </span>
      <input
        ref={champ}
        value={code}
        onChange={(e) => saisir(garder(e.target.value))}
        onPaste={(e) => {
          e.preventDefault();
          saisir(colle(e.clipboardData.getData("text")));
        }}
        // Les places se remplissent de gauche à droite : le curseur reste au bout.
        onSelect={(e) => e.currentTarget.setSelectionRange(code.length, code.length)}
        aria-label="Code d'une partie"
        aria-describedby="aide-code"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
      <span id="aide-code" className="cache">
        Quatre lettres. La partie s&apos;ouvre à la dernière.
      </span>
      <span className="rp-places" aria-hidden="true">
        {PLACES.map((i) => (
          <span key={i} data-ici={i === code.length || undefined}>
            {code[i]}
          </span>
        ))}
      </span>
    </label>
  );
}

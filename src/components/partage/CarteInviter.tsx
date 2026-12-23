/* eslint-disable @next/next/no-img-element -- petite image fixe, comme les dessins des cartes de jeux */
import { adresseSite, codeQr } from "./qr";
import { Inviter } from "./Inviter";
import { imageSite } from "@/lib/images";

/**
 * Inviter, dans le carrousel de l'accueil : une affiche au format des jeux (src/components/jeux/CarteJeu.tsx), en dernier.
 * Elle ouvre le partage (src/components/partage/Inviter.tsx). L'accueil tient ainsi dans l'écran, au téléphone comme sur ordinateur.
 */
export function CarteInviter() {
  const adresse = adresseSite();
  return (
    <Inviter adresse={adresse} qr={codeQr(adresse)} className="carte-jeu" data-jeu="inviter" data-taille="petite">
      <span className="cj-decor" aria-hidden="true">
        <img className="cj-potes" src={imageSite("/partage/potes.webp")} srcSet={`${imageSite("/partage/potes.webp")} 1x, ${imageSite("/partage/potes-2x.webp")} 2x`} alt="" width={362} height={300} loading="lazy" />
      </span>
      <span className="cj-bas">
        <b className="carte-jeu-nom">Inviter</b>
        <span className="carte-jeu-accroche">Partager le site</span>
      </span>
    </Inviter>
  );
}

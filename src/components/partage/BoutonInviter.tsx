import { AmisEnLigne } from "@/components/site/AmisEnLigne";
import { imageSite } from "@/lib/images";
import { adresseSite, codeQr } from "./qr";
import { Inviter } from "./Inviter";

/**
 * Le bouton Inviter du haut du site pour un visiteur, à côté de Réglages (le PO, 18/12 : « les deux »). Illustré en relief comme la roue des réglages
 * à côté de lui (le PO, 22/12 : tous les boutons dans la DA) : la tête de la figurine de base et une pastille rouge « + ».
 */
export function BoutonInviter() {
  const adresse = adresseSite();
  return (
    <Inviter adresse={adresse} qr={codeQr(adresse)} className="rond bouton-inviter" etiquette="Inviter des amis">
      {/* eslint-disable-next-line @next/next/no-img-element -- petite image fixe servie par notre serveur, comme les illustrations du menu */}
      <img src={imageSite("/menu/inviter.webp")} alt="" width={160} height={160} decoding="async" draggable={false} className="jouet" />
    </Inviter>
  );
}

/** Pour un membre, le même bouton montre d'abord qui est en ligne ; Inviter est au bas de sa liste (le PO, 22/12). */
export function BoutonEnLigne({ visible }: { visible: boolean }) {
  const adresse = adresseSite();
  return <AmisEnLigne adresse={adresse} qr={codeQr(adresse)} visible={visible} />;
}

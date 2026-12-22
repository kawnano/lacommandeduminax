/**
 * L'atelier des immeubles, en arrière-plan (Web Worker) : il construit les variantes une à une et les envoie à la page,
 * qui n'a plus qu'à les poser sur la carte graphique. Rien ne bloque la course pendant que la rue se remplit.
 */
import { hasard, immeuble } from "./immeubles";
import { zone } from "./lettres";

export type Commande = { graine: number; depart: number; total: number };
export type Livraison = { n: number; largeur: number; pres: [Float32Array, Uint32Array]; loin: [Float32Array, Uint32Array] };

const ici = self as unknown as { onmessage: ((e: MessageEvent<Commande>) => void) | null; postMessage: (m: Livraison, t: Transferable[]) => void };
ici.onmessage = (e) => {
  const { graine, depart, total } = e.data;
  const h = hasard(graine);
  // les mêmes tirages que dans la page : la variante n a la même graine des deux côtés
  const graines = Array.from({ length: total }, () => Math.floor(h() * 4294967296));
  for (let n = depart; n < total; n++) {
    const pres = immeuble(hasard(graines[n]), zone),
      loin = immeuble(hasard(graines[n]), zone, true);
    const l: Livraison = { n, largeur: pres.largeur, pres: [new Float32Array(pres.maillage.s), new Uint32Array(pres.maillage.i)], loin: [new Float32Array(loin.maillage.s), new Uint32Array(loin.maillage.i)] };
    ici.postMessage(l, [l.pres[0].buffer, l.pres[1].buffer, l.loin[0].buffer, l.loin[1].buffer]);
  }
};

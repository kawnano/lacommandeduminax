/**
 * La fluidité avant tout : si une image prend plus de 25 ms en moyenne, on calcule moins, par paliers. Si baisser n'y change rien (un
 * téléphone bridé à trente images par seconde pour économiser sa batterie), on rend la belle image.
 */
import { PAS_A_PAS, reglages } from "../commun/kit";
import type { Qualite } from "./rendu";

const LIMITE = 25;
/** Combien d'images on regarde avant de juger, et combien on laisse passer après un changement. */
const FENETRE = 45;
const REPOS = 20;
/** Sur un appareil très lent, on n'attend pas tant d'images : ce temps suffit (ms). */
const JUGE = 1600;
const PALIERS: (Qualite & { nettete: number })[] = [
  { nettete: 1, ville: 1, reflet: true, ombres: 1, lissage: 4 },
  { nettete: 0.8, ville: 0.85, reflet: true, ombres: 2, lissage: 4 },
  { nettete: 0.65, ville: 0.75, reflet: true, ombres: 2, lissage: 2 },
  { nettete: 0.5, ville: 0.7, reflet: false, ombres: 3, lissage: 0 },
];

export function suivreQualite(vers: Qualite) {
  const ecran = PAS_A_PAS ? Number(reglages.get("nettete") ?? 1) : Math.min(2, devicePixelRatio || 1);
  let palier = Math.min(PALIERS.length - 1, Number(reglages.get("palier") ?? 0) || 0);
  let nb = -REPOS;
  let somme = 0;
  let avant = 0;
  let repos = 0;
  // Un onglet qui revient n'est pas un appareil lent : on recommence à compter.
  document.addEventListener("visibilitychange", () => {
    nb = -REPOS;
    somme = repos = 0;
  });
  let fige = PAS_A_PAS || reglages.has("palier");
  const moyennes: number[] = [];
  const appliquer = () => {
    const { ville, reflet, ombres, lissage } = PALIERS[palier];
    Object.assign(vers, { ville, reflet, ombres, lissage });
    nb = -REPOS;
    somme = repos = 0;
  };
  appliquer();
  return {
    nettete: () => Math.max(Math.min(ecran, 0.7), ecran * PALIERS[palier].nettete),
    etat: () => ({ palier, moyennes: moyennes.map((m) => Math.round(m * 10) / 10) }),
    /** À chaque image affichée ; vrai quand la taille de l'image change. */
    mesurer(maintenant: number) {
      const d = maintenant - avant;
      avant = maintenant;
      if (fige) return false;
      if (nb < 0) {
        repos += Math.min(d, 1000);
        nb = repos > JUGE ? 0 : nb + 1;
        return false;
      }
      nb++;
      somme += d;
      if (nb < FENETRE && (somme < JUGE || nb < 4)) return false;
      const m = somme / nb;
      nb = somme = 0;
      if (m <= LIMITE) return false;
      moyennes.push(m);
      if (palier === 2 && m > 32 && m < 35 && Math.abs(moyennes[0] - m) < 1.2) {
        palier = 0;
        fige = true;
      } else if (palier < PALIERS.length - 1) palier++;
      else {
        fige = true;
        return false;
      }
      appliquer();
      return true;
    },
  };
}

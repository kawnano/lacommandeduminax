/**
 * Les figurines d'une scène, appelées par leur nom : chacune est chargée une fois, posée à la même hauteur que les autres (tête agrandie
 * comprise), et remplacée par la figurine de base quand elle n'a pas de modèle animé (celles de l'atelier).
 */
import { estAnimable, PROPORTIONS, PROPORTIONS_BASE } from "@/lib/figurines-animees";
import { FIGURINE_BASE } from "@/lib/figurines";
import { adresseVisage, preparerVisage } from "@/components/figurines/visage-jeu";
import type { ModeleFigurine, PoseFigurine } from "./figurines";
import type { PleinJour } from "./moteur";

const modele3d = (figurine: string) => (estAnimable(figurine) ? figurine : FIGURINE_BASE);

/** `hauteur` : celle de toutes les figurines, en unités de scène, avant l'agrandissement demandé par `taille`. */
export function creerTroupe(moteur: PleinJour, hauteur: number, arret: AbortSignal) {
  const modeles = new Map<string, ModeleFigurine | null>();
  function charger(figurine: string) {
    const id = modele3d(figurine);
    if (modeles.has(id)) return;
    modeles.set(id, null);
    moteur.charger(adresseVisage(id), arret, preparerVisage(id)).then(
      (m) => modeles.set(id, m),
      () => {}, // Sa place reste vide : la partie continue.
    );
  }
  /** Rien tant que son modèle n'est pas arrivé. */
  function poser(figurine: string, o: Partial<PoseFigurine>): PoseFigurine[] {
    const m = modeles.get(modele3d(figurine));
    if (!m) return [];
    const p = estAnimable(figurine) ? PROPORTIONS[figurine] : PROPORTIONS_BASE;
    const taille = hauteur / ((p.cou - m.bas) * p.corps + (Math.min(m.haut, 1.05) - p.cou) * p.tete);
    return [{ modele: m, proportions: p, x: 0, y: 0, z: 0, ...o, taille: taille * (o.taille ?? 1) }];
  }
  return { charger, poser };
}

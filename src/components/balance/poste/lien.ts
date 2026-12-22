/** Entre l'écran (React) et la scène : ma place sur le cadran, lue à chaque image, et la valeur que montre le doigt. */
export type Lien = ReturnType<typeof creerLien>;

export function creerLien() {
  let position: number | null = null;
  let viseur: ((x: number, y: number) => number) | null = null;
  return {
    placer: (v: number | null) => void (position = v),
    position: () => position,
    /** La scène dit comment lire un point de l'écran ; null quand elle s'en va. */
    brancher: (f: typeof viseur) => void (viseur = f),
    /** Un point de la fenêtre, en valeur du cadran ; null sans scène. */
    valeur: (x: number, y: number) => viseur?.(x, y) ?? null,
  };
}

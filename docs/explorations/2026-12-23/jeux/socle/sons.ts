/** Les bruitages et la petite musique d'un prototype, fabriqués dans le navigateur avec les outils du site. */
import { type Voies } from "@/components/son/bruitages";
import { appliquer, deverrouiller, voiesAudio } from "@/components/son/moteur";
import { changerReglages, reglages } from "@/components/son/reglages";

/** Au premier geste : le navigateur autorise le son. La musique attend qu'on la demande. */
export function preparerSon() {
  changerReglages({ musique: false });
  const ouvrir = () => {
    deverrouiller();
    appliquer();
  };
  for (const e of ["pointerdown", "keydown", "touchend"]) addEventListener(e, ouvrir, { passive: true });
}
/** Joue un bruitage écrit avec note() et souffle() ; rien si le son est coupé. */
export function jouer(f: (v: Voies, t: number) => void) {
  const v = voiesAudio();
  if (!v || !reglages().effets) return;
  f(v, v.c.currentTime + 0.005);
}
export const effetsAllumes = () => reglages().effets;
export const musiqueAllumee = () => reglages().musique;
export function basculerEffets() {
  changerReglages({ effets: !reglages().effets });
  appliquer();
}
export function basculerMusique() {
  changerReglages({ musique: !reglages().musique });
  appliquer();
}

/**
 * Une boucle de musique : `pas(voies, n, t, d)` écrit la double-croche numéro n à l'heure t ; il doit relier ses notes à `voies.effets`,
 * qui est ici la voie de la musique. Elle ne joue que si la personne l'a demandée.
 */
export function boucler(tempo: number, pas: (v: Voies, n: number, t: number, d: number) => void) {
  const d = 60 / tempo / 4;
  let n = 0;
  let suivant = 0;
  setInterval(() => {
    const v = voiesAudio();
    if (!v || !reglages().musique || v.c.state !== "running") {
      suivant = 0;
      return;
    }
    const voie = { ...v, effets: v.musique, echoEffets: v.echoMusique } as Voies;
    if (!suivant) suivant = v.c.currentTime + 0.1;
    while (suivant < v.c.currentTime + 0.25) {
      pas(voie, n++, suivant, d);
      suivant += d;
    }
  }, 60);
}

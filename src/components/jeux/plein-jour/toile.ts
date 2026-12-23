/**
 * La toile d'un décor en plein jour posée dans un élément : elle suit sa taille, avance avec l'heure, s'allège si l'appareil peine, et prévient
 * (`surPanne`) quand il vaut mieux passer au dessin à plat, ou quand le téléphone a repris la carte graphique (`perdue` : on peut
 * remonter la scène, voir useRelance.ts). La toile est créée ici et non par React : une page quittée puis retrouvée
 * repart avec une toile neuve.
 */
import { creerFinesse } from "../finesse";
import { enPartance } from "./depart";
import { forcee, noterTropLent, tropLent } from "./possible";

/** Une image qui ne bouge pas (démos, mouvements réduits) ne se redessine que de temps en temps : un visage qui cligne, une figurine qui arrive. */
const IMMOBILE_MS = 250;
/** Au-delà, même allégé, le jeu passe au dessin à plat. */
const TRES_LENTE_MS = 70;

/** Ce que la toile demande à la scène d'un jeu. */
export type SceneToile = { dessiner: () => void; taille: (l: number, h: number, finesse: number) => void; perdue: () => boolean; detruire: () => void };

export type Toile<S extends SceneToile> = {
  scene: S;
  toile: HTMLCanvasElement;
  taille: () => { l: number; h: number };
  /** Remet la toile à la taille de l'écran (après une photo). */
  remettre: () => void;
  arreter: () => void;
};

/**
 * `jeu` et `classe` : le nom court du jeu et la classe de sa toile. `creer` fait sa scène. `pas(dt)` est appelé avant chaque image, avec
 * le temps vraiment écoulé en secondes. `immobile` : rien ne se déroule (la démo d'un accueil, en mouvements réduits). Rend null si l'appareil ne sait pas faire : rien n'est ajouté à la page.
 */
export function monterToile<S extends SceneToile>(
  hote: HTMLElement,
  { jeu, classe, creer, pas, surTaille, surPanne, immobile = false }: { jeu: string; classe: string; creer: (toile: HTMLCanvasElement, forcer: boolean) => S | null; pas: (dt: number) => void; surTaille: () => void; surPanne: (perdue?: boolean) => void; immobile?: boolean },
): Toile<S> | null {
  const forcer = forcee(jeu);
  if (!forcer && tropLent(jeu)) return null;
  const toile = document.createElement("canvas");
  toile.className = classe;
  toile.setAttribute("aria-hidden", "true");
  let creee: S | null = null;
  try {
    creee = creer(toile, forcer);
  } catch {
    creee = null; // La carte graphique a refusé un dessin : le jeu continue à plat.
  }
  if (!creee) return null;
  const scene = creee;
  hote.append(toile);

  const finesse = creerFinesse();
  let l = 1;
  let h = 1;
  let dessinee = -Infinity;
  const remettre = () => {
    scene.taille(l, h, forcer ? 1 : finesse.valeur());
    dessinee = -Infinity;
  };
  const mesurer = () => {
    l = Math.max(1, hote.clientWidth);
    h = Math.max(1, hote.clientHeight);
    remettre();
    surTaille();
  };
  const observateur = new ResizeObserver(mesurer);
  observateur.observe(hote);

  let image = 0;
  const nee = performance.now();
  let avant = nee;
  let vivante = true;
  const panne = (perdue?: boolean) => {
    if (!vivante) return;
    arreter();
    surPanne(perdue);
  };
  function alleger(dt: number) {
    if (forcer) return;
    if (finesse.mesurer(dt * 1000)) remettre();
    else if (finesse.traine(TRES_LENTE_MS)) {
      noterTropLent(jeu);
      panne();
    }
  }
  function boucle(t: number) {
    if (!vivante) return;
    if (scene.perdue()) return panne(true);
    const dt = Math.max(0, (t - avant) / 1000);
    avant = t;
    if (enPartance(nee, performance.now())) {
      image = requestAnimationFrame(boucle);
      return;
    }
    pas(dt);
    if (!immobile) {
      scene.dessiner();
      alleger(dt);
    } else if (t - dessinee >= IMMOBILE_MS) {
      dessinee = t;
      scene.dessiner();
    }
    image = requestAnimationFrame(boucle);
  }
  function arreter() {
    vivante = false;
    cancelAnimationFrame(image);
    observateur.disconnect();
    scene.detruire();
    toile.remove();
  }
  image = requestAnimationFrame((t) => {
    avant = t;
    mesurer();
    boucle(t);
  });
  return { scene, toile, taille: () => ({ l, h }), remettre, arreter };
}

/** Les bords laissés à l'interface autour de l'élément `libre` : la caméra se cale dedans. */
export function margesAutour(hote: HTMLElement, libre: Element | null, bord = 10): [number, number, number, number] {
  if (!libre) return [0, 0, 0, 0];
  const a = hote.getBoundingClientRect();
  const b = libre.getBoundingClientRect();
  if (b.width < 40 || b.height < 40) return [0, 0, 0, 0];
  return [b.top - a.top + bord, a.right - b.right, a.bottom - b.bottom + bord, b.left - a.left];
}

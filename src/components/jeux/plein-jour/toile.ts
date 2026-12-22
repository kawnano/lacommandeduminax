/**
 * La toile d'un décor en plein jour posée dans un élément : elle suit sa taille, avance avec l'heure, s'allège si l'appareil peine, et prévient
 * (`surPanne`) quand il vaut mieux passer au dessin à plat. La toile est créée ici et non par React : une page quittée puis retrouvée
 * repart avec une toile neuve.
 */
import { creerFinesse } from "../finesse";

/** `?<jeu>3d` dans l'adresse (`?file3d`) : la 3D même sans carte graphique (captures et tests). */
const forcee = (jeu: string) => new URLSearchParams(location.search).has(`${jeu}3d`);
const garde = (jeu: string) => `${jeu}:a-plat`;
const tropLent = (jeu: string) => {
  try {
    return sessionStorage.getItem(garde(jeu)) !== null;
  } catch {
    return false;
  }
};
const noterTropLent = (jeu: string) => {
  try {
    sessionStorage.setItem(garde(jeu), "1");
  } catch {
    /* navigation privée : on réessaiera la 3D la prochaine fois */
  }
};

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
 * le temps vraiment écoulé en secondes. Rend null si l'appareil ne sait pas faire : rien n'est ajouté à la page.
 */
export function monterToile<S extends SceneToile>(
  hote: HTMLElement,
  { jeu, classe, creer, pas, surTaille, surPanne }: { jeu: string; classe: string; creer: (toile: HTMLCanvasElement, forcer: boolean) => S | null; pas: (dt: number) => void; surTaille: () => void; surPanne: () => void },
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
  const remettre = () => scene.taille(l, h, forcer ? 1 : finesse.valeur());
  const mesurer = () => {
    l = Math.max(1, hote.clientWidth);
    h = Math.max(1, hote.clientHeight);
    remettre();
    surTaille();
  };
  const observateur = new ResizeObserver(mesurer);
  observateur.observe(hote);

  let image = 0;
  let avant = performance.now();
  let vivante = true;
  const panne = () => {
    if (!vivante) return;
    arreter();
    surPanne();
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
    if (scene.perdue()) return panne();
    const dt = Math.max(0, (t - avant) / 1000);
    avant = t;
    pas(dt);
    scene.dessiner();
    alleger(dt);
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

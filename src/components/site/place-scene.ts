/**
 * Où poser la scène du bas des pages (sapin, cadeaux…), selon la place qui reste sous le contenu :
 * - « fond » : la page tient dans l'écran avec la scène, elle se pose dans le vide du bas ;
 * - « cache » : la page tient dans l'écran mais pas la scène, on ne la montre pas (une page qui tient ne doit pas défiler) ;
 * - « pied » : la page défile déjà, la scène vient tout en bas et le contenu lui laisse sa place.
 * Rien hors période : la scène est alors cachée par la feuille de style.
 *
 * Lancée dès la lecture de la page, par un petit script posé juste après la scène (Decor.tsx), pour que la scène
 * s'affiche avec le reste de la page et non après le chargement du code ; PlacerScene.tsx la relance si la scène
 * est recréée par une navigation. Elle ne doit donc utiliser que le navigateur, sans rien importer.
 */
export function placerScene() {
  const scene = document.querySelector<HTMLElement>(".scene-saison");
  const main = document.querySelector<HTMLElement>("main");
  const deja = scene as (HTMLElement & { __placer?: () => void }) | null;
  if (!scene || !main || !deja) return;
  if (deja.__placer) return deja.__placer();
  const racine = document.documentElement;

  const placer = () => {
    if (!racine.dataset.periode || !scene.isConnected) return;
    let bas = 0;
    for (const e of main.children) bas = Math.max(bas, e.getBoundingClientRect().bottom + scrollY);
    const menu = document.querySelector<HTMLElement>(".barre.fixe");
    const hautMenu = menu && menu.getClientRects().length ? innerHeight - menu.getBoundingClientRect().top : 0;
    // La page tient-elle dans l'écran sans la scène ? (En « pied », le bas de la page a grandi de la hauteur de la scène.)
    const tient = racine.scrollHeight - (racine.dataset.scene === "pied" ? scene.offsetHeight : 0) <= innerHeight;
    const place = !tient ? "pied" : bas + scene.offsetHeight + hautMenu + 16 <= innerHeight ? "fond" : "cache";
    if (racine.dataset.scene !== place) racine.dataset.scene = place;
  };
  deja.__placer = placer;

  const taille = new ResizeObserver(placer);
  const suivre = () => {
    taille.disconnect();
    taille.observe(main);
    for (const e of main.children) taille.observe(e);
    placer();
  };
  new MutationObserver(suivre).observe(main, { childList: true });
  new MutationObserver(placer).observe(racine, { attributes: true, attributeFilter: ["data-periode"] });
  addEventListener("resize", placer);
  suivre();
}

/** Le script posé dans la page, juste après la scène. */
export const SCRIPT_SCENE = `(${placerScene.toString()})()`;

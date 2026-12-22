/**
 * Le rythme d'une figurine 3D qui respire en continu (accueil, profil). Sur un appareil à l'aise, une image à chaque
 * rafraîchissement de l'écran, comme avant. Sur un appareil qui peine (une image coûte plus de deux rafraîchissements :
 * vieux téléphone, ordinateur sans carte graphique), la respiration se redessine moins souvent, au plus une image pour
 * quatre fois ce qu'elle coûte : la page garde la main pour les appuis, la saisie et le défilement. Les gestes (tourner la
 * figurine du doigt, son tour d'arrivée) restent suivis à chaque image.
 */
const AISE_MS = 34;
/** Au-delà, l'écart vient d'une pause (onglet caché, page en arrière-plan), pas du dessin. */
const PAUSE_MS = 1000;

export function rythme3d() {
  let precedente = 0;
  let dessinee = false;
  let cout = 0;
  let derniere = -Infinity;
  return {
    /** Au début de chaque image : ce qu'a coûté la précédente, si elle a dessiné. */
    image(t: number) {
      const ecart = t - precedente;
      if (dessinee && precedente && ecart < PAUSE_MS) cout = cout ? cout * 0.7 + ecart * 0.3 : ecart;
      dessinee = false;
      precedente = t;
    },
    /** La respiration seule peut-elle redessiner maintenant ? */
    respirer: (t: number) => cout <= AISE_MS || t - derniere >= 4 * cout,
    /** Une image vient d'être dessinée. */
    dessine(t: number) {
      dessinee = true;
      derniere = t;
    },
  };
}

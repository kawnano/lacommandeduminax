/**
 * La finesse d'une scène 3D (points dessinés par point d'écran) : nette par défaut, allégée seulement si ça rend vraiment le jeu
 * plus fluide. Une image lente ne prouve pas que le dessin est trop lourd : un Mac ou un iPhone en économie d'énergie plafonne à
 * 30 images par seconde quoi qu'on dessine. On essaie donc un cran plus léger, on compare, et on revient au net si rien ne change.
 * Jamais sous un point par point d'écran : l'image se verrait pixelisée. (Sans carte graphique, chaque jeu a sa propre règle.)
 */
const CRANS = [2, 1.5, 1];
/** Au-delà, une image est lente (45 par seconde) ; très lente, on accepte de perdre plus de détails (25 par seconde). */
const LENTE_MS = 22;
const TRES_LENTE_MS = 40;
/** Alléger doit faire gagner au moins ça, sinon ce n'était pas le dessin. */
const GAIN = 0.85;
/** Après un changement, les premières images ne comptent pas. */
const REPOS = 12;
/** Tant de mesures fluides d'affilée, et on retente le cran du dessus : une page qui se charge a pu faire croire à un appareil lent. */
const FLUIDES = 6;

export type Finesse = {
  valeur: () => number;
  /** À chaque image, avec le temps écoulé depuis la précédente ; vrai si la finesse vient de changer. */
  mesurer: (ms: number) => boolean;
  /** Il n'y a plus rien à alléger, et une image prend encore plus que `ms`. */
  traine: (ms: number) => boolean;
};

export function creerFinesse(ecran: () => number = () => window.devicePixelRatio || 1): Finesse {
  let cran = 0;
  let durees: number[] = [];
  let repos = REPOS;
  let rythme = 0;
  let essai: { retour: number; avant: number; sens: "leger" | "net" } | null = null;
  let fluides = 0;
  /** Un essai n'a rien donné dans ce sens : on ne recommence pas. */
  const vain = { leger: false, net: false };

  const valeur = (c = cran) => Math.min(CRANS[c], ecran());
  /** Le premier cran, dans ce sens, qui change vraiment quelque chose sur cet écran. */
  function voisin(sens: "leger" | "net") {
    const pas = sens === "leger" ? 1 : -1;
    for (let c = cran + pas; c >= 0 && c < CRANS.length; c += pas) if (valeur(c) !== valeur()) return c;
    return null;
  }
  function aller(c: number) {
    cran = c;
    repos = REPOS;
    fluides = 0;
    return true;
  }
  /** Un cran plus léger, si l'appareil est assez lent pour le mériter. */
  function alleger(avant: number, retour: number) {
    const c = voisin("leger");
    if (c === null || (CRANS[c] < 1.5 && rythme <= TRES_LENTE_MS)) return false;
    essai = { retour, avant, sens: "leger" };
    return aller(c);
  }

  function mesurer(ms: number) {
    // Revenir sur l'onglet laisse un grand trou : il ne dit rien de l'appareil.
    if (ms >= 1000) {
      durees = [];
      repos = REPOS;
      return false;
    }
    if (repos > 0) {
      repos--;
      return false;
    }
    durees.push(ms);
    if (durees.length < 45 && (durees.length < 12 || durees.reduce((a, b) => a + b) < 1500)) return false;
    // La durée du milieu : quelques à-coups ne comptent pas.
    rythme = durees.sort((a, b) => a - b)[durees.length >> 1];
    durees = [];

    if (essai?.sens === "net") {
      const { retour } = essai;
      essai = null;
      if (rythme <= LENTE_MS) return false;
      vain.net = true;
      return aller(retour);
    }
    if (essai) {
      const { avant, retour } = essai;
      essai = null;
      if (rythme > avant * GAIN) {
        if (alleger(avant, retour)) return true;
        vain.leger = true;
        return aller(retour);
      }
    }
    if (rythme > LENTE_MS) {
      fluides = 0;
      return !vain.leger && alleger(rythme, cran);
    }
    const plusNet = voisin("net");
    if (vain.net || plusNet === null || ++fluides < FLUIDES) return false;
    essai = { retour: cran, avant: rythme, sens: "net" };
    return aller(plusNet);
  }

  return { valeur: () => valeur(), mesurer, traine: (ms) => rythme > ms && !essai && (vain.leger || voisin("leger") === null) };
}

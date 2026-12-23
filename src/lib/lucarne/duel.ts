import { ENTREE_VIDE, creerMatch, type Ballon, type Entree, type Evenement, type IdFigurine, type Joueur, type Match } from "./regles";

/**
 * Le duel en direct de La lucarne, par les salons (src/server/salons/lucarne/) : le serveur fait tourner le match
 * (src/lib/lucarne/regles.ts, le même code que le solo) et envoie à chacun, une trentaine de fois par seconde, une image
 * du match. L'écran de chacun dessine entre les deux dernières images reçues, avec un petit retard, pour que tout glisse.
 */

export const MAX_JOUEURS_LUCARNE = 2;
/** Images du match envoyées par seconde. */
export const IMAGES_PAR_SECONDE = 30;
/** Retard de l'affichage sur le serveur, en millisecondes (deux images d'avance environ). */
export const RETARD_MS = 70;

export type PhaseLucarne = "attente" | "match" | "fin";

export type JoueurLucarneVue = {
  id: string;
  nom: string;
  /** La figurine du compte (son portrait) ; `perso` : la figurine choisie pour le match. */
  figurine: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  perso: IdFigurine;
  enLigne: boolean;
  hote: boolean;
  victoires: number;
};

/** Ce que reçoit chacun hors du match (et au début et à la fin du match). */
export type VueSalonLucarne = {
  k: "salon";
  code: string;
  moi: string;
  phase: PhaseLucarne;
  joueurs: JoueurLucarneVue[];
  /** Pendant le match et à la fin : qui joue à gauche (0) et à droite (1). */
  duel: [string, string] | null;
  /** À la fin : le score, et si l'un est parti. */
  score: [number, number] | null;
  abandon: string | null;
  /** Le numéro du match dans ce salon (1 pour le premier, puis chaque revanche). */
  numero: number;
  maintenant: number;
};

/** Une image du match : l'état sans ce qui ne sert qu'au serveur, et les événements depuis l'image d'avant. */
export type ImageMatch = { k: "m"; ms: number; s: EtatEnvoye; e: Evenement[] };
export type MessageLucarne = VueSalonLucarne | ImageMatch;

type JoueurEnvoye = Omit<Joueur, "f" | "ia" | "entree" | "avant">;
export type EtatEnvoye = Omit<Match, "joueurs" | "evenements"> & { joueurs: [JoueurEnvoye, JoueurEnvoye] };

/** Ce qu'envoie un joueur à chaque changement : le numéro de l'envoi (un envoi en retard ne remplace pas un plus récent), les touches tenues, et le nombre d'appuis (un appui très court n'est pas perdu). */
export type EntreeEnvoyee = { n: number; g: boolean; d: boolean; saut: boolean; frappe: boolean; pouvoir: boolean; appuis: [number, number, number] };

export type GesteLucarne =
  | { type: "rejoindre"; pseudo?: string; figurine?: string; perso?: IdFigurine }
  | { type: "quitter" }
  | { type: "perso"; perso: IdFigurine }
  | { type: "lancer" }
  | ({ type: "entree" } & EntreeEnvoyee);

/** Ce qui ne part pas : la fiche de la figurine (l'écran l'a déjà), le cerveau de l'ordinateur, les touches, les événements (envoyés à part). */
const CACHES = new Set(["f", "ia", "entree", "avant", "evenements"]);
const arrondi = (_cle: string, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);

/** L'image du match à envoyer, en texte (les nombres arrondis au millième). */
export function emballer(m: Match, ms: number, evenements: Evenement[]): string {
  const image = { k: "m", ms, s: m, e: evenements };
  return JSON.stringify(image, (cle, v) => (CACHES.has(cle) ? undefined : arrondi(cle, v)));
}

const melange = (a: number, b: number, u: number) => a + (b - a) * u;

/**
 * Ce que l'écran dessine : un match qui garde les mêmes objets d'une image à l'autre (la scène s'en sert pour les traînées
 * et pour tourner les figurines en douceur), rempli entre deux images reçues.
 */
export function creerSuivi(idA: IdFigurine, idB: IdFigurine) {
  const vu = creerMatch(idA, idB);
  const images: ImageMatch[] = [];
  let ecart: number | null = null;
  const attente: Evenement[] = [];

  function recevoir(i: ImageMatch, maintenant = Date.now()) {
    // L'écart entre l'horloge du serveur et la nôtre : on garde l'image arrivée le plus vite, en oubliant doucement.
    const o = i.ms - maintenant;
    ecart = ecart === null || o > ecart ? o : ecart + (o - ecart) * 0.02;
    images.push(i);
    if (images.length > 12) images.shift();
    attente.push(...i.e);
  }

  function poserJoueur(p: Joueur, a: JoueurEnvoye, b: JoueurEnvoye, u: number) {
    // Sortie ou retour du carton rouge : il saute d'une place à l'autre, sans passer sous la pelouse.
    const k = a.exclu > 0 !== b.exclu > 0 ? 1 : u;
    Object.assign(p, b, { x: melange(a.x, b.x, k), y: melange(a.y, b.y, k), echelle: melange(a.echelle, b.echelle, u), marche: melange(a.marche, b.marche, u) });
  }

  function poserBallons(a: Ballon[], b: Ballon[], u: number) {
    vu.ballons.length = b.length;
    b.forEach((nb, k) => {
      const na = a[k] && a[k].leurre === nb.leurre && Math.abs(a[k].x - nb.x) < 3 ? a[k] : nb;
      const cible = (vu.ballons[k] ??= { ...nb });
      Object.assign(cible, nb, { x: melange(na.x, nb.x, u), y: melange(na.y, nb.y, u), rot: melange(na.rot, nb.rot, u) });
    });
  }

  /** Le match à dessiner maintenant, ou null avant la première image. */
  function match(maintenant = Date.now()): Match | null {
    if (!images.length || ecart === null) return null;
    const t = maintenant + ecart - RETARD_MS;
    let k = images.length - 1;
    while (k > 0 && images[k - 1].ms > t) k--;
    const b = images[k];
    const a = k > 0 ? images[k - 1] : b;
    const u = b.ms > a.ms ? Math.max(0, Math.min(1, (t - a.ms) / (b.ms - a.ms))) : 1;
    const { joueurs, ballons, ...etat } = b.s;
    Object.assign(vu, etat);
    poserJoueur(vu.joueurs[0], a.s.joueurs[0], joueurs[0], u);
    poserJoueur(vu.joueurs[1], a.s.joueurs[1], joueurs[1], u);
    poserBallons(a.s.ballons, ballons, u);
    for (const p of vu.joueurs) {
      p.entree = { ...ENTREE_VIDE };
      p.ia = null;
    }
    return vu;
  }

  /** Les événements arrivés depuis le dernier appel (sons et effets). */
  function evenements(): Evenement[] {
    return attente.splice(0);
  }

  return { recevoir, match, evenements };
}

/** Ce qu'envoie l'écran : touches tenues et compteurs d'appuis. */
export function creerManette(envoyer: (e: Omit<EntreeEnvoyee, "n">) => void) {
  let tenu: Entree = { ...ENTREE_VIDE };
  const appuis: [number, number, number] = [0, 0, 0];
  const ACTIONS = ["saut", "frappe", "pouvoir"] as const;
  return (e: Entree) => {
    ACTIONS.forEach((a, k) => {
      if (e[a] && !tenu[a]) appuis[k]++;
    });
    tenu = { ...e };
    envoyer({ ...tenu, appuis: [...appuis] });
  };
}

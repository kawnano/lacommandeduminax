import { creer, grosseur, IDS, OBJETS, type Entree, type EtatLutteur, type Evenement, type IdLutteur, type Lutteur, type Melee, type Objet, type TypeObjet } from "./regles";

/**
 * Le combat à distance du Poids lourd, par les salons (src/server/salons/poids-lourd/) : le serveur fait tourner le combat
 * (regles.ts, le même code que le solo) et envoie à chacun, une trentaine de fois par seconde, une image du ring.
 * L'écran de chacun dessine entre les deux dernières images reçues, avec un petit retard, pour que tout glisse.
 */

export const MAX_LUTTEURS = 9;
/** Combien on est sur le ring, à choisir dans le salon : les places vides sont jouées par l'ordinateur. */
export const TAILLES = [4, 6, 9] as const;
export type Taille = (typeof TAILLES)[number];
export const IMAGES_PAR_SECONDE = 30;
/** Retard de l'affichage sur le serveur, en millisecondes. */
export const RETARD_MS = 70;
/** L'entrée en scène, avant que le combat commence (secondes). */
export const INTRO = 2.5;
/** Le temps entre deux lancers, une fois sorti du ring (secondes). */
export const RECHARGE = 3;

export type PhasePoids = "attente" | "combat" | "fin";
export type JoueurPoidsVue = {
  id: string;
  nom: string;
  /** La figurine du compte (son portrait) ; `perso` : celle qu'il prend sur le ring, la même qu'un ami s'il veut. */
  figurine: string;
  perso: IdLutteur;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  enLigne: boolean;
  hote: boolean;
  /** Les ceintures gagnées dans ce salon. */
  ceintures: number;
};
/** Une place sur le ring : la figurine, et le joueur avec sa couleur (null : l'ordinateur). */
export type PlaceRing = { perso: IdLutteur; joueur: string | null; nom: string | null; couleur: number | null };
export type LigneResultat = PlaceRing & { sortis: number; kg: number };

/** Ce que reçoit chacun hors du combat (et à son début et à sa fin). */
export type VueSalonPoids = {
  k: "salon";
  code: string;
  moi: string;
  phase: PhasePoids;
  joueurs: JoueurPoidsVue[];
  taille: Taille;
  /** Pendant le combat : qui est sur le ring, dans l'ordre des lutteurs. */
  ring: PlaceRing[] | null;
  /** À la fin : du gagnant au premier sorti. */
  resultat: LigneResultat[] | null;
  /** Le numéro du combat dans ce salon. */
  numero: number;
  maintenant: number;
};

export type EntreeEnvoyee = Entree & {
  /** Le numéro de l'envoi : un envoi arrivé en retard ne remplace pas un plus récent. */
  n: number;
  /** Le nombre d'appuis (charger, saisir) : un appui très court n'est pas perdu. */
  appuis: [number, number];
};
export type GestePoids =
  | { type: "rejoindre"; pseudo?: string; figurine?: string; perso?: IdLutteur }
  | { type: "quitter" }
  | { type: "perso"; perso: IdLutteur }
  | { type: "taille"; taille: Taille }
  | { type: "lancer" }
  | { type: "objet"; objet: TypeObjet; x: number; z: number }
  | ({ type: "entree" } & EntreeEnvoyee);

// --- Une image du combat, en petit --------------------------------------------------------

const ETATS: EtatLutteur[] = ["libre", "arme", "ruee", "recup", "sonne", "glisse", "porte", "leve", "chute", "dehors"];
/** x, y, z, vx, vz, angle, état, charge, chemin, kilos, drapeaux, porté par, porte, sortis, place, avant de relancer, sa place dans le public (x). */
type LutteurEnvoye = number[];
/** numéro, type, x, y, z, vers x, vers z, temps, posé, tour. */
type ObjetEnvoye = number[];
type EvenementEnvoye = Record<string, unknown> & { type: Evenement["type"] };
export type ImageMelee = {
  k: "m";
  ms: number;
  /** Secondes d'entrée en scène qui restent. */
  i: number;
  t: number;
  e: number;
  a: number;
  L: number;
  c: number[];
  /** Les panneaux qui tremblent ou tombent : numéro, alerte, chute. */
  p: [number, number, number][];
  o: ObjetEnvoye[];
  l: LutteurEnvoye[];
  /** Fini : le numéro du gagnant ; -1 pendant le combat. */
  g: number;
  ev: EvenementEnvoye[];
};
export type MessagePoids = VueSalonPoids | ImageMelee;

const mil = (v: number) => Math.round(v * 1000) / 1000;
/** Un compteur parti reste au-dessus de zéro, même arrondi. */
const commence = (v: number) => (v ? Math.max(0.001, mil(v)) : 0);
const LUTTEURS = new Set(["f", "a", "b", "par"]);

/** Un événement sans ses objets : chaque lutteur devient son numéro, un panneau aussi. */
function reduire(m: Melee, e: Evenement): EvenementEnvoye {
  return Object.fromEntries(
    Object.entries(e).map(([cle, v]) => {
      if (LUTTEURS.has(cle)) return [cle, v ? (v as Lutteur).k : null];
      if (cle === "t") return [cle, m.tuiles.indexOf(v)];
      return [cle, typeof v === "number" ? mil(v) : v];
    }),
  ) as EvenementEnvoye;
}

/** L'image du combat à envoyer, en texte. */
export function emballer(m: Melee, ms: number, intro: number, evenements: Evenement[]): string {
  const image: ImageMelee = {
    k: "m",
    ms,
    i: mil(Math.max(0, intro)),
    t: mil(m.t),
    e: m.etape,
    a: m.anneaux,
    L: m.L,
    c: m.cotes.map((c) => c.cordes),
    p: m.tuiles.flatMap((t, k) => (t.alerte || t.tombe ? [[k, commence(t.alerte), commence(Math.min(9, t.tombe))] as [number, number, number]] : [])),
    o: m.objets.map((o) => [o.n, OBJETS.indexOf(o.type), o.x, o.y, o.z, o.x1, o.z1, o.t, o.pose ? 1 : 0, o.r].map(mil)),
    l: m.lutteurs.map((f) =>
      [
        f.x,
        f.y,
        f.z,
        f.vx,
        f.vz,
        f.angle,
        ETATS.indexOf(f.etat),
        f.c,
        f.pas,
        f.kg,
        (f.chaise ? 1 : 0) | (f.jete ? 2 : 0) | f.tend.reduce((n, t, c) => n | (t ? 4 << c : 0), 0),
        f.par ? f.par.k : -1,
        f.cible ? f.cible.k : -1,
        f.sortis,
        f.place,
        f.lance,
        f.place0.x,
      ].map(mil),
    ),
    g: m.fini && m.vainqueur ? m.vainqueur.k : -1,
    ev: evenements.map((e) => reduire(m, e)),
  };
  return JSON.stringify(image);
}

const melange = (a: number, b: number, u: number) => a + (b - a) * u;
function melangeAngle(a: number, b: number, u: number) {
  let d = (b - a) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return a + d * u;
}

/**
 * Ce que l'écran dessine : un combat qui garde les mêmes objets d'une image à l'autre (la scène y attache les mouvements
 * de chaque figurine), rempli entre deux images reçues.
 */
export function creerSuivi(ids: IdLutteur[]) {
  const vu = creer({ ids, joueurs: ids.map((_, k) => k) });
  const images: ImageMelee[] = [];
  let ecart: number | null = null;
  let attente: Evenement[] = [];

  function agrandir(e: EvenementEnvoye): Evenement {
    const o: Record<string, unknown> = { ...e };
    for (const cle of LUTTEURS) if (cle in e) o[cle] = e[cle] === null ? null : vu.lutteurs[e[cle] as number];
    if ("t" in e) o.t = vu.tuiles[e.t as number];
    return o as unknown as Evenement;
  }

  function objet(q: ObjetEnvoye): Objet {
    const [n, type, x, y, z, x1, z1, t, pose, r] = q;
    return { n, type: OBJETS[type], de: null, vol: 1.05, x, y, z, x0: x, z0: z, x1, z1, t, pose: !!pose, r, fin: false };
  }

  function recevoir(i: ImageMelee, maintenant = Date.now()) {
    // L'écart entre l'horloge du serveur et la nôtre : on garde l'image arrivée le plus vite, en oubliant doucement.
    const o = i.ms - maintenant;
    ecart = ecart === null || o > ecart ? o : ecart + (o - ecart) * 0.02;
    images.push(i);
    if (images.length > 12) images.shift();
    attente.push(...i.ev.map(agrandir));
    // Écran caché : les images arrivent toujours, on ne garde pas des minutes d'événements.
    if (attente.length > 80) attente = attente.slice(-80);
  }

  function poser(f: Lutteur, a: LutteurEnvoye, b: LutteurEnvoye, u: number) {
    // Du ring au public : il ne traverse pas la salle en glissant.
    const k = a[6] !== b[6] && ETATS[b[6]] === "dehors" ? 1 : u;
    f.x = melange(a[0], b[0], k);
    f.y = melange(a[1], b[1], k);
    f.z = melange(a[2], b[2], k);
    f.vx = b[3];
    f.vz = b[4];
    f.angle = melangeAngle(a[5], b[5], u);
    f.etat = ETATS[b[6]];
    f.c = b[7] > a[7] ? melange(a[7], b[7], u) : b[7];
    f.pas = melange(a[8], b[8], u);
    if (f.kg !== b[9]) {
      f.kg = b[9];
      Object.assign(f, grosseur(f.F, f.kg));
    }
    f.chaise = !!(b[10] & 1);
    f.jete = !!(b[10] & 2);
    for (let c = 0; c < 4; c++) f.tend[c] = b[10] & (4 << c) ? 1 : 0;
    f.par = vu.lutteurs[b[11]] ?? null;
    f.cible = vu.lutteurs[b[12]] ?? null;
    f.sortis = b[13];
    f.place = b[14];
    f.lance = b[15];
    f.place0.x = b[16];
  }

  /** Le combat à dessiner maintenant et l'entrée en scène qui reste, ou null avant la première image. */
  function melee(maintenant = Date.now()): { m: Melee; intro: number } | null {
    if (!images.length || ecart === null) return null;
    const t = maintenant + ecart - RETARD_MS;
    let k = images.length - 1;
    while (k > 0 && images[k - 1].ms > t) k--;
    const b = images[k];
    const a = k > 0 ? images[k - 1] : b;
    const u = b.ms > a.ms ? Math.max(0, Math.min(1, (t - a.ms) / (b.ms - a.ms))) : 1;
    const avant = Math.max(0, (1 - u) * (b.t - a.t));
    vu.t = b.t - avant;
    vu.etape = b.e;
    vu.anneaux = b.a;
    vu.L = b.L;
    b.c.forEach((n, c) => (vu.cotes[c].cordes = n));
    for (const tuile of vu.tuiles) tuile.alerte = tuile.tombe = 0;
    for (const [n, alerte, tombe] of b.p) {
      vu.tuiles[n].alerte = Math.max(alerte ? 0.0001 : 0, alerte - (tombe ? 0 : avant));
      vu.tuiles[n].tombe = tombe ? Math.max(0.0001, tombe - avant) : 0;
    }
    const avantO = new Map(a.o.map((q) => [q[0], q]));
    vu.objets = b.o.map((q) => {
      const o = objet(q);
      const p = avantO.get(o.n);
      if (p && !o.pose) Object.assign(o, { x: melange(p[2], o.x, u), y: melange(p[3], o.y, u), z: melange(p[4], o.z, u), t: melange(p[7], o.t, u) });
      return o;
    });
    vu.lutteurs.forEach((f, n) => poser(f, a.l[n], b.l[n], u));
    vu.vainqueur = vu.lutteurs[b.g] ?? null;
    vu.fini = !!vu.vainqueur;
    return { m: vu, intro: melange(a.i, b.i, u) };
  }

  function evenements(): Evenement[] {
    const e = attente;
    attente = [];
    return e;
  }

  return { recevoir, melee, evenements };
}
export type Suivi = ReturnType<typeof creerSuivi>;

/**
 * Ce qu'envoie l'écran au serveur : la direction arrondie (un pouce qui tremble n'envoie rien), les boutons et leurs appuis.
 * Un bouton part tout de suite ; la direction, au plus une fois toutes les 50 ms.
 */
export function creerManette(envoyer: (e: EntreeEnvoyee) => void, horloge: () => number = () => Date.now()) {
  const appuis: [number, number] = [0, 0];
  let n = 0;
  let dernier = -1000;
  let parti: Entree = { x: 0, z: 0, frappe: false, saisir: false };
  const arrondir = (e: Entree): Entree => {
    const l = Math.min(1, Math.hypot(e.x, e.z));
    if (l < 0.12) return { ...e, x: 0, z: 0 };
    const force = l > 0.75 ? 1 : 0.55;
    const a = Math.round((Math.atan2(e.z, e.x) * 16) / Math.PI) * (Math.PI / 16);
    return { ...e, x: mil(Math.cos(a) * force), z: mil(Math.sin(a) * force) };
  };
  return (brut: Entree) => {
    const e = arrondir(brut);
    const bouton = e.frappe !== parti.frappe || e.saisir !== parti.saisir;
    if (!bouton && ((e.x === parti.x && e.z === parti.z) || horloge() - dernier < 50)) return;
    if (e.frappe && !parti.frappe) appuis[0]++;
    if (e.saisir && !parti.saisir) appuis[1]++;
    parti = e;
    dernier = horloge();
    envoyer({ ...e, n: ++n, appuis: [...appuis] });
  };
}

/** Une figurine libre au hasard, parmi celles que personne n'a prises. */
export function libre(prises: Iterable<IdLutteur>, hasard: () => number = Math.random): IdLutteur {
  const p = new Set(prises);
  const l = IDS.filter((i) => !p.has(i));
  return l[Math.floor(hasard() * l.length)] ?? IDS[0];
}

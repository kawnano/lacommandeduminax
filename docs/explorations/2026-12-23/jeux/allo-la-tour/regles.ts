/**
 * Allô la tour : un avion dans l'orage, et un carnet que le pilote n'a pas. Les règles seules, sans navigateur. Tout vient du numéro de
 * vol : deux téléphones qui tapent le même numéro ont le même vol et le même carnet, sans rien s'envoyer.
 */
import { BALISES, type IdBalise } from "./balises";

export const OBJETS = ["klaxon", "cacahuetes", "oreiller", "levier", "ventilo", "cle"] as const;
export type Objet = (typeof OBJETS)[number];
export const HUMEURS = ["rage", "baille", "larmes", "peur"] as const;
export type Humeur = (typeof HUMEURS)[number];
export const FUMEES = ["verte", "rose", "jaune"] as const;
export type Fumee = (typeof FUMEES)[number];
export const TEMOINS = ["cloche", "goutte", "etoile"] as const;
export type Temoin = (typeof TEMOINS)[number];
export const PISTES = ["rouge", "verte", "bleue"] as const;
export type Piste = (typeof PISTES)[number];
export type Cap = "gauche" | "droite" | "haut" | "bas";
export const CAPS: readonly Cap[] = ["gauche", "droite", "haut", "bas"];
export const PASSAGERS = ["nain", "gobelin", "chat", "parrain", "coureur", "gorille", "ours", "durag"] as const;
export type Passager = (typeof PASSAGERS)[number];
/** Ce soir, le carnet se lit autrement. */
export type Consigne = "gd" | "hb" | "fumee" | "humeur";

export const NUITS = 5;
/** Après la cinquième nuit : un vol sans fin. */
export const BLANCHE = 6;
export const FRAYEURS_MAX = 3;

export type Carnet = {
  balises: { id: IdBalise; cap: Cap }[];
  humeurs: Record<Humeur, Objet>;
  /** Un passager qui veut toujours la même chose, quelle que soit son humeur. */
  chouchou: { qui: Passager; objet: Objet } | null;
  /** Vide la première nuit : l'avion ne tombe pas en panne. */
  pannes: Record<Fumee, Record<Temoin, Objet>> | null;
  consignes: Consigne[];
  piste: Piste | null;
};
export type Etape =
  | { quoi: "balise"; id: IdBalise; bon: Cap }
  | { quoi: "passager"; qui: number; humeur: Humeur; bon: Objet }
  | { quoi: "panne"; fumee: Fumee; temoin: Temoin; bon: Objet };
export type Vol = { numero: number; nuit: number; passagers: Passager[]; carnet: Carnet; etapes: Etape[]; /** Les couleurs des pistes, de gauche à droite. */ pistes: Piste[] };

export function hasardDe(graine: number) {
  let a = Math.imul(graine + 1, 0x9e3779b1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Hasard = () => number;
const un = <T>(h: Hasard, l: readonly T[]): T => l[Math.floor(h() * l.length)];
function meler<T>(h: Hasard, l: readonly T[]): T[] {
  const o = [...l];
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(h() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}

/** Combien d'étapes de chaque sorte, et combien de temps pour chacune (en secondes, seul). */
const PROGRAMME: Record<number, { balises: number; passagers: number; pannes: number; temps: number; dessins: number; consignes: number }> = {
  1: { balises: 4, passagers: 2, pannes: 0, temps: 15, dessins: 8, consignes: 0 },
  2: { balises: 4, passagers: 1, pannes: 2, temps: 14, dessins: 8, consignes: 1 },
  3: { balises: 5, passagers: 2, pannes: 2, temps: 13, dessins: 12, consignes: 1 },
  4: { balises: 5, passagers: 3, pannes: 3, temps: 12, dessins: 12, consignes: 2 },
  5: { balises: 6, passagers: 3, pannes: 4, temps: 10.5, dessins: 12, consignes: 2 },
  6: { balises: 6, passagers: 5, pannes: 5, temps: 13, dessins: 12, consignes: 1 },
};
/** Le vol d'après, le même pour le pilote et pour la tour : rien à retaper. */
export const volSuivant = (numero: number, nuit: number) => nuit * 100 + (((numero % 100) * 21 + 17) % 100);
export const nuitDe = (numero: number) => Math.max(1, Math.min(BLANCHE, Math.floor(numero / 100)));
/** À deux, il faut le temps de se parler. */
export const LENT_A_DEUX = 1.35;

const INVERSE: Record<Cap, Cap> = { gauche: "droite", droite: "gauche", haut: "bas", bas: "haut" };
/** Ce qu'il faut vraiment faire, une fois les consignes du soir appliquées. */
export const vraiCap = (c: Carnet, cap: Cap): Cap => ((cap === "gauche" || cap === "droite" ? c.consignes.includes("gd") : c.consignes.includes("hb")) ? INVERSE[cap] : cap);
export const vraieFumee = (c: Carnet, f: Fumee): Fumee => (!c.consignes.includes("fumee") || f === "jaune" ? f : f === "rose" ? "verte" : "rose");
export const vraieHumeur = (c: Carnet, h: Humeur): Humeur => (!c.consignes.includes("humeur") || h === "rage" || h === "peur" ? h : h === "larmes" ? "baille" : "larmes");

export function etapesDe(carnet: Carnet, passagers: Passager[], nuit: number, h: Hasard): Etape[] {
  const p = PROGRAMME[nuit];
  const dessins = meler(h, carnet.balises);
  const balises: Etape[] = Array.from({ length: p.balises }, (_, i) => {
    const b = dessins[i % dessins.length];
    return { quoi: "balise", id: b.id, bon: vraiCap(carnet, b.cap) };
  });
  const humeurs = meler(h, HUMEURS);
  const places = meler(h, [0, 1, 2]);
  const autres: Etape[] = Array.from({ length: p.passagers }, (_, i) => {
    const qui = places[i % 3];
    const humeur = humeurs[i % 4];
    const c = carnet.chouchou;
    return { quoi: "passager", qui, humeur, bon: c && c.qui === passagers[qui] ? c.objet : carnet.humeurs[vraieHumeur(carnet, humeur)] };
  });
  // Le chouchou se manifeste toujours : sans lui, sa ligne ne servirait à rien.
  if (carnet.chouchou && !autres.some((a) => a.quoi === "passager" && passagers[a.qui] === carnet.chouchou!.qui) && autres.length) {
    const qui = passagers.indexOf(carnet.chouchou.qui);
    Object.assign(autres[0], { qui, bon: carnet.chouchou.objet });
  }
  const paires = meler(
    h,
    FUMEES.flatMap((f) => TEMOINS.map((t) => [f, t] as const)),
  );
  for (let i = 0; i < p.pannes; i++) {
    const [fumee, temoin] = paires[i % 9];
    autres.push({ quoi: "panne", fumee, temoin, bon: carnet.pannes![vraieFumee(carnet, fumee)][temoin] });
  }
  // Une balise d'abord, puis on alterne : jamais trois fois la même chose de suite.
  const file = meler(h, autres);
  const l: Etape[] = [];
  const total = balises.length + file.length;
  for (let i = 0; i < total; i++) {
    const reste = balises.length / (balises.length + file.length || 1);
    const balise = i === 0 || !file.length || (balises.length > 0 && (l.at(-1)?.quoi !== "balise" || h() < reste * 0.4));
    l.push((balise && balises.length ? balises : file.length ? file : balises).shift()!);
  }
  return l;
}

export function creerVol(numero: number): Vol {
  const nuit = nuitDe(numero);
  const p = PROGRAMME[nuit];
  const h = hasardDe(numero * 7 + 3);
  const paires = meler(h, Array.from({ length: BALISES.length / 2 }, (_, i) => i)).slice(0, p.dessins / 2);
  // Deux dessins qui se ressemblent n'ont jamais le même cap.
  const balises = meler(
    h,
    paires.flatMap((i) => {
      const caps = meler(h, CAPS);
      return [
        { id: BALISES[i * 2].id, cap: caps[0] },
        { id: BALISES[i * 2 + 1].id, cap: caps[1] },
      ];
    }),
  );
  const o = meler(h, OBJETS);
  const humeurs = Object.fromEntries(HUMEURS.map((k, i) => [k, o[i]])) as Record<Humeur, Objet>;
  const passagers = meler(h, PASSAGERS).slice(0, 3);
  const consignes = meler<Consigne>(h, nuit === 2 ? ["gd", "hb"] : ["gd", "hb", "fumee", "humeur"]).slice(0, p.consignes);
  const pistes = meler(h, PISTES);
  const carnet: Carnet = {
    balises,
    humeurs,
    chouchou: nuit >= 3 ? { qui: passagers[0], objet: un(h, OBJETS) } : null,
    pannes: p.pannes
      ? (Object.fromEntries(
          FUMEES.map((f) => {
            const l = meler(h, OBJETS);
            return [f, Object.fromEntries(TEMOINS.map((t, i) => [t, l[i]]))];
          }),
        ) as NonNullable<Carnet["pannes"]>)
      : null,
    consignes,
    // Jamais celle du milieu : il faut bouger.
    piste: nuit === BLANCHE ? null : pistes[h() < 0.5 ? 0 : 2],
  };
  return { numero, nuit, passagers: meler(h, passagers), carnet, etapes: [], pistes } as Vol;
}

export type Pose = "plume" | "correct" | "patates" | "ailleurs";
export type Evenement =
  | { quoi: "etape"; e: Etape }
  | { quoi: "bon"; e: Etape }
  | { quoi: "frayeur"; e: Etape | null; pourquoi: "cap" | "objet" | "trop tard" | "piste" }
  | { quoi: "rien"; objet: Objet }
  | { quoi: "piste" | "tire" }
  | { quoi: "pose"; pose: Pose };
/** `tenu` : depuis quand le manche n'a pas bougé, pour une balise. */
export type EnCours = { e: Etape; t: number; duree: number; tenu: number; vite: number };
/** Le temps de changer d'avis, puis celui de passer l'enseigne : personne n'attend une fois le cap donné. */
const CAP = { doute: 0.9, passage: 1.5 };
export type Partie = {
  vol: Vol;
  aDeux: boolean;
  t: number;
  /** Où l'on pousse le manche : il y reste. */
  cap: Cap | null;
  file: Etape[];
  /** Ce qui se passe maintenant : une balise au plus, et une demande à bord au plus. */
  encours: EnCours[];
  pause: number;
  faites: number;
  frayeurs: number;
  phase: "vol" | "piste" | "arrondi" | "fini";
  tPhase: number;
  /** 0 à gauche, 1 au milieu, 2 à droite. */
  couloir: number;
  pose: Pose | null;
  fin: null | "pose" | "foin";
  evenements: Evenement[];
  hasard: Hasard;
};
/** Le temps pour choisir sa piste, puis le moment juste pour tirer sur le manche. */
export const PISTE = { choix: 7.5, arrondi: 3.2, juste: 0.16, correct: 0.42 };

export function creerPartie(vol: Vol, aDeux: boolean): Partie {
  const hasard = hasardDe(vol.numero * 13 + 5);
  vol.etapes = etapesDe(vol.carnet, vol.passagers, vol.nuit, hasard);
  return { vol, aDeux, t: 0, cap: null, file: [...vol.etapes], encours: [], pause: 2.2, faites: 0, frayeurs: 0, phase: "vol", tPhase: 0, couloir: 1, pose: null, fin: null, evenements: [], hasard };
}
const dureeDe = (p: Partie, e: Etape) => {
  const base = PROGRAMME[p.vol.nuit].temps * (p.aDeux ? LENT_A_DEUX : 1);
  // La nuit blanche accélère sans fin.
  const presse = p.vol.nuit === BLANCHE ? Math.max(0.5, 1 - p.faites * 0.016) : 1;
  return base * presse * (e.quoi === "balise" ? 1 : 0.92);
};
function effrayer(p: Partie, e: Etape | null, pourquoi: Extract<Evenement, { quoi: "frayeur" }>["pourquoi"]) {
  p.frayeurs++;
  p.evenements.push({ quoi: "frayeur", e, pourquoi });
  if (p.frayeurs >= FRAYEURS_MAX) {
    p.fin = "foin";
    p.phase = "fini";
  }
}
function clore(p: Partie, c: EnCours) {
  p.encours = p.encours.filter((x) => x !== c);
  p.faites++;
  p.pause = Math.max(p.pause, 1.2);
  if (c.e.quoi === "balise") p.cap = null;
}

/** Pousser le manche ; `null` le ramène au milieu. Près du sol, il choisit la piste. */
export function pousser(p: Partie, cap: Cap | null) {
  if (p.fin) return;
  if (p.phase === "piste") {
    if (cap === "gauche") p.couloir = Math.max(0, p.couloir - 1);
    if (cap === "droite") p.couloir = Math.min(2, p.couloir + 1);
    return;
  }
  if (p.phase === "arrondi") return void (cap && tirer(p));
  if (p.cap === cap) return;
  p.cap = cap;
  for (const c of p.encours) Object.assign(c, { tenu: 0, vite: 1 });
}
/** Se servir d'un objet : il règle ce qui se passe à bord, ou il fait peur à tout le monde. */
export function utiliser(p: Partie, objet: Objet) {
  if (p.fin || p.phase !== "vol") return;
  const abord = p.encours.find((c) => c.e.quoi !== "balise");
  if (!abord) return void p.evenements.push({ quoi: "rien", objet });
  if ((abord.e as { bon: Objet }).bon === objet) p.evenements.push({ quoi: "bon", e: abord.e });
  else effrayer(p, abord.e, "objet");
  clore(p, abord);
}
export function tirer(p: Partie) {
  if (p.phase !== "arrondi" || p.pose) return;
  const ecart = Math.abs(p.tPhase - PISTE.arrondi);
  p.pose = ecart < PISTE.juste ? "plume" : ecart < PISTE.correct ? "correct" : "patates";
  finir(p);
}
function finir(p: Partie) {
  p.evenements.push({ quoi: "pose", pose: p.pose! });
  p.phase = "fini";
  p.fin = "pose";
}

export function pas(p: Partie, dt: number): Evenement[] {
  p.t += dt;
  p.tPhase += dt;
  if (p.phase === "vol") {
    for (const c of [...p.encours]) {
      if (p.fin) break;
      // Le cap est pris : l'avion met les gaz, bon ou mauvais.
      if (c.e.quoi === "balise" && p.cap && c.t > 0.8 && (c.tenu += dt) > CAP.doute && c.vite === 1) c.vite = Math.max(1.01, (c.duree - c.t) / CAP.passage);
      c.t += dt * c.vite;
      if (c.t < c.duree) continue;
      if (c.e.quoi !== "balise") effrayer(p, c.e, "trop tard");
      else if (p.cap === c.e.bon) p.evenements.push({ quoi: "bon", e: c.e });
      else effrayer(p, c.e, p.cap ? "cap" : "trop tard");
      clore(p, c);
    }
    p.pause -= dt;
    if (!p.fin && p.pause <= 0) {
      const suivante = p.file[0];
      if (!suivante) {
        if (p.vol.nuit === BLANCHE) p.file.push(...etapesDe(p.vol.carnet, p.vol.passagers, BLANCHE, p.hasard));
        else if (!p.encours.length) {
          p.phase = "piste";
          p.tPhase = 0;
          p.cap = null;
          p.evenements.push({ quoi: "piste" });
        }
      } else {
        // Dès la quatrième nuit, on peut avoir une balise devant et un problème derrière.
        const double = p.vol.nuit >= 4 && p.encours.length === 1 && (p.encours[0].e.quoi === "balise") !== (suivante.quoi === "balise") && p.encours[0].t > 2.5;
        if (!p.encours.length || double) {
          p.file.shift();
          p.encours.push({ e: suivante, t: 0, duree: dureeDe(p, suivante), tenu: 0, vite: 1 });
          p.pause = double ? 1 : 3;
          p.evenements.push({ quoi: "etape", e: suivante });
        }
      }
    }
  } else if (p.phase === "piste" && p.tPhase >= PISTE.choix * (p.aDeux ? LENT_A_DEUX : 1)) {
    if (p.vol.pistes[p.couloir] !== p.vol.carnet.piste) {
      p.pose = "ailleurs";
      effrayer(p, null, "piste");
      if (!p.fin) finir(p);
    } else {
      p.phase = "arrondi";
      p.tPhase = 0;
      p.evenements.push({ quoi: "tire" });
    }
  } else if (p.phase === "arrondi" && p.tPhase > PISTE.arrondi + PISTE.correct + 0.25 && !p.pose) {
    p.pose = "patates";
    finir(p);
  }
  return p.evenements.splice(0);
}
/** La note des passagers, sur 20. */
export const noteDe = (p: Partie) => Math.max(0, 20 - p.frayeurs * 4 - (p.pose === "plume" ? 0 : p.pose === "correct" ? 2 : p.pose === "patates" ? 5 : 7));

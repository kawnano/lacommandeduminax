/** Le déroulé d'une partie : qui vise, qui roule, qui rentre, combien de coups. Sans écran : la scène et la page l'écoutent. */
import type { Figurine } from "../socle/troupe";
import { graine, reflechir, trembler, type Coup, type Reflexion } from "./adversaire";
import { GATEAUX } from "./gateaux";
import { avancer, PAS, poserTete, RAYON, sauter, solSous, tirer, type Fait, type Gateau, type Tete, type V2 } from "./physique";

/** Au bout de ces coups, on passe au gâteau suivant. */
export const COUPS_MAX = 8;
/** Le temps qu'une tête passe sous le chocolat avant de retomber à sa place. */
const SOUS = 1.1;
/** Quand on a fini, on ne regarde pas les autres longtemps. */
const PATIENCE = 14;

export type Joueur = {
  id: Figurine;
  moi: boolean;
  b: Tete;
  /** Vise : posée, prête. Roule. Sous : dans le chocolat. Chute : elle retombe du ciel à sa place. Finie : rentrée, ou à bout de coups. */
  etat: "vise" | "roule" | "sous" | "chute" | "finie";
  depuis: number;
  coups: number;
  /** Rentrée dans le trou (et pas à bout de coups). */
  dedans: boolean;
  scores: number[];
  /** Là d'où elle est partie : elle y revient si elle se noie. */
  place: { x: number; y: number; z: number };
  /** Son propre coup l'a menée là (sinon, on l'a poussée). */
  expres: boolean;
  /** Le chocolat qui lui reste sur la figure (0 à 1). */
  choco: number;
  adresse: number;
  pense: Reflexion | null;
  attend: number;
  saut: number | null;
};
export type Nouvelle = { quoi: "coup" | "noyee" | "retombe" | "prete" | "finie" | "gateau"; qui: number };

export type Partie = {
  g: Gateau;
  n: number;
  t: number;
  joueurs: Joueur[];
  tir: (qui: number, dir: V2, force: number) => boolean;
  saute: (qui: number) => boolean;
  /** Avance de `dt` ; rend les chocs et les nouvelles. */
  pas: (dt: number) => { faits: Fait[]; nouvelles: Nouvelle[] };
  /** Tout le monde a fini ce gâteau. */
  fini: () => boolean;
  suivant: () => boolean;
};

export function creerPartie(qui: Figurine[], n0 = 0, graines = 1): Partie {
  const hasard = graine(graines);
  let surplus = 0;
  let faitDepuis = 0;
  const p = { n: n0, g: GATEAUX[n0], t: 0 } as Partie;
  p.joueurs = qui.map((id, i) => ({
    id,
    moi: i === 0,
    b: poserTete(0, 0, 0),
    etat: "vise",
    depuis: 0,
    coups: 0,
    dedans: false,
    scores: [],
    place: { x: 0, y: 0, z: 0 },
    expres: false,
    choco: 0,
    adresse: [1, 0.86, 0.74, 0.62][i] ?? 0.7,
    pense: null,
    attend: 0,
    saut: null,
  }));
  /** À quatre, on part en ligne ; seul, au milieu. */
  function placer() {
    const nb = p.joueurs.length;
    p.joueurs.forEach((j, i) => {
      const x = p.g.depart[0] + (nb > 1 ? [-0.55, 1.65, -1.65, 0.55][i] : 0);
      const z = p.g.depart[1];
      const y = solSous(p.g, x, z, 9, p.t)?.h ?? 0;
      j.b = poserTete(x, z, y);
      j.place = { x, y, z };
      Object.assign(j, { etat: "vise", depuis: 0, coups: 0, dedans: false, expres: false, choco: 0, pense: null, saut: null, attend: 0.6 + hasard() * 1.6 });
    });
    faitDepuis = 0;
  }
  placer();

  const finir = (j: Joueur, dedans: boolean, nouvelles: Nouvelle[]) => {
    j.etat = "finie";
    j.depuis = 0;
    j.dedans = dedans;
    if (!dedans) {
      j.coups = COUPS_MAX;
      j.b.etat = "trou";
    }
    j.scores[p.n] = j.coups;
    nouvelles.push({ quoi: "finie", qui: p.joueurs.indexOf(j) });
  };
  p.tir = (qui, dir, force) => {
    const j = p.joueurs[qui];
    if (j.etat !== "vise") return false;
    j.place = { x: j.b.x, y: j.b.y - RAYON, z: j.b.z };
    j.coups++;
    j.expres = true;
    j.etat = "roule";
    j.depuis = 0;
    tirer(j.b, dir, force);
    return true;
  };
  p.saute = (qui) => p.joueurs[qui].etat === "roule" && sauter(p.joueurs[qui].b);
  p.fini = () => p.joueurs.every((j) => j.etat === "finie");
  p.suivant = () => {
    if (p.n + 1 >= GATEAUX.length) return false;
    p.n++;
    p.g = GATEAUX[p.n];
    placer();
    return true;
  };

  function ordinateur(j: Joueur, i: number, dt: number, nouvelles: Nouvelle[]) {
    if (j.etat === "roule" && j.saut !== null && j.depuis >= j.saut) {
      sauter(j.b);
      j.saut = null;
    }
    if (j.etat !== "vise") return;
    j.attend -= dt;
    j.pense ??= reflechir(p.g, j.b.x, j.b.z, j.b.y - RAYON, p.t + Math.max(0, j.attend), hasard, 36);
    const c: Coup | null = j.pense.pas(1);
    if (!c || j.attend > 0) return;
    const k = trembler(c, j.adresse, hasard);
    j.pense = null;
    j.saut = k.saut ?? null;
    j.attend = 0.9 + hasard() * 1.6;
    if (p.tir(i, k.dir, k.force)) nouvelles.push({ quoi: "coup", qui: i });
  }

  p.pas = (dt) => {
    const faits: Fait[] = [];
    const nouvelles: Nouvelle[] = [];
    // Les autres finissent plus vite quand on a fini.
    const moi = p.joueurs[0];
    if (moi.etat === "finie" && !p.fini()) {
      faitDepuis += dt;
      if (faitDepuis > 2.4) dt *= 2;
      if (faitDepuis > PATIENCE) for (const j of p.joueurs) if (j.etat !== "finie") finir(j, false, nouvelles);
    }
    p.joueurs.forEach((j, i) => {
      j.depuis += dt;
      j.choco = Math.max(0, j.choco - dt / 7);
      if (!j.moi) ordinateur(j, i, dt, nouvelles);
      if (j.etat === "sous" && j.depuis > SOUS) {
        // Elle retombe à sa place, ou un peu à côté si quelqu'un s'y est mis.
        const pris = p.joueurs.some((k) => k !== j && k.b.etat === "jeu" && Math.hypot(k.b.x - j.place.x, k.b.z - j.place.z) < RAYON * 2.1);
        const cote = pris && solSous(p.g, j.place.x + 1.1, j.place.z, j.place.y + 0.1, p.t) ? 1.1 : 0;
        const b = poserTete(j.place.x + cote, j.place.z, j.place.y);
        b.y += 5;
        b.roule = true;
        b.sol = null;
        j.b = b;
        j.etat = "chute";
        j.depuis = 0;
        j.choco = 1;
      }
    });
    surplus += dt;
    while (surplus >= PAS) {
      surplus -= PAS;
      avancer(
        p.g,
        p.joueurs.map((j) => j.b),
        p.t,
        faits,
      );
      p.t += PAS;
      // En retombant, elle ne part pas de côté.
      for (const j of p.joueurs)
        if (j.etat === "chute") {
          j.b.vx *= 0.9;
          j.b.vz *= 0.9;
        }
    }
    p.joueurs.forEach((j, i) => {
      if (j.etat === "finie" || j.etat === "sous") return;
      if (j.b.etat === "trou") return finir(j, true, nouvelles);
      if (j.b.etat === "noyee") {
        // Poussée par une autre tête : ce n'est pas sa faute, ça ne compte pas.
        if (j.expres) j.coups++;
        j.etat = "sous";
        j.depuis = 0;
        j.pense = null;
        nouvelles.push({ quoi: "noyee", qui: i });
        if (j.coups >= COUPS_MAX) finir(j, false, nouvelles);
        return;
      }
      if (j.b.roule && j.etat === "vise") {
        j.etat = "roule";
        j.depuis = 0;
        j.expres = false;
        j.pense = null;
        j.place = { x: j.b.x, y: j.b.y - RAYON, z: j.b.z };
      }
      if (!j.b.roule && (j.etat === "roule" || j.etat === "chute")) {
        nouvelles.push({ quoi: j.etat === "chute" ? "retombe" : "prete", qui: i });
        j.etat = "vise";
        j.depuis = 0;
        j.saut = null;
        j.attend = Math.max(j.attend, 0.7);
        if (j.coups >= COUPS_MAX) finir(j, false, nouvelles);
      }
    });
    return { faits, nouvelles };
  };
  return p;
}

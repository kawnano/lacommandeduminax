/**
 * Le bateau la nuit : cette scène sait placer les pirates, bouger le coffre, faire voler l'or, éteindre les lanternes et filmer.
 * Ce qui se passe et quand est décidé par partie.ts.
 */
import { echelle, melanger, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { creerPieces } from "@/components/jeux/plein-jour/pieces";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { PROPORTIONS } from "@/lib/figurines-animees";
import type { NomExpression } from "@/lib/expressions";
import type { PoseFigurine } from "../socle/figurines";
import type { Ambiance, Envoi, Lampe, Objet, PanneauPose, PleinJour, Vue } from "../socle/moteur";
import { CALME } from "../socle/toile";
import { creerTroupe } from "../socle/troupe";
import * as M from "./modeles";
import type { IdPirate } from "./regles";

const tourX = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};
/** La nuit de pleine lune, puis la nuit noire (un nuage passe). */
const LUNE: Ambiance = {
  soleil: [-0.42, 0.62, -0.5],
  cSoleil: [0.42, 0.55, 1.25],
  ciel: [0.2, 0.24, 0.62],
  sol: [0.16, 0.1, 0.22],
  brume: [0.07, 0.08, 0.32],
  densite: 0.0035,
  haut: [0.012, 0.018, 0.12],
  bas: [0.07, 0.07, 0.36],
  montee: 1.5,
};
const NOIR: Ambiance = { ...LUNE, cSoleil: [0.05, 0.07, 0.22], ciel: [0.05, 0.06, 0.2], sol: [0.02, 0.02, 0.06], brume: [0.012, 0.014, 0.07], haut: [0.003, 0.004, 0.03], bas: [0.015, 0.016, 0.09] };
const H = 2;
/** Le milieu du coffre sur le pont, et le niveau de la mer. */
export const COFFRE: P3 = [0, 0, 0.7];
const MER = -4.4;
const LUNE_P: P3 = [4, 17, -112];

const doux = (a: number, b: number, dt: number, vite: number) => a + (b - a) * (1 - Math.exp(-dt * vite));
const douxAngle = (a: number, b: number, dt: number, vite: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-dt * vite));
const adoucir = (u: number) => u * u * (3 - 2 * u);

type Marin = {
  figurine: IdPirate;
  /** Sa place dans le cercle, et là où il est. */
  place: P3;
  p: P3;
  but: P3;
  vite: number;
  lacet: number;
  lacetBut: number;
  tangage: number;
  tangageBut: number;
  roulis: number;
  pas: number;
  saut: number;
  sautV: number;
  ecrase: number;
  humeur: NomExpression;
  parle: number;
  phase: number;
  regard: number;
  regardBut: number;
  joie: number;
  tremble: number;
  /** Son or, tel qu'on le voit : il suit les pièces qui arrivent. */
  or: number;
  tas: P3;
  chute: { t: number; v: P3; tourne: number } | null;
  cache: boolean;
  sac: number;
  /** Il s'éloigne à reculons, sans nous tourner le dos. */
  recule: boolean;
};
type Vol = { de: P3; vers: P3; t: number; duree: number; haut: number; tourne: number; arrive?: () => void };
export type Plan = "accueil" | "tous" | "choix" | "coffre" | "planche" | "capitaine" | { pirate: number } | { pirates: readonly number[] };

export type SceneMagot = ReturnType<typeof creerScene>;

export function creerScene(r: PleinJour, taille: () => { l: number; h: number }) {
  const maille = {
    pont: r.mailler(M.pont()),
    greement: r.mailler(M.greement()),
    planche: r.mailler(M.planche()),
    marche: r.mailler(M.marche()),
    coffre: r.mailler(M.coffre()),
    couvercle: r.mailler(M.couvercle()),
    dedans: r.mailler(M.dansLeCoffre()),
    piece: r.mailler(M.piece()),
    lanterne: r.mailler(M.lanterne()),
    potence: r.mailler(M.potence()),
    perroquet: r.mailler(M.perroquet()),
    aile: r.mailler(M.aile()),
    chapeau: r.mailler(M.chapeau()),
    sac: r.mailler(M.sac()),
    etoiles: r.mailler(M.etoiles()),
    nuages: [3, 8, 14].map((g) => r.mailler(M.nuage(g))),
    mer: r.mailler(M.mer()),
    ile: r.mailler(M.ile()),
    gouttes: ["#f2fbff", "#9fd4ff", "#5a9cf5"].map((c) => r.mailler(M.goutte(c))),
  };
  const troupe = creerTroupe(r, H);
  const pieces = creerPieces([
    [1, 0.55, 0.02],
    [1, 0.72, 0.1],
    [1, 0.4, 0.02],
  ]);
  /** L'eau d'une gerbe : des gouttes rondes qui montent, puis retombent. */
  let gouttes: { p: P3; v: P3; e: number; c: number; vie: number }[] = [];

  // La lune, son halo et son reflet : des images peintes une fois.
  const lune = r.panneau(512, 512);
  peindreLune(lune.g);
  lune.maj();
  const halo = r.panneau(256, 256);
  degrade(halo.g, 128, [
    [0, "rgba(255,226,150,.85)"],
    [0.38, "rgba(170,150,255,.42)"],
    [0.7, "rgba(110,105,235,.12)"],
    [1, "rgba(80,80,220,0)"],
  ]);
  halo.maj();
  const lueur = r.panneau(128, 128);
  degrade(lueur.g, 64, [
    [0, "rgba(255,190,90,.9)"],
    [0.25, "rgba(255,140,50,.35)"],
    [1, "rgba(255,120,30,0)"],
  ]);
  lueur.maj();
  const reflet = r.panneau(256, 512);
  peindreReflet(reflet.g);
  reflet.maj();

  const tas = new Map<number, Envoi>();
  /** Le tas pour tant d'or, au plus proche. */
  function tasDe(or: number) {
    const n = or < 20 ? Math.round(or) : or < 80 ? Math.round(or / 4) * 4 : Math.round(Math.min(260, or) / 10) * 10;
    let m = tas.get(n);
    if (!m) tas.set(n, (m = r.mailler(M.tas(n))));
    return n > 0 ? m : null;
  }

  let t = 0;
  let marins: Marin[] = [];
  let nuit = 0;
  let nuitBut = 0;
  let ouvert = 0;
  let ouvertBut = 0;
  let plein = 1;
  let pleinBut = 1;
  let grandeur = 0.85;
  let coffreSaute = 0;
  let coffreVol: { t: number } | null = null;
  let coffreLa = true;
  let vols: Vol[] = [];
  let projecteur: { p: P3; force: number; but: number; couleur: P3 } = { p: [...COFFRE], force: 0, but: 0, couleur: [3.4, 2.1, 0.9] };
  let gardes: { qui: number; cible: number; u: number }[] = [];
  let ara: { qui: number | null; u: number; de: P3 } = { qui: null, u: 1, de: [0, 0, 0] };
  let coiffe: { qui: number; u: number } | null = null;
  let plan: Plan = "accueil";
  let marges: [number, number, number, number] = [0, 0, 0, 0];
  let creux = 0;
  let secousse = 0;
  let vue: Vue | null = null;
  let viteCamera = 3.2;

  const portrait = () => taille().h > taille().l;

  /** Installe l'équipage : le premier est la personne qui joue, devant à gauche ; les autres en fer à cheval autour du coffre. */
  function equipage(ids: readonly IdPirate[]) {
    ids.forEach((id) => troupe.charger(id));
    marins = ids.map((figurine, i) => {
      const place = placeDe(i, ids.length);
      return {
        figurine,
        place,
        p: [...place],
        but: [...place],
        vite: 5,
        lacet: 0,
        lacetBut: versCoffre(place),
        tangage: 0,
        tangageBut: 0,
        roulis: 0,
        pas: 0,
        saut: 0,
        sautV: 0,
        ecrase: 0,
        humeur: "neutre",
        parle: 0,
        phase: i * 1.7,
        regard: 0,
        regardBut: 0,
        joie: 0,
        tremble: 0,
        or: 0,
        tas: tasPlace(place),
        chute: null,
        cache: false,
        sac: 0,
        recule: false,
      } satisfies Marin;
    });
    coffreLa = true;
    coffreVol = null;
    coiffe = null;
    gardes = [];
    ara = { qui: null, u: 1, de: [0, 0, 0] };
    vols = [];
  }
  /**
   * La place de chacun : une paire devant, une paire sur les côtés quand on est nombreux, les autres au fond sur l'estrade. L'ordre suit
   * le tour du cercle, si bien que personne n'en cache un autre.
   */
  function placeDe(i: number, n: number): P3 {
    const debout = portrait();
    const j = Math.min(i, n - 1 - i);
    const cote = i < n / 2 ? -1 : 1;
    if (j === 0) return debout ? [cote * 1.98, 0, 2.2] : [cote * 3.2, 0, 2.1];
    // Au téléphone, l'écran est étroit : les deux de côté avancent d'un rang.
    const milieu = debout && n >= 7;
    if (j === 1 && milieu) return [cote * 2.85, M.ESTRADE.haut, -1.45];
    const premier = milieu ? 2 : 1;
    const nb = n - premier * 2;
    const u = nb === 1 ? 0 : ((i - premier) / (nb - 1)) * 2 - 1;
    const large = debout ? [0, 0, 1.25, 2.2, 2.6, 2.6][nb] - (milieu ? 0.35 : 0) : [0, 0, 1.9, 2.9, 3.6, 4.1, 4.5, 4.75][nb];
    return [u * large, M.ESTRADE.haut, (milieu ? -3.5 : -2.7) + Math.abs(u) * (debout ? 0.5 : 0.9)];
  }
  const versCoffre = (p: P3) => Math.max(-1.15, Math.min(1.15, Math.atan2(COFFRE[0] - p[0], COFFRE[2] + 3.2 - p[2]) * 0.72));
  const tasPlace = (p: P3): P3 => (p[1] ? [p[0] * 0.95, p[1], p[2] + 0.62] : [p[0] * 0.6, 0, p[2] + (portrait() ? 0.3 : -0.05)]);
  /** L'écran a tourné : le cercle s'adapte. */
  function replacer() {
    marins.forEach((m, i) => {
      const chez = Math.hypot(m.but[0] - m.place[0], m.but[2] - m.place[2]) < 0.05;
      m.place = placeDe(i, marins.length);
      m.tas = tasPlace(m.place);
      if (chez) {
        m.but = [...m.place];
        m.p = [...m.place];
        m.lacetBut = versCoffre(m.place);
      }
    });
    vue = null;
  }

  const enTete = (m: Marin, plus = 0): P3 => [m.p[0], m.p[1] + H + 0.1 + m.saut + plus, m.p[2]];
  /** Le haut du modèle au-dessus des pieds : là où tient un chapeau, un perroquet. */
  const TETE: Partial<Record<IdPirate, [haut: number, large: number]>> = { gobelin: [1.78, 0.62], chat: [1.8, 0.62], ours: [1.86, 0.72], coureur: [1.8, 0.62], parrain: [1.86, 0.62], gorille: [1.86, 0.5], nain: [1.86, 0.56], randonneur: [1.86, 0.62], durag: [1.86, 0.62] };

  function choisirVue(): Vue {
    const debout = portrait();
    const n = marins.length;
    const large = Math.min(1, Math.max(0, (n - 4) / 5));
    const base = { fov: debout ? 0.82 : 0.72, marges };
    if (typeof plan === "object" && "pirates" in plan) {
      const lui = plan.pirates.map((i) => marins[i].p);
      const x = lui.reduce((a, q) => a + q[0], 0) / lui.length;
      const loin = Math.max(...lui.map((q) => Math.abs(q[0] - x)));
      return { ...base, cible: [x, lui[0][1] + 1.35, lui[0][2] + 0.2], lacet: x * 0.05, pente: debout ? 0.31 : 0.19, demiL: loin + (debout ? 0.95 : 1.6), demiH: 1.6 };
    }
    if (typeof plan === "object") {
      const m = marins[plan.pirate];
      // Au téléphone, on regarde ceux du fond d'un peu plus haut : par-dessus la tête de ceux de devant.
      return { ...base, cible: [m.p[0] * 0.97, m.p[1] + 1.35, m.p[2] + 0.2], lacet: m.p[0] * 0.05, pente: m.p[1] ? (debout ? 0.31 : 0.19) : 0.12, demiL: debout ? 1.55 : 2.5, demiH: debout ? 1.7 : 1.55 };
    }
    switch (plan) {
      case "coffre":
        return { ...base, cible: [0, debout ? 1.75 : 1.4, 0.1], lacet: 0.06, pente: 0.22, demiL: debout ? 2.8 : 3.7, demiH: 2.2 };
      case "planche":
        return { ...base, cible: [M.PLANCHE.x + 0.15, debout ? 2.3 : 1.9, debout ? -8.9 : -7.4], lacet: 0, pente: 0.045, demiL: debout ? 2.85 : 4.6, demiH: debout ? 3 : 2.5 };
      case "capitaine":
        return { ...base, cible: [0, 1.7, 0.2], lacet: 0, pente: 0.12, demiL: debout ? 3.1 : marges[3] > 0 ? 4.3 : 5.6, demiH: debout ? 2.9 : 2.7 };
      case "accueil":
        return { ...base, cible: [0, debout ? 2.1 : 2.0, 0], lacet: 0, pente: 0.13, demiL: debout ? 3.2 + large * 0.4 : 4.7 + large * 0.8, demiH: debout ? 3 : 2.7 };
      default:
        return { ...base, marges: [marges[0] + creux, marges[1], marges[2], marges[3]], cible: [0, 1.05, 0.1], lacet: 0, pente: debout ? 0.4 : 0.29, demiL: debout ? 3.3 + large * 0.35 : 4.7 + large * 0.9, demiH: debout ? 3 + large * 0.35 : (marges[2] > 20 ? 2.45 : 3.05) + large * 0.15 };
    }
  }

  function pas(dt: number) {
    t += dt;
    nuit = doux(nuit, nuitBut, dt, 5);
    ouvert = doux(ouvert, ouvertBut, dt, 7);
    plein = doux(plein, pleinBut, dt, 4);
    projecteur.force = doux(projecteur.force, projecteur.but, dt, 14);
    coffreSaute = Math.max(0, coffreSaute - dt * 2.2);
    secousse = Math.max(0, secousse - dt * 1.8);
    pieces.avancer(dt);
    for (const g of gouttes) {
      g.v[1] -= 13 * dt;
      g.p = [g.p[0] + g.v[0] * dt, g.p[1] + g.v[1] * dt, g.p[2] + g.v[2] * dt];
      g.vie -= dt;
    }
    gouttes = gouttes.filter((g) => g.vie > 0 && g.p[1] > MER - 0.5);
    for (const g of gardes) g.u = Math.min(1, g.u + dt * 4);
    ara.u = Math.min(1, ara.u + dt * 0.9);
    if (coiffe) coiffe.u = Math.min(1, coiffe.u + dt * 1.3);
    if (coffreVol) {
      const avant = coffreVol.t;
      coffreVol.t += dt;
      if (avant < 1.35 && coffreVol.t >= 1.35) plouf(COFFRE[0] + 0.6, -10.5, 1.3);
      if (coffreVol.t > 1.6) {
        coffreVol = null;
        coffreLa = false;
      }
    }
    for (const v of vols) {
      v.t += dt;
      if (v.t >= v.duree) v.arrive?.();
    }
    vols = vols.filter((v) => v.t < v.duree);

    for (const m of marins) {
      if (m.chute) {
        const c = m.chute;
        c.t += dt;
        c.v[1] -= 11 * dt;
        m.p = [m.p[0] + c.v[0] * dt, m.p[1] + c.v[1] * dt, m.p[2] + c.v[2] * dt];
        c.tourne += dt * 3.4;
        if (m.p[1] < MER - 1.2 && !m.cache) {
          m.cache = true;
          plouf(m.p[0], m.p[2], 1);
        }
        continue;
      }
      // Sur la planche, il descend avec elle.
      if (m.p[2] < M.PLANCHE.z) {
        const loin = M.PLANCHE.z - m.p[2];
        m.but = [m.but[0], M.PLANCHE.y + 0.02 - Math.sin((loin / M.PLANCHE.longueur) * 0.09) * loin, m.but[2]];
      }
      const dx = m.but[0] - m.p[0];
      const dz = m.but[2] - m.p[2];
      const d = Math.hypot(dx, dz);
      if (d > 0.02) {
        const k = Math.min(d, m.vite * dt);
        m.p[0] += (dx / d) * k;
        m.p[2] += (dz / d) * k;
        m.pas += k * 4.6;
        if (m.vite > 2) m.p[1] = doux(m.p[1], m.but[1] + Math.abs(Math.sin(m.pas)) * 0.12, dt, 14);
        if (d > 0.5 && !m.recule) m.lacet = douxAngle(m.lacet, Math.atan2(dx, dz), dt, 12);
      } else m.pas = doux(m.pas, Math.round(m.pas / Math.PI) * Math.PI, dt, 10);
      if (d <= 0.5 || m.recule) {
        m.lacet = douxAngle(m.lacet, m.lacetBut, dt, 9);
        m.p[1] = doux(m.p[1], m.but[1], dt, 10);
      }
      m.tangage = doux(m.tangage, m.tangageBut, dt, 9);
      m.regard = doux(m.regard, m.regardBut, dt, 6);
      m.parle = Math.max(0, m.parle - dt);
      m.tremble = Math.max(0, m.tremble - dt);
      m.ecrase = doux(m.ecrase, 0, dt, 9);
      if (m.joie > 0) {
        m.joie -= dt;
        if (m.saut <= 0 && m.sautV <= 0) m.sautV = 3.2 + Math.sin(m.phase) * 0.5;
      }
      if (m.sautV || m.saut > 0) {
        m.saut += m.sautV * dt;
        m.sautV -= 13 * dt;
        if (m.saut <= 0) {
          m.saut = 0;
          m.sautV = 0;
          m.ecrase = -0.14;
        }
      }
      if (m.sac > 0 && m.sac < 1) m.sac = Math.min(1, m.sac + dt * 5);
    }
    const but = choisirVue();
    if (!vue || CALME) vue = but;
    else {
      const k = 1 - Math.exp(-dt * viteCamera);
      const f = (a: number, b: number) => a + (b - a) * k;
      vue = {
        cible: melanger(vue.cible, but.cible, k),
        lacet: f(vue.lacet, but.lacet),
        pente: f(vue.pente, but.pente),
        demiL: f(vue.demiL, but.demiL),
        demiH: f(vue.demiH, but.demiH),
        fov: f(vue.fov, but.fov),
        marges: vue.marges.map((v, i) => f(v, but.marges[i])) as Vue["marges"],
      };
    }
  }

  function plouf(x: number, z: number, force: number) {
    for (let i = 0; i < 64 * force; i++) {
      const a = Math.random() * 6.28;
      const v = Math.random() ** 0.5;
      // Une colonne au milieu, une couronne plus basse autour.
      const haut = (8.5 + Math.random() * 8.5 * (1 - v * 0.6)) * Math.sqrt(force);
      gouttes.push({ p: [x + Math.cos(a) * 0.4 * v, MER + 0.2, z + Math.sin(a) * 0.4 * v], v: [Math.cos(a) * v * 2.9, haut, Math.sin(a) * v * 2.2], e: 0.1 + Math.random() ** 2 * 0.3, c: i % 3, vie: 2.6 });
    }
    secousse = Math.max(secousse, CALME ? 0 : 0.6 * force);
  }

  function dessiner() {
    if (!vue) return;
    const houle = CALME ? 0 : 1;
    const bal = Math.sin(t * 0.7) * houle;
    const objets: Objet[] = [
      { maille: maille.etoiles, sansOmbre: true },
      { maille: maille.mer, M: translation(0, MER, 0), sansOmbre: true, onde: [0.24, 0.55, 1.1] },
      { maille: maille.ile, M: translation(-46, MER, -118), sansOmbre: true },
      { maille: maille.pont },
      { maille: maille.greement },
      { maille: maille.marche },
    ];
    const v = vue;
    const jour = 1 - nuit;
    // Les nuages ; l'un d'eux vient cacher la lune quand la nuit tombe.
    const derive = (t * 0.35 * houle) % 160;
    objets.push(
      { maille: maille.nuages[0], M: suite(translation(-44 + derive * 0.25, 24, -108), echelle(1.35)), sansOmbre: true },
      { maille: maille.nuages[1], M: suite(translation(30 + derive * 0.15, 12, -106), echelle(1.15)), sansOmbre: true },
      { maille: maille.nuages[2], M: suite(translation(LUNE_P[0] - 62 * jour, LUNE_P[1] - 2 + 6 * jour, -100), echelle(2.3, 2.6, 1)), sansOmbre: true },
    );

    // Le coffre
    const g = grandeur * (1 + coffreSaute * 0.1 * Math.sin(coffreSaute * 18));
    let MC = suite(translation(COFFRE[0], 0, COFFRE[2]), echelle(g));
    if (coffreVol) {
      const u = Math.min(1, coffreVol.t / 1.35);
      MC = suite(translation(COFFRE[0] + 0.6 * u, Math.sin(u * Math.PI) * 4.2 + u * u * (MER - 0.6), COFFRE[2] - 11.2 * u), tourY(u * 2.4), tourX(-u * 5.5), echelle(g));
    }
    if (coffreLa) {
      objets.push({ maille: maille.coffre, M: MC }, { maille: maille.couvercle, M: suite(MC, translation(0, 0.86, -0.62), tourX(-ouvert * 2.6)) });
      if (plein > 0.03 && !coffreVol) objets.push({ maille: maille.dedans, M: suite(MC, translation(0, 0.3 + plein * 0.5, 0), echelle(1, 0.4 + plein * 0.9, 1)) });
    }

    // La planche, qui plie sous celui qui marche dessus.
    const surPlanche = marins.find((m) => !m.chute && m.p[2] < M.PLANCHE.z + 0.2);
    const poids = surPlanche ? (M.PLANCHE.z - surPlanche.p[2]) / M.PLANCHE.longueur : 0;
    const pli = poids * 0.09 + (surPlanche ? Math.sin(t * 9) * 0.008 : 0);
    objets.push({ maille: maille.planche, M: suite(translation(M.PLANCHE.x, M.PLANCHE.y - 0.06, M.PLANCHE.z), tourX(-pli)) });

    // Les lanternes
    const lampes: Lampe[] = [
      { p: [0, 4.6, 7.2], c: [0.72 * jour, 0.46 * jour, 0.36 * jour], portee: 17 },
      { p: [-4, 3, 5.4], c: [0.4 * jour, 0.2 * jour, 0.14 * jour], portee: 11 },
    ];
    const panneaux: PanneauPose[] = [
      { p: halo, M: suite(translation(LUNE_P[0], LUNE_P[1], LUNE_P[2] - 3), echelle(92, 92, 1)), lueur: 1, opacite: 0.6 * (0.15 + jour * 0.85), ajoute: true },
      { p: lune, M: suite(translation(...LUNE_P), echelle(37, 37, 1)), lueur: 1, opacite: 0.12 + jour * 0.87 },
      { p: reflet, M: suite(translation(LUNE_P[0] * 0.6, MER + 0.35, -62), tourX(-Math.PI / 2), echelle(26, 104, 1)), lueur: 1, opacite: 0.75 * jour, ajoute: true },
    ];
    const pendre = (x: number, y: number, z: number, i: number, force = 1) => {
      const a = bal * 0.12 + Math.sin(t * 1.3 + i) * 0.03 * houle;
      const vacille = 0.92 + 0.08 * Math.sin(t * 11 + i * 3) * Math.sin(t * 7.3 + i);
      objets.push({ maille: maille.lanterne, M: suite(translation(x, y, z), tourZ(a), echelle(1.15)), sansOmbre: true });
      const l = jour * vacille * force;
      lampes.push({ p: [x + a * 0.7, y - 0.75, z + 0.35], c: [2.5 * l, 1.02 * l, 0.28 * l], portee: 7 });
      panneaux.push({ p: lueur, M: suite(translation(x + a * 0.8, y - 0.78, z + 0.5), echelle(2.6)), lueur: 1, opacite: 0.6 * l, ajoute: true });
    };
    for (const [x, i] of [[-1.7, 0], [5, 1]]) {
      objets.push({ maille: maille.potence, M: suite(translation(x, 1.2, -5.2), echelle(0.95)) });
      pendre(x + 0.48, 1.2 + 2.3, -4.86, i);
    }
    pendre(-5.6, 5.1, -3.5, 2);

    // Le projecteur de la révélation : une lanterne levée au-dessus du coupable.
    if (projecteur.force > 0.02) {
      const f = projecteur.force;
      const { p, couleur } = projecteur;
      lampes.push({ p: [p[0], p[1] + 5, p[2] + 2.4], c: couleur.map((c) => c * f * 1.7) as P3, portee: 9.5, vers: [0, -5 + 0.9, -2.4], ouverture: 0.42 });
    }
    const figurines: PoseFigurine[] = [];
    marins.forEach((m, i) => {
      // Son tas d'or
      const pile = tasDe(m.or);
      if (pile) objets.push({ maille: pile, M: translation(...m.tas) });
      if (m.cache) return;
      const souffle = Math.sin(t * 2.1 + m.phase) * 0.008;
      const tr = m.tremble > 0 && !CALME ? Math.sin(t * 46) * 0.025 : 0;
      const marche = Math.sin(m.pas) * 0.75 * (Math.hypot(m.but[0] - m.p[0], m.but[2] - m.p[2]) > 0.02 ? 1 : 0.0);
      const noir = nuit > 0.5;
      // Il transpire : de grosses gouttes sur le crâne, qu'on voit de loin.
      if (m.figurine === "parrain" && m.humeur === "inquiet" && nuit < 0.5)
        for (const [k, dx] of [-0.24, 0.12, 0.38].entries()) {
          const u = CALME ? 0.4 : (t * 0.55 + k * 0.37) % 1;
          // Elle glisse sur le rond de la tête.
          const dy = 0.54 - u * 0.32;
          const dz = Math.sqrt(Math.max(0.02, 0.7 ** 2 - dy * dy - dx * dx));
          const [c, d] = [Math.cos(m.lacet), Math.sin(m.lacet)];
          objets.push({ maille: maille.gouttes[1], M: suite(translation(m.p[0] + dx * c + dz * d, m.p[1] + m.saut + 1.33 + dy, m.p[2] - dx * d + dz * c), echelle(0.1 * Math.min(1, u * 5, (1 - u) * 5))), sansOmbre: true });
        }
      figurines.push(
        ...troupe.poser(m.figurine, {
          x: m.p[0] + tr,
          y: m.p[1] + m.saut,
          z: m.p[2],
          lacet: m.lacet,
          tangage: m.chute ? -m.chute.tourne : m.tangage,
          roulis: m.roulis + bal * 0.012,
          jA: m.chute ? Math.sin(t * 24) * 0.8 : marche,
          jB: m.chute ? -Math.sin(t * 24) * 0.8 : -marche,
          ecrase: m.ecrase + souffle,
          regard: m.regard,
          teinte: noir ? undefined : [1, 1, 1],
          humeur: { nom: noir && !m.chute ? "dort" : m.humeur, t: t * 1000, qui: i, parle: m.parle > 0 },
        }),
      );
      const [haut] = TETE[m.figurine] ?? [1.86, 0.62];
      const base = suite(translation(m.p[0], m.p[1] + m.saut, m.p[2]), tourY(m.lacet), tourX(m.tangage));
      if (m.sac > 0) objets.push({ maille: maille.sac, M: suite(base, translation(0.1, 0.55, -0.72), echelle(m.sac)) });
      if (coiffe?.qui === i) {
        const u = coiffe.u;
        const chute = u < 0.6 ? (1 - u / 0.6) ** 2 * 5 : Math.sin(((u - 0.6) / 0.4) * Math.PI) * 0.18;
        const large = PROPORTIONS[m.figurine].hr * 1.9;
        objets.push({ maille: maille.chapeau, M: suite(base, tourY(m.regard), translation(0, haut - 0.12 + chute, 0), tourY((1 - Math.min(1, u / 0.6)) * 5), tourX(-0.12), echelle(large * 0.86)) });
      }
    });
    // Les gardes lèvent leur lanterne vers celui qu'ils surveillaient.
    for (const g of gardes) {
      const m = marins[g.qui];
      const c = marins[g.cible];
      const d = norme2(c.p[0] - m.p[0], c.p[2] - m.p[2]);
      const p: P3 = [m.p[0] + d[0] * 0.75, 1.75 + adoucir(g.u) * 0.5, m.p[2] + d[1] * 0.75 + 0.25];
      objets.push({ maille: maille.lanterne, M: suite(translation(...p), tourZ(Math.sin(t * 3 + g.qui) * 0.1), echelle(0.75 * adoucir(g.u))), sansOmbre: true });
      panneaux.push({ p: lueur, M: suite(translation(p[0], p[1] - 0.5, p[2] + 0.2), echelle(2)), lueur: 1, opacite: 0.8 * g.u, ajoute: true });
      if (lampes.length < 8) lampes.push({ p: [p[0], p[1] - 0.4, p[2] + 0.2], c: [2.2 * g.u, 1.2 * g.u, 0.45 * g.u], portee: 4 });
    }
    // Le perroquet : sur la vergue, en vol, ou sur la tête d'un menteur.
    const perchoir: P3 = [-1.9, 3.72, -5.1];
    const arrivee: P3 = ara.qui === null ? perchoir : [enTete(marins[ara.qui])[0], marins[ara.qui].p[1] + (TETE[marins[ara.qui].figurine]?.[0] ?? 1.86) + marins[ara.qui].saut + 0.03, marins[ara.qui].p[2]];
    const u = adoucir(ara.u);
    const pa = melanger(ara.u < 1 ? ara.de : arrivee, arrivee, u);
    const enVol = ara.u < 1;
    pa[1] += Math.sin(u * Math.PI) * 1.4;
    const battement = enVol ? Math.sin(t * 26) * 0.9 : 0;
    const MA = suite(translation(...pa), tourY(enVol ? 0.5 : Math.sin(t * 0.9) * 0.4), echelle(1.0 + (enVol ? 0 : Math.abs(Math.sin(t * 2.2)) * 0.03)));
    objets.push({ maille: maille.perroquet, M: MA });
    for (const c of [1, -1]) objets.push({ maille: maille.aile, M: suite(MA, translation(c * 0.16, 0.4, -0.02), c < 0 ? tourY(Math.PI) : tourY(0), tourZ(enVol ? battement * (c < 0 ? 1 : 1) + 0.2 : -1.25), echelle(enVol ? 1.25 : 0.9)) });

    for (const g of gouttes) objets.push({ maille: maille.gouttes[g.c], M: suite(translation(...g.p), echelle(g.e * Math.min(1, g.vie * 2))), sansOmbre: true });
    // L'or qui vole
    for (const w of vols) {
      if (w.t < 0) continue;
      const k = w.t / w.duree;
      const p = melanger(w.de, w.vers, k);
      p[1] += Math.sin(k * Math.PI) * w.haut;
      objets.push({ maille: maille.piece, M: suite(translation(...p), tourY(w.tourne), tourX(w.t * 13 + w.tourne), echelle(1.25)), sansOmbre: true });
    }

    const mix = (a: P3, b: P3) => melanger(a, b, nuit);
    const s = secousse * secousse;
    r.rendre({
      vue: {
        ...v,
        cible: [v.cible[0] + bal * 0.05 + Math.sin(t * 41) * s * 0.12, v.cible[1] + Math.sin(t * 0.55) * 0.05 * houle + Math.sin(t * 37) * s * 0.12, v.cible[2]],
        lacet: v.lacet + Math.sin(t * 0.23) * 0.025 * houle,
      },
      ambiance: { ...LUNE, cSoleil: mix(LUNE.cSoleil, NOIR.cSoleil), ciel: mix(LUNE.ciel, NOIR.ciel), sol: mix(LUNE.sol, NOIR.sol), brume: mix(LUNE.brume, NOIR.brume), haut: mix(LUNE.haut, NOIR.haut), bas: mix(LUNE.bas, NOIR.bas) },
      objets,
      figurines,
      panneaux,
      pieces: [...pieces.toutes()].slice(-400),
      ombre: { centre: [0, 0, -0.5], rayon: 9.5 },
      t,
      lampes,
      airFigurines: [mix([0.56, 0.52, 0.76], [0.04, 0.045, 0.15]), mix([0.8, 0.8, 1.06], [0.06, 0.07, 0.22])],
    });
  }
  const norme2 = (x: number, z: number): [number, number] => {
    const l = Math.hypot(x, z) || 1;
    return [x / l, z / l];
  };

  return {
    pas,
    dessiner,
    surTaille: replacer,
    equipage,
    pretes: troupe.pretes,
    charger: troupe.charger,
    marins: () => marins,
    filmer(p: Plan, vite = 3.2) {
      plan = p;
      viteCamera = vite;
    },
    /** `descente` : la place vide en bas, dont la scène entière profite (pas les gros plans). */
    marges(m: [number, number, number, number], descente = 0) {
      marges = m;
      creux = descente;
    },
    nuit: (v: boolean) => void (nuitBut = v ? 1 : 0),
    /** La lumière revient d'un coup. */
    eclair: () => void ((nuitBut = 0), (nuit = Math.min(nuit, 0.35))),
    humeur(i: number, nom: NomExpression) {
      marins[i].humeur = nom;
    },
    parler: (i: number, s: number) => void (marins[i].parle = s),
    regarder(i: number, vers: number | null) {
      const m = marins[i];
      if (vers === null) return void (m.regardBut = 0);
      const o = marins[vers];
      const a = Math.atan2(o.p[0] - m.p[0], o.p[2] - m.p[2] + 1.6) - m.lacetBut;
      m.regardBut = Math.max(-0.32, Math.min(0.32, Math.atan2(Math.sin(a), Math.cos(a))));
    },
    /** Se tourne presque vers nous : on doit pouvoir lire son visage. */
    face(i: number) {
      marins[i].lacetBut = versCoffre(marins[i].place) * 0.3;
    },
    /** Ceux du fond font un pas en avant pour parler : personne ne leur cache le visage. À plusieurs, chacun reste dans son couloir. */
    avancer(i: number, groupe = false) {
      const m = marins[i];
      if (m.place[2] > -2) return;
      m.recule = true;
      m.vite = 7;
      m.but = [m.place[0] * (groupe ? 1 : 0.8), m.place[1], -1.3];
    },
    /** Reprend sa place sans quitter des yeux celui dont il parlait. */
    reculer(i: number) {
      const m = marins[i];
      m.recule = true;
      m.vite = 5;
      m.but = [...m.place];
    },
    trembler: (i: number, s: number) => void (marins[i].tremble = s),
    sauter: (i: number, force = 3) => void (marins[i].sautV = force),
    fete: (i: number, s: number) => void (marins[i].joie = s),
    /** Va près du coffre, la main dedans (`rang` : combien ils sont à s'y presser). */
    auCoffre(i: number, rang: number, nb: number, vite = 7) {
      const m = marins[i];
      const cote = nb === 1 ? (m.place[0] < 0 ? -1 : 1) * 0.55 : (rang / Math.max(1, nb - 1) - 0.5) * 2.5;
      m.recule = false;
      m.but = [COFFRE[0] + cote, 0, COFFRE[2] - 0.95];
      m.vite = vite;
      m.lacetBut = -cote * 0.35;
      m.tangageBut = 0.34;
    },
    rentrer(i: number, vite = 5, recule = false) {
      const m = marins[i];
      m.recule = recule;
      m.but = [...m.place];
      m.vite = vite;
      m.lacetBut = versCoffre(m.place);
      m.tangageBut = 0;
      m.regardBut = 0;
    },
    allerA(i: number, p: P3, vite: number, lacet: number) {
      const m = marins[i];
      m.but = p;
      m.recule = false;
      m.vite = vite;
      m.lacetBut = lacet;
      m.tangageBut = 0;
    },
    basculer(i: number) {
      marins[i].chute = { t: 0, v: [0, 3.4, -2.2], tourne: 0 };
    },
    projecteur(p: P3 | null, couleur: P3 = [3.4, 2.1, 0.9]) {
      projecteur = { ...projecteur, but: p ? 1 : 0, p: p ?? projecteur.p, couleur };
    },
    garder(liste: { qui: number; cible: number }[]) {
      gardes = liste.map((g) => ({ ...g, u: 0 }));
    },
    sac: (i: number, oui: boolean) => void (marins[i].sac = oui ? 0.01 : 0),
    ouvrir: (v: number) => void (ouvertBut = v),
    remplir: (v: number, tout = false) => void ((pleinBut = v), tout && (plein = v)),
    grandir(k: number) {
      grandeur = k * 0.85;
      coffreLa = true;
      coffreVol = null;
      coffreSaute = 1;
    },
    coffreALaMer: () => void (coffreVol = { t: 0 }),
    perroquet(qui: number | null) {
      if (ara.qui === qui) return;
      const p = ara.qui === null ? ([-1.9, 3.72, -5.1] as P3) : enTete(marins[ara.qui]);
      ara = { qui, u: 0, de: p };
    },
    coiffer: (qui: number | null) => void (coiffe = qui === null ? null : { qui, u: 0 }),
    poserOr: (i: number, or: number) => void (marins[i].or = or),
    /** Fait voler l'or d'un endroit à l'autre ; `surPiece` à chaque pièce qui arrive. Rend le temps que ça prend. */
    envoyer(or: number, de: "coffre" | number, vers: "coffre" | number, surPiece?: () => void, attente = 0): number {
      const nb = Math.min(26, Math.max(1, Math.round(or)));
      const chacune = or / nb;
      const lieu = (x: "coffre" | number): P3 => (x === "coffre" ? [COFFRE[0], 0.85, COFFRE[2]] : [marins[x].tas[0], 0.25, marins[x].tas[2]]);
      for (let i = 0; i < nb; i++) {
        const a = lieu(de);
        const b = lieu(vers);
        const part = attente + i * (0.7 / nb);
        vols.push({
          de: [a[0] + (Math.random() - 0.5) * 0.7, a[1], a[2] + (Math.random() - 0.5) * 0.4],
          vers: [b[0] + (Math.random() - 0.5) * 0.4, b[1], b[2] + (Math.random() - 0.5) * 0.3],
          t: -part,
          duree: 0.62,
          haut: 1.5 + Math.random() * 0.8,
          tourne: Math.random() * 6,
          arrive: () => {
            if (vers !== "coffre") marins[vers].or += chacune;
            surPiece?.();
          },
        });
      }
      if (typeof de === "number") marins[de].or = Math.max(0, marins[de].or - or);
      return attente + 1.35;
    },
    pluie(x: number, y: number, z: number, n: number) {
      pieces.confettis(x, y, z, CALME ? Math.min(10, n) : n);
    },
    secouer: (f: number) => void (secousse = CALME ? 0 : f),
    /** Où est la tête de chacun sur l'écran. */
    surEcran(i: number, plus = 0) {
      const m = marins[i];
      const a = r.projeter(enTete(m, plus));
      if (portrait() || m.place[2] < 1 || typeof plan === "object") return a;
      // Sur un écran large, les deux de devant ont quelqu'un derrière eux : leur signe se met à côté de la tête, vers le coffre.
      const h = r.projeter(m.p).y - a.y;
      return { x: a.x - Math.sign(m.place[0]) * h * 0.52, y: a.y + h * 0.4 };
    },
    /** Le pirate touché, ou rien. */
    toucher(x: number, y: number): number | null {
      let mieux: number | null = null;
      let dist = 1e9;
      marins.forEach((m, i) => {
        if (m.cache) return;
        const a = r.projeter([m.p[0], m.p[1] + 1.25, m.p[2]]);
        const b = r.projeter([m.p[0], m.p[1] + 2.1, m.p[2]]);
        const rayon = Math.max(26, Math.abs(a.y - b.y) * 1.15);
        const d = Math.hypot(a.x - x, a.y - y);
        if (d < rayon && d < dist) [mieux, dist] = [i, d];
      });
      return mieux;
    },
  };
}

function degrade(g: CanvasRenderingContext2D, r: number, arrets: [number, string][]) {
  const d = g.createRadialGradient(r, r, 0, r, r, r);
  for (const [u, c] of arrets) d.addColorStop(u, c);
  g.fillStyle = d;
  g.fillRect(0, 0, r * 2, r * 2);
}
function peindreLune(g: CanvasRenderingContext2D) {
  g.beginPath();
  g.arc(256, 256, 250, 0, 6.2832);
  g.clip();
  const d = g.createRadialGradient(200, 180, 40, 256, 256, 262);
  d.addColorStop(0, "#fff0b8");
  d.addColorStop(0.65, "#ffcf62");
  d.addColorStop(1, "#f09a34");
  g.fillStyle = d;
  g.fillRect(0, 0, 512, 512);
  for (const [x, y, r] of [[150, 170, 46], [330, 120, 30], [370, 290, 62], [210, 340, 38], [110, 300, 24], [270, 220, 22], [300, 420, 34], [430, 200, 20], [215, 95, 18]]) {
    g.beginPath();
    g.arc(x, y, r, 0, 6.2832);
    g.fillStyle = "rgba(214,124,40,.5)";
    g.fill();
    g.beginPath();
    g.arc(x + r * 0.1, y + r * 0.12, r * 0.84, 0, 6.2832);
    g.fillStyle = "rgba(255,206,104,.8)";
    g.fill();
  }
}
/** Le chemin de lumière sur l'eau : des traits qui s'élargissent en approchant. */
function peindreReflet(g: CanvasRenderingContext2D) {
  let h = 7;
  const alea = () => ((h = (h * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 230; i++) {
    const y = alea() * 512;
    const large = 14 + (y / 512) * 40;
    const l = (0.35 + alea()) * large;
    g.fillStyle = `rgba(255,${214 - alea() * 40},${130 + alea() * 50},${0.25 + alea() * 0.5})`;
    g.beginPath();
    g.ellipse(128 + (alea() - 0.5) * (60 + (y / 512) * 120), y, l, 1.6 + alea() * 2.4, 0, 0, 6.2832);
    g.fill();
  }
}

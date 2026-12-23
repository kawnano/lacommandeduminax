/**
 * Le bateau, la nuit : le troisième décor du grand écran (après le plateau et le quai). plateau.ts lui prête ses figurines et sa caméra ; ici, qui se
 * tient où, qui fait quelle tête, et ce qu'on regarde. Le même code sert aux volumes et aux images toutes faites (plat.ts).
 */
import { echelle, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { PoseFigurine } from "@/components/jeux/plein-jour/figurines";
import type { Ambiance, Envoi, Objet, PanneauPose, Vue } from "@/components/jeux/plein-jour/moteur";
import type { Panneau } from "@/components/jeux/plein-jour/panneaux";
import type { creerPieces } from "@/components/jeux/plein-jour/pieces";
import type { Maille, P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import type { JoueurVue, VueEcran, VueMagot } from "../commun";
import * as M from "./modeles";
import { ticDe } from "./regles";

export const LUNE: Ambiance = { soleil: [-0.3, 0.75, 0.65], cSoleil: [1.28, 1.08, 0.98], ciel: [0.36, 0.36, 0.74], sol: [0.3, 0.2, 0.26], brume: [0.07, 0.08, 0.32], densite: 0.0035, haut: [0.012, 0.018, 0.12], bas: [0.07, 0.07, 0.36], montee: 1.5 };
const NOIR = 0.07;
const LUNE_P: P3 = [4, 19, -112];
const MER = -4.4;
export const COFFRE: P3 = [0, 0, 0.95];
const GRAND = 1.25;
const TITANE: P3 = [1, 0.62, 0.05];
/** Où se pose un chapeau, un perroquet, pour une figurine de hauteur 1. */
const TETE: Record<string, number> = { gobelin: 0.89, chat: 0.9, coureur: 0.9 };

const tourX = (a: number): Matrice => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};
const doux = (a: number, b: number, dt: number, vite: number) => a + (b - a) * (1 - Math.exp(-dt * vite));
const trait = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
  g.beginPath();
  g.arc(x, y, r, 0, 6.2832);
  g.fillStyle = c;
  g.fill();
};
function peindreLune(g: CanvasRenderingContext2D) {
  g.save();
  g.beginPath();
  g.arc(256, 256, 250, 0, 6.2832);
  g.clip();
  const d = g.createRadialGradient(200, 180, 40, 256, 256, 262);
  for (const [u, c] of [[0, "#fff0b8"], [0.65, "#ffcf62"], [1, "#f09a34"]] as const) d.addColorStop(u, c);
  g.fillStyle = d;
  g.fillRect(0, 0, 512, 512);
  for (const [x, y, r] of [[150, 170, 46], [330, 120, 30], [370, 290, 62], [210, 340, 38], [110, 300, 24], [270, 220, 22], [300, 420, 34], [430, 200, 20], [215, 95, 18]]) {
    trait(g, x, y, r, "rgba(214,124,40,.5)");
    trait(g, x + r * 0.1, y + r * 0.12, r * 0.84, "rgba(255,206,104,.8)");
  }
  g.restore();
}
function peindreReflet(g: CanvasRenderingContext2D) {
  let h = 7;
  const alea = () => (h = (h * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 230; i++) {
    const y = alea() * 512;
    g.fillStyle = `rgba(255,${214 - alea() * 40},${130 + alea() * 50},${0.2 + alea() * 0.4})`;
    g.beginPath();
    g.ellipse(128 + (alea() - 0.5) * (60 + (y / 512) * 120), y, (0.35 + alea()) * (14 + (y / 512) * 40), 1.6 + alea() * 2.4, 0, 0, 6.2832);
    g.fill();
  }
}

type Moteur = { forme: (nom: string, faire: () => Maille) => Envoi; panneau: (l: number, h: number) => Panneau };
/** Le ciel, la lune et la mer : loin derrière, le même pour tous les plans. Rendu tel quel en 3D, en une image sinon. */
export function ciel(r: Moteur) {
  const [lune, reflet, halo] = [r.panneau(512, 512), r.panneau(256, 512), r.panneau(256, 256)];
  peindreLune(lune.g);
  peindreReflet(reflet.g);
  const d = halo.g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [u, c] of [[0, "rgba(255,226,150,.7)"], [0.4, "rgba(170,150,255,.32)"], [0.7, "rgba(110,105,235,.1)"], [1, "rgba(80,80,220,0)"]] as const) d.addColorStop(u, c);
  halo.g.fillStyle = d;
  halo.g.fillRect(0, 0, 256, 256);
  for (const p of [lune, reflet, halo]) p.maj();
  const m = { etoiles: r.forme("etoiles", M.etoiles), mer: r.forme("mer", M.mer), ile: r.forme("ile", M.ile), nuages: [3, 8].map((g) => r.forme(`nuage-${g}`, () => M.nuage(g))) };
  return {
    objets: (t: number): Objet[] => [
      { maille: m.etoiles, sansOmbre: true },
      { maille: m.mer, M: translation(0, MER, 0), sansOmbre: true },
      { maille: m.ile, M: translation(-46, MER, -118), sansOmbre: true },
      { maille: m.nuages[0], M: suite(translation(-40 + Math.sin(t * 0.03) * 8, 27, -108), echelle(1.35)), sansOmbre: true },
      { maille: m.nuages[1], M: suite(translation(34 + Math.sin(t * 0.04) * 6, 13, -106), echelle(1.15)), sansOmbre: true },
    ],
    panneaux: (): PanneauPose[] => [
      { p: halo, M: suite(translation(LUNE_P[0], LUNE_P[1], LUNE_P[2] - 3), echelle(92, 92, 1)), lueur: 1, opacite: 0.8 },
      { p: lune, M: suite(translation(...LUNE_P), echelle(40, 40, 1)), lueur: 1, opacite: 0.98 },
      { p: reflet, M: suite(translation(LUNE_P[0] * 0.6, MER + 0.35, -62), tourX(-Math.PI / 2), echelle(26, 104, 1)), lueur: 1, opacite: 0.7 },
    ],
  };
}
/** Ce qui éclaire encore quand la nuit tombe, pour les écrans en images : où, quel rayon, quelle force. */
export const LUEURS: [P3, number, number][] = [[LUNE_P, 36, 0.84], [[-1.22, 3.15, -4.86], 1.1, 0.9], [[5.48, 3.15, -4.86], 1.1, 0.9], [[-5.6, 4.75, -3.5], 1.1, 0.9]];
/** Ce qui ne bouge pas sur le pont, en volumes. En images, c'est « pont » : une seule. */
export function navire(r: Moteur): Objet[] {
  return [
    { maille: r.forme("plancher", M.plancher) },
    { maille: r.forme("coque", M.coque) },
    { maille: r.forme("bastingage", M.bastingage) },
    { maille: r.forme("greement", M.greement) },
    { maille: r.forme("marche", M.marche) },
    { maille: r.forme("planche", M.planche), M: translation(M.PLANCHE.x, M.PLANCHE.y - 0.06, M.PLANCHE.z) },
    ...[-1.7, 5].flatMap((x): Objet[] => [
      { maille: r.forme("potence", M.potence), M: suite(translation(x, 1.2, -5.2), echelle(0.95)) },
      { maille: r.forme("lanterne", M.lanterne), M: suite(translation(x + 0.48, 3.5, -4.86), echelle(1.15)), sansOmbre: true },
    ]),
    { maille: r.forme("lanterne", M.lanterne), M: suite(translation(-5.6, 5.1, -3.5), echelle(1.15)), sansOmbre: true },
  ];
}

type Marin = { j: JoueurVue; x: number; y: number; z: number; but: P3; vite: number; lacet: number; humeur: NomExpression; image?: string; saut: { t: number; d: number; h: number } | null; tremble: boolean; danse: number; chute: { t: number; y: number } | null; parti: boolean };

/** Les places : deux moitiés de chaque côté du coffre ; à plus de quatre par côté, un sur deux monte sur l'estrade du fond. */
export function places(ids: readonly string[], depart = 2.15): Map<string, P3> {
  const gauche = Math.ceil(ids.length / 2);
  return new Map(
    ids.map((id, i) => {
      const cote = i < gauche ? -1 : 1;
      const nb = cote < 0 ? gauche : ids.length - gauche;
      const k = cote < 0 ? gauche - 1 - i : i - gauche;
      const pas = Math.min(1.7, 6.6 / Math.max(1, nb));
      const fond = nb > 4 && k % 2 === 1;
      return [id, [cote * (depart + k * pas), fond ? M.ESTRADE.haut : 0, fond ? -2 : -0.45] as P3];
    }),
  );
}

export function creerBateau(r: Moteur & { troupe: { poser: (id: string, o: Partial<PoseFigurine>) => PoseFigurine[] } }, { calme, pieces, hauteur }: { calme: boolean; pieces: ReturnType<typeof creerPieces>; hauteur: number }) {
  const loin = ciel(r);
  const fixe = navire(r);
  const m = {
    pontImage: r.forme("pont", M.marche), coffre: r.forme("magot-coffre", M.coffre), couvercle: r.forme("magot-couvercle", M.couvercle), dedans: r.forme("magot-dedans", M.dansLeCoffre),
    perroquet: r.forme("perroquet", M.perroquet), vol: r.forme("perroquet-vol", M.perroquet), aile: r.forme("aile", M.aile), chapeau: r.forme("chapeau", M.chapeau), sac: r.forme("sac", M.sac),
  };
  const tas = new Map<number, Envoi>();
  /** Le tas pour tant d'or, au plus proche : sept tailles suffisent. */
  const TAS = [4, 9, 18, 34, 60, 95, 150];
  const tasDe = (or: number) => {
    if (or < 1) return null;
    const n = TAS.reduce((a, b) => (Math.abs(b - or) < Math.abs(a - or) ? b : a));
    if (!tas.has(n)) tas.set(n, r.forme(`tas-${n}`, () => M.tas(n)));
    return tas.get(n)!;
  };
  // Tout s'assombrit derrière ceux que la lumière surprend.
  const voile = r.panneau(256, 144);
  const d = voile.g.createRadialGradient(128, 84, 8, 128, 84, 150);
  for (const [u, c] of [[0, "rgba(8,8,40,0)"], [0.16, "rgba(8,8,40,.2)"], [0.34, "rgba(6,6,34,.92)"], [1, "rgba(4,4,26,.96)"]] as const) d.addColorStop(u, c);
  voile.g.fillStyle = d;
  voile.g.fillRect(0, 0, 256, 144);
  voile.maj();

  let marins: Marin[] = [];
  let chez = new Map<string, P3>();
  let j: VueMagot | null = null;
  let t = 0;
  let depuis = 0;
  let plein = 1;
  let nuit = 0;
  let voileF = 0;
  let ara: { qui: string | null; u: number; de: P3 } = { qui: null, u: 1, de: [0, 0, 0] };
  let coiffe = 0;
  let plouf = false;
  const PERCHOIR: P3 = [-3.6, 1.28, -5.1];
  const de = (id: string | null | undefined) => marins.find((x) => x.j.id === id);
  const surTete = (x: Marin): P3 => [x.x, x.y + hauteur * (TETE[x.j.figurine] ?? 0.93) + hautDuSaut(x), x.z];
  const hautDuSaut = (x: Marin) => (x.saut ? 4 * (x.saut.t / x.saut.d) * (1 - x.saut.t / x.saut.d) * x.saut.h : 0);
  const sauter = (x: Marin, h: number, d = 0.45) => {
    if (!calme) x.saut = { t: 0, d, h };
  };
  const calmes: NomExpression[] = ["sourire", "content", "malicieux"];
  const calmeDe = (id: string) => calmes[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % 3];
  const pluie = (x: number, y: number, z: number, n: number, force = 1) => {
    if (calme) return;
    for (let i = 0; i < n; i++) pieces.lancer({ x, y, z, vx: (Math.random() - 0.5) * 6 * force, vy: 3 + Math.random() * 5 * force, vz: 0.5 + Math.random() * 2.5, a: 0, b: 0, va: 8, vb: 7, e: 0.24, c: TITANE, vie: 1.6 });
  };

  function montrer(v: VueEcran, nouvelle: boolean) {
    j = v.jeu?.id === "magot" ? v.jeu : null;
    const ids = v.joueurs.map((x) => x.id);
    if (ids.join() !== marins.map((x) => x.j.id).join()) {
      chez = places(ids);
      marins = v.joueurs.map((q) => {
        const [x, y, z] = chez.get(q.id)!;
        return { j: q, x, y, z, but: [x, y, z], vite: 6, lacet: -x * 0.03, humeur: "sourire", saut: null, tremble: false, danse: 0, chute: null, parti: false };
      });
    }
    v.joueurs.forEach((q, i) => (marins[i].j = q));
    if (!j) return;
    if (nouvelle) depuis = 0;
    const e = j.etape;
    const q = j.resultat;
    const fait = (id: string) => q?.voleurs.includes(id);
    if (nouvelle && e === "doute" && j.perroquet) ara = { qui: j.perroquet, u: calme ? 1 : 0, de: PERCHOIR };
    if (nouvelle && e === "choix" && ara.qui) ara = { qui: null, u: calme ? 1 : 0, de: surTete(de(ara.qui)!) };
    if (nouvelle && e === "nuit") nuit = calme ? 1 : nuit;
    if (nouvelle && e === "capitaine") coiffe = calme ? 1 : 0;
    if (nouvelle && e === "planche") plouf = false;
    // Dans le noir, les voleurs vont au coffre. Leurs places suivent celles d'où ils viennent, pour que personne ne se croise.
    const voleurs = q ? marins.filter((x) => fait(x.j.id)) : [];
    const libre = q?.issue === "vol" ? q.voleurs.find((x) => !q.pris.includes(x)) : null;
    // Les autres se serrent ou s'écartent, pour que chaque visage et chaque nom se voie.
    if (nouvelle && e === "lumiere" && voleurs.length) {
      const rangs = places(marins.filter((x) => !fait(x.j.id)).map((x) => x.j.id), Math.max(2.15, voleurs.length * 0.675 + 1.15));
      for (const x of marins) if (rangs.has(x.j.id)) [x.x, x.y, x.z] = x.but = rangs.get(x.j.id)!;
    }
    for (const [i, x] of marins.entries()) {
      const id = x.j.id;
      const louche = j.paroles?.[i]?.louche;
      x.image = undefined;
      x.tremble = false;
      x.danse = 0;
      if (e === "choix" || e === "parole" || e === "doute") {
        if (nouvelle && (e === "choix" || e === "parole")) Object.assign(x, { but: chez.get(id), chute: null, parti: false });
        x.humeur = e === "choix" ? (j.ont.includes(id) ? "sourire" : "pensif") : calmeDe(id);
        // Celui qui parle : son visage ordinaire, puis son tic (voir `avancer`).
        if (e === "parole" && nouvelle) x.saut = null;
        if (e === "parole" && j.orateur === i && !louche) sauter(x, 0.12, 0.3);
      } else if (e === "nuit") x.humeur = "dort";
      else if (e === "lumiere" && q) {
        if (nouvelle && fait(id)) {
          const k = voleurs.indexOf(x);
          Object.assign(x, { x: (k - (voleurs.length - 1) / 2) * 1.35, y: 0.42, z: 0.25, but: [(k - (voleurs.length - 1) / 2) * 1.35, 0.42, 0.25] });
        }
        const pris = q.pris.includes(id);
        x.humeur = id === libre ? "victoire" : pris ? "choque" : fait(id) ? "rage" : q.issue === "soude" ? "fourire" : (j.gains?.[id] ?? 0) > 0 ? "content" : q.issue === "vol" ? "rage" : "boude";
        x.tremble = !!fait(id) && !pris && q.issue === "bagarre";
        if (nouvelle && id === libre) sauter(x, 0.7, 0.55);
        if (nouvelle && pris) sauter(x, 0.45, 0.35);
        x.danse = !calme && (q.issue === "soude" || id === libre) ? 1 : 0;
      } else if (e === "rappel" && j.rappel) {
        const p = chez.get(id)!;
        Object.assign(x, { x: p[0], y: p[1], z: p[2], but: p, saut: null });
        x.humeur = j.rappel.id === id ? ticDe(x.j.figurine).visage : "sourire";
        if (j.rappel.id === id) x.image = "tic";
      } else if ((e === "planche" || e === "capitaine") && j.fin) {
        const { planche, capitaine } = j.fin;
        if (nouvelle && e === "planche") {
          // Les autres s'écartent pour regarder, de part et d'autre de la planche.
          const autres = marins.filter((y) => y.j.id !== planche);
          const k = autres.indexOf(x);
          const cote = k < autres.length / 2 ? -1 : 1;
          const rang = cote < 0 ? Math.ceil(autres.length / 2) - 1 - k : k - Math.ceil(autres.length / 2);
          x.but = id === planche ? [M.PLANCHE.x, M.PLANCHE.y, M.PLANCHE.z - 0.3] : [M.PLANCHE.x + cote * (1.75 + rang * 0.95), M.ESTRADE.haut, -3 + (rang % 2) * 0.8];
          x.vite = 9;
          if (id === planche) Object.assign(x, { x: M.PLANCHE.x, y: M.PLANCHE.y, z: M.PLANCHE.z - 0.3 });
          else if (calme) [x.x, x.y, x.z] = x.but;
        }
        x.humeur = id === planche ? "peur" : e === "planche" ? "fourire" : id === capitaine ? "victoire" : "content";
        x.danse = calme ? 0 : id === planche ? 0 : e === "planche" ? 0.7 : 0.8;
        if (e === "capitaine" && nouvelle) {
          const autres = marins.filter((y) => y.j.id !== planche && y.j.id !== capitaine);
          const k = autres.indexOf(x);
          const cote = k % 2 ? 1 : -1;
          x.but = id === capitaine ? [COFFRE[0], 1.12, COFFRE[2] + 0.1] : id === planche ? x.but : [cote * (2.3 + Math.floor(k / 2) * 1.3), M.ESTRADE.haut, -1.9 - (Math.floor(k / 2) % 2) * 0.5];
          [x.x, x.y, x.z] = x.but;
          x.parti = id === planche;
          if (id === capitaine) pluie(0, 3.4, 0.6, 34, 1.1);
        }
      }
      if (!x.j.enLigne) x.humeur = "dort";
    }
    if (nouvelle && e === "lumiere" && q) {
      if (q.issue === "bagarre") pluie(0, 1.4, 1, 40);
      else if (q.issue !== "vol") for (const x of marins) if ((j.gains?.[x.j.id] ?? 0) > 0) pluie(x.x, x.y + 2, x.z + 0.4, 5, 0.5);
      if (libre) pluie(0, 1.8, 1, 16, 0.8);
    }
  }

  function avancer(dt: number, pause: boolean) {
    t += dt;
    if (!j) return;
    if (!pause) depuis += dt;
    const e = j.etape;
    const q = j.resultat;
    const vers = (a: number, b: number, v: number) => (calme ? b : doux(a, b, dt, v));
    nuit = vers(nuit, e === "nuit" ? 1 : 0, e === "nuit" ? 7 : 16);
    voileF = vers(voileF, e === "lumiere" && depuis < 1.5 && q?.voleurs.length ? 1 : 0, 9);
    plein = vers(plein, (e === "lumiere" && depuis > 0.5) || e === "planche" ? 0 : 1, 5);
    ara.u = Math.min(1, ara.u + dt * 1.2);
    if (e === "capitaine") coiffe = Math.min(1, coiffe + dt * 1.2);
    marins.forEach((x, i) => {
      if (x.saut && (x.saut.t += dt) > x.saut.d) x.saut = null;
      const louche = j!.paroles?.[i]?.louche;
      // Le tic : une demi-seconde après avoir commencé à parler ; puis de temps en temps, pendant qu'on cherche.
      if (e === "parole" || e === "doute") {
        const actif = e === "parole" ? j!.orateur === i && depuisVoix > 0.38 : (t + i * 1.37) % 3.4 < 1.15;
        const avant = x.image;
        x.image = e === "parole" ? (louche && actif ? "tic" : "gros") : louche && actif ? "tic" : undefined;
        x.humeur = !x.j.enLigne ? "dort" : louche && actif ? ticDe(x.j.figurine).visage : calmeDe(x.j.id);
        if (x.image === "tic" && avant !== "tic") sauter(x, 0.16, 0.22);
        x.tremble = !!louche && actif && x.humeur === "peur";
      }
      if (e === "planche" && j!.fin?.planche === x.j.id) {
        // Il recule sur la planche, regarde en bas, et saute.
        if (x.chute) {
          x.chute.t += dt;
          x.y = x.chute.y + 4.2 * x.chute.t - 7 * x.chute.t ** 2;
          x.z -= dt * 1.4;
          if (x.y < MER + 0.5 && !plouf) {
            plouf = x.parti = true;
            if (!calme) for (let k = 0; k < 46; k++) pieces.lancer({ x: x.x, y: MER + 1.2, z: x.z, vx: (Math.random() - 0.5) * 6, vy: 6 + Math.random() * 8, vz: (Math.random() - 0.5) * 3, a: 0, b: 0, va: 3, vb: 2, e: 0.16 + Math.random() * 0.22, c: k % 3 ? [0.55, 0.8, 1] : [0.95, 1, 1], vie: 1.8 });
          }
        } else {
          x.z = Math.max(M.PLANCHE.z - 4.9, M.PLANCHE.z - 0.3 - depuis * 2.3);
          if (depuis > 2.7) {
            x.chute = { t: 0, y: x.y };
            x.humeur = "crie";
          }
        }
        return;
      }
      if (calme) [x.x, x.y, x.z] = x.but;
      const k = calme ? 1 : 1 - Math.exp(-dt * x.vite);
      x.x += (x.but[0] - x.x) * k;
      x.y += (x.but[1] - x.y) * k;
      x.z += (x.but[2] - x.z) * k;
    });
    depuisVoix += dt;
    if (j.orateur !== voix) {
      voix = j.orateur;
      depuisVoix = 0;
    }
  }
  let voix = -1;
  let depuisVoix = 0;

  /** Où regarde la caméra, et à quelle vitesse elle y va. */
  function camera(): Partial<Vue> & { vite: number } {
    const n = marins.length;
    const demi = Math.max(5.9, Math.max(...(j?.etape === "lumiere" ? marins.map((x) => Math.abs(x.but[0])) : [...chez.values()].map((p) => Math.abs(p[0])))) + 1.15);
    const large = { cible: [0, Math.max(1.85, demi * 0.5625 - 1.55), 0] as P3, pente: 0.09, lacet: 0, demiL: demi, demiH: 3.3, vite: 4 };
    if (!j) return { ...large, vite: 30 };
    switch (j.etape) {
      case "parole": {
        const x = marins[Math.max(0, j.orateur)];
        return x ? { cible: [x.x, x.y + 1.75, x.z], pente: 0.03, lacet: 0, demiL: 4, demiH: 2.25, vite: 8 } : large;
      }
      case "rappel": {
        const x = de(j.rappel?.id);
        return x ? { cible: [x.x, x.y + 1.5, x.z], pente: 0.03, lacet: 0, demiL: 3.1, demiH: 1.75, vite: 40 } : large;
      }
      case "lumiere":
        return depuis < 1.6 && j.resultat?.voleurs.length ? { cible: [0, 1.75, 0.3], pente: 0.06, lacet: 0, demiL: 4.6, demiH: 2.6, vite: depuis < 0.1 ? 60 : 3 } : large;
      case "planche":
        return { cible: [M.PLANCHE.x, 1.5, -6], pente: 0.05, lacet: 0, demiL: 5.4, demiH: 3, vite: depuis < 0.1 ? 60 : 3 };
      case "capitaine":
        return { cible: [0, 2.3, 0], pente: 0.05, lacet: 0, demiL: Math.max(4.6, 2.4 + Math.ceil((n - 2) / 2) * 1.3), demiH: 2.6, vite: depuis < 0.1 ? 60 : 1.6 };
      default:
        return { ...large, vite: j.etape === "nuit" ? 2 : 4 };
    }
  }

  function dessiner(o: Objet[], f: PoseFigurine[], p: PanneauPose[]) {
    if (!j) return;
    o.push(...loin.objets(calme ? 0 : t), { maille: m.pontImage, sansOmbre: true }, ...fixe);
    p.push(...loin.panneaux());
    const T = suite(translation(...COFFRE), echelle(GRAND));
    if (j.etape !== "planche") {
      o.push({ maille: m.coffre, M: T });
      if (plein > 0.05) o.push({ maille: m.dedans, M: suite(T, translation(0, 0.35 + plein * 0.45, 0), echelle(1, 0.4 + plein * 0.9, 1)) });
      o.push({ maille: m.couvercle, M: suite(T, translation(0, 0.86, -0.62), tourX(-1.9)) });
    }
    if (voileF > 0.03) p.push({ p: voile, M: suite(translation(0, 2, -0.1), echelle(17, 10, 1)), lueur: 1, opacite: voileF });
    const q = j.resultat;
    const libre = j.etape === "lumiere" && q?.issue === "vol" ? q.voleurs.find((x) => !q.pris.includes(x)) : null;
    marins.forEach((x, i) => {
      if (x.parti) return;
      const dansLeRang = j!.etape !== "planche" && j!.etape !== "capitaine";
      const pile = dansLeRang ? tasDe(j!.bourses[x.j.id] ?? 0) : null;
      const maison = j!.etape === "lumiere" ? x.but : chez.get(x.j.id)!;
      if (pile && j!.etape !== "rappel" && !(j!.etape === "lumiere" && q?.voleurs.includes(x.j.id))) o.push({ maille: pile, M: suite(translation(maison[0] + 0.62, maison[1], maison[2] + 0.5), echelle(0.8)) });
      const secoue = x.tremble && !calme ? Math.sin(t * 46 + i) * 0.035 : 0;
      const rythme = x.danse ? Math.abs(Math.sin(t * 5.4 + i)) * 0.17 * x.danse : 0;
      const y = x.y + hautDuSaut(x) + rythme;
      const pose = {
        x: x.x + secoue, y, z: x.z, lacet: -x.x * 0.022 + (calme ? 0 : Math.sin(t * 0.7 + i * 2) * 0.06), roulis: x.chute ? x.chute.t * 2.6 : (x.tremble ? Math.sin(t * 13 + i * 3) * 0.12 : 0) + (x.danse ? Math.sin(t * 2.7 + i) * 0.05 : 0),
        ecrase: x.saut ? 0.05 : calme ? 0 : Math.sin(t * 2.1 + i) * 0.01, tangage: j!.etape === "lumiere" && q?.voleurs.includes(x.j.id) && x.j.id !== libre ? 0.2 : 0,
        humeur: { nom: x.humeur, t: t * 1000, qui: x.j.id, parle: j!.etape === "parole" && j!.orateur === i },
        // Lu par plat.ts seulement : la grande image de ce visage.
        image: x.image,
      };
      f.push(...r.troupe.poser(x.j.figurine, pose));
      if (x.j.id === libre) o.push({ maille: m.sac, M: suite(translation(x.x + 0.75, y + 0.2, x.z + 0.35), echelle(1.15)) });
      if (j!.etape === "capitaine" && j!.fin?.capitaine === x.j.id) {
        const [a, b, c] = surTete(x);
        o.push({ maille: m.chapeau, M: suite(translation(a, b + rythme - 0.1 + (1 - Math.min(1, coiffe / 0.7)) ** 2 * 4, c + 0.05), echelle(1.12)) });
      }
    });
    // Le perroquet : sur le bastingage, en vol, ou sur la tête de quelqu'un.
    const x = de(ara.qui);
    const but = x ? surTete(x) : PERCHOIR;
    const u = ara.u * ara.u * (3 - 2 * ara.u);
    const vole = ara.u < 1;
    const pa = ara.de.map((a, i) => (vole ? a + (but[i] - a) * u : but[i])) as P3;
    if (vole) pa[1] += Math.sin(u * Math.PI) * 1.6;
    const MA = suite(translation(...pa), echelle(1.35 + (vole || calme ? 0 : Math.abs(Math.sin(t * 2.2)) * 0.05)));
    if (j.particularite === "perroquet") {
      o.push({ maille: vole ? m.vol : m.perroquet, M: MA });
      const bat = vole ? Math.sin(t * 26) * 0.9 : 0;
      for (const c of [1, -1]) o.push({ maille: m.aile, M: suite(MA, translation(c * 0.16, 0.4, -0.02), c < 0 ? tourY(Math.PI) : tourY(0), tourZ(vole ? bat + 0.2 : -1.25), echelle(vole ? 1.25 : 0.9)) });
    }
  }
  /** La nuit noire, puis la lumière d'un coup. */
  function ambiance(): Ambiance {
    const k = 1 - nuit * (1 - NOIR);
    const f = (c: P3) => c.map((x) => x * k) as P3;
    return { ...LUNE, cSoleil: f(LUNE.cSoleil), ciel: f(LUNE.ciel), sol: f(LUNE.sol), brume: f(LUNE.brume), haut: f(LUNE.haut), bas: f(LUNE.bas) };
  }
  // Les voleurs sont derrière le coffre : leur nom s'écrit dessus.
  const auCoffre = (x: Marin) => j?.etape === "lumiere" && !!j.resultat?.voleurs.includes(x.j.id);
  return {
    montrer, avancer, camera, dessiner, ambiance,
    nuit: () => nuit,
    /** Le pied et le dessus de la tête de chacun, dans la scène. */
    reperes: () => marins.map((x) => ({ id: x.j.id, pied: (auCoffre(x) ? [x.x, 0.62, COFFRE[2] + 0.8] : [x.x, x.y + 0.02, x.z + 0.75]) as P3, haut: [x.x, x.y + hauteur + 0.1, x.z] as P3, visible: !x.parti && !x.chute && j?.etape !== "rappel" })),
  };
}
export type Bateau = ReturnType<typeof creerBateau>;

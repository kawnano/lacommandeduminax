/** Les images propres à la soirée, tirées de ses propres volumes : les affiches des quatre épreuves nouvelles, et les têtes de la photo. Lancé par fabriquer.mjs. */
import { creerRendu3D } from "@/components/jeux/figurines3d";
import { adresseVisage, preparerVisage } from "@/components/figurines/visage-jeu";
import { echelle, suite, tourY, tourZ, translation } from "@/components/jeux/plein-jour/matrices";
import { creerPleinJour, type Ambiance, type Objet, type PanneauPose, type Vue } from "@/components/jeux/plein-jour/moteur";
import type { PoseFigurine } from "@/components/jeux/plein-jour/figurines";
import { ecrire } from "@/components/jeux/plein-jour/panneaux";
import { creerTroupe } from "@/components/jeux/plein-jour/troupe";
import { Maille, type P3 } from "@/components/jeux/ville3d/briques";
import { PROPORTIONS, type IdAnimable } from "@/lib/figurines-animees";
import { IDS } from "@/lib/poids-lourd/regles";
import { POSES } from "./commun";
import * as M from "./modeles";

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const TITRE = "400 $ 'Bowlby One', sans-serif";

/** Certaines têtes sont plus larges, ou plus petites, que les autres. */
const CADRES: Record<string, number> = { gorille: 0.74, nain: 0.76, durag: 1.14, gobelin: 1.16, parrain: 1.12, randonneur: 1.08 };
/** Une tête par figurine et par pose, sur fond transparent. */
async function tetes(cote: number) {
  const toile = document.createElement("canvas");
  const r = creerRendu3D(toile)!;
  const petite = Object.assign(document.createElement("canvas"), { width: cote, height: cote });
  const g = petite.getContext("2d")!;
  const sortie: Record<string, string> = {};
  for (const id of IDS) {
    const m = await r.charger(adresseVisage(id), undefined, preparerVisage(id, true));
    const p = PROPORTIONS[id as IdAnimable];
    for (const [k, { id: humeur }] of POSES.entries()) {
      const haut = (Math.min(m.haut, 1.12) - p.cou) * p.tete;
      const demi = Math.max(0.86, haut * 0.56) * 1.02 * (CADRES[id] ?? 1);
      r.effacer(cote * 2, cote * 2, { x: 0, y: (p.cou - m.bas) * p.corps + haut / 2 - 0.04 + (id === "gorille" || id === "nain" ? 0.1 : 0), hx: demi, hy: demi });
      // Deux temps : l'humeur s'installe, puis on la regarde posée.
      const pose = { modele: m, proportions: p, x: 0, y: 0, angle: -0.12, jA: 0, jB: 0, ecrase: 0, penche: 0, regard: 0, taille: 1, flash: 0 };
      r.dessiner({ ...pose, humeur: { nom: humeur, t: k * 9000 + 1000, qui: humeur } });
      r.effacer(cote * 2, cote * 2, { x: 0, y: (p.cou - m.bas) * p.corps + haut / 2 - 0.04 + (id === "gorille" || id === "nain" ? 0.1 : 0), hx: demi, hy: demi });
      r.dessiner({ ...pose, humeur: { nom: humeur, t: k * 9000 + 1900, qui: humeur } });
      g.clearRect(0, 0, cote, cote);
      g.imageSmoothingQuality = "high";
      g.drawImage(toile, 0, 0, cote, cote);
      sortie[`${id}-${humeur}`] = petite.toDataURL("image/webp", 0.86);
    }
  }
  return sortie;
}

type Tableau = { nom: string; vue: Partial<Vue>; ambiance: Partial<Ambiance>; objets: Objet[]; figurines: () => PoseFigurine[]; panneaux: PanneauPose[] };
async function affiches(l: number, h: number) {
  const toile = document.createElement("canvas");
  document.body.append(toile);
  const r = creerPleinJour(toile, { forcer: true })!;
  r.taille(l * 2, h * 2, 1);
  const troupe = creerTroupe(r, 2.3, new AbortController().signal);
  const acteurs = ["fee", "controleur", "gobelin", "parrain", "chat", "coureur", "ours", "randonneur", "gorille", "nain", "durag"];
  acteurs.forEach(troupe.charger);
  await document.fonts.load("400 40px 'Bowlby One'");
  for (let i = 0; i < 100 && acteurs.some((a) => !troupe.poser(a, {}).length); i++) await attendre(200);
  const BASE: Ambiance = { soleil: [-0.45, 0.8, 0.8], cSoleil: [1.75, 1.55, 1.25], ciel: [0.36, 0.4, 0.58], sol: [0.34, 0.3, 0.36], brume: [0.03, 0.07, 0.3], densite: 0.002, haut: [0.02, 0.05, 0.24], bas: [0.05, 0.11, 0.42], montee: 1 };
  const rayons = (a: string, b: string, y = 2) => {
    const m = new Maille();
    m.peindre(a, { brille: 0.1 }).boite(0, y, -4.8, 22, 22, 0.1, 0, "");
    for (let i = 0; i < 28; i++) {
      const [a0, a1] = [(i / 28) * 6.2832, ((i + 1) / 28) * 6.2832];
      m.peindre(i % 2 ? a : b, { brille: 0.1 }).nappe((u, v) => [Math.cos(a0 + (a1 - a0) * u) * v * 22, y + Math.sin(a0 + (a1 - a0) * u) * v * 22, i % 2 ? -4.6 : -4.2], 1, 4);
    }
    return r.mailler(m);
  };
  const sol = (c: string) => r.mailler(new Maille().peindre(c, { brille: 0.5 }).tour(0, -0.4, 0, [[14, 0], [14, 0.4], [0, 0.4]], 48));
  const f = (id: string, o: Partial<PoseFigurine>) => troupe.poser(id, o);
  const lettre = (t: string, c: string) => {
    const p = r.panneau(256, 256);
    ecrire(p.g, t, { x: 0, y: 8, l: 256, h: 256, police: TITRE, max: 210, couleur: c });
    p.maj();
    return p;
  };
  const TUILES = [["A", "#d8372a", -1.35, 4.55, 0.1], ["B", "#2f6be0", 1.35, 4.3, -0.12], ["C", "#e09a12", -1.45, 2.3, -0.08], ["D", "#1c8150", 1.45, 2.05, 0.1]] as const;
  const coffre = { corps: r.mailler(M.coffreCorps()), porte: r.mailler(M.coffrePorte()), butin: r.mailler(M.butin()) };
  const T = translation(0.1, 2.2, -1.5);
  const tableaux: Tableau[] = [
    {
      nom: "quiz",
      vue: { cible: [0, 2.75, 0], demiL: 2.7, demiH: 3.6, pente: 0.02 }, ambiance: {},
      objets: [{ maille: rayons("#1c3a9c", "#2f58d0", 2.6) }, { maille: sol("#f2d9a4") }, { maille: r.mailler(M.pupitre()), M: translation(0, 0, 0.6) }, ...TUILES.map(([, c, x, y, a]) => ({ maille: r.mailler(new Maille().peindre(c, { brille: 0.7 }).boite(0, 0, 0, 1.02, 0.92, 0.3, 0.2, "")), M: suite(translation(x, y, -1.9), tourZ(a)) }))],
      panneaux: TUILES.map(([t, , x, y, a]) => ({ p: lettre(t, "#fff"), M: suite(translation(x, y, -1.58), tourZ(a), echelle(1.45)), lueur: 0.5 })),
      figurines: () => f("fee", { x: 0, y: 0.5, z: 0.6, taille: 1.32, lacet: 0.1, humeur: { nom: "malicieux", t: 3000 } }),
    },
    {
      nom: "controle",
      vue: { cible: [0, 1.95, 0], demiL: 2.15, demiH: 2.86, pente: 0.2 }, ambiance: { cSoleil: [1.7, 1.15, 0.9], ciel: [0.4, 0.34, 0.42] },
      objets: [{ maille: r.mailler(M.quai(5)), M: translation(0, 0, -0.6) }],
      panneaux: [],
      figurines: () => [...f("controleur", { x: 0.35, y: 0, z: -1.2, taille: 1.95, lacet: -0.14, humeur: { nom: "suspicieux", t: 3000 } }), ...f("coureur", { x: -1.2, y: 0, z: 1.3, taille: 0.78, lacet: 0.75, jA: 0.6, jB: -0.6, roulis: 0.08, humeur: { nom: "peur", t: 3000 } }), ...f("ours", { x: 1.3, y: 0, z: 1.5, taille: 0.74, lacet: -0.2, humeur: { nom: "siffle", t: 3000 } })],
    },
    {
      nom: "qui",
      vue: { cible: [0, 2.05, 0], demiL: 2.3, demiH: 3.06, pente: 0.24 }, ambiance: { cSoleil: [1.5, 1.3, 0.95] },
      objets: [{ maille: rayons("#f0a90e", "#ffc93c", 1.4) }, { maille: sol("#f7c948") }],
      panneaux: [],
      figurines: () => [
        ...f("coureur", { x: -0.08, y: 0, z: 1.35, taille: 1.02, lacet: 0.05, humeur: { nom: "choque", t: 5200 } }),
        ...([["durag", -1.62, -0.4, 0.7, "suspicieux"], ["parrain", 1.66, -0.4, -0.75, "suspicieux"], ["ours", -0.95, -2.7, 0.3, "sceptique"], ["chat", 0.95, -2.7, -0.3, "malicieux"]] as const).flatMap(([id, x, z, lacet, nom]) => f(id, { x, y: 0, z, lacet, humeur: { nom, t: 3000 } })),
      ],
    },
    {
      nom: "coffre",
      vue: { cible: [0.05, 1.85, 0], demiL: 2.2, demiH: 2.93, pente: 0.06 }, ambiance: { cSoleil: [1.55, 1.32, 0.98], ciel: [0.28, 0.44, 0.5] },
      objets: [{ maille: rayons("#0f4f56", "#17707a", 2) }, { maille: sol("#1b8f8b") }, { maille: coffre.corps, M: T }, { maille: coffre.butin, M: suite(T, translation(0, 0.72, 0.25), echelle(1.25, 1.75, 1)) }, { maille: coffre.porte, M: suite(T, translation(-1.39, 0, 0.9), tourY(-1.75)) }],
      panneaux: [],
      figurines: () => [...f("parrain", { x: 0.98, y: 0, z: 1.15, taille: 0.88, lacet: -0.35, humeur: { nom: "malicieux", t: 3000 } }), ...f("durag", { x: -1.02, y: 0, z: 1.3, taille: 0.82, lacet: 0.4, humeur: { nom: "choque", t: 3000 } })],
    },
  ];
  const c = Object.assign(document.createElement("canvas"), { width: l, height: h });
  const g = c.getContext("2d")!;
  const sortie: Record<string, string> = {};
  const vue: Vue = { cible: [0, 2, 0], lacet: 0, pente: 0.05, demiL: 2.7, demiH: 3.6, fov: 0.4, marges: [0, 0, 0, 0] };
  for (const t of tableaux) {
    for (const quand of [0, 1]) r.rendre({ vue: { ...vue, ...t.vue }, ambiance: { ...BASE, ...t.ambiance }, objets: t.objets, figurines: t.figurines().map((p) => ({ ...p, humeur: p.humeur && { ...p.humeur, t: p.humeur.t + quand * 1500 } })), panneaux: t.panneaux, pieces: [], ombre: { centre: [0, 1, 0] as P3, rayon: 6 }, t: 0 });
    g.imageSmoothingQuality = "high";
    g.drawImage(toile, 0, 0, l, h);
    sortie[t.nom] = c.toDataURL("image/webp", 0.86);
  }
  return sortie;
}
Object.assign(window, { fabriquer: { tetes, affiches } });

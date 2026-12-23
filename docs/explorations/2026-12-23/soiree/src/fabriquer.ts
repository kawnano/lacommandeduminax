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
import { COULEURS_JOUEURS } from "@/lib/joueurs";
import * as M from "./modeles";
import * as B from "./magot/modeles";
import { ciel, LUNE, navire } from "./magot/scene";
import { ticDe } from "./magot/regles";
import { HUMEURS_PLAT } from "./humeurs";
import { HAUTEUR, LUMIERE, JOUR_QUAI, CONTROLEUR, PENTE_QUAI, hautSignal, vueQuai } from "./plateau";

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

// --- Les images du plateau sans carte graphique (plat.ts) ---
type Decoupe = { nom: string; c: HTMLCanvasElement; ax: number; ay: number; ppu: number };
/** `quoi` : une figurine, "objets", "fond" ou "quais". Rend une planche par nom, et où se trouve chaque image dedans. */
async function plat(quoi: string) {
  const toile = document.createElement("canvas");
  const r = creerPleinJour(toile, { forcer: true })!;
  const troupe = creerTroupe(r, HAUTEUR, new AbortController().signal);
  const NET = 2;
  const vide = { panneaux: [], pieces: [], t: 0, ombre: { centre: [0, 1.5, 0] as P3, rayon: 6 } };
  const fond = (k: number) => ({ haut: [k, k, k] as P3, bas: [k, k, k] as P3, brume: [k, k, k] as P3, densite: 0 });
  /** Le même dessin sur du noir puis sur du blanc : la différence donne la transparence. Rendu deux fois plus grand, puis réduit et rogné. */
  function detourer(nom: string, l: number, h: number, ppu: number, vue: Partial<Vue>, ambiance: Ambiance, objets: Objet[], figurines: (quand: number) => PoseFigurine[] = () => [], pied: P3 = [0, 0, 0]): Decoupe {
    const [w, k] = [Math.round(l * ppu), Math.round(h * ppu)];
    r.taille(w * NET, k * NET, 1);
    const v: Vue = { cible: [0, 0, 0], lacet: 0, pente: 0.055, demiL: l / 2, demiH: h / 2, fov: 0.05, marges: [0, 0, 0, 0], ...vue };
    const lire = (f: number) => {
      r.rendre({ ...vide, vue: v, ambiance: { ...ambiance, ...fond(f) }, objets, figurines: figurines(2600) });
      const c = Object.assign(document.createElement("canvas"), { width: w * NET, height: k * NET });
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(toile, 0, 0);
      return { c, g, d: g.getImageData(0, 0, c.width, c.height) };
    };
    // L'humeur s'installe d'abord.
    if (figurines(0).length) r.rendre({ ...vide, vue: v, ambiance, objets, figurines: figurines(1000) });
    const noir = lire(0);
    const blanc = lire(90);
    const [a, b] = [noir.d.data, blanc.d.data];
    for (let i = 0; i < a.length; i += 4) {
      const t = Math.max(0, Math.min(255, 255 - (b[i] - a[i] + b[i + 1] - a[i + 1] + b[i + 2] - a[i + 2]) / 3));
      for (let q = 0; q < 3; q++) a[i + q] = t > 2 ? Math.min(255, (a[i + q] * 255) / t) : 0;
      a[i + 3] = t > 4 ? t : 0;
    }
    noir.g.putImageData(noir.d, 0, 0);
    const p = Object.assign(document.createElement("canvas"), { width: w, height: k });
    const g = p.getContext("2d", { willReadFrequently: true })!;
    g.imageSmoothingQuality = "high";
    g.drawImage(noir.c, 0, 0, w, k);
    // Les nuages du ciel du moteur, au-dessus du sol.
    if (nom === "sol") g.clearRect(0, 0, w, k * 0.4);
    const d = g.getImageData(0, 0, w, k).data;
    let [x0, y0, x1, y1] = [w, k, 0, 0];
    for (let y = 0; y < k; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 6) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
    const c = Object.assign(document.createElement("canvas"), { width: x1 - x0, height: y1 - y0 });
    c.getContext("2d")!.drawImage(p, -x0, -y0);
    const o = r.projeter(pied);
    return { nom, c, ax: o.x / NET - x0, ay: o.y / NET - y0, ppu };
  }
  /** Tout ranger sur une planche, par étagères. */
  function ranger(nom: string, l: Decoupe[], large: number, qualite = 0.84) {
    const tri = [...l].sort((a, b) => b.c.height - a.c.height);
    const places = new Map<Decoupe, [number, number]>();
    let [x, y, h] = [0, 0, 0];
    for (const d of tri) {
      if (x + d.c.width > large) [x, y, h] = [0, y + h + 2, 0];
      places.set(d, [x, y]);
      x += d.c.width + 2;
      h = Math.max(h, d.c.height);
    }
    const c = Object.assign(document.createElement("canvas"), { width: large, height: y + h });
    const g = c.getContext("2d")!;
    const index: Record<string, (string | number)[]> = {};
    for (const [d, [px, py]] of places) {
      g.drawImage(d.c, px, py);
      index[d.nom] = [nom, px, py, d.c.width, d.c.height, ...[d.ax, d.ay, d.ppu].map((q) => Math.round(q * 10) / 10)];
    }
    return { images: { [nom]: c.toDataURL("image/webp", qualite) }, index };
  }
  const envoyer = (m: Maille, T?: Objet["M"]): Objet => ({ maille: r.mailler(m), M: T });

  if (quoi === "fond") {
    const vue = { cible: [-0.42, 4.32, 0] as P3, fov: 0.36 };
    const [l, h] = [23.5, 13.4];
    // L'écran géant se cale à sa profondeur, le sol à la sienne : deux images.
    const loin = [M.rayons(), M.ecranGeant(), M.rampe(), M.ampoules(0, true), M.ampoules(1, false), M.ampoules(2, true)].map((m) => envoyer(m));
    const mesure = (d: Decoupe, z: number) => {
      d.ppu = (r.projeter([5, 0, z]).x - r.projeter([-5, 0, z]).x) / 10 / NET;
      return d;
    };
    const a = ranger("fond", [mesure(detourer("fond", l, h, 78, vue, LUMIERE, loin, undefined, [0, 0, M.ECRAN.z]), M.ECRAN.z)], 2400, 0.82);
    const b = ranger("sol", [mesure(detourer("sol", l, h, 78, vue, LUMIERE, [envoyer(M.sol())]), 0)], 2400, 0.82);
    return { images: { ...a.images, ...b.images }, index: { ...a.index, ...b.index } };
  }
  if (quoi === "quais") {
    const images: Record<string, string> = {};
    const index: Record<string, (string | number)[]> = {};
    for (let n = 2; n <= 12; n++) {
      const demi = (n * M.PISTE.large) / 2;
      const { cible, pente, demiH, demiL: large } = vueQuai(n);
      const demiL = Math.max(large, (demiH * 16) / 9);
      const vue = { cible, pente, fov: 0.36 };
      const d = detourer(`quai-${n}`, demiL * 2, (demiL * 18) / 16, 1440 / (demiL * 2), vue, JOUR_QUAI, [envoyer(M.quai(n)), envoyer(M.ligneDepart(n)), envoyer(M.signal(), translation(-0.2, hautSignal(n), -demi - 0.7)), envoyer(M.guerite(), translation(CONTROLEUR.x, 0, CONTROLEUR.z))]);
      d.ppu = (r.projeter([5, 0, 0]).x - r.projeter([-5, 0, 0]).x) / 10 / NET;
      const p = ranger(`quai-${n}`, [d], d.c.width, 0.78);
      Object.assign(images, p.images);
      Object.assign(index, p.index);
    }
    return { images, index };
  }
  if (quoi === "objets") {
    const de = (nom: string, m: Maille, l: number, h: number, y = 0, ppu = 108, T?: Objet["M"]) => detourer(nom, l, h, ppu, { cible: [0, y, 0] }, LUMIERE, [envoyer(m, T)]);
    const { l, h } = M.COFFRE;
    const liste = [
      de("pupitre", M.pupitre(), 2.6, 1, 0.3), de("plaque", M.plaque(), 1.4, 1), de("couronne", M.couronne(), 1.5, 1.2, 0.35), de("tomate", M.tomate(), 0.8, 0.8), de("flaque", M.flaque(), 1.3, 1.4), de("fleur", M.fleur(), 0.9, 1.2, -0.1),
      de("tablette", M.tablette(), l * 2 + 1.4, 9, 2.2, 80), de("corps", M.coffreCorps(), l * 2 + 0.4, h * 2 + 0.8), de("butin", M.butin(), 3, 2, -0.6), de("porte-fermee", M.coffrePorte(), 7.6, h * 2 + 0.4), de("porte-ouverte", M.coffrePorte(), 7.6, h * 2 + 0.4, 0, 108, tourY(-1.95)),
      ...COULEURS_JOUEURS.flatMap((c) => [de(`colonne-${c}`, M.colonne(c), 1.7, 5.6, -2.6, 84), de(`anneau-${c}`, M.anneau(c, false), 2.1, 0.6), de(`anneauAllume-${c}`, M.anneau(c, true), 2.1, 0.6)]),
    ];
    return ranger("objets", liste, 1800, 0.86);
  }
  if (quoi === "bateau") {
    const moteur = { forme: (_: string, faire: () => Maille) => r.mailler(faire()), panneau: r.panneau };
    // Le ciel, la lune et la mer, d'un seul tenant.
    const [l, h] = [1800, 1260];
    r.taille(l, h, 1);
    const loin = ciel(moteur);
    r.rendre({ ...vide, vue: { cible: [2, 2, 0], lacet: 0, pente: 0.07, demiL: 20, demiH: 14, fov: 0.36, marges: [0, 0, 0, 0] }, ambiance: LUNE, objets: loin.objets(0), figurines: [], panneaux: loin.panneaux() });
    const c = Object.assign(document.createElement("canvas"), { width: l, height: h });
    c.getContext("2d")!.drawImage(toile, 0, 0);
    const o = r.projeter([0, 0, -112]);
    const a = ranger("ciel", [{ nom: "ciel", c, ax: o.x, ay: o.y, ppu: (r.projeter([5, 0, -112]).x - r.projeter([-5, 0, -112]).x) / 10 }], l, 0.8);
    const vue = { cible: [0, 2, 0] as P3, pente: 0.07, fov: 0.36 };
    const mesure = (d: Decoupe, z: number) => {
      d.ppu = (r.projeter([5, 0, z]).x - r.projeter([-5, 0, z]).x) / 10 / NET;
      return d;
    };
    const reste = navire(moteur).slice(3);
    const p1 = ranger("plancher", [mesure(detourer("plancher", 24, 14, 78, vue, LUNE, [envoyer(B.plancher()), envoyer(B.coque())]), 0)], 2400, 0.8);
    const p2 = ranger("pont", [mesure(detourer("pont", 24, 14, 78, vue, LUNE, [envoyer(B.bastingage()), ...reste], undefined, [0, 0, -5]), -5)], 2400, 0.82);
    const de = (nom: string, m: Maille, l: number, h: number, y = 0, ppu = 108, T?: Objet["M"]) => detourer(nom, l, h, ppu, { cible: [0, y, 0], pente: 0.07 }, LUNE, [envoyer(m, T)]);
    const ailes = (z: number): Objet[] => [1, -1].map((c) => envoyer(B.aile(), suite(translation(c * 0.16, 0.4, -0.02), tourY(c < 0 ? Math.PI : 0), tourZ(z), echelle(z > 0 ? 1.25 : 0.9))));
    const oiseau = (nom: string, z: number) => detourer(nom, 1.6, 1.6, 150, { cible: [0, 0.45, 0], pente: 0.07 }, LUNE, [envoyer(B.perroquet()), ...ailes(z)]);
    const objets = ranger("bateau", [
      de("magot-coffre", B.coffre(), 2.4, 1.6, 0.4, 150), de("magot-couvercle", B.couvercle(), 2.4, 2.6, 0.4, 150, new Float32Array([1, 0, 0, 0, 0, Math.cos(1.9), -Math.sin(1.9), 0, 0, Math.sin(1.9), Math.cos(1.9), 0, 0, 0, 0, 1])), de("magot-dedans", B.dansLeCoffre(), 2.2, 1, 0.1, 150),
      oiseau("perroquet", -1.25), oiseau("perroquet-vol", 0.5), de("chapeau", B.chapeau(), 2.8, 2.2, 0.5, 130), de("sac", B.sac(), 1.4, 1.4, 0.4), ...[4, 9, 18, 34, 60, 95, 150].map((n) => de(`tas-${n}`, B.tas(n), 2.6, 1.4, 0.4)),
    ], 1300, 0.86);
    return { images: { ...a.images, ...p1.images, ...p2.images, ...objets.images }, index: { ...a.index, ...p1.index, ...p2.index, ...objets.index } };
  }
  // Une figurine : de face pour le plateau et la photo, de profil et vue d'un peu haut pour le quai.
  troupe.charger(quoi);
  for (let i = 0; i < 150 && !troupe.poser(quoi, {}).length; i++) await attendre(200);
  const PPU = 92;
  const face = (nom: string, humeur: string, o: Partial<PoseFigurine> = {}, vue: Partial<Vue> = {}, ambiance = LUMIERE, k = 1) => {
    const d = detourer(`${quoi}-${nom}`, 3.7, 3.6, PPU * k, { cible: [0, 1.35, 0], ...vue }, ambiance, [], (t) => troupe.poser(quoi, { lacet: 0, ...o, humeur: { nom: humeur as never, t, qui: nom } }));
    d.ppu *= HAUTEUR;
    return d;
  };
  const haut = { pente: PENTE_QUAI, cible: [0, 1.1, 0] as P3 };
  const jour = { ...JOUR_QUAI };
  if (quoi === "controleur") return ranger(quoi, [["dos", "siffle", 1.9, 0], ["tourne", "sceptique", 0.55, -0.1], ["face", "rage", -0.7, -0.3]].map(([nom, h, lacet, tangage]) => face(nom as string, h as string, { lacet: lacet as number, tangage: tangage as number }, haut, jour, 1.9)), 1500);
  const moods = quoi === "fee" ? ["sourire", "malicieux", "rage", "victoire", "fourire", "clin", "boude", "content"] : HUMEURS_PLAT;
  const poses = moods.map((h) => face(h, h, quoi === "fee" ? { lacet: 0.3 } : {}));
  if (quoi !== "fee")
    poses.push(
      // Le magot regarde les visages de près : l'ordinaire et le tic, presque deux fois plus grands.
      face("gros", "sourire", {}, {}, LUMIERE, 1.75),
      face("tic", ticDe(quoi).visage, {}, {}, LUMIERE, 1.75),
      face("absent", "dort", { teinte: [0.5, 0.52, 0.6] }),
      face("debout", "siffle", { lacet: 1.05 }, haut, jour, 0.75),
      face("court1", "effort", { lacet: 1.05, tangage: 0.14, jA: 0.7, jB: -0.7 }, haut, jour, 0.75),
      face("court2", "effort", { lacet: 1.05, tangage: 0.14, jA: -0.7, jB: 0.7 }, haut, jour, 0.75),
      face("pris", "choque", { lacet: 1.05, roulis: -0.12 }, haut, jour, 0.75),
      face("arrive", "victoire", { lacet: 0.2 }, haut, jour, 0.75),
    );
  return ranger(quoi, poses, 1300);
}
/** Les deux choix du magot, pour les téléphones : un tas d'or, un sac. */
async function dessins(l: number, h: number) {
  const toile = document.createElement("canvas");
  const r = creerPleinJour(toile, { forcer: true })!;
  const sortie: Record<string, string> = {};
  for (const [nom, m, demi, y] of [["partager", B.tas(60), 1.02, 0.36], ["voler", B.sac(), 0.62, 0.4]] as const) {
    r.taille(l * 2, h * 2, 1);
    const maille = r.mailler(m);
    const lire = (k: number) => {
      const c = Object.assign(document.createElement("canvas"), { width: l * 2, height: h * 2 });
      const g = c.getContext("2d", { willReadFrequently: true })!;
      r.rendre({ vue: { cible: [0, y, 0], lacet: 0.25, pente: 0.32, demiL: demi, demiH: demi * (h / l), fov: 0.2, marges: [0, 0, 0, 0] }, ambiance: { ...LUMIERE, haut: [k, k, k], bas: [k, k, k], brume: [k, k, k], densite: 0 }, objets: [{ maille }], figurines: [], panneaux: [], pieces: [], ombre: { centre: [0, 0.5, 0], rayon: 2 }, t: 0 });
      g.drawImage(toile, 0, 0);
      return { c, g, d: g.getImageData(0, 0, l * 2, h * 2) };
    };
    const [noir, blanc] = [lire(0), lire(90)];
    const [a, b] = [noir.d.data, blanc.d.data];
    for (let i = 0; i < a.length; i += 4) {
      const t = Math.max(0, Math.min(255, 255 - (b[i] - a[i] + b[i + 1] - a[i + 1] + b[i + 2] - a[i + 2]) / 3));
      for (let q = 0; q < 3; q++) a[i + q] = t > 2 ? Math.min(255, (a[i + q] * 255) / t) : 0;
      a[i + 3] = t > 4 ? t : 0;
    }
    noir.g.putImageData(noir.d, 0, 0);
    const p = Object.assign(document.createElement("canvas"), { width: l, height: h });
    p.getContext("2d")!.drawImage(noir.c, 0, 0, l, h);
    sortie[nom] = p.toDataURL("image/webp", 0.88);
  }
  return sortie;
}
Object.assign(window, { fabriquer: { tetes, affiches, dessins, plat } });

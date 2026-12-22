/**
 * La cabine d'ascenseur de Dernier étage (docs/design/quiz-paliers/README.md), vue de face : l'arche en laiton, le cadran du jeu au-dessus,
 * cinq figurines dedans. Le fond est ouvert : quand la cabine monte, les étages défilent derrière elles.
 * Cette scène sait dessiner et bouger ; ce qui se passe et quand est décidé par demo.ts.
 */
import type { PoseFigurine } from "@/components/jeux/plein-jour/figurines";
import { echelle, suite, tourZ, translation } from "@/components/jeux/plein-jour/matrices";
import { creerPleinJour, type Ambiance, type Objet, type PanneauPose, type Vue } from "@/components/jeux/plein-jour/moteur";
import { ecrire } from "@/components/jeux/plein-jour/panneaux";
import { creerTroupe } from "@/components/jeux/plein-jour/troupe";
import { NB_ETAGES, SECURITE } from "@/lib/etage";
import type { NomExpression } from "@/lib/expressions";
import { LETTRES } from "../commun";
import * as M from "./modeles";

/** La lumière chaude de la cabine ; pas de ciel, on n'en voit jamais. */
const CABINE: Ambiance = {
  soleil: [-0.32, 0.5, 0.8],
  cSoleil: [1.5, 1.28, 0.98],
  ciel: [0.62, 0.54, 0.5],
  sol: [0.5, 0.36, 0.3],
  brume: [0.06, 0.005, 0.012],
  densite: 0,
  haut: [0.05, 0.005, 0.01],
  bas: [0.05, 0.005, 0.01],
  montee: 1,
};
const HAUTEUR = 3.1;

/** Où se tient chacun, et sa carrure. `large` : tous de front ; `haut` (téléphone) : trois devant, deux derrière. */
type Place = { x: number; z: number; taille: number };
const FORMATS: Record<"large" | "haut", { ouverture: M.Ouverture; places: Place[] }> = {
  large: {
    ouverture: { l: 5.7, h: 5.3, cintre: 1.5 },
    places: [
      { x: -4.35, z: -1.4, taille: 1.02 },
      { x: -2.25, z: -2.2, taille: 1.2 },
      { x: 0, z: -1.4, taille: 1.06 },
      { x: 2.3, z: -2.2, taille: 1.2 },
      { x: 4.2, z: -1.4, taille: 1.02 },
    ],
  },
  haut: {
    ouverture: { l: 4.1, h: 6.4, cintre: 1.6 },
    places: [
      { x: -2.8, z: -1, taille: 0.98 },
      { x: -1.5, z: -2.9, taille: 1.42 },
      { x: 0, z: -0.9, taille: 0.95 },
      { x: 1.5, z: -2.9, taille: 1.42 },
      { x: 2.65, z: -1, taille: 0.96 },
    ],
  },
};
export type FormatCabine = keyof typeof FORMATS;

/** Un passager : son humeur, sa lettre (levée de 0 à 1), son saut, vers où il regarde. */
export type Passager = { figurine: string; humeur: NomExpression; lettre: number; levee: number; juste: boolean; saut: number; ecrase: number; lacet: number };

/** Ce que la toile commune demande pour monter la cabine. */
export const toileCabine = { jeu: "etage", classe: "de3-toile", creer: (toile: HTMLCanvasElement, forcer: boolean) => creerScene(toile, forcer) };

/** La scène sur cette toile ; null si l'appareil ne sait pas faire (la démo reste alors à plat). */
export function creerScene(toile: HTMLCanvasElement, forcer = false) {
  const r = creerPleinJour(toile, { forcer });
  if (!r) return null;
  const construire = (o: M.Ouverture) => ({ facade: r.mailler(M.facade(o)), cabine: r.mailler(M.cabine(o)) });
  const murs = { large: construire(FORMATS.large.ouverture), haut: construire(FORMATS.haut.ouverture) };
  const maille = { etage: r.mailler(M.etage()), cadran: r.mailler(M.cadran()), aiguille: r.mailler(M.aiguille()), raquette: r.mailler(M.raquette(false)), juste: r.mailler(M.raquette(true)) };
  const cadran = r.panneau(896, 496);
  const lettres = [false, true].map((juste) => LETTRES.map((lettre) => ({ lettre, juste, p: r.panneau(256, 256) })));
  const arret = new AbortController();
  const { charger, poser } = creerTroupe(r, HAUTEUR, arret.signal);

  const S = {
    format: "haut" as FormatCabine,
    /** L'étage où est la cabine ; entre deux étages, elle monte. */
    etage: 0,
    passagers: [] as Passager[],
    t: 0,
  };
  let marges: Vue["marges"] = [0, 0, 0, 0];

  // --- Ce qui est écrit : le même cadran et les mêmes lettres que dans la partie ---
  let affiche = -1;
  function ecrireCadran(etage: number) {
    affiche = etage;
    const { g } = cadran;
    g.clearRect(0, 0, cadran.l, cadran.h);
    g.save();
    g.scale(8, 8);
    g.lineCap = "round";
    for (let i = 0; i <= NB_ETAGES; i++) {
      const a = Math.PI - (i * Math.PI) / NB_ETAGES;
      const long = (SECURITE as readonly number[]).includes(i) || i === NB_ETAGES;
      const fin = long ? 37 : 41;
      g.strokeStyle = i <= etage && etage > 0 ? "#f2d690" : "#9c7631";
      g.lineWidth = long ? 3.5 : 2;
      g.beginPath();
      g.moveTo(56 + 46 * Math.cos(a), 54 - 46 * Math.sin(a));
      g.lineTo(56 + fin * Math.cos(a), 54 - fin * Math.sin(a));
      g.stroke();
    }
    g.restore();
    ecrire(g, String(etage || "RDC"), { x: 248, y: 210, l: 400, h: 200, police: "800 $ Chiffres, sans-serif", max: 190, couleur: "#f8efdc" });
    cadran.maj();
  }
  function ecrireLettres() {
    for (const { lettre, juste, p } of lettres.flat()) {
      p.g.clearRect(0, 0, p.l, p.h);
      ecrire(p.g, lettre, { x: 0, y: 6, l: 256, h: 256, police: "400 $ Limelight, serif", max: 176, couleur: juste ? "#06210f" : "#f2d690" });
      p.maj();
    }
  }
  ecrireLettres();
  // Les polices du jeu peuvent arriver après : on réécrit alors ce qui est affiché.
  void Promise.all([document.fonts.load("400 40px Limelight"), document.fonts.load("800 40px Chiffres")]).then(
    () => {
      if (arret.signal.aborted) return;
      ecrireLettres();
      affiche = -1;
    },
    () => {},
  );

  /** La cabine entière et son cadran, dans la place laissée libre. */
  function cadrer(m: Vue["marges"], format: FormatCabine) {
    marges = m;
    S.format = format;
  }

  function dessiner() {
    const { ouverture, places } = FORMATS[S.format];
    const o: Objet[] = [
      { maille: murs[S.format].facade, sansOmbre: true },
      { maille: murs[S.format].cabine, sansOmbre: true },
    ];
    const f: PoseFigurine[] = [];
    const p: PanneauPose[] = [];
    const monte = S.etage - Math.floor(S.etage);
    for (const k of [-1, 0, 1]) o.push({ maille: maille.etage, M: translation(0, (k - monte) * M.ETAGE, 0), sansOmbre: true });

    // Le cadran, sur le linteau
    const etage = Math.round(S.etage);
    if (etage !== affiche) ecrireCadran(etage);
    const y = ouverture.h + 0.32;
    o.push({ maille: maille.cadran, M: translation(0, y, 0), sansOmbre: true });
    p.push({ p: cadran, M: suite(translation(0, y + 23 * M.CADRAN.unite, 0.115), echelle(M.CADRAN.l, (M.CADRAN.l * 62) / 112, 1)), lueur: 0.75 });
    o.push({ maille: maille.aiguille, M: suite(translation(0, y, 0.2), tourZ(Math.PI / 2 - (S.etage * Math.PI) / NB_ETAGES)), sansOmbre: true });

    S.passagers.forEach((q, i) => {
      const { x, z, taille } = places[i];
      f.push(...poser(q.figurine, { x, y: q.saut, z, taille, lacet: q.lacet, ecrase: q.ecrase, jA: q.saut * 0.5, jB: -q.saut * 0.5, humeur: { nom: q.humeur, t: S.t * 1000, qui: i } }));
      if (q.levee < 0.02) return;
      const k = Math.min(1, q.levee * 1.6);
      const T = suite(translation(x, q.saut + HAUTEUR * taille * (0.55 + 0.45 * q.levee) + 0.62 * q.levee, z - 0.25), tourZ(Math.sin(S.t * 1.6 + i * 2) * 0.05), echelle(k));
      o.push({ maille: q.juste ? maille.juste : maille.raquette, M: T });
      p.push({ p: lettres[q.juste ? 1 : 0][q.lettre].p, M: suite(T, translation(0, 0, 0.095), echelle(M.LETTRE * 1.7, M.LETTRE * 1.7, 1)), lueur: 0.75 });
    });

    const haut = y + 53 * M.CADRAN.unite;
    r!.rendre({
      vue: { cible: [0, (haut - 0.25) / 2, 0], lacet: 0, pente: 0, demiL: ouverture.l + 0.45, demiH: (haut + 0.3) / 2, fov: 0.42, marges },
      ambiance: CABINE,
      objets: o,
      figurines: f,
      panneaux: p,
      pieces: [],
      ombre: { centre: [0, 2.5, -2], rayon: 8 },
      t: 0,
    });
  }

  return {
    S,
    charger,
    cadrer,
    dessiner,
    taille: r.taille,
    perdue: r.perdue,
    detruire: () => {
      arret.abort();
      r.detruire();
    },
  };
}

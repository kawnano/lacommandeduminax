/**
 * La scène de la démo du contrat : le parrain derrière son bureau, le papier qui vient vers nous, la cible un peu plus loin le long du
 * même mur. Elle sait dessiner un instant donné (`Instant`) ; ce qui se passe et quand est décidé par demo.ts.
 */
import { adresseVisage, preparerVisage } from "@/components/figurines/visage-jeu";
import { echelle, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { ModeleFigurine, PoseFigurine } from "@/components/jeux/plein-jour/figurines";
import { creerPleinJour, type Ambiance, type Objet, type PanneauPose, type Vue } from "@/components/jeux/plein-jour/moteur";
import { arrondi, chargerImage, ecrire } from "@/components/jeux/plein-jour/panneaux";
import type { P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import { portraitFigurine } from "@/lib/figurines";
import { PROPORTIONS } from "@/lib/figurines-animees";
import * as V from "./modeles";

/** Le bureau du parrain : une pièce sombre, une lumière chaude d'en haut (les couleurs de .ct-accueil). */
const PIECE: Ambiance = {
  soleil: [-0.45, 0.85, 0.75],
  cSoleil: [1.25, 1.06, 0.78],
  ciel: [0.3, 0.32, 0.34],
  sol: [0.2, 0.18, 0.16],
  brume: [0.02, 0.026, 0.03],
  densite: 0.004,
  haut: [0.02, 0.026, 0.03],
  bas: [0.02, 0.026, 0.03],
  montee: 1,
};
const TITRE = "400 $ Bungee, sans-serif";
const TEXTE = "700 $ Geologica, sans-serif";
const ENCRE = "#2a2214";
const ROUGE = "#d5281f";
const HAUTEUR = 5.6;
/** Où arrive la cible : assez loin pour que le bureau soit sorti de l'image. */
export const X_CIBLE = 23;

const PAPIER_PX = { l: 1200, h: 1280 };

/** Ce qu'on voit à un moment de la démo. */
export type Instant = {
  vue: Omit<Vue, "marges">;
  parrain: { tangage: number; regard: number; ecrase: number; humeur: NomExpression };
  /** Le papier : son milieu, couché (1) ou face à nous (0), de combien il penche, et sa taille. */
  papier: { p: P3; couche: number; roulis: number; e: number } | null;
  /** Le tampon : sa distance au papier ; null quand il n'est pas là. */
  tampon: number | null;
  rempli: boolean;
  cible: { x: number; lacet: number; pas: number; humeur: NomExpression; parle: boolean } | null;
  /** La bulle de la cible, de 0 à 1. */
  bulle: number;
  /** L'heure (s), pour ce qui respire. */
  t: number;
};

const tourX = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};

/** La scène sur cette toile ; null si l'appareil ne sait pas faire (la démo passe alors à son dessin à plat). */
export function creerScene(toile: HTMLCanvasElement, { forcer, calme, habit }: { forcer: boolean; calme: boolean; habit: "" | "-noel" }) {
  const moteur = creerPleinJour(toile, { forcer });
  if (!moteur) return null;
  const r = moteur;
  const vent = calme ? 0 : 1;
  const maille = { piece: r.mailler(V.piece([0, X_CIBLE])), bureau: r.mailler(V.bureau()), lampe: r.mailler(V.lampe()), papier: r.mailler(V.papier()), tampon: r.mailler(V.tampon()) };
  const contrat = r.panneau(PAPIER_PX.l, PAPIER_PX.h);
  const rempli = r.panneau(760, 300);
  const bulle = r.panneau(1000, 380);
  const arret = new AbortController();
  let marges: Vue["marges"] = [0, 0, 0, 0];

  // --- Les figurines ---
  const modeles: { parrain?: ModeleFigurine; gobelin?: ModeleFigurine } = {};
  for (const id of ["parrain", "gobelin"] as const)
    r.charger(adresseVisage(id, habit), arret.signal, preparerVisage(id)).then(
      (m) => (modeles[id] = m),
      () => {}, // Sa place reste vide : la démo continue.
    );
  function poser(id: "parrain" | "gobelin", o: Partial<PoseFigurine>): PoseFigurine[] {
    const m = modeles[id];
    if (!m) return [];
    // Ses vraies proportions, sans la grosse tête des jeux : le costume et le sceptre se voient mieux.
    const p = { ...PROPORTIONS[id], tete: 1, corps: 1 };
    const taille = HAUTEUR / (Math.min(m.haut, 1.05) - m.bas);
    return [{ modele: m, proportions: p, x: 0, y: 0, z: 0, taille, ...o }];
  }

  // --- Ce qui est écrit ---
  let photo: HTMLImageElement | null = null;
  function ecrireContrat() {
    const { g, l, h } = contrat;
    g.fillStyle = "#ece2c6";
    g.fillRect(0, 0, l, h);
    // La photo agrafée, la cible cerclée de rouge.
    g.save();
    g.translate(330, 340);
    g.rotate(-0.06);
    arrondi(g, -248, -248, 500, 500, 6, "rgb(60 50 25 / .22)");
    arrondi(g, -255, -260, 500, 500, 6, "#fbf8f0");
    arrondi(g, -230, -235, 450, 450, 4, "#d9cba6");
    if (photo) g.drawImage(photo, -230, -235, 450, 450);
    g.lineWidth = 20;
    g.strokeStyle = ROUGE;
    g.beginPath();
    g.ellipse(-4, -8, 262, 246, -0.2, 0.35, 6.75);
    g.stroke();
    g.restore();
    // Le délai
    g.save();
    g.translate(900, 420);
    g.rotate(0.1);
    g.lineWidth = 12;
    g.strokeStyle = ENCRE;
    g.beginPath();
    g.arc(0, 0, 160, 0, 7);
    g.stroke();
    ecrire(g, "7", { x: -120, y: -118, l: 240, h: 150, police: TITRE, max: 150, couleur: ENCRE });
    ecrire(g, "jours", { x: -130, y: 28, l: 260, h: 74, police: TEXTE, max: 62, couleur: ENCRE });
    g.restore();
    // La mission
    const ligne = { x: 84, l: l - 150, h: 150, police: TEXTE, max: 128, couleur: ENCRE, aligne: "left" } as const;
    g.font = TEXTE.replace("$", "128px");
    g.fillStyle = "#f5d67a";
    g.fillRect(66, 854, g.measureText("« au revoir »").width + 36, 146);
    ["Fais-lui dire", "« au revoir »", "en arrivant."].forEach((q, i) => ecrire(g, q, { ...ligne, y: 700 + i * 156 }));
    contrat.maj();
  }
  function ecrireReste() {
    const e = rempli;
    e.g.clearRect(0, 0, e.l, e.h);
    arrondi(e.g, 14, 14, e.l - 28, e.h - 28, 30, "rgb(236 226 198 / .8)");
    e.g.lineWidth = 22;
    e.g.strokeStyle = ROUGE;
    e.g.stroke();
    ecrire(e.g, "Rempli", { x: 50, y: 24, l: e.l - 100, h: e.h - 40, police: TITRE, max: 170, couleur: ROUGE });
    e.maj();
    const b = bulle;
    b.g.clearRect(0, 0, b.l, b.h);
    arrondi(b.g, 10, 10, b.l - 20, 270, 84, "#fff");
    b.g.beginPath();
    b.g.moveTo(420, 270);
    b.g.quadraticCurveTo(440, 340, 390, 374);
    b.g.quadraticCurveTo(520, 350, 560, 270);
    b.g.fill();
    ecrire(b.g, "Au revoir !", { x: 60, y: 20, l: b.l - 120, h: 250, police: TEXTE, max: 156, couleur: "#16191b" });
    b.maj();
  }
  const toutEcrire = () => {
    if (arret.signal.aborted) return;
    ecrireContrat();
    ecrireReste();
  };
  toutEcrire();
  // Les polices et la photo peuvent arriver après : on réécrit alors.
  void Promise.all([document.fonts.load('400 40px "Bungee"'), document.fonts.load('700 40px "Geologica"')]).then(toutEcrire, () => {});
  void chargerImage(portraitFigurine("gobelin", 512, habit)).then((i) => {
    photo = i;
    if (!arret.signal.aborted) ecrireContrat();
  });

  // --- Le dessin ---
  let instant: Instant | null = null;
  function dessinerPapier(i: Instant, o: Objet[], p: PanneauPose[]) {
    if (!i.papier) return;
    const { p: q, couche, roulis, e } = i.papier;
    const T = suite(translation(...q), tourY(i.vue.lacet), tourX(-i.vue.pente - couche * (Math.PI / 2 - i.vue.pente)), tourZ(roulis), echelle(e));
    o.push({ maille: maille.papier, M: T });
    p.push({ p: contrat, M: suite(T, translation(0, 0, 0.03), echelle(V.PAPIER_T.l, V.PAPIER_T.h, 1)), lueur: 0.55 });
    const A = suite(T, translation(0.5, -0.02, 0.05), tourZ(0.22));
    if (i.rempli) p.push({ p: rempli, M: suite(A, echelle(1.8, 0.71, 1)), lueur: 0.55 });
    if (i.tampon !== null) o.push({ maille: maille.tampon, M: suite(A, translation(i.tampon * 0.45, i.tampon * 0.9, i.tampon)) });
  }
  function dessiner() {
    const i = instant;
    if (!i) return;
    const souffle = Math.sin(i.t * 2.2) * 0.008 * vent;
    const o: Objet[] = [{ maille: maille.piece }, { maille: maille.bureau }, { maille: maille.lampe, M: translation(V.LAMPE.x, V.BUREAU.y, V.LAMPE.z) }];
    const p: PanneauPose[] = [];
    const ms = i.t * 1000;
    const f = poser("parrain", { tangage: i.parrain.tangage, regard: i.parrain.regard, ecrase: i.parrain.ecrase + souffle, humeur: { nom: i.parrain.humeur, t: ms }, teinte: [1.04, 0.98, 0.9] });
    if (i.cible) {
      const { x, lacet, pas, humeur, parle } = i.cible;
      f.push(...poser("gobelin", { x, y: Math.abs(Math.sin(pas)) * 0.09, lacet, jA: Math.sin(pas) * 0.55, jB: -Math.sin(pas) * 0.55, roulis: Math.sin(pas) * 0.03, ecrase: souffle, humeur: { nom: humeur, t: ms, parle }, teinte: [1.04, 0.98, 0.9] }));
      // La bulle sort de sa bouche, au-dessus de la couronne.
      if (i.bulle > 0.01) p.push({ p: bulle, M: suite(translation(x - 0.3, 6.05, 1.6), echelle(i.bulle), translation(0.3, 0.7, 0), echelle(3.9, 1.48, 1)), lueur: 1 });
    }
    dessinerPapier(i, o, p);
    r.rendre({ vue: { ...i.vue, marges }, ambiance: PIECE, objets: o, figurines: f, panneaux: p, pieces: [], ombre: { centre: [i.vue.cible[0], 2.5, 1], rayon: 8 }, t: 0 });
  }

  return {
    montrer: (i: Instant) => void (instant = i),
    caler: (m: Vue["marges"]) => void (marges = m),
    dessiner,
    taille: r.taille,
    perdue: r.perdue,
    detruire: () => {
      arret.abort();
      r.detruire();
    },
  };
}

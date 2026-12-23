/** Les affiches au-dessus de la vitre, et l'afficheur à points. */
import { ecrire } from "@/components/jeux/plein-jour/panneaux";
import type { Image2D, Rendu } from "./rendu";

type Affiche = { fond: string; encre: string; gros: string; petit: string; dessin: (g: CanvasRenderingContext2D) => void };
const rond = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
const trait = (g: CanvasRenderingContext2D, pts: number[][], c: string, e: number) => {
  g.strokeStyle = c;
  g.lineWidth = e;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  pts.forEach(([x, y]) => g.lineTo(x, y));
  g.stroke();
};
/** Chaque dessin tient dans un carré de 200 de côté, à gauche. */
const AFFICHES: Affiche[] = [
  { fond: "#f3c53a", encre: "#2a2140", gros: "Cours de ponctualité", petit: "Le premier commence en retard.", dessin: (g) => {
    rond(g, 100, 108, 72, "#2a2140");
    rond(g, 100, 108, 58, "#fff7e2");
    trait(g, [[100, 72], [100, 108], [130, 126]], "#d8402f", 10);
    trait(g, [[52, 40], [34, 58]], "#2a2140", 14);
    trait(g, [[148, 40], [166, 58]], "#2a2140", 14);
  } },
  { fond: "#c9e6df", encre: "#173f45", gros: "Perdu : sa dignité", petit: "Vue pour la dernière fois au Ring.", dessin: (g) => {
    g.fillStyle = "#fff";
    g.fillRect(30, 20, 140, 168);
    rond(g, 100, 100, 54, "#f3c53a");
    trait(g, [[74, 78], [88, 90], [74, 102]], "#173f45", 8);
    trait(g, [[126, 78], [112, 90], [126, 102]], "#173f45", 8);
    trait(g, [[80, 130], [100, 120], [120, 130]], "#173f45", 8);
    rond(g, 100, 24, 10, "#d8402f");
  } },
  { fond: "#d8402f", encre: "#fff3dc", gros: "Maître Hors-Jeu", petit: "Avocat. Il n'a jamais tort, lui non plus.", dessin: (g) => {
    trait(g, [[100, 40], [100, 170]], "#fff3dc", 10);
    trait(g, [[66, 172], [134, 172]], "#fff3dc", 12);
    trait(g, [[40, 74], [160, 48]], "#fff3dc", 9);
    g.fillStyle = "#f3c53a";
    for (const [x, y] of [[40, 116], [160, 90]]) {
      trait(g, [[x - 24, y], [x, y - 40], [x + 24, y]], "#fff3dc", 4);
      g.beginPath();
      g.arc(x, y, 28, 0, Math.PI);
      g.fill();
    }
  } },
  { fond: "#2d2f6b", encre: "#ffe9b8", gros: "Insomnie ?", petit: "Fais-lui raconter son match.", dessin: (g) => {
    rond(g, 104, 100, 66, "#ffd76a");
    rond(g, 134, 82, 56, "#2d2f6b");
    for (const [x, y, r] of [[150, 60, 6], [168, 118, 5], [128, 140, 4]]) rond(g, x, y, r, "#ffe9b8");
  } },
  { fond: "#f4e8d2", encre: "#5a2340", gros: "Secret à louer", petit: "Discrétion non garantie.", dessin: (g) => {
    g.fillStyle = "#c23a63";
    g.beginPath();
    g.roundRect(44, 90, 112, 86, 16);
    g.fill();
    g.strokeStyle = "#5a2340";
    g.lineWidth = 16;
    g.beginPath();
    g.arc(92, 78, 36, Math.PI * 0.95, Math.PI * 1.9);
    g.stroke();
    rond(g, 100, 126, 12, "#f4e8d2");
    trait(g, [[100, 128], [100, 150]], "#f4e8d2", 9);
  } },
];

export function peindreAffiches(r: Rendu): Image2D[] {
  return AFFICHES.map((a) => {
    const p = r.image(640, 220);
    const f = () => {
      const { g, l, h, maj } = p;
      g.fillStyle = a.fond;
      g.fillRect(0, 0, l, h);
      g.save();
      g.translate(16, 10);
      a.dessin(g);
      g.restore();
      ecrire(g, a.gros, { x: 220, y: 26, l: 400, h: 96, police: "600 $ Geologica, sans-serif", max: 58, min: 30, couleur: a.encre, aligne: "left" });
      ecrire(g, a.petit, { x: 220, y: 122, l: 400, h: 74, police: "400 $ Geologica, sans-serif", max: 32, min: 20, couleur: a.encre, aligne: "left" });
      maj();
    };
    f();
    void document.fonts.load('600 40px "Geologica"').then(f, () => {});
    void document.fonts.load('400 40px "Geologica"').then(f, () => {});
    return p;
  });
}

/** Le texte de l'afficheur, un point par pixel ; rend sa longueur. */
export function creerTexteAPoints(r: Rendu) {
  const p = r.image(640, 20, { points: true });
  let ecrit = "";
  let long = 0;
  return {
    image: p,
    ecrire(texte: string) {
      if (texte === ecrit) return long;
      ecrit = texte;
      const { g, l, h } = p;
      g.fillStyle = "#000";
      g.fillRect(0, 0, l, h);
      g.font = '600 14px "Geologica", sans-serif';
      g.fillStyle = "#fff";
      g.textBaseline = "alphabetic";
      long = Math.min(l, Math.ceil(g.measureText(texte).width));
      g.fillText(texte, 0, 16);
      p.maj();
      return long;
    },
    /** La police vient d'arriver : réécrire. */
    oublier: () => (ecrit = ""),
  };
}

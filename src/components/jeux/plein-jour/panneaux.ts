/** Écrire sur un panneau d'une scène 3D (une enseigne, une étiquette, un ticket) : du texte dessiné dans une image. */

export type Panneau = {
  /** Où dessiner (`l` sur `h`), puis `maj()`. */
  g: CanvasRenderingContext2D;
  l: number;
  h: number;
  texture: WebGLTexture;
  maj: () => void;
};

type Boite = {
  x: number;
  y: number;
  l: number;
  h: number;
  /** La police, avec « $ » à la place de la taille : `600 $ Geologica`. */
  police: string;
  max: number;
  min?: number;
  couleur: string;
  interligne?: number;
  aligne?: "center" | "left";
};

/** Écrit un texte au milieu d'une boîte, en réduisant la taille jusqu'à ce qu'il tienne (lignes coupées aux espaces). Rend la taille. */
export function ecrire(g: CanvasRenderingContext2D, texte: string, { x, y, l, h, police, max, min = 12, couleur, interligne = 1.04, aligne = "center" }: Boite) {
  let lignes: string[] = [];
  let taille = max;
  for (; ; taille -= 2) {
    g.font = police.replace("$", `${taille}px`);
    lignes = [];
    let ligne = "";
    for (const mot of texte.split(/\s+/)) {
      const essai = ligne ? `${ligne} ${mot}` : mot;
      if (ligne && g.measureText(essai).width > l) {
        lignes.push(ligne);
        ligne = mot;
      } else ligne = essai;
    }
    lignes.push(ligne);
    if (taille <= min || (lignes.length * taille * interligne <= h && lignes.every((q) => g.measureText(q).width <= l))) break;
  }
  g.fillStyle = couleur;
  g.textAlign = aligne;
  g.textBaseline = "middle";
  const px = aligne === "left" ? x : x + l / 2;
  // Un mot trop long même en petit est resserré plutôt que coupé.
  lignes.forEach((q, i) => g.fillText(q, px, y + h / 2 + (i - (lignes.length - 1) / 2) * taille * interligne + taille * 0.04, l));
  return taille;
}

export function arrondi(g: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, r: number, couleur: string) {
  g.beginPath();
  g.roundRect(x, y, l, h, r);
  g.fillStyle = couleur;
  g.fill();
}

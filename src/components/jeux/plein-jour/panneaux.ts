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

/** Ce qu'on écrit sur une planche : un texte, avec une image devant si besoin (une affiche, ou le portrait d'un membre, en rond). */
export type Planche = { texte: string; image?: string | null; rond?: boolean };

/** Une image pour un panneau, ou null. Seulement celles de notre serveur : une image d'ailleurs ne peut pas être copiée dans la scène. */
export async function chargerImage(chemin: string): Promise<HTMLImageElement | null> {
  const adresse = new URL(chemin, location.href);
  if (adresse.origin !== location.origin) return null;
  const image = new Image();
  image.src = adresse.href;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

/** Écrit une planche, son image à gauche quand elle est arrivée. */
export function ecrirePlanche(p: Panneau, q: Planche, image: HTMLImageElement | null, { marge = 10, ...style }: Pick<Boite, "police" | "max" | "min" | "couleur" | "interligne"> & { marge?: number }) {
  const { g, l, h } = p;
  g.clearRect(0, 0, l, h);
  let x = marge + 14;
  if (image) {
    const cote = h - marge * 2;
    const large = q.rond ? cote : Math.min(cote, (cote * image.naturalWidth) / image.naturalHeight);
    g.save();
    g.beginPath();
    if (q.rond) g.arc(marge + cote / 2, h / 2, cote / 2, 0, Math.PI * 2);
    else g.roundRect(marge, marge, large, cote, 14);
    g.clip();
    g.drawImage(image, marge, marge, large, cote);
    g.restore();
    x = marge + large + 18;
  }
  ecrire(g, q.texte, { x, y: marge, l: l - x - marge - 14, h: h - marge * 2, ...style });
  p.maj();
}

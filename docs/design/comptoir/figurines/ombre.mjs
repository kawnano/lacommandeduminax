// L'ombre au sol d'un rendu : adoucie au bord de l'image, ou retirée. Partagé par images-site.mjs et grandes.mjs.
import sharp from "sharp";

const estOmbre = (d, i) => d[i + 3] < 200 && Math.max(d[i], d[i + 1], d[i + 2]) < 40;

/** Adoucit l'ombre au bord de l'image, pour qu'elle ne soit jamais coupée net ; ou l'enlève tout à fait. */
export async function ombre(png, garder, noir = 12) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: l, height: h } = info;
  // Un point clair perdu au milieu de l'ombre est du grain : il redevient de l'ombre. Au bord de la figurine, la moitié des voisins sont pleins : rien n'y change.
  const sombre = (i) => data[i * 4 + 3] < 200 && Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < noir, perdus = [];
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < l - 2; x++) {
      const i = y * l + x;
      if (data[i * 4 + 3] >= 200 || sombre(i)) continue;
      let n = 0;
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) n += sombre(i + v * l + u) ? 1 : 0;
      if (n >= 17) perdus.push(i);
    }
  for (const i of perdus) data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 0;
  // L'ombre vient de peu de rayons : son grain est fondu avec celui des points d'ombre autour.
  const fondre = (dx, dy) => {
    const avant = Float32Array.from({ length: l * h }, (_, i) => (data[i * 4 + 3] === 0 || (data[i * 4 + 3] < 200 && Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < noir) ? data[i * 4 + 3] : -1)), r = Math.round(l / 60);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < l; x++) {
        const i = y * l + x;
        if (avant[i] < 0) continue;
        let somme = 0, n = 0;
        for (let k = -r; k <= r; k++) {
          const u = x + k * dx, v = y + k * dy;
          if (u >= 0 && v >= 0 && u < l && v < h && avant[v * l + u] >= 0) {
            somme += avant[v * l + u];
            n++;
          }
        }
        data[i * 4 + 3] = Math.round(somme / n);
        data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 0;
      }
  };
  if (garder) for (const sens of [[1, 0], [0, 1], [1, 0], [0, 1]]) fondre(...sens);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const i = (y * l + x) * 4;
      if (estOmbre(data, i)) data[i + 3] = garder ? Math.round(data[i + 3] * Math.min(1, (Math.min(x, l - 1 - x) / l) * 5) * Math.min(1, ((h - 1 - y) / h) * 9)) : 0;
    }
  return sharp(data, { raw: { width: l, height: h, channels: 4 } }).png().toBuffer();
}

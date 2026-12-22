// Enlève le grain d'un rendu calculé avec peu de passes, sans toucher aux bords : chaque point prend la moyenne des points voisins
// dont l'entourage lui ressemble. Un trait net (rayure, numéro) ne se mélange donc jamais à la couleur d'à côté.
import sharp from "sharp";

export async function debruiter(png, force = 0.07, rayon = 3) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: l, height: h } = info, n = l * h, F = Float32Array.from({ length: n * 3 }, (_, i) => data[Math.floor(i / 3) * 4 + (i % 3)] / 255);
  const somme = new Float32Array(n * 3), poids = new Float32Array(n), ecart = new Float32Array(n), cumul = new Float64Array((l + 1) * (h + 1));
  const q = 2, c = 1 / ((2 * q + 1) ** 2 * 3 * force * force);
  for (let dy = -rayon; dy <= rayon; dy++)
    for (let dx = -rayon; dx <= rayon; dx++) {
      ecart.fill(9);
      for (let y = Math.max(0, -dy); y < Math.min(h, h - dy); y++)
        for (let x = Math.max(0, -dx); x < Math.min(l, l - dx); x++) {
          const i = y * l + x, j = i + dy * l + dx;
          ecart[i] = (F[i * 3] - F[j * 3]) ** 2 + (F[i * 3 + 1] - F[j * 3 + 1]) ** 2 + (F[i * 3 + 2] - F[j * 3 + 2]) ** 2 + Math.abs(data[i * 4 + 3] - data[j * 4 + 3]) / 64;
        }
      for (let y = 0; y < h; y++) for (let x = 0, r = 0; x < l; x++) cumul[(y + 1) * (l + 1) + x + 1] = cumul[y * (l + 1) + x + 1] + (r += ecart[y * l + x]);
      for (let y = Math.max(0, -dy); y < Math.min(h, h - dy); y++)
        for (let x = Math.max(0, -dx); x < Math.min(l, l - dx); x++) {
          const a = Math.max(0, x - q), b = Math.min(l, x + q + 1), e = Math.max(0, y - q) * (l + 1), f = Math.min(h, y + q + 1) * (l + 1), i = y * l + x, j = i + dy * l + dx;
          const w = Math.exp(-(cumul[f + b] - cumul[e + b] - cumul[f + a] + cumul[e + a]) * c);
          poids[i] += w;
          for (let k = 0; k < 3; k++) somme[i * 3 + k] += w * F[j * 3 + k];
        }
    }
  for (let i = 0; i < n; i++) if (poids[i]) for (let k = 0; k < 3; k++) data[i * 4 + k] = Math.round((somme[i * 3 + k] / poids[i]) * 255);
  return sharp(data, { raw: { width: l, height: h, channels: 4 } }).png().toBuffer();
}

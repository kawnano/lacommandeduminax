/** Des volumes qui changent en cours de route (la terre, la saleté sur un objet) et leurs reflets, dans le format du moteur « plein jour ». */
import type { Envoi } from "@/components/jeux/plein-jour/moteur";
import type { Maille } from "@/components/jeux/ville3d/briques";

/** Un sommet : 24 octets (place en 3 flottants, normale en 4 octets, couleur et brillance en 4, lumière propre et ombre de coin en 4). */
export const PAS = 24;
export type Vivante = Envoi & { f: Float32Array; n: Int8Array; c: Uint8Array; sommets: number; envoyer: (debut?: number, fin?: number) => void };

export function rendreVivante(gl: WebGL2RenderingContext, octets: Uint8Array, indices: Uint32Array): Vivante {
  const vao = gl.createVertexArray();
  const tampon = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
  gl.bufferData(gl.ARRAY_BUFFER, octets, gl.DYNAMIC_DRAW);
  for (const [i, nb, type, normalise, debut] of [
    [0, 3, gl.FLOAT, false, 0],
    [1, 4, gl.BYTE, true, 12],
    [2, 4, gl.UNSIGNED_BYTE, true, 16],
    [3, 4, gl.UNSIGNED_BYTE, true, 20],
  ] as const) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, nb, type, normalise, PAS, debut);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  const sommets = octets.byteLength / PAS;
  return {
    vao,
    nb: indices.length,
    f: new Float32Array(octets.buffer, octets.byteOffset, octets.byteLength / 4),
    n: new Int8Array(octets.buffer, octets.byteOffset, octets.byteLength),
    c: octets,
    sommets,
    /** Renvoie à la carte graphique les sommets de `debut` à `fin` (exclu). */
    envoyer(debut = 0, fin = sommets) {
      gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
      gl.bufferSubData(gl.ARRAY_BUFFER, debut * PAS, octets, debut * PAS, (fin - debut) * PAS);
    },
  };
}

/** Le même volume, tête en bas sous le sol : son reflet dans un sol qui brille. */
export function reflet(gl: WebGL2RenderingContext, m: Maille): Envoi {
  const { sommets, indices } = m.emballer();
  const f = new Float32Array(sommets.buffer);
  const n = new Int8Array(sommets.buffer);
  for (let i = 0; i < f.length; i += 6) f[i + 1] *= -1;
  for (let i = 0; i < n.length; i += PAS) n[i + 13] *= -1;
  for (let i = 0; i < indices.length; i += 3) [indices[i], indices[i + 1]] = [indices[i + 1], indices[i]];
  return rendreVivante(gl, sommets, indices);
}

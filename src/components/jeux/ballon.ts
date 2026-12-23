/**
 * Le ballon de foot des affiches, dessiné en 2D : un vrai ballon à 12 pentagones et 20 hexagones, vu en 3D,
 * qui tourne, avec ses coutures, son reflet et son ombre propre. Mêmes couleurs que l'affiche de La lucarne
 * (docs/design/affiches-jeux/atelier/lucarne.py).
 *
 * `dessinerBallon(c, r, tour)` le dessine centré sur l'origine du contexte, de rayon `r`, tourné de `tour` radians
 * (le roulis, dans le sens du ballon qui roule vers la droite). Par défaut, l'y du contexte va vers le haut ;
 * `{ yEnBas: true }` pour un contexte ordinaire.
 */

type V = [number, number, number];

const COULEURS = { cuir: "#f8f7ff", pan: "#18215c", couture: "#8d94c0", contour: "rgba(10,14,40,.55)" };

const norme = (v: V): V => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const vers = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scal = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Les 32 pièces du ballon : leur centre, leurs coins sur la sphère, et si c'est un pentagone. */
const PIECES = (() => {
  const o = (1 + Math.sqrt(5)) / 2;
  const s: V[] = [];
  for (const i of [-1, 1]) for (const k of [-1, 1]) s.push([0, i, k * o], [i, k * o, 0], [k * o, 0, i]);
  const sommets = s.map(norme);
  const voisins = (v: V) => sommets.filter((w) => w !== v && scal(v, w) > 0.3);
  const pieces: { centre: V; coins: V[]; pan: boolean }[] = [];
  const tri = (centre: V, pts: V[]) => {
    const ref = norme(vers(pts[0], centre, 0));
    const u = norme([ref[0] - centre[0] * scal(ref, centre), ref[1] - centre[1] * scal(ref, centre), ref[2] - centre[2] * scal(ref, centre)]);
    const w: V = [centre[1] * u[2] - centre[2] * u[1], centre[2] * u[0] - centre[0] * u[2], centre[0] * u[1] - centre[1] * u[0]];
    return [...pts].sort((a, b) => Math.atan2(scal(a, w), scal(a, u)) - Math.atan2(scal(b, w), scal(b, u)));
  };
  for (const v of sommets) pieces.push({ centre: v, coins: tri(v, voisins(v).map((w) => norme(vers(v, w, 1 / 3)))), pan: true });
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++)
      for (let k = j + 1; k < 12; k++) {
        const [a, b, c] = [sommets[i], sommets[j], sommets[k]];
        if (scal(a, b) < 0.3 || scal(b, c) < 0.3 || scal(a, c) < 0.3) continue;
        const centre = norme([a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]]);
        const coins = [vers(a, b, 1 / 3), vers(b, a, 1 / 3), vers(b, c, 1 / 3), vers(c, b, 1 / 3), vers(c, a, 1 / 3), vers(a, c, 1 / 3)].map(norme);
        pieces.push({ centre, coins: tri(centre, coins), pan: false });
      }
  // Chaque bord de pièce, coupé en petits arcs pour suivre la sphère.
  return pieces.map((p) => ({
    ...p,
    contour: p.coins.flatMap((a, i) => {
      const b = p.coins[(i + 1) % p.coins.length];
      return [0, 1, 2, 3].map((t) => norme(vers(a, b, t / 4)));
    }),
  }));
})();

/** Le ballon est penché, comme sur l'affiche, pour qu'on voie qu'il est rond quand il tourne. */
const PENCHE = (() => {
  const [a, b, c] = [0.5, 0.3, 0.2];
  const rx = [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
  const ry = [Math.cos(b), 0, Math.sin(b), 0, 1, 0, -Math.sin(b), 0, Math.cos(b)];
  const rz = [Math.cos(c), -Math.sin(c), 0, Math.sin(c), Math.cos(c), 0, 0, 0, 1];
  const fois = (m: number[], n: number[]) => m.map((_, i) => [0, 1, 2].reduce((s, k) => s + m[Math.floor(i / 3) * 3 + k] * n[k * 3 + (i % 3)], 0));
  return fois(rz, fois(ry, rx));
})();

export function dessinerBallon(c: CanvasRenderingContext2D, r: number, tour: number, options: { yEnBas?: boolean } = {}) {
  const h = options.yEnBas ? -1 : 1;
  // Vu de face : x à droite, y en haut, z vers nous. Le roulis tourne autour de z.
  const cs = Math.cos(-tour), sn = Math.sin(-tour);
  const m = PENCHE;
  const vue = (v: V): V => {
    const x = m[0] * v[0] + m[1] * v[1] + m[2] * v[2];
    const y = m[3] * v[0] + m[4] * v[1] + m[5] * v[2];
    const z = m[6] * v[0] + m[7] * v[1] + m[8] * v[2];
    return [x * cs - y * sn, x * sn + y * cs, z];
  };

  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = COULEURS.cuir;
  c.fill();
  c.save();
  c.clip();

  const visibles = PIECES.map((p) => ({ p, z: vue(p.centre)[2] }))
    .filter((q) => q.z > -0.35)
    .sort((a, b) => a.z - b.z);
  c.lineJoin = "round";
  const t = c.getTransform();
  const pixel = 1 / (Math.hypot(t.a, t.b) || 1); // une couture reste visible sur un petit ballon
  c.lineWidth = Math.max(r * 0.016, pixel * 0.7);
  c.strokeStyle = COULEURS.couture;
  for (const { p } of visibles) {
    c.beginPath();
    for (const v of p.contour) {
      const q = vue(v);
      c.lineTo(q[0] * r, q[1] * r * h);
    }
    c.closePath();
    c.fillStyle = p.pan ? COULEURS.pan : COULEURS.cuir;
    c.fill();
    c.stroke();
  }

  // La lumière des projecteurs, en haut à gauche, et l'ombre propre en bas à droite.
  const lx = -r * 0.38, ly = r * 0.42 * h;
  const g = c.createRadialGradient(lx, ly, 0, 0, 0, r * 1.02);
  g.addColorStop(0, "rgba(255,255,255,.28)");
  g.addColorStop(0.45, "rgba(255,255,255,0)");
  g.addColorStop(0.78, "rgba(60,80,170,.15)");
  g.addColorStop(1, "rgba(18,28,96,.5)");
  c.fillStyle = g;
  c.fillRect(-r, -r, r * 2, r * 2);
  // Le reflet vernis.
  c.translate(lx * 0.9, ly * 0.9);
  c.rotate(-0.7 * h);
  const e = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.3);
  e.addColorStop(0, "rgba(255,255,255,.85)");
  e.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = e;
  c.scale(1, 0.6);
  c.beginPath();
  c.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  c.fill();
  c.restore();

  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.strokeStyle = COULEURS.contour;
  c.lineWidth = Math.max(r * 0.045, pixel);
  c.stroke();
  c.restore();
}

/** Ce qui vole : les mottes, qui rebondissent sur la terre, et les bouffées de poussière. */
import { suite, tourY, translation, echelle } from "@/components/jeux/plein-jour/matrices";
import type { Objet, PanneauPose, PleinJour, Vue } from "@/components/jeux/plein-jour/moteur";
import { rgb, type Couleur } from "@/components/jeux/ville3d/briques";
import { tourX } from "./formes";
import { PAS, rendreVivante } from "./vivante";

const h = (a: number) => (Math.random() - 0.5) * a;
type Motte = { x: number; y: number; z: number; e: number; a: number; b: number; c: number[]; vx: number; vy: number; vz: number; va: number; vb: number; vie: number };
const MAX = 170;
/** Une motte : un caillou à douze coins cabossés, vingt faces. */
const OR = (1 + Math.sqrt(5)) / 2;
const COINS = [[-1, OR, 0], [1, OR, 0], [-1, -OR, 0], [1, -OR, 0], [0, -1, OR], [0, 1, OR], [0, -1, -OR], [0, 1, -OR], [OR, 0, -1], [OR, 0, 1], [-OR, 0, -1], [-OR, 0, 1]].map(([x, y, z], i) => {
  const k = (0.42 + ((i * 7) % 5) * 0.045) / Math.hypot(x, y, z);
  return [x * k, y * k * 0.8, z * k];
});
const FACES = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
type Bouffee = { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; dure: number; e: number; op: number };

export function creerPoussiere(moteur: PleinJour, gl: WebGL2RenderingContext) {
  let mottes: Motte[] = [];
  const maille = rendreVivante(gl, new Uint8Array(MAX * 12 * PAS), new Uint32Array(Array.from({ length: MAX }, (_, i) => FACES.map((f) => f + i * 12)).flat()));
  /** Toutes les mottes dans un seul volume, réécrit à chaque image. */
  function ecrire(): Objet[] {
    if (!mottes.length) return [];
    mottes.forEach((m, i) => {
      const [ca, sa, cb, sb] = [Math.cos(m.a), Math.sin(m.a), Math.cos(m.b), Math.sin(m.b)];
      COINS.forEach(([x, y, z], k) => {
        const [y1, z1] = [y * cb - z * sb, y * sb + z * cb];
        const [x2, y2] = [x * ca - y1 * sa, x * sa + y1 * ca];
        const f = (i * 12 + k) * 6;
        maille.f[f] = m.x + x2 * m.e;
        maille.f[f + 1] = m.y + y2 * m.e;
        maille.f[f + 2] = m.z + z1 * m.e;
        const o = (i * 12 + k) * PAS;
        maille.n[o + 12] = x2 * 230;
        maille.n[o + 13] = y2 * 230;
        maille.n[o + 14] = z1 * 230;
        for (let c = 0; c < 3; c++) maille.c[o + 16 + c] = Math.min(255, m.c[c] * (0.88 + (k % 3) * 0.1));
        maille.c[o + 19] = 6;
        maille.c[o + 21] = 255;
      });
    });
    maille.envoyer(0, mottes.length * 12);
    return [{ maille: { vao: maille.vao, nb: mottes.length * 60 } }];
  }
  let bouffees: Bouffee[] = [];
  const nuage = moteur.panneau(128, 128);
  {
    const { g } = nuage;
    // Quelques ronds flous superposés : un petit nuage, pas un disque.
    for (const [x, y, r] of [[64, 66, 58], [42, 72, 36], [86, 74, 36], [60, 44, 34], [82, 50, 28]]) {
      const d = g.createRadialGradient(x, y, 0, x, y, r);
      d.addColorStop(0, "rgba(233,196,136,.5)");
      d.addColorStop(0.5, "rgba(233,196,136,.22)");
      d.addColorStop(1, "rgba(233,196,136,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, 128, 128);
    }
    nuage.maj();
  }
  return {
    mottes: ecrire,
    motte(x: number, y: number, z: number, vx: number, vy: number, vz: number, e: number, couleur: Couleur, vie = 1.1 + Math.random() * 0.8) {
      if (mottes.length >= MAX) mottes.shift();
      mottes.push({ x, y, z, vx, vy, vz, e, a: Math.random() * 6, b: Math.random() * 6, va: h(14), vb: h(14), c: rgb(couleur), vie });
    },
    bouffee(x: number, y: number, z: number, e: number, op = 0.5, dure = 0.9, vx = h(0.6), vy = 0.5 + Math.random() * 0.4, vz = h(0.6)) {
      if (bouffees.length > 26) bouffees.shift();
      bouffees.push({ x, y, z, vx, vy, vz, age: 0, dure, e, op });
    },
    vider: () => void ((mottes = []), (bouffees = [])),
    pas(dt: number, sol: (x: number, z: number) => number) {
      for (const m of mottes) {
        m.vy -= 11 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.z += m.vz * dt;
        m.a += m.va * dt;
        m.b += m.vb * dt;
        const y = sol(m.x, m.z) + m.e * 0.25;
        if (m.y < y) {
          m.y = y;
          m.vy = Math.abs(m.vy) > 1.2 ? -m.vy * 0.28 : 0;
          m.vx *= 0.5;
          m.vz *= 0.5;
          m.va *= 0.4;
          m.vb *= 0.4;
        }
        m.vie -= dt;
        if (m.vie < 0.3) m.e *= Math.exp(-dt * 9);
      }
      mottes = mottes.filter((m) => m.vie > 0);
      for (const b of bouffees) {
        b.age += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.vx *= 1 - dt * 1.6;
        b.vy *= 1 - dt * 1.4;
        b.vz *= 1 - dt * 1.6;
      }
      bouffees = bouffees.filter((b) => b.age < b.dure);
    },
    panneaux(vue: Pick<Vue, "lacet" | "pente">): PanneauPose[] {
      return bouffees.map((b) => {
        const k = b.age / b.dure;
        return { p: nuage, M: suite(translation(b.x, b.y, b.z), tourY(vue.lacet), tourX(-vue.pente), echelle(b.e * (0.6 + k * 1.1))), opacite: b.op * Math.min(1, k * 6) * (1 - k) ** 1.3, lueur: 0.45 };
      });
    },
  };
}
export type Poussiere = ReturnType<typeof creerPoussiere>;

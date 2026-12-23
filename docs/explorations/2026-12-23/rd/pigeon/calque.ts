/**
 * Le calque : un petit rendu 3D à fond transparent, posé par-dessus la page du site. Même matière et même lumière que les scènes,
 * une vue droite où une unité vaut `e` pixels, et l'ombre du pigeon portée sur la page derrière lui.
 */
import { Maille } from "@/components/jeux/ville3d/briques";
import { modelerPigeon, type Partie } from "./pigeon";
import { mul, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { compiler } from "@/components/jeux/plein-jour/programme";

const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;
uniform mat4 VP,M;out vec3 N;out vec4 C,E;out float Y;void main(){vec4 w=M*vec4(p,1);Y=w.y;N=mat3(M)*n.xyz;C=c;E=e;gl_Position=VP*w;}`;
const FS = `#version 300 es
precision highp float;in vec3 N;in vec4 C,E;in float Y;out vec4 s;uniform float ombre;
vec3 fin(vec3 c){c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){if(ombre>0.){s=vec4(.09*ombre,.12*ombre,.2*ombre,ombre);return;}
 vec3 n=normalize(gl_FrontFacing?N:-N),a=C.rgb*C.rgb,v=vec3(0,0,1),l=normalize(vec3(-.45,.75,.62)),h=normalize(v+l);
 float nl=max(dot(n,l),0.),f=pow(1.-max(n.z,0.),4.);
 vec3 L=vec3(1.45,1.36,1.2)*nl+mix(vec3(.3,.27,.32),vec3(.44,.5,.62),n.y*.5+.5);
 vec3 c=a*L+(vec3(1.7,1.6,1.4)*pow(max(dot(n,h),0.),mix(14.,90.,C.a))*.4+vec3(.6,.7,.9)*f*.3)*C.a;
 s=vec4(fin(c+a*E.r*2.6),1);}`;

/** Une pièce du pigeon tombée toute seule, `e` : sa taille en pixels. */
export type Chute = { partie: Partie; x: number; y: number; r: number; e: number };
export type Plume = { x: number; y: number; r: number; b: number; e: number; o: number };

export function creerCalque(toile: HTMLCanvasElement) {
  const gl = toile.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const { p, u } = compiler(gl, VS, FS);
  const mailler = (m: Maille) => {
    const { sommets, indices } = m.emballer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, sommets, gl.STATIC_DRAW);
    for (const [i, nb, type, norme, debut] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 4, gl.UNSIGNED_BYTE, true, 20]] as const) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, norme, 24, debut);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, nb: indices.length };
  };
  const pieces = Object.fromEntries(Object.entries(modelerPigeon()).map(([k, m]) => [k, mailler(m)])) as Record<Partie, ReturnType<typeof mailler>>;
  const plume = mailler(modelerPlume());
  let [L, H] = [1, 1];
  return {
    taille(l: number, h: number, finesse: number) {
      [L, H] = [l, h];
      toile.width = Math.round(l * finesse);
      toile.height = Math.round(h * finesse);
    },
    /** `pose` en pixels, l'horizontale comptée depuis la gauche de l'écran ; `py` : la hauteur du rebord ; `e` : la taille du pigeon. */
    dessiner(pose: { partie: Partie; M: Matrice }[] | null, py: number, e: number, plumes: readonly Plume[], chutes: readonly Chute[] = []) {
      gl.viewport(0, 0, toile.width, toile.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(p);
      const vue = (x: number, y: number, k: number, fond: number, plat = false): Matrice => {
        const [a, b] = [(2 * k) / L, (2 * k) / H];
        // Une légère plongée : on voit le dessus du rebord où il marche.
        const t = 0.12;
        return new Float32Array([a, 0, 0, 0, 0, b * Math.cos(t), plat ? 0 : -Math.sin(t) / fond, 0, 0, plat ? 0 : -b * Math.sin(t), plat ? 0 : -1 / fond, 0, (2 * x) / L - 1, 1 - (2 * y) / H, plat ? 0.99 : 0, 1]);
      };
      if (pose) {
        // L'ombre portée sur la page : le pigeon à plat, un peu plus bas ; la profondeur évite de la compter deux fois.
        gl.depthFunc(gl.LESS);
        gl.uniform1f(u.ombre, 0.2);
        gl.uniformMatrix4fv(u.VP, false, vue(e * 0.24, py + e * 0.2, 1, e * 8, true));
        for (const { partie, M } of pose) poser(pieces[partie], M);
        gl.uniform1f(u.ombre, 0);
        gl.uniformMatrix4fv(u.VP, false, vue(0, py, 1, e * 8));
        for (const { partie, M } of pose) poser(pieces[partie], M);
      }
      for (const q of chutes) {
        const [c, s] = [Math.cos(q.r), Math.sin(q.r)];
        gl.uniform1f(u.ombre, 0);
        gl.uniformMatrix4fv(u.VP, false, vue(q.x, q.y, 1, q.e * 8));
        poser(pieces[q.partie], new Float32Array([c * q.e, s * q.e, 0, 0, -s * q.e, c * q.e, 0, 0, 0, 0, q.e, 0, 0, 0, q.e * 2, 1]));
      }
      for (const q of plumes) {
        gl.uniform1f(u.ombre, 0);
        gl.uniformMatrix4fv(u.VP, false, vue(q.x, q.y, q.e, 8));
        const [c, s, d, f] = [Math.cos(q.r), Math.sin(q.r), Math.cos(q.b), Math.sin(q.b)];
        poser(plume, mul(new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 3, 1]), new Float32Array([1, 0, 0, 0, 0, d, f, 0, 0, -f, d, 0, 0, 0, 0, 1])));
      }
    },
  };
  function poser(m: { vao: WebGLVertexArrayObject; nb: number }, M: Matrice) {
    gl!.uniformMatrix4fv(u.M, false, M);
    gl!.bindVertexArray(m.vao);
    gl!.drawElements(gl!.TRIANGLES, m.nb, gl!.UNSIGNED_INT, 0);
  }
}

/** Une plume qui vole : creuse, avec sa tige. */
export function modelerPlume() {
  const m = new Maille().peindre("#b9c1de", { brille: 0.2 });
  const profil = (v: number) => 0.11 * Math.sin(Math.PI * v ** 0.75) ** 0.7;
  m.nappe((u, v) => [(u - 0.5) * 2 * profil(0.02 + v * 0.96), v * 0.62 - 0.31, 0.06 * Math.sin(v * 3) + ((u - 0.5) * 2) ** 2 * 0.03], 6, 12, (_u, v) => (v > 0.6 ? "#6a739c" : "#ccd2e6"));
  m.peindre("#fff8ec").tube([[0, -0.42, 0], [0, 0, 0.065], [0, 0.26, 0.05]], 0.012, 5);
  return m;
}

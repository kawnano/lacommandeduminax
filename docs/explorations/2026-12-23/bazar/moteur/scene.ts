/**
 * La cabine d'essayage en 3D : une figurine du site avec son visage, ce qu'elle porte, son compagnon, son socle et les effets.
 * Même format, même lumière et même matière que les moteurs du site (figurines-perspective.ts) ; en plus, les pièces mobiles des objets,
 * les bras, la dissolution. Un seul programme graphique pour tout.
 */
import { ouvrirModele, preparerVisage, type Humeur, type VisageJeu } from "@/components/figurines/visage-jeu";
import { deballer, lumiere, tourner } from "@/components/jeux/figurines3d";
import { programme } from "@/components/jeux/figurines-perspective";
import { echelle, ID, mul, suite, tourX, tourY, tourZ, translation, type Mat } from "@/components/jeux/matrices";
import type { Maillage } from "@/components/figurines/visage3d";
import type { Geste } from "./gestes";
import { IMMOBILE, PIECES } from "./mouvement";
import { articulations, C, K, MORPHOLOGIES, type Bras, type Oter } from "./morphologies";

const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;layout(location=6)in vec4 w0;layout(location=7)in vec2 w1;
uniform float ek,portee,cy,perso;uniform mat4 vp,monde,os[${PIECES}];uniform vec3 L[9];
out vec3 N,D,W,Q;out vec4 Co;out float V,J;
void main(){
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);
 vec3 q=p*ek+vec3(0,cy,0);Q=q;
 if(perso>.5){vec3 q0=q,o0=o;
  float w[5]=float[5](w0.x,w0.y,w1.x,w0.w,w0.z);
  for(int i=0;i<4;i++){if(w[i]>0.){q+=((os[i+1]*vec4(q0,1)).xyz-q0)*w[i];o+=(mat3(os[i+1])*o0-o0)*w[i];}}
  if(w[4]>0.){vec3 h=(os[5]*vec4(q,1)).xyz;q=mix(q,h,w[4]);o=mix(o,mat3(os[5])*o,w[4]);}
 }else{mat4 m=os[int(w1.y*255.+.5)];q=(m*vec4(q,1)).xyz;o=mat3(m)*o;}
 vec4 M=monde*vec4(q,1);W=M.xyz;N=normalize(mat3(monde)*o);
 Co=vec4(c.rgb*c.rgb,c.a*2.);
 float h[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);J=perso>.5?l2.y:0.;D=vec3(0);for(int i=0;i<9;i++)D+=h[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 gl_Position=vp*M;
}`;
const PIXEL = `#version 300 es
precision highp float;in vec3 N,D,W,Q;in vec4 Co;in float V,J;uniform float flash,fondu,opaque;uniform vec3 oeil;out vec4 s;
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
float has(vec3 p){return fract(sin(dot(floor(p*22.),vec3(12.9,78.2,37.7)))*43758.5);}
void main(){if(J<0.)discard;float bord=0.;
 if(fondu>0.){float k=has(Q)*.35+(1.-Q.y/2.2)*.65-1.+fondu*2.;if(k>.95)discard;bord=smoothstep(.75,.95,k);}
 if(opaque<1.){float b=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));if(b>opaque)discard;}
 vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil);float g=Co.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=Co.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=Co.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.56;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;c=mix(c,vec3(.55,1.,.95),bord);c=mix(c,vec3(1),flash);
 s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;
const SOL_S = `#version 300 es
layout(location=0)in vec2 a;uniform mat4 vp;uniform vec4 ou;uniform float prof;out vec2 u;void main(){u=a;gl_Position=vp*vec4(ou.x+a.x*ou.w,ou.y,ou.z+a.y*prof,1);}`;
const SOL_P = `#version 300 es
precision highp float;in vec2 u;uniform float force;out vec4 s;void main(){float r=length(u);float a=force*pow(max(0.,1.-r),1.6);s=vec4(vec3(.12,.07,.03)*a,a);}`;

export type Modele = { vao: WebGLVertexArrayObject; nb: number; ek: number; portee: number; haut: number; bas: number; boite: [number[], number[]]; visage?: VisageJeu; perso?: string };
export type Dessin = { m: Modele; monde: Mat; os?: Mat[]; lacet?: number; flash?: number; fondu?: number; opaque?: number; humeur?: Humeur; /** Accroché au fond : il ne tourne pas avec le plateau. */ fond?: boolean };
export type Ombre = { x: number; y: number; z: number; r: number; prof?: number; force?: number };

const pente = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180;

/** La distance d'un point à un segment, et où il en est sur ce segment (0 à 1). */
function seg(q: number[], a: readonly number[], b: readonly number[]) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  const h = Math.min(1, Math.max(0, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1] + (q[2] - a[2]) * d[2]) / l2));
  return [Math.hypot(q[0] - a[0] - d[0] * h, q[1] - a[1] - d[1] * h, q[2] - a[2] - d[2] * h), h];
}

/** Combien un point suit un bras : près de la ligne épaule, coude, main, et passé l'épaule ; ou dans l'objet que tient la main. */
function suivre(q: number[], [e, c, m, r, tenu]: Bras) {
  const [d1, h1] = seg(q, e, c), [d2] = seg(q, c, m);
  if (tenu && seg(q, tenu[0], tenu[1])[0] < tenu[2]) return 1;
  const pres = 1 - pente(r, r + 0.05, Math.min(d1, d2));
  return pres * (d2 < d1 ? 1 : pente(0.02, 0.5, h1));
}

export function creerCabine(toile: HTMLCanvasElement) {
  const gl = toile.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const prog = programme(gl, SOMMET, PIXEL), sol = programme(gl, SOL_S, SOL_P);
  if (!prog || !sol) return null;
  const { p, U } = prog;
  const L = lumiere([0.76, 0.76, 0.78]), R = new Float32Array(27);
  const carre = gl.createVertexArray();
  gl.bindVertexArray(carre);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  function envoyer(m: Maillage, poids: Uint8Array, indices: Uint16Array | Uint32Array, visage?: VisageJeu): Omit<Modele, "perso"> {
    const vao = gl!.createVertexArray()!;
    gl!.bindVertexArray(vao);
    const tampon = (d: AllowSharedBufferSource, cible: number = gl!.ARRAY_BUFFER) => {
      const b = gl!.createBuffer();
      gl!.bindBuffer(cible, b);
      gl!.bufferData(cible, d, visage && cible === gl!.ARRAY_BUFFER ? gl!.DYNAMIC_DRAW : gl!.STATIC_DRAW);
      return b;
    };
    const champ = (i: number, nb: number, type: number, norme: boolean, pas: number, debut: number) => {
      gl!.enableVertexAttribArray(i);
      gl!.vertexAttribPointer(i, nb, type, norme, pas, debut);
    };
    const points = tampon(m.points);
    champ(0, 3, gl!.SHORT, false, 8, 0);
    const reste = tampon(m.reste);
    champ(1, 2, gl!.BYTE, true, 12, 0); champ(3, 4, gl!.BYTE, true, 12, 2); champ(4, 4, gl!.BYTE, true, 12, 6); champ(5, 2, gl!.BYTE, true, 12, 10);
    const couleurs = tampon(m.couleurs);
    champ(2, 4, gl!.UNSIGNED_BYTE, true, 4, 0);
    tampon(poids);
    champ(6, 4, gl!.UNSIGNED_BYTE, true, 8, 0); champ(7, 2, gl!.UNSIGNED_BYTE, true, 8, 4);
    tampon(indices, gl!.ELEMENT_ARRAY_BUFFER);
    gl!.bindVertexArray(null);
    visage?.brancher(gl!, [points, reste, couleurs]);
    const e = (m.echelle / 2047) * K, lo = [9, 9, 9], hi = [-9, -9, -9];
    for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) { const x = m.points[i * 4 + k] * e + (k === 1 ? C : 0); lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
    return { vao, nb: indices.length, ek: e, portee: (m.portee * 127) / 63, bas: lo[1], haut: hi[1], boite: [lo, hi], visage };
  }

  /** Un objet du Bazar : ses points et la pièce de chacun (la dernière colonne du fichier). */
  async function objet(brut: ArrayBuffer): Promise<Modele> {
    const m = await deballer(brut);
    const o = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const attendu = 16 + m.indices.length * 2 + m.n * 21, avec = o.length >= attendu + m.n, poids = new Uint8Array(m.n * 8);
    if (avec) for (let i = 0; i < m.n; i++) poids[i * 8 + 5] = Math.min(PIECES - 1, o[o.length - m.n + i]);
    return envoyer(m as Maillage, poids, m.indices);
  }

  /** Une figurine avec son visage. `sans` : ce qu'elle ôte pour mettre un chapeau ou des lunettes. */
  async function figurine(id: string, brut: ArrayBuffer, sans: { crane?: boolean; yeux?: boolean } = {}): Promise<Modele> {
    const { m, visage } = await ouvrirModele(gl!, () => deballer(brut) as Promise<Maillage>, preparerVisage(id));
    const a = articulations(id), { bras, oter, fixe } = MORPHOLOGIES[id], e = (m.echelle / 2047) * K, poids = new Uint8Array(m.n * 8), q = [0, 0, 0], e0 = a.cou / 0.98;
    const listes: Oter[] = [...(sans.crane ? (oter?.crane ?? []) : []), ...(sans.yeux ? (oter?.yeux ?? []) : [])];
    const vire = new Uint8Array(m.n);
    for (let i = 0; i < m.n; i++) {
      q[0] = m.points[i * 4] * e; q[1] = m.points[i * 4 + 1] * e + C; q[2] = m.points[i * 4 + 2] * e;
      // La tête : au-dessus du cou, sauf ce que tiennent les mains, sur les côtés.
      const t = fixe?.some((f) => seg(q, f[0], f[1])[0] < f[2]) ? 0 : pente(a.cou - 0.045, a.cou + 0.045, q[1]) * (1 - pente(0.42 * e0, 0.5 * e0, Math.abs(q[0])) * (1 - pente(a.cou + 0.05 * e0, a.cou + 0.16 * e0, q[1])));
      const jambe = (1 - pente(a.hanche - 0.09, a.hanche + 0.02, q[1])) * (1 - pente(a.larg, a.larg + 0.09, Math.abs(q[0]))) * pente(a.zmin - 0.07, a.zmin, q[2]) * (1 - pente(a.zmax, a.zmax + 0.07, q[2]));
      const v = [bras?.d ? suivre(q, bras.d) * (1 - t) : 0, bras?.g ? suivre(q, bras.g) * (1 - t) : 0, t, jambe * pente(-0.03, 0.05, q[0]), jambe * (1 - pente(-0.05, 0.03, q[0]))];
      for (let k = 0; k < 5; k++) poids[i * 8 + k] = v[k] * 255;
      for (const o of listes) {
        if (q[1] < o.bas || q[1] > (o.haut ?? 9) || Math.abs(q[0]) > (o.large ?? 9)) continue;
        if (Math.hypot(...[0, 1, 2].map((k) => m.couleurs[i * 4 + k] / 255 - Math.sqrt(o.teinte[k]))) < o.ecart) vire[i] = 1;
      }
    }
    let indices: Uint16Array | Uint32Array = m.indices;
    if (listes.length) indices = Uint16Array.from([...m.indices].filter((_, i, t) => { const f = i - (i % 3); return !(vire[t[f]] && vire[t[f + 1]] && vire[t[f + 2]]); }));
    return { ...envoyer(m, poids, indices, visage), perso: id };
  }

  let vp: Mat = ID, oeil = [0, 1.4, 9];
  const zone = [1, 1];
  function tailler(l: number, h: number) {
    if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
  }
  /**
   * La caméra vise (0, `vise`, 0) de loin et dessine dans un coin de `l` par `h` pixels de la toile ; `cadre` : la hauteur du monde que
   * l'on voit ; `dx` : l'image décalée, en demi-largeurs.
   */
  function viser(l: number, h: number, cadre: number, vise: number, hauteur = 0.16, dx = 0) {
    zone[0] = l; zone[1] = h;
    const f = 5.2, dist = (cadre * f) / 2, asp = l / h;
    const pres = 1, loin = dist + 12;
    const P: Mat = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (loin + pres) / (pres - loin), -1, 0, 0, (2 * loin * pres) / (pres - loin), 0]);
    P[8] = -dx;
    vp = suite(P, translation(0, 0, -dist), tourX(hauteur), translation(0, -vise, 0));
    oeil = [0, vise + dist * Math.sin(hauteur), dist * Math.cos(hauteur)];
  }

  function dessiner(objets: Dessin[], ombres: Ombre[], tour: number) {
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, zone[0], zone[1]);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.enable(gl!.DEPTH_TEST);
    const T = tourY(tour), VT = mul(vp, T);
    gl!.useProgram(p);
    gl!.uniformMatrix4fv(U.vp, false, vp);
    gl!.uniform3fv(U.oeil, oeil);
    gl!.uniform1f(U.cy, C);
    for (const d of objets) {
      const m = d.m;
      if (d.humeur) m.visage?.vivre(d.humeur);
      gl!.uniform1f(U.ek, m.ek);
      gl!.uniform1f(U.portee, m.portee);
      gl!.uniform1f(U.perso, m.perso ? 1 : 0);
      gl!.uniform1f(U.flash, d.flash ?? 0);
      gl!.uniform1f(U.fondu, d.fondu ?? 0);
      gl!.uniform1f(U.opaque, d.opaque ?? 1);
      gl!.uniformMatrix4fv(U.monde, false, d.fond ? d.monde : mul(T, d.monde));
      const os = d.os ?? IMMOBILE, plat = new Float32Array(16 * PIECES);
      for (let i = 0; i < PIECES; i++) plat.set(os[i] ?? ID, i * 16);
      gl!.uniformMatrix4fv(U.os, false, plat);
      gl!.uniform3fv(U.L, tourner(L, (d.fond ? 0 : tour) + (d.lacet ?? 0), R));
      gl!.bindVertexArray(m.vao);
      gl!.drawElements(gl!.TRIANGLES, m.nb, gl!.UNSIGNED_SHORT, 0);
    }
    gl!.useProgram(sol!.p);
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    gl!.depthMask(false);
    gl!.uniformMatrix4fv(sol!.U.vp, false, VT);
    gl!.bindVertexArray(carre);
    for (const o of ombres) {
      gl!.uniform4f(sol!.U.ou, o.x, o.y + 0.012, o.z, o.r);
      gl!.uniform1f(sol!.U.prof, o.prof ?? o.r);
      gl!.uniform1f(sol!.U.force, o.force ?? 0.6);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    }
    gl!.depthMask(true);
    gl!.disable(gl!.BLEND);
    gl!.bindVertexArray(null);
  }
  /** Où tombe un point du plateau dans l'image (0 à 1, depuis le haut à gauche). */
  function projeter(x: number, y: number, z: number, tour: number) {
    const m = mul(vp, tourY(tour)), w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2];
  }
  return { gl, objet, figurine, tailler, projeter, viser, dessiner, perdue: () => gl.isContextLost() };
}
export type Cabine = NonNullable<ReturnType<typeof creerCabine>>;

/** Où est la figurine, d'après son geste : la matrice du corps et celles des membres (bras, jambes, tête). */
export function poserFigurine(id: string, g: Geste, y0: number) {
  const a = articulations(id), { bras, leve = 1 } = MORPHOLOGIES[id], milieu = 0.95 * g.pivot * (id === "nain" ? 0.7 : 1);
  const monde = suite(
    translation(g.x, y0 + g.y, g.z), tourY(g.ry * RAD), translation(0, milieu, 0), tourZ(g.rz * RAD), tourX(g.rx * RAD), translation(0, -milieu, 0),
    echelle(g.s * (1 - g.ecrase / 2), g.s * (1 + g.ecrase), g.s * (1 - g.ecrase / 2)),
  );
  const autour = ([x, y, z]: readonly number[], m: Mat) => suite(translation(x, y, z), m, translation(-x, -y, -z));
  const hanche = [0, a.hanche, 0];
  const os = [
    ID,
    bras?.d ? autour(bras.d[0], tourZ(-g.bD * leve * RAD)) : ID,
    bras?.g ? autour(bras.g[0], tourZ(g.bG * leve * RAD)) : ID,
    autour(hanche, tourX(-g.jD * RAD)),
    autour(hanche, tourX(-g.jG * RAD)),
    autour([0, a.cou, 0], suite(tourY(g.ty * RAD), tourX(g.tx * RAD), tourZ(g.tz * RAD))),
  ];
  return { monde, os, tete: os[5] };
}

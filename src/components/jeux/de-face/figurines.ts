/**
 * Les figurines du site dans un décor vu de face (moteur.ts) : en entier, elles marchent et se tournent ; ou la tête seule
 * (public/bande/visages/tetes/, faite par docs/design/expressions/nus-tetes.mjs), avec le même visage qui vit.
 */
import type { Humeur, Preparateur, VisageJeu } from "@/components/figurines/visage-jeu";
import type { Proportions } from "@/lib/figurines-animees";
import type { P3 } from "../ville3d/briques";
import { deballer, lumiere, tourner } from "../figurines3d";
import type { Matrice } from "../plein-jour/matrices";
import { compiler, type Programme } from "../plein-jour/programme";
import { VIDE } from "./moteur";

export type ModeleDeFace = { vao: WebGLVertexArrayObject; nb: number; echelle: number; portee: number; bas: number; haut: number; visage?: VisageJeu };
export type FigurineDeFace = {
  modele: ModeleDeFace;
  proportions: Proportions;
  /** En entier : ses pieds. Tête seule : le milieu de la tête. */
  x: number;
  y: number;
  z: number;
  taille: number;
  /** Un modèle de tête seule : `taille` est alors le rayon de la tête. */
  tete?: boolean;
  lacet?: number;
  tangage?: number;
  roulis?: number;
  /** La hauteur autour de laquelle elle bascule. */
  pivotY?: number;
  /** Les jambes, en radians. */
  jA?: number;
  jB?: number;
  ecrase?: number;
  /** La tête tournée vers le côté. */
  regard?: number;
  flash?: number;
  teinte?: P3;
  /** La lumière qui souligne ses bords. */
  bord?: P3;
  sansOmbre?: boolean;
  humeur?: Humeur;
};

const CORPS = `
uniform float echelle,pied,cou,hanche,tete,corps,larg,jA,jB,ecrase,regard,taille;uniform vec2 prof;uniform vec3 pos,pivotC;uniform mat3 rot;uniform mat4 VP;
vec3 pivot(vec3 q,float a){float y=q.y-hanche,cs=cos(a),sn=sin(a);return vec3(q.x,hanche+q.z*sn+y*cs,q.z*cs-y*sn);}
vec3 pivotN(vec3 q,float a){float cs=cos(a),sn=sin(a);return vec3(q.x,q.z*sn+q.y*cs,q.z*cs-q.y*sn);}
vec3 bouger(vec3 p,inout vec3 o){vec3 q=p*echelle;
 float wl=(1.-smoothstep(hanche-.1,hanche+.02,q.y))*(1.-smoothstep(larg,larg+.1,abs(q.x)))*smoothstep(prof.x-.08,prof.x,q.z)*(1.-smoothstep(prof.y,prof.y+.08,q.z)),wA=wl*smoothstep(-.03,.05,q.x),wB=wl*(1.-smoothstep(-.05,.03,q.x));
 q+=(pivot(q,-jA)-q)*wA+(pivot(q,-jB)-q)*wB;o+=(pivotN(o,-jA)-o)*wA+(pivotN(o,-jB)-o)*wB;
 float wt=smoothstep(cou-.05,cou+.05,q.y),nc=pied+(cou-pied)*corps;vec3 b=vec3(q.x*corps,pied+(q.y-pied)*corps,q.z*corps);
 float sr=sin(regard),kr=cos(regard);vec3 hq=vec3(q.x*kr+q.z*sr,q.y,-q.x*sr+q.z*kr),h=vec3(hq.x*tete,nc+(hq.y-cou)*tete,hq.z*tete);
 q=mix(b,h,wt);q.y-=pied;q.y*=1.+ecrase;q.xz*=1.-ecrase*.5;o=rot*o;return pos+rot*(q*taille-pivotC);}`;
const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;
uniform float portee;uniform vec3 L[9];out vec3 N,D,W;out vec4 C;out float V,J;${CORPS}
void main(){vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);W=bouger(p,o);N=o;C=vec4(c.rgb*c.rgb,c.a*2.);
 float h[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);D=vec3(0);for(int i=0;i<9;i++)D+=h[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);J=l2.y;gl_Position=VP*vec4(W,1);}`;
const SOMMET_OMBRE = `#version 300 es
layout(location=0)in vec3 p;${CORPS}
void main(){vec3 o=vec3(0);gl_Position=VP*vec4(bouger(p,o),1);}`;
const PIXEL = `#version 300 es
precision highp float;in vec3 N,D,W;in vec4 C;in float V,J;uniform float flash;uniform vec3 teinte,oeil,bord;out vec4 s;
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
void main(){if(J<0.)discard;vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil);float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.58*teinte;c+=bord*pow(clamp(1.+dot(v,n),0.,1.),3.)*smoothstep(-.4,.5,n.y);c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;c=mix(c,vec3(1),flash);
 s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;

/** Une tête seule ne se plie pas : tout est au-dessus du cou, à sa taille. */
const COU_TETE = -9;
/** Le milieu de la tête, dans le repère du modèle. */
const milieu = (r: Proportions) => r.cou + r.hr * 0.98;
/** La hauteur d'une figurine en entier, pour une taille de 1. */
export const hauteurDe = (m: ModeleDeFace, r: Proportions) => (r.cou - m.bas) * r.corps + (m.haut - r.cou) * r.tete;
/** Le milieu de la tête d'une figurine en entier, au-dessus de ses pieds, pour une taille de 1. */
export const teteDe = (m: ModeleDeFace, r: Proportions) => (r.cou - m.bas) * r.corps + r.hr * 0.98 * r.tete;

function rotation(lacet: number, tangage: number, roulis: number) {
  const a = Math.cos(lacet);
  const b = Math.sin(lacet);
  const c = Math.cos(tangage);
  const d = Math.sin(tangage);
  const e = Math.cos(roulis);
  const f = Math.sin(roulis);
  return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]);
}

export function creerFigurines(gl: WebGL2RenderingContext, reflet: P3) {
  const P = { figurine: compiler(gl, SOMMET, PIXEL), ombre: compiler(gl, SOMMET_OMBRE, VIDE) };
  const L = lumiere(reflet);
  const R = new Float32Array(27);

  async function charger(adresse: string, { arret, visage: preparer }: { arret?: AbortSignal; visage?: Preparateur } = {}): Promise<ModeleDeFace> {
    const r = await fetch(adresse, { signal: arret });
    if (!r.ok) throw new Error(`Modèle introuvable : ${adresse}`);
    const lu = await deballer(await r.arrayBuffer());
    const visage = (await preparer?.(lu)) ?? undefined;
    arret?.throwIfAborted();
    const m = visage?.maillage ?? lu;
    const echelle = m.echelle / 2047;
    let bas = 1e9;
    let haut = -1e9;
    for (let i = 0; i < m.n; i++) {
      const y = m.points[i * 4 + 1] * echelle;
      bas = Math.min(bas, y);
      haut = Math.max(haut, y);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const tampon = (d: ArrayBufferView, cible: number = gl.ARRAY_BUFFER) => {
      const b = gl.createBuffer();
      gl.bindBuffer(cible, b);
      gl.bufferData(cible, d as BufferSource, visage && cible === gl.ARRAY_BUFFER ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      return b;
    };
    const champ = (i: number, nb: number, type: number, normalise: boolean, pas: number, debut: number) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, normalise, pas, debut);
    };
    const points = tampon(m.points);
    champ(0, 3, gl.SHORT, false, 8, 0);
    const reste = tampon(m.reste);
    champ(1, 2, gl.BYTE, true, 12, 0);
    champ(3, 4, gl.BYTE, true, 12, 2);
    champ(4, 4, gl.BYTE, true, 12, 6);
    champ(5, 2, gl.BYTE, true, 12, 10);
    const couleurs = tampon(m.couleurs);
    champ(2, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    tampon(m.indices, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    visage?.brancher(gl, [points, reste, couleurs]);
    return { vao, nb: m.indices.length, echelle, portee: (m.portee * 127) / 63, bas, haut, visage };
  }

  function poser({ u }: Programme, f: FigurineDeFace) {
    const { modele: m, proportions: r, tete } = f;
    const lacet = f.lacet ?? 0;
    const taille = tete ? f.taille / r.hr : f.taille;
    const pivot = tete ? milieu(r) * taille : (f.pivotY ?? 0);
    gl.uniform1f(u.echelle, m.echelle);
    gl.uniform1f(u.pied, tete ? 0 : m.bas);
    gl.uniform1f(u.cou, tete ? COU_TETE : r.cou);
    gl.uniform1f(u.hanche, tete ? COU_TETE : r.hanche);
    gl.uniform1f(u.tete, tete ? 1 : r.tete);
    gl.uniform1f(u.corps, tete ? 1 : r.corps);
    gl.uniform1f(u.larg, r.larg);
    gl.uniform2f(u.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
    for (const k of ["jA", "jB", "ecrase", "regard"] as const) gl.uniform1f(u[k], f[k] ?? 0);
    gl.uniform1f(u.taille, taille);
    gl.uniform3f(u.pivotC, 0, pivot, 0);
    gl.uniform3f(u.pos, f.x, f.y + (tete ? 0 : pivot), f.z);
    gl.uniformMatrix3fv(u.rot, false, rotation(lacet, f.tangage ?? 0, f.roulis ?? 0));
    if (u.L) {
      gl.uniform1f(u.portee, m.portee);
      gl.uniform1f(u.flash, f.flash ?? 0);
      gl.uniform3fv(u.teinte, f.teinte ?? [1, 1, 1]);
      gl.uniform3fv(u.bord, f.bord ?? [0, 0, 0]);
      gl.uniform3fv(u.L, tourner(L, lacet, R));
    }
    gl.bindVertexArray(m.vao);
    gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
  }

  return {
    charger,
    ombrer(LVP: Matrice, liste: readonly FigurineDeFace[]) {
      gl.useProgram(P.ombre.p);
      gl.uniformMatrix4fv(P.ombre.u.VP, false, LVP);
      for (const f of liste) if (!f.sansOmbre) poser(P.ombre, f);
    },
    dessiner(VP: Matrice, oeil: P3, liste: readonly FigurineDeFace[]) {
      gl.useProgram(P.figurine.p);
      gl.uniformMatrix4fv(P.figurine.u.VP, false, VP);
      gl.uniform3fv(P.figurine.u.oeil, oeil);
      for (const f of liste) {
        if (f.humeur) f.modele.visage?.vivre(f.humeur);
        gl.useProgram(P.figurine.p);
        poser(P.figurine, f);
      }
    },
  };
}

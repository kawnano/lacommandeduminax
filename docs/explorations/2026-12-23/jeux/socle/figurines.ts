/**
 * Les figurines des prototypes : celles des décors en plein jour (src/components/jeux/plein-jour/figurines.ts), avec en plus la tête seule
 * qui roule dans tous les sens, le corps qui l'a perdue, la matière de statue, et les lampes de la nuit.
 */
import { ouvrirModele, type Humeur, type Preparateur, type VisageJeu } from "@/components/figurines/visage-jeu";
import type { Proportions } from "@/lib/figurines-animees";
import { lumiere, tourner } from "@/components/jeux/figurines3d";
import { IDENTITE, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { compiler } from "@/components/jeux/plein-jour/programme";
import type { Programme } from "@/components/jeux/plein-jour/programme";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { LAMPES } from "./lampes";

export type ModeleFigurine = { vao: WebGLVertexArrayObject; nb: number; echelle: number; portee: number; bas: number; haut: number; visage?: VisageJeu };

export type PoseFigurine = {
  modele: ModeleFigurine;
  proportions: Proportions;
  /** Où sont les pieds, dans le repère du support. */
  x: number;
  y: number;
  z: number;
  taille: number;
  /** Tournée vers `lacet`, basculée en avant de `tangage`, penchée de côté de `roulis`. */
  lacet?: number;
  tangage?: number;
  roulis?: number;
  /** Les jambes, en radians. */
  jA?: number;
  jB?: number;
  ecrase?: number;
  regard?: number;
  teinte?: readonly [number, number, number];
  /** Le support qui la porte. */
  parent?: Matrice;
  sansOmbre?: boolean;
  /** Ce que dit son visage. */
  humeur?: Humeur;
  /** Un modèle de tête seule : `taille` est alors le rayon de la tête, et `x, y, z` son milieu. */
  tete?: boolean;
  /** Tournée dans tous les sens (3 x 3, colonnes d'abord), à la place de lacet, tangage et roulis. */
  tour?: Float32Array;
  /** Le corps qui a perdu sa tête. */
  sansTete?: boolean;
  /** De 0 (elle-même) à 1 (une statue de marbre). */
  marbre?: number;
  /** La couleur de la pierre. */
  pierre?: readonly [number, number, number];
  /** Un éclair blanc (0 à 1). */
  flash?: number;
  /** Agrandir ou rétrécir la tête (1 : comme d'habitude). */
  grosseTete?: number;
};

/** L'air de la scène, pour fondre les figurines au loin et les mettre à l'ombre. */
export type Air = { brume: readonly number[]; densite: number; debut: number; LVP: Matrice; allumer: (u: Programme["u"]) => void; air?: readonly [P3, P3] };

const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;
uniform float echelle,portee,pied,cou,hanche,tete,corps,jA,jB,ecrase,regard,taille,larg;uniform vec2 prof;
uniform mat4 vp,parent;uniform mat3 rot;uniform vec3 pos,pivotC,L[9];
out vec3 N,D,W;out vec4 C;out float V,J;
vec3 pivot(vec3 q,float a){float y=q.y-hanche,cs=cos(a),sn=sin(a);return vec3(q.x,hanche+q.z*sn+y*cs,q.z*cs-y*sn);}
vec3 pivotN(vec3 q,float a){float cs=cos(a),sn=sin(a);return vec3(q.x,q.z*sn+q.y*cs,q.z*cs-q.y*sn);}
void main(){
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);
 vec3 q=p*echelle;
 float wl=(1.-smoothstep(hanche-.1,hanche+.02,q.y))*(1.-smoothstep(larg,larg+.1,abs(q.x)))*smoothstep(prof.x-.08,prof.x,q.z)*(1.-smoothstep(prof.y,prof.y+.08,q.z));
 float wA=wl*smoothstep(-.03,.05,q.x),wB=wl*(1.-smoothstep(-.05,.03,q.x));
 q+=(pivot(q,-jA)-q)*wA+(pivot(q,-jB)-q)*wB;o+=(pivotN(o,-jA)-o)*wA+(pivotN(o,-jB)-o)*wB;
 float wt=smoothstep(cou-.05,cou+.05,q.y),nc=pied+(cou-pied)*corps;
 vec3 b=vec3(q.x*corps,pied+(q.y-pied)*corps,q.z*corps);
 float sr=sin(regard),kr=cos(regard);vec3 hq=vec3(q.x*kr+q.z*sr,q.y,-q.x*sr+q.z*kr);
 vec3 h=vec3(hq.x*tete,nc+(hq.y-cou)*tete,hq.z*tete);
 q=mix(b,h,wt);q.y-=pied;
 q.y*=1.+ecrase;q.xz*=1.-ecrase*.5;
 W=(parent*vec4(pos+rot*(q*taille-pivotC),1)).xyz;N=mat3(parent)*(rot*o);
 C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);J=l2.y;D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 gl_Position=vp*vec4(W,1);
}`;
const PIXEL = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 N,D,W;in vec4 C;in float V,J;uniform float ombre,marbre,flash;uniform vec3 teinte,oeil,brume,airO,airS,pierre;uniform float densite,debut;uniform highp sampler2DShadow carte;uniform mat4 LVP;out vec4 s;${LAMPES}
float aLOmbre(vec3 w,vec3 n){vec4 l=LVP*vec4(w+n*.06,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.)return 1.;u.z-=.0012;const float d=1.2/2048.;return (texture(carte,u)+texture(carte,u+vec3(d,d,0))+texture(carte,u+vec3(-d,d,0))+texture(carte,u+vec3(d,-d,0))+texture(carte,u+vec3(-d,-d,0)))*.2;}
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
void main(){if(ombre>0.){s=vec4(1);return;}
 if(J<0.)discard;
 vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil);vec3 K=C.rgb;float g=C.a;if(marbre>0.){float l=dot(K,vec3(.3,.55,.15)),ve=sin(W.x*5.+sin(W.y*4.+W.z*3.)*2.2);K=mix(K,pierre*mix(.42,.95,sqrt(l))*(1.-.14*smoothstep(.82,1.,ve)),marbre);g=mix(min(g,1.),.62,marbre);}float f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=K*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=K*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.64*mix(airO,airS,aLOmbre(W,n));c+=K*lampes(W,n)*.8;c*=teinte;
 c=mix(brume,c,exp(-max(length(W-oeil)-debut,0.)*densite));
 c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;c=mix(c,vec3(1),flash);
 s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;

/** Tournée vers `lacet`, basculée de `tangage`, penchée de `roulis` : 3 x 3, colonnes d'abord. */
function rotation(lacet: number, tangage: number, roulis: number) {
  const a = Math.cos(lacet);
  const b = Math.sin(lacet);
  const c = Math.cos(tangage);
  const d = Math.sin(tangage);
  const e = Math.cos(roulis);
  const f = Math.sin(roulis);
  return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]);
}

/** Le produit de deux rotations 3 x 3 (colonnes d'abord). */
export function produit3(a: Float32Array, b: Float32Array): Float32Array {
  const o = new Float32Array(9);
  for (let c = 0; c < 3; c++) for (let l = 0; l < 3; l++) o[c * 3 + l] = a[l] * b[c * 3] + a[3 + l] * b[c * 3 + 1] + a[6 + l] * b[c * 3 + 2];
  return o;
}
/** La rotation d'un angle autour d'un axe (de longueur 1). */
export function autour([x, y, z]: P3, a: number): Float32Array {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const k = 1 - c;
  return new Float32Array([c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k]);
}

/** La lumière du studio vue par une figurine tournée dans tous les sens : les harmoniques passent dans son repère. */
function tournerTout(L: Float32Array, r: Float32Array, R: Float32Array) {
  const c1 = 1 / Math.sqrt(3);
  for (let v = 0; v < 3; v++) {
    const g = (i: number) => L[i * 3 + v];
    R[v] = g(0);
    const l = [g(3), g(1), g(2)];
    const t = (i: number) => r[i * 3] * l[0] + r[i * 3 + 1] * l[1] + r[i * 3 + 2] * l[2];
    R[9 + v] = t(0);
    R[3 + v] = t(1);
    R[6 + v] = t(2);
    const Q = [
      [-g(6) * c1 + g(8), g(4), g(7)],
      [g(4), -g(6) * c1 - g(8), g(5)],
      [g(7), g(5), 2 * g(6) * c1],
    ];
    const q = (i: number, j: number) => {
      let s = 0;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += r[i * 3 + a] * Q[a][b] * r[j * 3 + b];
      return s;
    };
    R[12 + v] = q(0, 1);
    R[15 + v] = q(1, 2);
    R[21 + v] = q(0, 2);
    R[18 + v] = q(2, 2) / (2 * c1);
    R[24 + v] = (q(0, 0) - q(1, 1)) / 2;
  }
  return R;
}

/** Une tête seule ne se plie pas : tout est au-dessus du cou. */
const COU_TETE = -9;

/** Pour les essais. */
export const _tournerTout = tournerTout;

export function creerFigurines(gl: WebGL2RenderingContext) {
  const { p, u } = compiler(gl, SOMMET, PIXEL);
  const L = lumiere([0.58, 0.55, 0.47]);
  const R = new Float32Array(27);

  async function charger(adresse: Parameters<typeof ouvrirModele>[1], signal?: AbortSignal, preparer?: Preparateur): Promise<ModeleFigurine> {
    const { m, visage } = await ouvrirModele(gl, adresse, preparer, signal);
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
    const champ = (i: number, nb: number, type: number, norm: boolean, pas: number, debut: number) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, norm, pas, debut);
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

  /** Dessine les figurines ; sans `air`, seulement leur ombre (dans la carte des ombres). */
  function dessiner(vp: Matrice, oeil: readonly number[], liste: readonly PoseFigurine[], air?: Air) {
    gl.useProgram(p);
    gl.uniformMatrix4fv(u.vp, false, vp);
    gl.uniform3fv(u.oeil, oeil);
    gl.uniform1f(u.ombre, air ? 0 : 1);
    gl.uniform1i(u.carte, 0);
    if (air) {
      gl.uniform3fv(u.brume, air.brume);
      gl.uniform1f(u.densite, air.densite);
      gl.uniform1f(u.debut, air.debut);
      gl.uniformMatrix4fv(u.LVP, false, air.LVP);
      air.allumer(u);
      gl.uniform3fv(u.airO, air.air?.[0] ?? [0.62, 0.66, 0.78]);
      gl.uniform3fv(u.airS, air.air?.[1] ?? [1.05, 1, 0.94]);
    }
    for (const f of liste) {
      if (!air && f.sansOmbre) continue;
      const { modele: m, proportions: r } = f;
      const lacet = f.lacet ?? 0;
      if (air && f.humeur) m.visage?.vivre(f.humeur);
      gl.uniform1f(u.echelle, m.echelle);
      gl.uniform1f(u.portee, m.portee);
      const seule = f.tete;
      const taille = seule ? f.taille / r.hr : f.taille;
      gl.uniform1f(u.pied, seule ? 0 : m.bas);
      gl.uniform1f(u.cou, seule ? COU_TETE : r.cou);
      gl.uniform1f(u.hanche, seule ? COU_TETE : r.hanche);
      gl.uniform1f(u.tete, seule ? 1 : f.sansTete ? 0.001 : r.tete * (f.grosseTete ?? 1));
      gl.uniform1f(u.corps, seule ? 1 : r.corps);
      gl.uniform1f(u.larg, r.larg);
      gl.uniform3f(u.pivotC, 0, seule ? (r.cou + r.hr * 0.98) * taille : 0, 0);
      if (air) {
        gl.uniform1f(u.marbre, f.marbre ?? 0);
        gl.uniform3fv(u.pierre, f.pierre ?? [0.8, 0.8, 0.84]);
        gl.uniform1f(u.flash, f.flash ?? 0);
      }
      gl.uniform2f(u.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
      for (const k of ["jA", "jB", "ecrase", "regard"] as const) gl.uniform1f(u[k], f[k] ?? 0);
      gl.uniform1f(u.taille, taille);
      gl.uniform3fv(u.teinte, f.teinte ?? [1, 1, 1]);
      gl.uniform3f(u.pos, f.x, f.y, f.z);
      gl.uniformMatrix4fv(u.parent, false, f.parent ?? IDENTITE);
      gl.uniformMatrix3fv(u.rot, false, f.tour ?? rotation(lacet, f.tangage ?? 0, f.roulis ?? 0));
      if (air) gl.uniform3fv(u.L, f.tour ? tournerTout(L, f.tour, R) : tourner(L, lacet, R));
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindVertexArray(null);
  }

  return { charger, dessiner };
}

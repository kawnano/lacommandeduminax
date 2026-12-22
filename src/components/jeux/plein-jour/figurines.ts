/**
 * Les figurines 3D du site (public/bande/corps) posées dans une scène en plein jour : le modèle, la lumière et les proportions sont
 * ceux de ../figurines3d.ts, avec en plus une caméra libre, une bascule du corps, un support qui bouge (`parent` : un wagon, une poutre)
 * et l'ombre portée du soleil. Mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */
import type { Humeur, Preparateur, VisageJeu } from "@/components/figurines/visage-jeu";
import type { Proportions } from "@/lib/figurines-animees";
import { deballer, lumiere, tourner } from "../figurines3d";
import { IDENTITE, type Matrice } from "./matrices";
import { compiler } from "./programme";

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
};

/** L'air de la scène, pour fondre les figurines au loin et les mettre à l'ombre. */
export type Air = { brume: readonly number[]; densite: number; debut: number; LVP: Matrice };

const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;
uniform float echelle,portee,pied,cou,hanche,tete,corps,jA,jB,ecrase,regard,taille,larg;uniform vec2 prof;
uniform mat4 vp,parent;uniform mat3 rot;uniform vec3 pos,L[9];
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
 W=(parent*vec4(pos+rot*(q*taille),1)).xyz;N=mat3(parent)*(rot*o);
 C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);J=l2.y;D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 gl_Position=vp*vec4(W,1);
}`;
const PIXEL = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 N,D,W;in vec4 C;in float V,J;uniform float ombre;uniform vec3 teinte,oeil,brume;uniform float densite,debut;uniform highp sampler2DShadow carte;uniform mat4 LVP;out vec4 s;
float aLOmbre(vec3 w,vec3 n){vec4 l=LVP*vec4(w+n*.06,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.)return 1.;u.z-=.0012;const float d=1.2/2048.;return (texture(carte,u)+texture(carte,u+vec3(d,d,0))+texture(carte,u+vec3(-d,d,0))+texture(carte,u+vec3(d,-d,0))+texture(carte,u+vec3(-d,-d,0)))*.2;}
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
void main(){if(ombre>0.){s=vec4(1);return;}
 if(J<0.)discard;
 vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil);float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.64*teinte*mix(vec3(.62,.66,.78),vec3(1.05,1.,.94),aLOmbre(W,n));
 c=mix(brume,c,exp(-max(length(W-oeil)-debut,0.)*densite));
 c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;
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

export function creerFigurines(gl: WebGL2RenderingContext) {
  const { p, u } = compiler(gl, SOMMET, PIXEL);
  const L = lumiere([0.58, 0.55, 0.47]);
  const R = new Float32Array(27);

  async function charger(adresse: string, signal?: AbortSignal, preparer?: Preparateur): Promise<ModeleFigurine> {
    const r = await fetch(adresse, { signal });
    if (!r.ok) throw new Error(`Modèle introuvable : ${adresse}`);
    const lu = await deballer(await r.arrayBuffer());
    const visage = (await preparer?.(lu)) ?? undefined;
    signal?.throwIfAborted();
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
    }
    for (const f of liste) {
      if (!air && f.sansOmbre) continue;
      const { modele: m, proportions: r } = f;
      const lacet = f.lacet ?? 0;
      if (air && f.humeur) m.visage?.vivre(f.humeur);
      gl.uniform1f(u.echelle, m.echelle);
      gl.uniform1f(u.portee, m.portee);
      gl.uniform1f(u.pied, m.bas);
      for (const k of ["cou", "hanche", "tete", "corps", "larg"] as const) gl.uniform1f(u[k], r[k]);
      gl.uniform2f(u.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
      for (const k of ["jA", "jB", "ecrase", "regard"] as const) gl.uniform1f(u[k], f[k] ?? 0);
      gl.uniform1f(u.taille, f.taille);
      gl.uniform3fv(u.teinte, f.teinte ?? [1, 1, 1]);
      gl.uniform3f(u.pos, f.x, f.y, f.z);
      gl.uniformMatrix4fv(u.parent, false, f.parent ?? IDENTITE);
      gl.uniformMatrix3fv(u.rot, false, rotation(lacet, f.tangage ?? 0, f.roulis ?? 0));
      if (air) gl.uniform3fv(u.L, tourner(L, lacet, R));
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindVertexArray(null);
  }

  return { charger, dessiner };
}

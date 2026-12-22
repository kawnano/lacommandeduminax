/**
 * Le moteur des décors de nuit en volumes, en WebGL direct (aucune bibliothèque) : la lune et ses ombres, les lanternes,
 * le ciel, la brume, et les figurines du site (public/bande/corps) posées dans la même scène, caméra en perspective.
 * Le dessin des figurines reprend src/components/jeux/figurines3d.ts. Mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */
import { logiciel } from "../carte-graphique";
import type { Proportions } from "@/lib/figurines-animees";
import type { Humeur, Preparateur, VisageJeu } from "@/components/figurines/visage-jeu";
import { deballer, lumiere, tourner } from "../figurines3d";
import type { Maille, P3 } from "./briques";

// --- Petites matrices (colonnes d'abord) ---------------------------------------------------------
const mul = (a: Matrice, b: Matrice): Matrice => {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
  return r;
};
const perspective = (tx: number, ty: number, pres: number, loin: number) =>
  new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, (loin + pres) / (pres - loin), -1, 0, 0, (2 * loin * pres) / (pres - loin), 0]);
const ortho = (hx: number, hy: number, pres: number, loin: number) =>
  new Float32Array([1 / hx, 0, 0, 0, 0, 1 / hy, 0, 0, 0, 0, -2 / (loin - pres), 0, 0, 0, -(loin + pres) / (loin - pres), 1]);
const norme = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const croix = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sca = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const regarder = (oeil: P3, cible: P3, haut: P3) => {
  const z = norme([oeil[0] - cible[0], oeil[1] - cible[1], oeil[2] - cible[2]]),
    x = norme(croix(haut, z)),
    y = croix(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -sca(x, oeil), -sca(y, oeil), -sca(z, oeil), 1]);
};
/** Placer un objet : position, rotation autour de z puis de y, échelle. */
export const placer = (x: number, y: number, z: number, rz = 0, ry = 0, sx = 1, sy = sx, sz = sx): Matrice => {
  const cz = Math.cos(rz),
    s = Math.sin(rz),
    cy = Math.cos(ry),
    sn = Math.sin(ry);
  return new Float32Array([cz * cy * sx, s * cy * sx, -sn * sx, 0, -s * sy, cz * sy, 0, 0, cz * sn * sz, s * sn * sz, cy * sz, 0, x, y, z, 1]);
};
const UNITE = placer(0, 0, 0);
const LUNE = norme([-0.52, 0.74, 0.62]); // d'où vient la lumière : en haut à gauche, devant

// --- Les programmes --------------------------------------------------------------------------------
const NB_LAMPES = 8;
const ACES = `vec3 fin(vec3 c){c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}`;
const PLI = `
 // Un tissu ou une corde : il ondule (n.w) et plie sous les pieds (pli : x, creux, largeur).
 w.x+=n.w*sin(t*1.6+w.x*.9+w.y*.7)*.11;w.z+=n.w*sin(t*2.1+w.x*1.7)*.09;
 w.y-=pli.y*exp(-pow((w.x-pli.x)/pli.z,2.));`;
const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;
uniform mat4 VP,M;uniform float t;uniform vec3 pli;out vec3 W,N;out vec4 C,E;
void main(){vec4 w=M*vec4(p,1);${PLI}
 W=w.xyz;N=mat3(M)*n.xyz;C=c;E=e;gl_Position=VP*w;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 W,N;in vec4 C,E;out vec4 s;
uniform mat4 LVP;uniform sampler2DShadow ombre;uniform vec3 oeil,lune,lumLune,ciel,sol,brume,loin;uniform float hBrume,braise;
uniform vec4 lampes[${NB_LAMPES}];uniform vec3 lampesC[${NB_LAMPES}];
${ACES}
float aLOmbre(vec3 w,vec3 n){vec3 q=w+n*.05;vec4 l=LVP*vec4(q,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 1.;u.z-=.0009;float r=0.;const float d=1.3/2048.;
 r+=texture(ombre,u);r+=texture(ombre,u+vec3(d,d*.4,0));r+=texture(ombre,u+vec3(-d,-d*.4,0));r+=texture(ombre,u+vec3(-d*.4,d,0));r+=texture(ombre,u+vec3(d*.4,-d,0));return r*.2;}
void main(){
 vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(oeil-W),a=C.rgb*C.rgb;float ao=E.g,nl=max(dot(n,lune),0.);
 float o=nl>0.?aLOmbre(W,n):0.;
 vec3 L=lumLune*nl*o+mix(sol,ciel,n.y*.5+.5)*ao;
 for(int i=0;i<${NB_LAMPES};i++){vec3 d=lampes[i].xyz-W;float r=length(d),k=max(1.-r/lampes[i].w,0.);L+=lampesC[i]*k*k*(.35+.65*max(dot(n,d/r),0.));}
 float f=pow(1.-max(dot(n,v),0.),4.);vec3 h=normalize(v+lune);
 vec3 c=a*L+(lumLune*pow(max(dot(n,h),0.),mix(12.,70.,C.a))*o*.35+ciel*f*1.3)*C.a*ao;
 c+=a*E.r*3.2*braise;
 // L'œil reste sur la course : ce qui est loin ou sur les côtés s'assombrit dans la couleur de la nuit.
 float p=smoothstep(-.9,-9.,W.z);c=mix(c,loin,p*.78*(1.-E.r*.5));float mur=smoothstep(-1.25,-1.5,W.z);c=mix(c,loin*.75,mur*.27*(1.-E.r*.6))*mix(1.,.86,mur);
 c*=mix(1.,.46,smoothstep(5.02,5.9,abs(W.x)))*mix(1.,.6,smoothstep(6.,13.,abs(W.x)));
 c=mix(c,brume,smoothstep(hBrume+3.2,hBrume-.8,W.y+sin(W.x*.8+W.z)*.4)*.92);
 s=vec4(fin(c),1.);}`;
const VS_OMBRE = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;uniform mat4 VP,M;uniform float t;uniform vec3 pli;
void main(){vec4 w=M*vec4(p,1);${PLI}
 gl_Position=VP*w;}`;
const FS_VIDE = `#version 300 es
precision mediump float;void main(){}`;

const CORPS = `
uniform float angle,echelle,portee,pied,cou,hanche,tete,corps,jA,jB,cote,ecrase,penche,regard,taille,larg;uniform vec2 prof;uniform vec3 pos;uniform mat4 VP;
vec3 pivot(vec3 q,float a){float y=q.y-hanche,cs=cos(a),sn=sin(a);return vec3(q.x,hanche+q.z*sn+y*cs,q.z*cs-y*sn);}
vec3 pivotN(vec3 q,float a){float cs=cos(a),sn=sin(a);return vec3(q.x,q.z*sn+q.y*cs,q.z*cs-q.y*sn);}
void bouger(vec3 p,inout vec3 o,out vec3 w){
 vec3 q=p*echelle;
 float wl=(1.-smoothstep(hanche-.1,hanche+.02,q.y))*(1.-smoothstep(larg,larg+.1,abs(q.x)))*smoothstep(prof.x-.08,prof.x,q.z)*(1.-smoothstep(prof.y,prof.y+.08,q.z));
 float s=q.x*cote,wA=wl*smoothstep(-.03,.05,s),wB=wl*(1.-smoothstep(-.05,.03,s));
 q+=(pivot(q,-jA)-q)*wA+(pivot(q,-jB)-q)*wB;o+=(pivotN(o,-jA)-o)*wA+(pivotN(o,-jB)-o)*wB;
 float wt=smoothstep(cou-.05,cou+.05,q.y);float nc=pied+(cou-pied)*corps;
 vec3 b=vec3(q.x*corps,pied+(q.y-pied)*corps,q.z*corps);
 float sr=sin(regard),kr=cos(regard);vec3 hq=vec3(q.x*kr+q.z*sr,q.y,-q.x*sr+q.z*kr);
 vec3 h=vec3(hq.x*tete,nc+(hq.y-cou)*tete,hq.z*tete);
 q=mix(b,h,wt);q.y-=pied;q.y*=1.+ecrase;q.xz*=1.-ecrase*.5;
 float sa=sin(angle),ka=cos(angle);mat3 r=mat3(ka,0,-sa,0,1,0,sa,0,ka);w=r*q;o=r*o;
 // Il se penche autour de son ventre, pas de ses pieds.
 float sp=sin(penche),kp=cos(penche);w.y-=1.2;w.xy=vec2(w.x*kp-w.y*sp,w.x*sp+w.y*kp);w.y+=1.2;o.xy=vec2(o.x*kp-o.y*sp,o.x*sp+o.y*kp);}`;
const VS_FIG = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;
uniform vec3 L[9];out vec3 N,D,W;out vec4 C;out float V,J;${CORPS}
void main(){
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);vec3 w;bouger(p,o,w);
 N=o;W=w;C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);J=l2.y;D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 gl_Position=VP*vec4(pos+w*taille,1);}`;
const VS_FIG_OMBRE = `#version 300 es
layout(location=0)in vec3 p;${CORPS}
void main(){vec3 o=vec3(0),w;bouger(p,o,w);gl_Position=VP*vec4(pos+w*taille,1);}`;
const FS_FIG = `#version 300 es
precision highp float;in vec3 N,D,W;in vec4 C;in float V,J;uniform float flash;uniform vec3 teinte;out vec4 s;
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
void main(){if(J<0.)discard;vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-vec3(0,1.2,7.5));float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.56*teinte;c+=vec3(.45,.6,1.2)*pow(clamp(1.-abs(n.z),0.,1.),2.5)*.32*smoothstep(-.4,.6,n.y-n.x*.6);
 c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;c=mix(c,vec3(1),flash);
 s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;

// Le ciel : dégradé, étoiles, lune, et la ville au loin qui s'enfonce à mesure qu'on monte.
const VS_PLEIN = `#version 300 es
out vec2 u;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=q*2.-1.;gl_Position=vec4(u,.9999,1);}`;
const FS_CIEL = `#version 300 es
precision highp float;in vec2 u;out vec4 s;uniform vec2 demi;uniform float haut,t,aube;uniform vec3 cH,cB;uniform vec2 posLune;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float nuage(vec2 p){return bruit(p)*.5+bruit(p*2.1+3.)*.3+bruit(p*4.3+7.)*.2;}
void main(){vec2 p=u*demi;float y=u.y*.5+.5;vec3 c=mix(cB,cH,pow(y,.8));
 // étoiles
 vec2 g=p*1.5+vec2(0,haut*.035);vec2 i=floor(g),f=fract(g)-.5;float a=h2(i);vec2 d=f-(vec2(h2(i+3.),h2(i+9.))-.5)*.7;
 float e=smoothstep(.07*a+.015,0.,length(d))*step(.55,a)*(.55+.45*sin(t*(1.+a*2.)+a*40.));c+=e*vec3(.8,.88,1.)*(1.-aube*.8)*smoothstep(.1,.6,y);
 // lune
 vec2 m=p-posLune;float r=length(m),R=2.15;float halo=exp(-max(r-R,0.)*.42);c+=vec3(.55,.62,.95)*halo*.34;
 float cr=smoothstep(.55,.72,nuage(m*1.25+4.));vec3 cl=mix(vec3(1.,.965,.86),vec3(.84,.83,.84),cr*.75)*(1.-.16*smoothstep(.2,1.,dot(m/R,normalize(vec2(.7,-.6)))));
 c=mix(c,cl,smoothstep(R+.05,R-.05,r));
 // nuages fins
 float n=nuage(vec2(p.x*.16+t*.012,p.y*.42+haut*.05));c=mix(c,mix(cB,vec3(.62,.64,.9),.45),smoothstep(.52,.82,n)*.4);
 // trois rangs de toits au loin
 for(int k=0;k<3;k++){float q=float(k),ech=1.1+q*.55,dec=-demi.y*.25+(2.-q)*1.9-haut*(.035+.03*q);float x=p.x/ech+q*17.;float b=floor(x),fx=fract(x);
  float H=(h1(b+q*31.)*2.6+.6*step(.6,h1(b+5.+q))*(1.-abs(fx-.5)*2.)*2.)*ech*.7+dec;
  if(p.y<H){vec3 k1=mix(cB*1.05,cH*.75+vec3(.02,.01,.05),.35+q*.25);vec2 w=vec2(fx*6.,(p.y-dec)*3.6);float on=step(.88,h2(floor(w)+b*7.+q*13.))*step(.34,fract(w.x))*step(fract(w.x),.66)*step(.3,fract(w.y))*step(fract(w.y),.75);
   c=mix(k1,vec3(1.,.74,.42),on*.5*step(p.y,H-.5));}}
 s=vec4(c,1);}`;

// La brume : des nappes à plusieurs profondeurs, devant et derrière le Chat.
const VS_NAPPE = `#version 300 es
uniform mat4 VP;uniform float hBrume,z,demiL,bas;out vec3 W;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);W=vec3((q.x*2.-1.)*demiL,mix(bas,hBrume+2.6,q.y),z);gl_Position=VP*vec4(W,1);}`;
const FS_NAPPE = `#version 300 es
precision highp float;in vec3 W;out vec4 s;uniform float hBrume,z,t,force;uniform vec3 brume,crete;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float d=z*.9;vec2 q=vec2(W.x*.33+t*(.16+.05*z)+z*7.,W.y*.45-t*.1);float b=bruit(q)*.6+bruit(q*2.2+5.)*.28+bruit(q*4.7+9.)*.12;
 float y=hBrume+(b-.5)*3.1-W.y+min(0.,-d*.45);float a=smoothstep(-.15,2.4,y)*force;vec3 c=mix(crete,brume,smoothstep(0.,2.6,y));c+=(b-.45)*.16;
 s=vec4(c*a,a);}`;

// Halos, fumée, poussières : des ronds doux toujours face à la caméra.
const VS_ROND = `#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec4 c;layout(location=2)in vec2 k;uniform mat4 VP;out vec2 u;out vec4 C;out float dur;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=q;C=c;dur=k.y;gl_Position=VP*vec4(p.xyz+vec3(q*p.w,0),1);C.a*=k.x;}`;
const FS_ROND = `#version 300 es
precision mediump float;in vec2 u;in vec4 C;in float dur;out vec4 s;void main(){float r=length(u);float a=mix(pow(max(1.-r,0.),2.2),smoothstep(1.,.86,r),dur);s=vec4(C.rgb*a,C.a*a);}`;

/** La lumière des figurines : celle du site, avec le violet de la nuit dessous à la place du gazon. */
function lumiereDeNuit() {
  const L = lumiere();
  [0.05, -0.14, 0.2].forEach((d, v) => {
    L[v] += 0.282095 * 2 * Math.PI * d;
    L[3 + v] -= 0.488603 * Math.PI * d;
  });
  return L;
}

/** Une maille envoyée à la carte graphique. */
export type Envoi = { vao: WebGLVertexArrayObject; nb: number; liberer: () => void };
export type Modele3D = { vao: WebGLVertexArrayObject; nb: number; echelle: number; portee: number; bas: number; visage?: VisageJeu };
export type Matrice = Float32Array<ArrayBuffer>;
export type Objet = {
  maille: Envoi;
  M?: Matrice;
  /** Le creux sous les pieds : x, profondeur, largeur. */
  pli?: P3;
  /** La force de sa lumière propre (1 : comme peinte). */
  braise?: number;
  sansOmbre?: boolean;
};
export type Figurine = {
  modele: Modele3D;
  reglage: Omit<Proportions, "hr" | "bas">;
  x: number;
  y: number;
  z: number;
  angle: number;
  taille: number;
  jA?: number;
  jB?: number;
  ecrase?: number;
  penche?: number;
  regard?: number;
  flash?: number;
  teinte?: number[];
  /** Ce que dit son visage, pour un modèle chargé avec un visage. */
  humeur?: Humeur;
};
/** Un rond doux face à la caméra : a = 0 pour une lueur, plus pour de la fumée ; dur = 1 pour un bord net. */
export type Rond = { x: number; y: number; z: number; r: number; c: number[]; a?: number; dur?: number };
export type Lampe = { x: number; y: number; z: number; r: number; c: number[] };
/** La lumière d'un moment. Les couleurs « Vue » sont celles de l'écran, les autres celles de la scène. */
export type Lumiere = {
  lumLune: number[];
  ciel: number[];
  sol: number[];
  brume: number[];
  loin: number[];
  brumeVue: number[];
  crete: number[];
  cH: number[];
  cB: number[];
  aube: number;
};
/** La caméra : son centre, sa distance, et la moitié de ce qu'on voit à la profondeur 0. */
export type Camera = { x: number; y: number; D: number; demiL: number; demiH: number };
export type Image3D = {
  cam: Camera;
  amb: Lumiere;
  objets: Objet[];
  figurines: Figurine[];
  ronds: Rond[];
  lampes: Lampe[];
  hBrume: number;
  t: number;
  lune: [number, number];
  /** Appareil lent : les ombres ne sont refaites qu'une image sur trois. */
  econome?: boolean;
};
export type Moteur3D = {
  gl: WebGL2RenderingContext;
  mailler: (m: Maille) => Envoi;
  charger: (adresse: string, visage?: Preparateur) => Promise<Modele3D>;
  /** Dessine une image ; rend la matrice de vue. */
  dessiner: (s: Image3D) => Matrice;
  perdue: () => boolean;
  /** Pas de carte graphique : au jeu de dessiner le moins possible. */
  logiciel: boolean;
  detruire: () => void;
};

type Programme = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

/** Le moteur sur cette toile ; null si l'appareil ne sait pas faire (le jeu le dit alors). */
export function creerMoteur3D(toile: HTMLCanvasElement): Moteur3D | null {
  const contexte = toile.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!contexte || typeof DecompressionStream === "undefined") return null;
  const gl: WebGL2RenderingContext = contexte;
  const programme = (vs: string, fs: string): Programme => {
    const p = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const u: Programme["u"] = {},
      nb = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < nb; i++) {
      const nom = gl.getActiveUniform(p, i)!.name.replace("[0]", "");
      u[nom] = gl.getUniformLocation(p, nom);
    }
    return { p, u };
  };
  const P = {
    ville: programme(VS, FS),
    ombre: programme(VS_OMBRE, FS_VIDE),
    fig: programme(VS_FIG, FS_FIG),
    figOmbre: programme(VS_FIG_OMBRE, FS_VIDE),
    ciel: programme(VS_PLEIN, FS_CIEL),
    nappe: programme(VS_NAPPE, FS_NAPPE),
    rond: programme(VS_ROND, FS_ROND),
  };
  const TO = 2048,
    texOmbre = gl.createTexture(),
    cadreOmbre = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texOmbre);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, TO, TO);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, cadreOmbre);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texOmbre, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const vide = gl.createVertexArray();
  const L = lumiereDeNuit(),
    R = new Float32Array(27);

  // Les ronds : un tampon réécrit à chaque image.
  const MAX = 700,
    ronds = new Float32Array(MAX * 10),
    bRonds = gl.createBuffer(),
    vRonds = gl.createVertexArray();
  gl.bindVertexArray(vRonds);
  gl.bindBuffer(gl.ARRAY_BUFFER, bRonds);
  gl.bufferData(gl.ARRAY_BUFFER, ronds.byteLength, gl.DYNAMIC_DRAW);
  [
    [0, 4, 0],
    [1, 4, 16],
    [2, 2, 32],
  ].forEach(([i, nb, d]) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, nb, gl.FLOAT, false, 40, d);
    gl.vertexAttribDivisor(i, 1);
  });
  gl.bindVertexArray(null);

  const tampon = (d: BufferSource, cible: number = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer();
    gl.bindBuffer(cible, b);
    gl.bufferData(cible, d, gl.STATIC_DRAW);
    return b;
  };
  function mailler(m: Maille): Envoi {
    const { sommets, indices } = m.emballer(),
      vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b1 = tampon(sommets);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20);
    const b2 = tampon(indices, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return {
      vao,
      nb: indices.length,
      liberer() {
        gl.deleteVertexArray(vao);
        gl.deleteBuffer(b1);
        gl.deleteBuffer(b2);
      },
    };
  }
  async function charger(adresse: string, preparer?: Preparateur): Promise<Modele3D> {
    const r = await fetch(adresse);
    if (!r.ok) throw new Error(`Modèle introuvable : ${adresse}`);
    const lu = await deballer(await r.arrayBuffer()),
      visage = (await preparer?.(lu)) ?? undefined,
      m = visage?.maillage ?? lu,
      echelle = m.echelle / 2047;
    let bas = 1e9;
    for (let i = 0; i < m.n; i++) bas = Math.min(bas, m.points[i * 4 + 1] * echelle);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const champ = (i: number, nb: number, type: number, norm: boolean, pas: number, debut: number) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, norm, pas, debut);
    };
    const points = tampon(m.points as BufferSource);
    champ(0, 3, gl.SHORT, false, 8, 0);
    const reste = tampon(m.reste as BufferSource);
    champ(1, 2, gl.BYTE, true, 12, 0);
    champ(3, 4, gl.BYTE, true, 12, 2);
    champ(4, 4, gl.BYTE, true, 12, 6);
    champ(5, 2, gl.BYTE, true, 12, 10);
    const couleurs = tampon(m.couleurs as BufferSource);
    champ(2, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    tampon(m.indices as BufferSource, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    visage?.brancher(gl, [points, reste, couleurs]);
    return { vao, nb: m.indices.length, echelle, portee: (m.portee * 127) / 63, bas, visage };
  }

  function poserFigurine(pr: Programme, f: Figurine, VP: Matrice) {
    const u = pr.u,
      m = f.modele,
      r = f.reglage;
    gl.uniformMatrix4fv(u.VP, false, VP);
    const un: Record<string, number> = {
      angle: f.angle,
      echelle: m.echelle,
      pied: m.bas,
      cou: r.cou,
      hanche: r.hanche,
      tete: r.tete,
      corps: r.corps,
      larg: r.larg,
      jA: f.jA || 0,
      jB: f.jB || 0,
      cote: f.angle > 0 ? -1 : 1,
      ecrase: f.ecrase || 0,
      penche: f.penche || 0,
      regard: f.regard || 0,
      taille: f.taille,
    };
    for (const k in un) if (u[k]) gl.uniform1f(u[k], un[k]);
    gl.uniform2f(u.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
    gl.uniform3f(u.pos, f.x, f.y, f.z);
    if (u.L) {
      gl.uniform1f(u.portee, m.portee);
      gl.uniform1f(u.flash, f.flash || 0);
      gl.uniform3fv(u.teinte, f.teinte || [1, 1, 1]);
      gl.uniform3fv(u.L, tourner(L, f.angle, R));
    }
    gl.bindVertexArray(m.vao);
    gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
  }
  const objet = (u: Programme["u"], o: Objet) => {
    gl.uniformMatrix4fv(u.M, false, o.M || UNITE);
    gl.uniform3f(u.pli, ...(o.pli || [0, 0, 1]));
    if (u.braise) gl.uniform1f(u.braise, o.braise ?? 1);
    gl.bindVertexArray(o.maille.vao);
    gl.drawElements(gl.TRIANGLES, o.maille.nb, gl.UNSIGNED_INT, 0);
  };

  /** La vue de la lune à la dernière ombre faite, et combien d'images l'ont réutilisée. */
  let LVP: Matrice | null = null;
  let reprises = 0;
  function ombrer(s: Image3D): Matrice {
    const { cam } = s;
    if (LVP && s.econome && ++reprises < 3) return LVP;
    reprises = 0;
    const ry = cam.demiH + 4,
      rx = Math.min(cam.demiL + 4, 17),
      cible: P3 = [0, Math.round(cam.y * 4) / 4, -1];
    LVP = mul(ortho(rx, ry, 1, 80), regarder([cible[0] + LUNE[0] * 40, cible[1] + LUNE[1] * 40, cible[2] + LUNE[2] * 40], cible, [0, 1, 0]));
    // Calée sur les points de l'image des ombres : leurs bords ne grouillent pas quand la vue monte.
    for (const i of [12, 13]) LVP[i] = Math.round((LVP[i] * TO) / 2) / (TO / 2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cadreOmbre);
    gl.viewport(0, 0, TO, TO);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.6, 2);
    let p = P.ombre;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u.VP, false, LVP);
    gl.uniform1f(p.u.t, s.t);
    for (const o of s.objets) if (!o.sansOmbre) objet(p.u, o);
    p = P.figOmbre;
    gl.useProgram(p.p);
    for (const f of s.figurines) poserFigurine(p, f, LVP);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    return LVP;
  }

  function dessiner(s: Image3D) {
    const { cam, amb } = s,
      l = toile.width,
      h = toile.height;
    const tx = cam.demiL / cam.D,
      ty = cam.demiH / cam.D;
    const VP = mul(perspective(tx, ty, 2, 90), regarder([cam.x, cam.y, cam.D], [cam.x, cam.y, 0], [0, 1, 0]));
    // 1. Les ombres de la lune
    const LVP = ombrer(s);
    // 2. Le ciel
    let p = P.ciel;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, l, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.depthMask(false);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(p.p);
    gl.bindVertexArray(vide);
    gl.uniform2f(p.u.demi, cam.demiL, cam.demiH);
    gl.uniform1f(p.u.haut, cam.y);
    gl.uniform1f(p.u.t, s.t);
    gl.uniform1f(p.u.aube, amb.aube);
    gl.uniform3fv(p.u.cH, amb.cH);
    gl.uniform3fv(p.u.cB, amb.cB);
    gl.uniform2f(p.u.posLune, ...s.lune);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 3. La ville
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    p = P.ville;
    gl.useProgram(p.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texOmbre);
    gl.uniform1i(p.u.ombre, 0);
    gl.uniformMatrix4fv(p.u.VP, false, VP);
    gl.uniformMatrix4fv(p.u.LVP, false, LVP);
    gl.uniform1f(p.u.t, s.t);
    gl.uniform3f(p.u.oeil, cam.x, cam.y, cam.D);
    gl.uniform3fv(p.u.lune, LUNE);
    for (const k of ["lumLune", "ciel", "sol", "brume", "loin"] as const) gl.uniform3fv(p.u[k], amb[k]);
    gl.uniform1f(p.u.hBrume, s.hBrume);
    const la = new Float32Array(NB_LAMPES * 4).fill(0.001),
      lc = new Float32Array(NB_LAMPES * 3);
    s.lampes.slice(0, NB_LAMPES).forEach((q, i) => {
      la.set([q.x, q.y, q.z, q.r], i * 4);
      lc.set(q.c, i * 3);
    });
    gl.uniform4fv(p.u.lampes, la);
    gl.uniform3fv(p.u.lampesC, lc);
    for (const o of s.objets) objet(p.u, o);
    // 4. Les figurines
    p = P.fig;
    gl.useProgram(p.p);
    for (const f of s.figurines) {
      if (f.humeur) f.modele.visage?.vivre(f.humeur);
      poserFigurine(p, f, VP);
    }
    // 5. Ce qui est transparent : chats fantômes, halos et fumée, puis la brume
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const nappe = (z: number, force: number) => {
      p = P.nappe;
      gl.useProgram(p.p);
      gl.bindVertexArray(vide);
      gl.depthMask(false);
      gl.uniformMatrix4fv(p.u.VP, false, VP);
      gl.uniform1f(p.u.hBrume, s.hBrume);
      gl.uniform1f(p.u.z, z);
      gl.uniform1f(p.u.t, s.t);
      gl.uniform1f(p.u.force, force);
      gl.uniform1f(p.u.demiL, cam.demiL * 1.5 + 4);
      gl.uniform1f(p.u.bas, cam.y - cam.demiH * 1.4 - 2);
      gl.uniform3fv(p.u.brume, amb.brumeVue);
      gl.uniform3fv(p.u.crete, amb.crete);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    nappe(-1.4, 0.75);
    nappe(-0.5, 0.6);
    gl.depthMask(false);
    const n = Math.min(s.ronds.length, MAX);
    if (n) {
      for (let i = 0; i < n; i++) {
        const r = s.ronds[i];
        ronds.set([r.x, r.y, r.z, r.r, r.c[0], r.c[1], r.c[2], 1, r.a ?? 0, r.dur ?? 0], i * 10);
      }
      p = P.rond;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.VP, false, VP);
      gl.bindVertexArray(vRonds);
      gl.bindBuffer(gl.ARRAY_BUFFER, bRonds);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ronds, 0, n * 10);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    nappe(0.5, 0.6);
    nappe(1.6, 0.8);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.bindVertexArray(null);
    return VP;
  }
  return { gl, mailler, charger, dessiner, logiciel: logiciel(gl), perdue: () => gl.isContextLost(), detruire: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}

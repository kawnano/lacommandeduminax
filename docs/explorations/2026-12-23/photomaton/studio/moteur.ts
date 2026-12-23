/**
 * Le moteur du studio : un décor éclairé d'avance, des figurines posées dedans, et une photo qui se révèle.
 * En mouvement, une image simple. Dès que tout est immobile, chaque nouvelle image change un peu l'appareil, les lampes et le ciel, et toutes
 * se superposent : ombres douces, vraie profondeur de champ, contacts entre les figurines. La photo exportée est faite pareil, en grand.
 */
import { tournerVers, type V3 } from "./lumiere";
import type { Corps, Decor } from "./modeles";
import { mul, translation, type Mat } from "@/components/jeux/matrices";

export type Lampe = { vers: V3; c: V3; /** Largeur de la tache de lumière (0 : partout), adoucie de `bord`. */ rayon: number; bord: number; /** Taille apparente : l'ombre est plus douce. */ taille: number };
export type Objet = { mod: Modele; /** Une matrice par os, du fichier vers la scène. */ os: Float32Array; teinte?: V3; ecrit?: WebGLTexture | null };
export type Camera = { oeil: V3; cible: V3; focale: number; incline: number; /** Rayon de l'ouverture : le flou. */ ouverture: number; nette: number };
export type Vue = {
  camera: Camera; decor: ModeleDecor; objets: Objet[];
  /** La lumière qui entoure les figurines (harmoniques), et ses lampes ; la première est celle du décor. */
  L: Float32Array; lampes: Lampe[];
  /** Force de la lumière cuite du décor, et sa teinte. */
  ambiance: V3; teinteFond: V3;
  /** Les ombres de contact des images en mouvement : x, z, rayon, hauteur. */
  pieds: [number, number, number, number][];
  tirage: Tirage;
};
export type Tirage = { expo: number; contraste: number; saturation: number; chaleur: number; halo: number; vignette: number; grain: number; noir: number; delave: number };
export type Modele = { vao: WebGLVertexArrayObject; nb: number; echelle: number; portee: number; tampons: WebGLBuffer[]; court: boolean };
export type ModeleDecor = { vao: WebGLVertexArrayObject; nb: number; env: WebGLTexture; d: Decor };

const OMBRES = 5; // jusqu'à quatre lampes, puis le ciel
const OS_VS = `
uniform mat4 vp;uniform mat4 B[8];uniform float echelle;uniform int os;
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;layout(location=6)in vec3 o;`;
const VS_CORPS = `#version 300 es
precision highp float;precision highp int;${OS_VS}
uniform float portee;uniform vec3 LB[72];
out vec3 W,N,D,Q;out vec4 C;out float V,J;
void main(){vec3 q=p*echelle,k=vec3(n,1.-abs(n.x)-abs(n.y));if(k.z<0.)k.xy=(1.-abs(k.yx))*vec2(k.x<0.?-1.:1.,k.y<0.?-1.:1.);k=normalize(k);
 int a=os>0?int(o.x):0,b=os>0?int(o.y):0;float w=os>0?o.z/255.:1.;
 vec3 wa=(B[a]*vec4(q,1)).xyz,wb=(B[b]*vec4(q,1)).xyz;W=mix(wb,wa,w);N=normalize(mix(normalize(mat3(B[b])*k),normalize(mat3(B[a])*k),w));
 float h[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);vec3 da=vec3(0),db=vec3(0);
 for(int i=0;i<9;i++){da+=h[i]*LB[a*9+i];db+=h[i]*LB[b*9+i];}D=max(mix(db,da,w)*portee,0.);V=clamp(l0.x*portee*3.5449,0.,1.);
 C=vec4(c.rgb*c.rgb,c.a*2.);J=l2.y;Q=q;gl_Position=vp*vec4(W,1);}`;
const VS_OMBRE = `#version 300 es
precision highp float;precision highp int;${OS_VS}
out float J;void main(){vec3 q=p*echelle;int a=os>0?int(o.x):0,b=os>0?int(o.y):0;float w=os>0?o.z/255.:1.;J=l2.y;gl_Position=vp*vec4(mix((B[b]*vec4(q,1)).xyz,(B[a]*vec4(q,1)).xyz,w),1);}`;
const PS_OMBRE = `#version 300 es
precision highp float;in float J;void main(){if(J<0.)discard;}`;
const COMMUN = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArrayShadow;
uniform vec3 oeil;uniform sampler2D env;uniform sampler2DArrayShadow ombres;uniform mat4 omb[5];uniform vec3 lv[4],lc[4];uniform vec4 lr[4];uniform vec3 centre,ambiance,ciel;uniform int nl;uniform float fin,graine;out vec4 s;
float ombre(int i,vec3 W,vec3 n,vec3 l){float b=.012+.03*(1.-max(dot(n,l),0.));vec3 q=(omb[i]*vec4(W+n*b,1)).xyz;if(any(greaterThan(abs(q.xy-.5),vec2(.5))))return 1.;q.z-=.0012;
 if(fin>.5)return texture(ombres,vec4(q.xy,float(i),q.z));
 float t=0.;for(int k=0;k<5;k++){float a=float(k)*2.4+graine;t+=texture(ombres,vec4(q.xy+vec2(cos(a),sin(a))*.0028*sqrt(float(k)+.3),float(i),q.z));}return t/5.;}
float tache(int i,vec3 W){if(lr[i].x<=0.)return 1.;vec3 d=W-centre;d-=lv[i]*dot(d,lv[i]);return 1.-smoothstep(lr[i].x-lr[i].y,lr[i].x+lr[i].y,length(d));}
vec3 miroir(vec3 d,float r){vec2 u=vec2(atan(d.x,d.z)/6.2831853+.5,acos(clamp(d.y,-1.,1.))/3.14159265);return textureLod(env,u,r*6.).rgb;}
float brillant(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(l-v);float a=max(r*r,.03),a2=a*a,c=max(dot(n,h),0.),d=c*c*(a2-1.)+1.;return a2/(3.14159*d*d)*.25;}
float bruit(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// Le ciel vu d'ici : une direction par pose, un peu brouillée d'un pixel à l'autre pour que les ombres se fondent.
float cielvu(vec3 W,vec3 n,float flou){float k=max(dot(n,ciel),0.);if(k<=0.)return 0.;vec3 q=(omb[4]*vec4(W+n*.03,1)).xyz;if(any(greaterThan(abs(q.xy-.5),vec2(.5))))return 4.*k;
 // d'une pose à l'autre, chaque pixel suit sa propre suite bien répartie : le grain disparaît au lieu de se figer en trame
 float a=fract(bruit(gl_FragCoord.xy)+graine*.618034)*6.2832,r=fract(bruit(gl_FragCoord.yx+47.)+graine*.754878),t=0.;q.z-=.0015+flou*.12;
 for(int i=0;i<4;i++){float b=a+float(i)*1.5708;t+=texture(ombres,vec4(q.xy+vec2(cos(b),sin(b))*sqrt(fract(r+float(i)*.25))*flou,4.,q.z));}
 return k*t;}`;
const PS_CORPS = `${COMMUN}
in vec3 W,N,D,Q;in vec4 C;in float V,J;uniform vec3 teinte;uniform sampler2D ecrit;uniform vec4 panneau;uniform float lueur,reflet;
void main(){if(J<0.)discard;vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil),C1=C.rgb*teinte;float g=C.a;
 if(panneau.z>0.&&Q.z>0.&&all(lessThan(abs(Q.xy-panneau.xy),panneau.zw))&&dot(C.rgb,vec3(1))>1.9){vec2 u=(Q.xy-panneau.xy)/panneau.zw*vec2(.5,-.5)+.5;vec4 t=texture(ecrit,u);C1=mix(C1,t.rgb*t.rgb,t.a);}
 float vu=1.;if(fin>.5)vu=cielvu(W,n,.008)/max(V,.3);
 vec3 d=D*vu,r=reflect(v,n),sp=vec3(0);float ru=g>1.?2.-g:(1.-g)*.6;ru=clamp(ru,.04,1.);
 for(int i=0;i<nl;i++){float o=max(dot(n,lv[i]),0.);if(o<=0.)continue;float t=ombre(i,W,n,lv[i])*tache(i,W)*mix(.35,1.,V);d+=lc[i]*o*t;sp+=lc[i]*t*o*min(brillant(n,v,lv[i],max(ru,lr[i].z)),6.);}
 float f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 e=miroir(r,ru)*ambiance,c;
 if(g>1.)c=C1*(e*mix(.3,1.,V)*1.15+sp*1.6);else{f*=mix(.3,1.,g);c=C1*d*(1.-f)+f*e*V*mix(.5,1.,vu>1.?1.:vu)+sp*.045*mix(.25,1.,g);}
 if(!gl_FrontFacing)c*=.8;c+=C1*lueur;float al=1.;if(reflet>.5)al=exp(-max(W.y-centre.y,0.)*1.1);s=vec4(c*al,al);}`;
const VS_DECOR = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l;uniform mat4 vp;uniform vec3 milieu;uniform float echelle,lum;out vec3 W,N,L;out vec4 C;out float G;
void main(){vec3 k=vec3(n,1.-abs(n.x)-abs(n.y));if(k.z<0.)k.xy=(1.-abs(k.yx))*vec2(k.x<0.?-1.:1.,k.y<0.?-1.:1.);N=normalize(k);W=milieu+p*echelle;C=vec4(c.rgb*c.rgb,c.a);L=l.rgb*l.rgb*lum;G=l.a;gl_Position=vp*vec4(W,1);}`;
const PS_DECOR = `${COMMUN}
in vec3 W,N,L;in vec4 C;in float G;uniform vec3 fond;uniform float part,sol,ysol;uniform vec4 pieds[12];uniform int np;uniform sampler2D reflets;uniform vec2 taille,secoue;
void main(){vec3 n=normalize(N),v=normalize(W-oeil),C1=C.rgb*fond;float f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 e=miroir(reflect(v,n),C.a)*ambiance,c,li=L*fond*ambiance;
 float cle=nl>0?ombre(0,W,n,lv[0]):1.,vu=1.;
 if(fin>.5){vu=cielvu(W,n,.045);float loin=smoothstep(1.2,4.5,distance(W,centre));vu=mix(vu,1.,loin);}else if(n.y>.5)for(int i=0;i<np;i++){float h=W.y-pieds[i].w;if(abs(h)>.25)continue;float d=length(W.xz-pieds[i].xy)/pieds[i].z;vu*=1.-.62*exp(-d*d*1.7);}
 li*=(1.-part)*vu+part*mix(1.,cle,step(0.,dot(n,lv[0])));
 float rc=clamp(dot(L,vec3(.33))/max(dot(C.rgb,vec3(.33)),.02)*1.4,.12,1.);vec3 sp=vec3(0);
 for(int i=1;i<nl;i++){float o=max(dot(n,lv[i]),0.);if(o<=0.)continue;float t=ombre(i,W,n,lv[i])*tache(i,W);li+=C1*lc[i]*o*t;sp+=lc[i]*t*o*min(brillant(n,v,lv[i],max(C.a,lr[i].z)),4.);}
 if(G>.9)c=C1*(e*mix(1.,rc,.75)+sp);else c=li*(1.-f*.5)+e*f*rc*(1.-C.a)*(G>.1?1.:.6)+sp*.04*(1.-C.a);
 if(sol>.02&&n.y>.95&&abs(W.y-ysol)<.05){vec2 u=gl_FragCoord.xy/taille;vec4 r=texture(reflets,u+secoue*(.003+.016*C.a));float k=clamp(f*2.+sol*.7,0.,.75)*mix(1.,.5,C.a);c=mix(c,c*(1.-r.a*.35)+r.rgb*k,step(.001,r.a));}
 s=vec4(c,1);}`;
const VS_PLEIN = `#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const PS_HALO = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D t;uniform vec2 pas;uniform float seuil,div;out vec4 s;
void main(){vec3 c=vec3(0);float q=0.;for(int i=-6;i<7;i++){float w=exp(-float(i*i)/14.);vec3 k=texture(t,u+pas*float(i)).rgb*div;if(seuil>0.)k=max(k-seuil,0.)*min(1.,2./max(1.,max(k.r,max(k.g,k.b))));c+=k*w;q+=w;}s=vec4(c/q,1);}`;
const PS_TIRAGE = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D t,h1,h2;uniform float div,expo,contraste,saturation,chaleur,halo,vignette,grain,noir,delave,g0;uniform vec2 dim;out vec4 s;
float al(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 neutre(vec3 c){float s0=.76,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s0)return c;float d=1.-s0,n=1.-d*d/(p+d-s0);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,n*vec3(1),g);}
void main(){vec3 c=texture(t,u).rgb*div;c+=(texture(h1,u).rgb*.6+texture(h2,u).rgb*.55)*halo;c*=expo*vec3(1.+chaleur*.16,1.+chaleur*.02,1.-chaleur*.2);
 vec2 k=(u-.5)*vec2(dim.x/dim.y,1.)*1.25;c*=1.-vignette*smoothstep(.25,1.05,length(k));
 float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,saturation),0.);c=neutre(c);
 c=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
 c=mix(c,c*c*(3.-2.*c),contraste);c=mix(c,vec3(dot(c,vec3(.299,.587,.114))),noir);c=c*(1.-delave)+delave*vec3(.52,.5,.47)*.62+c*delave*.35;
 vec2 q=floor(gl_FragCoord.xy*1080./dim.y);float r=al(q+g0)+al(q+g0+7.)-1.;c+=r*grain*(.35+.65*(1.-abs(2.*dot(c,vec3(.33))-1.)))+(al(gl_FragCoord.xy)-.5)/255.;s=vec4(c,1);}`;

type U = Record<string, WebGLUniformLocation | null>;
type Prog = { p: WebGLProgram; u: U };

const halton = (i: number, b: number) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const norme = (a: readonly number[]): [number, number, number] => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vec = (a: readonly number[], b: readonly number[]): [number, number, number] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sca = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Les trois axes de l'appareil : à droite, en haut, vers l'arrière. */
export function axes(c: Camera) {
  const z = norme([0, 1, 2].map((i) => c.oeil[i] - c.cible[i])), x0 = norme(vec([0, 1, 0], z)), y0 = vec(z, x0), s = Math.sin(c.incline), k = Math.cos(c.incline);
  return { x: [0, 1, 2].map((i) => x0[i] * k + y0[i] * s) as [number, number, number], y: [0, 1, 2].map((i) => y0[i] * k - x0[i] * s) as [number, number, number], z };
}

/** De la scène à l'image (-1 à 1). `f` : la focale en demi-hauteurs. `dx, dy` : le point de l'ouverture ; `jx, jy` : un décalage de moins d'un pixel. */
export function projection(c: Camera, rapport: number, dx = 0, dy = 0, jx = 0, jy = 0): Mat {
  const { x, y, z } = axes(c), e = c.oeil, p = 0.12, l = 220, k = c.focale, n = Math.max(0.5, c.nette);
  const V = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -sca(x, e), -sca(y, e), -sca(z, e), 1]);
  const S = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, -dx / n, -dy / n, 1, 0, -dx, -dy, 0, 1]);
  const P = new Float32Array([k / rapport, 0, 0, 0, 0, k, 0, 0, -jx, -jy, (l + p) / (p - l), -1, 0, 0, (2 * l * p) / (p - l), 0]);
  return mul(P, mul(S, V));
}

export type Moteur = ReturnType<typeof creerMoteur>;

export function creerMoteur(toile: HTMLCanvasElement) {
  const gl = toile.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" })!;
  if (!gl) throw new Error("webgl2");
  const demi = !gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float");
  gl.getExtension("OES_texture_float_linear");
  const compiler = (vs: string, fs: string): Prog => {
    const p = gl.createProgram();
    for (const [t, c] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const h = gl.createShader(t)!;
      gl.shaderSource(h, c); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? "shader");
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "programme");
    const u: U = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const nom = gl.getActiveUniform(p, i)!.name; u[nom.replace("[0]", "")] = gl.getUniformLocation(p, nom); }
    return { p, u };
  };
  const pCorps = compiler(VS_CORPS, PS_CORPS), pOmbre = compiler(VS_OMBRE, PS_OMBRE), pDecor = compiler(VS_DECOR, PS_DECOR), pHalo = compiler(VS_PLEIN, PS_HALO), pTirage = compiler(VS_PLEIN, PS_TIRAGE);
  const vide = gl.createVertexArray()!;

  // --- Les tampons
  const tampon = (d: ArrayBufferView, cible: number, vivant = false) => { const b = gl.createBuffer()!; gl.bindBuffer(cible, b); gl.bufferData(cible, d as BufferSource, vivant ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; };
  const champ = (i: number, nb: number, type: number, norm: boolean, pas: number, debut: number) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, nb, type, norm, pas, debut); };
  function envoyer(c: Corps): Modele {
    const vao = gl.createVertexArray()!, m = c.m;
    gl.bindVertexArray(vao);
    const points = tampon(m.points, gl.ARRAY_BUFFER, !!c.visage); champ(0, 3, gl.SHORT, false, 8, 0);
    const reste = tampon(m.reste, gl.ARRAY_BUFFER, !!c.visage); champ(1, 2, gl.BYTE, true, 12, 0); champ(3, 4, gl.BYTE, true, 12, 2); champ(4, 4, gl.BYTE, true, 12, 6); champ(5, 2, gl.BYTE, true, 12, 10);
    const couleurs = tampon(m.couleurs, gl.ARRAY_BUFFER, !!c.visage); champ(2, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    if (c.os) { tampon(c.os, gl.ARRAY_BUFFER); champ(6, 3, gl.UNSIGNED_BYTE, false, 4, 0); }
    tampon(m.indices, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { vao, nb: m.indices.length, echelle: m.echelle / 2047, portee: (m.portee * 127) / 63, tampons: [points, reste, couleurs], court: !c.os };
  }
  /** Change l'expression : on ne renvoie que ce qui a bougé. */
  function visage(mod: Modele, c: Corps, traits: Float32Array) {
    const v = c.visage;
    if (!v) return;
    const a = v.modeler(traits);
    if (a < 0) return;
    ([[v.points, 4], [v.reste, 12], [v.couleurs, 4]] as const).forEach(([d, pas], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, mod.tampons[i]); gl.bufferSubData(gl.ARRAY_BUFFER, a * pas * d.BYTES_PER_ELEMENT, d.subarray(a * pas, v.mobiles * pas) as BufferSource); });
  }
  const oublier = (m: Modele) => { gl.deleteVertexArray(m.vao); m.tampons.forEach((b) => gl.deleteBuffer(b)); };
  function envoyerDecor(d: Decor): ModeleDecor {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    tampon(d.P, gl.ARRAY_BUFFER); champ(0, 3, gl.SHORT, true, 8, 0);
    tampon(d.N, gl.ARRAY_BUFFER); champ(1, 2, gl.BYTE, true, 4, 0);
    tampon(d.C, gl.ARRAY_BUFFER); champ(2, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    tampon(d.L, gl.ARRAY_BUFFER); champ(3, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    tampon(d.I, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    const env = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, env);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, d.t.env.l, d.t.env.h, 0, gl.RGBA, gl.FLOAT, d.E);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { vao, nb: d.I.length, env, d };
  }
  const blanche = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, blanche); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  /** Une image faite de texte (la pancarte). */
  function ecriture(image: HTMLCanvasElement, t?: WebGLTexture | null) {
    const x = t ?? gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return x;
  }

  // --- Les toiles de travail
  const COTE = 1024, ombres = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, ombres); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, COTE, COTE, OMBRES);
  for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  const fbOmbres = Array.from({ length: OMBRES }, (_, i) => { const f = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, ombres, 0, i); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; });

  type Toile = { fb: WebGLFramebuffer; t: WebGLTexture; l: number; h: number; fin: () => void };
  const texture = (l: number, h: number, format: number) => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, l, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const HDR = demi ? gl.RGBA8 : gl.RGBA16F;
  function toileDe(l: number, h: number, format = HDR, profondeur = false): Toile {
    const fb = gl.createFramebuffer()!, t = texture(l, h, format);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let z: WebGLRenderbuffer | null = null;
    if (profondeur) { z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, l, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); }
    return { fb, t, l, h, fin: () => { gl.deleteFramebuffer(fb); gl.deleteTexture(t); gl.deleteRenderbuffer(z); } };
  }
  /** Une chambre : tout ce qu'il faut pour faire une image d'une taille donnée. */
  type Chambre = { l: number; h: number; une: Toile; lisse: { fb: WebGLFramebuffer; fin: () => void } | null; somme: Toile | null; reflets: Toile; halos: Toile[]; poses: number };
  function chambre(l: number, h: number, lisse: boolean): Chambre {
    let ms: Chambre["lisse"] = null;
    if (lisse) {
      const nb = Math.min(4, (gl.getInternalformatParameter(gl.RENDERBUFFER, HDR, gl.SAMPLES) as Int32Array | null)?.[0] ?? 0);
      if (nb > 1) {
        const fb = gl.createFramebuffer()!, c = gl.createRenderbuffer(), z = gl.createRenderbuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, nb, HDR, l, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
        gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, nb, gl.DEPTH_COMPONENT24, l, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) ms = { fb, fin: () => { gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(z); } };
      }
    }
    const q = (k: number) => [Math.max(2, Math.round((l * k) / Math.max(1, h / 720) / 4)), Math.max(2, Math.round((h * k) / Math.max(1, h / 720) / 4))] as const;
    return { l, h, une: toileDe(l, h, HDR, true), lisse: ms, somme: null, reflets: toileDe(Math.ceil(l / 2), Math.ceil(h / 2), HDR, true), halos: [toileDe(...q(1)), toileDe(...q(1)), toileDe(...q(0.35)), toileDe(...q(0.35))], poses: 0 };
  }
  const fermer = (c: Chambre) => { c.une.fin(); c.lisse?.fin(); c.somme?.fin(); c.reflets.fin(); c.halos.forEach((x) => x.fin()); };

  // --- Dessiner
  const LB = new Float32Array(216);
  function corps(P: Prog, v: Vue, lumiere: boolean) {
    for (const o of v.objets) {
      gl.uniformMatrix4fv(P.u.B, false, o.os); gl.uniform1f(P.u.echelle, o.mod.echelle); gl.uniform1i(P.u.os, o.mod.court ? 0 : 1);
      if (lumiere) {
        for (let i = 0; i < o.os.length / 16; i++) tournerVers(v.L, o.os, i * 16, LB, i * 27);
        gl.uniform3fv(P.u.LB, LB); gl.uniform1f(P.u.portee, o.mod.portee); gl.uniform3fv(P.u.teinte, o.teinte ?? [1, 1, 1]);
        gl.uniform4fv(P.u.panneau, o.ecrit ? [0, 0.4275, 0.4106, 0.1969] : [0, 0, 0, 0]);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, o.ecrit ?? blanche);
      }
      gl.bindVertexArray(o.mod.vao); gl.drawElements(gl.TRIANGLES, o.mod.nb, gl.UNSIGNED_SHORT, 0);
    }
  }
  /** La vue depuis une lampe, qui tient toutes les figurines. */
  function depuis(vers: V3, c: V3, r: number): Mat {
    const z = norme(vers), x = norme(vec(Math.abs(z[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], z)), y = vec(z, x), k = 1 / r;
    return new Float32Array([x[0] * k, y[0] * k, -z[0] * k * 0.5, 0, x[1] * k, y[1] * k, -z[1] * k * 0.5, 0, x[2] * k, y[2] * k, -z[2] * k * 0.5, 0, -sca(x, c) * k, -sca(y, c) * k, sca(z, c) * k * 0.5, 1]);
  }
  const VERS_TEXTURE = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]);

  /** Une image de la scène dans la chambre. `i` < 0 : en mouvement ; sinon la pose numéro `i` sur `n`. */
  function image(ch: Chambre, v: Vue, i: number, n: number, nu?: V3) {
    const fin = i >= 0, a1 = halton(Math.max(0, i), 2), a2 = halton(Math.max(0, i), 3), a3 = halton(Math.max(0, i), 5), a4 = halton(Math.max(0, i), 7);
    const ys = v.decor.d.t.zone.y;
    // de quoi tenir toutes les figurines dans les ombres
    let bas = [1e9, 1e9, 1e9], haut = [-1e9, -1e9, -1e9];
    for (const o of v.objets) for (let k = 0; k < o.os.length; k += 16) for (let c = 0; c < 3; c++) { const q = o.os[k + 12 + c]; bas[c] = Math.min(bas[c], q - (c === 1 ? 1.5 : 1.3)); haut[c] = Math.max(haut[c], q + 1.45); }
    if (!v.objets.length) { bas = [-1, 0, -1]; haut = [1, 1, 1]; }
    const centre = bas.map((b, c) => (b + haut[c]) / 2) as unknown as V3, rayon = Math.hypot(...bas.map((b, c) => (haut[c] - b) / 2));
    const jitter = (l: Lampe): V3 => { if (!fin) return l.vers; const z = norme(l.vers), x = norme(vec(Math.abs(z[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], z)), y = vec(z, x), r = Math.sqrt(a3) * l.taille, t = a4 * 6.2832; return norme([0, 1, 2].map((k) => z[k] + (x[k] * Math.cos(t) + y[k] * Math.sin(t)) * r)); };
    const lampes = v.lampes.slice(0, 4), dirs = lampes.map(jitter);
    // le ciel : une direction différente à chaque pose, bien réparties
    const pasCiel = n % 7 ? 7 : 11, j = (i * pasCiel) % n, sy = 1 - (2 * (j + 0.5)) / n, sr = Math.sqrt(1 - sy * sy), ciel: V3 = fin ? [sr * Math.cos(j * 2.399963), sy, sr * Math.sin(j * 2.399963)] : [0, 1, 0];
    const M = new Float32Array(80);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.useProgram(pOmbre.p); gl.viewport(0, 0, COTE, COTE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    const vues = [...dirs.map((d, k) => [k, d] as const), ...(fin ? [[4, ciel] as const] : [])];
    for (const [k, d] of vues) {
      const m = depuis(d, centre, rayon);
      M.set(mul(VERS_TEXTURE, m), k * 16);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbOmbres[k]); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(pOmbre.u.vp, false, m);
      corps(pOmbre, v, false);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);

    const ouv = v.camera.ouverture, dr = fin ? Math.sqrt(a1) * ouv : 0, da = a2 * 6.2832, dx = dr * Math.cos(da), dy = dr * Math.sin(da);
    const jx = fin ? ((halton(i, 11) + a3) % 1) * 2 - 1 : 0, jy = fin ? ((halton(i, 13) + a4) % 1) * 2 - 1 : 0;
    const VP = projection(v.camera, ch.l / ch.h, dx, dy, (jx * 0.75) / ch.l, (jy * 0.75) / ch.h), ax = axes(v.camera), oeil = [0, 1, 2].map((k) => v.camera.oeil[k] + ax.x[k] * dx + ax.y[k] * dy);
    const commun = (P: Prog, vp: Mat, o: number[]) => {
      gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.vp, false, vp); gl.uniform3fv(P.u.oeil, o); gl.uniform3f(P.u.centre, centre[0], ys, centre[2]); gl.uniform3fv(P.u.ambiance, [...v.ambiance]); gl.uniform3fv(P.u.ciel, [...ciel]); gl.uniform1i(P.u.nl, lampes.length); gl.uniform1f(P.u.fin, fin ? 1 : 0); gl.uniform1f(P.u.graine, fin ? i : 0.4);
      gl.uniformMatrix4fv(P.u.omb, false, M);
      if (lampes.length) { gl.uniform3fv(P.u.lv, dirs.flat()); gl.uniform3fv(P.u.lc, lampes.flatMap((l) => [...l.c])); gl.uniform4fv(P.u.lr, lampes.flatMap((l) => [l.rayon, l.bord, 0.12 + l.taille * 0.5, 0])); }
      gl.uniform1i(P.u.env, 0); gl.uniform1i(P.u.ombres, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, v.decor.env); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, ombres);
    };
    const t = v.decor.d.t;
    if (t.sol > 0.02 && !nu) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, ch.reflets.fb); gl.viewport(0, 0, ch.reflets.l, ch.reflets.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const mir = mul(translation(0, ys, 0), mul(new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), translation(0, -ys, 0)));
      commun(pCorps, mul(VP, mir), [oeil[0], 2 * ys - oeil[1], oeil[2]]); gl.uniform1i(pCorps.u.ecrit, 2); gl.uniform1f(pCorps.u.reflet, 1); gl.uniform1f(pCorps.u.lueur, 0);
      gl.frontFace(gl.CW); corps(pCorps, v, true); gl.frontFace(gl.CCW);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, !fin && ch.lisse ? ch.lisse.fb : ch.une.fb); gl.viewport(0, 0, ch.l, ch.h); gl.clearColor(nu?.[0] ?? 0.02, nu?.[1] ?? 0.02, nu?.[2] ?? 0.025, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    commun(pCorps, VP, oeil); gl.uniform1i(pCorps.u.ecrit, 2); gl.uniform1f(pCorps.u.reflet, 0); gl.uniform1f(pCorps.u.lueur, 0);
    corpsAvecSens(v);
    if (nu) { relier(ch, fin); return; }
    commun(pDecor, VP, oeil);
    gl.uniform3fv(pDecor.u.milieu, t && v.decor.d.centre); gl.uniform1f(pDecor.u.echelle, v.decor.d.echelle); gl.uniform1f(pDecor.u.lum, v.decor.d.lum); gl.uniform3fv(pDecor.u.fond, [...v.teinteFond]);
    gl.uniform1f(pDecor.u.part, lampes.length ? t.cle.part : 0); gl.uniform1f(pDecor.u.sol, t.sol); gl.uniform1f(pDecor.u.ysol, ys); gl.uniform2f(pDecor.u.taille, ch.l, ch.h); gl.uniform2f(pDecor.u.secoue, fin ? a3 * 2 - 1 : 0, fin ? (a4 * 2 - 1) * 1.5 : 0);
    const pieds = v.pieds.slice(0, 12); gl.uniform1i(pDecor.u.np, pieds.length); if (pieds.length) gl.uniform4fv(pDecor.u.pieds, pieds.flat());
    gl.uniform1i(pDecor.u.reflets, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ch.reflets.t);
    gl.bindVertexArray(v.decor.vao); gl.drawElements(gl.TRIANGLES, v.decor.nb, gl.UNSIGNED_INT, 0);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null);
    relier(ch, fin);
  }
  function relier(ch: Chambre, fin: boolean) {
    if (!fin && ch.lisse) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ch.lisse.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, ch.une.fb); gl.blitFramebuffer(0, 0, ch.l, ch.h, 0, 0, ch.l, ch.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  }
  /** Une main en miroir se parcourt à l'envers. */
  function corpsAvecSens(v: Vue) {
    const envers = (o: Objet) => { const m = o.os; return m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0; };
    corps(pCorps, { ...v, objets: v.objets.filter((o) => !envers(o)) }, true);
    gl.frontFace(gl.CW); corps(pCorps, { ...v, objets: v.objets.filter(envers) }, true); gl.frontFace(gl.CCW);
  }

  const plein = () => { gl.bindVertexArray(vide); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  /** Du négatif à l'image : halo, couleurs, grain. */
  function tirer(ch: Chambre, source: WebGLTexture, div: number, T: Tirage, vers: WebGLFramebuffer | null, l: number, h: number) {
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const flou = (de: WebGLTexture, a: Toile, dx: number, dy: number, seuil: number, k: number) => { gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.viewport(0, 0, a.l, a.h); gl.useProgram(pHalo.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, de); gl.uniform1i(pHalo.u.t, 0); gl.uniform2f(pHalo.u.pas, dx / a.l, dy / a.h); gl.uniform1f(pHalo.u.seuil, seuil); gl.uniform1f(pHalo.u.div, k); plein(); };
    const [a, b, c, d] = ch.halos;
    flou(source, a, 1, 0, 0.95 / T.expo, div); flou(a.t, b, 0, 1, 0, 1); flou(b.t, c, 1.3, 0, 0, 1); flou(c.t, d, 0, 1.3, 0, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, vers); gl.viewport(0, 0, l, h); gl.useProgram(pTirage.p);
    [source, b.t, d.t].forEach((t, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); });
    const u = pTirage.u;
    gl.uniform1i(u.t, 0); gl.uniform1i(u.h1, 1); gl.uniform1i(u.h2, 2); gl.uniform1f(u.div, div); gl.uniform2f(u.dim, l, h); gl.uniform1f(u.g0, 3);
    for (const k of ["expo", "contraste", "saturation", "chaleur", "halo", "vignette", "grain", "noir", "delave"] as const) gl.uniform1f(u[k], T[k]);
    plein();
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  }
  /** Ajoute une pose à la somme. */
  function ajouter(ch: Chambre, v: Vue, n: number) {
    ch.somme ??= toileDe(ch.l, ch.h);
    if (!ch.poses) { gl.bindFramebuffer(gl.FRAMEBUFFER, ch.somme.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    image(ch, v, ch.poses, n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, ch.somme.fb); gl.viewport(0, 0, ch.l, ch.h); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pCopie.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ch.une.t); gl.uniform1i(pCopie.u.t, 0); plein();
    gl.disable(gl.BLEND);
    ch.poses++;
  }
  const pCopie = compiler(VS_PLEIN, `#version 300 es
precision highp float;in vec2 u;uniform sampler2D t;out vec4 s;void main(){s=min(texelFetch(t,ivec2(gl_FragCoord.xy),0),vec4(24));}`);

  // --- Le viseur
  let viseur: Chambre | null = null;
  function taille(l: number, h: number) {
    if (viseur && viseur.l === l && viseur.h === h) return;
    if (viseur) fermer(viseur);
    toile.width = l; toile.height = h;
    viseur = chambre(l, h, true);
  }
  /** L'image en mouvement. */
  function montrer(v: Vue) {
    const ch = viseur!;
    ch.poses = 0;
    image(ch, v, -1, 1);
    tirer(ch, ch.une.t, 1, v.tirage, null, ch.l, ch.h);
  }
  /** Tout est immobile : une pose de plus. Rend l'avancement, de 0 à 1. */
  function poser(v: Vue, n: number) {
    const ch = viseur!;
    if (ch.poses >= n || demi) return 1;
    ajouter(ch, v, n);
    // les toutes premières poses sont encore grossières : on garde l'image en mouvement jusqu'à ce que la photo soit plus belle qu'elle
    if (ch.poses >= Math.min(n, 12)) tirer(ch, ch.somme!.t, 1 / ch.poses, v.tirage, null, ch.l, ch.h);
    return ch.poses / n;
  }
  const bouger = () => { if (viseur) viseur.poses = 0; };
  /** Change seulement les couleurs d'une photo déjà révélée. */
  function retirer(v: Vue) { const ch = viseur!; if (ch.poses >= 12) tirer(ch, ch.somme!.t, 1 / ch.poses, v.tirage, null, ch.l, ch.h); else montrer(v); }

  /** La vraie photo, en grand. `suivre` reçoit l'avancement ; rend une image prête à ranger dans une toile. */
  async function photo(v: Vue, l: number, h: number, n: number, suivre?: (a: number) => void | Promise<void>): Promise<ImageData> {
    const ch = chambre(l, h, false), sortie = toileDe(l, h, gl.RGBA8);
    try {
      if (demi) { image(ch, v, -1, 1); ch.poses = 1; } else for (let i = 0; i < n; i++) { ajouter(ch, v, n); if (i % 2) { gl.flush(); await suivre?.((i + 1) / n); } }
      tirer(ch, demi ? ch.une.t : ch.somme!.t, demi ? 1 : 1 / ch.poses, v.tirage, sortie.fb, l, h);
      const o = new Uint8ClampedArray(l * h * 4), ligne = l * 4;
      gl.bindFramebuffer(gl.FRAMEBUFFER, sortie.fb); gl.readPixels(0, 0, l, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(o.buffer));
      const tmp = new Uint8ClampedArray(ligne);
      for (let y = 0; y < h >> 1; y++) { const a = y * ligne, b = (h - 1 - y) * ligne; tmp.set(o.subarray(a, a + ligne)); o.copyWithin(a, b, b + ligne); o.set(tmp, b); }
      return new ImageData(o, l, h);
    } finally {
      fermer(ch); sortie.fin(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  }
  // --- Les petites images des choix
  let petite: { ch: Chambre; sortie: Toile } | null = null;
  const lirePetite = (l: number, h: number) => { const o = new Uint8ClampedArray(l * h * 4); gl.readPixels(0, 0, l, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(o.buffer)); const r = new Uint8ClampedArray(o.length); for (let y = 0; y < h; y++) r.set(o.subarray((h - 1 - y) * l * 4, (h - y) * l * 4), y * l * 4); return new ImageData(r, l, h); };
  function petiteDe(l: number, h: number) {
    if (petite && (petite.ch.l !== l || petite.ch.h !== h)) { fermer(petite.ch); petite.sortie.fin(); petite = null; }
    return (petite ??= { ch: chambre(l, h, true), sortie: toileDe(l, h, gl.RGBA8) });
  }
  /** Une image simple, toute petite. `nu` : sans le décor, sur cette couleur. */
  function vignette(v: Vue, l: number, h: number, nu?: V3) {
    const { ch, sortie } = petiteDe(l, h);
    image(ch, v, -1, 1, nu); tirer(ch, ch.une.t, 1, v.tirage, sortie.fb, l, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sortie.fb);
    return lirePetite(l, h);
  }
  return { gl, vignette, envoyer, visage, oublier, envoyerDecor, ecriture, taille, montrer, poser, bouger, retirer, photo, limite: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number };
}

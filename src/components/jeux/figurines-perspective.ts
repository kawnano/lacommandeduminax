/**
 * Les figurines 3D du site (public/bande/corps) posées dans une vraie scène en perspective, pour les jeux vus de haut ou de près
 * (d'abord Le poids lourd). Même format et même lumière que figurines3d.ts, avec en plus une caméra libre, une bascule du corps
 * (soulevé, projeté, qui tombe) et une ombre portée au sol. Le jeu garde son contexte WebGL2 : il dessine son décor, puis appelle
 * `dessiner`. Mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */
import type { Humeur, Preparateur } from "@/components/figurines/visage-jeu";
import type { Proportions } from "@/lib/figurines-animees";
import { deballer, lumiere, tourner, type Modele } from "./figurines3d";

export type PosePerspective = {
  modele: Modele;
  proportions: Proportions;
  /** Où sont les pieds, dans le monde. */
  x: number;
  y: number;
  z: number;
  /** Tournée vers `lacet`, basculée en avant de `tangage`, penchée de côté de `roulis`, autour de la hauteur `pivotY`. */
  lacet: number;
  tangage: number;
  roulis: number;
  pivotY: number;
  jA: number;
  jB: number;
  ecrase: number;
  taille: number;
  flash: number;
  teinte: readonly [number, number, number];
  sansOmbre: boolean;
  /** La tête tournée vers le côté (radians) ; 0 par défaut. */
  regard?: number;
  /** Ce que dit son visage, pour un modèle chargé avec un visage. */
  humeur?: Humeur;
};
/** De quel côté part l'ombre (par mètre de hauteur) et la couleur du sol dessous. */
export type OmbreAuSol = { x: number; z: number; teinte: readonly [number, number, number] };
/** Les points d'un modèle (quatre cases par point, à l'échelle du modèle), pour mouler un objet dessus (un masque sur le visage). */
export type Releve = { points: Int16Array; indices: Uint16Array };

const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;
uniform float echelle,portee,pied,cou,hanche,tete,corps,jA,jB,ecrase,regard,taille,larg,ombre;uniform vec2 prof,fuite;
uniform mat4 vp;uniform mat3 rot;uniform vec3 pos,pivotC,L[9];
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
 W=pos+rot*(q*taille-pivotC);N=rot*o;
 if(ombre>0.){W.xz+=max(W.y,0.)*fuite;W.y=.012;}
 C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);J=l2.y;D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 gl_Position=vp*vec4(W,1);
}`;
const PIXEL = `#version 300 es
precision highp float;in vec3 N,D,W;in vec4 C;in float V,J;uniform float flash,ombre;uniform vec3 teinte,oeil,dessous;out vec4 s;
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
void main(){if(ombre>0.){s=vec4(dessous,1);return;}
 if(J<0.)discard;
 vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil);float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.6*teinte;
 c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;c=mix(c,vec3(1),flash);
 s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;

function rotation(lacet: number, tangage: number, roulis: number) {
  const a = Math.cos(lacet);
  const b = Math.sin(lacet);
  const c = Math.cos(tangage);
  const d = Math.sin(tangage);
  const e = Math.cos(roulis);
  const f = Math.sin(roulis);
  // Ry * Rx * Rz, colonnes
  return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]);
}

/** Compile un programme et range ses uniformes par nom ; null si la carte graphique le refuse. */
export function programme(gl: WebGL2RenderingContext, sommet: string, pixel: string) {
  const p = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, sommet],
    [gl.FRAGMENT_SHADER, pixel],
  ] as const) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const U: Record<string, WebGLUniformLocation | null> = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const nom = gl.getActiveUniform(p, i)!.name.replace("[0]", "");
    U[nom] = gl.getUniformLocation(p, nom);
  }
  return { p, U };
}

/** Hauteur de la figurine debout (tête agrandie comprise), pour une taille donnée. */
export const hauteurFigurine = (m: Modele, r: Proportions, taille: number) => ((r.cou - m.bas) * r.corps + (m.haut - r.cou) * r.tete) * taille;

/**
 * La place exacte de la tête dans le monde (colonnes) : du repère du modèle à la scène, pour y poser un objet qui la suit
 * (un masque, un chapeau). Mêmes calculs que le sommet dessiné.
 */
export function matriceTete(f: PosePerspective): Float32Array {
  const m = f.modele;
  const r = f.proportions;
  const R = rotation(f.lacet, f.tangage, f.roulis);
  const c = Math.cos(f.regard ?? 0);
  const s = Math.sin(f.regard ?? 0);
  const kx = f.taille * r.tete * (1 - f.ecrase / 2);
  const ky = f.taille * r.tete * (1 + f.ecrase);
  const dy = f.taille * (1 + f.ecrase) * ((r.cou - m.bas) * r.corps - r.cou * r.tete) - f.pivotY;
  // R * (la tête tournée, agrandie, posée sur le cou)
  const o = new Float32Array(16);
  const colonnes = [
    [kx * c, 0, -kx * s],
    [0, ky, 0],
    [kx * s, 0, kx * c],
    [0, dy, 0],
  ];
  colonnes.forEach(([x, y, z], k) => {
    for (let l = 0; l < 3; l++) o[k * 4 + l] = R[l] * x + R[3 + l] * y + R[6 + l] * z;
  });
  o[12] += f.x;
  o[13] += f.y + f.pivotY;
  o[14] += f.z;
  o[15] = 1;
  return o;
}

const OMBRE: OmbreAuSol = { x: 0.16, z: -0.22, teinte: [0.62, 0.5, 0.62] };

export function creerFigurines(gl: WebGL2RenderingContext, ombreAuSol: OmbreAuSol = OMBRE) {
  const prog = programme(gl, SOMMET, PIXEL);
  if (!prog) return null;
  const { p, U } = prog;
  const L = lumiere();
  const R = new Float32Array(27);

  async function charger(adresse: string, signal?: AbortSignal, relever?: (r: Releve, m: Modele) => void, preparer?: Preparateur): Promise<Modele> {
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
      if (y < bas) bas = y;
      if (y > haut) haut = y;
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const tampon = (d: AllowSharedBufferSource, cible: number = gl.ARRAY_BUFFER) => {
      const b = gl.createBuffer();
      gl.bindBuffer(cible, b);
      gl.bufferData(cible, d, visage && cible === gl.ARRAY_BUFFER ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      return b;
    };
    const champ = (i: number, nb: number, type: number, norme: boolean, pas: number, debut: number) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, norme, pas, debut);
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
    const modele = { vao, nb: m.indices.length, echelle, portee: (m.portee * 127) / 63, bas, haut, visage };
    relever?.({ points: m.points, indices: m.indices }, modele);
    return modele;
  }

  /** Dessine les figurines, ou seulement leurs ombres sur le sol (le jeu choisit le mélange et où elles ont le droit de tomber). */
  function dessiner(vp: Float32Array, oeil: readonly number[], liste: PosePerspective[], ombre: boolean) {
    gl.useProgram(p);
    gl.uniformMatrix4fv(U.vp, false, vp);
    gl.uniform3fv(U.oeil, oeil);
    gl.uniform1f(U.ombre, ombre ? 1 : 0);
    gl.uniform2f(U.fuite, ombreAuSol.x, ombreAuSol.z);
    gl.uniform3fv(U.dessous, ombreAuSol.teinte);
    for (const f of liste) {
      if (ombre && f.sansOmbre) continue;
      const m = f.modele;
      const r = f.proportions;
      if (f.humeur && !ombre) m.visage?.vivre(f.humeur);
      gl.uniform1f(U.echelle, m.echelle);
      gl.uniform1f(U.portee, m.portee);
      gl.uniform1f(U.pied, m.bas);
      for (const k of ["cou", "hanche", "tete", "corps", "larg"] as const) gl.uniform1f(U[k], r[k]);
      gl.uniform2f(U.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
      for (const k of ["jA", "jB", "ecrase", "taille", "flash"] as const) gl.uniform1f(U[k], f[k]);
      gl.uniform1f(U.regard, f.regard ?? 0);
      gl.uniform3fv(U.teinte, f.teinte);
      gl.uniform3f(U.pivotC, 0, f.pivotY, 0);
      gl.uniform3f(U.pos, f.x, f.y + f.pivotY, f.z);
      gl.uniformMatrix3fv(U.rot, false, rotation(f.lacet, f.tangage, f.roulis));
      if (!ombre) gl.uniform3fv(U.L, tourner(L, f.lacet, R));
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindVertexArray(null);
  }

  return { charger, dessiner };
}
export type Figurines = NonNullable<ReturnType<typeof creerFigurines>>;

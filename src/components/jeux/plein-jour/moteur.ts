/**
 * Le moteur des décors en plein jour, en WebGL direct (aucune bibliothèque) : un soleil et ses ombres portées, un ciel, de la brume au
 * loin, les volumes de ../ville3d/briques.ts, des panneaux écrits (enseignes, étiquettes) et les figurines du site, avec une caméra qui
 * se cale dans la place laissée libre par l'interface. Jeux : La file, La balance. Mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */
import { logiciel } from "../carte-graphique";
import { rendreToile } from "../toile-rendue";
import { Maille, type P3 } from "../ville3d/briques";
import type { Preparateur } from "@/components/figurines/visage-jeu";
import { creerFigurines, type ModeleFigurine, type PoseFigurine } from "./figurines";
import { croix, IDENTITE, mul, norme, scalaire, type Matrice } from "./matrices";
import type { Panneau } from "./panneaux";
import { compiler, type Programme } from "./programme";

const FIN = `vec3 fin(vec3 c){c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}`;
const OMBRE = `float aLOmbre(vec3 w,vec3 n){vec4 l=LVP*vec4(w+n*.07,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.)return 1.;u.z-=.0009;const float d=1.3/2048.;float r=texture(carte,u);
 r+=texture(carte,u+vec3(d,d*.4,0));r+=texture(carte,u+vec3(-d,-d*.4,0));r+=texture(carte,u+vec3(-d*.4,d,0));r+=texture(carte,u+vec3(d*.4,-d,0));r+=texture(carte,u+vec3(d*1.6,-d*1.6,0));r+=texture(carte,u+vec3(-d*1.6,d*1.6,0));return r/7.;}`;
const LUMIERE = `uniform vec3 oeil,soleil,cSoleil,ciel,sol,brume;uniform float densite,debut;uniform mat4 LVP;uniform sampler2DShadow carte;${FIN}${OMBRE}
vec3 eclairer(vec3 a,vec3 n,vec3 W,float brille,float ao){vec3 v=normalize(oeil-W);float nl=max(dot(n,soleil),0.),o=nl>0.?aLOmbre(W,n):0.;
 vec3 L=cSoleil*nl*o+mix(sol,ciel,n.y*.5+.5)*ao;float f=pow(1.-max(dot(n,v),0.),4.);vec3 h=normalize(v+soleil);
 return a*L+(cSoleil*pow(max(dot(n,h),0.),mix(14.,90.,brille))*o*.4+ciel*f*.7)*brille*ao;}
vec3 loin(vec3 c,vec3 W){return mix(brume,c,exp(-max(length(W-oeil)-debut,0.)*densite));}`;
const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;
uniform mat4 VP,M;out vec3 W,N;out vec4 C,E;void main(){vec4 w=M*vec4(p,1);W=w.xyz;N=mat3(M)*n.xyz;C=c;E=e;gl_Position=VP*w;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 W,N;in vec4 C,E;out vec4 s;${LUMIERE}
void main(){vec3 n=normalize(gl_FrontFacing?N:-N),a=C.rgb*C.rgb;vec3 c=eclairer(a,n,W,C.a,E.g)+a*E.r*2.6;s=vec4(fin(loin(c,W)),1);}`;
const FS_VIDE = `#version 300 es
precision mediump float;void main(){}`;
// Un panneau écrit : un rectangle de 1 sur 1 posé par sa matrice, sa face vers +z.
const VS_P = `#version 300 es
uniform mat4 VP,M;out vec2 u;out vec3 W,N;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);u=vec2(q.x,1.-q.y);vec4 w=M*vec4(q-.5,0,1);W=w.xyz;N=normalize(mat3(M)*vec3(0,0,1));gl_Position=VP*w;}`;
const FS_P = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec2 u;in vec3 W,N;out vec4 s;uniform sampler2D image;uniform float opacite,lueur;${LUMIERE}
void main(){vec4 t=texture(image,u);if(t.a*opacite<.02)discard;vec3 a=pow(t.rgb/max(t.a,.001),vec3(2.2));vec3 c=mix(eclairer(a,N,W,.12,1.),a*1.35,lueur);s=vec4(fin(loin(c,W)),t.a*opacite);}`;
// Confettis, boulons, débris : la même petite pièce, posée beaucoup de fois.
const VS_M = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;layout(location=4)in vec4 i0;layout(location=5)in vec2 i1;layout(location=6)in vec3 i2;
uniform mat4 VP;out vec3 W,N;out vec4 C,E;void main(){float a=i1.x,b=i1.y;mat3 r=mat3(cos(a),sin(a),0,-sin(a),cos(a),0,0,0,1)*mat3(1,0,0,0,cos(b),sin(b),0,-sin(b),cos(b));W=i0.xyz+r*p*i0.w;N=r*n.xyz;C=vec4(sqrt(i2),c.a);E=e;gl_Position=VP*vec4(W,1);}`;
const VS_CIEL = `#version 300 es
out vec2 u;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=q*2.-1.;gl_Position=vec4(u,.99999,1);}`;
const FS_CIEL = `#version 300 es
precision highp float;in vec2 u;out vec4 s;uniform vec3 X,Y,Z,haut,bas,sousH,soleil,cSoleil;uniform vec4 opt;uniform float t,pente;${FIN}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return bruit(p)*.5+bruit(p*2.1+3.)*.28+bruit(p*4.3+7.)*.14+bruit(p*8.7)*.08;}
void main(){vec3 d=normalize(X*(u.x*opt.x-opt.z)+Y*(u.y*opt.y-opt.w)-Z);float y=d.y;vec3 c=mix(bas,haut,pow(clamp(y*pente+.03,0.,1.),.7));c=mix(c,sousH,smoothstep(.0,-.35,y));
 float k=max(dot(d,soleil),0.);c+=cSoleil*(pow(k,900.)*3.+pow(k,40.)*.16+pow(k,6.)*.1);
 if(y>0.){vec2 q=d.xz/(y+.22)*1.1+vec2(t*.006,0.);float n=fbm(q*1.3);c=mix(c,mix(vec3(1.),cSoleil*.42,.3),smoothstep(.55,.86,n)*.5*smoothstep(.02,.3,y));}
 s=vec4(fin(c),1);}`;


export type Envoi = { vao: WebGLVertexArrayObject; nb: number };
export type Objet = { maille: Envoi; M?: Matrice; sansOmbre?: boolean };
/**
 * Un panneau posé : un rectangle de 1 sur 1 mis à sa taille et à sa place par `M`, sa face vers +z. `lueur` : de 0 (éclairé comme le
 * reste, à l'ombre s'il y est) à 1 (sa propre lumière : un écran, un rayon, un visage qu'on doit toujours lire).
 */
export type PanneauPose = { p: Panneau; M: Matrice; opacite?: number; lueur?: number };
/** Une petite pièce qui vole (confetti, boulon) : place, taille, deux rotations, couleur. */
export type Piece = { x: number; y: number; z: number; e: number; a: number; b: number; c: P3 };
/**
 * La caméra : elle montre au moins `demiL` sur `demiH` autour de `cible`, dans la place laissée par `marges` (haut, droite, bas, gauche,
 * en pixels) à l'interface. `lacet` et `pente` la font tourner autour de la cible.
 */
export type Vue = { cible: P3; lacet: number; pente: number; demiL: number; demiH: number; fov: number; marges: [number, number, number, number] };
export type Ambiance = {
  soleil: P3;
  cSoleil: P3;
  ciel: P3;
  sol: P3;
  brume: P3;
  densite: number;
  /** Le ciel : en haut, à l'horizon, et à quelle vitesse il passe de l'un à l'autre. */
  haut: P3;
  bas: P3;
  montee: number;
};
export type Scene = {
  vue: Vue;
  ambiance: Ambiance;
  objets: Objet[];
  figurines: PoseFigurine[];
  panneaux: PanneauPose[];
  pieces: readonly Piece[];
  /** Où tombent les ombres : autour de quel point, sur quel rayon. */
  ombre: { centre: P3; rayon: number };
  t: number;
};
export type PleinJour = {
  mailler: (m: Maille) => Envoi;
  panneau: (l: number, h: number) => Panneau;
  charger: (adresse: string, signal?: AbortSignal, visage?: Preparateur) => Promise<ModeleFigurine>;
  taille: (l: number, h: number, finesse: number) => void;
  rendre: (s: Scene) => void;
  /** Un point de la scène, en pixels de l'écran, d'après la dernière image. */
  projeter: (p: P3) => { x: number; y: number };
  perdue: () => boolean;
  detruire: () => void;
};

const regarder = (oeil: P3, cible: P3) => {
  const z = norme([oeil[0] - cible[0], oeil[1] - cible[1], oeil[2] - cible[2]]);
  const x = norme(croix([0, 1, 0], z));
  const y = croix(z, x);
  return { x, y, z, M: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -scalaire(x, oeil), -scalaire(y, oeil), -scalaire(z, oeil), 1]) };
};

/** Le côté de la carte des ombres, et le nombre de petites pièces qui volent en même temps. */
const COTE_OMBRE = 2048;
const MAX_PIECES = 420;
const PROFONDEUR_OMBRE = 60;
const LOIN = 420;

/**
 * Le moteur sur cette toile ; null si l'appareil ne sait pas faire, ou s'il n'a pas de carte graphique (une scène entière y serait trop
 * lente), sauf `forcer`. Au jeu de montrer alors son dessin à plat.
 */
export function creerPleinJour(toile: HTMLCanvasElement, { forcer = false }: { forcer?: boolean } = {}): PleinJour | null {
  const contexte = toile.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!contexte) return null;
  const gl: WebGL2RenderingContext = contexte;
  const detruire = () => rendreToile(gl);
  if (typeof DecompressionStream === "undefined" || (!forcer && logiciel(gl))) {
    detruire();
    return null;
  }
  const P = {
    decor: compiler(gl, VS, FS),
    ombre: compiler(gl, VS, FS_VIDE),
    panneau: compiler(gl, VS_P, FS_P),
    pieces: compiler(gl, VS_M, FS),
    ciel: compiler(gl, VS_CIEL, FS_CIEL),
  };
  const figurines = creerFigurines(gl);
  const vide = gl.createVertexArray();
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  const carte = gl.createTexture();
  const cadre = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, carte);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, COTE_OMBRE, COTE_OMBRE);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, cadre);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, carte, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const tampon = (d: BufferSource, cible: number = gl.ARRAY_BUFFER) => {
    gl.bindBuffer(cible, gl.createBuffer());
    gl.bufferData(cible, d, gl.STATIC_DRAW);
  };
  function mailler(m: Maille): Envoi {
    const { sommets, indices } = m.emballer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    tampon(sommets);
    for (const [i, nb, type, normalise, debut] of [
      [0, 3, gl.FLOAT, false, 0],
      [1, 4, gl.BYTE, true, 12],
      [2, 4, gl.UNSIGNED_BYTE, true, 16],
      [3, 4, gl.UNSIGNED_BYTE, true, 20],
    ] as const) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, normalise, 24, debut);
    }
    tampon(indices, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { vao, nb: indices.length };
  }

  // Les petites pièces : une boîte plate, posée beaucoup de fois ; leurs places sont réécrites à chaque image.
  const piece = mailler(new Maille().peindre("#ffffff", { brille: 0.3 }).boite(0, 0, 0, 0.5, 0.32, 0.09, 0.03, ""));
  const places = new Float32Array(MAX_PIECES * 9);
  const tPlaces = gl.createBuffer();
  gl.bindVertexArray(piece.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, tPlaces);
  gl.bufferData(gl.ARRAY_BUFFER, places.byteLength, gl.DYNAMIC_DRAW);
  for (const [i, nb, debut] of [
    [4, 4, 0],
    [5, 2, 16],
    [6, 3, 24],
  ]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, nb, gl.FLOAT, false, 36, debut);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);

  function panneau(l: number, h: number): Panneau {
    const c = document.createElement("canvas");
    c.width = l;
    c.height = h;
    const texture = gl.createTexture();
    const maj = () => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    };
    return { g: c.getContext("2d")!, l, h, texture, maj };
  }

  let VP: Matrice = IDENTITE;
  let L = 1;
  let H = 1;
  let oeil: P3 = [0, 0, 10];

  function cadrer(v: Vue) {
    const [mh, md, mb, mg] = v.marges;
    const k = Math.min(Math.max(60, L - mg - md) / (2 * v.demiL), Math.max(60, H - mh - mb) / (2 * v.demiH));
    const ty = Math.tan(v.fov / 2);
    const tx = (ty * L) / H;
    const D = H / 2 / k / ty;
    const c = Math.cos(v.pente);
    oeil = [v.cible[0] + Math.sin(v.lacet) * c * D, v.cible[1] + Math.sin(v.pente) * D, v.cible[2] + Math.cos(v.lacet) * c * D];
    const V = regarder(oeil, v.cible);
    const dx = (mg - md) / L;
    const dy = (mb - mh) / H;
    const pres = Math.max(0.3, D * 0.06);
    VP = mul(new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, -dx, -dy, (LOIN + pres) / (pres - LOIN), -1, 0, 0, (2 * LOIN * pres) / (pres - LOIN), 0]), V.M);
    return { V, tx, ty, dx: dx * tx, dy: dy * ty, D };
  }
  const projeter = ([x, y, z]: P3) => {
    const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
    return { x: (((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w) * 0.5 + 0.5) * L, y: (0.5 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) * 0.5) * H };
  };
  function taille(l: number, h: number, finesse: number) {
    L = l;
    H = h;
    const a = Math.max(1, Math.round(l * finesse));
    const b = Math.max(1, Math.round(h * finesse));
    if (toile.width !== a || toile.height !== b) {
      toile.width = a;
      toile.height = b;
    }
  }

  function rendre(s: Scene) {
    const cam = cadrer(s.vue);
    const A = s.ambiance;
    const soleil = norme(A.soleil);
    const { centre, rayon } = s.ombre;
    const VL = regarder([centre[0] + soleil[0] * PROFONDEUR_OMBRE, centre[1] + soleil[1] * PROFONDEUR_OMBRE, centre[2] + soleil[2] * PROFONDEUR_OMBRE], centre);
    const LVP = mul(new Float32Array([1 / rayon, 0, 0, 0, 0, 1 / rayon, 0, 0, 0, 0, -1 / PROFONDEUR_OMBRE, 0, 0, 0, -1, 1]), VL.M);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    // 1. Les ombres
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cadre);
    gl.viewport(0, 0, COTE_OMBRE, COTE_OMBRE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    gl.useProgram(P.ombre.p);
    gl.uniformMatrix4fv(P.ombre.u.VP, false, LVP);
    const poser = (u: Programme["u"], o: Objet) => {
      gl.uniformMatrix4fv(u.M, false, o.M ?? IDENTITE);
      gl.bindVertexArray(o.maille.vao);
      gl.drawElements(gl.TRIANGLES, o.maille.nb, gl.UNSIGNED_INT, 0);
    };
    for (const o of s.objets) if (!o.sansOmbre) poser(P.ombre.u, o);
    figurines.dessiner(LVP, oeil, s.figurines);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, toile.width, toile.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, carte);
    const eclairer = ({ p, u }: Programme) => {
      gl.useProgram(p);
      gl.uniform3fv(u.oeil, oeil);
      gl.uniform3fv(u.soleil, soleil);
      for (const k of ["cSoleil", "ciel", "sol", "brume"] as const) gl.uniform3fv(u[k], A[k]);
      gl.uniform1f(u.densite, A.densite);
      gl.uniform1f(u.debut, cam.D);
      gl.uniformMatrix4fv(u.LVP, false, LVP);
      gl.uniform1i(u.carte, 0);
      gl.uniformMatrix4fv(u.VP, false, VP);
    };
    // 2. Le décor, les petites pièces, les figurines
    eclairer(P.decor);
    for (const o of s.objets) poser(P.decor.u, o);
    const nb = Math.min(MAX_PIECES, s.pieces.length);
    if (nb) {
      for (let i = 0; i < nb; i++) {
        const q = s.pieces[i];
        places.set([q.x, q.y, q.z, q.e, q.a, q.b, ...q.c], i * 9);
      }
      gl.bindVertexArray(piece.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, tPlaces);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, places, 0, nb * 9);
      eclairer(P.pieces);
      gl.drawElementsInstanced(gl.TRIANGLES, piece.nb, gl.UNSIGNED_INT, 0, nb);
    }
    figurines.dessiner(VP, oeil, s.figurines, { brume: A.brume, densite: A.densite, debut: cam.D, LVP });
    // 3. Le ciel, derrière tout
    gl.depthFunc(gl.LEQUAL);
    const c = P.ciel.u;
    gl.useProgram(P.ciel.p);
    gl.uniform3fv(c.X, cam.V.x);
    gl.uniform3fv(c.Y, cam.V.y);
    gl.uniform3fv(c.Z, cam.V.z);
    gl.uniform4f(c.opt, cam.tx, cam.ty, cam.dx, cam.dy);
    gl.uniform3fv(c.haut, A.haut);
    gl.uniform3fv(c.bas, A.bas);
    gl.uniform3fv(c.sousH, A.brume);
    gl.uniform3fv(c.soleil, soleil);
    gl.uniform3fv(c.cSoleil, A.cSoleil);
    gl.uniform1f(c.t, s.t);
    gl.uniform1f(c.pente, A.montee);
    gl.bindVertexArray(vide);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 4. Les panneaux écrits, par-dessus leurs planches
    if (s.panneaux.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      eclairer(P.panneau);
      gl.uniform1i(P.panneau.u.image, 1);
      gl.activeTexture(gl.TEXTURE1);
      for (const q of s.panneaux) {
        gl.bindTexture(gl.TEXTURE_2D, q.p.texture);
        gl.uniformMatrix4fv(P.panneau.u.M, false, q.M);
        gl.uniform1f(P.panneau.u.opacite, q.opacite ?? 1);
        gl.uniform1f(P.panneau.u.lueur, q.lueur ?? 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }

  return { mailler, panneau, charger: figurines.charger, taille, rendre, projeter, perdue: () => gl.isContextLost(), detruire };
}

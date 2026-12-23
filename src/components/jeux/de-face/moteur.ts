/**
 * Le moteur des décors vus de face, en WebGL direct (aucune bibliothèque) : le plan z = 0 de la scène colle exactement à l'écran, donc les
 * vrais boutons de la page tombent pile sur les objets en volume, même quand l'œil bouge un peu. Volumes de ../ville3d/briques.ts, images à
 * plat (craie, texte, affiche), figurines du site avec leur visage, en entier ou la tête seule, soleil et ombres portées, lampes, poussières.
 * Jeux : la Tierlist, Le nain et les 5 questions. Mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */
import { logiciel } from "../carte-graphique";
import { rendreToile } from "../toile-rendue";
import { Maille, type P3 } from "../ville3d/briques";
import { croix, IDENTITE, mul, norme, scalaire, type Matrice } from "../plein-jour/matrices";
import { compiler, type Programme } from "../plein-jour/programme";
import { creerFigurines, type FigurineDeFace } from "./figurines";

/** Combien de lampes éclairent la scène en même temps, et combien de poussières volent. */
const NB_LAMPES = 8;
const MAX_POUSSIERES = 600;
const COTE_OMBRE = 2048;

export const FIN = "vec3 fin(vec3 c){c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}";
const LUMIERE = `
uniform mat4 LVP;uniform sampler2DShadow ombre;uniform vec3 oeil,soleil,lumSoleil,ciel,sol,loin;uniform vec2 brume;
uniform vec4 lampes[${NB_LAMPES}];uniform vec3 lampesC[${NB_LAMPES}];
${FIN}
float aLOmbre(vec3 w,vec3 n){vec4 l=LVP*vec4(w+n*.04,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.)return 1.;u.z-=.0012;float r=texture(ombre,u);const float d=1.6/${COTE_OMBRE}.;
 r+=texture(ombre,u+vec3(d,d*.4,0))+texture(ombre,u+vec3(-d,-d*.4,0))+texture(ombre,u+vec3(-d*.4,d,0))+texture(ombre,u+vec3(d*.4,-d,0));return r*.2;}
vec3 recu(vec3 W,vec3 n,float ao,float o){vec3 L=lumSoleil*max(dot(n,soleil),0.)*o+mix(sol,ciel,n.y*.5+.5)*ao;
 for(int i=0;i<${NB_LAMPES};i++){vec3 d=lampes[i].xyz-W;float r=length(d),k=max(1.-r/lampes[i].w,0.);L+=lampesC[i]*k*k*(.25+.75*max(dot(n,d/r),0.))*mix(ao,1.,.3);}return L;}
vec3 profondeur(vec3 c,float z){return mix(c,loin,smoothstep(brume.x,brume.y,z));}`;
const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;
uniform mat4 VP,M;out vec3 W,N;out vec4 C,E;
void main(){vec4 w=M*vec4(p,1);W=w.xyz;N=mat3(M)*n.xyz;C=c;E=e;gl_Position=VP*w;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 W,N;in vec4 C,E;out vec4 s;uniform float braise;uniform vec4 teinte;${LUMIERE}
void main(){vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(oeil-W),a=C.rgb*C.rgb*teinte.rgb;float ao=E.g,o=dot(n,soleil)>0.?aLOmbre(W,n):0.;
 vec3 c=a*recu(W,n,ao,o),h=normalize(v+soleil);float f=pow(1.-max(dot(n,v),0.),4.);
 c+=(lumSoleil*pow(max(dot(n,h),0.),mix(10.,90.,C.a))*o*.4+ciel*f*1.2)*C.a*ao;
 for(int i=0;i<${NB_LAMPES};i++){vec3 d=lampes[i].xyz-W;float r=length(d),k=max(1.-r/lampes[i].w,0.);c+=lampesC[i]*k*k*pow(max(dot(n,normalize(v+d/r)),0.),mix(10.,60.,C.a))*C.a*.5*ao;}
 c+=a*E.r*3.2*braise;c=mix(c,vec3(1.),teinte.a);s=vec4(fin(profondeur(c,W.z)),1.);}`;
const VS_OMBRE = `#version 300 es
layout(location=0)in vec3 p;uniform mat4 VP,M;void main(){gl_Position=VP*M*vec4(p,1);}`;
export const VIDE = `#version 300 es
precision mediump float;void main(){}`;
// Une image à plat (craie, texte d'une carte, affiche) : lumière, ombres et grain de craie.
const VS_IMAGE = `#version 300 es
uniform mat4 VP,M;uniform vec2 demi;out vec3 W;out vec2 U,Q;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);U=vec2(q.x,1.-q.y);vec4 w=M*vec4((q*2.-1.)*demi,0,1);Q=(q*2.-1.)*demi;W=w.xyz;gl_Position=VP*w;}`;
const FS_IMAGE = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 W;in vec2 U,Q;out vec4 s;uniform sampler2D image;uniform float grain,force,fidele;uniform vec3 normale;${LUMIERE}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 t=texture(image,U);if(t.a<.003)discard;vec3 a=t.rgb/t.a;float al=t.a;
 if(fidele>0.){float o=mix(.72,1.,aLOmbre(W,normale));s=vec4(a*o*fidele,1.)*al*force;return;}
 a*=a;if(grain>0.){float b=bruit(Q*62.)*.55+bruit(Q*140.+9.)*.45;al*=mix(1.,smoothstep(.2,.62,b+t.a*.18),grain);}
 vec3 L=recu(W,normale,1.,aLOmbre(W,normale));s=vec4(fin(profondeur(a*L,W.z)),1.)*al*force;}`;
const VS_ROND = `#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec4 c;layout(location=2)in vec2 k;uniform mat4 VP;out vec2 u;out vec4 C;out float dur;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=q;C=c;dur=k.y;gl_Position=VP*vec4(p.xyz+vec3(q*p.w,0),1);C.a=k.x;}`;
const FS_ROND = `#version 300 es
precision mediump float;in vec2 u;in vec4 C;in float dur;out vec4 s;void main(){float r=length(u);float a=mix(pow(max(1.-r,0.),2.2),smoothstep(1.,.86,r),dur);s=vec4(C.rgb*a,C.a*a);}`;

/** Ce qu'on montre : le rectangle (x, y, demiL, demiH) du plan z = `plan` (0) remplit l'écran, d'où que l'œil regarde. */
export type CameraDeFace = { x: number; y: number; demiL: number; demiH: number; oeil: P3; plan?: number };
export type AmbianceDeFace = { fond: P3; loin: P3; brume: [number, number]; lumSoleil: P3; ciel: P3; sol: P3 };
export type Volume = { vao: WebGLVertexArrayObject; nb: number; liberer: () => void };
/** `teinte` multiplie la couleur, `flash` l'éclaircit, `braise` règle ce qui luit, `nb` coupe le volume en cours de route (une mèche qui brûle). */
export type ObjetDeFace = { maille: Volume; M?: Matrice; teinte?: P3; flash?: number; braise?: number; nb?: number; sansOmbre?: boolean };
export type Image = { texture: WebGLTexture; maj: () => void; liberer: () => void };
/** Une image posée, de `l` sur `h`. `grain` : la craie ; `force` : l'opacité ; `fidele` : ses vraies couleurs (une affiche), plus ou moins claires. */
export type ImageDeFace = { image: Image; M: Matrice; l: number; h: number; grain?: number; force?: number; fidele?: number };
/** Une poussière, une étincelle (a : 0) ou un confetti (dur : 1). */
export type Rond = { x: number; y: number; z: number; r: number; c: readonly number[]; a?: number; dur?: number };
export type Lampe = { x: number; y: number; z: number; r: number; c: P3 };
export type SceneDeFace = { camera: CameraDeFace; ambiance: AmbianceDeFace; objets: ObjetDeFace[]; images: ImageDeFace[]; figurines: FigurineDeFace[]; ronds: Rond[]; lampes: Lampe[]; t: number };

const ortho = (hx: number, hy: number, pres: number, loin: number): Matrice => new Float32Array([1 / hx, 0, 0, 0, 0, 1 / hy, 0, 0, 0, 0, -2 / (loin - pres), 0, 0, 0, -(loin + pres) / (loin - pres), 1]);
function regarder(oeil: P3, cible: P3): Matrice {
  const z = norme([oeil[0] - cible[0], oeil[1] - cible[1], oeil[2] - cible[2]]);
  const x = norme(croix([0, 1, 0], z));
  const y = croix(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -scalaire(x, oeil), -scalaire(y, oeil), -scalaire(z, oeil), 1]);
}
function decalee({ x, y, demiL, demiH, oeil, plan = 0 }: CameraDeFace): Matrice {
  const n = 2;
  const f = 90;
  const k = n / (oeil[2] - plan);
  const g = (x - demiL - oeil[0]) * k;
  const d = (x + demiL - oeil[0]) * k;
  const b = (y - demiH - oeil[1]) * k;
  const h = (y + demiH - oeil[1]) * k;
  const P = new Float32Array([(2 * n) / (d - g), 0, 0, 0, 0, (2 * n) / (h - b), 0, 0, (d + g) / (d - g), (h + b) / (h - b), -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0]);
  return mul(P, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -oeil[0], -oeil[1], -oeil[2], 1]));
}

type Pose = { rx?: number; ry?: number; rz?: number; e?: number; ex?: number; ey?: number; ez?: number };
/** Poser un objet : sa place, ses tours (rz, puis rx, puis ry), sa taille. */
export function placer(x: number, y: number, z: number, { rx = 0, ry = 0, rz = 0, e = 1, ex = e, ey = e, ez = e }: Pose = {}): Matrice {
  const a = Math.cos(ry);
  const b = Math.sin(ry);
  const c = Math.cos(rx);
  const d = Math.sin(rx);
  const p = Math.cos(rz);
  const q = Math.sin(rz);
  return new Float32Array([(a * p + b * d * q) * ex, c * q * ex, (-b * p + a * d * q) * ex, 0, (-a * q + b * d * p) * ey, c * p * ey, (b * q + a * d * p) * ey, 0, b * c * ez, -d * ez, a * c * ez, 0, x, y, z, 1]);
}

export type MoteurDeFace = NonNullable<ReturnType<typeof creerDeFace>>;

/** `reflet` : ce que le sol renvoie sur les figurines. Rend null si l'appareil ne sait pas faire ou n'a pas de carte graphique, sauf `forcer`. */
export function creerDeFace(toile: HTMLCanvasElement, { forcer = false, soleil = [-0.45, 0.8, 0.7], reflet = [0.5, 0.45, 0.4] }: { forcer?: boolean; soleil?: P3; reflet?: P3 } = {}) {
  const contexte = toile.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!contexte) return null;
  const gl: WebGL2RenderingContext = contexte;
  const detruire = () => rendreToile(gl);
  if (typeof DecompressionStream === "undefined" || (!forcer && logiciel(gl))) {
    detruire();
    return null;
  }
  const P = { objet: compiler(gl, VS, FS), ombre: compiler(gl, VS_OMBRE, VIDE), image: compiler(gl, VS_IMAGE, FS_IMAGE), rond: compiler(gl, VS_ROND, FS_ROND) };
  const troupe = creerFigurines(gl, reflet);
  const S = norme(soleil);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  const carteOmbre = gl.createTexture();
  const cadre = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, carteOmbre);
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
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, carteOmbre, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const vide = gl.createVertexArray();
  const ronds = new Float32Array(MAX_POUSSIERES * 10);
  const tRonds = gl.createBuffer();
  const vRonds = gl.createVertexArray();
  gl.bindVertexArray(vRonds);
  gl.bindBuffer(gl.ARRAY_BUFFER, tRonds);
  gl.bufferData(gl.ARRAY_BUFFER, ronds.byteLength, gl.DYNAMIC_DRAW);
  for (const [i, nb, debut] of [
    [0, 4, 0],
    [1, 4, 16],
    [2, 2, 32],
  ]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, nb, gl.FLOAT, false, 40, debut);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);

  /** Envoyer un volume à la carte graphique. */
  function mailler(m: Maille): Volume {
    const { sommets, indices } = m.emballer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const tampons = [
      [gl.ARRAY_BUFFER, sommets],
      [gl.ELEMENT_ARRAY_BUFFER, indices],
    ].map(([cible, d]) => {
      const b = gl.createBuffer();
      gl.bindBuffer(cible as number, b);
      gl.bufferData(cible as number, d as BufferSource, gl.STATIC_DRAW);
      return b;
    });
    for (const [i, nb, type, normalise, debut] of [
      [0, 3, gl.FLOAT, false, 0],
      [1, 4, gl.BYTE, true, 12],
      [2, 4, gl.UNSIGNED_BYTE, true, 16],
      [3, 4, gl.UNSIGNED_BYTE, true, 20],
    ] as const) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, normalise, 24, debut);
    }
    gl.bindVertexArray(null);
    return {
      vao,
      nb: indices.length,
      liberer() {
        gl.deleteVertexArray(vao);
        for (const b of tampons) gl.deleteBuffer(b);
      },
    };
  }

  /** Une image à plat ; `maj` après avoir changé son dessin. */
  function image(source: HTMLCanvasElement): Image {
    const texture = gl.createTexture();
    const maj = () => {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
    };
    maj();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return { texture, maj, liberer: () => gl.deleteTexture(texture) };
  }

  function objet({ u }: Programme, o: ObjetDeFace) {
    gl.uniformMatrix4fv(u.M, false, o.M ?? IDENTITE);
    if (u.teinte) {
      gl.uniform1f(u.braise, o.braise ?? 1);
      const [r, v, b] = o.teinte ?? [1, 1, 1];
      gl.uniform4f(u.teinte, r, v, b, o.flash ?? 0);
    }
    const nb = o.nb ?? o.maille.nb;
    if (nb <= 0) return;
    gl.bindVertexArray(o.maille.vao);
    gl.drawElements(gl.TRIANGLES, nb, gl.UNSIGNED_INT, 0);
  }

  let VP: Matrice | null = null;
  let largeur = 1;
  let hauteur = 1;
  function dessiner(s: SceneDeFace) {
    const { camera, ambiance: A } = s;
    const vue = decalee(camera);
    VP = vue;
    // 1. Les ombres
    const c: P3 = [camera.x, camera.y, -1];
    const LVP = mul(ortho(camera.demiL * 1.25 + 2, camera.demiH * 1.15 + 3, 1, 70), regarder([c[0] + S[0] * 34, c[1] + S[1] * 34, c[2] + S[2] * 34], c));
    gl.bindFramebuffer(gl.FRAMEBUFFER, cadre);
    gl.viewport(0, 0, COTE_OMBRE, COTE_OMBRE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.8, 2.5);
    gl.useProgram(P.ombre.p);
    gl.uniformMatrix4fv(P.ombre.u.VP, false, LVP);
    for (const o of s.objets) if (!o.sansOmbre) objet(P.ombre, o);
    troupe.ombrer(LVP, s.figurines);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. Le décor
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, toile.width, toile.height);
    gl.clearColor(...A.fond, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const places = new Float32Array(NB_LAMPES * 4).fill(0.001);
    const couleurs = new Float32Array(NB_LAMPES * 3);
    s.lampes.slice(0, NB_LAMPES).forEach((q, i) => {
      places.set([q.x, q.y, q.z, q.r], i * 4);
      couleurs.set(q.c, i * 3);
    });
    const eclairer = ({ p, u }: Programme) => {
      gl.useProgram(p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, carteOmbre);
      gl.uniform1i(u.ombre, 0);
      gl.uniformMatrix4fv(u.VP, false, vue);
      gl.uniformMatrix4fv(u.LVP, false, LVP);
      gl.uniform3fv(u.oeil, camera.oeil);
      gl.uniform3fv(u.soleil, S);
      for (const k of ["lumSoleil", "ciel", "sol", "loin"] as const) gl.uniform3fv(u[k], A[k]);
      gl.uniform2fv(u.brume, A.brume);
      gl.uniform4fv(u.lampes, places);
      gl.uniform3fv(u.lampesC, couleurs);
    };
    eclairer(P.objet);
    for (const o of s.objets) objet(P.objet, o);
    // 3. Les images à plat, posées dessus
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (s.images.length) {
      gl.depthMask(false);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(-2, -2);
      eclairer(P.image);
      const { u } = P.image;
      gl.bindVertexArray(vide);
      gl.activeTexture(gl.TEXTURE1);
      gl.uniform1i(u.image, 1);
      for (const i of s.images) {
        gl.bindTexture(gl.TEXTURE_2D, i.image.texture);
        gl.uniformMatrix4fv(u.M, false, i.M);
        gl.uniform2f(u.demi, i.l / 2, i.h / 2);
        gl.uniform1f(u.grain, i.grain ?? 0);
        gl.uniform1f(u.force, i.force ?? 1);
        gl.uniform1f(u.fidele, i.fidele ?? 0);
        gl.uniform3fv(u.normale, norme([i.M[8], i.M[9], i.M[10]]));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.depthMask(true);
    }
    gl.disable(gl.BLEND);
    // 4. Les figurines, puis ce qui vole
    troupe.dessiner(vue, camera.oeil, s.figurines);
    const nb = Math.min(s.ronds.length, MAX_POUSSIERES);
    if (nb) {
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      for (let i = 0; i < nb; i++) {
        const r = s.ronds[i];
        ronds.set([r.x, r.y, r.z, r.r, r.c[0], r.c[1], r.c[2], 1, r.a ?? 0, r.dur ?? 0], i * 10);
      }
      gl.useProgram(P.rond.p);
      gl.uniformMatrix4fv(P.rond.u.VP, false, vue);
      gl.bindVertexArray(vRonds);
      gl.bindBuffer(gl.ARRAY_BUFFER, tRonds);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ronds, 0, nb * 10);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nb);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }
    gl.bindVertexArray(null);
  }

  return {
    mailler,
    image,
    dessiner,
    charger: troupe.charger,
    taille(l: number, h: number, finesse: number) {
      largeur = l;
      hauteur = h;
      toile.width = Math.max(1, Math.round(l * finesse));
      toile.height = Math.max(1, Math.round(h * finesse));
    },
    /** Un point de la scène, en pixels de l'écran, d'après la dernière image ; null avant la première. */
    projeter(x: number, y: number, z: number): { x: number; y: number } | null {
      if (!VP) return null;
      const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
      return { x: (((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w) * 0.5 + 0.5) * largeur, y: (0.5 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) * 0.5) * hauteur };
    },
    perdue: () => gl.isContextLost(),
    detruire,
  };
}

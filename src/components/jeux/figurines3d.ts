/**
 * Les figurines 3D du site (public/bande/corps), dessinées en direct avec une grosse tête et des jambes qui bougent.
 * Pour tous les jeux (d'abord La lucarne) : on charge un modèle, puis on le pose où l'on veut, tourné, jambes en mouvement,
 * écrasé au saut, tête qui regarde. Vue orthographique : la caméra est un rectangle du monde (`effacer`).
 * Même format et même lumière que src/components/site/tetes3d.ts. Mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */
import corps from "@/components/accueil/corps.json";
import type { Humeur, Preparateur, VisageJeu } from "@/components/figurines/visage-jeu";
import type { Proportions } from "@/lib/figurines-animees";

/** L'adresse du modèle d'une figurine, avec sa tenue (par exemple "-noel") ; la version suit les modèles recalculés. */
export const adresseCorps = (id: string, habit = "") => `/bande/corps/${id}${habit}.corps?v=${corps.version}`;

const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;
uniform float angle,echelle,portee,pied,cou,hanche,tete,corps,jA,jB,cote,ecrase,penche,regard,taille,larg;uniform vec2 prof;
uniform vec2 pos;uniform vec4 cam;uniform vec3 L[9];
out vec3 N,D,W;out vec4 C;out float V,J;
vec3 pivot(vec3 q,float a){float y=q.y-hanche,cs=cos(a),sn=sin(a);return vec3(q.x,hanche+q.z*sn+y*cs,q.z*cs-y*sn);}
vec3 pivotN(vec3 q,float a){float cs=cos(a),sn=sin(a);return vec3(q.x,q.z*sn+q.y*cs,q.z*cs-q.y*sn);}
void main(){
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);
 vec3 q=p*echelle;
 // Les jambes : sous la hanche, près de l'axe (pas le sceptre, le bâton ni les mains au sol).
 float wl=(1.-smoothstep(hanche-.1,hanche+.02,q.y))*(1.-smoothstep(larg,larg+.1,abs(q.x)))*smoothstep(prof.x-.08,prof.x,q.z)*(1.-smoothstep(prof.y,prof.y+.08,q.z));
 float s=q.x*cote,wA=wl*smoothstep(-.03,.05,s),wB=wl*(1.-smoothstep(-.05,.03,s));
 q+=(pivot(q,-jA)-q)*wA+(pivot(q,-jB)-q)*wB;o+=(pivotN(o,-jA)-o)*wA+(pivotN(o,-jB)-o)*wB;
 // La grosse tête : agrandie autour du cou, le corps un peu réduit autour des pieds.
 float wt=smoothstep(cou-.05,cou+.05,q.y);
 float nc=pied+(cou-pied)*corps;
 vec3 b=vec3(q.x*corps,pied+(q.y-pied)*corps,q.z*corps);
 float sr=sin(regard),kr=cos(regard);vec3 hq=vec3(q.x*kr+q.z*sr,q.y,-q.x*sr+q.z*kr);
 vec3 h=vec3(hq.x*tete,nc+(hq.y-cou)*tete,hq.z*tete);
 q=mix(b,h,wt);q.y-=pied;
 q.y*=1.+ecrase;q.xz*=1.-ecrase*.5;
 float sa=sin(angle),ka=cos(angle);mat3 r=mat3(ka,0,-sa,0,1,0,sa,0,ka);
 vec3 w=r*q;N=r*o;
 float sp=sin(penche),kp=cos(penche);w.xy=vec2(w.x*kp-w.y*sp,w.x*sp+w.y*kp);N.xy=vec2(N.x*kp-N.y*sp,N.x*sp+N.y*kp);
 W=w;C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);J=l2.y;D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 vec2 m=pos+w.xy*taille;
 gl_Position=vec4((m-cam.xy)/cam.zw,-w.z*.12,1);
}`;
const ENV = `
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}`;
// Même rendu que le site, avec une teinte de nuit (projecteurs chauds, ciel bleu) et un éclair blanc quand on frappe.
export const PIXEL = `#version 300 es
precision highp float;in vec3 N,D,W;in vec4 C;in float V,J;uniform float flash;uniform vec3 teinte;out vec4 s;${ENV}
void main(){if(J<0.)discard;vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-vec3(0,1.2,7.5));float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.56*teinte;c+=vec3(.35,.45,.9)*pow(clamp(1.-abs(n.z),0.,1.),3.)*.18;
 c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;c=mix(c,vec3(1),flash);
 s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;

const pause = () => new Promise((ok) => setTimeout(ok, 0));

export type Deballe = { n: number; echelle: number; portee: number; indices: Uint16Array; points: Int16Array; reste: Int8Array; couleurs: Uint8Array };

export async function deballer(brut: ArrayBuffer): Promise<Deballe> {
  const o = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const vue = new DataView(o.buffer);
  const n = vue.getUint32(0, true);
  const ni = vue.getUint32(4, true);
  let ou = 16;
  const ecarts = new Uint16Array(ni);
  for (let i = 0; i < ni; i++) ecarts[i] = o[ou + i] | (o[ou + ni + i] << 8);
  ou += ni * 2;
  const indices = new Uint16Array(ni);
  for (let i = 0, neuf = 0; i < ni; i++) {
    indices[i] = neuf - ecarts[i];
    if (!ecarts[i]) neuf++;
  }
  const parents = new Int32Array(n * 2).fill(-1);
  for (let i = 0, neuf = 0; i < ni; i++) {
    if (ecarts[i]) continue;
    const f = i - (i % 3);
    let premier = -1;
    let dernier = -1;
    for (let k = f; k < f + 3; k++) {
      if (indices[k] >= neuf) continue;
      if (premier < 0) premier = indices[k];
      dernier = indices[k];
    }
    parents[neuf * 2] = premier;
    parents[neuf * 2 + 1] = dernier;
    neuf++;
  }
  const colonne = (sortie: Int16Array | Int8Array | Uint8Array, pas: number, debut: number) => {
    const large = sortie instanceof Int16Array;
    for (let i = 0; i < n; i++) {
      const a = parents[i * 2];
      const prevu = a < 0 ? 0 : (sortie[a * pas + debut] + sortie[parents[i * 2 + 1] * pas + debut]) >> 1;
      const z = large ? o[ou + i] | (o[ou + n + i] << 8) : o[ou + i];
      sortie[i * pas + debut] = prevu + (large ? (z >> 1) ^ -(z & 1) : z);
    }
    ou += large ? n * 2 : n;
  };
  await pause();
  const points = new Int16Array(n * 4);
  for (let k = 0; k < 3; k++) colonne(points, 4, k);
  const reste = new Int8Array(n * 12);
  const couleurs = new Uint8Array(n * 4);
  for (let k = 0; k < 2; k++) colonne(reste, 12, k);
  for (let k = 0; k < 4; k++) colonne(couleurs, 4, k);
  await pause();
  for (let k = 0; k < 9; k++) colonne(reste, 12, 2 + k);
  return { n, echelle: vue.getFloat32(8, true), portee: vue.getFloat32(12, true), indices, points, reste, couleurs };
}

type V3 = [number, number, number];

/** La lumière du studio en harmoniques sphériques ; dessous, le sol renvoie un peu de sa couleur (par défaut, le vert du gazon). */
export function lumiere(sol: V3 = [0.45, 0.62, 0.42]) {
  const norme = (a: V3): V3 => {
    const l = Math.hypot(...a);
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const vec = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sca = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const pente = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const sources: [V3, number, number, V3][] = [
    [norme([-0.75, 0.85, 0.7]), 0.55, 0.5, [5.2, 4.94, 4.576]],
    [norme([1, 0.35, 0.25]), 0.3, 0.8, [1.28, 1.44, 1.6]],
    [norme([0.5, 0.7, -1]), 0.7, 0.35, [2.6, 2.6, 2.6]],
  ];
  const L = new Float32Array(27);
  const N = 12000;
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    const d: V3 = [r * Math.cos(a), y, r * Math.sin(a)];
    const t = pente(-0.2, 0.9, y);
    const c: V3 = y < 0 ? [...sol] : [0.5 + 0.36 * t, 0.52 + 0.36 * t, 0.55 + 0.37 * t];
    if (y >= 0)
      for (const [nn, l, h, force] of sources) {
        const k = sca(d, nn);
        if (k <= 0) continue;
        const q: V3 = [d[0] / k - nn[0], d[1] / k - nn[1], d[2] / k - nn[2]];
        const x = norme(vec([0, 1, 0], nn));
        const w = norme(vec(nn, x));
        const e = pente(1.15, 0.85, Math.max(Math.abs(sca(q, x)) / l, Math.abs(sca(q, w)) / h));
        for (let j = 0; j < 3; j++) c[j] += force[j] * e;
      }
    const [X, Y, Z] = d;
    const b = [0.282095, 0.488603 * Y, 0.488603 * Z, 0.488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, 0.315392 * (3 * Z * Z - 1), 1.092548 * X * Z, 0.546274 * (X * X - Y * Y)];
    for (let j = 0; j < 9; j++) for (let v = 0; v < 3; v++) L[j * 3 + v] += (b[j] * c[v] * 4 * Math.PI) / N;
  }
  return L;
}

/** La lumière tournée avec la figurine (autour de l'axe vertical). */
export function tourner(L: Float32Array, a: number, R: Float32Array) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const c2 = Math.cos(2 * a);
  const s2 = Math.sin(2 * a);
  const r3 = Math.sqrt(3);
  for (let v = 0; v < 3; v++) {
    const g = (i: number) => L[i * 3 + v];
    const z = g(2);
    const x = g(3);
    const xy = g(4);
    const yz = g(5);
    const zz = g(6);
    const xz = g(7);
    const xx = g(8);
    R[v] = g(0);
    R[3 + v] = g(1);
    R[6 + v] = c * z + s * x;
    R[9 + v] = c * x - s * z;
    R[12 + v] = c * xy - s * yz;
    R[15 + v] = c * yz + s * xy;
    const haut = -(zz + r3 * xx) / 2;
    const plan = (xx - r3 * zz) / 2;
    const p2 = c2 * plan - s2 * xz;
    R[21 + v] = c2 * xz + s2 * plan;
    R[18 + v] = -(haut + r3 * p2) / 2;
    R[24 + v] = (p2 - r3 * haut) / 2;
  }
  return R;
}

export type Modele = { vao: WebGLVertexArrayObject; nb: number; echelle: number; portee: number; bas: number; haut: number; visage?: VisageJeu };

/** Une figurine à dessiner : où, tournée comment, jambes (jA, jB en radians), écrasée, penchée, tête qui regarde. */
export type Pose = {
  modele: Modele;
  proportions: Proportions;
  x: number;
  y: number;
  angle: number;
  jA: number;
  jB: number;
  ecrase: number;
  penche: number;
  regard: number;
  taille: number;
  flash: number;
  /** Multiplie la couleur : une figurine pas encore gagnée se montre en ombre. */
  teinte?: readonly [number, number, number];
  /** Ce que dit son visage, pour un modèle chargé avec un visage. */
  humeur?: Humeur;
};

export type Rendu3D = {
  /** `visage` : le visage qui bouge (src/components/figurines/visage-jeu.ts), pour un modèle de public/bande/visages. */
  charger: (adresse: string, signal?: AbortSignal, visage?: Preparateur) => Promise<Modele>;
  effacer: (l: number, h: number, cam: { x: number; y: number; hx: number; hy: number }) => void;
  dessiner: (f: Pose) => void;
  perdue: () => boolean;
};

const UNIFORMES = ["angle", "echelle", "portee", "pied", "cou", "hanche", "tete", "corps", "jA", "jB", "cote", "ecrase", "penche", "regard", "taille", "larg", "prof", "pos", "cam", "L", "flash", "teinte"] as const;

export function creerRendu3D(toile: HTMLCanvasElement): Rendu3D | null {
  const gl = toile.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl || typeof DecompressionStream === "undefined") return null;
  const prog = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, SOMMET],
    [gl.FRAGMENT_SHADER, PIXEL],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.enable(gl.DEPTH_TEST);
  const U = Object.fromEntries(UNIFORMES.map((nom) => [nom, gl.getUniformLocation(prog, nom)])) as Record<(typeof UNIFORMES)[number], WebGLUniformLocation | null>;
  const L = lumiere();
  const R = new Float32Array(27);
  gl.uniform3f(U.teinte, 1, 1, 1);

  async function charger(adresse: string, signal?: AbortSignal, preparer?: Preparateur): Promise<Modele> {
    const r = await fetch(adresse, { signal });
    if (!r.ok) throw new Error(`modèle ${r.status}`);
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
    const g = gl!;
    const vao = g.createVertexArray();
    g.bindVertexArray(vao);
    const tampon = (d: ArrayBufferView, cible: number = g.ARRAY_BUFFER) => {
      const b = g.createBuffer();
      g.bindBuffer(cible, b);
      g.bufferData(cible, d, visage && cible === g.ARRAY_BUFFER ? g.DYNAMIC_DRAW : g.STATIC_DRAW);
      return b;
    };
    const champ = (i: number, nb: number, type: number, norm: boolean, pas: number, debut: number) => {
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, nb, type, norm, pas, debut);
    };
    const points = tampon(m.points);
    champ(0, 3, g.SHORT, false, 8, 0);
    const reste = tampon(m.reste);
    champ(1, 2, g.BYTE, true, 12, 0);
    champ(3, 4, g.BYTE, true, 12, 2);
    champ(4, 4, g.BYTE, true, 12, 6);
    champ(5, 2, g.BYTE, true, 12, 10);
    const couleurs = tampon(m.couleurs);
    champ(2, 4, g.UNSIGNED_BYTE, true, 4, 0);
    tampon(m.indices, g.ELEMENT_ARRAY_BUFFER);
    g.bindVertexArray(null);
    visage?.brancher(g, [points, reste, couleurs]);
    return { vao, nb: m.indices.length, echelle, portee: (m.portee * 127) / 63, bas, haut, visage };
  }

  function effacer(l: number, h: number, cam: { x: number; y: number; hx: number; hy: number }) {
    const g = gl!;
    if (toile.width !== l || toile.height !== h) {
      toile.width = l;
      toile.height = h;
    }
    g.viewport(0, 0, l, h);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.uniform4f(U.cam, cam.x, cam.y, cam.hx, cam.hy);
  }

  function dessiner(f: Pose) {
    const g = gl!;
    const m = f.modele;
    const r = f.proportions;
    if (f.humeur) m.visage?.vivre(f.humeur);
    g.clear(g.DEPTH_BUFFER_BIT); // chaque figurine a sa propre profondeur : jamais l'une dans l'autre
    g.uniform1f(U.angle, f.angle);
    g.uniform1f(U.echelle, m.echelle);
    g.uniform1f(U.portee, m.portee);
    g.uniform1f(U.pied, m.bas);
    g.uniform1f(U.cou, r.cou);
    g.uniform1f(U.hanche, r.hanche);
    g.uniform1f(U.tete, r.tete);
    g.uniform1f(U.corps, r.corps);
    g.uniform1f(U.larg, r.larg);
    g.uniform2f(U.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
    g.uniform1f(U.jA, f.jA);
    g.uniform1f(U.jB, f.jB);
    g.uniform1f(U.cote, f.angle > 0 ? -1 : 1); // la jambe côté écran frappe
    g.uniform1f(U.ecrase, f.ecrase);
    g.uniform1f(U.penche, f.penche);
    g.uniform1f(U.regard, f.regard);
    g.uniform1f(U.taille, f.taille);
    g.uniform1f(U.flash, f.flash);
    g.uniform3fv(U.teinte, f.teinte ?? [1, 1, 1]);
    g.uniform2f(U.pos, f.x, f.y);
    g.uniform3fv(U.L, tourner(L, f.angle, R));
    g.bindVertexArray(m.vao);
    g.drawElements(g.TRIANGLES, m.nb, g.UNSIGNED_SHORT, 0);
  }

  return { charger, effacer, dessiner, perdue: () => gl.isContextLost() };
}

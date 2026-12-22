/**
 * Petit moteur 3D du logo : dessine en direct les modèles des têtes, sans bibliothèque.
 * Les modèles (`public/bande/<id>.tete`) viennent de docs/design/comptoir/figurines/cuire.mjs : chaque point porte
 * sa couleur et la lumière qu'il reçoit dans chaque direction (ombres comprises), donc l'éclairage reste juste quand la tête tourne.
 */
import type { Cadrage, creerVisage3d, Maillage, VisagePret } from "@/components/figurines/visage3d";
import type { Visage } from "@/lib/visages";

const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in float l2;
uniform float angle,taille,echelle,portee;uniform vec3 L[9];uniform vec3 cam;out vec3 N,D,W;out vec4 C;out float V;
void main(){
 float s=sin(angle),k=cos(angle);mat3 r=mat3(k,0,-s,0,1,0,s,0,k);
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);
 N=r*normalize(o);W=r*p*echelle*taille;C=vec4(c.rgb*c.rgb,c.a*2.);
 float h[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2);D=vec3(0);for(int i=0;i<9;i++)D+=h[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 vec3 q=W-vec3(0,cam.x,7.5);float a=.0466,ca=cos(a),sa=sin(a);q=vec3(q.x,q.y*ca-q.z*sa,q.y*sa+q.z*ca);
 gl_Position=vec4(q.xy*cam.y*vec2(1./cam.z,1.),(-q.z-7.5)*.5*-q.z,-q.z);
}`;
const ENV = `
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}`;
const PIXEL = `#version 300 es
precision highp float;in vec3 N,D,W;in vec4 C;in float V;out vec4 s;${ENV}
void main(){vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-vec3(0,.35,7.5));float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.56;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;

export type Scene = NonNullable<ReturnType<typeof creerScene>>;
export type Tete = { vao: WebGLVertexArrayObject; nb: number; echelle: number; portee: number; visage?: VisagePret };

const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** Relit un modèle : des colonnes d'octets qui notent l'écart d'un point au suivant. */
export async function deballer(reponse: Response): Promise<{ n: number; echelle: number; portee: number; indices: Uint16Array; points: Int16Array; reste: Int8Array; couleurs: Uint8Array }> {
  const o = new Uint8Array(await new Response(reponse.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const vue = new DataView(o.buffer);
  const n = vue.getUint32(0, true);
  const ni = vue.getUint32(4, true);
  let ou = 16;
  // Chaque triangle désigne ses points en comptant depuis le dernier point découvert.
  const ecarts = new Uint16Array(ni);
  for (let i = 0; i < ni; i++) ecarts[i] = o[ou + i] | (o[ou + ni + i] << 8);
  ou += ni * 2;
  const indices = new Uint16Array(ni);
  for (let i = 0, neuf = 0; i < ni; i++) {
    indices[i] = neuf - ecarts[i];
    if (!ecarts[i]) neuf++;
  }
  // Un point nouveau se devine à partir des points déjà connus de son triangle : le fichier ne note que l'écart.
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
  const colonne = (sortie: Int16Array | Uint8Array | Int8Array, pas: number, debut: number) => {
    const large = sortie instanceof Int16Array;
    for (let i = 0; i < n; i++) {
      const a = parents[i * 2];
      const prevu = a < 0 ? 0 : (sortie[a * pas + debut] + sortie[parents[i * 2 + 1] * pas + debut]) >> 1;
      const z = large ? o[ou + i] | (o[ou + n + i] << 8) : o[ou + i];
      sortie[i * pas + debut] = prevu + (large ? (z >> 1) ^ -(z & 1) : z);
    }
    ou += large ? n * 2 : n;
  };
  // Le calcul est découpé en petits morceaux : la page continue de répondre pendant ce temps.
  await pause(0);
  const points = new Int16Array(n * 4);
  for (let k = 0; k < 3; k++) colonne(points, 4, k);
  await pause(0);
  const reste = new Int8Array(n * 12); // normale (2), lumière (9), vide
  const couleurs = new Uint8Array(n * 4);
  for (let k = 0; k < 2; k++) colonne(reste, 12, k);
  for (let k = 0; k < 4; k++) colonne(couleurs, 4, k);
  await pause(0);
  for (let k = 0; k < 9; k++) colonne(reste, 12, 2 + k);
  return { n, echelle: vue.getFloat32(8, true), portee: vue.getFloat32(12, true), indices, points, reste, couleurs };
}

/** La lumière du studio, en harmoniques sphériques : la même que celle des figurines. */
function lumiere(): Float32Array {
  type V3 = [number, number, number];
  const norme = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  const vec = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sca = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const pente = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const sources: [V3, number, number, V3][] = [[norme([-0.75, 0.85, 0.7]), 0.55, 0.5, [5.2, 4.94, 4.576]], [norme([1, 0.35, 0.25]), 0.3, 0.8, [1.28, 1.44, 1.6]], [norme([0.5, 0.7, -1]), 0.7, 0.35, [2.6, 2.6, 2.6]]];
  const L = new Float32Array(27);
  const N = 12000;
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    const d: V3 = [r * Math.cos(a), y, r * Math.sin(a)];
    const t = pente(-0.2, 0.9, y);
    const c = y < 0 ? [0.75, 0.76, 0.78] : [0.5 + 0.36 * t, 0.52 + 0.36 * t, 0.55 + 0.37 * t]; // dessous : le comptoir clair renvoie la lumière
    if (y >= 0) for (const [n, l, h, force] of sources) {
      const k = sca(d, n);
      if (k <= 0) continue;
      const q: V3 = [d[0] / k - n[0], d[1] / k - n[1], d[2] / k - n[2]], x = norme(vec([0, 1, 0], n)), w = norme(vec(n, x));
      const e = pente(1.15, 0.85, Math.max(Math.abs(sca(q, x)) / l, Math.abs(sca(q, w)) / h));
      for (let j = 0; j < 3; j++) c[j] += force[j] * e;
    }
    const [X, Y, Z] = d;
    const b = [0.282095, 0.488603 * Y, 0.488603 * Z, 0.488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, 0.315392 * (3 * Z * Z - 1), 1.092548 * X * Z, 0.546274 * (X * X - Y * Y)];
    for (let j = 0; j < 9; j++) for (let v = 0; v < 3; v++) L[j * 3 + v] += (b[j] * c[v] * 4 * Math.PI) / N;
  }
  return L;
}

/** Fait tourner la lumière à l'envers de la tête, autour de la verticale. */
function tourner(L: Float32Array, a: number, R: Float32Array): Float32Array {
  const c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(2 * a), s2 = Math.sin(2 * a);
  for (let v = 0; v < 3; v++) {
    const g = (i: number) => L[i * 3 + v];
    const z = g(2), x = g(3), xy = g(4), yz = g(5), zz = g(6), xz = g(7), xx = g(8);
    R[v] = g(0);
    R[3 + v] = g(1);
    R[6 + v] = c * z + s * x;
    R[9 + v] = c * x - s * z;
    R[12 + v] = c * xy - s * yz;
    R[15 + v] = c * yz + s * xy;
    // Degré 2 : on sépare ce qui dépend de la hauteur seule (y²) de ce qui tourne deux fois plus vite (x²-z², xz).
    const r3 = Math.sqrt(3);
    const haut = -(zz + r3 * xx) / 2; // axe y
    const plan = (xx - r3 * zz) / 2; // x² - z²
    const p2 = c2 * plan - s2 * xz;
    R[21 + v] = c2 * xz + s2 * plan;
    R[18 + v] = -(haut + r3 * p2) / 2;
    R[24 + v] = (p2 - r3 * haut) / 2;
  }
  return R;
}

/** Le cadrage : hauteur visée, grossissement, et largeur / hauteur de la toile. Par défaut, celui du logo (une tête, toile carrée). */
export type Cadre = { hauteur: number; zoom: number };
const CADRE_TETE: Cadre = { hauteur: 0.35, zoom: 8.5 };

/**
 * `visages` : le module du visage qui bouge (`creerVisage3d` de src/components/figurines/visage3d.ts), donné par l'écran qui en a besoin ;
 * le logo ne le télécharge pas. On charge alors un modèle avec son visage, et on le dessine avec les traits d'une expression.
 */
export function creerScene(toile: HTMLCanvasElement, cadre: Cadre = CADRE_TETE, visages?: typeof creerVisage3d) {
  const gl = toile.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" });
  if (!gl || typeof DecompressionStream === "undefined") return null;
  const prog = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, PIXEL]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.enable(gl.DEPTH_TEST);
  const u = (nom: string) => gl.getUniformLocation(prog, nom);
  const ou = { angle: u("angle"), taille: u("taille"), echelle: u("echelle"), portee: u("portee"), L: u("L"), cam: u("cam") };
  gl.uniform3f(ou.cam, cadre.hauteur, cadre.zoom, 1);
  const L = lumiere();
  const R = new Float32Array(27);
  const visage3d = visages?.(gl) ?? null;
  let aspect = 1;

  async function charger(adresse: string, signal?: AbortSignal, visage?: Visage, cadrage?: Cadrage): Promise<Tete> {
    const reponse = await fetch(adresse, { signal });
    if (!reponse.ok) throw new Error(`Modèle introuvable : ${adresse}`);
    const m = await deballer(reponse);
    const avecVisage = visage && visage3d ? visage3d.preparer(m satisfies Maillage, visage, cadrage) : null;
    const indices = avecVisage?.indices ?? m.indices;
    const vao = gl!.createVertexArray();
    gl!.bindVertexArray(vao);
    const tampon = (donnees: BufferSource, cible: number = gl!.ARRAY_BUFFER) => {
      gl!.bindBuffer(cible, gl!.createBuffer());
      gl!.bufferData(cible, donnees, gl!.STATIC_DRAW);
    };
    const champ = (i: number, nb: number, type: number, normalise: boolean, pas: number, debut: number) => {
      gl!.enableVertexAttribArray(i);
      gl!.vertexAttribPointer(i, nb, type, normalise, pas, debut);
    };
    tampon(m.points as BufferSource);
    champ(0, 3, gl!.SHORT, false, 8, 0);
    tampon(m.reste as BufferSource);
    champ(1, 2, gl!.BYTE, true, 12, 0);
    champ(3, 4, gl!.BYTE, true, 12, 2);
    champ(4, 4, gl!.BYTE, true, 12, 6);
    champ(5, 1, gl!.BYTE, true, 12, 10);
    tampon(m.couleurs as BufferSource);
    champ(2, 4, gl!.UNSIGNED_BYTE, true, 4, 0);
    tampon(indices as BufferSource, gl!.ELEMENT_ARRAY_BUFFER);
    gl!.bindVertexArray(null);
    return { vao, nb: avecVisage?.nb ?? indices.length, echelle: m.echelle / 2047, portee: (m.portee * 127) / 63, visage: avecVisage?.pret };
  }

  /** Vide la toile, à `cote` pixels de large et `hauteur` de haut (carrée par défaut). */
  function effacer(cote: number, hauteur = cote) {
    if (toile.width !== cote || toile.height !== hauteur) {
      toile.width = cote;
      toile.height = hauteur;
    }
    aspect = cote / hauteur;
    gl!.useProgram(prog);
    gl!.uniform3f(ou.cam, cadre.hauteur, cadre.zoom, aspect);
    gl!.viewport(0, 0, cote, hauteur);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
  }

  /** `traits` : l'expression du moment (src/lib/expressions.ts), pour un modèle chargé avec son visage. */
  function dessiner(t: Tete, angle: number, taille: number, traits?: Float32Array) {
    gl!.useProgram(prog);
    gl!.uniform1f(ou.angle, angle);
    gl!.uniform1f(ou.taille, taille);
    gl!.uniform1f(ou.echelle, t.echelle);
    gl!.uniform1f(ou.portee, t.portee);
    gl!.uniform3fv(ou.L, tourner(L, angle, R));
    gl!.bindVertexArray(t.vao);
    gl!.drawElements(gl!.TRIANGLES, t.nb, gl!.UNSIGNED_SHORT, 0);
    if (t.visage && traits) dessinerVisage(t.visage, angle, taille, traits);
  }

  /** La même caméra que SOMMET, dans le repère de la tête. */
  function dessinerVisage(v: VisagePret, angle: number, taille: number, traits: Float32Array) {
    const s = Math.sin(angle);
    const k = Math.cos(angle);
    const e = v.k * taille;
    // Du visage au monde : W = r * (p * k + décalage) * taille, avec r la rotation de SOMMET (en colonnes).
    const r = [k, 0, -s, 0, 1, 0, s, 0, k];
    const t = [0, 1, 2].map((i) => (r[i] * v.x + r[3 + i] * v.y + r[6 + i] * v.z) * taille);
    const ca = Math.cos(0.0466);
    const sa = Math.sin(0.0466);
    const colonne = (x: number, y: number, z: number, w: number) => {
      const h = y - w * cadre.hauteur;
      const p = z - w * 7.5;
      return [(x * cadre.zoom) / aspect, (h * ca - p * sa) * cadre.zoom, h * sa + p * ca];
    };
    const c = [0, 1, 2].map((i) => colonne(r[i * 3] * e, r[i * 3 + 1] * e, r[i * 3 + 2] * e, 0));
    const d = colonne(t[0], t[1], t[2], 1);
    const projection = new Float32Array([...c, d].flatMap(([x, y, z]) => [x, y, 0, -z]));
    const o = [-t[0], cadre.hauteur - t[1], 7.5 - t[2]];
    const oeil = [0, 1, 2].map((i) => (r[i * 3] * o[0] + r[i * 3 + 1] * o[1] + r[i * 3 + 2] * o[2]) / e);
    visage3d!.dessiner(v, traits, {
      projection,
      oeil: [oeil[0], oeil[1], oeil[2], 1],
      profondeur: [-c[0][2] * 0.5, -c[1][2] * 0.5, -c[2][2] * 0.5, (-d[2] - 7.5) * 0.5],
      rotation: new Float32Array(r),
      lumiere: R,
    });
  }

  return { charger, effacer, dessiner, perdue: () => gl.isContextLost(), fermer: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}

/**
 * Les figurines articulées : un modèle 3D debout (fichier .corps, comme les figurines du site) que le jeu fait vraiment
 * bouger, os par os. Cuisses, tibias, bras, tête et queue tournent autour de leurs articulations, celles des sculptures
 * coureur-anime.glsl et controleur-anime.glsl (docs/design/course-du-rat/figurines/), avec les mêmes formules de foulée,
 * de saut, de glissade et de chute. Le dessin partage la toile WebGL de la rue 3D (./decor3d/rue.ts) et sa caméra.
 * Pour tous les jeux : un nouveau personnage articulé = une sculpture à articulations + un `Squelette` ici.
 * Mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */
import { deballer, lumiere, PIXEL, tourner } from "./figurines3d";
import type { Camera } from "./decor3d/rue";

type V3 = [number, number, number];

/** Les repères d'une sculpture, dans ses propres unités (les pieds vers y = 0, le visage vers +z). */
export type Squelette = {
  hanche: V3; // hanche droite (la gauche est en miroir)
  cuisse: number;
  tibia: number;
  genouRepos: number; // pli du genou dans la pose de repos
  epaule: V3; // épaule droite
  coude: V3; // de l'épaule au coude (côté droit), bras au repos à l'angle 0
  main: V3; // du coude à la main
  brasRepos: readonly [number, number]; // angle des bras (droit, gauche) dans la pose de repos
  cou: number; // hauteur où commence la tête
  queue?: V3; // base de la queue
  /** Un objet tenu à la main droite qui reste droit (la mallette) : son centre et sa demi-taille, au repos. */
  objet?: { centre: V3; taille: V3 };
  /** Les formules de la sculpture : du mouvement demandé aux angles des os. */
  angles: (m: Mouvement) => Angles;
};
/** Ce que le jeu demande : la foulée (phase, amplitude), le saut groupé, la glissade, la chute, le regard en arrière. */
export type Mouvement = { phi: number; foulee: number; groupe: number; glisse: number; chute: number; regard: number; brasLeve?: number };
/** torse : le buste qui tourne avec la foulée (la tête reste face à la route) ; penche : le buste penché en avant. */
type Angles = { bob: number; th: [number, number]; ka: [number, number]; ps: [number, number]; torse?: number; penche?: number };

export const RAT: Squelette = {
  hanche: [0.14, 0.58, 0],
  cuisse: 0.22,
  tibia: 0.19,
  genouRepos: 0.3,
  epaule: [0.34, 0.84, 0.03],
  coude: [0.15, -0.17, 0],
  main: [0, 0.03, 0.2],
  brasRepos: [0.5, 0.5],
  cou: 1.06,
  queue: [0, 0.6, -0.26],
  angles: ({ phi, foulee, groupe: G, glisse: Gl }) => {
    // une vraie foulée de coureur, lisible de dos : le talon remonte haut derrière, le buste penché tourne avec les épaules,
    // les bras pliés balancent en opposition, le corps rebondit à chaque appui
    const A = foulee * (1 - G) * (1 - Gl);
    const s = Math.sin(phi),
      c = Math.cos(phi);
    let kaR = (0.35 + 1.75 * Math.max(0, c) ** 0.8) * A + G * 1.9 + Gl * 0.1,
      kaL = (0.35 + 1.75 * Math.max(0, -c) ** 0.8) * A + G * 1.6 + Gl * 0.7;
    if (A < 0.01 && G < 0.01 && Gl < 0.01) kaR = kaL = 0.3;
    return {
      bob: (0.055 * Math.abs(s) - 0.03) * A + 0.04 * G,
      th: [0.85 * A * s + G * 1.1 - Gl * 0.12, -0.85 * A * s + G * 0.7 - Gl * 0.25],
      ka: [kaR, kaL],
      ps: [0.6 - 1.05 * A * s + G * 2 + Gl * 2.3, 0.6 + 1.05 * A * s + G * 1.6 + Gl * 2.5],
      torse: 0.16 * A * s,
      penche: 0.13 * A + 0.06 * G,
    };
  },
};

export const CONTROLEUR: Squelette = {
  hanche: [0.13, 0.56, 0],
  cuisse: 0.22,
  tibia: 0.19,
  genouRepos: 0.25,
  epaule: [0.32, 0.86, 0.02],
  coude: [0.14, -0.18, 0],
  main: [0, 0.02, 0.19],
  brasRepos: [0.35, 0.7],
  cou: 1.08,
  objet: { centre: [0.48, 0.405, 0.143], taille: [0.07, 0.2, 0.26] },
  angles: ({ phi, foulee, groupe: G, glisse: Gl, brasLeve = 0 }) => {
    // mêmes gestes que le rat, en plus raide : il saute genoux pliés et glisse à plat, mallette en main
    const A = foulee * (1 - G) * (1 - Gl);
    const s = Math.sin(phi);
    let kaR = (0.3 + Math.max(0, Math.cos(phi))) * A + G * 1.5 + Gl * 0.1,
      kaL = (0.3 + Math.max(0, -Math.cos(phi))) * A + G * 1.3 + Gl * 0.6;
    if (A < 0.01 && G < 0.01 && Gl < 0.01) kaR = kaL = 0.25;
    return {
      torse: 0.1 * A * s,
      penche: 0.08 * A,
      bob: -0.03 * Math.cos(2 * phi) * A + 0.03 * G,
      th: [0.7 * A * s + G * 0.9 - Gl * 0.12, -0.7 * A * s + G * 0.6 - Gl * 0.25],
      ka: [kaR, kaL],
      ps: [0.35 - 0.7 * A * s + G * 1.2 + Gl * 2.2, 0.7 + 0.7 * A * s + brasLeve * 2.4 + Gl * 1.6],
    };
  },
};

/* ---------- Les os ---------- */
const CORPS = 0,
  TETE = 1,
  CUISSE = [2, 4],
  TIBIA = [3, 5],
  BRAS = [6, 7],
  QUEUE = 8,
  OBJET = 8,
  NB_OS = 9;

const pente = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** fw de la sculpture : tourne vers l'avant autour de l'axe x (le bas part devant). */
const fw = (v: V3, a: number): V3 => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [v[0], v[1] * c + v[2] * s, -v[1] * s + v[2] * c];
};
const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const moins = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function segment(p: V3, a: V3, b: V3) {
  const ab = moins(b, a),
    ap = moins(p, a);
  const t = Math.min(1, Math.max(0, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
  return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
}
const cote = (v: V3, s: number): V3 => [v[0] * s, v[1], v[2]];

/** Chaque point du modèle suit un ou deux os (deux près d'une articulation, pour que le pli reste doux). */
function attacher(sq: Squelette, p: V3): [number, number, number] {
  const s = p[0] >= 0 ? 1 : -1,
    k = s > 0 ? 0 : 1;
  // la tête, au-dessus du cou
  const wt = pente(sq.cou - 0.05, sq.cou + 0.05, p[1]);
  if (wt >= 1) return [TETE, TETE, 0];
  // un objet tenu, qui reste droit
  if (sq.objet && s > 0) {
    const c = sq.objet.centre,
      t = sq.objet.taille;
    if (Math.abs(p[0] - c[0]) < t[0] + 0.04 && Math.abs(p[1] - c[1]) < t[1] + 0.04 && Math.abs(p[2] - c[2]) < t[2] + 0.04) return [OBJET, OBJET, 0];
  }
  // les bras : près des segments épaule-coude-main, hors du torse
  const S = cote(sq.epaule, s),
    E = plus(S, fw(cote(sq.coude, s), -sq.brasRepos[k])),
    M = plus(E, fw(sq.main, -sq.brasRepos[k]));
  const db = Math.min(segment(p, S, E), segment(p, E, M), Math.hypot(...moins(p, M)) - 0.12);
  if (db < 0.17 && Math.abs(p[0]) > 0.2 && p[1] < sq.cou) {
    const wb = pente(0.22, 0.31, Math.abs(p[0]));
    return [CORPS, BRAS[k], wb];
  }
  if (wt > 0) return [CORPS, TETE, wt];
  // la queue, derrière
  if (sq.queue && p[2] < sq.queue[2] + 0.02 && p[1] > 0.25) {
    const d = Math.hypot(...moins(p, sq.queue));
    return [CORPS, QUEUE, pente(0.02, 0.35, d)];
  }
  // les jambes, sous la hanche : le côté est celui de la jambe la plus proche (le bord intérieur d'un pied passe x = 0)
  if (p[1] < sq.hanche[1] + 0.08 && Math.abs(p[0]) < 0.36) {
    const jambe = (sj: number) => {
      const h0 = cote(sq.hanche, sj),
        g0: V3 = [h0[0], h0[1] - sq.cuisse, h0[2]],
        c0 = plus(g0, fw([0, -sq.tibia, 0], sq.genouRepos));
      return Math.min(segment(p, h0, g0), segment(p, g0, c0), segment(p, c0, plus(c0, [0, -0.12, 0.16])));
    };
    const sj = jambe(1) <= jambe(-1) ? 1 : -1,
      k = sj > 0 ? 0 : 1;
    const a = cote(sq.hanche, sj);
    const genou = a[1] - sq.cuisse;
    // du corps à la cuisse ; au milieu, entre les deux jambes, le short reste au corps (il ne se déchire pas)
    const wc = pente(a[1] + 0.07, a[1] - 0.05, p[1]) * pente(0.0, 0.08, Math.abs(p[0]));
    if (p[1] > genou + 0.05) return [CORPS, CUISSE[k], wc];
    return [CUISSE[k], TIBIA[k], pente(genou + 0.05, genou - 0.05, p[1])];
  }
  return [CORPS, CORPS, 0];
}

/* Matrices 4x4 (colonnes), pour des transformations rigides. */
type M4 = Float32Array;
const ident = (): M4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function mul(a: M4, b: M4, o: M4 = new Float32Array(16)) {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
const dep = (v: V3): M4 => {
  const m = ident();
  m[12] = v[0];
  m[13] = v[1];
  m[14] = v[2];
  return m;
};
/** fw(·, a) autour d'un pivot. */
function autourX(piv: V3, a: number): M4 {
  const c = Math.cos(a),
    s = Math.sin(a);
  const r = new Float32Array([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1]);
  return mul(dep(piv), mul(r, dep([-piv[0], -piv[1], -piv[2]])));
}
/** Tourne x, z de a autour d'un pivot vertical. */
function autourY(piv: V3, a: number): M4 {
  const c = Math.cos(a),
    s = Math.sin(a);
  const r = new Float32Array([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]);
  return mul(dep(piv), mul(r, dep([-piv[0], -piv[1], -piv[2]])));
}

/** Les 9 os pour un mouvement donné, de la pose de repos à la pose demandée (repère de la sculpture). */
function os(sq: Squelette, m: Mouvement, sortie: Float32Array) {
  const g = sq.angles(m);
  const haut: V3 = [0, g.bob, 0];
  // glissade (à plat, en avant) et chute (bascule) : tout le corps, comme dans la sculpture
  const L = -1.25 * m.glisse - m.chute,
    piv: V3 = [0, 0.3, 0];
  const ensemble = mul(dep([0, 0, -0.45 * m.glisse]), mul(autourX(piv, L), dep([0, -0.08 * m.glisse, 0])));
  const B: M4[] = new Array(NB_OS);
  // tout le corps penche en avant depuis les pieds et tourne avec la foulée (un seul bloc : le short ne se déchire pas
  // entre le buste et les cuisses) ; la tête compense pour rester face à la route
  const tourne = g.torse ?? 0;
  const allure = mul(autourX([0, 0, 0], -(g.penche ?? 0)), autourY([0, 0, 0], tourne));
  const buste = dep(haut);
  B[CORPS] = buste;
  B[TETE] = mul(buste, mul(autourX([0, sq.cou, 0], (g.penche ?? 0) * 0.6), autourY([0, 0, 0], m.regard - tourne * 0.8)));
  for (const k of [0, 1]) {
    const s = k ? -1 : 1;
    const a0 = cote(sq.hanche, s),
      a = plus(a0, haut);
    B[CUISSE[k]] = mul(dep(haut), autourX(a0, -g.th[k]));
    const b0: V3 = [a0[0], a0[1] - sq.cuisse, a0[2]],
      b = plus(a, fw([0, -sq.cuisse, 0], -g.th[k]));
    B[TIBIA[k]] = mul(dep(moins(b, b0)), autourX(b0, -(g.th[k] - g.ka[k]) - sq.genouRepos));
    const S = cote(sq.epaule, s);
    B[BRAS[k]] = mul(buste, autourX(S, -(g.ps[k] - sq.brasRepos[k])));
  }
  if (sq.queue) B[QUEUE] = mul(buste, autourY(sq.queue, 0.3 * Math.sin(m.phi) * m.foulee * (1 - m.groupe) * (1 - m.glisse) - tourne));
  else {
    // l'objet suit la main droite sans tourner, avec un petit balancement
    const S = sq.epaule,
      M0 = plus(plus(S, fw(sq.coude, -sq.brasRepos[0])), fw(sq.main, -sq.brasRepos[0]));
    const M1 = plus(plus(S, fw(sq.coude, -g.ps[0])), fw(sq.main, -g.ps[0]));
    B[OBJET] = mul(buste, mul(dep(moins(M1, M0)), autourX(plus(M0, [0, -0.07, 0]), 0.15 * Math.sin(m.phi) * m.foulee)));
  }
  for (let i = 0; i < NB_OS; i++) sortie.set(mul(ensemble, mul(allure, B[i] ?? B[CORPS])), i * 16);
}

/* ---------- Le dessin ---------- */
// Unités : la sculpture (pieds vers 0) est réduite de 1,125 et descendue de 1,2778 dans les fichiers .corps (cuisson).
const ECHELLE_CUISSON = 1.125,
  CENTRE_CUISSON = 1.2778;
const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;layout(location=6)in vec3 lien;
uniform mat4 B[${NB_OS}];uniform float echelle,portee,pied,taille,lacet,roulis,angle,F,HZ,LW,LH,camH,camD;uniform vec3 pos,L[9];uniform vec2 dec;
out vec3 N,D,W;out vec4 C;out float V,J;
void main(){
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);
 vec3 g=p*echelle/${ECHELLE_CUISSON}+vec3(0,${CENTRE_CUISSON},0);
 mat4 M=B[int(lien.x)]*(1.-lien.z)+B[int(lien.y)]*lien.z;
 vec3 q=(M*vec4(g,1)).xyz,on=normalize(mat3(M)*o);
 float sa=sin(angle),ka=cos(angle);mat3 r=mat3(ka,0,-sa,0,1,0,sa,0,ka);
 W=r*((q-vec3(0,${CENTRE_CUISSON},0))*${ECHELLE_CUISSON});N=r*on;
 C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);J=l2.y;D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 // vue de dos : la figurine regarde vers le fond de la rue
 vec3 l=vec3(-q.x,q.y-pied,q.z);
 float sr=sin(roulis),kr=cos(roulis);l.xy=vec2(l.x*kr-l.y*sr,l.x*sr+l.y*kr);
 float sl=sin(lacet),kl=cos(lacet);l.xz=vec2(l.x*kl+l.z*sl,-l.x*sl+l.z*kl);
 vec3 w=pos+l*taille;
 float Dz=w.z+camD;const float a=.3,b=400.;
 gl_Position=vec4((w.x*F+dec.x*Dz)/(LW*.5),((LH*.5-HZ-dec.y)*Dz+(w.y-camH)*F)/(LH*.5),Dz*(b+a)/(b-a)-2.*b*a/(b-a),Dz);
}`;
const UNIFORMES = ["B", "echelle", "portee", "pied", "taille", "lacet", "roulis", "angle", "F", "HZ", "LW", "LH", "camH", "camD", "pos", "L", "dec", "flash", "teinte"] as const;

export type Articulee = { vao: WebGLVertexArrayObject; nb: number; echelle: number; portee: number; pied: number; squelette: Squelette };
/** Une figurine à dessiner : où (repère du monde du jeu), à quelle taille, penchée de côté, et son mouvement. */
export type PoseArticulee = { x: number; y: number; z: number; taille: number; lacet?: number; roulis?: number; mouvement: Mouvement; flash?: number };
export type FigurinesArticulees = {
  charger: (adresse: string, squelette: Squelette, signal?: AbortSignal) => Promise<Articulee>;
  dessiner: (f: Articulee, pose: PoseArticulee, cam: Camera, nuit: boolean, decalage?: readonly [number, number]) => void;
};

/** `gl` : le contexte de la rue 3D, pour que les figurines passent devant et derrière les obstacles. */
export function creerFigurinesArticulees(gl: WebGL2RenderingContext): FigurinesArticulees | null {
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
  const U = Object.fromEntries(UNIFORMES.map((nom) => [nom, gl.getUniformLocation(prog, nom)])) as Record<(typeof UNIFORMES)[number], WebGLUniformLocation | null>;
  const L = lumiere(),
    R = new Float32Array(27),
    Bs = new Float32Array(16 * NB_OS);

  async function charger(adresse: string, squelette: Squelette, signal?: AbortSignal): Promise<Articulee> {
    const r = await fetch(adresse, { signal });
    if (!r.ok) throw new Error(`modèle ${r.status}`);
    const m = await deballer(await r.arrayBuffer());
    const e = m.echelle / 2047;
    const liens = new Float32Array(m.n * 3);
    let pied = 1e9;
    for (let i = 0; i < m.n; i++) {
      const p: V3 = [(m.points[i * 4] * e) / ECHELLE_CUISSON, (m.points[i * 4 + 1] * e) / ECHELLE_CUISSON + CENTRE_CUISSON, (m.points[i * 4 + 2] * e) / ECHELLE_CUISSON];
      pied = Math.min(pied, p[1]);
      liens.set(attacher(squelette, p), i * 3);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const tampon = (d: ArrayBufferView, cible: number = gl.ARRAY_BUFFER) => {
      gl.bindBuffer(cible, gl.createBuffer());
      gl.bufferData(cible, d, gl.STATIC_DRAW);
    };
    const champ = (i: number, nb: number, type: number, norm: boolean, pas: number, debut: number) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, norm, pas, debut);
    };
    tampon(m.points);
    champ(0, 3, gl.SHORT, false, 8, 0);
    tampon(m.reste);
    champ(1, 2, gl.BYTE, true, 12, 0);
    champ(3, 4, gl.BYTE, true, 12, 2);
    champ(4, 4, gl.BYTE, true, 12, 6);
    champ(5, 2, gl.BYTE, true, 12, 10);
    tampon(m.couleurs);
    champ(2, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    tampon(liens);
    champ(6, 3, gl.FLOAT, false, 12, 0);
    tampon(m.indices, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { vao, nb: m.indices.length, echelle: e, portee: (m.portee * 127) / 63, pied, squelette };
  }

  function dessiner(f: Articulee, p: PoseArticulee, cam: Camera, nuit: boolean, decalage?: readonly [number, number]) {
    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    os(f.squelette, p.mouvement, Bs);
    gl.uniformMatrix4fv(U.B, false, Bs);
    // la lumière du studio vue de dos : comme une figurine du site tournée d'un demi-tour
    const angle = Math.PI + (p.lacet ?? 0);
    gl.uniform3fv(U.L, tourner(L, angle, R));
    gl.uniform1f(U.angle, angle);
    gl.uniform1f(U.echelle, f.echelle);
    gl.uniform1f(U.portee, f.portee);
    gl.uniform1f(U.pied, f.pied);
    gl.uniform1f(U.taille, p.taille);
    gl.uniform1f(U.lacet, p.lacet ?? 0);
    gl.uniform1f(U.roulis, p.roulis ?? 0);
    gl.uniform3f(U.pos, p.x, p.y, p.z);
    gl.uniform1f(U.F, cam.F);
    gl.uniform1f(U.HZ, cam.HZ);
    gl.uniform1f(U.LW, cam.W);
    gl.uniform1f(U.LH, cam.H);
    gl.uniform1f(U.camH, cam.camH);
    gl.uniform1f(U.camD, cam.camD);
    gl.uniform2f(U.dec, decalage?.[0] ?? 0, decalage?.[1] ?? 0);
    gl.uniform1f(U.flash, p.flash ?? 0);
    gl.uniform3fv(U.teinte, nuit ? [0.62, 0.66, 0.82] : [1, 1, 1]);
    gl.bindVertexArray(f.vao);
    gl.drawElements(gl.TRIANGLES, f.nb, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }

  return { charger, dessiner };
}
